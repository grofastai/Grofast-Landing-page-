/**
 * How far the viewport has travelled through a pinned section, as 0..1.
 * `scrollableHeight` is the section's height minus one viewport.
 */
export function sectionProgress(scrollY, sectionTop, scrollableHeight) {
  if (scrollableHeight <= 0) return 1;
  const travelled = (scrollY - sectionTop) / scrollableHeight;
  return Math.min(1, Math.max(0, travelled));
}
