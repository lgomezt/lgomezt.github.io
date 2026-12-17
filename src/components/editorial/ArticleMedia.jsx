import { useEffect, useRef, useState } from 'react'

// Keep the original GIFs as fallbacks, with lightweight posters for idle demos.
const demos = {
  '/spectogram.gif': 'spectrogram',
  '/blogs/teaching-the-agent/learning_by_debugging.gif': 'debugging',
  '/blogs/social-agentics/the_office_agentics_demo.gif': 'social-agentics',
}

function Demo({ name, src, alt, className }) {
  const ref = useRef(null)
  const [failed, setFailed] = useState(false)
  const base = `/research/${name}`

  useEffect(() => {
    const video = ref.current
    if (!video) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let visible = false
    let disposed = false
    const update = () => {
      video.controls = reduce.matches
      if (!visible || reduce.matches) {
        video.pause()
        return
      }
      video.play().catch(error => {
        if (!disposed && error.name !== 'AbortError') video.controls = true
      })
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      update()
    })
    observer.observe(video)
    reduce.addEventListener('change', update)
    return () => {
      disposed = true
      observer.disconnect()
      reduce.removeEventListener('change', update)
      video.pause()
    }
  }, [failed])

  if (failed) {
    return (
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={`${base}.jpg`} />
        <img src={src} alt={alt} className={className} />
      </picture>
    )
  }

  return (
    <video ref={ref} className={className} aria-label={alt} muted loop playsInline
      poster={`${base}.jpg`} src={`${base}.mp4`} preload="none"
      width={name === 'spectrogram' ? 864 : 800} height={name === 'spectrogram' ? 432 : 450}
      onError={() => setFailed(true)} />
  )
}

export default function ArticleMedia(props) {
  const name = demos[props.src]
  if (name) return <Demo key={name} name={name} {...props} />
  return <img decoding="async" {...props} />
}
