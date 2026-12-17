import { useEffect, useRef } from 'react'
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

export default function Notebook({ mobile, top, scale }) {
  const ref = useRef(null)
  const origin = useRef(top)
  useEffect(() => {
    // Use the resting position, independent of the entrance and drag transforms.
    origin.current = top
    const book = ref.current
    const prop = book.closest('[data-prop-id]')
    const stage = book.closest('.overhead-upper-stage')
    const pages = [...book.querySelectorAll('.note-page')]
    const mode = new URLSearchParams(location.search).get('ink') || 'write'
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const waiting = new Set(pages)
    const controller = new AbortController()
    const { signal } = controller
    let writers
    const finish = () => {
      controller.abort()
      book.querySelectorAll('p').forEach(p => {
        p.style.clipPath = ''
        p.getAnimations().forEach(animation => animation.cancel())
      })
    }

    function update() {
      const turn = Number(prop.style.getPropertyValue('--turn'))
      pages[0].inert = mobile && turn >= .5
      pages[1].inert = mobile && turn < .5
      if (signal.aborted || motion.matches || mode === 'static') return
      const restingTop = stage.getBoundingClientRect().top + origin.current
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
        const travel = parseFloat(prop.style.getPropertyValue('--travel')) / scale || 0
        writers[0](Math.max(progress, travel / 95))
        writers[1]((travel - 275) / 290)
      } else {
        writers[0](progress * 2)
        writers[1](progress * 2 - 1)
      }
    }

    if (!motion.matches && mode !== 'static') {
      book.querySelectorAll('p').forEach(p => { p.style.clipPath = 'inset(100%)' })
      book.addEventListener('focusin', finish, { signal })
      motion.addEventListener('change', finish, { signal })
      if (mode !== 'fade') {
        document.fonts.load('30px "Lucas Hand"').then(() => {
          if (signal.aborted) return
          writers = pages.map(pageWriter)
          update()
        }).catch(finish)
      }
    }
    book.addEventListener('turn', update)
    if (!mobile) window.addEventListener('scroll', update, { passive: true })
    update()
    return () => {
      finish()
      book.removeEventListener('turn', update)
      window.removeEventListener('scroll', update)
    }
  }, [mobile, scale])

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
