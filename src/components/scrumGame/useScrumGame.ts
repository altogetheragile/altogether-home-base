import { useReducer, useCallback } from 'react';
import type { ScrumState, ScrumAction } from './types';
import { initialScrumState } from './config';
import type { DayMove } from './types';
import { planSprint, moveBacklogStory, splitStory, estimateStory, startStory, addToSprint, assignDev, unassignDev, setTeam, setDefinitionOfDone, clearImpediment, acceptChange, declineChange, chooseEvent, runRemainingDays, reviewSprint, startNextSprint, endGame, setSprintLength, runDay as runDayWith, runSprintDay, placeInSlot, escalateImpediment, reorderBacklog, moveToDone } from './engine';

// The Sprint loop is built out slice by slice. Planning is live; daily execution,
// Review and Retro follow.
function reducer(state: ScrumState, action: ScrumAction): ScrumState {
  switch (action.type) {
    case 'START':
      // Re-seed the game with the chosen theme (nothing has happened yet at intro),
      // then open the one-time Refinement step.
      return { ...initialScrumState(action.themeId), phase: 'refine' };
    case 'SET_PHASE':
      return { ...state, phase: action.phase };
    case 'SET_SPRINT_LENGTH':
      return setSprintLength(state, action.devDays);
    case 'SET_TEAM':
      return setTeam(state, action.team);
    case 'SET_DOD':
      return setDefinitionOfDone(state, action.dod);
    case 'MOVE_STORY':
      return moveBacklogStory(state, action.storyId, action.dir);
    case 'SPLIT_STORY':
      return splitStory(state, action.storyId);
    case 'ESTIMATE_STORY':
      return estimateStory(state, action.storyId, action.points);
    case 'PLAN_SPRINT':
      return planSprint(state, action.goal, action.storyIds, action.length, action.goalItemIds, action.people);
    case 'MOVE_TO_DONE':
      return moveToDone(state, action.storyId);
    case 'START_STORY':
      return startStory(state, action.storyId);
    case 'ADD_TO_SPRINT':
      return addToSprint(state, action.storyId);
    case 'ASSIGN_DEV':
      return assignDev(state, action.devId, action.storyId);
    case 'UNASSIGN_DEV':
      return unassignDev(state, action.devId);
    case 'CLEAR_IMPEDIMENT':
      return clearImpediment(state);
    case 'ACCEPT_CHANGE':
      return acceptChange(state);
    case 'DECLINE_CHANGE':
      return declineChange(state);
    case 'CHOOSE_EVENT':
      return chooseEvent(state, action.index);
    case 'RUN_SPRINT_DAY':
      return action.move ? runDayWith(state, action.move) : runSprintDay(state, false);
    case 'PLACE_IN_SLOT':
      return placeInSlot(state, action.devId, action.slot);
    case 'ESCALATE':
      return escalateImpediment(state);
    case 'REORDER_BACKLOG':
      return reorderBacklog(state, action.storyId, action.toIndex);
    case 'RUN_TO_END':
      return runRemainingDays(state);
    case 'REVIEW_SPRINT':
      return reviewSprint(state);
    case 'NEXT_SPRINT':
      return startNextSprint(state, action.improvement);
    case 'END_GAME':
      return endGame(state);
    case 'RESET':
      return initialScrumState();
    default:
      return state;
  }
}

export function useScrumGame() {
  const [state, dispatch] = useReducer(reducer, undefined, initialScrumState);

  const start = useCallback((themeId?: string) => dispatch({ type: 'START', themeId }), []);
  const setPhase = useCallback((phase: ScrumState['phase']) => dispatch({ type: 'SET_PHASE', phase }), []);
  const setSprintLength = useCallback((devDays: number) => dispatch({ type: 'SET_SPRINT_LENGTH', devDays }), []);
  const planSprintAction = useCallback(
    (goal: string, storyIds: string[], length: number, goalItemIds?: string[], people?: Record<string, string[]>) => dispatch({ type: 'PLAN_SPRINT', goal, storyIds, length, goalItemIds, people }),
    [],
  );
  const moveStoryAction = useCallback((storyId: string, dir: 'up' | 'down') => dispatch({ type: 'MOVE_STORY', storyId, dir }), []);
  const splitStoryAction = useCallback((storyId: string) => dispatch({ type: 'SPLIT_STORY', storyId }), []);
  const estimateStoryAction = useCallback((storyId: string, points: number) => dispatch({ type: 'ESTIMATE_STORY', storyId, points }), []);
  const startStoryAction = useCallback((storyId: string) => dispatch({ type: 'START_STORY', storyId }), []);
  const moveToDoneAction = useCallback((storyId: string) => dispatch({ type: 'MOVE_TO_DONE', storyId }), []);
  const addToSprintAction = useCallback((storyId: string) => dispatch({ type: 'ADD_TO_SPRINT', storyId }), []);
  const setTeamAction = useCallback((team: ScrumState['team']) => dispatch({ type: 'SET_TEAM', team }), []);
  const setDodAction = useCallback((dod: ScrumState['definitionOfDone']) => dispatch({ type: 'SET_DOD', dod }), []);
  const assignDevAction = useCallback((devId: string, storyId: string) => dispatch({ type: 'ASSIGN_DEV', devId, storyId }), []);
  const unassignDevAction = useCallback((devId: string) => dispatch({ type: 'UNASSIGN_DEV', devId }), []);
  const clearImpedimentAction = useCallback(() => dispatch({ type: 'CLEAR_IMPEDIMENT' }), []);
  const acceptChangeAction = useCallback(() => dispatch({ type: 'ACCEPT_CHANGE' }), []);
  const declineChangeAction = useCallback(() => dispatch({ type: 'DECLINE_CHANGE' }), []);
  const chooseEventAction = useCallback((index: number) => dispatch({ type: 'CHOOSE_EVENT', index }), []);
  const runDay = useCallback((move?: DayMove) => dispatch({ type: 'RUN_SPRINT_DAY', move }), []);
  const placeInSlotAction = useCallback((devId: string, slot: string) => dispatch({ type: 'PLACE_IN_SLOT', devId, slot }), []);
  const escalate = useCallback(() => dispatch({ type: 'ESCALATE' }), []);
  const reorder = useCallback((storyId: string, toIndex: number) => dispatch({ type: 'REORDER_BACKLOG', storyId, toIndex }), []);
  const runToEnd = useCallback(() => dispatch({ type: 'RUN_TO_END' }), []);
  const reviewSprintAction = useCallback(() => dispatch({ type: 'REVIEW_SPRINT' }), []);
  const nextSprint = useCallback((improvement: string) => dispatch({ type: 'NEXT_SPRINT', improvement }), []);
  const endGameAction = useCallback(() => dispatch({ type: 'END_GAME' }), []);
  const reset = useCallback(() => dispatch({ type: 'RESET' }), []);

  return {
    state,
    start,
    setPhase,
    setSprintLength,
    planSprint: planSprintAction,
    startStory: startStoryAction,
    addToSprint: addToSprintAction,
    setTeam: setTeamAction,
    setDod: setDodAction,
    moveStory: moveStoryAction,
    splitStory: splitStoryAction,
    estimateStory: estimateStoryAction,
    assignDev: assignDevAction,
    unassignDev: unassignDevAction,
    clearImpediment: clearImpedimentAction,
    acceptChange: acceptChangeAction,
    declineChange: declineChangeAction,
    chooseEvent: chooseEventAction,
    runDay,
    moveToDone: moveToDoneAction,
    placeInSlot: placeInSlotAction,
    escalate,
    reorder,
    runToEnd,
    reviewSprint: reviewSprintAction,
    nextSprint,
    endGame: endGameAction,
    reset,
  };
}
