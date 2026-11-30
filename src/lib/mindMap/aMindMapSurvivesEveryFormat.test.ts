import { describe, it, expect } from 'vitest';
import { zipSync, strToU8 } from 'fflate';
import { MindNode, mindNode } from './tree';
import { toFreeMind, fromFreeMind } from './freemind';
import { toOpml, fromOpml } from './opml';
import { toMarkdownOutline, fromMarkdownOutline } from './markdown';
import { fromMindManager } from './mindmanager';
import { readMindMapBytes } from './files';
import { MIND_MAP_MODELS, levelAt, modelByKey } from './models';

/** Text, notes and order: what a round trip must keep. Ids are each format's own business. */
const shape = (n: MindNode): unknown => ({ text: n.text, note: n.note, children: n.children.map(shape) });

const backlog = () =>
  mindNode('Trainers run the zoo game without us', [
    mindNode('Self-serve course setup', [
      mindNode('Pick a route', [
        mindNode('As a trainer, I want to choose the PO route, so that my course fits my learners', [
          mindNode('Add the route picker'),
          mindNode('Write the route copy'),
        ], 'Acceptance: both routes listed\nThe Scrum route is the default'),
      ]),
    ]),
    mindNode('Tricky text: <tags> & "quotes" [Now]'),
  ]);

describe('a mind map survives every format', () => {
  it.each([
    ['FreeMind .mm', toFreeMind, fromFreeMind],
    ['OPML', toOpml, fromOpml],
    ['Markdown outline', toMarkdownOutline, fromMarkdownOutline],
  ])('%s keeps the text, the notes and the order', (_name, write, read) => {
    const original = backlog();
    expect(shape(read(write(original)))).toEqual(shape(original));
  });

  it('FreeMind keeps our ids, so a map edited elsewhere can be matched back up', () => {
    const original = backlog();
    const back = fromFreeMind(toFreeMind(original));
    expect(back.id).toBe(original.id);
    expect(back.children[0].children[0].id).toBe(original.children[0].children[0].id);
  });

  it('FreeMind ids are valid XML names', () => {
    expect(toFreeMind(backlog())).toMatch(/<node ID="ID_[0-9a-f]{32}"/);
  });

  it('reads a FreeMind map written by another tool, rich text and all', () => {
    const root = fromFreeMind(`<map version="freeplane 1.9.0"><node TEXT="Centre" ID="ID_1">
      <node ID="ID_2"><richcontent TYPE="NODE"><html><body><p>Rich   branch</p></body></html></richcontent></node>
      <node TEXT="Plain"><richcontent TYPE="NOTE"><html><body><p>one</p><p>two</p></body></html></richcontent></node>
    </node></map>`);
    expect(root.text).toBe('Centre');
    expect(root.children.map((c) => c.text)).toEqual(['Rich branch', 'Plain']);
    expect(root.children[1].note).toBe('one\ntwo');
    expect(root.id).not.toBe('ID_1'); // foreign ids are replaced
  });

  it('reads a MindManager .mmap: the central topic, subtopics in order, and notes', () => {
    const xml = `<?xml version="1.0"?><ap:Map xmlns:ap="http://schemas.mindjet.com/MindManager/Application/2003">
      <ap:OneTopic><ap:Topic><ap:Text PlainText="Scrum PO - Day 2"/>
        <ap:SubTopics>
          <ap:Topic><ap:Text PlainText="Vision Board - 30 mins"/>
            <ap:NotesGroup><ap:NotesXhtmlData><html xmlns="http://www.w3.org/1999/xhtml"><body><p>Bring flipchart</p><p>Pens</p></body></html></ap:NotesXhtmlData></ap:NotesGroup>
          </ap:Topic>
          <ap:Topic><ap:Text PlainText="Break - 10 mins"/></ap:Topic>
        </ap:SubTopics>
      </ap:Topic></ap:OneTopic>
      <ap:FloatingTopics><ap:Topic><ap:Text PlainText="Not part of the tree"/></ap:Topic></ap:FloatingTopics>
    </ap:Map>`;
    const bytes = zipSync({ 'Document.xml': strToU8(xml), 'Preview.png': new Uint8Array([1, 2, 3]) });
    const root = readMindMapBytes('day2.mmap', bytes);
    expect(shape(root)).toEqual({
      text: 'Scrum PO - Day 2',
      note: undefined,
      children: [
        { text: 'Vision Board - 30 mins', note: 'Bring flipchart\nPens', children: [] },
        { text: 'Break - 10 mins', note: undefined, children: [] },
      ],
    });
  });

  it('refuses an old binary .mmap with a way forward, not a crash', () => {
    expect(() => fromMindManager(new Uint8Array([0xd0, 0xcf, 0x11, 0xe0]))).toThrow(/save it again/);
  });

  it('reads a hand-written Markdown outline with headings, tabs and numbers', () => {
    const root = fromMarkdownOutline(['# Zoo', '## Plan the visit', '- Buy tickets', '\t- Pay by card', '1. Find the map'].join('\n'));
    expect(shape(root)).toEqual(shape(mindNode('Zoo', [
      mindNode('Plan the visit', [mindNode('Buy tickets', [mindNode('Pay by card')]), mindNode('Find the map')]),
    ])));
  });

  it('works out the format from the content when the extension says nothing', () => {
    const original = backlog();
    expect(shape(readMindMapBytes('export.xml', strToU8(toOpml(original))))).toEqual(shape(original));
    expect(shape(readMindMapBytes('download', strToU8(toFreeMind(original))))).toEqual(shape(original));
  });
});

describe('the level of a node says what it is', () => {
  it('on a Product Backlog: Epic, Feature, User Story, Task', () => {
    const m = modelByKey('backlog')!;
    expect([0, 1, 2, 3, 4].map((d) => levelAt(m, d).label)).toEqual(['Product Goal', 'Epic', 'Feature', 'User Story', 'Task']);
  });

  it('below the last level, a node is still the last level', () => {
    expect(levelAt(modelByKey('backlog')!, 9).label).toBe('Task');
  });

  it('every model has a centre and at least two levels, each with a question', () => {
    MIND_MAP_MODELS.forEach((m) => {
      expect(m.levels.length).toBeGreaterThanOrEqual(2);
      [m.centre, ...m.levels].forEach((l) => expect(l.question).toMatch(/\?$/));
    });
  });
});
