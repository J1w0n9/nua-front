export const LEARNING_KEY = 'nua.learning.v1';
export async function readStorage(): Promise<string | null> { return window.localStorage.getItem(LEARNING_KEY); }
export async function writeStorage(raw: string) { window.localStorage.setItem(LEARNING_KEY, raw); }
export async function withStorageLock<T>(work: () => Promise<T>): Promise<T> {
  // One lock for all tabs prevents concurrent purchases from spending the same coins.
  if (!navigator.locks) throw new Error('기록 저장을 지원하는 최신 브라우저에서 열어 주세요.');
  return navigator.locks.request('nua-learning-wallet', work);
}
export function watchStorage(refresh: () => void) {
  const listener = (event: StorageEvent) => { if (event.key === LEARNING_KEY || event.key === null) refresh(); };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}
