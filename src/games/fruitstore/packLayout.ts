type Placement = { x: number; y: number; size: number };

/** Align items within each compartment; bundle positions are still shuffled by stockPacks. */
export function countablePack(count: number, width: number, height: number): Placement[] {
  if (count <= 0) return [];
  const columns = Math.min(count, 3), rows = Math.ceil(count / columns);
  const gap = 4 * width / 146;
  // Reserve the same 3x2 grid even for a single item: a larger bundle must not
  // make its fish smaller, and extracting one must not resize the others.
  const size = Math.min(44 * width / 146, (width - 8 - gap * 2) / 3, (height - 4 - gap) / 2);
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const cells = Math.min(columns, count - row * columns);
    return {
      x: (width - cells * size - (cells - 1) * gap) / 2 + i % columns * (size + gap),
      y: (height - rows * size - (rows - 1) * gap) / 2 + row * (size + gap),
      size,
    };
  });
}
