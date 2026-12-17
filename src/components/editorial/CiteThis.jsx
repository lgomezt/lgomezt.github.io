import { useId, useRef, useState } from 'react'

export default function CiteThis({ citation }) {
  const headingId = useId()
  const citationTextRef = useRef(null)
  const bibtexTextRef = useRef(null)
  const detailsRef = useRef(null)
  const [feedback, setFeedback] = useState('')

  async function copy(format) {
    const isBibtex = format === 'bibtex'
    try {
      await navigator.clipboard.writeText(citation[format])
      setFeedback(isBibtex ? 'BibTeX copied.' : 'Citation copied.')
    } catch {
      if (isBibtex) detailsRef.current.open = true
      const node = isBibtex ? bibtexTextRef.current : citationTextRef.current
      const selection = window.getSelection()
      if (!selection || !node) return
      const range = document.createRange()
      range.selectNodeContents(node)
      selection.removeAllRanges()
      selection.addRange(range)
      setFeedback('Text selected. Use your device’s Copy command.')
    }
  }

  return (
    <section className="paper-citation paper-section--grid" aria-labelledby={headingId}>
      <h2 className="paper-section-heading" id={headingId}>Cite this</h2>
      <div className="paper-section-content">
        <p className="paper-citation-text" ref={citationTextRef}>{citation.text}</p>
        <div className="paper-citation-actions">
          <button type="button" onClick={() => copy('text')}>Copy citation</button>
          <button type="button" onClick={() => copy('bibtex')}>Copy BibTeX</button>
          <span className="paper-citation-status" role="status">{feedback}</span>
        </div>
        <details className="paper-citation-bibtex" ref={detailsRef}>
          <summary>View BibTeX</summary>
          <pre ref={bibtexTextRef}><code>{citation.bibtex}</code></pre>
        </details>
      </div>
    </section>
  )
}
