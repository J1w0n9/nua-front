type Placement = { x: number; y: number; size: number };

/** Seeded scatter keeps quantities countable and prevents jitter on every render. */
export function scatterPack(count: number, width: number, height: number, seed: number): Placement[] {
  if (count <= 0) return [];
  const columns = Math.min(count, 3), rows = Math.ceil(count / columns);
  const size = Math.min(44 * width / 146, (width - 4 * columns) / columns, (height - 4 * rows) / rows);
  let random = seed >>> 0;
  const next = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return random / 4294967296;
  };
  for (let attempt = 0; attempt < 16; attempt++) {
    const result: Placement[] = [];
    for (let trial = 0; trial < 240 && result.length < count; trial++) {
      const x = 2 + next() * (width - size - 4);
      const y = 2 + next() * (height - size - 4);
      if (result.every(p => Math.abs(p.x - x) >= size + 2 || Math.abs(p.y - y) >= size + 2)) result.push({ x, y, size });
    }
    if (result.length === count) return result;
  }
  // A bounded fallback is useful for unusually narrow layouts.
  const cellW = width / columns, cellH = height / rows;
  const fallbackSize = Math.min(size, cellW - 4, cellH - 4);
  return Array.from({ length: count }, (_, i) => ({
    x: i % columns * cellW + 2 + next() * (cellW - fallbackSize - 4),
    y: Math.floor(i / columns) * cellH + 2 + next() * (cellH - fallbackSize - 4),
    size: fallbackSize,
  }));
}
