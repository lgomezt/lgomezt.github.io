import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import EditorialNav from '../components/editorial/EditorialNav'
import ArticleMedia from '../components/editorial/ArticleMedia'
import CiteThis from '../components/editorial/CiteThis'
import ModellingUnderreportedCrimeArticle from '../articles/modelling-underreported-crime'
import { RESEARCH_CITATIONS } from '../constants/researchCitations'
import { RESEARCH_WORKS, findResearchEntry } from '../constants/siteContent'
import './Research.css'

const FEATURED_TAGS = new Set(['Teachable Agents', 'Learning by Teaching'])

function splitTitle(entry) {
  const full = entry.title || ''
  const short = entry.shortTitle || full
  // Split colon-delimited titles cleanly into display headline + academic subtitle
  if (full.startsWith(short) && full.length > short.length) {
    const rest = full.slice(short.length).replace(/^[:\s—–-]+/, '').trim()
    if (rest) return { displayTitle: short, subtitle: rest }
  }
  const colonIdx = full.indexOf(':')
  if (colonIdx > 0 && colonIdx < 36 && full.length > 48) {
    return {
      displayTitle: full.slice(0, colonIdx).trim(),
      subtitle: full.slice(colonIdx + 1).trim(),
    }
  }
  return { displayTitle: full, subtitle: null }
}

function renderHighlightedAuthors(authors) {
  if (!authors) return null
  return authors.split(/,\s*/).map((part, idx, arr) => {
    const isLucas = /Gómez[\s-]?Tobón|Lucas\s+Gómez/i.test(part)
    return (
      <span key={`${part}-${idx}`}>
        {isLucas ? <strong>{part}</strong> : part}
        {idx < arr.length - 1 ? ', ' : ''}
      </span>
    )
  })
}

function renderInlineFormatting(text) {
  if (!text || typeof text !== 'string') return text
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g
  const tokens = text.split(pattern)

  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return <em key={idx}>{token.slice(1, -1)}</em>
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <code key={idx} className="paper-inline-code">
          {token.slice(1, -1)}
        </code>
      )
    }
    return token
  })
}

export default function ResearchPaper() {
  const { id } = useParams()
  const entry = findResearchEntry(id)
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    if (!lightbox) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightbox])

  if (!entry) {
    return (
      <div className="research-shell">
        <EditorialNav active="research" />
        <main className="paper-main">
          <div className="paper-topbar">
            <Link to="/research" className="paper-back">
              ← Research
            </Link>
          </div>
          <article className="paper-sheet">
            <h1 className="paper-title">Paper not found</h1>
            <p className="paper-paragraph">
              The research entry you requested is not in the catalog.
            </p>
            <div className="paper-links">
              <Link to="/research" className="paper-link">
                ← Return to Research
              </Link>
            </div>
          </article>
        </main>
      </div>
    )
  }

  const currentIdx = RESEARCH_WORKS.indexOf(entry)
  const prevEntry = RESEARCH_WORKS[currentIdx - 1]
  const nextEntry = RESEARCH_WORKS[currentIdx + 1]

  const hasSections = Array.isArray(entry.sections) && entry.sections.length > 0
  const isCrimeArticle = entry.id === 'modelling-underreported-crime'
  const citation = RESEARCH_CITATIONS[entry.id]
  const { displayTitle, subtitle } = splitTitle(entry)

  return (
    <div className="research-shell">
      <EditorialNav active="research" />

      <main className="paper-main">
        <div className="paper-topbar">
          <Link to="/research" className="paper-back">
            ← Research
          </Link>
        </div>

        <article className="paper-sheet">
          <header className={`paper-hero ${entry.leadImage ? 'paper-hero--split' : ''}`}>
            <div className="paper-hero-copy">
              <div className="paper-byline">
                <time>{entry.year}</time>
                <span aria-hidden="true">·</span>
                <span>{entry.venue}</span>
                {entry.topics &&
                  entry.topics.map((topic) => (
                    <span
                      key={topic}
                      className={
                        FEATURED_TAGS.has(topic)
                          ? 'research-entry-tag research-entry-tag--focus'
                          : 'paper-byline-topic'
                      }
                    >
                      {!FEATURED_TAGS.has(topic) && <span aria-hidden="true">· </span>}
                      {topic}
                    </span>
                  ))}
              </div>

              <h1 className="paper-title">{displayTitle}</h1>

              {subtitle && <p className="paper-subtitle">{subtitle}</p>}

              {entry.authors && (
                <p className="paper-authors">{renderHighlightedAuthors(entry.authors)}</p>
              )}

              {entry.tldr && (
                <div className="paper-tldr">
                  <div className="paper-eyebrow">TL;DR</div>
                  <p>{renderInlineFormatting(entry.tldr)}</p>
                </div>
              )}

              {entry.links && entry.links.length > 0 && (
                <div className="paper-links" aria-label="External resources">
                  {entry.links.map((link) => (
                    <a
                      key={link.label}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="paper-link"
                    >
                      {link.label} ↗
                    </a>
                  ))}
                </div>
              )}
            </div>

            {entry.leadImage && (
              <figure className="paper-hero-media">
                <button
                  type="button"
                  className="paper-figure-trigger"
                  onClick={() =>
                    setLightbox({
                      src: entry.leadImage,
                      alt: entry.leadImageAlt || entry.title,
                      caption: entry.leadImageCaption,
                    })
                  }
                  aria-label="View figure full size"
                >
                  <ArticleMedia
                    src={entry.leadImage}
                    alt={entry.leadImageAlt || entry.title}
                    className="paper-lead-image"
                  />
                  <span className="paper-figure-zoom" aria-hidden="true">
                    Expand ↗
                  </span>
                </button>
                {entry.leadImageCaption && (
                  <figcaption className="paper-caption">{entry.leadImageCaption}</figcaption>
                )}
              </figure>
            )}
          </header>

          {entry.facts && entry.facts.length > 0 && (
            <dl className="research-facts paper-facts" aria-label="Key details">
              {entry.facts.map((fact) => (
                <div key={fact.label} className="research-fact">
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="paper-body">
            {isCrimeArticle && <ModellingUnderreportedCrimeArticle />}
            {entry.abstract && (
              <section className="paper-section paper-section--grid" aria-labelledby="paper-abstract">
                <h2 id="paper-abstract" className="paper-section-heading">Abstract</h2>
                <div className="paper-section-content">
                  <p className="paper-paragraph">{renderInlineFormatting(entry.abstract)}</p>
                </div>
              </section>
            )}

            {hasSections
              ? entry.sections.map((section, sectionIdx) => (
                  <section
                    key={section.heading || sectionIdx}
                    className="paper-section paper-section--grid"
                  >
                    <h2 className="paper-section-heading">
                      {section.heading || (sectionIdx === 0 && !entry.abstract ? 'Overview' : '')}
                    </h2>
                    <div className="paper-section-content">
                      {section.paragraphs &&
                        section.paragraphs.map((text, pIdx) => (
                          <p key={pIdx} className="paper-paragraph">
                            {renderInlineFormatting(text)}
                          </p>
                        ))}

                      {section.callout && (
                        <blockquote className="paper-callout">
                          <p>{renderInlineFormatting(section.callout)}</p>
                        </blockquote>
                      )}

                      {section.list && section.list.length > 0 && (
                        <ul className="paper-list">
                          {section.list.map((item) => (
                            <li key={item.title} className="paper-list-item">
                              <strong>{item.title}:</strong> {renderInlineFormatting(item.body)}
                            </li>
                          ))}
                        </ul>
                      )}

                      {section.figure && (
                        <figure className="paper-inline-figure">
                          <ArticleMedia
                            src={section.figure.src}
                            alt={section.figure.alt}
                            width={section.figure.width}
                            height={section.figure.height}
                            className="paper-inline-image"
                            loading="lazy"
                          />
                          {section.figure.caption && (
                            <figcaption className="paper-caption">
                              {section.figure.caption}
                            </figcaption>
                          )}
                        </figure>
                      )}

                      {section.timeline && section.timeline.length > 0 && (
                        <ol className="paper-timeline">
                          {section.timeline.map((event) => (
                            <li key={`${event.date}-${event.title}`} className="paper-timeline-item">
                              <time className="paper-timeline-date">{event.date}</time>
                              <h3 className="paper-timeline-title">
                                {event.url ? (
                                  <a
                                    href={event.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="paper-timeline-link"
                                  >
                                    {event.title} ↗
                                  </a>
                                ) : (
                                  event.title
                                )}
                              </h3>
                              {event.location && (
                                <p className="paper-timeline-location">{event.location}</p>
                              )}
                              {event.description && (
                                <p className="paper-timeline-desc">{event.description}</p>
                              )}
                              {event.pdf && (
                                <a
                                  href={event.pdf}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="paper-link"
                                >
                                  {event.pdfLabel || 'Position paper PDF'} ↗
                                </a>
                              )}
                            </li>
                          ))}
                        </ol>
                      )}

                      {section.links && section.links.length > 0 && (
                        <div className="paper-links paper-section-links">
                          {section.links.map((link) => (
                            <a
                              key={link.label}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="paper-link"
                            >
                              {link.label} ↗
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                ))
              : entry.paragraphs?.map((text, idx) => (
                  <section key={idx} className="paper-section paper-section--grid">
                    <h2 className="paper-section-heading">{idx === 0 ? 'Overview' : ''}</h2>
                    <div className="paper-section-content">
                      <p className="paper-paragraph">{renderInlineFormatting(text)}</p>
                    </div>
                  </section>
                ))}
          </div>

          {citation && <CiteThis key={entry.id} citation={citation} />}

          <footer className="paper-footer">
            <div className="paper-footer-nav">
              <Link to="/research" className="paper-back">
                ← All Research
              </Link>
            </div>

            <div className="paper-pager">
              {prevEntry ? (
                <Link to={`/research/${prevEntry.id}`} className="paper-pager-link">
                  <span className="paper-pager-dir">← Previous</span>
                  <span className="paper-pager-name">{prevEntry.shortTitle}</span>
                </Link>
              ) : (
                <span />
              )}

              {nextEntry ? (
                <Link
                  to={`/research/${nextEntry.id}`}
                  className="paper-pager-link paper-pager-link--next"
                >
                  <span className="paper-pager-dir">Next →</span>
                  <span className="paper-pager-name">{nextEntry.shortTitle}</span>
                </Link>
              ) : (
                <span />
              )}
            </div>
          </footer>
        </article>
      </main>

      {lightbox && (
        <div
          className="paper-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded figure"
          onClick={() => setLightbox(null)}
        >
          <div className="paper-lightbox-inner" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="paper-lightbox-close"
              onClick={() => setLightbox(null)}
              aria-label="Close expanded figure"
            >
              ×
            </button>
            <img src={lightbox.src} alt={lightbox.alt} className="paper-lightbox-img" />
            {lightbox.caption && <p className="paper-lightbox-caption">{lightbox.caption}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
