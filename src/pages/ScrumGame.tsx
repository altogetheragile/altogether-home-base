import { useEffect } from 'react';
import { useScrumGame } from '@/components/scrumGame/useScrumGame';
import { ScrumIntro } from '@/components/scrumGame/ScrumIntro';
import { RefinementScreen } from '@/components/scrumGame/RefinementScreen';
import { SprintPlanning } from '@/components/scrumGame/SprintPlanning';
import { SprintBoard } from '@/components/scrumGame/SprintBoard';
import { SprintReview } from '@/components/scrumGame/SprintReview';
import { SprintRetro } from '@/components/scrumGame/SprintRetro';
import { ScrumFinal } from '@/components/scrumGame/ScrumFinal';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import { useZooCopy } from '@/components/zooGame/useZooCopy';
import { SprintLoop } from '@/components/scrumGame/SprintLoop';

/** The Scrum Simulation: intro -> Sprint Planning -> Sprint execution (board +
 *  daily Run + burndown) -> Review -> Retrospective -> next Sprint. */
export default function ScrumGame() {
  // The Scrum one-pager is the zoo game's, and so are its words: edits made in the zoo's copy editor
  // live in zoo_copy and apply here too. If they cannot load, the board shows its defaults.
  useZooCopy();
  const {
    state, start, setPhase, setSprintLength, setTeam, setDod, moveStory, splitStory, estimateStory, planSprint, addToSprint, assignDev, unassignDev, startStory, moveToDone, placeInSlot, escalate, reorder,
    acceptChange, declineChange, chooseEvent, runDay, runToEnd, reviewSprint,
    nextSprint, endGame, reset,
  } = useScrumGame();

  // Each phase is its own screen, so start it at the top - otherwise moving from a
  // long screen (Refinement, Planning) into the next lands mid-page, scrolled down.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [state.phase]);

  const renderPhase = () => {
    switch (state.phase) {
      case 'intro':
        return <ScrumIntro onStart={start} />;
      case 'refine':
        return <RefinementScreen state={state} onSetDod={setDod} onSetSprintLength={setSprintLength} onMoveStory={moveStory} onSplitStory={splitStory} onEstimate={estimateStory} onPlan={() => setPhase('planning')} onBack={state.sprints.length === 0 ? () => setPhase('intro') : undefined} />;
      case 'planning':
        return <SprintPlanning state={state} onCommit={planSprint} onSetTeam={setTeam} onSetDod={setDod} onMoveStory={moveStory} onEstimate={estimateStory} onSplitStory={splitStory} onBack={state.sprints.length === 0 ? () => setPhase('refine') : undefined} />;
      case 'sprint':
        return <SprintBoard state={state} onAddToSprint={addToSprint} onAcceptChange={acceptChange} onDeclineChange={declineChange} onChooseEvent={chooseEvent} onRunDay={() => runDay()} onAssignDev={assignDev} onUnassignDev={unassignDev} onPlaceInSlot={placeInSlot} onStartStory={startStory} onMoveToDone={moveToDone} onEscalate={escalate} onReorder={reorder} onRunToEnd={runToEnd} onReview={reviewSprint} />;
      case 'review':
        return <SprintReview state={state} onContinue={() => setPhase('retro')} onEnd={endGame} />;
      case 'retro':
        return <SprintRetro state={state} onChoose={nextSprint} onSetDod={setDod} onEnd={endGame} onSetSprintLength={setSprintLength} />;
      case 'final':
        return <ScrumFinal state={state} onReset={reset} />;
      default:
        return <SprintPlanning state={state} onCommit={planSprint} onSetTeam={setTeam} onSetDod={setDod} onMoveStory={moveStory} onEstimate={estimateStory} onSplitStory={splitStory} onBack={state.sprints.length === 0 ? () => setPhase('refine') : undefined} />;
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <Navigation />
      <main className="flex-1">
        {state.phase !== 'intro' && state.phase !== 'final' && (
          <SprintLoop phase={state.phase} sprintNumber={state.currentSprint?.number ?? state.sprints.length + 1} />
        )}
        {renderPhase()}
      </main>
      <Footer />
    </div>
  );
}
