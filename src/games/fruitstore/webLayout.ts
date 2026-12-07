import { containsPoint } from './interaction';

export const WEB_STAGE = { width: 1100, height: 619 };
export const WEB_SHELF = { x: 25, y: 75, w: 522, h: 400.2 };
export const webPacks = (packs: readonly number[]) => packs.map((index, slot) => ({
  index,
  x: WEB_SHELF.x + (21 + slot % 2 * 172) * 1.45,
  y: WEB_SHELF.y + (22 + Math.floor(slot / 2) * 80) * 1.45,
  w: 211.7,
  h: 107.3,
}));
export const WEB_FLOOR = { x: 25, y: 480, w: 660, h: 112 };
export const WEB_FLOOR_SLOTS = Array.from({ length: 6 }, (_, i) => ({ x: 32 + i * 108, y: 492, w: 100, h: 90 }));
export const WEB_BASKET = { x: 715, y: 425, w: 160, h: 116 };
export function webFloorSlotAt(x: number, y: number) {
  if (!containsPoint(WEB_FLOOR, x, y)) return null;
  return Math.min(5, Math.floor((x - WEB_FLOOR.x) / (WEB_FLOOR.w / 6)));
}
export function isWideShellLayout(platform: string, width: number, height: number, touchPhone = false) {
  return platform === 'web' && !touchPhone && width >= 900 && width > height;
}

export const WEB_COUNTER_TARGET = { x: 895, y: 230, w: 185, h: 300 };
export const WEB_COUNTER_BASKET = { x: 460, y: 410, w: 145, h: 105 };
export const WEB_CUSTOMER = { x: 725, y: 315, w: 230, h: 255 };
