import { useEffect, useRef, useState } from 'react'
import { Pause, Play, Volume2, VolumeX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { createNewspaperPage } from '../components/desk/dotMatrix'
import { findSideProject } from '../constants/siteContent'
import ElvisRecord from '../components/desk/ElvisRecord'
import ArticleMedia from '../components/editorial/ArticleMedia'
import HipsArticle from './HipsArticle'
import ParchehArchitecture from './ParchehArchitecture'
import ParchehFeatures from './ParchehFeatures'
import '../components/desk/SideProjectsSection.css'
import './ProjectDetail.css'

function BroadsheetSlot({ pageIndex, className = '' }) {
  const hostRef = useRef(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    const sheet = createNewspaperPage(pageIndex)
    host.replaceChildren(sheet)
    return () => {
      host.replaceChildren()
    }
  }, [pageIndex])

  return <div ref={hostRef} className={className} />
}

function ProjectDemo({ video, caption }) {
  const ref = useRef(null)
  const userPaused = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const media = ref.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let inView = false
    media.defaultMuted = true

    const syncPlayback = () => {
      const visible = inView && !document.hidden
      const canAutoplay = visible && !reducedMotion.matches
        && media.muted && !media.ended && !userPaused.current

      media.autoplay = canAutoplay
      if (!visible || reducedMotion.matches) {
        media.pause()
      } else if (canAutoplay && media.paused) {
        media.play().catch(() => {})
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.1
      syncPlayback()
    }, { threshold: 0.1 })
    observer.observe(media)
    reducedMotion.addEventListener('change', syncPlayback)
    document.addEventListener('visibilitychange', syncPlayback)

    return () => {
      observer.disconnect()
      reducedMotion.removeEventListener('change', syncPlayback)
      document.removeEventListener('visibilitychange', syncPlayback)
      media.autoplay = false
      media.pause()
    }
  }, [])

  const togglePlayback = () => {
    const media = ref.current
    if (media.paused) {
      userPaused.current = false
      media.play().catch(() => {})
    } else {
      userPaused.current = true
      media.autoplay = false
      media.pause()
    }
  }

  const toggleSound = () => {
    const media = ref.current
    media.muted = !media.muted
    if (!media.muted) media.autoplay = false
    setMuted(media.muted)
  }

  return (
    <figure className="pd-demo">
      <div className="pd-demo-stage">
        <video
          ref={ref}
          className="pd-demo-video"
          src={video.src}
          poster={video.poster}
          width={video.width}
          height={video.height}
          aria-label={video.label}
          muted={muted}
          loop
          playsInline
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        />
        <div className="pd-demo-controls" role="group" aria-label="Demo playback">
          <button type="button" onClick={togglePlayback} aria-label={playing ? 'Pause demo' : 'Play demo'}>
            {playing ? <Pause size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
          </button>
          <button type="button" onClick={toggleSound} aria-label={muted ? 'Unmute demo' : 'Mute demo'}>
            {muted ? <VolumeX size={17} aria-hidden="true" /> : <Volume2 size={17} aria-hidden="true" />}
          </button>
        </div>
      </div>
      <figcaption className="pd-inline-caption">{caption}</figcaption>
    </figure>
  )
}

function renderInlineFormatting(text) {
  if (!text || typeof text !== 'string') return text
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g
  const tokens = text.split(pattern)

  return tokens.map((token, idx) => {
    const link = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)
    if (link) {
      return (
        <a key={idx} href={link[2]} className="pd-inline-link" target="_blank" rel="noopener noreferrer">
          {link[1]}
        </a>
      )
    }
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return <em key={idx}>{token.slice(1, -1)}</em>
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code key={idx} className="pd-inline-code">
          {token.slice(1, -1)}
        </code>
      )
    }
    return token
  })
}

export default function ProjectDetail() {
  const { slug } = useParams()
  const project = findSideProject(slug)
  const rootRef = useRef(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    let rafId = null

    const update = () => {
      rafId = null
      const progress = reducedQuery.matches
        ? 0
        : Math.max(0, Math.min(1, window.scrollY / Math.max(1, window.innerHeight * 0.65)))
      root.style.setProperty('--pd-progress', progress.toFixed(4))
    }

    const schedule = () => {
      if (rafId === null) rafId = window.requestAnimationFrame(update)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    reducedQuery.addEventListener('change', schedule)
    update()

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', schedule)
      reducedQuery.removeEventListener('change', schedule)
    }
  }, [slug])

  if (!project) {
    return (
      <div className="project-detail-missing">
        <Link to="/" className="pd-back pd-back--dark">
          ← Home
        </Link>
        <div className="pd-missing-card">
          <h1>Project not found</h1>
          <p>The project page you requested does not exist.</p>
          <Link to="/#side-projects" className="pd-link">
            ← Return to Side projects
          </Link>
        </div>
      </div>
    )
  }

  const hasSections = Array.isArray(project.sections) && project.sections.length > 0
  const projectMeta = [project.category, project.status ?? project.year].filter(Boolean).join(' · ')

  return (
    <div ref={rootRef} className="project-detail" data-project={project.theme}>
      <nav className="pd-topbar" aria-label="Project navigation">
        <Link to="/#side-projects" className="pd-back" aria-label="Return to Side projects">
          ← Return
        </Link>
      </nav>

      <header className="pd-hero">
        <div className="pd-copy">
          {projectMeta && <p className="pd-eyebrow">{projectMeta}</p>}
          <h1 className="pd-title">{project.title}</h1>
          <p className="pd-description">{project.description}</p>
          {project.heroNote && <p className="pd-hero-note">{project.heroNote}</p>}

          {project.links && project.links.length > 0 && (
            <div className="pd-links" aria-label="External resources">
              {project.links.map((item) => (
                <a
                  key={item.label}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pd-link"
                >
                  {item.label} ↗
                </a>
              ))}
            </div>
          )}
        </div>

        {/* Project-specific hero media */}
        {project.theme === 'hips' && (
          <figure className="pd-media pd-media--hips" aria-hidden="true">
            <ElvisRecord playing />
          </figure>
        )}

        {project.theme === 'times' && (
          <figure className="pd-media pd-media--times" aria-hidden="true">
            <BroadsheetSlot pageIndex={0} className="pd-times-sheet" />
          </figure>
        )}

        {project.evidenceVideo && (
          <ProjectDemo key={project.evidenceVideo.src} video={project.evidenceVideo} caption={project.evidenceCaption} />
        )}
      </header>

      {/* Complete scroll-first editorial essay */}
      <main className="pd-evidence">
        <article className="pd-article">
          {project.facts && project.facts.length > 0 && (
            <dl className="pd-facts" aria-label="Key project details">
              {project.facts.map((fact) => (
                <div key={fact.label} className="pd-fact">
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {project.theme === 'hips' ? <HipsArticle /> : hasSections ? (
            <div className="pd-sections">
              {project.sections.map((section, idx) => (
                <section key={section.heading || idx} className="pd-section">
                  {section.heading && <h2 className="pd-section-heading">{section.heading}</h2>}

                  {section.paragraphs &&
                    section.paragraphs.map((text, pIdx) => (
                      <p key={pIdx} className="pd-paragraph">
                        {renderInlineFormatting(text)}
                      </p>
                    ))}

                  {section.list && section.list.length > 0 && (
                    <ul className="pd-list">
                      {section.list.map((item) => (
                        <li key={item.title} className="pd-list-item">
                          <strong>{item.title}:</strong> {renderInlineFormatting(item.body)}
                        </li>
                      ))}
                    </ul>
                  )}

                  {section.figure && (
                    <figure className="pd-inline-figure">
                      <ArticleMedia
                        src={section.figure.src}
                        alt={section.figure.alt}
                        width={section.figure.width}
                        height={section.figure.height}
                        className="pd-evidence-img"
                        loading="lazy"
                      />
                      {section.figure.caption && (
                        <figcaption className="pd-inline-caption">
                          {section.figure.caption}
                        </figcaption>
                      )}
                    </figure>
                  )}

                  {section.broadsheets && section.broadsheets.length > 0 && (
                    <div
                      className={`pd-sheets-grid ${
                        section.broadsheets.length === 3 ? 'pd-sheets-grid--3' : ''
                      }`}
                    >
                      {section.broadsheets.map((item) => (
                        <figure key={item.pageIndex} className="pd-broadsheet-figure">
                          <BroadsheetSlot
                            pageIndex={item.pageIndex}
                            className="pd-evidence-broadsheet"
                          />
                          {item.caption && (
                            <figcaption className="pd-broadsheet-caption">
                              {item.caption}
                            </figcaption>
                          )}
                        </figure>
                      ))}
                    </div>
                  )}
                </section>
              ))}
            </div>
          ) : (
            project.evidenceType === 'image' && (
              <figure className="pd-inline-figure">
                <img
                  src={project.evidenceImage}
                  alt={project.evidenceAlt}
                  className="pd-evidence-img"
                />
                {project.evidenceCaption && (
                  <figcaption className="pd-inline-caption">{project.evidenceCaption}</figcaption>
                )}
              </figure>
            )
          )}

          {project.evidenceParagraphs?.map((text) => (
            <p key={text} className="pd-paragraph">{renderInlineFormatting(text)}</p>
          ))}

          {project.theme === 'parcheh' && (
            <>
              <ParchehFeatures />
              <ParchehArchitecture />
            </>
          )}

          {project.links && project.links.length > 0 && (
            <div className="pd-closing-links" aria-label="Project links">
              {project.links.map((item) => (
                <a
                  key={item.label}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pd-closing-link"
                >
                  {item.label} ↗
                </a>
              ))}
            </div>
          )}
        </article>

        <footer className="pd-footer">
          <Link to="/#side-projects" className="pd-back" aria-label="Return to Side projects">
            ← Return
          </Link>
        </footer>
      </main>
    </div>
  )
}
