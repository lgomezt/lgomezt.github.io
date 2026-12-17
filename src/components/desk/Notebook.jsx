import { useLayoutEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { pageWriter } from './notebookInk'

function fadePage(page) {
  page.querySelectorAll('p').forEach((p, i) => {
    p.style.clipPath = ''
    p.animate(
      [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 650, delay: i * 230, easing: 'ease-out', fill: 'backwards' }
    )
  })
}

function setFold(book, turn) {
  const shade = Math.sin(Math.PI * turn)
  const slope = .28 * shade
  const middle = 100 * (1 - turn)
  book.style.setProperty('--cut', `${middle + slope * 50}% 0, ${middle - slope * 50}% 100%`)
  book.style.setProperty('--fold', `${middle}%`)
  book.style.setProperty('--angle', `${2 * Math.atan(slope * 370 / 520)}rad`)
  book.style.setProperty('--shade', shade)
}

export default function Notebook({ mobile, top, scale, pinTop, turnTravel }) {
  const ref = useRef(null)
  const origin = useRef(top)
  origin.current = top
  const requestUpdate = useRef(null)

  useLayoutEffect(() => {
    requestUpdate.current?.()
  }, [top])

  useLayoutEffect(() => {
    const book = ref.current
    const stage = book.closest('.overhead-upper-stage')
    const pages = [...book.querySelectorAll('.note-page')]
    const mode = new URLSearchParams(location.search).get('ink') || 'write'
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const waiting = new Set(pages)
    const controller = new AbortController()
    const { signal } = controller
    let animateInk = !motion.matches && mode !== 'static'
    let writers
    let previousTurn
    let frame = 0
    const showText = () => {
      animateInk = false
      book.querySelectorAll('p').forEach(p => {
        p.style.clipPath = ''
        p.getAnimations().forEach(animation => animation.cancel())
      })
    }

    function update() {
      frame = 0
      const restingTop = stage.getBoundingClientRect().top + origin.current
      const offset = mobile ? Math.max(0, Math.min(turnTravel, (pinTop - restingTop) / scale)) : 0
      const phase = Math.max(0, Math.min(1, (offset - 135) / 360))
      const turn = motion.matches ? Math.round(phase) : phase * phase * (3 - 2 * phase)
      if (turn !== previousTurn) {
        setFold(book, turn)
        pages[0].inert = mobile && turn >= .5
        pages[1].inert = mobile && turn < .5
        previousTurn = turn
      }
      if (!animateInk) return
      if (mode === 'fade') {
        if (restingTop > innerHeight * .69) return
        pages.forEach((page, i) => {
          if (mobile && i && turn < .38) return
          if (waiting.delete(page)) fadePage(page)
        })
        return
      }
      if (!writers) return
      const progress = (.78 - restingTop / innerHeight) / .60
      if (mobile) {
        // Finish before the fold. Start the next page as it comes into view,
        // leaving some pinned travel for reading the completed page.
        writers[0](Math.max(progress, offset / 95))
        writers[1]((offset - 275) / 290)
      } else {
        writers[0](progress * 2)
        writers[1](progress * 2 - 1)
      }
    }

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(update)
    }

    requestUpdate.current = scheduleUpdate
    if (animateInk) {
      book.querySelectorAll('p').forEach(p => { p.style.clipPath = 'inset(100%)' })
      book.addEventListener('focusin', showText, { signal, once: true })
      if (mode !== 'fade') {
        document.fonts.load('30px "Lucas Hand"').then(() => {
          if (signal.aborted || !animateInk) return
          writers = pages.map(pageWriter)
          scheduleUpdate()
        }).catch(showText)
      }
    }
    motion.addEventListener('change', () => {
      showText()
      scheduleUpdate()
    }, { signal })
    window.addEventListener('scroll', scheduleUpdate, { passive: true, signal })
    update()
    return () => {
      controller.abort()
      cancelAnimationFrame(frame)
      requestUpdate.current = null
      showText()
    }
  }, [mobile, scale, pinTop, turnTravel])

  return (
    <div ref={ref} className={`notebook-notes${mobile ? ' notebook-notes--single' : ''}`}>
      <div className="note-page">
        <p>I’m doing a PhD because I want to be as inspiring as the mentors I’ve had along the way. I’m still getting there, and teaching is how I practice.</p>
        <p>Conventional AI is ineffective for&nbsp;learning. I believe the best way to learn is by teaching, so I <Link to="/research">build&nbsp;dumb AIs that make mistakes for students to teach.</Link></p>
      </div>
      <div className="note-page">
        <p>We started <a href="https://uwfutureslab.ca" target="_blank" rel="noopener noreferrer">Futures Lab</a> with Google so students could build their own learning tools with AI. Now we’re helping them become AI-first problem-solvers, whatever their background, ready for a changing job market.</p>
        <p>AI helps anyone build.<br /><Link to="/projects/parcheh">Parcheh</Link> helps them build&nbsp;together.</p>
      </div>
      {mobile && <div className="note-reverse" aria-hidden="true" />}
    </div>
  )
}
