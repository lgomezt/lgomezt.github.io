import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { isPageSwipe } from './touchIntent'
import {
  createDotMatrix,
  createNewspaperPage,
  DEFAULT_TIMES_SEQUENCE,
} from './dotMatrix'
import './SideProjectsSection.css'

const STORAGE_KEY = 'lgomezt_side_projects_positions_v1'
const DRAG_THRESHOLD_PX = 6

const INITIAL_OFFSETS = {
  hips: { x: 0, y: 0 },
  times: { x: 0, y: 0 },
  parcheh: { x: 0, y: 0 },
}

const PROJECT_DESTINATIONS = {
  hips: {
    label: 'Hips Don’t Lie',
    to: '/projects/hips-dont-lie',
  },
  parcheh: {
    label: 'Parcheh',
    to: '/projects/parcheh',
  },
}

function loadSavedOffsets() {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return INITIAL_OFFSETS
    const parsed = JSON.parse(raw)
    return {
      hips: parsed?.hips || { x: 0, y: 0 },
      times: parsed?.times || { x: 0, y: 0 },
      parcheh: parsed?.parcheh || { x: 0, y: 0 },
    }
  } catch {
    return INITIAL_OFFSETS
  }
}

export default function SideProjectsSection({
  timesSequence = DEFAULT_TIMES_SEQUENCE,
  portrait,
}) {
  const deskRef = useRef(null)
  const printerHostRef = useRef(null)
  const printerApiRef = useRef(null)
  const propRefs = useRef({})
  const dragRef = useRef(null)
  const draggedRecentlyRef = useRef({})
  const zCounterRef = useRef(10)
  const lastPortrait = useRef(portrait)

  const [offsets, setOffsets] = useState(loadSavedOffsets)
  const [zOrders, setZOrders] = useState({ hips: 2, times: 3, parcheh: 4 })
  const [draggingId, setDraggingId] = useState(null)
  const [touchActiveId, setTouchActiveId] = useState(null)

  const offsetsRef = useRef(offsets)
  offsetsRef.current = offsets

  // Persist dragged offsets in sessionStorage so return/navigation preserves desk layout
  useEffect(() => {
    if (draggingId) return
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(offsets))
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, [offsets, draggingId])

  // Mount Codex's P2 Dot Matrix factory cleanly outside React state (Strict Mode safe!)
  useEffect(() => {
    const host = printerHostRef.current
    if (!host) return undefined
    const device = createDotMatrix(timesSequence, createNewspaperPage)
    host.replaceChildren(device)
    printerApiRef.current = device
    return () => {
      device.destroy()
      device.remove()
      if (printerApiRef.current === device) {
        printerApiRef.current = null
      }
    }
  }, [timesSequence])

  // Cancel printer motion if page hides / navigates away
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) printerApiRef.current?.cancel()
    }
    window.addEventListener('visibilitychange', onVisibility)
    return () => window.removeEventListener('visibilitychange', onVisibility)
  }, [])

  // Reset offsets if viewport crosses portrait/desktop layout mode so props never land off-stage
  useEffect(() => {
    if (lastPortrait.current !== portrait) {
      lastPortrait.current = portrait
      setOffsets(INITIAL_OFFSETS)
    }
  }, [portrait])

  useEffect(() => {
    const desk = deskRef.current
    const keepDrag = (e) => {
      const s = dragRef.current
      if (s?.pointerType !== 'touch' || e.touches.length !== 1 || !e.cancelable) return
      const { clientX, clientY } = e.touches[0]
      if (s.moved || !isPageSwipe(clientX - s.startX, clientY - s.startY, e.timeStamp - s.startTime)) {
        e.preventDefault()
      }
    }
    desk.addEventListener('touchmove', keepDrag, { passive: false })
    return () => desk.removeEventListener('touchmove', keepDrag)
  }, [])

  const isInsideCircleHit = (el, clientX, clientY) => {
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width * 0.5
    const cy = rect.top + rect.height * 0.5
    const r = Math.min(rect.width, rect.height) * 0.5
    return Math.hypot(clientX - cx, clientY - cy) <= r * 1.02
  }

  const handlePointerDown = (id) => (e) => {
    if (!e.isPrimary) return
    if (e.pointerType === 'mouse' && e.button !== 0) return

    const el = propRefs.current[id]
    if (!el) return

    // For circular vinyl record, let transparent outer corners pass through cleanly!
    if (id === 'hips' && !isInsideCircleHit(el, e.clientX, e.clientY)) {
      return
    }

    // Prevent bubbling into OverheadDesk's stage handler
    e.stopPropagation()

    const cur = offsetsRef.current[id] || { x: 0, y: 0 }
    draggedRecentlyRef.current[id] = false
    dragRef.current = {
      id,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startTime: e.timeStamp,
      startX: e.clientX,
      startY: e.clientY,
      origX: cur.x,
      origY: cur.y,
      baseRect: el.getBoundingClientRect(),
      moved: false,
    }

    if (e.pointerType === 'touch' && id !== 'times') {
      setTouchActiveId(id)
    }

    try {
      el.setPointerCapture(e.pointerId)
    } catch {
      // ignore
    }
  }

  const handlePointerMove = (id) => (e) => {
    const sess = dragRef.current
    if (!sess || sess.id !== id || sess.pointerId !== e.pointerId) return
    e.stopPropagation()

    const dx = e.clientX - sess.startX
    const dy = e.clientY - sess.startY

    if (!sess.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
      if (sess.pointerType === 'touch' && isPageSwipe(dx, dy, e.timeStamp - sess.startTime)) return
      sess.moved = true
      draggedRecentlyRef.current[id] = true
      setDraggingId(id)
      zCounterRef.current += 1
      const nextZ = zCounterRef.current
      setZOrders((prev) => ({ ...prev, [id]: nextZ }))
    }

    const desk = deskRef.current
    const bounds = desk?.getBoundingClientRect()
    let targetX = sess.origX + dx
    let targetY = sess.origY + dy

    // Keep every object comfortably retrievable within generous desk bounds
    if (bounds) {
      const marginX = sess.baseRect.width * 0.35
      const marginY = sess.baseRect.height * 0.3
      const minDx = bounds.left - marginX - sess.baseRect.left
      const maxDx = bounds.right + marginX - sess.baseRect.right
      const minDy = bounds.top - marginY - sess.baseRect.top
      const maxDy = bounds.bottom + marginY - sess.baseRect.bottom
      targetX = sess.origX + Math.min(maxDx, Math.max(minDx, dx))
      targetY = sess.origY + Math.min(maxDy, Math.max(minDy, dy))
    }

    setOffsets((prev) => ({
      ...prev,
      [id]: { x: targetX, y: targetY },
    }))
  }

  const endDrag = (id) => (e) => {
    const sess = dragRef.current
    if (!sess || sess.id !== id) return
    e.stopPropagation()

    const el = propRefs.current[id]
    try {
      if (el && el.hasPointerCapture(sess.pointerId)) {
        el.releasePointerCapture(sess.pointerId)
      }
    } catch {
      // ignore
    }

    const wasTouch = sess.pointerType === 'touch'
    const didMove = sess.moved
    dragRef.current = null
    setDraggingId(null)

    if (wasTouch && id !== 'times') {
      window.setTimeout(() => {
        setTouchActiveId((cur) => (cur === id ? null : cur))
      }, didMove ? 260 : 1200)
    }
  }

  const handleClick = (id) => (e) => {
    // Suppress navigation if user dragged beyond 6 CSS pixels (keep keyboard Enter working: event.detail === 0)
    if (draggedRecentlyRef.current[id] && e.detail > 0) {
      e.preventDefault()
      e.stopPropagation()
      draggedRecentlyRef.current[id] = false
      return
    }
    draggedRecentlyRef.current[id] = false
  }

  return (
    <section
      id="side-projects"
      className="side-projects-section"
      aria-labelledby="side-projects-title"
    >
      {/* Scoped SVG alpha-channel filters for Parcheh's original blue & coral torn-paper mark */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <filter id="parcheh-blue" colorInterpolationFilters="sRGB">
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -4 0 4 0 0" />
          </filter>
          <filter id="parcheh-coral" colorInterpolationFilters="sRGB">
            <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  5 0 -5 0 -0.66" />
          </filter>
        </defs>
      </svg>

      <h2 id="side-projects-title" className="side-projects-heading" tabIndex={-1}>
        Side projects
      </h2>

      <div ref={deskRef} className="side-projects-desk">
        {/* 1. V1 · Hips Don't Lie — DREAMER Picture Disc */}
        <Link
          ref={(el) => {
            propRefs.current.hips = el
          }}
          to={PROJECT_DESTINATIONS.hips.to}
          data-side-project="hips"
          aria-label="Hips Don’t Lie"
          className={`sp-prop sp-record ${draggingId === 'hips' ? 'sp-prop--dragging' : ''} ${touchActiveId === 'hips' ? 'sp-prop--active' : ''}`}
          style={{
            zIndex: zOrders.hips,
            '--sp-x': `${offsets.hips.x}px`,
            '--sp-y': `${offsets.hips.y}px`,
          }}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown('hips')}
          onPointerMove={handlePointerMove('hips')}
          onPointerUp={endDrag('hips')}
          onPointerCancel={endDrag('hips')}
          onClick={handleClick('hips')}
        >
          <div className="sp-record-shadow">
            <div className="sp-wax" role="img" aria-label="DREAMER picture disc" />
          </div>
          <span className="sp-prop-label">{PROJECT_DESTINATIONS.hips.label}</span>
        </Link>

        {/* TODO: Link the printer after the Lucas Times article is ready. */}
        <div
          ref={(el) => {
            propRefs.current.times = el
          }}
          data-side-project="times"
          role="img"
          aria-label="The Lucas Times"
          className={`sp-prop sp-press ${draggingId === 'times' ? 'sp-prop--dragging' : ''}`}
          style={{
            zIndex: zOrders.times,
            '--sp-x': `${offsets.times.x}px`,
            '--sp-y': `${offsets.times.y}px`,
          }}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onPointerEnter={(e) => {
            if (e.pointerType !== 'touch') printerApiRef.current?.start()
          }}
          onPointerLeave={(e) => {
            if (e.pointerType !== 'touch') printerApiRef.current?.stop()
          }}
          onPointerDown={handlePointerDown('times')}
          onPointerMove={handlePointerMove('times')}
          onPointerUp={endDrag('times')}
          onPointerCancel={endDrag('times')}
        >
          <div ref={printerHostRef} className="sp-press-host" />
          <span className="sp-prop-label">The Lucas Times</span>
        </div>

        {/* 3. Parcheh — Original Blue & Coral Paper-Cut Mark */}
        <Link
          ref={(el) => {
            propRefs.current.parcheh = el
          }}
          to={PROJECT_DESTINATIONS.parcheh.to}
          data-side-project="parcheh"
          aria-label="Parcheh"
          className={`sp-prop sp-patch ${draggingId === 'parcheh' ? 'sp-prop--dragging' : ''} ${touchActiveId === 'parcheh' ? 'sp-prop--active' : ''}`}
          style={{
            zIndex: zOrders.parcheh,
            '--sp-x': `${offsets.parcheh.x}px`,
            '--sp-y': `${offsets.parcheh.y}px`,
          }}
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onPointerDown={handlePointerDown('parcheh')}
          onPointerMove={handlePointerMove('parcheh')}
          onPointerUp={endDrag('parcheh')}
          onPointerCancel={endDrag('parcheh')}
          onClick={handleClick('parcheh')}
        >
          <div className="sp-pieces" aria-hidden="true">
            {['Lucas', 'Edith'].map((name) => (
              <span key={name} className={`sp-piece sp-piece--${name.toLowerCase()}`}>
                <img src="/desk/overhead/parcheh-mark.png" alt="" draggable={false} />
                <span className="sp-cursor">
                  <svg viewBox="0 0 26 31">
                    <path d="M0 0L24 17.5 13.5 19 9 29Z" stroke="white" strokeLinejoin="round" strokeWidth="2.4" />
                  </svg>
                  {name}
                </span>
              </span>
            ))}
          </div>
          <span className="sp-prop-label">{PROJECT_DESTINATIONS.parcheh.label}</span>
        </Link>
      </div>
    </section>
  )
}
