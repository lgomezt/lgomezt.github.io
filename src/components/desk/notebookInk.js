// Pen routes in a 10 × 10 em-relative grid. Each pair is x across the
// letter and y down from the cap line. Spaces indicate a pen lift.
const routes = {
  I: '007090 4059 0999', P: '1019 105091735414', D: '1019 105093875919',
  A: '190099 0676', F: '1019 1090 1474', G: '804010052948977737',
  N: '19009980', W: '0029456980', L: '101999', C: '80401205295998',
  a: '86451607395786 7599', b: '0019 175585976929', c: '85451607396998',
  d: '86652607395987 7099', e: '177695751507296998', f: '90503329 0585',
  g: '85551507395986 75895829', h: '1019 17557599', i: '4669 4142',
  j: '7579 7273', k: '1219 851779', l: '3069', m: '1519 164549 468599',
  n: '1519 17658699', o: '6525072959988675', p: '1519 166586976929',
  r: '1519 176595', s: '85350677885919', t: '4079 0484', u: '1519397885 8599',
  v: '154985', w: '1529567985', y: '154986 8559', '’': '4162', ',': '5849',
  '.': '5959', '-': '1686',
}

// Construct a moving aperture over the original shaped DOM text. Measuring
// ranges preserves contextual alternates, spaces, line breaks and link targets.
function measure(paragraph) {
  const box = paragraph.getBoundingClientRect()
  const em = parseFloat(getComputedStyle(paragraph).fontSize)
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const letters = []
  let time = 0
  while (walker.nextNode()) {
    const node = walker.currentNode
    for (let i = 0; i < node.length; i++) {
      const char = node.data[i]
      if (/\s/.test(char)) { time += 0.55; continue }
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const rect = range.getBoundingClientRect()
      const x = rect.left - box.left
      const baseline = rect.top - box.top + em * .84
      const previous = letters.at(-1)
      if (previous && baseline > previous.baseline + em / 2) time += 1.5
      const points = []
      let length = 0
      for (const stroke of (routes[char] || '0099').split(' ')) {
        let last
        for (let j = 0; j < stroke.length; j += 2) {
          const px = x + rect.width * Number(stroke[j]) / 9
          let py = baseline - em * (9 - Number(stroke[j + 1])) * .077
          if (j === stroke.length - 2 && /[gjpy,]/.test(char) && stroke.endsWith('9')) {
            if (stroke !== '154986' && stroke !== '166586976929') py += em * (char === ',' ? .1 : .21)
          }
          const distance = last ? Math.hypot(px - last.x, py - last.y) : 0
          const count = Math.max(1, Math.ceil(distance / (em * .045)))
          for (let k = 1; k <= count; k++) {
            length += distance / count
            points.push({ x: px + ((last?.x ?? px) - px) * (1 - k / count),
              y: py + ((last?.y ?? py) - py) * (1 - k / count), length })
          }
          last = { x: px, y: py }
        }
      }
      const duration = (.45 + length / em) * (letters.length < 12 ? 2.8 : 1)
      letters.push({ start: time, duration, x, baseline, right: x + rect.width, points, length })
      time += duration + (/[.,]/.test(char) ? 2 : .14)
    }
  }
  return { letters, time, em }
}

const square = (x, y, w, h) => `M${x} ${y}h${w}v${h}h-${w}Z`

function paragraphWriter(p) {
  const { letters, time, em } = measure(p)
  const width = p.offsetWidth
  let previous
  return fraction => {
    const position = Math.max(0, Math.min(1, fraction))
    if (position === previous) return
    previous = position
    if (position === 0 || position === 1) {
      p.style.clipPath = position ? '' : 'inset(100%)'
      return
    }
    const t = position * time
    let index = 0
    while (index < letters.length && letters[index].start + letters[index].duration <= t) index++
    const letter = letters[index]
    if (!letter) {
      p.style.clipPath = ''
      return
    }
    const { x, baseline, duration, points, length } = letter
    const top = baseline - em * .9
    let path = square(-1, -1, width + 3, Math.max(0, top + 1))
    if (x > 0) path += square(-1, top, x + 1, em * 1.25)
    const progress = Math.max(0, (t - letter.start) / duration)
    const radius = em * (.11 + .16 * progress ** 7)
    for (const point of points) {
      if (point.length > length * progress) break
      const left = Math.max(x, point.x - radius)
      path += square(left, point.y - radius, Math.min(letter.right, point.x + radius) - left, radius * 2)
    }
    p.style.clipPath = `path('${path}')`
  }
}

// Keep paragraph breaks in reading order, even when a swipe skips many letters.
export function pageWriter(page) {
  const paragraphs = [...page.querySelectorAll('p')]
  const total = page.textContent.length
  let start = 0
  const writers = paragraphs.map(p => {
    const offset = start
    const length = p.textContent.length
    start += length
    const draw = paragraphWriter(p)
    return progress => draw((progress * total - offset) / length)
  })
  return progress => writers.forEach(draw => draw(progress))
}
