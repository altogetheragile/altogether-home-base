'use client';

import { useState, useEffect, useMemo, useCallback, useRef, type CSSProperties } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { renderMarkdown } from '@/lib/markdown';
import {
  Clock, Timer, BookOpen, Flag, ChevronLeft, ChevronRight, SkipForward,
  CheckCircle2, XCircle, RotateCcw, ArrowLeft, Download,
} from 'lucide-react';
import { colors as c } from '@/lib/brand';
import { buildResultsPdf, resultsFileName, type PdfColours } from './resultsPdf';
import { areaScores, isWeak } from './areaScores';
import { clearSitting, inSavedOrder, loadSitting, saveSitting, secondsLeft, type Sitting } from './sitting';
import registry from '@/lib/copy/exam.json';

// The player's words, which the page reads from this site's copy and passes in. Falling back to
// the shipped ones, read from the registry rather than written here a second time, so a caller
// that passes nothing (the tests) still says something.
const entries = registry.entries as Record<string, { value: string }>;
export type ExamWords = Record<string, string>;
const shipped: ExamWords = Object.fromEntries(Object.entries(entries).map(([k, e]) => [k.replace(/^exam\./, ''), e.value]));

/** A template with {name} holes, filled. A hole with nothing to fill it is left as it was. */
const fill = (template: string, vars: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (hole, name: string) => (name in vars ? String(vars[name]) : hole));


/** Another paper for the same qualification. */
export type Sibling = {
  title: string;
  slug: string;
  total_questions: number;
  duration_minutes: number;
};

export type ExamForPlayer = {
  id: string;
  title: string;
  description: string | null;
  /** Long-form markdown about this paper. Shown on the start card only, and the substance a
   *  crawler reads: the stats and the two-line description are the same shape on every exam. */
  guide: string | null;
  scenario: string | null;
  shuffle: boolean;
  duration_minutes: number;
  pass_mark: number;
  total_questions: number;
  /** Which version of the paper this is, and when it was made. Both set by hand; null shows nothing. */
  version?: string | null;
  version_date?: string | null;
};

type Question = {
  id: string;
  area: string | null;
  question_number: number | null;
  part: string | null;
  item_type: string | null;
  part_instruction: string | null;
  part_rationale?: string | null;
  question_text: string;
  option_a: string; option_b: string; option_c: string; option_d: string;
  option_e: string; option_f: string; option_g: string; option_h: string;
  correct_answer: string;
  reference: string | null;
  sort_order: number | null;
};

type Answer = { selected: string[]; flagged: boolean };
type Phase = 'choose' | 'playing' | 'review';
type Mode = 'exam' | 'practice';
type PartItem = { globalIndex: number; q: Question };
type PartGroup = { key: string; qnum: number; part: string; itemType: string; instruction: string; area: string; items: PartItem[] };

const LETTERS: [string, keyof Question][] = [
  ['A', 'option_a'], ['B', 'option_b'], ['C', 'option_c'], ['D', 'option_d'],
  ['E', 'option_e'], ['F', 'option_f'], ['G', 'option_g'], ['H', 'option_h'],
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function optionsOf(q: Question) {
  return LETTERS.map(([letter, field]) => ({ letter, text: (q[field] as string) || '' })).filter((o) => o.text.trim() !== '');
}
function correctLetters(q: Question) {
  return q.correct_answer.split(',').map((s) => s.trim().toUpperCase());
}
function isCorrect(q: Question, a: Answer | undefined) {
  if (!a || a.selected.length === 0) return false;
  return correctLetters(q).sort().join(',') === [...a.selected].map((s) => s.toUpperCase()).sort().join(',');
}

/** Links to the other papers for the same qualification.
 *
 *  Before this, an exam page's only way out was back to /exams: you sat Paper 1, were marked, and
 *  the obvious next thing - sit Paper 2 - was two clicks away through a hub. Server-rendered, so
 *  the anchors are in the HTML rather than appearing after the JavaScript runs.
 *
 *  Worth being honest about what this is not. Every paper is already linked from /exams and listed
 *  in the sitemap, so this is not how Google discovers them; agilepm-practitioner-paper-2 has never
 *  been crawled despite both. This is for the person who just finished a paper. */
function OtherPapers({ siblings, tight = false, w }: { siblings: Sibling[]; tight?: boolean; w: ExamWords }) {
  if (siblings.length === 0) return null;
  return (
    <div style={{ maxWidth: 560, margin: tight ? '0 0 24px' : '24px auto 0' }}>
      <p style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em', color: c.muted, margin: '0 0 8px' }}>
        {siblings.length === 1 ? w['others.one'] : w['others.many']}
      </p>
      <div style={{ display: 'grid', gap: 8 }}>
        {siblings.map((sib) => (
          <Link key={sib.slug} href={`/exams/${sib.slug}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px 14px', borderRadius: 10, border: `1px solid ${c.lightTeal}`, background: c.white, textDecoration: 'none' }}>
            <span style={{ fontSize: 14, fontWeight: 700, color: c.deepTeal }}>{sib.title}</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: c.muted, whiteSpace: 'nowrap' }}>
              {fill(w['others.questions'], { n: sib.total_questions })} · {fill(w['start.minutes'], { n: sib.duration_minutes })}
              <ChevronRight size={14} />
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ExamPlayer({ exam, siblings = [], words, siteName = '' }: { exam: ExamForPlayer; siblings?: Sibling[]; words?: ExamWords; siteName?: string }) {
  const w: ExamWords = { ...shipped, ...words };
  // "Version 1.2 · 10 December 2026", or nothing for a paper not yet given a version. The date is
  // read as a calendar date in UTC so the server and the browser print the same day.
  const versionLine = exam.version
    ? fill(w['start.version'], {
        version: exam.version,
        date: exam.version_date
          ? new Date(`${exam.version_date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
          : '',
      }).replace(/\s*·\s*$/, '')
    : '';
  const supabase = useMemo(() => createClient(), []);
  const [phase, setPhase] = useState<Phase>('choose');
  const [mode, setMode] = useState<Mode>('exam');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [practiceRevealed, setPracticeRevealed] = useState(false);
  const [scenarioTab, setScenarioTab] = useState<'question' | 'scenario'>('question');
  const [textZoom, setTextZoom] = useState(1);
  const [loading, setLoading] = useState(false);
  /** How many questions this paper has to choose from. */
  const [bank, setBank] = useState<number | null>(null);
  /** What the person sitting it has asked for, if they have asked for anything. */
  const [choice, setChoice] = useState<boolean | null>(null);

  /** Whether this paper's order is a free choice - which is a narrower question than it looks, and
   *  the reason the switch is not offered on every paper.
   *
   *  It is offered only where re-ordering is PURELY an order, and two things have to hold:
   *
   *    the paper asks for its whole bank. A Foundation paper asks all 50 of its 50, so shuffling
   *    changes nothing but the sequence. The Scrum Master paper asks 40 of 131, so shuffling also
   *    draws the forty - that is what the paper IS, and "the questions are selected from a larger
   *    pool and change each time the exam is taken" is printed on it. Offering to switch that off
   *    would be offering to turn it into a different exam;
   *
   *    and it has no scenario. A Practitioner paper's items build on one shared scenario and on one
   *    another, so jumbling them is not an option, it is a fault.
   *
   *  Everything else keeps the behaviour it already had, exactly. */
  const mayReorder = !exam.scenario && bank !== null && bank <= (exam.total_questions || 0);
  /** Off unless asked for: a room of people sitting the same paper should get the same paper, and
   *  question 7 should be question 7 for all of them. */
  const reorder = choice ?? false;

  useEffect(() => {
    let alive = true;
    supabase.from('questions').select('id', { count: 'exact', head: true })
      .eq('exam_id', exam.id).eq('status', 'published')
      .then(({ count }) => { if (alive) setBank(count ?? null); });
    return () => { alive = false; };
  }, [exam.id, supabase]);
  const [remaining, setRemaining] = useState(0);
  const expiredRef = useRef(false);
  /** When the exam-mode clock runs out. The clock counts down to this rather than ticking a number
   *  down, so a refresh, a sleeping laptop or a background tab cannot stop it. */
  const endsAtRef = useRef<number | null>(null);
  const paperVersion = exam.version ?? '';
  /** A sitting this browser kept from before a refresh, offered back on the start card. Read after
   *  mount, because the server render has no browser storage. */
  const [saved, setSaved] = useState<Sitting | null>(null);
  const [resumeGone, setResumeGone] = useState(false);
  /** This sitting's anonymous row in exam_sittings, so Admin can see who is sitting a paper now.
   *  Null if the row could not be made; the paper works the same either way. */
  const sittingIdRef = useRef<string | null>(null);
  useEffect(() => { setSaved(loadSitting(exam.id, paperVersion)); }, [exam.id, paperVersion]);

  const grouped = !!exam.scenario;
  const scenarioHtml = useMemo(() => renderMarkdown(exam.scenario), [exam.scenario]);
  const guideHtml = useMemo(() => renderMarkdown(exam.guide), [exam.guide]);

  const parts = useMemo<PartGroup[]>(() => {
    const map = new Map<string, PartGroup>();
    questions.forEach((q, idx) => {
      const key = `${q.question_number ?? 0}-${q.part ?? ''}`;
      if (!map.has(key)) {
        map.set(key, { key, qnum: q.question_number ?? 0, part: q.part ?? '', itemType: q.item_type ?? 'single', instruction: q.part_instruction ?? '', area: q.area ?? '', items: [] });
      }
      map.get(key)!.items.push({ globalIndex: idx, q });
    });
    return Array.from(map.values());
  }, [questions]);

  // A reviewer quoting "Question 1B3" could only find it by counting dots in the progress panel:
  // the question itself carried no number (Vic, December 2026). The live paper numbers each item
  // by question, part and row, so the screen and the results list now say the same.
  const itemLabel = useMemo(() => {
    const labels = new Map<number, { part: string; item: string }>();
    parts.forEach((pt) => pt.items.forEach((it, i) => labels.set(it.globalIndex, { part: `${pt.qnum}${pt.part}`, item: `${pt.qnum}${pt.part}${i + 1}` })));
    return labels;
  }, [parts]);

  useEffect(() => {
    if (phase !== 'playing' || mode !== 'exam') return;
    const id = setInterval(() => {
      const left = endsAtRef.current === null ? 0 : secondsLeft(endsAtRef.current);
      setRemaining(left);
      if (left <= 0) { clearInterval(id); if (!expiredRef.current) { expiredRef.current = true; setPhase('review'); } }
    }, 1000);
    return () => clearInterval(id);
  }, [phase, mode]);

  const fetchRows = useCallback(async () => {
    const { data } = await supabase
      .from('questions')
      .select('id, area, question_number, part, item_type, part_instruction, part_rationale, question_text, option_a, option_b, option_c, option_d, option_e, option_f, option_g, option_h, correct_answer, reference, sort_order')
      .eq('exam_id', exam.id)
      .eq('status', 'published')
      .order('sort_order', { ascending: true, nullsFirst: false });
    return (data as Question[]) ?? [];
  }, [exam.id, supabase]);

  const start = useCallback(async (m: Mode) => {
    setLoading(true);
    const raw = await fetchRows();
    // The order the questions were WRITTEN in, unless somebody asks for them to be jumbled.
    //
    // This used to shuffle every time, and there was no way to stop it - which is wrong for the job
    // these papers actually do. A trainer sits a room of people down in front of the same paper, and
    // "the answer to question 7" has to mean the same thing to all of them. Re-ordering is a real
    // thing to want as well, for re-sits and for a candidate practising alone, so it is still here -
    // it is just asked for now rather than assumed.
    //
    // `exam.shuffle === false` is a different question and still wins: it marks a paper whose order
    // CARRIES MEANING, like the Practitioner scenario papers where the items build on one another.
    // Those must never be re-ordered, so they are not offered the choice.
    // A scenario paper is NEVER re-ordered, whatever the per-exam flag says. Its items build on one
    // another and on a shared scenario, so "part B" assumes you have just read "part A" - shuffling
    // them does not make a harder paper, it makes an incoherent one. The flag was allowed to win
    // here and a scenario paper with shuffle=true came back jumbled, which is how this was found.
    const fixedOrder = !!exam.scenario || exam.shuffle === false;
    const ordered = fixedOrder ? raw : (mayReorder && !reorder ? raw : shuffle(raw));
    const limited = ordered.slice(0, exam.total_questions || ordered.length);
    const init: Record<number, Answer> = {};
    limited.forEach((_, i) => (init[i] = { selected: [], flagged: false }));
    setQuestions(limited); setAnswers(init); setCurrentIdx(0); setMode(m);
    setPracticeRevealed(false); setScenarioTab('question'); expiredRef.current = false;
    const secs = (exam.duration_minutes || 40) * 60;
    endsAtRef.current = m === 'exam' ? Date.now() + secs * 1000 : null;
    if (m === 'exam') setRemaining(secs);
    setSaved(null); setResumeGone(false);
    sittingIdRef.current = null;
    supabase.rpc('exam_sitting_start', { p_exam_id: exam.id, p_mode: m, p_total: limited.length })
      .then(({ data }) => { sittingIdRef.current = (data as string | null) ?? null; }, () => {});
    setPhase('playing'); setLoading(false);
  }, [exam, fetchRows, mayReorder, reorder, supabase]);

  /** Picks the kept sitting back up: the same questions in the same order, the answers and flags,
   *  the question they were on, and the clock where it would be had they never left. */
  const resume = useCallback(async () => {
    if (!saved) return;
    setLoading(true);
    const rows = inSavedOrder(await fetchRows(), saved.ids);
    setLoading(false);
    if (!rows) { clearSitting(exam.id); setSaved(null); setResumeGone(true); return; }
    const restored: Record<number, Answer> = {};
    rows.forEach((_, i) => (restored[i] = saved.answers[i] ?? { selected: [], flagged: false }));
    setQuestions(rows); setAnswers(restored); setMode(saved.mode);
    setCurrentIdx(Math.min(Math.max(saved.currentIdx, 0), rows.length - 1));
    setPracticeRevealed(false); setScenarioTab('question'); setSaved(null);
    sittingIdRef.current = saved.sittingId ?? null;
    endsAtRef.current = saved.mode === 'exam' ? saved.endsAt : null;
    const left = saved.mode === 'exam' && saved.endsAt !== null ? secondsLeft(saved.endsAt) : 0;
    // Time ran out while they were away: mark it, as the clock would have on screen.
    if (saved.mode === 'exam' && left <= 0) { expiredRef.current = true; setPhase('review'); return; }
    expiredRef.current = false; setRemaining(left); setPhase('playing');
  }, [saved, fetchRows, exam.id]);

  // Kept as it goes, so a refresh loses nothing; cleared once the paper is marked.
  useEffect(() => {
    if (phase === 'playing' && questions.length) {
      saveSitting(exam.id, { version: paperVersion, mode, ids: questions.map((qq) => qq.id), answers, currentIdx, endsAt: mode === 'exam' ? endsAtRef.current : null, sittingId: sittingIdRef.current });
    } else if (phase === 'review') clearSitting(exam.id);
  }, [phase, questions, answers, currentIdx, mode, exam.id, paperVersion]);

  // The browser's own "Leave site?" check while a paper is open. Browsers show their own wording.
  useEffect(() => {
    if (phase !== 'playing') return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [phase]);



  const q = questions[currentIdx];
  const answer = answers[currentIdx];
  const isMulti = q?.correct_answer.includes(',');
  const currentPart = grouped ? parts.find((pt) => pt.items.some((it) => it.globalIndex === currentIdx)) : undefined;
  const isMatch = !!currentPart && currentPart.itemType === 'match';

  const select = (letter: string) => {
    if (!q) return;
    const current = answer?.selected || [];
    if (isMulti) {
      if (practiceRevealed) return;
      const max = correctLetters(q).length;
      const has = current.includes(letter);
      if (!has && current.length >= max) return;
      const next = has ? current.filter((l) => l !== letter) : [...current, letter].sort();
      setAnswers((p) => ({ ...p, [currentIdx]: { ...p[currentIdx], selected: next } }));
    } else {
      if (current.includes(letter)) { setAnswers((p) => ({ ...p, [currentIdx]: { ...p[currentIdx], selected: [] } })); if (mode === 'practice') setPracticeRevealed(false); return; }
      // Exam mode used to freeze the first answer: every other option went dead on the click, with
      // nothing on screen saying why, and the only way out was to click your own answer again to
      // clear it - which nobody thinks to try. Changing your mind is ordinary exam behaviour and
      // the real paper allows it right up to the moment you hand it in. Practice mode keeps the
      // lock, because it has already shown you the answer by then.
      if (mode === 'practice' && practiceRevealed) return;
      setAnswers((p) => ({ ...p, [currentIdx]: { ...p[currentIdx], selected: [letter] } }));
      if (mode === 'practice') setPracticeRevealed(true);
    }
  };
  const selectMatchRow = (gi: number, letter: string) =>
    setAnswers((p) => { const cur = p[gi]?.selected || []; return { ...p, [gi]: { ...p[gi], selected: cur.includes(letter) ? [] : [letter] } }; });

  const goTo = (i: number) => { setCurrentIdx(i); setPracticeRevealed(false); setScenarioTab('question'); };
  const goNextUnanswered = () => { for (let k = 1; k <= questions.length; k++) { const i = (currentIdx + k) % questions.length; if (!answers[i]?.selected.length) { goTo(i); return; } } };
  const goNextFlagged = () => { for (let k = 1; k <= questions.length; k++) { const i = (currentIdx + k) % questions.length; if (answers[i]?.flagged) { goTo(i); return; } } };
  const toggleFlag = () => setAnswers((p) => ({ ...p, [currentIdx]: { ...p[currentIdx], flagged: !p[currentIdx]?.flagged } }));

  const answeredCount = Object.values(answers).filter((a) => a.selected.length > 0).length;
  const flaggedCount = Object.values(answers).filter((a) => a.flagged).length;

  const results = useMemo(() => {
    let correct = 0, incorrect = 0, unanswered = 0;
    questions.forEach((qq, i) => { const a = answers[i]; if (!a || a.selected.length === 0) unanswered++; else if (isCorrect(qq, a)) correct++; else incorrect++; });
    return { correct, incorrect, unanswered, passed: correct >= exam.pass_mark };
  }, [questions, answers, exam.pass_mark]);
  const byArea = useMemo(() => areaScores(questions.map((qq, i) => ({ area: qq.area, question_number: qq.question_number, ok: isCorrect(qq, answers[i]) }))), [questions, answers]);
  // Tells Admin the sitting is still going, how far through and how many are right so far: when the answered count changes
  // and once a minute while the paper is open, so someone reading the scenario still shows.
  const answeredNow = Object.values(answers).filter((a) => a.selected.length > 0).length;
  const correctNow = results.correct;
  useEffect(() => {
    if (phase !== 'playing') return;
    const touch = () => { if (sittingIdRef.current) supabase.rpc('exam_sitting_touch', { p_id: sittingIdRef.current, p_answered: answeredNow, p_correct: correctNow }).then(() => {}, () => {}); };
    touch();
    const id = setInterval(touch, 60_000);
    return () => clearInterval(id);
  }, [phase, answeredNow, correctNow, supabase]);
  // Marked, by Finish or by the clock: the row records the score.
  useEffect(() => {
    if (phase !== 'review' || !sittingIdRef.current) return;
    const id = sittingIdRef.current; sittingIdRef.current = null;
    supabase.rpc('exam_sitting_finish', { p_id: id, p_answered: answeredNow, p_score: results.correct, p_passed: results.passed }).then(() => {}, () => {});
  }, [phase, answeredNow, results.correct, results.passed, supabase]);

  const saveAttempt = useCallback(async (correct: number, passed: boolean) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      await supabase.from('exam_attempts').insert({ exam_id: exam.id, user_id: user.id, score: correct, passed,
        answers: Object.fromEntries(questions.map((qq, i) => [qq.id, { selected: answers[i]?.selected ?? [], correct: qq.correct_answer }])), completed_at: new Date().toISOString() });
    } catch { /* anonymous / save failed */ }
  }, [supabase, exam.id, questions, answers]);

  // The marked paper as a PDF. Colours are read from the page, so the PDF follows this site's brand.
  const reviewRef = useRef<HTMLDivElement>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const downloadPdf = async () => {
    setPdfBusy(true);
    try {
      const rgb = (colour: string, fallback: [number, number, number]): [number, number, number] => {
        const host = reviewRef.current; if (!host) return fallback;
        const probe = document.createElement('span'); probe.style.color = colour; host.appendChild(probe);
        const m = getComputedStyle(probe).color.match(/\d+(\.\d+)?/g); probe.remove();
        return m && m.length >= 3 ? [Number(m[0]), Number(m[1]), Number(m[2])] : fallback;
      };
      const colours: PdfColours = { heading: rgb(c.deepTeal, [0, 0, 0]), accent: rgb(c.orange, [120, 120, 120]), body: rgb(c.body, [40, 40, 40]), muted: rgb(c.muted, [110, 110, 110]) };
      const now = new Date();
      const doc = await buildResultsPdf({
        siteName, title: exam.title, version: versionLine,
        date: now.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
        correct: results.correct, total: questions.length,
        percent: questions.length ? Math.round((results.correct / questions.length) * 100) : 0,
        passMark: exam.pass_mark, unanswered: results.unanswered, passed: results.passed, areas: byArea,
        items: questions.map((qq, i) => ({
          label: String(grouped ? itemLabel.get(i)?.item ?? i + 1 : i + 1), question: qq.question_text,
          options: optionsOf(qq), selected: answers[i]?.selected ?? [], correct: correctLetters(qq), reference: qq.reference,
        })),
      }, {
        passed: w['results.passed'], notPassed: w['results.notPassed'], score: w['results.pdfScore'], sat: w['results.pdfSat'],
        yourAnswer: w['results.pdfYourAnswer'], correctAnswer: w['results.pdfCorrectAnswer'], notAnswered: w['results.pdfNotAnswered'], page: w['results.pdfPage'], byArea: w['results.byArea'], weakArea: w['results.weakArea'],
      }, colours);
      doc.save(resultsFileName(exam.title, now.toISOString().slice(0, 10), w['results.pdfFile']));
    } finally { setPdfBusy(false); }
  };

  const finish = () => { setPhase('review'); saveAttempt(results.correct, results.passed); };
  const retake = () => { setPhase('choose'); setQuestions([]); setAnswers({}); setCurrentIdx(0); setPracticeRevealed(false); expiredRef.current = false; };

  const card: CSSProperties = { background: c.white, borderRadius: 14, border: '1px solid #E5E7EB' };

  // ── Choose ──
  if (phase === 'choose') {
    return (
      <>
      <div style={{ maxWidth: 560, margin: '0 auto', background: c.white, borderRadius: 16, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
        <div style={{ height: 6, background: `linear-gradient(90deg, ${c.deepTeal}, ${c.midTeal})` }} />
        <div style={{ padding: 32 }}>
          <Link href="/exams" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: c.muted, textDecoration: 'none', marginBottom: 16 }}><ArrowLeft size={14} /> {w['start.back']}</Link>
          <h1 style={{ color: c.deepTeal, fontSize: 28, fontWeight: 800, margin: '0 0 8px', lineHeight: 1.2 }}>{exam.title}</h1>
          {exam.description && <p style={{ color: c.body, fontSize: 15, lineHeight: 1.6, margin: '0 0 24px' }}>{exam.description}</p>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 28 }}>
            {[{ icon: <BookOpen size={18} />, label: w['start.questions'], value: exam.total_questions }, { icon: <Clock size={18} />, label: w['start.duration'], value: fill(w['start.minutes'], { n: exam.duration_minutes }) }, { icon: <CheckCircle2 size={18} />, label: w['start.passMark'], value: `${exam.pass_mark}/${exam.total_questions}` }].map((s) => (
              <div key={s.label} style={{ background: c.skyTeal, borderRadius: 10, padding: '14px 12px', textAlign: 'center' }}>
                <div style={{ color: c.midTeal, marginBottom: 4, display: 'flex', justifyContent: 'center' }}>{s.icon}</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: c.deepTeal }}>{s.value}</div>
                <div style={{ fontSize: 11, color: c.muted, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
          {/* Asked before the paper is drawn, because it decides what the paper IS. Only offered on
              a paper whose order is free to change - a scenario paper's items build on one another,
              and jumbling those would not be an option, it would be a fault. */}
          {mayReorder && (
            <label htmlFor="reorder" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 14px', marginBottom: 20, borderRadius: 10, border: `1px solid ${reorder ? c.midTeal : '#E5E7EB'}`, background: reorder ? c.skyTeal : c.white, cursor: 'pointer' }}>
              <input id="reorder" type="checkbox" checked={reorder} onChange={(e) => setChoice(e.target.checked)}
                style={{ width: 16, height: 16, marginTop: 2, accentColor: c.midTeal, cursor: 'pointer' }} />
              <span>
                <span style={{ display: 'block', fontSize: 14, fontWeight: 700, color: c.deepTeal }}>{w['start.shuffle']}</span>
                <span style={{ display: 'block', fontSize: 12.5, color: c.muted, lineHeight: 1.5, marginTop: 2 }}>
                  {w['start.shuffleHint']}
                </span>
              </span>
            </label>
          )}
          {resumeGone && <p data-resume-gone style={{ fontSize: 13, color: c.body, background: c.skyTeal, borderRadius: 10, padding: '10px 14px', margin: '0 0 16px' }}>{w['start.resumeGone']}</p>}
          {saved && (() => {
            const done = Object.values(saved.answers).filter((a) => a?.selected?.length).length;
            const left = saved.mode === 'exam' && saved.endsAt !== null ? secondsLeft(saved.endsAt) : 0;
            const time = `${Math.floor(left / 3600)}:${String(Math.floor((left % 3600) / 60)).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`;
            const line = saved.mode === 'practice' ? w['start.resumePractice'] : left > 0 ? w['start.resumeExam'] : w['start.resumeTimeUp'];
            return (
              <div data-resume style={{ border: `2px solid ${c.orange}`, borderRadius: 12, padding: '16px 18px', marginBottom: 20 }}>
                <p style={{ margin: 0, fontSize: 15, fontWeight: 800, color: c.deepTeal }}>{w['start.resumeTitle']}</p>
                <p style={{ margin: '4px 0 12px', fontSize: 13, color: c.body, lineHeight: 1.5 }}>{fill(line, { answered: done, total: saved.ids.length, time })}</p>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button onClick={resume} disabled={loading} style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: c.orange, color: c.deepTeal, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>{w['start.resume']}</button>
                  <button onClick={() => { clearSitting(exam.id); setSaved(null); }} style={{ padding: '10px 20px', borderRadius: 8, border: `2px solid ${c.deepTeal}`, background: c.white, color: c.deepTeal, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>{w['start.startAgain']}</button>
                </div>
              </div>
            );
          })()}
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => start('exam')} disabled={loading} style={{ flex: 1, padding: '14px 20px', borderRadius: 10, border: 'none', background: c.orange, color: c.deepTeal, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}><Timer size={16} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} /> {w['start.examMode']}</button>
            <button onClick={() => start('practice')} disabled={loading} style={{ flex: 1, padding: '14px 20px', borderRadius: 10, border: `2px solid ${c.deepTeal}`, background: c.white, color: c.deepTeal, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}><BookOpen size={16} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 6 }} /> {w['start.practiceMode']}</button>
          </div>
          <p style={{ fontSize: 12, color: c.muted, textAlign: 'center', marginTop: 14, lineHeight: 1.5 }}>{w['start.modesHint']}</p>
          {versionLine && <p data-exam-version style={{ fontSize: 11, color: c.muted, opacity: 0.75, textAlign: 'right', margin: '18px 0 -14px' }}>{versionLine}</p>}
        </div>
      </div>
      <OtherPapers siblings={siblings} w={w} />
      {/* Below the card, and only before the paper starts: reading about the exam is what you do
          instead of sitting it, not during it. Next server-renders this client component, so the
          guide is in the HTML a crawler receives - which is the point of it. Without it every exam
          page carries the same furniture and about two sentences of its own. */}
      {guideHtml && (
        <article className="aa-exam-guide" style={{ maxWidth: 720, margin: '40px auto 0' }}
          dangerouslySetInnerHTML={{ __html: guideHtml }} />
      )}
      <style>{`
        .aa-exam-guide{font-size:16px;line-height:1.75;color:${c.body}}
        .aa-exam-guide h2{color:${c.deepTeal};font-size:22px;font-weight:800;margin:32px 0 10px;line-height:1.3}
        .aa-exam-guide h3{color:${c.deepTeal};font-size:17px;font-weight:700;margin:24px 0 8px}
        .aa-exam-guide h2:first-child,.aa-exam-guide h3:first-child{margin-top:0}
        .aa-exam-guide p{margin:0 0 16px}
        .aa-exam-guide ul,.aa-exam-guide ol{margin:0 0 16px;padding-left:24px}
        /* The app's reset clears list markers, so a list reads as loose indented lines. */
        .aa-exam-guide ul{list-style:disc}.aa-exam-guide ol{list-style:decimal}
        .aa-exam-guide li{margin:0 0 8px}
        .aa-exam-guide a{color:${c.midTeal};text-decoration:underline}
        .aa-exam-guide strong{color:${c.deepTeal};font-weight:700}
        .aa-exam-guide blockquote{margin:0 0 16px;padding:12px 18px;border-left:4px solid ${c.lightTeal};background:${c.skyTeal};border-radius:0 8px 8px 0}
        .aa-exam-guide blockquote p:last-child{margin-bottom:0}
        .aa-exam-guide table{border-collapse:collapse;width:100%;margin:0 0 16px}
        .aa-exam-guide th,.aa-exam-guide td{border:1px solid #E5E7EB;padding:8px 10px;text-align:left;font-size:14px}
      `}</style>
      </>
    );
  }

  // ── Review ──
  if (phase === 'review') {
    const pct = questions.length ? Math.round((results.correct / questions.length) * 100) : 0;
    return (
      <div ref={reviewRef}>
        <div style={{ background: c.skyTeal, border: `1px solid ${c.lightTeal}`, borderRadius: 16, padding: 28, textAlign: 'center', marginBottom: 24, overflow: 'hidden', position: 'relative' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 6, background: results.passed ? `linear-gradient(90deg, ${c.deepTeal}, ${c.midTeal})` : `linear-gradient(90deg, ${c.orange}, #E07B00)` }} />
          <span style={{ display: 'inline-block', marginTop: 6, padding: '4px 14px', borderRadius: 20, fontSize: 12, fontWeight: 800, letterSpacing: '.05em', textTransform: 'uppercase', background: results.passed ? c.midTeal : c.orange, color: results.passed ? c.white : c.deepTeal }}>{results.passed ? w['results.passed'] : w['results.notPassed']}</span>
          <p style={{ margin: '12px 0 0', fontSize: 44, fontWeight: 800, color: c.deepTeal }}>{results.correct} <span style={{ color: c.muted, fontWeight: 700 }}>/ {questions.length}</span></p>
          <p style={{ margin: '4px 0 0', fontSize: 14, color: c.body }}>{fill(w['results.summary'], { percent: pct, passMark: exam.pass_mark, unanswered: results.unanswered })}</p>
          <button onClick={retake} style={{ marginTop: 18, padding: '10px 22px', borderRadius: 8, border: 'none', background: c.orange, color: c.deepTeal, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}><RotateCcw size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} /> {w['results.retake']}</button>
          <button onClick={downloadPdf} disabled={pdfBusy} data-download-pdf style={{ marginTop: 18, marginLeft: 10, padding: '10px 22px', borderRadius: 8, border: `2px solid ${c.deepTeal}`, background: c.white, color: c.deepTeal, fontWeight: 700, fontSize: 14, cursor: pdfBusy ? 'wait' : 'pointer', opacity: pdfBusy ? .6 : 1 }}><Download size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} /> {w['results.downloadPdf']}</button>
        </div>
        {/* Directly under the score, where "what now" is actually being asked. Retaking the paper
            you have just been marked on teaches you its answers; the other paper teaches the
            subject. */}
        {byArea.length > 0 && (
          <section data-area-scores style={{ border: `1px solid ${c.lightTeal}`, borderRadius: 12, padding: '18px 20px', marginBottom: 24 }}>
            <h2 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 800, color: c.deepTeal }}>{w['results.byArea']}</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {byArea.map((s) => {
                const weak = isWeak(s);
                return (
                  <li key={s.area} data-area={s.area} data-weak={weak || undefined}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 14, color: c.body }}>
                      <span>{s.area}{weak && <span style={{ marginLeft: 8, padding: '1px 8px', borderRadius: 10, background: c.orange, color: c.deepTeal, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>{w['results.weakArea']}</span>}</span>
                      <span style={{ fontWeight: 700, color: c.deepTeal, whiteSpace: 'nowrap' }}>{s.correct} / {s.total}</span>
                    </div>
                    <div aria-hidden style={{ height: 6, borderRadius: 3, background: c.skyTeal, marginTop: 4, overflow: 'hidden' }}>
                      <div style={{ width: `${s.total ? (s.correct / s.total) * 100 : 0}%`, height: '100%', background: weak ? c.orange : c.midTeal }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <OtherPapers siblings={siblings} tight w={w} />
        <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {questions.map((qq, i) => {
            const a = answers[i]; const ok = isCorrect(qq, a); const corr = correctLetters(qq);
            return (
              <li key={qq.id} style={{ ...card, padding: 16 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
                  {ok ? <CheckCircle2 size={18} color="#059669" style={{ marginTop: 2, flexShrink: 0 }} /> : <XCircle size={18} color={c.danger} style={{ marginTop: 2, flexShrink: 0 }} />}
                  <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: c.body }}>{grouped ? itemLabel.get(i)?.item ?? i + 1 : i + 1}. {qq.question_text}</p>
                </div>
                <ul style={{ listStyle: 'none', padding: '0 0 0 26px', margin: '8px 0 0', display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {optionsOf(qq).map((o) => { const sel = a?.selected.includes(o.letter); const isC = corr.includes(o.letter);
                    return <li key={o.letter} style={{ fontSize: 13, color: isC ? '#047857' : sel ? '#B91C1C' : c.muted, fontWeight: isC ? 700 : 400, textDecoration: sel && !isC ? 'line-through' : 'none' }}>{o.letter}. {o.text}{isC ? ' ✓' : ''}</li>;
                  })}
                </ul>
                {qq.reference && <p style={{ margin: '8px 0 0 26px', fontSize: 12, color: c.muted, whiteSpace: 'pre-line' }}>{fill(w['results.reference'], { reference: qq.reference })}</p>}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // ── Playing ──
  if (!q) return <div style={{ ...card, padding: 24, color: c.muted, fontSize: 14 }}>{w['play.loading']}</div>;

  const opts = optionsOf(q);
  const revealed = mode === 'practice' && practiceRevealed;
  const corr = correctLetters(q);
  const mm = Math.floor(remaining / 60), ss = remaining % 60;
  const urgent = remaining < 120 && remaining > 0;
  const optStyle = (letter: string): CSSProperties => {
    const sel = answer?.selected.includes(letter); const isC = corr.includes(letter);
    if (revealed && isC) return { background: '#ECFDF5', borderColor: '#10B981', color: '#065F46' };
    if (revealed && sel && !isC) return { background: '#FEF2F2', borderColor: '#EF4444', color: '#991B1B' };
    if (sel) return { background: c.skyTeal, borderColor: c.deepTeal, color: c.deepTeal };
    return { background: c.white, borderColor: '#E5E7EB', color: c.body };
  };

  const questionBody = (
      isMatch && currentPart ? (
                <MatchingPart w={w} items={currentPart.items} answers={answers} mode={mode} currentIdx={currentIdx} onSelect={selectMatchRow} onFocusRow={goTo} />
              ) : (
                <>
                  {/* As the APMG screen sets a question out: the stem in a shaded header, the options as
                      lettered rows of one table, and the answer given in a row of ovals under it. */}
                  <table data-question-table style={{ borderCollapse: 'collapse', width: '100%', maxWidth: 860 }}>
                    <thead><tr><th colSpan={2} style={{ textAlign: 'left', fontWeight: 400, fontSize: 16, lineHeight: 1.6, color: c.body, background: '#EEF0F4', padding: '12px 14px', border: '1px solid #E5E7EB' }}><StemText text={q.question_text} />{isMulti && <span style={{ display: 'block', marginTop: 8, fontSize: 14, fontWeight: 600 }}>{fill(w['play.selectN'], { n: corr.length })}</span>}</th></tr></thead>
                    <tbody>
                      {opts.map((o) => {
                        const st = optStyle(o.letter);
                        return (
                          <tr key={o.letter} onClick={() => select(o.letter)} style={{ cursor: 'pointer', background: st.background as string, color: st.color as string }}>
                            <td style={{ width: 44, padding: '12px 14px', fontWeight: 700, border: '1px solid #E5E7EB', verticalAlign: 'top' }}>{o.letter}.</td>
                            <td style={{ padding: '12px 14px', fontSize: 15, lineHeight: 1.5, border: '1px solid #E5E7EB' }}>{o.text}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  <div data-answer-ovals style={{ marginTop: 22, display: 'inline-grid', gridTemplateColumns: `22px repeat(${opts.length}, 52px)` }}>
                    <span />
                    {opts.map((o) => <span key={o.letter} style={{ textAlign: 'center', fontWeight: 700, color: c.body, paddingBottom: 6 }}>{o.letter}</span>)}
                    <span style={{ background: c.deepTeal, borderRadius: '4px 0 0 4px' }} />
                    {opts.map((o) => {
                      const sel = !!answer?.selected.includes(o.letter); const isC = revealed && corr.includes(o.letter); const isW = revealed && sel && !isC;
                      const fillC = isC ? '#10B981' : isW ? '#EF4444' : sel ? c.deepTeal : c.white;
                      return (
                        // Which option is held was said in colour and nowhere else, so a screen
                        // reader could not tell you what you had answered.
                        <button key={o.letter} onClick={() => select(o.letter)} aria-pressed={sel} aria-label={fill(w['play.answerLetter'], { letter: o.letter })} style={{ height: 44, border: `1px solid ${c.deepTeal}`, borderLeft: 'none', background: c.white, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0 }}>
                          <span style={{ width: 30, height: 18, borderRadius: '50%', border: `2.5px solid ${isC ? '#10B981' : isW ? '#EF4444' : c.body}`, background: fillC }} />
                        </button>
                      );
                    })}
                  </div>
                  {revealed && q.reference && <div style={{ marginTop: 14, padding: '10px 14px', background: '#F8FAFC', borderRadius: 8, fontSize: 13, color: c.muted, whiteSpace: 'pre-line' }}>{q.reference}</div>}
                  {isMulti && mode === 'practice' && !practiceRevealed && answer?.selected.length === corr.length && (
                    <button onClick={() => setPracticeRevealed(true)} style={{ marginTop: 12, padding: '8px 20px', borderRadius: 8, border: 'none', background: c.deepTeal, color: c.white, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>{w['play.confirm']}</button>
                  )}
                </>
              )
  );

  // A scenario paper is laid out as the APMG online exam is (Al, 8 December 2026, with screenshots:
  // "as close as possible but in my branding"): a timer band, the parts of every question across
  // the top, Current Question and Scenario tabs, the part and row, a flag box, and the buttons in a
  // bar along the bottom. People sit the real paper on that screen, so practising on it is part of
  // the practice. The Foundation papers use it too (Al, the same evening): numbered questions
  // across the top in place of parts, and no Scenario tab.
  const hh = Math.floor(remaining / 3600), mins = Math.floor((remaining % 3600) / 60);
  const pos = currentPart ? currentPart.items.findIndex((it) => it.globalIndex === currentIdx) + 1 : 1;
  const byQ = new Map<number, PartGroup[]>();
  parts.forEach((pt) => { if (!byQ.has(pt.qnum)) byQ.set(pt.qnum, []); byQ.get(pt.qnum)!.push(pt); });
  const barBtn: CSSProperties = { display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', borderRadius: 6, border: 'none', background: c.deepTeal, color: c.white, fontSize: 15, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap' };
  return (
    <div data-apmg-screen>
      <div style={{ background: c.deepTeal, color: c.white, borderRadius: 10, padding: '14px 20px', display: 'grid', gap: 14, alignItems: 'center' }} className="aa-exam-band">
        <div>
          <div style={{ fontSize: 15 }}>{mode === 'exam' ? w['play.onlineExam'] : w['start.practiceMode']}</div>
          {mode === 'exam' ? (
            <>
              <div style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}><Clock size={15} /> {w['play.timeRemaining']}</div>
              <div data-timer style={{ display: 'inline-block', marginTop: 6, padding: '4px 12px', borderRadius: 6, background: urgent ? c.danger : c.orange, color: urgent ? c.white : c.deepTeal, fontWeight: 800, fontSize: 18, fontVariantNumeric: 'tabular-nums' }}>{String(hh).padStart(2, '0')}:{String(mins).padStart(2, '0')}:{String(ss).padStart(2, '0')}</div>
            </>
          ) : <div style={{ fontSize: 13, opacity: .85, marginTop: 2 }}>{fill(w['play.answered'], { n: answeredCount })}</div>}
        </div>
        <div style={{ background: c.paleTeal, color: c.deepTeal, borderRadius: 8, padding: '12px 16px', textAlign: 'center', fontWeight: 800, fontSize: 16, letterSpacing: '.02em', textTransform: 'uppercase' }}>{mode === 'exam' ? w['play.bannerExam'] : w['play.bannerPractice']}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end', fontSize: 14 }}>
          <span>{w['play.textSize']}</span>
          {[1, 1.15, 1.3].map((z, k) => (
            <button key={z} onClick={() => setTextZoom(z)} aria-pressed={textZoom === z} aria-label={`${w['play.textSize']} ${k + 1}`} style={{ background: 'transparent', border: 'none', color: c.white, cursor: 'pointer', fontSize: 14 + k * 5, fontWeight: textZoom === z ? 800 : 400, textDecoration: textZoom === z ? 'underline' : 'none', padding: '0 2px' }}>A</button>
          ))}
        </div>
      </div>

      {grouped ? (
        <nav aria-label={w['nav.progress']} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px 28px', margin: '18px 0' }}>
          {Array.from(byQ.entries()).map(([qnum, qParts]) => (
            <div key={qnum} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: c.deepTeal, marginBottom: 6 }}>Q{qnum}</div>
              <div style={{ display: 'flex', gap: 4 }}>
                {qParts.map((pt) => {
                  const isCur = pt === currentPart;
                  const done = pt.items.every((it) => answers[it.globalIndex]?.selected.length);
                  const flagged = pt.items.some((it) => answers[it.globalIndex]?.flagged);
                  return <button key={pt.key} data-part-nav={`${pt.qnum}${pt.part}`} aria-current={isCur || undefined} onClick={() => goTo(pt.items[0].globalIndex)} data-flagged={flagged || undefined} aria-label={flagged ? `${pt.qnum}${pt.part}, ${w['nav.legendFlagged']}` : undefined} title={flagged ? w['nav.legendFlagged'] : undefined} style={{ width: 42, height: 42, borderRadius: 6, border: '2px solid transparent', background: isCur ? c.deepTeal : flagged ? c.orange : done ? c.paleTeal : '#EEF0F4', color: isCur || flagged ? c.white : c.deepTeal, fontSize: 17, fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{flagged ? <Flag size={18} fill="currentColor" aria-hidden /> : pt.part}</button>;
                })}
              </div>
            </div>
          ))}
        </nav>
      ) : (
        <nav aria-label={w['nav.progress']} style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-start', gap: 6, margin: '18px 0' }}>
          {questions.map((qq, i) => {
            const isCur = i === currentIdx; const a = answers[i];
            return <button key={qq.id} data-q-nav={i + 1} aria-current={isCur || undefined} onClick={() => goTo(i)} data-flagged={a?.flagged || undefined} aria-label={a?.flagged ? `${i + 1}, ${w['nav.legendFlagged']}` : undefined} title={a?.flagged ? w['nav.legendFlagged'] : undefined} style={{ width: 40, height: 40, borderRadius: 6, border: '2px solid transparent', background: isCur ? c.deepTeal : a?.flagged ? c.orange : a?.selected.length ? c.paleTeal : '#EEF0F4', color: isCur || a?.flagged ? c.white : c.deepTeal, fontSize: 15, fontWeight: isCur ? 800 : 600, cursor: 'pointer', padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{a?.flagged ? <Flag size={17} fill="currentColor" aria-hidden /> : i + 1}</button>;
          })}
        </nav>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <button onClick={() => setScenarioTab('question')} aria-pressed={scenarioTab === 'question'} style={{ padding: '14px 36px', borderRadius: '8px 8px 0 0', border: 'none', background: scenarioTab === 'question' ? c.deepTeal : '#EEF0F4', color: scenarioTab === 'question' ? c.white : c.deepTeal, fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{w['play.currentQuestion']}</button>
        {grouped && <button onClick={() => setScenarioTab('scenario')} aria-pressed={scenarioTab === 'scenario'} style={{ padding: '14px 36px', borderRadius: '8px 8px 0 0', border: 'none', background: scenarioTab === 'scenario' ? c.deepTeal : c.orange, color: scenarioTab === 'scenario' ? c.white : c.deepTeal, fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>{w['play.scenario']}</button>}
      </div>
      <div style={{ border: `1px solid ${c.deepTeal}`, borderRadius: '0 0 10px 10px', padding: 14, background: c.white }}>
        <div style={{ border: '1px solid #D1D5DB', borderRadius: 8, padding: '20px 22px', zoom: textZoom } as CSSProperties}>
          {scenarioTab === 'scenario' ? (
            <div className="aa-scenario-body" dangerouslySetInnerHTML={{ __html: scenarioHtml }} />
          ) : (
            <>
              <div data-item-label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
                <span style={{ background: c.deepTeal, color: c.white, padding: '5px 14px', borderRadius: 6, fontSize: 18 }}>{grouped ? fill(w['play.partPill'], { q: currentPart?.qnum ?? '', part: currentPart?.part ?? '' }) : fill(w['play.qOfN'], { n: currentIdx + 1, total: questions.length })}</span>
                {grouped && <span style={{ color: c.deepTeal, fontWeight: 800, fontSize: 18 }}>{fill(w['play.ofN'], { n: pos, total: currentPart?.items.length ?? 1 })}</span>}
              </div>
              {grouped && currentPart?.area && (<>
                {/* The real paper opens each part with this row: the syllabus area, question, part and
                    marks (one mark an item), so a practice sitting shows the same. On a phone the
                    question and part are already in the pill above, so the area gets the room. */}
                <style>{`@media (max-width: 600px){.aa-part-area .aa-qp{display:none}}`}</style>
                <table data-part-area className="aa-part-area" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: 14, color: c.body }}>
                  <thead><tr style={{ background: c.skyTeal, color: c.deepTeal, fontSize: 12, fontWeight: 700 }}>
                    <th style={{ textAlign: 'left', padding: '6px 10px' }}>{w['play.areaHeading']}</th>
                    <th className="aa-qp" style={{ padding: '6px 10px' }}>{w['play.areaQuestion']}</th>
                    <th className="aa-qp" style={{ padding: '6px 10px' }}>{w['play.areaPart']}</th>
                    <th style={{ padding: '6px 10px' }}>{w['play.areaMarks']}</th>
                  </tr></thead>
                  <tbody><tr style={{ borderBottom: `1px solid ${c.lightTeal}` }}>
                    <td style={{ padding: '6px 10px' }}>{currentPart.area}</td>
                    <td className="aa-qp" style={{ padding: '6px 10px', textAlign: 'center' }}>{currentPart.qnum}</td>
                    <td className="aa-qp" style={{ padding: '6px 10px', textAlign: 'center' }}>{currentPart.part}</td>
                    <td style={{ padding: '6px 10px', textAlign: 'center' }}>{currentPart.items.length}</td>
                  </tr></tbody>
                </table>
              </>)}
              {grouped && q.part_instruction && <div style={{ borderLeft: `4px solid ${c.body}`, padding: '2px 0 2px 18px', color: c.body, fontSize: 16, lineHeight: 1.6, whiteSpace: 'pre-line', marginBottom: 16 }}>{q.part_instruction}</div>}
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16, fontSize: 15, color: c.body }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}><input type="checkbox" checked={!!answer?.flagged} onChange={toggleFlag} style={{ width: 18, height: 18 }} /> {w['nav.flag']}</label>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Flag size={16} /> ({flaggedCount})</span>
                <span style={{ marginLeft: 'auto', fontSize: 13, color: c.muted }}>{fill(w['play.answered'], { n: answeredCount })}</span>
              </div>
              {questionBody}
            </>
          )}
        </div>
      </div>

      <div className="aa-exam-bar" style={{ position: 'sticky', bottom: 0, zIndex: 5, marginTop: 16, background: c.white, borderTop: '1px solid #E5E7EB', padding: '12px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <button onClick={() => goTo(Math.max(0, currentIdx - 1))} disabled={currentIdx === 0} style={{ ...barBtn, opacity: currentIdx === 0 ? .45 : 1 }}><ChevronLeft size={16} /> {w['nav.prev']}</button>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
          <button onClick={goNextUnanswered} aria-label={w['nav.nextUnanswered']} style={barBtn}><SkipForward size={15} /> <span className="aa-bar-label">{w['nav.nextUnanswered']}</span></button>
          <button onClick={goNextFlagged} aria-label={w['nav.nextFlag']} disabled={flaggedCount === 0} style={{ ...barBtn, opacity: flaggedCount === 0 ? .45 : 1 }}><Flag size={15} /> <span className="aa-bar-label">{w['nav.nextFlag']}</span></button>
          <button onClick={finish} style={{ ...barBtn, background: c.orange, color: c.deepTeal, fontWeight: 700 }}>{w['nav.finishExam']}</button>
        </div>
        <button onClick={() => goTo(Math.min(questions.length - 1, currentIdx + 1))} disabled={currentIdx === questions.length - 1} style={{ ...barBtn, opacity: currentIdx === questions.length - 1 ? .45 : 1 }}>{w['nav.next']} <ChevronRight size={16} /></button>
      </div>
      <style>{`
        @media(max-width:640px){.aa-exam-bar .aa-bar-label{display:none}.aa-exam-bar button{padding:9px 10px !important;font-size:13px !important}}
        .aa-exam-band{grid-template-columns:1fr}@media(min-width:900px){.aa-exam-band{grid-template-columns:auto 1fr auto}}
        .aa-scenario-body{font-size:15px;line-height:1.6;color:${c.body}}.aa-scenario-body h1,.aa-scenario-body h2,.aa-scenario-body h3{color:${c.deepTeal};font-weight:700;margin:14px 0 6px}.aa-scenario-body p{margin:0 0 10px}.aa-scenario-body ul,.aa-scenario-body ol{margin:0 0 10px;padding-left:22px}
        .aa-scenario-body ul{list-style:disc}.aa-scenario-body ol{list-style:decimal}.aa-scenario-body li{margin:0 0 4px}.aa-scenario-body table{border-collapse:collapse;width:100%;margin:0 0 10px}.aa-scenario-body th,.aa-scenario-body td{border:1px solid #E5E7EB;padding:6px 8px;text-align:left;font-size:14px}
        .aa-match-cols{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}@media(min-width:760px){.aa-match-cols{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}}
      `}</style>
    </div>
  );
}

/** A stem, with its numbered statements indented under it as the APMG screen sets them out. */
function StemText({ text }: { text: string }) {
  const lines = text.replace(/\r/g, '').split('\n');
  return (
    <>
      {lines.map((line, i) => line.trim() === ''
        ? <span key={i} style={{ display: 'block', height: '0.8em' }} />
        : <span key={i} data-stem-line style={{ display: 'block', paddingLeft: /^\s*\d+[.)]\s/.test(line) ? 26 : 0 }}>{line}</span>)}
    </>
  );
}

function MatchingPart({ w, items, answers, mode, currentIdx, onSelect, onFocusRow }: {
  w: ExamWords;
  items: PartItem[]; answers: Record<number, Answer>; mode: Mode; currentIdx: number;
  onSelect: (gi: number, letter: string) => void; onFocusRow: (gi: number) => void;
}) {
  // Laid out as the APMG screen is (Al, 8 December 2026, with a screenshot of it): Column 1 and
  // Column 2 as two tables side by side, one row current at a time, answered below them. The grid
  // of eight dots per row put the options in a box above and the letters in a header, so reading a
  // row's answer meant looking in three places.
  const options = optionsOf(items[0].q);
  const cur = items.find((it) => it.globalIndex === currentIdx) ?? items[0];
  const curRow = items.indexOf(cur) + 1;
  const curSel = answers[cur.globalIndex]?.selected[0];
  const revealCur = mode === 'practice' && !!curSel;
  const th: CSSProperties = { textAlign: 'left', fontSize: 15, fontWeight: 700, color: c.body, background: '#EEF0F4', padding: '10px 12px', border: '1px solid #E5E7EB' };
  const td: CSSProperties = { padding: '10px 12px', fontSize: 14, color: c.body, lineHeight: 1.45, border: '1px solid #E5E7EB', verticalAlign: 'top' };
  return (
    <div>
      <div className="aa-match-cols">
        <table data-column-1-table style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead><tr><th style={{ ...th, width: 40 }}>#</th><th data-column-1 style={th}>{w['play.column1']}</th><th style={{ ...th, width: 44 }} aria-label={w['play.answer']} /></tr></thead>
          <tbody>
            {items.map((it, ri) => {
              const sel = answers[it.globalIndex]?.selected[0]; const isCur = it.globalIndex === currentIdx;
              const reveal = mode === 'practice' && !!sel; const right = reveal && sel === it.q.correct_answer;
              const chip = !sel ? null : reveal ? (right ? { bg: '#10B981', fg: '#fff' } : { bg: '#EF4444', fg: '#fff' }) : { bg: c.skyTeal, fg: c.deepTeal };
              return (
                <tr key={it.globalIndex} data-row={ri + 1} data-current={isCur || undefined} onClick={() => onFocusRow(it.globalIndex)} style={{ cursor: 'pointer' }}>
                  <td style={{ ...td, fontWeight: 700, background: isCur ? c.deepTeal : undefined, color: isCur ? c.white : c.body }}>{ri + 1}.</td>
                  <td style={{ ...td, background: isCur ? c.skyTeal : undefined }}>{it.q.question_text}</td>
                  <td style={{ ...td, textAlign: 'center', background: isCur ? c.skyTeal : undefined }}>
                    {chip && <span data-row-answer style={{ display: 'inline-block', minWidth: 24, padding: '2px 6px', borderRadius: 6, fontWeight: 700, fontSize: 13, background: chip.bg, color: chip.fg }}>{sel}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <table data-column-2-table style={{ borderCollapse: 'collapse', width: '100%', alignSelf: 'start' }}>
          <thead><tr><th colSpan={2} style={th}>{w['play.options']}</th></tr></thead>
          <tbody>
            {options.map((o) => (
              <tr key={o.letter}><td style={{ ...td, fontWeight: 700, width: 40 }}>{o.letter}.</td><td style={td}>{o.text}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <div data-row-answering style={{ marginTop: 16, padding: '12px 14px', border: '1px solid #E5E7EB', borderRadius: 10 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: c.deepTeal, marginBottom: 8 }}>{fill(w['play.answerRow'], { n: curRow })}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {options.map((o) => {
            const chosen = curSel === o.letter; const isC = revealCur && cur.q.correct_answer === o.letter; const isW = revealCur && chosen && !isC;
            let bg: string = c.white, bd = '#CBD5E1', fg: string = c.body;
            if (isC) { bg = '#ECFDF5'; bd = '#10B981'; fg = '#065F46'; } else if (isW) { bg = '#FEF2F2'; bd = '#EF4444'; fg = '#991B1B'; } else if (chosen) { bg = c.skyTeal; bd = c.deepTeal; fg = c.deepTeal; }
            return <button key={o.letter} onClick={() => onSelect(cur.globalIndex, o.letter)} aria-pressed={chosen} aria-label={`Row ${curRow}, option ${o.letter}`} title={o.text} style={{ minWidth: 44, padding: '8px 12px', borderRadius: 8, border: `2px solid ${bd}`, background: bg, color: fg, fontWeight: 700, fontSize: 14, cursor: 'pointer' }}>{o.letter}</button>;
          })}
        </div>
        {revealCur && cur.q.reference && (
          <div style={{ marginTop: 12, padding: '8px 12px', background: '#F8FAFC', borderLeft: `3px solid ${c.lightTeal}`, borderRadius: 6, fontSize: 12.5, color: c.muted, lineHeight: 1.5, whiteSpace: 'pre-line' }}>{cur.q.reference}</div>
        )}
      </div>

      {/* Each row explains its own answer. Vic asked for "a full set of rationale": somebody who
          chose G wants to know why not G. Explaining all eight options under every row would bury
          the row's own reason, so Column 2 is explained once, when the whole part is answered. */}
      {mode === 'practice' && items[0].q.part_rationale && items.every((it) => answers[it.globalIndex]?.selected.length) && (
        <div data-column-2-explained style={{ marginTop: 16, border: '1px solid #E5E7EB', borderRadius: 10, padding: '12px 14px', background: '#F8FAFC' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: c.deepTeal, textTransform: 'uppercase', letterSpacing: '.05em', marginBottom: 8 }}>{w['play.column2Explained']}</div>
          <div style={{ fontSize: 12.5, color: c.muted, lineHeight: 1.55, whiteSpace: 'pre-line' }}>{items[0].q.part_rationale}</div>
        </div>
      )}
    </div>
  );
}


