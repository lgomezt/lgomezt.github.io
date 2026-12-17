// Faithful port of Codex's approved P2 Dot Matrix printer & Lucas Times broadsheet engine
// (matrix.js + objects.js). All motion derives from a single elapsed time outside React state.

const ASSET_BASE = '/desk/overhead'

const MASTHEAD_HTML = `<div class="sp-mast"><img src="${ASSET_BASE}/times-masthead.webp" alt="Lucas Times · December 11, 2026" draggable="false"></div>`
const CHART_HTML = `<div class="sp-chart"><img src="${ASSET_BASE}/times-cpi-chart.webp" alt="Monthly change in U.S. consumer prices" draggable="false"></div>`
const SKYLINE_HTML = `<div class="sp-skyline"><img src="${ASSET_BASE}/times-skyline.webp" alt="Toronto skyline" draggable="false"></div>`

export const LUCAS_TIMES_PAGES = [
  [
    'Gasoline pulls US prices lower as food and shelter rise',
    'November CPI falls 0.1% for the month',
    'U.S. consumer prices fell in November as gasoline prices dropped 8.6%. The decline offset increases in food and shelter.',
    'Core prices rose 0.2% for the month. Annual inflation was 3.7%, matching the last comparable reading in September.',
  ],
  [
    'US consumer prices',
    'Monthly change · December 2025 to November 2026',
    'Gasoline fell 8.6% in November. It was the largest contributor to the decline.',
    'Over the year, prices rose 3.7% overall and 2.9% excluding food and energy.',
  ],
  [
    'La reforma pierde medidas y el CARF alerta sobre la deuda',
    'El primer debate dejó 163 artículos',
    'El texto mantuvo la renta empresarial en el 35%, con una sobretasa transitoria de cinco puntos para empresas desde 38.000 UVT.',
    'El CARF proyecta que la deuda neta del Gobierno central llegaría al 81,8% del PIB en 2030 y pide medidas permanentes.',
  ],
  [
    'Three currencies, one morning',
    'Exchange rates · December 10',
    'The morning edition follows the Colombian peso, the Canadian dollar and the U.S. dollar.',
    'These exchange rates appeared alongside the Toronto forecast in the December 11 edition.',
  ],
  [
    'Beyond food and energy',
    'U.S. economy · November 2026',
    'Core prices rose 0.2% over the month. Food rose 0.5% and shelter increased 0.4%.',
    'The increase in core prices over twelve months was 2.9%. Headline inflation stood at 3.7%.',
  ],
  [
    'A morning in Toronto',
    'Friday · December 11, 2026',
    'The day starts at 2°C. The forecast rises to 6°C by noon.',
    'By evening, the temperature in the Toronto forecast drops to 1°C.',
  ],
]

const FOOTER_LABELS = [
  'U.S. Economy',
  'Bureau of Labor Statistics',
  'Colombia · El Tiempo',
  'Currency exchange',
  'U.S. Economy',
  'Weather',
]

export const DEFAULT_TIMES_SEQUENCE = [0, 1, 2]

export function createNewspaperPage(index) {
  const safeIndex = LUCAS_TIMES_PAGES[index] ? index : 0
  const [title, subtitle, left, right] = LUCAS_TIMES_PAGES[safeIndex]
  const banner = '<div class="sp-running">Lucas Times <time>11 December 2026</time></div>'
  const extra = [
    '',
    CHART_HTML,
    SKYLINE_HTML,
    '<div class="sp-rates">3,529 COP = 1 USD<br>2,464 COP = 1 CAD<br>1.43 CAD = 1 USD</div>',
    '<div class="sp-number">2.9%<small>12-month change in core prices</small></div>',
    '<div class="sp-rates">2°C <i>AM</i> &nbsp; 6°C <i>Noon</i> &nbsp; 1°C <i>PM</i></div>',
  ]
  const sheet = document.createElement('div')
  sheet.className = `sp-news sp-page-${safeIndex}`
  sheet.dataset.pageIndex = String(safeIndex)
  sheet.innerHTML =
    (safeIndex === 0 || safeIndex === 5 ? MASTHEAD_HTML : banner) +
    `<strong>${title}</strong>` +
    `<div class="sp-summary">${subtitle}</div>` +
    extra[safeIndex] +
    `<div class="sp-columns"><div>${left}</div><div>${right}</div></div>` +
    `<small>Lucas Times &nbsp; · &nbsp; ${FOOTER_LABELS[safeIndex]}</small>`
  return sheet
}

export function createDotMatrix(
  sequence = DEFAULT_TIMES_SEQUENCE,
  makePage = createNewspaperPage
) {
  const device = document.createElement('div')
  device.className = 'sp-device sp-matrix'
  device.innerHTML = `
    <div class="sp-unit" aria-hidden="true">
      <div class="sp-ribbon"><div class="sp-tractors"></div></div>
      <div class="sp-platen"><div class="sp-impression"></div></div>
      <div class="sp-rail"></div><div class="sp-track"></div>
      <div class="sp-carriage"></div><div class="sp-cover"></div><div class="sp-glass"></div><i></i>
    </div>
    <div class="sp-output"></div>`

  const output = device.querySelector('.sp-output')
  const head = device.querySelector('.sp-carriage')
  const paper = device.querySelector('.sp-tractors')
  const ink = device.querySelector('.sp-impression')
  const lamp = device.querySelector('.sp-unit > i')

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  const clamp = (x) => Math.min(1, Math.max(0, x))
  const ease = (x) => x * x * (3 - 2 * x)

  const passes = 14
  const printStart = 480
  const printEnd = 3000
  const ejectEnd = 3410
  const settleEnd = 3720
  const cycle = 4500

  let requested = false
  let running = false
  let position = 0
  let frame = null
  let startTime
  let incoming = null
  let sheet = null

  if (sequence.length > 0) {
    output.append(makePage(sequence[0]))
  }

  function finish() {
    if (!incoming) return
    sheet.style.removeProperty('transform')
    incoming.replaceWith(sheet)
    incoming = null
    paper.style.transform = ''
    head.style.transform = ''
    lamp.style.opacity = ''
    ink.style.opacity = '0'
    device.classList.remove('sp-on')
  }

  function begin(now) {
    startTime = now
    position = (position + 1) % sequence.length
    incoming = document.createElement('div')
    incoming.className = 'sp-incoming'
    sheet = makePage(sequence[position])
    incoming.append(sheet)
    if (output.children.length >= 3) output.firstElementChild.remove()
    output.append(incoming)
    device.classList.add('sp-on')
  }

  function tick(now) {
    if (startTime === undefined) begin(now)
    const elapsed = now - startTime
    if (elapsed >= settleEnd) {
      finish()
      if (!requested) {
        running = false
        frame = null
        return
      }
      if (elapsed >= cycle) begin(now)
    } else {
      const phase = clamp((elapsed - printStart) / (printEnd - printStart)) * passes
      const pass = Math.min(passes - 1, Math.floor(phase))
      const local = phase - pass
      const sweep = ease(clamp(local / 0.76))
      const direction = pass % 2 ? 1 - sweep : sweep
      const advance = (pass + ease(clamp((local - 0.76) / 0.24))) / passes
      const load = ease(clamp((elapsed - 150) / 330))
      const eject = ease(clamp((elapsed - printEnd) / (ejectEnd - printEnd)))
      const settle = clamp((elapsed - ejectEnd) / (settleEnd - ejectEnd))
      const travel = load * 0.064 + advance * 0.84 + eject * 0.096

      // The rear perforation strip travels exactly 32 pitches per cycle.
      paper.style.transform = `translateY(${travel * 52.8}%)`
      head.style.transform = `translateX(${(direction - 0.5) * 32 * load * (1 - eject)}%)`
      lamp.style.opacity = local > 0.82 && !eject ? '.54' : '1'
      ink.style.opacity = String(load * (1 - eject))
      ink.style.clipPath = `inset(0 ${(1 - direction) * 100}% 0 0)`

      const progress = Math.max(0, (travel - 0.13) / 0.87)
      const bounce = Math.sin(settle * Math.PI) * (1 - settle)
      sheet.style.transform = `translateY(${(progress - 1) * 100 + bounce * 2.2}%) rotate(${bounce * 1.4}deg)`
      if (elapsed >= ejectEnd) incoming.classList.add('sp-settling')
    }
    frame = requestAnimationFrame(tick)
  }

  function start() {
    if (reduced.matches || sequence.length === 0) return
    requested = true
    if (running) return
    running = true
    startTime = undefined
    frame = requestAnimationFrame(tick)
  }

  function stop() {
    requested = false
  }

  function cancel() {
    if (frame !== null) {
      cancelAnimationFrame(frame)
      frame = null
    }
    finish()
    requested = false
    running = false
    startTime = undefined
  }

  function preferenceChanged() {
    if (reduced.matches) cancel()
  }

  reduced.addEventListener('change', preferenceChanged)

  device.start = start
  device.stop = stop
  device.cancel = cancel
  device.isRunning = () => running
  device.destroy = () => {
    cancel()
    reduced.removeEventListener('change', preferenceChanged)
  }

  return device
}
