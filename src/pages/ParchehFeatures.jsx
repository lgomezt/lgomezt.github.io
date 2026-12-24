import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import './ParchehFeatures.css'

const features = [
  ['agent', 'Keep your AI', 'Stay in the coding app you already use. Your agent can pick up what the team has built.'],
  ['live', 'Build together live', 'Ask your AI for a feature. Your teammates see it appear as they build their own.'],
  ['versions', 'Try another version', 'Pick an earlier version and ask your AI to try a new design without changing Main.'],
]

function Moment({ name, title, description }) {
  const ref = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [manual, setManual] = useState(null)
  const path = '/projects/parcheh-features/' + name

  useEffect(() => {
    const video = ref.current
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    function sync() {
      if (visible && (manual ?? !motion.matches)) video.play().catch(() => {})
      else video.pause()
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.35
      sync()
    }, { threshold: 0.35 })
    observer.observe(video)
    motion.addEventListener('change', sync)
    return () => {
      observer.disconnect()
      motion.removeEventListener('change', sync)
    }
  }, [manual])

  return (
    <figure>
      <button type="button" onClick={() => setManual(!playing)}
        aria-label={`${playing ? 'Pause' : 'Play'} ${title}`}>
        <video ref={ref} src={path + '.mp4'} poster={path + '.jpg'} muted loop playsInline
          preload="none" aria-hidden="true" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} />
        {playing ? <Pause className="feature-pause" size={15} /> : <Play size={15} />}
      </button>
      <figcaption>
        <h2>{title}</h2>
        <p>{description}</p>
      </figcaption>
    </figure>
  )
}

export default function ParchehFeatures() {
  return (
    <section className="parcheh-features" id="features" aria-label="Working in Parcheh">
      {features.map(([name, title, description]) => (
        <Moment key={name} name={name} title={title} description={description} />
      ))}
    </section>
  )
}
