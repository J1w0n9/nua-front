import { create } from 'zustand';
import { startTask, recordCheck, observe, finishTask, purchase, emptyData, type LearningData, type LearningGame, type Observation, type Check, type PurchaseResult } from '@/learning/model';
import { createRepository } from '@/learning/repository';
import { readStorage, writeStorage, withStorageLock, watchStorage } from '@/learning/storage';

const repository = createRepository({ read: readStorage, write: writeStorage, lock: withStorageLock });
type Event = (data: LearningData) => LearningData;
let tail: Promise<unknown> = Promise.resolve();
let failed: Event[] = [];
let initialization: Promise<void> | undefined;
const errorText = (error: unknown) => error instanceof Error ? error.message : '기록 저장을 다시 시도해 주세요.';
export const useLearningStore = create<{ data: LearningData; ready: boolean; error: string | null; pending: number }>(() => ({ data: emptyData(), ready: false, error: null, pending: 0 }));
function publish(data: LearningData) { useLearningStore.setState(state => data.revision >= state.data.revision ? { data } : {}); }
export function initializeLearning() {
  if (!initialization) initialization = repository.load().then(data => { publish(data); useLearningStore.setState({ ready: true, error: null }); }).catch(error => { initialization = undefined; useLearningStore.setState({ error: errorText(error) }); });
  return initialization;
}
export function subscribeLearningStorage() { return watchStorage(() => { repository.load().then(publish).catch(error => useLearningStore.setState({ error: errorText(error) })); }); }
function enqueue(event: Event) {
  useLearningStore.setState(s => ({ pending: s.pending + 1 }));
  tail = tail.then(async () => {
    try {
      if (failed.length) { failed.push(event); return; }
      const result = await repository.run(data => ({ data: event(data), value: null }));
      publish(result.data);
    } catch (error) { failed.push(event); useLearningStore.setState({ error: errorText(error) }); }
    finally { useLearningStore.setState(s => ({ pending: s.pending - 1 })); }
  });
}
export function retryLearningSave() {
  if (!useLearningStore.getState().ready) return initializeLearning();
  tail = tail.then(async () => {
    const pending = failed; failed = [];
    for (let i = 0; i < pending.length; i++) {
      try { const result = await repository.run(data => ({ data: pending[i](data), value: null })); publish(result.data); }
      catch (error) { failed = pending.slice(i); useLearningStore.setState({ error: errorText(error) }); return; }
    }
    try { publish(await repository.load()); useLearningStore.setState({ error: null }); }
    catch (error) { useLearningStore.setState({ error: errorText(error) }); }
  });
  return tail;
}
let counter = 0;
export function beginLearningTask(game: LearningGame, title: string, level: string) {
  const startedAt = Date.now();
  const id = `${game}-${startedAt}-${++counter}-${Math.random().toString(36).slice(2)}`;
  enqueue(data => startTask(data, { id, game, title, level, startedAt }));
  return id;
}
export const logLearningCheck = (id: string | null, check: Check) => { if (id) enqueue(data => recordCheck(data, id, check)); };
export const logLearningAction = (id: string | null, kind: Observation) => { if (id) enqueue(data => observe(data, id, kind)); };
export const completeLearningTask = (id: string | null) => { const at = Date.now(); if (id) enqueue(data => finishTask(data, id, at)); };
export function buyLearningReport(game: LearningGame): Promise<PurchaseResult> {
  const transaction = tail.then(async () => {
    if (!useLearningStore.getState().ready || failed.length || useLearningStore.getState().error) throw new Error('기록 저장을 완료한 뒤 다시 구매해 주세요.');
    const result = await repository.run(data => { const result = purchase(data, game, Date.now()); return { data: result.data, value: result }; });
    publish(result.data);
    return result.value;
  });
  tail = transaction.catch(() => {});
  return transaction;
}
