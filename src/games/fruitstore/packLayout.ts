type Placement = { x: number; y: number; size: number };

/** Align items within each compartment; bundle positions are still shuffled by stockPacks. */
export function countablePack(count: number, width: number, height: number): Placement[] {
  if (count <= 0) return [];
  const columns = Math.min(count, 3), rows = Math.ceil(count / columns);
  const gap = 4 * width / 146;
  const size = Math.min(44 * width / 146, (width - 8 - gap * (columns - 1)) / columns, (height - 4 - gap * (rows - 1)) / rows);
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
