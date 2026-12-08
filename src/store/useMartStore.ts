import { create } from 'zustand';
import { beginLearningTask, completeLearningTask } from './useLearningStore';
import { startPlay, type PlayRecorder } from '@/api/plays';
import { MART_CORNER_ORDER, MART_STAGE_STEPS } from '@/enums';
import type { MartCornerId, MartStageStep, MartWordStatus } from '@/enums';
import { getWordCorner, isCornerCompleted, MART_UNLOCK_ALL } from '@/data/martWords';

interface MartState {
  taskId: string | null;
  play: PlayRecorder<'mart'> | null;
  cornerStatus: Record<MartCornerId, MartWordStatus>;
  completedWords: ReadonlySet<string>;
  activeWord: string | null;
  stageStep: MartStageStep;
  startStage: (word: string) => void;
  advanceStep: () => void;
  goBackStep: () => void;
  completeStage: () => void;
  resumePlay: () => void;
  leaveStage: () => void;
}

const INITIAL_CORNER_STATUS: Record<MartCornerId, MartWordStatus> = {
  grocery: 'unlocked',
  household: MART_UNLOCK_ALL ? 'unlocked' : 'locked',
  electronics: MART_UNLOCK_ALL ? 'unlocked' : 'locked',
};

export const useMartStore = create<MartState>((set, get) => ({
  cornerStatus: INITIAL_CORNER_STATUS,
  completedWords: new Set(),
  activeWord: null,
  taskId: null,
  play: null,
  stageStep: 'meetWord',

  startStage: (word) => {
    get().play?.finish(false);
    set({ activeWord: word, stageStep: 'meetWord', taskId: beginLearningTask('mart', word, `마트 ${word}`), play: startPlay('mart', word) });
  },

  // Coming back to an unfinished word keeps its step, so a new play starts from there.
  resumePlay: () => {
    const { activeWord, play } = get();
    if (activeWord && !play) set({ play: startPlay('mart', activeWord) });
  },

  leaveStage: () => {
    get().play?.finish(false);
    set({ play: null });
  },

  advanceStep: () => {
    const { stageStep } = get();
    const currentIndex = MART_STAGE_STEPS.indexOf(stageStep);
    const nextStep = MART_STAGE_STEPS[currentIndex + 1];
    if (nextStep) set({ stageStep: nextStep });
  },

  goBackStep: () => {
    const { stageStep } = get();
    const currentIndex = MART_STAGE_STEPS.indexOf(stageStep);
    if (currentIndex > 0) {
      const previousStep = MART_STAGE_STEPS[currentIndex - 1];
      set({ stageStep: previousStep });
    }
  },

  completeStage: () => {
    const { activeWord, completedWords, cornerStatus } = get();
    if (!activeWord) return;

    completeLearningTask(get().taskId);
    get().play?.finish(true);
    const nextCompleted = new Set(completedWords);
    nextCompleted.add(activeWord);

    const cornerId = getWordCorner(activeWord);
    const nextCornerStatus = { ...cornerStatus };

    if (isCornerCompleted(cornerId, nextCompleted)) {
      nextCornerStatus[cornerId] = 'completed';
      const cornerIndex = MART_CORNER_ORDER.indexOf(cornerId);
      const nextCorner = MART_CORNER_ORDER[cornerIndex + 1];
      if (nextCorner && nextCornerStatus[nextCorner] === 'locked') {
        nextCornerStatus[nextCorner] = 'unlocked';
      }
    }

    set({ completedWords: nextCompleted, cornerStatus: nextCornerStatus, play: null });
  },
}));
