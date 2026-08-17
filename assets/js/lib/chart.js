/**
 * Points of the growth arc, revealed up to `progress`.
 *
 * This is a visual arc between two verified endpoints — not per-video data.
 * Per-video figures are not held, which is why there is no parameter for them.
 */
export function arcPoints({ from, to, steps, progress, width, height, padding }) {
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;
  const revealed = Math.max(0, Math.min(1, progress)) * steps;
  const points = [];

  for (let i = 0; i <= steps; i++) {
    if (i > revealed && i - 1 >= revealed) break;
    const t = Math.min(i, revealed) / steps;
    // Ease-out so early videos move the needle less than later ones.
    const eased = 1 - Math.pow(1 - t, 1.8);
    points.push({
      x: padding + innerW * t,
      y: padding + innerH * (1 - eased),
    });
  }
  return points;
}
