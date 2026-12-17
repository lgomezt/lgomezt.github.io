import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router-dom'
import { landPapers } from '../components/desk/paperFlight'
import EditorialNav from '../components/editorial/EditorialNav'
import { RESEARCH_WORKS } from '../constants/siteContent'
import './Research.css'

const FEATURED_TAGS = new Set(['Teachable Agents', 'Learning by Teaching'])

function renderInlineEmphasis(text) {
  if (!text || typeof text !== 'string') return text
  return text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**')) {
      return <b key={idx}>{token.slice(2, -2)}</b>
    }
    if (token.startsWith('*') && token.endsWith('*')) {
      return <em key={idx}>{token.slice(1, -1)}</em>
    }
    return token
  })
}

function ResearchList({ entries, preview }) {
  return (
    <ul className="research-list">
      {entries.map((entry) => (
        <li key={entry.id} id={entry.id}>
          <Link
            to={`/research/${entry.id}`}
            className="research-entry"
            onPointerEnter={event => {
              if (event.pointerType === 'mouse') preview(entry)
            }}
            onFocus={() => preview(entry)}
          >
            <time>{entry.year}</time>
            <span>
              <span className="research-entry-title">{entry.shortTitle}</span>
              <span className="research-entry-meta">
                <span>{entry.venue}</span>
                {entry.topics.map((topic) => (
                  <span key={topic} className="research-entry-tag-wrap">
                    <span className="research-entry-sep" aria-hidden="true">·</span>
                    <span
                      className={
                        FEATURED_TAGS.has(topic)
                          ? 'research-entry-tag research-entry-tag--focus'
                          : 'research-entry-tag'
                      }
                    >
                      {topic}
                    </span>
                  </span>
                ))}
              </span>
            </span>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor"
              strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12h16m-7-7 7 7-7 7" />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function PaperStack({ arriving, preview }) {
  const stack = useRef(null)
  const previewImage = preview?.id === 'hips-dont-lie'
    ? '/research/spectrogram.jpg'
    : preview?.leadImage
  useLayoutEffect(() => {
    if (arriving) return landPapers(stack.current)
  }, [arriving])

  return (
    <div className="research-still" aria-hidden="true">
      <div className="research-stack" ref={stack}>
        <img data-paper="paper-under-2" src="/desk/overhead/paper-benchmark.webp" alt="" />
        <img data-paper="paper-under-1" src="/desk/overhead/published-research-figure.webp" alt="" />
        <img data-paper="paper-top" src="/desk/overhead/paper-classroom.webp" alt="" />
        {preview && (
          <div className="research-proof" key={preview.id}>
            <div className="research-proof-meta">{preview.venue} · {preview.year}</div>
            <strong>{preview.shortTitle || preview.title}</strong>
            {previewImage && <img src={previewImage} alt="" />}
            <p>{renderInlineEmphasis(preview.tldr ?? preview.indexSummary?.[0] ?? preview.abstract)}</p>
          </div>
        )}
        <img className="research-marker" src="/desk/overhead/muji-window-orange.webp" alt="" />
      </div>
    </div>
  )
}

export default function Research() {
  const [preview, setPreview] = useState(null)
  const { state } = useLocation()
  const action = useNavigationType()
  const arriving = action === 'PUSH' && state?.paperFlight

  return (
    <div className="research-shell" data-arriving={arriving || undefined}>
      <EditorialNav active="research" />
      <main className="research-main">
        <PaperStack arriving={arriving} preview={preview} />
        <div className="research-index" onMouseLeave={() => setPreview(null)}
          onBlur={event => {
            if (!event.currentTarget.contains(event.relatedTarget)) setPreview(null)
          }}>
          <h1>Research</h1>
          <section aria-label="Research papers, demos and workshops">
            <ResearchList entries={RESEARCH_WORKS} preview={setPreview} />
          </section>
        </div>
      </main>
    </div>
  )
}
