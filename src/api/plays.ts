import { request } from './client';
import { createUuid } from './deviceId';

export type PlayGame = 'repairman' | 'mart' | 'fruitstore';

export type RepairmanAttemptDetail = { piece_label: string; hold_ms: number; rotations: number; flips: number };
export type MartAttemptDetail = { step: 'meaning' | 'sound' | 'assemble'; chosen: string; expected: string; slot?: number; answer_word?: string };
export type FruitstoreAttemptDetail = {
  ordered: Record<string, number>;
  delivered_bundles: { kind: string; count: number }[];
};

type AttemptDetail = {
  repairman: RepairmanAttemptDetail;
  mart: MartAttemptDetail;
  fruitstore: FruitstoreAttemptDetail;
};

type PlayAttempt<G extends PlayGame> = { problem_key: string; attempt_no: number; correct: boolean; detail: AttemptDetail[G] };

type PlayBody<G extends PlayGame> = {
  session_id: string;
  game: G;
  stage_key: string;
  started_at: string;
  ended_at: string;
  cleared: boolean;
  attempts: PlayAttempt<G>[];
};

export function postPlay<G extends PlayGame>(play: PlayBody<G>) {
  return request<{ session_id: string }>('/plays', { method: 'POST', body: JSON.stringify(play) });
}

export type PlayRecorder<G extends PlayGame> = {
  attempt: (problemKey: string, correct: boolean, detail: AttemptDetail[G]) => void;
  finish: (cleared: boolean) => void;
};

// Collects one play of one stage and sends it once; a failed send must never interrupt the game.
export function startPlay<G extends PlayGame>(game: G, stageKey: string): PlayRecorder<G> {
  const sessionId = createUuid();
  const startedAt = new Date().toISOString();
  const attempts: PlayAttempt<G>[] = [];
  let finished = false;

  return {
    attempt(problemKey, correct, detail) {
      if (finished) return;
      const attemptNo = attempts.filter((attempt) => attempt.problem_key === problemKey).length + 1;
      attempts.push({ problem_key: problemKey, attempt_no: attemptNo, correct, detail });
    },
    finish(cleared) {
      if (finished) return;
      finished = true;
      if (!attempts.length) return;

      postPlay({
        session_id: sessionId,
        game,
        stage_key: stageKey,
        started_at: startedAt,
        ended_at: new Date().toISOString(),
        cleared,
        attempts
      }).catch((error) => console.warn('플레이 기록을 서버에 보내지 못했어요.', error));
    }
  };
}
