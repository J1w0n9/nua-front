import { availablePack, describeCounts, orderFor, isSuccess, type State, type Action } from '../games/fruitstore/game';
import { beginLearningTask, logLearningAction, logLearningCheck, completeLearningTask } from '../store/useLearningStore';

// Observe accepted reducer transitions; rejected drops and duplicate callbacks earn nothing.
export function trackAquarium(previous: State, next: State, action: Action, taskId: string | null): string | null {
  if (previous === next) return taskId;
  if (action.type === 'replay' || action.type === 'restart') return null;
  if (action.type === 'start') {
    const order = orderFor(next);
    const kinds = Object.values(order).filter(Boolean).length;
    const count = Object.values(order).reduce((n, value) => n + value, 0);
    return beginLearningTask('fruitstore', describeCounts(order), `수족관 ${Math.floor(next.totalServed / 3) + 1}단계 / ${kinds}종류 ${count}개`);
  }
  if (previous.screen === 13 && next.screen !== 13) {
    logLearningCheck(taskId, { skill: '종류와 수량 맞추기', correct: isSuccess(next.screen) });
    if (!isSuccess(next.screen)) logLearningAction(taskId, 'retry');
  }
  if (next.totalServed > previous.totalServed) completeLearningTask(taskId);
  const mergeSlot = action.type === 'move-floor' || action.type === 'move-item' || action.type === 'stock-item'
    ? action.to : action.type === 'stage-pack' || action.type === 'unbasket' ? action.slot : null;
  if (typeof mergeSlot === 'number' && previous.floor[mergeSlot]?.length) logLearningAction(taskId, 'merge');
  const split = action.type === 'split-floor'
    || action.type === 'move-item' && previous.floor[action.from]?.length > 1
    || action.type === 'stock-item' && availablePack(previous, action.pack).length > 1;
  if (split) logLearningAction(taskId, 'split');
  return taskId;
}
