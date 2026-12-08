import { create } from 'zustand';
import { beginLearningTask, logLearningCheck, logLearningAction, completeLearningTask } from './useLearningStore';

import { startPlay, type PlayRecorder } from '@/api/plays';

import { findStage, initialPieces, STAGES } from '@/games/repairman/game/stages';

type RepairmanState = {
  stageId: number;
  taskId: string | null;
  rewarded: boolean;
  placed: Record<string, boolean>;
  turns: Record<string, number>;
  flipped: Record<string, boolean>;
  snaps: number;
  misses: number;
  play: PlayRecorder<'repairman'> | null;
  grabbedAt: Record<string, number>;
  rotations: Record<string, number>;
  flips: Record<string, number>;
  openStage: (stageId: number) => void;
  reset: () => void;
  snap: (id: string) => void;
  unsnap: (id: string) => void;
  rotate: (id: string) => void;
  flip: (id: string) => void;
  miss: (id: string) => void;
  grab: (id: string) => void;
  leave: () => void;
};

function createSession(stageId: number) {
  const pieces = initialPieces(findStage(stageId));
  const placed: Record<string, boolean> = {};
  const turns: Record<string, number> = {};
  const flipped: Record<string, boolean> = {};

  for (const piece of pieces) {
    placed[piece.id] = false;
    turns[piece.id] = piece.initialTurns;
    flipped[piece.id] = piece.initialFlipped;
  }

  return { stageId, placed, turns, flipped, snaps: 0, misses: 0, grabbedAt: {}, rotations: {}, flips: {} };
}

// Each drop is one attempt at that piece; rotations and flips count since the piece's previous drop.
function recordDrop(state: RepairmanState, id: string, correct: boolean) {
  state.play?.attempt(id, correct, {
    piece_label: id,
    hold_ms: state.grabbedAt[id] ? Date.now() - state.grabbedAt[id] : 0,
    rotations: state.rotations[id] ?? 0,
    flips: state.flips[id] ?? 0
  });
  return { rotations: { ...state.rotations, [id]: 0 }, flips: { ...state.flips, [id]: 0 } };
}

function begin(stageId: number) {
  const stage = findStage(stageId);
  return beginLearningTask('repairman', `${stageId}. ${stage.name}`, `수리공 ${stageId}단계`);
}

export const useRepairmanStore = create<RepairmanState>((set, get) => ({
  ...createSession(STAGES[0].id),
  taskId: null,
  rewarded: false,
  play: null,
  openStage: (stageId) => {
    get().play?.finish(false);
    set({ ...createSession(stageId), taskId: begin(stageId), rewarded: false, play: startPlay('repairman', String(stageId)) });
  },
  reset: () => {
    const state = get();
    state.play?.finish(false);
    const taskId = state.rewarded || !state.taskId ? begin(state.stageId) : state.taskId;
    if (!state.rewarded) logLearningAction(taskId, 'retry');
    set({ ...createSession(state.stageId), taskId, rewarded: false, play: startPlay('repairman', String(state.stageId)) });
  },
  snap: (id) => {
    const state = get();
    if (!(id in state.placed) || state.placed[id]) return;
    const placed = { ...state.placed, [id]: true };
    logLearningCheck(state.taskId, { skill: '조각 놓기', correct: true, key: `piece-${id}` });
    const complete = Object.values(placed).every(Boolean);
    if (complete && !state.rewarded) completeLearningTask(state.taskId);
    const counters = recordDrop(state, id, true);
    if (complete) state.play?.finish(true);
    set({ ...counters, placed, snaps: state.snaps + 1, rewarded: state.rewarded || complete });
  },
  unsnap: (id) => set(state => ({ placed: { ...state.placed, [id]: false }, snaps: Math.max(0, state.snaps - 1) })),
  rotate: (id) => {
    logLearningAction(get().taskId, 'rotate');
    set(state => ({ turns: { ...state.turns, [id]: (state.turns[id] + 1) % 4 }, rotations: { ...state.rotations, [id]: (state.rotations[id] ?? 0) + 1 } }));
  },
  flip: (id) => {
    logLearningAction(get().taskId, 'flip');
    set(state => ({ flipped: { ...state.flipped, [id]: !state.flipped[id] }, flips: { ...state.flips, [id]: (state.flips[id] ?? 0) + 1 } }));
  },
  miss: (id) => {
    const state = get();
    logLearningCheck(state.taskId, { skill: '조각 놓기', correct: false });
    set({ ...recordDrop(state, id, false), misses: state.misses + 1 });
  },
  grab: (id) => set(state => ({ grabbedAt: { ...state.grabbedAt, [id]: Date.now() } })),
  leave: () => {
    get().play?.finish(false);
    set({ play: null });
  },
}));
