import { File, Paths } from 'expo-file-system';
import { decodeData } from './model';

// Alternate complete snapshots so an interrupted native write retains the last good save.
const files = () => [new File(Paths.document, 'nua-learning-0.json'), new File(Paths.document, 'nua-learning-1.json')];
export async function readStorage(): Promise<string | null> {
  const candidates: { raw: string; revision: number }[] = [];
  let found = false;
  for (const file of files()) {
    if (!file.exists) continue;
    found = true;
    try { const raw = file.textSync(); candidates.push({ raw, revision: decodeData(raw).revision }); } catch { /* try the other saved snapshot */ }
  }
  if (found && !candidates.length) throw new Error('저장된 기록을 읽지 못했어요. 다시 시도해 주세요.');
  return candidates.sort((a, b) => b.revision - a.revision)[0]?.raw ?? null;
}
export async function writeStorage(raw: string) {
  const data = decodeData(raw);
  const file = files()[data.revision % 2];
  file.write(raw);
  if (file.textSync() !== raw) throw new Error('학습 기록을 저장하지 못했어요.');
}
export async function withStorageLock<T>(work: () => Promise<T>): Promise<T> { return work(); }
export function watchStorage(_refresh: () => void): () => void { return () => {}; }
