import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import AIToolsHub from './AIToolsHub';
import { HUB_CARDS } from '@/config/hubCards';
import { PIPELINE, STAGES } from '@/config/pipeline';

// The hub is the idea to value journey: a section per stage, one card per live tool, named as the
// registry names it, and one orange button.

vi.mock('@/components/Navigation', () => ({ default: () => null }));
vi.mock('@/components/Footer', () => ({ default: () => null }));
const settings: { show_mind_maps?: boolean } = { show_mind_maps: true };
vi.mock('@/hooks/useSiteSettings', () => ({ useSiteSettings: () => ({ settings, isLoading: false }) }));

const show = () => render(<HelmetProvider><MemoryRouter><AIToolsHub /></MemoryRouter></HelmetProvider>);
const live = PIPELINE.filter((t) => t.status === 'live');

describe('the tools follow the journey', () => {
  it('has one card for every live tool, and none for anything else', () => {
    expect(HUB_CARDS.map((c) => c.key).sort()).toEqual(live.map((t) => t.key).sort());
  });

  it('names each tool as the registry does, so the stepper and the cards agree', () => {
    show();
    for (const t of live.filter((x) => x.key !== 'coaching-session')) expect(screen.getAllByRole('heading', { name: t.name }).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Project Modelling Canvas|Retro Coach and Ways of Working/)).toBeNull();
  });

  it('gives every stage a section, in order, headed by its name and question', () => {
    show();
    const stepper = screen.getByRole('navigation', { name: 'Journey stages' });
    expect(within(stepper).getAllByRole('link').map((a) => a.textContent)).toEqual(STAGES.map((s, i) => `${i + 1}${s.label}`));
    for (const s of STAGES) {
      const section = document.getElementById(`stage-${s.id}`)!;
      expect(within(section).getByRole('heading', { level: 2 })).toHaveTextContent(s.label);
      expect(within(section).getByText(s.question)).toBeInTheDocument();
    }
  });

  it('files each tool under its first stage', () => {
    show();
    const intent = document.getElementById('stage-intent')!;
    expect(within(intent).getByRole('heading', { name: 'Business Case Canvas' })).toBeInTheDocument();
    const scope = document.getElementById('stage-scope')!;
    expect(within(scope).getByRole('heading', { name: 'Journey Map Studio' })).toBeInTheDocument();
  });

  it('says what to use at a stage with no tool of its own, rather than leaving a hole', () => {
    show();
    expect(screen.getByTestId('no-tool-approach')).toHaveTextContent(/No tool of its own yet/);
    expect(screen.queryByText(/Coming soon/)).toBeNull();
  });

  it('has one call to action in the hero, and the whole card opens the tool', () => {
    show();
    expect(screen.getAllByRole('link', { name: /Start At Stage 1/ })).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Start At Stage 1/ })).toHaveAttribute('href', '#stage-intent');
    expect(screen.queryByRole('button', { name: /Launch Tool/ })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Persona Studio' }).closest('a')).toHaveAttribute('href', '/personas');
  });

  it('writes British English and one line per card', () => {
    for (const c of HUB_CARDS) {
      expect(c.line).not.toMatch(/\b\w+iz(e|ed|es|ing)\b/);
      expect(c.line.length).toBeLessThanOrEqual(170);
      expect(c.line).not.toMatch(/—/);
    }
  });

  it('shows Mind Map Studio under Any stage, only while its switch is on', () => {
    settings.show_mind_maps = true;
    const { unmount } = show();
    expect(within(document.getElementById('stage-any')!).getByRole('heading', { name: 'Mind Map Studio' }).closest('a')).toHaveAttribute('href', '/mind-map');
    unmount();
    settings.show_mind_maps = false;
    show();
    expect(screen.queryByRole('heading', { name: 'Mind Map Studio' })).toBeNull();
    settings.show_mind_maps = true;
  });

  it('leaves Coaching Studio to its own entry under Resources: no card, no button', () => {
    show();
    expect(screen.queryByRole('heading', { name: 'Coaching Studio' })).toBeNull();
    expect(screen.queryByRole('link', { name: /Coaching Studio/ })).toBeNull();
  });

});
