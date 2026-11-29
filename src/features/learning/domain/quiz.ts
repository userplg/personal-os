/**
 * The order to show a question's options in. Lessons list the right answer in
 * any position (usually first), so options are shuffled, but deterministically
 * from the question id: the same question always shows the same order, which
 * keeps reviews fair and screenshots reproducible.
 */
export function optionOrder(questionId: string, count: number): number[] {
  // FNV-1a hash of the id as the seed…
  let seed = 2166136261;
  for (let i = 0; i < questionId.length; i++) {
    seed ^= questionId.charCodeAt(i);
    seed = Math.imul(seed, 16777619) >>> 0;
  }
  // …then a Fisher–Yates shuffle driven by a small PRNG (mulberry32).
  const random = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/** Score as a whole percentage, 0 when nothing was answered. */
export function percent(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100);
}
