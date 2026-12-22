import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import About from './About'
import Mochileros from './Mochileros'
import './Mochileros.css'

const Introduction = memo(About)
const clamp = x => Math.max(0, Math.min(1, x))

const start = 1.64
const end = 14.85
// Change from the market to the worktable behind the map. Keep the canoe
// on screen while the last print settles, then reveal the campfire.
const photos = [
  [start, start], [3.64, 3.64], [4.15, 3.64], [4.16, 4.07], [6.65, 4.07], [7.32, 4.32],
  [12.46, 9.46], [13.31, 9.54], [end, 10.85],
]
// Spend a little more scroll distance on the annotated prints. The two
// captions over the ocean share a single, uninterrupted whale breach.
const pace = [
  [start, 0], [6.64, 6], [10.64, 12.8], [11.15, 13.45],
  [11.58, 14.84], [12.46, 15.9], [13.4, 17.34], [end, 19.18],
]
const travel = pace[pace.length - 1][1]

// Two equivalent scales, used in both directions for scrolling and the arrows.
function interpolate(points, value, from, to) {
  const index = points.findIndex((point, i) => i > 0 && point[from] >= value)
  if (index === -1) return points[points.length - 1][to]
  const a = points[index - 1], b = points[index]
  const fraction = clamp((value - a[from]) / Math.max(.001, b[from] - a[from]))
  return a[to] + (b[to] - a[to]) * fraction
}

export default function AboutJourney() {
  const intro = useRef(null)
  const passage = useRef(null)
  const film = useRef(null)
  const timeline = useRef([])
  const [time, setTime] = useState(null)
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const path = pathname.replace(/\/$/, '')
  const [startAtCanyon] = useState(path === '/mxc')
  const chapter = time === null ? null : time >= .5 ? '/mxc' : '/about'

  useEffect(() => {
    if (!chapter || path === chapter || (path !== '/about' && path !== '/mxc')) return
    navigate({ pathname: chapter, search, hash }, { replace: true })
  }, [chapter, path, search, hash, navigate])

  const advance = target => {
    window.scrollTo({
      top: interpolate(timeline.current, target, 0, 1),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  useLayoutEffect(() => {
    const frame = film.current
    const lead = intro.current
    const track = passage.current
    const canyon = lead.querySelector('.about-canyon')
    const canyonImages = [...canyon.querySelectorAll('img')]
    const story = lead.querySelector('.about-canyon-story')
    const scenery = lead.querySelectorAll('.about-water, .about-rock')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let x = 0, y = 0, raf = 0
    let passageReady = false, pointerMoved = false
    let previousProgress, previousScale

    const paint = () => {
      raf = 0
      if (!timeline.current.length) return
      const t = interpolate(timeline.current, window.scrollY, 1, 0)
      setTime(t)
      // Give the opening photographs the connection first. A fast scroll
      // into the next scene starts the album even on a slow connection.
      if (!frame.hasAttribute('src') && t >= 0 && (t > 1.05 || canyonImages.every(img => img.complete))) {
        frame.src = '/passage/index.html?embedded'
      }
      const filmTime = interpolate(photos, t, 0, 1)
      const progress = clamp((filmTime - start) / (10.85 - start))
      const moved = progress !== previousProgress
      if (moved) {
        previousProgress = progress
        frame.style.visibility = passageReady && progress > 0 ? 'visible' : 'hidden'
        // Only the ink on the Wounaan print is interactive inside the photo layer.
        const onPrint = t >= 7 && t < 7.72
        if ((frame.tabIndex === 0) !== onPrint) {
          frame.style.pointerEvents = onPrint ? 'auto' : 'none'
          frame.tabIndex = onPrint ? 0 : -1
        }
      }
      const scale = reduced.matches ? 1 : 1 + clamp(progress * 22) ** 2 * 1.4
      if (scale !== previousScale) {
        previousScale = scale
        for (const river of scenery) {
          river.style.transformOrigin = '38% 54%'
          river.style.scale = String(scale)
        }
      }
      story.style.setProperty('--caption-hold', clamp(1 - progress * 48))
      // While the opaque map is open the album holds the first worktable
      // frame. Keep the following shot loading without redrawing behind it.
      if (passageReady && (moved || pointerMoved)) {
        pointerMoved = false
        frame.contentWindow.postMessage({ type: 'journey', progress, x, y }, location.origin)
      }
    }

    const request = () => { if (!raf) raf = requestAnimationFrame(paint) }
    const measure = () => {
      const top = canyon.getBoundingClientRect().top + window.scrollY
      const firstPhoto = track.getBoundingClientRect().top + window.scrollY - innerHeight
      timeline.current = [
        [-1, 0], [0, top - innerHeight], [1, top],
        ...pace.map(([time, distance]) => [time, firstPhoto + distance / travel * track.offsetHeight]),
      ]
      request()
    }
    const ready = event => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow ||
          event.data?.type !== 'journey-ready') return
      passageReady = true
      previousProgress = undefined
      request()
    }
    const pointer = event => {
      if (event.pointerType !== 'mouse' || reduced.matches || !previousProgress) return
      pointerMoved = true
      x = (event.clientX / innerWidth - .5) * 1.1
      y = (event.clientY / innerHeight - .5) * .8
      request()
    }
    for (const img of canyonImages) img.addEventListener('load', request)
    const observer = new ResizeObserver(measure)
    observer.observe(lead)
    observer.observe(track)
    window.addEventListener('message', ready)
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('pointermove', pointer)
    reduced.addEventListener('change', measure)
    // Measure after the entry scroll and viewport sizing, before computing
    // which chapter owns the address bar.
    const initialMeasure = requestAnimationFrame(measure)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(initialMeasure)
      for (const img of canyonImages) img.removeEventListener('load', request)
      cancelAnimationFrame(raf)
      window.removeEventListener('message', ready)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', measure)
      window.removeEventListener('pointermove', pointer)
      reduced.removeEventListener('change', measure)
    }
  }, [])

  return (
    <div className="about-journey">
      <div ref={intro}>
        <Introduction showCanyon startAtCanyon={startAtCanyon} />
        <iframe ref={film} title="Mochileros x Colombia photo story"
          tabIndex={-1} className="journey-photos" />
      </div>
      <div ref={passage} className="journey-track" style={{ height: travel * 100 + 'svh' }} />
      <Mochileros time={time ?? -1} onAdvance={advance} />
    </div>
  )
}
