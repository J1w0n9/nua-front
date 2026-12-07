export const GAME_IDS = ['repairman', 'mart', 'fruitstore'] as const;
export type LearningGame = typeof GAME_IDS[number];
export const REPORT_PRICE = 10;
export const GAME_INFO = {
  repairman: { title: '수리공', reward: 5, unit: '퍼즐', purpose: '모양과 위치를 비교하고, 회전과 뒤집기로 조각을 맞추는 활동이에요.', checks: '조각 놓기', help: '다시 조립하기' },
  mart: { title: '마트', reward: 5, unit: '단어', purpose: '그림의 뜻과 단어의 소리를 연결하고, 자음과 모음으로 글자를 만드는 활동이에요.', checks: '뜻 퀴즈, 소리 퀴즈, 글자 조립', help: '소리 다시 듣기' },
  fruitstore: { title: '꼬마 수족관', reward: 3, unit: '주문', purpose: '종류와 수량을 구분하고, 묶음을 합치거나 나누어 주문을 맞추는 활동이에요.', checks: '주문 전달', help: '주문서 다시 보기' },
} as const;
export type Observation = 'help' | 'retry' | 'merge' | 'split' | 'rotate' | 'flip';
export type Check = { skill: string; correct: boolean; key?: string };
export type LearningTask = {
  id: string; game: LearningGame; title: string; level: string; startedAt: number; finishedAt?: number;
  checks: Check[]; observations: Record<Observation, number>;
};
export type CoinLot = { taskId: string; game: LearningGame; earned: number; remaining: number; at: number };
export type LearningReport = { id: string; game: LearningGame; purchasedAt: number; cost: number; tasks: LearningTask[]; spent: { taskId: string; game: LearningGame; amount: number }[] };
export type LearningData = { version: 1; revision: number; tasks: LearningTask[]; lots: CoinLot[]; reports: LearningReport[] };
export const emptyData = (): LearningData => ({ version: 1, revision: 0, tasks: [], lots: [], reports: [] });
export const emptyObservations = (): Record<Observation, number> => ({ help: 0, retry: 0, merge: 0, split: 0, rotate: 0, flip: 0 });
export function balance(data: LearningData, game?: LearningGame) { return data.lots.reduce((n, lot) => n + (!game || game === lot.game ? lot.remaining : 0), 0); }
const changed = (data: LearningData, patch: Partial<LearningData>): LearningData => ({ ...data, ...patch, revision: data.revision + 1 });
export function startTask(data: LearningData, task: Pick<LearningTask, 'id' | 'game' | 'title' | 'level' | 'startedAt'>): LearningData {
  if (data.tasks.some(t => t.id === task.id)) return data;
  return changed(data, { tasks: [...data.tasks, { ...task, checks: [], observations: emptyObservations() }] });
}
function updateTask(data: LearningData, id: string, update: (task: LearningTask) => LearningTask): LearningData {
  const task = data.tasks.find(t => t.id === id);
  if (!task || task.finishedAt !== undefined) return data;
  const next = update(task);
  return next === task ? data : changed(data, { tasks: data.tasks.map(t => t.id === id ? next : t) });
}
export function recordCheck(data: LearningData, id: string, check: Check): LearningData {
  return updateTask(data, id, task => check.key && task.checks.some(c => c.key === check.key) ? task : { ...task, checks: [...task.checks, check] });
}
export function observe(data: LearningData, id: string, kind: Observation): LearningData {
  return updateTask(data, id, task => ({ ...task, observations: { ...task.observations, [kind]: task.observations[kind] + 1 } }));
}
export function finishTask(data: LearningData, id: string, at: number): LearningData {
  const task = data.tasks.find(t => t.id === id);
  if (!task || task.finishedAt !== undefined || !task.checks.some(c => c.correct) || data.lots.some(l => l.taskId === id)) return data;
  return changed(data, {
    tasks: data.tasks.map(t => t.id === id ? { ...t, finishedAt: at } : t),
    lots: [...data.lots, { taskId: id, game: task.game, earned: GAME_INFO[task.game].reward, remaining: GAME_INFO[task.game].reward, at }],
  });
}
export function completedTasks(data: LearningData, game: LearningGame) { return data.tasks.filter(t => t.game === game && t.finishedAt !== undefined).sort((a, b) => a.finishedAt! - b.finishedAt!); }
export function hasNewRecords(data: LearningData, game: LearningGame) {
  const latest = data.reports.filter(r => r.game === game).at(-1);
  return completedTasks(data, game).some(t => !latest?.tasks.some(saved => saved.id === t.id));
}
export type PurchaseResult = { data: LearningData; report?: LearningReport; reason?: 'no-records' | 'already-owned' | 'insufficient' };
export function purchase(data: LearningData, game: LearningGame, at: number): PurchaseResult {
  const tasks = completedTasks(data, game);
  if (!tasks.length) return { data, reason: 'no-records' };
  if (!hasNewRecords(data, game)) return { data, report: data.reports.filter(r => r.game === game).at(-1), reason: 'already-owned' };
  if (balance(data) < REPORT_PRICE) return { data, reason: 'insufficient' };
  let needed = REPORT_PRICE;
  const spent: LearningReport['spent'] = [];
  // Lots are appended in completion transaction order, including ties in timestamps.
  const lots = data.lots.map(lot => {
    const amount = Math.min(needed, lot.remaining); needed -= amount;
    if (amount) spent.push({ taskId: lot.taskId, game: lot.game, amount });
    return amount ? { ...lot, remaining: lot.remaining - amount } : lot;
  });
  const report: LearningReport = { id: `report-${game}-${data.revision + 1}`, game, purchasedAt: at, cost: REPORT_PRICE, tasks: JSON.parse(JSON.stringify(tasks)), spent };
  return { data: changed(data, { lots, reports: [...data.reports, report] }), report };
}
export function summarize(tasks: LearningTask[]) {
  const checks = tasks.flatMap(t => t.checks);
  const correct = checks.filter(c => c.correct).length;
  const skills = [...new Set(checks.map(c => c.skill))].map(skill => {
    const entries = checks.filter(c => c.skill === skill);
    return { skill, correct: entries.filter(c => c.correct).length, attempts: entries.length };
  });
  return { completed: tasks.length, attempts: checks.length, correct, rate: checks.length ? Math.round(correct / checks.length * 100) : null,
    firstTry: tasks.filter(t => t.checks.length > 0 && t.checks.every(c => c.correct)).length,
    observations: tasks.reduce((sum, t) => Object.fromEntries(Object.keys(sum).map(k => [k, sum[k as Observation] + t.observations[k as Observation]])) as Record<Observation, number>, emptyObservations()), skills };
}
export function comparison(tasks: LearningTask[]) {
  // Compare only repeated tasks with the same difficulty key; small samples remain descriptive.
  const condition = (task: LearningTask) => `${task.level}|${[...new Set(task.checks.map(c => c.skill))].sort().join('|')}`;
  const levels = [...new Set(tasks.map(condition))];
  const group = levels.map(level => tasks.filter(t => condition(t) === level)).filter(t => t.length >= 6).sort((a, b) => b.at(-1)!.finishedAt! - a.at(-1)!.finishedAt!)[0];
  if (!group) return null;
  return { level: group[0].level, before: summarize(group.slice(-6, -3)), after: summarize(group.slice(-3)) };
}

// Reject unsupported or damaged saves instead of silently clearing earned coins and purchases.
export function decodeData(raw: string | null): LearningData {
  if (raw === null) return emptyData();
  const d = JSON.parse(raw) as LearningData;
  const num = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
  const str = (v: unknown) => typeof v === 'string' && v.length > 0;
  const game = (v: unknown) => GAME_IDS.includes(v as LearningGame);
  const task = (t: LearningTask) => t && str(t.id) && game(t.game) && str(t.title) && str(t.level) && num(t.startedAt) && (t.finishedAt === undefined || num(t.finishedAt) && t.finishedAt >= t.startedAt) && Array.isArray(t.checks) && t.checks.every(c => str(c.skill) && typeof c.correct === 'boolean' && (c.key === undefined || str(c.key))) && t.observations && Object.keys(emptyObservations()).every(k => num(t.observations[k as Observation]));
  if (!d || d.version !== 1 || !num(d.revision) || !Array.isArray(d.tasks) || !d.tasks.every(task) || new Set(d.tasks.map(t => t.id)).size !== d.tasks.length || !Array.isArray(d.lots) || !d.lots.every(l => str(l.taskId) && game(l.game) && l.earned === GAME_INFO[l.game].reward && num(l.remaining) && l.remaining <= l.earned && num(l.at) && d.tasks.some(t => t.id === l.taskId && t.game === l.game && t.finishedAt !== undefined)) || new Set(d.lots.map(l => l.taskId)).size !== d.lots.length || !Array.isArray(d.reports) || !d.reports.every(r => str(r.id) && game(r.game) && num(r.purchasedAt) && r.cost === REPORT_PRICE && Array.isArray(r.tasks) && r.tasks.length > 0 && r.tasks.every(t => task(t) && t.game === r.game && t.finishedAt !== undefined) && Array.isArray(r.spent) && r.spent.every(s => game(s.game) && str(s.taskId) && num(s.amount)) && r.spent.reduce((n, s) => n + s.amount, 0) === REPORT_PRICE)) throw new Error('저장된 학습 기록을 읽을 수 없어요. 기록을 지우지 않고 다시 확인해 주세요.');
  if (d.lots.reduce((n, l) => n + l.earned - l.remaining, 0) !== d.reports.length * REPORT_PRICE) throw new Error('코인 기록을 확인할 수 없어요. 다시 시도해 주세요.');
  return d;
}
