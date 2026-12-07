import { decodeData, type LearningData } from './model';
export type Mutation<T> = (data: LearningData) => { data: LearningData; value: T };
export type Storage = { read: () => Promise<string | null>; write: (raw: string) => Promise<void>; lock: <T>(work: () => Promise<T>) => Promise<T> };
export function createRepository(storage: Storage) {
  let tail: Promise<unknown> = Promise.resolve();
  return {
    load: async () => decodeData(await storage.read()),
    run<T>(mutation: Mutation<T>): Promise<{ data: LearningData; value: T }> {
      const work = tail.then(() => storage.lock(async () => {
        const previous = decodeData(await storage.read());
        const result = mutation(previous);
        if (result.data !== previous) await storage.write(JSON.stringify(result.data));
        return result;
      }));
      tail = work.catch(() => {});
      return work;
    },
  };
}
