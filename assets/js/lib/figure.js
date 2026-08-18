import { countAt, formatCount } from './counter.js';

/**
 * Split a display figure into its animatable parts.
 * "2.6M" -> { prefix: '', target: 2.6, decimals: 1, suffix: 'M' }
 */
export function parseFigure(raw) {
  const m = String(raw).match(/^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const [, prefix, digits, suffix] = m;
  const target = Number(digits.replace(/,/g, ''));
  if (!Number.isFinite(target)) return null;
  return { prefix, suffix, target, decimals: (digits.split('.')[1] || '').length };
}

/**
 * The figure part-way through its count-up.
 *
 * Interpolation runs on the value scaled to a whole number, because counting a
 * decimal directly rounds it away: 2.6 would step 0,1,2,3 and never show a
 * tenth. Scaling to 26 and dividing back keeps every intermediate frame right.
 */
export function figureAt(raw, progress) {
  const f = parseFigure(raw);
  if (!f) return String(raw);
  const scale = 10 ** f.decimals;
  const value = countAt(progress, 0, Math.round(f.target * scale));
  const shown = f.decimals ? (value / scale).toFixed(f.decimals) : formatCount(value);
  return f.prefix + shown + f.suffix;
}
