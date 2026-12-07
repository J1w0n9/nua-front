export const ITEM_KINDS = ['shell', 'pufferfish', 'clownfish', 'fish', 'seaweed'] as const;
export type ItemKind = typeof ITEM_KINDS[number];
export type Counts = Record<ItemKind, number>;
export const ITEM_NAMES: Record<ItemKind, string> = { shell: '조개', pufferfish: '복어', clownfish: '니모', fish: '물고기', seaweed: '해초' };
export const DEFAULT_KINDS: readonly ItemKind[] = ['shell', 'pufferfish', 'clownfish'];
export const emptyCounts = (): Counts => ({ shell: 0, pufferfish: 0, clownfish: 0, fish: 0, seaweed: 0 });
// Six copies of each size let a challenge offer multiple small bundles without
// reusing item IDs. Only six of these catalog bundles are displayed at a time.
export const PACK_SIZES = Array.from({ length: 6 }, () => [1, 4, 2, 5, 3, 6]).flat();
export const ITEMS_PER_KIND = PACK_SIZES.reduce((sum, size) => sum + size, 0);
export const SHELL_PACKS = ITEM_KINDS.flatMap(() => PACK_SIZES);
export const itemKind = (id: number): ItemKind => ITEM_KINDS[Math.floor(id / ITEMS_PER_KIND)];
export const countItems = (ids: readonly number[]): Counts => ids.reduce<Counts>((counts, id) => {
  counts[itemKind(id)]++; return counts;
}, { shell: 0, pufferfish: 0, clownfish: 0, fish: 0, seaweed: 0 });
export const describeCounts = (counts: Counts) => ITEM_KINDS.filter(kind => counts[kind] > 0).map(kind => `${ITEM_NAMES[kind]} ${counts[kind]}개`).join(', ');
export const describeItems = (ids: readonly number[]) => describeCounts(countItems(ids));
export const orderItems = (order: Counts) => ITEM_KINDS.flatMap((kind, i) => Array.from({ length: order[kind] }, (_, n) => i * ITEMS_PER_KIND + n));
export const orderMatches = (ids: readonly number[], order: Counts) => {
  const counts = countItems(ids); return ITEM_KINDS.every(kind => counts[kind] === order[kind]);
};
export const hasExcess = (ids: readonly number[], order: Counts) => {
  const counts = countItems(ids); return ITEM_KINDS.some(kind => counts[kind] > order[kind]);
};
export const STOCK_SIZE = SHELL_PACKS.reduce<number>((sum, size) => sum + size, 0);
export const packShells = (pack: number): number[] => {
  if (!Number.isInteger(pack) || pack < 0 || pack >= SHELL_PACKS.length) return [];
  const start = SHELL_PACKS.slice(0, pack).reduce<number>((sum, size) => sum + size, 0);
  return Array.from({ length: SHELL_PACKS[pack] }, (_, i) => start + i);
};
export const CUSTOMER_COUNT = 3;
export const AQUARIUM_STAGE_COUNT = 5;
export const AQUARIUM_CUSTOMER_GOAL = AQUARIUM_STAGE_COUNT * CUSTOMER_COUNT;
/** The home map uses the furthest cleared customer, never the replay's local position. */
export function aquariumStages(totalServed: number) {
  const served = Number.isSafeInteger(totalServed) ? Math.max(0, Math.min(AQUARIUM_CUSTOMER_GOAL, totalServed)) : 0;
  return Array.from({ length: AQUARIUM_STAGE_COUNT }, (_, index) => ({
    stage: index + 1,
    kind: ITEM_KINDS[index],
    completed: Math.max(0, Math.min(CUSTOMER_COUNT, served - index * CUSTOMER_COUNT)),
    unlocked: served >= index * CUSTOMER_COUNT,
    startAt: served >= (index + 1) * CUSTOMER_COUNT ? index * CUSTOMER_COUNT : Math.max(served, index * CUSTOMER_COUNT),
  }));
}
export const ENDING_SCREEN = 26;
export const ORDER_INVITE = -3;
export const ITEM_SELECTION = -1;
export const SELECTION_CLOSE = -2;
export const ORDER_RETURN = -4;
export const SELECTION_MOTION_MS = 650;
export const REWARD = 3;
export const unlockedKinds = (totalServed: number): readonly ItemKind[] => ITEM_KINDS.slice(0, Math.min(ITEM_KINDS.length, 1 + Math.floor(totalServed / CUSTOMER_COUNT)));
export const newlyUnlockedKind = (totalServed: number): ItemKind | undefined => totalServed > 0 && totalServed % CUSTOMER_COUNT === 0 ? ITEM_KINDS[totalServed / CUSTOMER_COUNT] : undefined;

export type Correction = 'excess' | 'short' | null;
export type State = {
  screen: number;
  stockSeed: number;
  previousOrders: Counts[];
  kinds: ItemKind[];
  selected: number[];
  floor: number[][];
  completed: number;
  totalServed: number;
  coins: number;
  correction: Correction;
};
/** Reward screens still show the order just completed, not the next customer's order. */
export const customerIndexFor = (state: Pick<State, 'screen' | 'completed'>) => Math.min(CUSTOMER_COUNT - 1, Math.max(0, state.completed - (state.screen >= 23 ? 1 : 0)));
type OrderState = Pick<State, 'screen' | 'completed'> & Partial<Pick<State, 'kinds' | 'totalServed' | 'stockSeed' | 'previousOrders'>>;
/** Rewards have already incremented totalServed, but must keep the solved puzzle. */
export const servedForOrder = (state: OrderState) => Math.max(0, (state.totalServed ?? state.completed) - (state.screen >= 23 ? 1 : 0));
/** Quantity range and requested-kind count grow with completed three-guest stages. */
export function orderDifficulty(state: OrderState) {
  const stage = Math.min(AQUARIUM_STAGE_COUNT, Math.floor(servedForOrder(state) / CUSTOMER_COUNT) + 1);
  const guest = customerIndexFor(state);
  const profiles = [[1, 1, 1], [1, 1, 2], [1, 2, 3], [2, 2, 3], [2, 3, 3]];
  return { stage, min: stage <= 2 ? 2 : stage <= 4 ? 3 : 4, max: stage === 1 ? 4 : stage <= 3 ? 5 : 6, kinds: profiles[Math.min(stage, profiles.length) - 1][guest] };
}

function plannedOrder(state: OrderState): { counts: Counts; focus: ItemKind } {
  const pool = state.kinds ?? DEFAULT_KINDS;
  const counts = emptyCounts();
  const difficulty = orderDifficulty(state);
  const history = state.previousOrders ?? [];
  const last = history.at(-1), beforeLast = history.at(-2);
  let random = ((state.stockSeed ?? 0) ^ Math.imul(servedForOrder(state) + 1, 0x85ebca6b)) >>> 0;
  random = Math.imul(random ^ (random >>> 16), 0x7feb352d);
  random = Math.imul(random ^ (random >>> 15), 0x846ca68b);
  random = (random ^ (random >>> 16)) >>> 0;
  const next = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return random / 4294967296;
  };
  const candidates = [...pool];
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  // Prefer kinds not requested by the preceding guest, whenever the child has
  // selected alternatives. Equal priorities retain the seeded shuffled order.
  candidates.sort((a, b) => Number((last?.[a] ?? 0) > 0) - Number((last?.[b] ?? 0) > 0));
  const requested = candidates.slice(0, difficulty.kinds);
  const focus = requested[0] ?? 'shell';
  for (const kind of requested) {
    // Only the focus can request six: it owns at least two stock slots. Other
    // kinds must fit a non-matching, sufficiently large bundle in one slot.
    const max = kind === focus ? difficulty.max : Math.min(5, difficulty.max);
    const allowed = Array.from({ length: max - difficulty.min + 1 }, (_, i) => difficulty.min + i);
    const different = allowed.filter(n => n !== last?.[kind]);
    const varied = beforeLast && last && beforeLast[kind] > 0 && last[kind] === beforeLast[kind] + 1
      ? different.filter(n => n !== last[kind] + 1) : different;
    const quantities = varied.length ? varied : different;
    counts[kind] = quantities[Math.floor(next() * quantities.length)];
  }
  return { counts, focus };
}
export function challengeFor(state: OrderState): { kind: ItemKind; target: number } {
  const { counts, focus } = plannedOrder(state);
  return { kind: focus, target: counts[focus] };
}
export const orderFor = (state: OrderState): Counts => plannedOrder(state).counts;
/** Append a completed order only for the next guest; keep reward/review stable. */
export const completedOrdersFor = (state: State): Counts[] => state.screen === 23 || state.screen === 24
  ? [...(state.previousOrders ?? []), orderFor(state)].slice(-2) : state.previousOrders ?? [];
export const orderSize = (state: OrderState) => orderItems(orderFor(state)).length;
export const orderReviewState = (state: State): State => ({ ...state, screen: 4, completed: customerIndexFor(state), totalServed: servedForOrder(state) });

export type Action =
  | { type: 'toggle-kind'; kind: ItemKind }
  | { type: 'start'; seed?: number }
  | { type: 'advance'; fromScreen: number }
  | { type: 'stage-pack'; pack: number; slot: number }
  | { type: 'move-floor'; from: number; to: number }
  | { type: 'basket-floor'; slot: number }
  | { type: 'split-floor'; slot: number }
  | { type: 'return-floor'; slot: number }
  | { type: 'unbasket'; slot: number }
  | { type: 'move-item'; from: number; id: number; to: number | 'basket' | 'shelf' }
  | { type: 'deliver' }
  | { type: 'counter' }
  | { type: 'shelf' }
  | { type: 'replay' }
  | { type: 'restart' };

export const emptyFloor = (): number[][] => Array.from({ length: 6 }, () => []);
export function createInitialState(totalServed = 0, previousOrders: Counts[] = []): State {
  const saved = Number.isSafeInteger(totalServed) && totalServed >= 0 ? totalServed : 0;
  const completed = saved % CUSTOMER_COUNT;
  return { screen: saved >= AQUARIUM_CUSTOMER_GOAL ? ENDING_SCREEN : 0, stockSeed: 0, previousOrders: previousOrders.slice(-2).map(order => ({ ...order })), kinds: [], selected: [], floor: emptyFloor(), completed, totalServed: saved, coins: completed * REWARD, correction: null };
}
export const initialState: State = createInitialState();
/** Random order per visit/customer, stable while dragging or reviewing an order. */
export function stockPacks(state: Pick<State, 'kinds' | 'completed' | 'screen' | 'stockSeed'> & Partial<Pick<State, 'totalServed' | 'previousOrders'>>): number[] {
  if (!state.kinds.length) return [];
  const order = orderFor(state);
  const challenge = challengeFor(state);
  let random = (state.stockSeed ^ Math.imul(servedForOrder(state) + 1, 0x9e3779b9)) >>> 0;
  const nextRandom = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return random / 4294967296;
  };
  const shuffle = <T,>(values: T[]): T[] => {
    for (let i = values.length - 1; i > 0; i--) {
      const j = Math.floor(nextRandom() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  };
  const bundles: { kind: ItemKind; size: number }[] = [];
  for (const kind of state.kinds) {
    const target = order[kind];
    const slots = kind === challenge.kind ? 7 - state.kinds.length : 1;
    const allowed = [1, 2, 3, 4, 5, 6].filter(size => size !== target);
    // Requested kinds with one slot need a larger bundle. Unrequested selected
    // kinds keep random stock as sorting distractors (their target is zero).
    const options = shuffle(slots === 1 ? allowed.filter(size => size > target) : allowed);
    const sizes = Array.from({ length: slots }, (_, i) => options[i % options.length]);
    // Multi-slot orders can merge or split. Keep enough stock even if a shuffle
    // starts with small sizes (for example 1+2 for a six-item order).
    if (sizes.reduce((sum, size) => sum + size, 0) < target) sizes[0] = Math.max(...allowed);
    for (const size of sizes) bundles.push({ kind, size });
  }
  const used = new Set<number>();
  const packs = bundles.map(({ kind, size }) => {
    const local = PACK_SIZES.findIndex((n, i) => n === size && !used.has(ITEM_KINDS.indexOf(kind) * PACK_SIZES.length + i));
    const pack = ITEM_KINDS.indexOf(kind) * PACK_SIZES.length + local;
    used.add(pack);
    return pack;
  });
  return shuffle(packs);
}
export const availablePack = (state: State, pack: number) => {
  if (!Number.isInteger(pack) || pack < 0 || pack >= SHELL_PACKS.length || !stockPacks(state).includes(pack)) return [];
  const occupied = new Set([...state.selected, ...state.floor.flat()]);
  return packShells(pack).filter(id => !occupied.has(id));
};
const validSlot = (slot: number) => Number.isInteger(slot) && slot >= 0 && slot < 6;
export const canStack = (destination: readonly number[], source: readonly number[]) =>
  source.length > 0 && (destination.length === 0 || itemKind(destination[0]) === itemKind(source[0]));

/** Plan the entire unpacking first: never lose a partial basket when space runs out. */
export function unpackBasket(state: State, slot: number): number[][] | null {
  if (!validSlot(slot) || state.selected.length === 0) return null;
  const groups = ITEM_KINDS.map(kind => state.selected.filter(id => itemKind(id) === kind)).filter(group => group.length);
  const first = groups.findIndex(group => canStack(state.floor[slot], group));
  if (first < 0) return null;
  const floor = state.floor.map(group => [...group]);
  floor[slot].push(...groups.splice(first, 1)[0]);
  for (const group of groups) {
    const empty = floor.findIndex(items => items.length === 0);
    if (empty < 0) return null;
    floor[empty] = group;
  }
  return floor;
}
export const isShelf = (screen: number) => [7, 8, 9, 10, 16, 17, 20, 21].includes(screen);
export const isSuccess = (screen: number) => [14, 18, 22].includes(screen);

function shelfScreen(items: number[], correction: Correction, target: Counts) {
  if (orderMatches(items, target)) return correction === 'excess' ? 17 : correction === 'short' ? 21 : 9;
  if (correction === 'excess') return 16;
  if (correction === 'short') return 20;
  return items.length === 0 ? 7 : hasExcess(items, target) ? 10 : 8;
}

/** All rewards and quantities are driven by the game, never by presentation timers. */
export function gameReducer(state: State, action: Action): State {
  if (state.screen === ENDING_SCREEN) return action.type === 'replay' ? createInitialState() : state;
  const target = orderFor(state);
  if (action.type === 'toggle-kind') {
    if (state.screen !== ITEM_SELECTION || !unlockedKinds(state.totalServed).includes(action.kind)) return state;
    const kinds = state.kinds.includes(action.kind) ? state.kinds.filter(kind => kind !== action.kind) : ITEM_KINDS.filter(kind => state.kinds.includes(kind) || kind === action.kind);
    return { ...state, kinds };
  }
  if (action.type === 'start') return state.screen === ITEM_SELECTION && state.kinds.length > 0 && state.kinds.every(kind => unlockedKinds(state.totalServed).includes(kind)) ? { ...state, screen: SELECTION_CLOSE, stockSeed: (action.seed ?? state.stockSeed) >>> 0 } : state;
  if (action.type === 'restart') return createInitialState(state.totalServed, completedOrdersFor(state));
  if (action.type === 'stage-pack') {
    if (!isShelf(state.screen)) return state;
    const slot = action.slot;
    if (!validSlot(slot)) return state;
    const added = availablePack(state, action.pack);
    if (!canStack(state.floor[slot], added)) return state;
    const floor = state.floor.map((group, i) => i === slot ? [...group, ...added] : group);
    return { ...state, floor };
  }
  if (['move-floor', 'basket-floor', 'split-floor', 'return-floor'].includes(action.type)) {
    if (!isShelf(state.screen)) return state;
    const slot = action.type === 'move-floor' ? action.from : 'slot' in action ? action.slot : -1;
    if (!validSlot(slot) || state.floor[slot].length === 0) return state;
    const floor = state.floor.map(group => [...group]);
    if (action.type === 'move-floor') {
      if (!validSlot(action.to) || action.to === slot || !canStack(floor[action.to], floor[slot])) return state;
      floor[action.to].push(...floor[slot]);
      floor[slot] = [];
    } else if (action.type === 'basket-floor') {
      const selected = [...state.selected, ...floor[slot]];
      floor[slot] = [];
      return { ...state, floor, selected, screen: shelfScreen(selected, state.correction, target) };
    } else if (action.type === 'split-floor') {
      const empty = floor.findIndex(group => group.length === 0);
      if (floor[slot].length < 2 || empty < 0) return state;
      floor[empty] = [floor[slot].pop()!];
    } else {
      floor[slot] = [];
    }
    return { ...state, floor };
  }
  if (action.type === 'unbasket') {
    if (!isShelf(state.screen) || state.selected.length === 0 || !validSlot(action.slot)) return state;
    const floor = unpackBasket(state, action.slot);
    if (!floor) return state;
    return { ...state, selected: [], floor, screen: shelfScreen([], state.correction, target) };
  }
  if (action.type === 'move-item') {
    if (!isShelf(state.screen) || !validSlot(action.from) || !state.floor[action.from].includes(action.id)) return state;
    if (typeof action.to === 'number' && (!validSlot(action.to) || action.to === action.from || !canStack(state.floor[action.to], [action.id]))) return state;
    const floor = state.floor.map((group, i) => i === action.from ? group.filter(id => id !== action.id) : [...group]);
    if (typeof action.to === 'number') floor[action.to].push(action.id);
    const selected = action.to === 'basket' ? [...state.selected, action.id] : state.selected;
    return { ...state, floor, selected, screen: shelfScreen(selected, state.correction, target) };
  }
  if (action.type === 'deliver') return state.screen === 12 && state.selected.length > 0 ? { ...state, screen: 13 } : state;
  if (action.type === 'counter') return isShelf(state.screen) && state.selected.length > 0 ? { ...state, screen: 11 } : state;
  if (action.type === 'shelf') {
    if (![12, 15, 19].includes(state.screen)) return state;
    const correction = state.screen === 15 ? 'excess' : state.screen === 19 ? 'short' : state.correction;
    return { ...state, correction, screen: shelfScreen(state.selected, correction, target) };
  }
  if (state.screen === ITEM_SELECTION) return state;
  // Ignore callbacks from a screen that has already transitioned (double taps or queued timers).
  if (action.type !== 'advance' || action.fromScreen !== state.screen) return state;
  if (state.screen === 1) return { ...state, screen: ORDER_INVITE };
  if (state.screen === ORDER_INVITE) return { ...state, screen: ITEM_SELECTION };
  if (state.screen === SELECTION_CLOSE) return { ...state, screen: ORDER_RETURN };
  if (state.screen === ORDER_RETURN) return { ...state, screen: 2 };
  if (state.screen === 15 || state.screen === 19) return gameReducer(state, { type: 'shelf' });
  if (state.screen >= 0 && state.screen <= 6) return { ...state, screen: state.screen + 1 };
  if (state.screen === 11 || state.screen === 12) return { ...state, screen: state.screen + 1 };
  if (state.screen === 13) {
    const screen = hasExcess(state.selected, target) ? 15 : !orderMatches(state.selected, target) ? 19 : state.correction === 'excess' ? 18 : state.correction === 'short' ? 22 : 14;
    return { ...state, screen };
  }
  if (isSuccess(state.screen)) return { ...state, screen: 23, completed: state.completed + 1, totalServed: state.totalServed + 1, coins: state.coins + REWARD };
  if (state.screen === 23) {
    if (state.totalServed >= AQUARIUM_CUSTOMER_GOAL) return { ...state, screen: ENDING_SCREEN, previousOrders: completedOrdersFor(state) };
    return state.completed === CUSTOMER_COUNT ? { ...state, screen: 24 } : { ...state, screen: 0, previousOrders: completedOrdersFor(state), kinds: [], selected: [], floor: emptyFloor(), correction: null };
  }
  if (state.screen === 24) return createInitialState(state.totalServed, completedOrdersFor(state));
  return state;
}

// Leave a visible pause after handover animations before changing the scene.
export const ORDER_MOVE_MS = 1000;
export const ORDER_OPEN_MS = 600;
export const BASKET_MOVE_MS = 1000;
export const CUSTOMER_ENTER_MS = 900;

export function transitionDelay(screen: number): number | null {
  if (screen === ORDER_INVITE) return ORDER_MOVE_MS + 1400;
  if (screen === SELECTION_CLOSE) return SELECTION_MOTION_MS + 200;
  if (screen === ORDER_RETURN) return ORDER_MOVE_MS + 400;
  if (screen === 0) return CUSTOMER_ENTER_MS + 1400;
  if ([1, 2].includes(screen)) return 2000;
  if (screen === 24) return 3200;
  if ([15, 19].includes(screen)) return 4500;
  if (screen === 4) return 3000;
  if (screen === 23) return 3000;
  if (screen === 3) return ORDER_MOVE_MS + ORDER_OPEN_MS + 600;
  if (screen === 5) return 1200;
  if (screen === 6) return 2000;
  if ([11, 13].includes(screen)) return BASKET_MOVE_MS + 800;
  if (isSuccess(screen)) return 2500;
  return null;
}
