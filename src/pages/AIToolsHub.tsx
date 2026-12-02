import { useEffect, useState, type MouseEvent } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import { ArrowRight } from "lucide-react";
import { SITE_URL } from "@/config/featureFlags";
import { getToolVisual } from "@/config/toolIcons";
import { PIPELINE, STAGES, STAGE_TINTS, servesEveryStage, toolByKey, type PipelineStage, type PipelineToolDef } from "@/config/pipeline";
import { colors, fonts } from "@/theme/colors";
import { HUB_CARDS, HUB_EXTRAS, type HubCard } from "@/config/hubCards";
import { useSiteSettings } from "@/hooks/useSiteSettings";

// The AI Tools Hub is the idea to value journey: six stages, each a section with its tools.
// Names, routes and stages come from the pipeline registry, so the stepper and the cards cannot
// disagree. A tool's home is its first stage; a tool that serves every stage sits outside them.
// Reworked from a design critique, 2 December 2026.

const TEAL = colors.deepTeal;
const ANY_STAGE_TINT = "#4B5563";

const FRONT_DOOR = "coaching-session";

/** What a stage with no tool of its own says, rather than reading as a hole in the journey. */
const STAGE_WITHOUT_A_TOOL: Partial<Record<PipelineStage, { text: string; links: { key: string; label: string }[] }>> = {
  approach: {
    text: "No tool of its own yet. For now, plan releases by slicing a User Story Map, or sketch how you will organise on the Modelling Canvas.",
    links: [{ key: "story-map", label: "User Story Map" }, { key: "project-model", label: "Modelling Canvas" }],
  },
};

const cardFor = (key: string) => HUB_CARDS.find((c) => c.key === key);
const live = PIPELINE.filter((t) => t.status === "live");
const homeOf = (t: PipelineToolDef): PipelineStage | "any" => (servesEveryStage(t) ? "any" : t.stages[0]);
const toolsAt = (stage: PipelineStage | "any") =>
  HUB_CARDS.filter((c) => c.key !== FRONT_DOOR)
    .map((c) => live.find((t) => t.key === c.key))
    .filter((t): t is PipelineToolDef => !!t && homeOf(t) === stage);

const sectionId = (stage: PipelineStage | "any") => `stage-${stage}`;

const jumpTo = (e: MouseEvent<HTMLAnchorElement>, id: string) => {
  const el = document.getElementById(id);
  if (!el) return;
  e.preventDefault();
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  history.replaceState(null, "", `#${id}`);
};

function ToolCard({ tool, tint, card = cardFor(tool.key)! }: { tool: { key: string; name: string; route: string }; tint: string; card?: HubCard }) {
  const { icon: Icon } = getToolVisual(tool.key);
  return (
    <Link
      to={tool.route}
      className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
      style={{ ["--tw-ring-color" as string]: TEAL }}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <span className="rounded-lg p-2.5" style={{ backgroundColor: `${tint}14` }}>
          <Icon className="h-6 w-6" style={{ color: tint }} aria-hidden />
        </span>
        <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">{card.mode}</span>
      </div>
      <h3 className="mb-1 text-lg font-semibold" style={{ color: TEAL }}>{tool.name}</h3>
      <p className="flex-1 text-sm text-muted-foreground">{card.line}</p>
      <div className="mt-4 flex items-end justify-between gap-3 text-sm">
        <span className="text-xs text-muted-foreground">{card.sendsTo ? `Sends to ${card.sendsTo}` : ""}</span>
        <span className="inline-flex shrink-0 items-center gap-1 font-medium" style={{ color: TEAL }}>
          Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </span>
      </div>
    </Link>
  );
}

/** The six stages as a sticky stepper that jumps to each section. Swipes sideways on a phone. */
function StageStepper({ active }: { active: string | null }) {
  return (
    <nav aria-label="Journey stages" className="sticky top-16 z-40 border-b border-border bg-background">
      <ol className="mx-auto flex max-w-7xl snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-3">
        {STAGES.map((stage, i) => {
          const id = sectionId(stage.id);
          const tint = STAGE_TINTS[stage.id];
          const on = active === id;
          return (
            <li key={stage.id} className="shrink-0 snap-start">
              <a
                href={`#${id}`}
                onClick={(e) => jumpTo(e, id)}
                aria-current={on ? "step" : undefined}
                className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors"
                style={{ borderColor: on ? tint : "hsl(var(--border))", backgroundColor: on ? `${tint}14` : undefined, color: TEAL }}
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: tint }}>{i + 1}</span>
                {stage.label}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Which stage section is in view, for the stepper. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => {
        const seen = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (seen[0]) setActive(seen[0].target.id);
      },
      { rootMargin: "-140px 0px -55% 0px" },
    );
    ids.forEach((id) => { const el = document.getElementById(id); if (el) io.observe(el); });
    return () => io.disconnect();
  }, [ids]);
  return active;
}

const SECTION_IDS = STAGES.map((s) => sectionId(s.id));

const AIToolsHub = () => {
  const active = useActiveSection(SECTION_IDS);
  const frontDoor = toolByKey(FRONT_DOOR)!;
  const frontCard = cardFor(FRONT_DOOR)!;
  const { icon: FrontIcon } = getToolVisual(FRONT_DOOR);
  const anyStage = toolsAt("any");
  const { settings } = useSiteSettings();
  const extras = HUB_EXTRAS.filter((x) => (settings as Record<string, unknown> | undefined)?.[`show_${x.feature}`] === true);

  return (
    <div className="min-h-screen flex flex-col">
      <Helmet>
        <title>AI Tools Hub</title>
        <meta name="description" content="Coached tools for every stage from idea to value: vision, personas, journey and story maps, backlog, retrospectives, probes and benefits." />
        <link rel="canonical" href={`${SITE_URL}/ai-tools`} />
      </Helmet>
      <Navigation />

      <main className="flex-grow">
        <section className="bg-gradient-to-b from-accent to-background px-4 pt-14 pb-10">
          <div className="mx-auto max-w-3xl text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">AI Tools Hub</p>
            <h1 className="mb-4 text-4xl md:text-5xl [text-wrap:balance]" style={{ color: TEAL, fontFamily: fonts.serif, fontWeight: 400 }}>
              From Idea To Value, One Stage At A Time
            </h1>
            <p className="mb-6 text-lg text-muted-foreground">
              Six stages, each with a question to answer and tools to help you answer it. Not sure where to start? Talk it
              through with the coach, and it will point you to the right tool.
            </p>
            <Link
              to={frontDoor.route}
              className="inline-flex items-center gap-2 rounded-lg px-6 py-3 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
              style={{ backgroundColor: colors.orange, color: TEAL, ["--tw-ring-color" as string]: TEAL }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = colors.orangeHover; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = colors.orange; }}
            >
              Start With The Coaching Studio <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <p className="mt-3 text-sm text-muted-foreground">Browse freely. Building needs a free account.</p>
          </div>
        </section>

        <StageStepper active={active} />

        <div className="mx-auto max-w-7xl px-4 py-10">
          <p className="mb-8 text-sm text-muted-foreground">
            Stages 1 to 3 set the direction. Stages 4 to 6 bring the evidence back, so you can tell whether it worked.
          </p>

          {/* The front door: it serves every stage, so it sits above them */}
          <Link
            to={frontDoor.route}
            className="group mb-12 flex flex-col gap-4 rounded-xl border-2 p-6 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 sm:flex-row sm:items-center"
            style={{ borderColor: `${TEAL}33`, backgroundColor: `${TEAL}08`, ["--tw-ring-color" as string]: TEAL }}
          >
            <span className="self-start rounded-lg p-3" style={{ backgroundColor: `${TEAL}14` }}>
              <FrontIcon className="h-8 w-8" style={{ color: TEAL }} aria-hidden />
            </span>
            <div className="flex-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Every stage · {frontCard.mode}</p>
              <h2 className="text-2xl" style={{ color: TEAL, fontFamily: fonts.serif, fontWeight: 400 }}>{frontDoor.name}</h2>
              <p className="mt-1 text-muted-foreground">{frontCard.line}</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 font-medium" style={{ color: TEAL }}>
              Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </span>
          </Link>

          {STAGES.map((stage, i) => {
            const tint = STAGE_TINTS[stage.id];
            const tools = toolsAt(stage.id);
            const gap = STAGE_WITHOUT_A_TOOL[stage.id];
            return (
              <section key={stage.id} id={sectionId(stage.id)} aria-labelledby={`${sectionId(stage.id)}-h`} className="mb-12 scroll-mt-36 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-8">
                <div className="mb-4 self-start border-l-4 pl-3 lg:sticky lg:top-36" style={{ borderColor: tint }}>
                  <p className="text-xs font-bold uppercase tracking-wide" style={{ color: tint }}>Stage {i + 1}</p>
                  <h2 id={`${sectionId(stage.id)}-h`} className="text-2xl" style={{ color: TEAL, fontFamily: fonts.serif, fontWeight: 400 }}>{stage.label}</h2>
                  <p className="text-muted-foreground">{stage.question}</p>
                </div>
                <div>
                {tools.length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {tools.map((t) => <ToolCard key={t.key} tool={t} tint={tint} />)}
                  </div>
                ) : gap ? (
                  <p data-testid={`no-tool-${stage.id}`} className="rounded-lg border border-dashed border-border px-4 py-3 text-sm text-muted-foreground">
                    {gap.text}{" "}
                    {gap.links.map((l, j) => (
                      <span key={l.key}>
                        {j > 0 && " · "}
                        <Link to={toolByKey(l.key)!.route} className="font-medium hover:underline" style={{ color: TEAL }}>{l.label}</Link>
                      </span>
                    ))}
                  </p>
                ) : null}
                {stage.id === "intent" && (
                  <p className="mt-4 text-sm text-muted-foreground">
                    Not sure which canvas fits?{" "}
                    <Link to="/canvases" className="font-medium hover:underline" style={{ color: TEAL }}>The Canvas Catalogue recommends one</Link>.
                  </p>
                )}
                </div>
              </section>
            );
          })}

          {anyStage.length + extras.length > 0 && (
            <section id={sectionId("any")} aria-labelledby="stage-any-h" className="scroll-mt-36 lg:grid lg:grid-cols-[15rem_1fr] lg:gap-8">
              <div className="mb-4 self-start border-l-4 pl-3" style={{ borderColor: ANY_STAGE_TINT }}>
                <p className="text-xs font-bold uppercase tracking-wide" style={{ color: ANY_STAGE_TINT }}>Any stage</p>
                <h2 id="stage-any-h" className="text-2xl" style={{ color: TEAL, fontFamily: fonts.serif, fontWeight: 400 }}>A Blank Canvas</h2>
                <p className="text-muted-foreground">When the thinking does not fit a template yet.</p>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {anyStage.map((t) => <ToolCard key={t.key} tool={t} tint={ANY_STAGE_TINT} />)}
                {extras.map((x) => <ToolCard key={x.key} tool={x} card={x} tint={ANY_STAGE_TINT} />)}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AIToolsHub;
