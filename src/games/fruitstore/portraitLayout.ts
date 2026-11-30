import { ITEM_KINDS, DEFAULT_KINDS, type ItemKind } from './game';
import { BASKET } from './interaction';

/** Coordinates from design images / 조개가게 (390 × 844). */
export const PORTRAIT = { width: 390, height: 844 };
export const PORTRAIT_BASKET = BASKET;
export const shelfSlots = (kinds: readonly ItemKind[]) => kinds.flatMap((kind, row) => [0, 1, 2].map(column => ({
  index: ITEM_KINDS.indexOf(kind) * 3 + column,
  quantity: column + 1,
  x: 42 + column * 104,
  y: 147 + 40 + (row + 1) * 192 / kinds.length - Math.min(48, 192 / kinds.length - 4) + 1,
  w: 94,
  h: Math.min(58, 192 / kinds.length - 4),
})));
export const SHELF_SLOTS = shelfSlots(DEFAULT_KINDS);

export function portraitGeometry(width: number, height: number) {
  const scale = Math.max(0, Math.min(width / PORTRAIT.width, height / PORTRAIT.height));
  return { scale, width: PORTRAIT.width * scale, height: PORTRAIT.height * scale };
}
