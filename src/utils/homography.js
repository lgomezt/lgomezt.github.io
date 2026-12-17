/**
 * Computes an exact CSS `matrix3d(...)` string (`transform-origin: 0 0`) that
 * maps a canonical `srcW x srcH` 2D DOM plane onto an arbitrary 4-corner
 * perspective quad `[topLeft, topRight, bottomRight, bottomLeft]` in pixel space.
 */
export function solveHomographyMatrix3d(srcW, srcH, dstQuadPx) {
  const src = [
    [0, 0],
    [srcW, 0],
    [srcW, srcH],
    [0, srcH],
  ]

  // Build 8x8 linear system A * h = b for [h11, h12, h13, h21, h22, h23, h31, h32]
  const A = []
  const b = []
  for (let i = 0; i < 4; i++) {
    const [u, v] = src[i]
    const [x, y] = dstQuadPx[i]
    A.push([u, v, 1, 0, 0, 0, -u * x, -v * x])
    b.push(x)
    A.push([0, 0, 0, u, v, 1, -u * y, -v * y])
    b.push(y)
  }

  // Gaussian elimination with partial pivoting
  const n = 8
  for (let col = 0; col < n; col++) {
    let pivotRow = col
    let maxVal = Math.abs(A[col][col])
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(A[row][col])
      if (val > maxVal) {
        maxVal = val
        pivotRow = row
      }
    }
    if (pivotRow !== col) {
      ;[A[col], A[pivotRow]] = [A[pivotRow], A[col]]
      ;[b[col], b[pivotRow]] = [b[pivotRow], b[col]]
    }

    const piv = A[col][col] || 1e-12
    for (let j = col; j < n; j++) A[col][j] /= piv
    b[col] /= piv

    for (let row = 0; row < n; row++) {
      if (row === col) continue
      const factor = A[row][col]
      if (factor === 0) continue
      for (let j = col; j < n; j++) {
        A[row][j] -= factor * A[col][j]
      }
      b[row] -= factor * b[col]
    }
  }

  const [h11, h12, h13, h21, h22, h23, h31, h32] = b
  // Column-major 4x4 CSS matrix3d
  return `matrix3d(${[
    h11, h21, 0, h31,
    h12, h22, 0, h32,
    0,   0,   1, 0,
    h13, h23, 0, 1,
  ]
    .map((v) => Number(v.toFixed(8)))
    .join(',')})`
}
