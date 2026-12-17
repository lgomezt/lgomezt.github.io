// Meet at the same fan on either side of the route change. The originals
// can start anywhere on the desk, including where a visitor dragged them.
const fan = [
  { id: 'paper-under-2', angle: -17 },
  { id: 'paper-under-1', angle: 1 },
  { id: 'paper-top', angle: 17 },
]

const canFly = () =>
  typeof Element.prototype.animate === 'function' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

function inFlight(sheet, index, origin) {
  const x = window.innerWidth * (.5 + (index - 1) * .17)
  const y = window.innerHeight * (index === 1 ? .46 : .54)
  const width = Math.min(window.innerWidth * (window.innerWidth < 760 ? .52 : .32), window.innerHeight * .48)
  const dx = x - origin.left - sheet.offsetWidth / 2
  const dy = y - origin.top - sheet.offsetHeight / 2
  return `translate3d(${dx}px, ${dy}px, 0) rotate(${fan[index].angle}deg) scale(${width / sheet.offsetWidth})`
}

export async function openResearch(stage, navigate) {
  if (!stage || !canFly()) return navigate('/research')
  if (stage.hasAttribute('data-flying')) return
  const sheets = fan.map(({ id }) => stage.querySelector(`[data-prop-id="${id}"]`))
  if (sheets.some(sheet => !sheet?.offsetHeight)) return navigate('/research')

  stage.setAttribute('data-flying', '')
  const origin = stage.getBoundingClientRect()
  const flights = sheets.map((sheet, index) =>
    sheet.animate([
      { transform: sheet.style.transform },
      { transform: inFlight(sheet, index, origin) },
    ], { duration: 335, delay: index * 32, easing: 'cubic-bezier(.32,0,.26,1)', fill: 'both' })
  )
  await Promise.allSettled(flights.map(flight => flight.finished))
  if (stage.isConnected) navigate('/research', { state: { paperFlight: true } })
}

export function landPapers(stack) {
  if (!canFly()) return
  const origin = stack.getBoundingClientRect()
  const arrivals = fan.map(({ id }, index) => {
    const sheet = stack.querySelector(`[data-paper="${id}"]`)
    return sheet.animate([
      { transform: inFlight(sheet, index, origin) },
      { transform: getComputedStyle(sheet).transform },
    ], { duration: 470, delay: (2 - index) * 30, easing: 'cubic-bezier(.28,.02,.16,1)', fill: 'backwards' })
  })
  return () => arrivals.forEach(animation => animation.cancel())
}
