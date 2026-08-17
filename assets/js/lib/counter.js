/** The follower count at a given scroll progress, as a whole number. */
export function countAt(progress, from, to) {
  return Math.round(from + (to - from) * progress);
}

/** Group a count with commas for display. */
export function formatCount(n) {
  return n.toLocaleString('en-US');
}
