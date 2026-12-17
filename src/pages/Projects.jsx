import { useEffect, useRef } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import EditorialNav from '../components/editorial/EditorialNav'
import { createNewspaperPage } from '../components/desk/dotMatrix'
import { SIDE_PROJECTS } from '../constants/siteContent'
import '../components/desk/SideProjectsSection.css'
import './Projects.css'

function BroadsheetPreview({ pageIndex }) {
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

  return <div ref={hostRef} className="projects-broadsheet-host" />
}

export default function Projects() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  useEffect(() => {
    if (searchParams.get('filter') === 'published') {
      navigate('/research', { replace: true })
    }
  }, [searchParams, navigate])

  return (
    <div className="projects-shell">
      <EditorialNav active="projects" />

      <main className="projects-main">
        <header className="projects-header">
          <h1>Side projects</h1>
          <p className="projects-lead">
            Small tools, personal automations, and software builds from the desk. Select any title
            for its full page.
          </p>
        </header>

        <section className="projects-stream" aria-label="Side projects">
          {SIDE_PROJECTS.map((project) => {
            const summaryParagraphs = project.indexSummary || [project.description]

            return (
              <article
                key={project.slug}
                className={`project-feed-card project-feed-card--${project.theme}`}
              >
                <header className="project-feed-header">
                  <div className="project-feed-meta">
                    <span>{project.category}</span>
                    {(project.status ?? project.year) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{project.status ?? project.year}</span>
                      </>
                    )}
                  </div>

                  <h2 className="project-feed-title">
                    <Link to={`/projects/${project.slug}`} className="project-feed-title-link">
                      {project.title}
                    </Link>
                  </h2>

                  <p className="project-feed-tagline">{project.tagline}</p>
                </header>

                {project.facts && project.facts.length > 0 && (
                  <dl className="project-feed-facts" aria-label="Project highlights">
                    {project.facts.map((fact) => (
                      <div key={fact.label} className="project-feed-fact">
                        <dt>{fact.label}</dt>
                        <dd>{fact.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}

                <figure className={`project-feed-visual project-feed-visual--${project.theme}`}>
                  {project.theme === 'hips' && (
                    <div className="project-feed-hips-stage">
                      <img
                        src="/desk/overhead/vinyl-dreamer-clean.webp"
                        alt=""
                        aria-hidden="true"
                        className="project-feed-disc"
                        draggable={false}
                      />
                      <img
                        src={project.evidenceImage}
                        alt={project.evidenceAlt}
                        className="project-feed-spectrogram"
                        decoding="async"
                      />
                    </div>
                  )}

                  {project.theme === 'times' && (
                    <div className="project-feed-times-stage">
                      <BroadsheetPreview pageIndex={0} />
                      <BroadsheetPreview pageIndex={5} />
                    </div>
                  )}

                  {project.theme === 'parcheh' && (
                    <div className="project-feed-parcheh-stage">
                      <img
                        src={project.evidenceImage}
                        alt={project.evidenceAlt}
                        className="project-feed-parcheh-img"
                        decoding="async"
                      />
                    </div>
                  )}

                  {project.evidenceCaption && (
                    <figcaption className="project-feed-caption">
                      {project.evidenceCaption}
                    </figcaption>
                  )}
                </figure>

                <div className="project-feed-body">
                  {summaryParagraphs.map((paragraph, idx) => (
                    <p key={idx} className="project-feed-paragraph">
                      {paragraph}
                    </p>
                  ))}
                </div>

                {project.links && project.links.length > 0 && (
                  <div className="project-feed-links" aria-label="External links">
                    {project.links.map((item) => (
                      <a
                        key={item.label}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="project-feed-ext-link"
                      >
                        {item.label} ↗
                      </a>
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </section>
      </main>
    </div>
  )
}
