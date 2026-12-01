export const ITEM_KINDS = ['shell', 'pufferfish', 'clownfish', 'fish', 'seaweed'] as const;
export type ItemKind = typeof ITEM_KINDS[number];
export type Counts = Record<ItemKind, number>;
export const ITEM_NAMES: Record<ItemKind, string> = { shell: '조개', pufferfish: '복어', clownfish: '니모', fish: '물고기', seaweed: '해초' };
export const DEFAULT_KINDS: readonly ItemKind[] = ['shell', 'pufferfish', 'clownfish'];
export const emptyCounts = (): Counts => ({ shell: 0, pufferfish: 0, clownfish: 0, fish: 0, seaweed: 0 });
export const ORDERS: readonly Counts[] = [
  { shell: 2, pufferfish: 1, clownfish: 1, fish: 0, seaweed: 0 }, { shell: 3, pufferfish: 2, clownfish: 2, fish: 0, seaweed: 0 },
  { shell: 4, pufferfish: 3, clownfish: 3, fish: 0, seaweed: 0 },
];
export const ORDER_SIZES = ORDERS.map(order => order.shell + order.pufferfish + order.clownfish);
// Stable item IDs are independent of where a bundle appears on the shelf.
export const PACK_SIZES = [1, 4, 2, 5, 3, 6] as const;
export const ITEMS_PER_KIND = PACK_SIZES.reduce<number>((sum, size) => sum + size, 0);
export const SHELL_PACKS = ITEM_KINDS.flatMap(() => [...PACK_SIZES]);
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
export const CUSTOMER_COUNT = ORDER_SIZES.length;
export const REWARD = 3;
export const unlockedKinds = (totalServed: number): readonly ItemKind[] => ITEM_KINDS.slice(0, Math.min(ITEM_KINDS.length, 1 + Math.floor(totalServed / CUSTOMER_COUNT)));
export const newlyUnlockedKind = (totalServed: number): ItemKind | undefined => totalServed > 0 && totalServed % CUSTOMER_COUNT === 0 ? ITEM_KINDS[totalServed / CUSTOMER_COUNT] : undefined;

export type Correction = 'excess' | 'short' | null;
export type State = {
  screen: number;
  stockSeed: number;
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
export const orderFor = (state: Pick<State, 'screen' | 'completed'> & Partial<Pick<State, 'kinds'>>): Counts => {
  const customer = customerIndexFor(state);
  const amounts = [ORDERS[customer].shell, ORDERS[customer].pufferfish, ORDERS[customer].clownfish];
  const counts = emptyCounts();
  (state.kinds ?? DEFAULT_KINDS).forEach((kind, row) => { counts[kind] = amounts[row % amounts.length]; });
  return counts;
};
export const orderSize = (state: Pick<State, 'screen' | 'completed'> & Partial<Pick<State, 'kinds'>>) => orderItems(orderFor(state)).length;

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
  | { type: 'restart' };

export const emptyFloor = (): number[][] => Array.from({ length: 6 }, () => []);
export function createInitialState(totalServed = 0): State {
  const saved = Number.isSafeInteger(totalServed) && totalServed >= 0 ? totalServed : 0;
  const completed = saved % CUSTOMER_COUNT;
  return { screen: -1, stockSeed: 0, kinds: [], selected: [], floor: emptyFloor(), completed, totalServed: saved, coins: completed * REWARD, correction: null };
}
export const initialState: State = createInitialState();
/** Random order per visit/customer, stable while dragging or reviewing an order. */
export function stockPacks(state: Pick<State, 'kinds' | 'completed' | 'screen' | 'stockSeed'>): number[] {
  if (!state.kinds.length) return [];
  const customer = customerIndexFor(state);
  const order = orderFor(state);
  const packs = Array.from({ length: 6 }, (_, slot) => {
    const kind = state.kinds[slot % state.kinds.length];
    const kindIndex = ITEM_KINDS.indexOf(kind);
    const offset = (customer + kindIndex) % 3;
    const large = [3, 5, 1]; // sizes 5, 6, 4, rotated between kinds and customers
    const sequence = [large[offset], 0, large[(offset + 1) % 3], 2, large[(offset + 2) % 3], 4];
    // Keep every bundle unique while guaranteeing enough stock even with five kinds.
    const sufficient = sequence.findIndex(pack => PACK_SIZES[pack] >= order[kind]);
    [sequence[0], sequence[sufficient]] = [sequence[sufficient], sequence[0]];
    return kindIndex * PACK_SIZES.length + sequence[Math.floor(slot / state.kinds.length)];
  });
  let random = (state.stockSeed ^ Math.imul(customer + 1, 0x9e3779b9)) >>> 0;
  for (let i = packs.length - 1; i > 0; i--) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    const j = Math.floor(random / 4294967296 * (i + 1));
    [packs[i], packs[j]] = [packs[j], packs[i]];
  }
  return packs;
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
  const target = orderFor(state);
  if (action.type === 'toggle-kind') {
    if (state.screen !== -1 || !unlockedKinds(state.totalServed).includes(action.kind)) return state;
    const kinds = state.kinds.includes(action.kind) ? state.kinds.filter(kind => kind !== action.kind) : ITEM_KINDS.filter(kind => state.kinds.includes(kind) || kind === action.kind);
    return { ...state, kinds };
  }
  if (action.type === 'start') return state.screen === -1 && state.kinds.length > 0 && state.kinds.every(kind => unlockedKinds(state.totalServed).includes(kind)) ? { ...state, screen: 0, stockSeed: (action.seed ?? state.stockSeed) >>> 0 } : state;
  if (action.type === 'restart') return createInitialState(state.totalServed);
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
  if (state.screen === -1) return state;
  // Ignore callbacks from a screen that has already transitioned (double taps or queued timers).
  if (action.type !== 'advance' || action.fromScreen !== state.screen) return state;
  if (state.screen === 15 || state.screen === 19) return gameReducer(state, { type: 'shelf' });
  if (state.screen <= 6) return { ...state, screen: state.screen + 1 };
  if (state.screen === 11 || state.screen === 12) return { ...state, screen: state.screen + 1 };
  if (state.screen === 13) {
    const screen = hasExcess(state.selected, target) ? 15 : !orderMatches(state.selected, target) ? 19 : state.correction === 'excess' ? 18 : state.correction === 'short' ? 22 : 14;
    return { ...state, screen };
  }
  if (isSuccess(state.screen)) return { ...state, screen: 23, completed: state.completed + 1, totalServed: state.totalServed + 1, coins: state.coins + REWARD };
  if (state.screen === 23) return state.completed === CUSTOMER_COUNT ? { ...state, screen: 24 } : { ...state, screen: 0, selected: [], floor: emptyFloor(), correction: null };
  if (state.screen === 24) return createInitialState(state.totalServed);
  return state;
}

// Leave a visible pause after handover animations before changing the scene.
export const ORDER_MOVE_MS = 1000;
export const ORDER_OPEN_MS = 600;
export const BASKET_MOVE_MS = 1000;
export const CUSTOMER_ENTER_MS = 900;

export function transitionDelay(screen: number): number | null {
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
