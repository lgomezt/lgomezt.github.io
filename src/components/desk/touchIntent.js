// Reserve vertical movement for the page, including after a pause.
export function isPageSwipe(dx, dy) {
  return Math.abs(dy) >= Math.abs(dx)
}
