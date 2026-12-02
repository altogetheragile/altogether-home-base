'use client';

import { useEffect, useMemo, useState } from 'react';
import type { HomeTestimonial } from '@/lib/home';
import { colors as p } from '@/lib/brand';
import { EmptySection } from '@/components/edit/EmptySection';
import { Editable } from '@/components/edit/Editable';
import { siteRegistry } from '@altogether/ui/editor/registries';
import { credit, type CreditRules } from '@/lib/quoteCredit';

/** The small words in the strip. They come from the This Site tab, because the strip is on more
 *  than one page; the fallback is the shipped wording, read from that registry rather than
 *  written here a second time. */
export type StripWords = { readMore: string; readLess: string; viaLinkedIn: string; of: string };
const shipped = Object.fromEntries(
  (['readMore', 'readLess', 'viaLinkedIn', 'of'] as const).map((w) => [w, siteRegistry.entries[`site.words.${w}`].value]),
) as StripWords;


function Stars({ rating, size = 12 }: { rating: number | null; size?: number }) {
  if (!rating) return null; // no score is not a score of nought
  const filled = Math.round((rating / 10) * 5);
  return (
    <div style={{ display: 'flex', gap: 2 }}>
      {Array.from({ length: 5 }).map((_, i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 256 256" fill={i < filled ? p.orange : p.paleTeal}>
          <path d="M234.5,114.38l-45.1,39.36,13.51,58.6a16,16,0,0,1-23.84,17.34l-51.11-31-51,31a16,16,0,0,1-23.84-17.34l13.49-58.54L22.76,114.38a16,16,0,0,1,9.12-28.06l59.46-5.14,23.16-55.35a15.95,15.95,0,0,1,29.48,0L167.14,81.18l59.46,5.14a16,16,0,0,1,9.12,28.06Z" />
        </svg>
      ))}
    </div>
  );
}

const LinkedInIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="#0A66C2">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

function ReadMore({ text, limit, words }: { text: string; limit: number; words: StripWords }) {
  const [expanded, setExpanded] = useState(false);
  const needs = text.length > limit;
  const preview = needs ? text.slice(0, limit).trimEnd() + '...' : text;
  return (
    <div style={{ color: p.white, fontSize: 16, lineHeight: 1.65, flex: 1 }}>
      <span style={{ fontStyle: 'italic' }}>&ldquo;{expanded ? text : preview}&rdquo;</span>
      {needs && (
        <button onClick={() => setExpanded(!expanded)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, color: p.orange, fontSize: 'inherit', fontWeight: 600, marginLeft: 4 }}>
          {expanded ? words.readLess : words.readMore}
        </button>
      )}
    </div>
  );
}

const navBtnStyle: React.CSSProperties = {
  background: 'none', border: '2px solid rgba(255,255,255,0.4)', borderRadius: '50%', width: 44, height: 44,
  display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: p.white, fontSize: 22, flexShrink: 0,
};

export function HomeTestimonials({ items, rules, heading, headingKey, words: given }: {
  items: HomeTestimonial[];
  /** How each quote is credited, from the switches on the Testimonials tab. */
  rules: CreditRules;
  heading: string;
  /** The page's own key for the heading, so its pen opens the tab that page is on. */
  headingKey: string;
  words?: Partial<StripWords>;
}) {
  const words = { ...shipped, ...given };
  const [startIndex, setStartIndex] = useState(0);
  const [visibleCount, setVisibleCount] = useState(1);

  useEffect(() => {
    const mql1200 = window.matchMedia('(min-width: 1200px)');
    const mql768 = window.matchMedia('(min-width: 768px)');
    const update = () => setVisibleCount(mql1200.matches ? 3 : mql768.matches ? 2 : 1);
    update();
    mql1200.addEventListener('change', update);
    mql768.addEventListener('change', update);
    return () => {
      mql1200.removeEventListener('change', update);
      mql768.removeEventListener('change', update);
    };
  }, []);

  const visibleItems = useMemo(() => items.slice(startIndex, startIndex + visibleCount), [items, startIndex, visibleCount]);
  if (!items.length) return (
    <EmptySection
      name="Testimonials"
      why="Nobody has left an approved testimonial yet, so there is nothing to quote."
      fills={{ kind: 'elsewhere', where: 'Testimonials come from the feedback people leave, once it is approved, not from this drawer.' }}
    />
  );

  const handlePrev = () => setStartIndex((i) => Math.max(0, i - 1));
  const handleNext = () => setStartIndex((i) => (i + visibleCount >= items.length ? 0 : i + 1));

  return (
    <div style={{ background: `var(--aa-band-bg, ${p.heroTeal})`, padding: 'calc(var(--aa-space, 1) * 56px) 48px' }}>
      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        {heading.trim() && (
          <Editable k={headingKey} label="this heading" as="div" block>
            <h2 style={{ color: '#fff', fontSize: 28, fontWeight: 800, margin: 0 }}>{heading}</h2>
          </Editable>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20, maxWidth: 1100, margin: '0 auto' }}>
        <button onClick={handlePrev} aria-label="Previous testimonials" style={navBtnStyle}>{'‹'}</button>
        <div style={{ display: 'flex', gap: 24, flex: 1 }}>
          {visibleItems.map((t, i) => {
            const { name, role } = credit(t, rules);
            return (
            <div key={startIndex + i} style={{ flex: 1, background: 'rgba(255,255,255,0.08)', borderRadius: 16, padding: '28px 32px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Stars rating={t.rating} size={12} />
              <ReadMore text={t.comment} limit={200} words={words} />
              <div>
                {name && <div style={{ color: p.white, fontWeight: 700, fontSize: 14 }}>{name}</div>}
                {role && <div style={{ color: p.paleTeal, fontSize: 12 }}>{role}</div>}
                {t.source === 'linkedin' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: p.paleTeal, fontSize: 11, marginTop: 4 }}>
                    <LinkedInIcon /><span>{words.viaLinkedIn}</span>
                  </div>
                )}
              </div>
            </div>
            );
          })}
        </div>
        <button onClick={handleNext} aria-label="Next testimonials" style={navBtnStyle}>{'›'}</button>
      </div>
      <div style={{ textAlign: 'center', marginTop: 20, color: p.paleTeal, fontSize: 12 }}>
        {startIndex + 1}&ndash;{Math.min(startIndex + visibleCount, items.length)} {words.of} {items.length}
      </div>
    </div>
  );
}
