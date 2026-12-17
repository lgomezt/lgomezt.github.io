// A swipe should still scroll when it starts on a sheet or the notebook.
// Drag sideways, or pause briefly before moving in any direction.
export function isPageSwipe(dx, dy, elapsed) {
  return elapsed < 200 && Math.abs(dy) >= Math.abs(dx)
}
