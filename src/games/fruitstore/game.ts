export const ITEM_KINDS = ['shell', 'coral', 'pearl', 'fish', 'seaweed'] as const;
export type ItemKind = typeof ITEM_KINDS[number];
export type Counts = Record<ItemKind, number>;
export const ITEM_NAMES: Record<ItemKind, string> = { shell: '조개', coral: '산호', pearl: '진주', fish: '물고기', seaweed: '해초' };
export const DEFAULT_KINDS: readonly ItemKind[] = ['shell', 'coral', 'pearl'];
export const emptyCounts = (): Counts => ({ shell: 0, coral: 0, pearl: 0, fish: 0, seaweed: 0 });
export const ORDERS: readonly Counts[] = [
  { shell: 2, coral: 3, pearl: 1, fish: 0, seaweed: 0 }, { shell: 1, coral: 2, pearl: 2, fish: 0, seaweed: 0 },
  { shell: 3, coral: 1, pearl: 2, fish: 0, seaweed: 0 }, { shell: 2, coral: 2, pearl: 3, fish: 0, seaweed: 0 },
];
export const ORDER_SIZES = ORDERS.map(order => order.shell + order.coral + order.pearl);
// Each shelf row contains one kind, with one-, two-, and three-item bundles.
export const SHELL_PACKS = [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3] as const;
export const itemKind = (id: number): ItemKind => ITEM_KINDS[Math.floor(id / 6)];
export const countItems = (ids: readonly number[]): Counts => ids.reduce<Counts>((counts, id) => {
  counts[itemKind(id)]++; return counts;
}, { shell: 0, coral: 0, pearl: 0, fish: 0, seaweed: 0 });
export const describeCounts = (counts: Counts) => ITEM_KINDS.filter(kind => counts[kind] > 0).map(kind => `${ITEM_NAMES[kind]} ${counts[kind]}개`).join(', ');
export const describeItems = (ids: readonly number[]) => describeCounts(countItems(ids));
export const orderItems = (order: Counts) => ITEM_KINDS.flatMap((kind, i) => Array.from({ length: order[kind] }, (_, n) => i * 6 + n));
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

export type Correction = 'excess' | 'short' | null;
export type State = {
  screen: number;
  kinds: ItemKind[];
  selected: number[];
  floor: number[][];
  completed: number;
  coins: number;
  correction: Correction;
};
/** Reward screens still show the order just completed, not the next customer's order. */
export const orderFor = (state: Pick<State, 'screen' | 'completed'> & Partial<Pick<State, 'kinds'>>): Counts => {
  const customer = Math.min(CUSTOMER_COUNT - 1, Math.max(0, state.completed - (state.screen >= 23 ? 1 : 0)));
  const amounts = [ORDERS[customer].shell, ORDERS[customer].coral, ORDERS[customer].pearl];
  const counts = emptyCounts();
  (state.kinds ?? DEFAULT_KINDS).forEach((kind, row) => { counts[kind] = amounts[row % amounts.length]; });
  return counts;
};
export const orderSize = (state: Pick<State, 'screen' | 'completed'> & Partial<Pick<State, 'kinds'>>) => orderItems(orderFor(state)).length;

export type Action =
  | { type: 'toggle-kind'; kind: ItemKind }
  | { type: 'start' }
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
export const initialState: State = { screen: -1, kinds: [], selected: [], floor: emptyFloor(), completed: 0, coins: 0, correction: null };
export const availablePack = (state: State, pack: number) => {
  if (!Number.isInteger(pack) || pack < 0 || pack >= SHELL_PACKS.length || !state.kinds.includes(ITEM_KINDS[Math.floor(pack / 3)])) return [];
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
    if (state.screen !== -1 || !ITEM_KINDS.includes(action.kind)) return state;
    const kinds = state.kinds.includes(action.kind) ? state.kinds.filter(kind => kind !== action.kind) : ITEM_KINDS.filter(kind => state.kinds.includes(kind) || kind === action.kind);
    return { ...state, kinds };
  }
  if (action.type === 'start') return state.screen === -1 && state.kinds.length > 0 ? { ...state, screen: 0 } : state;
  if (action.type === 'restart') return { ...initialState, selected: [], floor: emptyFloor() };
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
  if (isSuccess(state.screen)) return { ...state, screen: 23, completed: state.completed + 1, coins: state.coins + REWARD };
  if (state.screen === 23) return state.completed === CUSTOMER_COUNT ? { ...state, screen: 24 } : { ...state, screen: 0, selected: [], floor: emptyFloor(), correction: null };
  if (state.screen === 24) return { ...state, screen: 25 };
  return state;
}

export function transitionDelay(screen: number): number | null {
  if ([0, 1, 2].includes(screen)) return 1100;
  if (screen === 24) return 1800;
  if ([15, 19].includes(screen)) return 4500;
  if ([4, 23].includes(screen)) return 3000;
  if (screen === 3) return 850;
  if ([5, 6, 11].includes(screen)) return 650;
  if (screen === 13) return 900;
  if (isSuccess(screen)) return 2500;
  return null;
}
