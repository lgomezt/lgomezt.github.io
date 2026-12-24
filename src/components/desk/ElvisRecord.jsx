import { useEffect, useRef } from 'react'
import './ElvisRecord.css'

const ELVIS_SRC = '/desk/overhead/hips-elvis.webp'
/* where the hips sit in the picture, from its top edge */
const HIP = 0.56

/* The same dance as the Hips Don't Lie home page: rows of the print slide sideways,
   most at the hip and a little the other way at the shoulders, while the feet stay put. */
const bell = (v, centre, spread) => Math.exp(-((v - centre) ** 2) / (2 * spread * spread))
const bend = (v) => bell(v, HIP, 0.15) - 0.5 * bell(v, HIP - 0.3, 0.1)

/** Elvis as a paper cut-out on a spinning record. He only dances while `playing`. */
export default function ElvisRecord({ playing = false, ready = true }) {
  const canvasRef = useRef(null)
  const imageRef = useRef(null)
  const playingRef = useRef(playing)
  const wakeRef = useRef(null)

  useEffect(() => {
    playingRef.current = playing
    if (playing) wakeRef.current?.()
  }, [playing])

  useEffect(() => {
    if (!ready) return undefined
    const canvas = canvasRef.current
    const image = imageRef.current
    const ctx = canvas.getContext('2d')
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    let last = 0
    let clock = 0
    let energy = 0
    let visible = true

    const frame = (now) => {
      raf = 0
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const on = playingRef.current && visible && !still.matches
      /* ease in and out of the dance, so he never freezes mid-swing */
      energy += ((on ? 1 : 0) - energy) * Math.min(1, dt * (on ? 5 : 7))
      if (!on && energy < 0.015) {
        energy = 0
        canvas.classList.remove('er-dancing')
        image.classList.remove('er-resting')
        return
      }
      clock += dt

      const scale = Math.min(2, window.devicePixelRatio || 1)
      const w = Math.round(canvas.clientWidth * scale)
      const h = Math.round(canvas.clientHeight * scale)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }
      ctx.clearRect(0, 0, w, h)
      /* the canvas is a little wider than the picture, to leave room for the swing */
      const drawn = (h * image.naturalWidth) / image.naturalHeight
      const left = (w - drawn) / 2
      const sway = Math.sin(clock * 3.6) * h * 0.034 * energy
      const rows = Math.ceil(h / 3)
      const cut = image.naturalHeight / rows
      for (let i = 0; i < rows; i++) {
        ctx.drawImage(
          image,
          0, i * cut, image.naturalWidth, cut,
          left + sway * bend((i + 0.5) / rows), (i * h) / rows, drawn, h / rows + 0.7
        )
      }
      canvas.classList.add('er-dancing')
      image.classList.add('er-resting')
      raf = requestAnimationFrame(frame)
    }

    const wake = () => {
      if (raf || still.matches || !image.complete || !image.naturalWidth) return
      last = performance.now()
      raf = requestAnimationFrame(frame)
    }
    const wakeIfPlaying = () => playingRef.current && wake()
    wakeRef.current = wake

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wakeIfPlaying()
    })
    observer.observe(canvas)
    image.addEventListener('load', wakeIfPlaying)
    still.addEventListener('change', wakeIfPlaying)
    wakeIfPlaying()

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      image.removeEventListener('load', wakeIfPlaying)
      still.removeEventListener('change', wakeIfPlaying)
      wakeRef.current = null
    }
  }, [ready])

  return (
    <div className={`er${playing ? ' er--playing' : ''}`}>
      <div className="er-record">
        {ready && <img className="er-wax" src="/desk/overhead/hips-record.webp" alt="" draggable={false} />}
        {/* the light stays where the lamp is while the record turns under it */}
        <span className="er-shine" />
      </div>
      <div className="er-elvis">
        {ready && <img ref={imageRef} src={ELVIS_SRC} alt="" draggable={false} />}
        <canvas ref={canvasRef} />
      </div>
    </div>
  )
}
