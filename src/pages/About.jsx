import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import './About.css'

// Eased ranges of the same scroll distance, with no time-based animation.
function fade(position, start, end) {
  const t = Math.max(0, Math.min(1, (position - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export default function About({ showCanyon = false, startAtCanyon = false }) {
  const rootRef = useRef(null)
  const landRef = useRef(null)
  const canyonRef = useRef(null)
  const [overCanyon, setOverCanyon] = useState(startAtCanyon)
  const [loadIntro, setLoadIntro] = useState(!startAtCanyon)

  useLayoutEffect(() => {
    const root = rootRef.current
    const land = landRef.current
    const canyon = canyonRef.current
    const bio = root?.querySelector('.about-bio')
    if (!root || !land) return undefined

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const coarseQuery = window.matchMedia('(pointer: coarse)')
    // A direct /mxc visit has no introduction to hold while the photos load.
    let canyonReady = startAtCanyon
    let introRequested = !startAtCanyon
    let previousTop = 0
    let pastCanyon = false
    let disposed = false

    let rafId = null
    let targetPx = 0
    let targetPy = 0
    let currentPx = 0
    let currentPy = 0

    const applyMotion = (opening = false) => {
      rafId = null
      const isReduced = reducedQuery.matches
      let introOut = 0
      const rect = canyon?.getBoundingClientRect()
      const top = opening ? 0 : rect?.top
      // Freeze the entire introduction once the album takes over. Measure
      // again on reverse scroll so the last frame blends back into the river.
      const finished = canyonReady && !opening && rect && rect.bottom <= window.innerHeight
      if (finished && pastCanyon) return
      pastCanyon = finished
      const landRect = land.getBoundingClientRect()

      // Hold the last hero frame until the canyon can paint over it.
      if (canyon) {
        // A visitor entering at /mxc may never see the portrait. Start its
        // downloads on the way back up, while the river still covers it.
        const returning = previousTop < -1 && top > previousTop && top > -window.innerHeight
        if (!introRequested && (top > 1 || returning)) {
          introRequested = true
          setLoadIntro(true)
        }
        previousTop = top
        if (!canyonReady && top < window.innerHeight) return
        const crossing = 1 - top / window.innerHeight
        const river = fade(crossing, .14, .5)
        const caption = fade(crossing, .7, .95)
        introOut = fade(crossing, .02, .25)
        root.style.setProperty('--intro-out', introOut)
        root.style.setProperty('--river-in', river)
        root.style.setProperty('--portrait-out', fade(crossing, .5, .71))
        root.style.setProperty('--flora-out', fade(crossing, .52, .8))
        root.style.setProperty('--caption-in', caption)
        canyon.inert = caption === 0
        setOverCanyon(river > .45)

        const canyonTravel = Math.max(1, rect.height - window.innerHeight)
        const flow = Math.max(0, Math.min(1, -top / canyonTravel))
        root.style.setProperty('--about-flow', flow.toFixed(4))
        root.style.setProperty('--peace', 1 - fade(flow, .36, .49))
        root.style.setProperty('--backpacking', fade(flow, .49, .62))
      }

      // Chapter 1 (Páramo opening) scroll progress: 0 -> 1
      const landTravel = Math.max(1, landRect.height - window.innerHeight)
      const progress = isReduced || opening
        ? 1
        : Math.max(0, Math.min(1, -landRect.top / landTravel))

      root.style.setProperty('--about-progress', progress.toFixed(4))
      const bioVisible = progress >= 0.43 && introOut < 0.5
      root.toggleAttribute('data-bio-visible', bioVisible)
      bio.inert = introOut >= .5

      if (!isReduced && !coarseQuery.matches) {
        currentPx += (targetPx - currentPx) * 0.12
        currentPy += (targetPy - currentPy) * 0.12
        root.style.setProperty('--about-px', currentPx.toFixed(4))
        root.style.setProperty('--about-py', currentPy.toFixed(4))

        if (Math.abs(targetPx - currentPx) > 0.002 || Math.abs(targetPy - currentPy) > 0.002) {
          schedule()
        }
      } else {
        root.style.setProperty('--about-px', '0')
        root.style.setProperty('--about-py', '0')
      }
    }

    const schedule = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(() => applyMotion())
      }
    }

    const onPointerMove = (e) => {
      if (pastCanyon || reducedQuery.matches || coarseQuery.matches) return
      targetPx = (e.clientX / window.innerWidth - 0.5) * 2
      targetPy = (e.clientY / window.innerHeight - 0.5) * 2
      schedule()
    }

    const onPointerLeave = () => {
      targetPx = 0
      targetPy = 0
      schedule()
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('mouseleave', onPointerLeave)
    reducedQuery.addEventListener('change', schedule)

    // When scrolling from About, keep the páramo during decoding.
    if (canyon) {
      const water = canyon.querySelector('.about-water')
      const rock = canyon.querySelector('.about-rock img')
      Promise.allSettled([water.decode(), rock.decode()]).then(([river, formation]) => {
        if (disposed || river.status === 'rejected') return
        if (formation.status === 'rejected') rock.parentElement.hidden = true
        canyonReady = true
        schedule()
      })
    }
    applyMotion(startAtCanyon)

    return () => {
      disposed = true
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('mouseleave', onPointerLeave)
      reducedQuery.removeEventListener('change', schedule)
    }
  }, [showCanyon, startAtCanyon])

  return (
    <div ref={rootRef} className="about-story">
      <Link
        to="/"
        className={`about-back ${overCanyon ? 'about-back--light' : ''}`}
      >
        ← Home
      </Link>

      {/* Chapter 1: Original immersive Colombian páramo opening */}
      <section ref={landRef} className="about-land" aria-label="Introduction">
        <div className="about-vista">
          <img
            className="about-hills"
            src={loadIntro ? '/about/paramo.webp' : undefined}
            alt="Colombian páramo mountains and highland lagoon at sunrise"
            draggable={false}
          />
        </div>

        <div className="about-foreground">
          <h1 className="about-title">Hi, I’m Lucas.</h1>

          <div className="about-portrait">
            <img
              src={loadIntro ? '/about/lucas-cutout.webp' : undefined}
              alt="Lucas Gómez-Tobón looking up in the Colombian páramo"
              draggable={false}
            />
          </div>

          <div className="about-bio">
            <p>
              I’m a Google-funded third-year CS PhD student at the University of Waterloo,
              advised by the amazing <a href="https://edithlaw.ca/" target="_blank" rel="noopener noreferrer">Edith Law</a>.
              I’m also an Applied ML intern at the Vector Institute.
            </p>
            <p>
              Before CS, I was a finance bro, leading the risk management department of a
              multinational investment and brokerage firm. I earned BA and MA degrees in
              Economics from Universidad de los Andes.
            </p>
            <nav className="about-contact" aria-label="Contact links">
              <a href="https://www.linkedin.com/in/lucasgomeztobon" target="_blank" rel="noopener noreferrer">
                LinkedIn
              </a>
              <a href="mailto:lgomezto@uwaterloo.ca">Email</a>
              <a href="https://github.com/lgomezt" target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </nav>
          </div>

          <div className="about-scroll-cue" aria-hidden="true">
            <span>Scroll to explore</span>
            <span className="about-scroll-arrow">↓</span>
          </div>

          <img
            className="about-flora"
            src={loadIntro ? '/about/flora.webp' : undefined}
            alt=""
            aria-hidden="true"
            draggable={false}
          />
        </div>
      </section>

      {/* Two passages share the same view of Güejar Canyon. */}
      {showCanyon && <section ref={canyonRef} className="about-canyon" aria-label="Mochileros x Colombia">
        <div className="about-river">
          <img
            className="about-water"
            fetchpriority={startAtCanyon ? 'high' : 'auto'}
            src="/passage/web/water.webp"
            alt="Emerald river inside Güejar Canyon"
            draggable={false}
          />

          <div className="about-rock" aria-hidden="true">
            <img
              fetchpriority={startAtCanyon ? 'high' : 'auto'}
              src="/passage/web/titanic.webp"
              alt="El Titanic rock formation in Güejar Canyon"
              draggable={false}
            />
          </div>

          <div className="about-canyon-story">
            <div className="about-peace">
              <h2>Mochileros<br />x Colombia</h2>
              <p>
                In 2016, after more than 50 years of armed conflict, the Colombian government
                and the FARC-EP guerrillas signed a peace agreement.
              </p>
            </div>
            <p className="about-backpacking">
              A group of friends and I decided to go backpacking through parts of our own
              country that the war had kept us from visiting.
            </p>
          </div>
        </div>
      </section>}
    </div>
  )
}
