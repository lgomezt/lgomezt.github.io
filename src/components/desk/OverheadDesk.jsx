import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Notebook from './Notebook'
import SideProjectsSection from './SideProjectsSection'
import { openResearch } from './paperFlight'
import { isPageSwipe } from './touchIntent'
import './OverheadDesk.css'

const CANON_W = 1672
const CANON_V1_H = 941

const ASSET_BASE = '/desk/overhead'

const ASSET_META = {
  paperTop: { src: `${ASSET_BASE}/paper-classroom.webp`, aspect: 1096 / 790 },
  paperMiddle: { src: `${ASSET_BASE}/published-research-figure.webp`, aspect: 1096 / 790 },
  paperBottom: { src: `${ASSET_BASE}/paper-benchmark.webp`, aspect: 1096 / 790 },
  lampArm: { src: `${ASSET_BASE}/lamp-arm.webp`, aspect: 249 / 1273 },
  lampHead: { src: `${ASSET_BASE}/lamp-head.webp`, aspect: 860 / 848 },
  mujiHighlighter: { src: `${ASSET_BASE}/muji-window-orange.webp`, aspect: 825 / 131 },
  mujiPen: { src: `${ASSET_BASE}/muji-pen.webp`, aspect: 833 / 95 },
  chiBadge: { src: `${ASSET_BASE}/chi-badge.webp`, aspect: 662 / 1217 },
  orchid: { src: `${ASSET_BASE}/orchid.webp`, aspect: 775 / 912 },
  orchidPetal: { src: `${ASSET_BASE}/orchid-petal.webp`, aspect: 552 / 535 },
  coffeeMug: { src: `${ASSET_BASE}/coffee-mug.webp`, aspect: 641 / 728 },
  moleskine: { src: `${ASSET_BASE}/moleskine-notebook.webp`, aspect: 658 / 806 },
  rings: [
    `${ASSET_BASE}/coffee-ring-1.webp`,
    `${ASSET_BASE}/coffee-ring-2.webp`,
    `${ASSET_BASE}/coffee-ring-3.webp`,
    `${ASSET_BASE}/coffee-ring-4.webp`,
  ],
}

// Measured circular coffee bowl center inside coffee-mug.webp
const MUG_BOWL_U = 0.4059
const MUG_BOWL_V = 0.4745

// Lamp head brass hinge pivot normalized inside lamp-head*.webp
const LAMP_HEAD_PIVOT_U = 0.5
const LAMP_HEAD_PIVOT_V = 0.89
// Lamp arm right brass pivot & off-screen left mount pivot normalized inside lamp-arm.webp
const LAMP_ARM_MOUNT_U = 0.06
const LAMP_ARM_MOUNT_V = 0.5
const LAMP_ARM_PIVOT_U = 0.87
const LAMP_ARM_PIVOT_V = 0.45

const LAMP_REST_ANGLE = 82 // degrees clockwise from pointing straight up
const LAMP_MIN_ANGLE = 24
const LAMP_MAX_ANGLE = 156

const ARM_MIN_ANGLE = -40
const ARM_MAX_ANGLE = 16

// Outside-to-inside staggered entrance choreography (inspired by surya.website)
const ENTRANCE_CONFIG = {
  'paper-under-2': { x: -145, y: 85, rot: 5, delay: 0.16, dur: 1.32, v2: false },
  'paper-under-1': { x: -160, y: 100, rot: 7, delay: 0.28, dur: 1.36, v2: false },
  'paper-top': { x: -175, y: 115, rot: 9, delay: 0.40, dur: 1.40, v2: false },
  'muji-highlighter': { x: -38, y: 95, rot: -12, delay: 0.56, dur: 1.30, v2: false },
  'chi-badge': { x: 120, y: -110, rot: -7, delay: 0.66, dur: 1.42, v2: false },
  orchid: { x: 185, y: -18, rot: -6, delay: 0.80, dur: 1.42, v2: false },
  'coffee-mug': { x: 115, y: 95, rot: 8, delay: 0.94, dur: 1.38, v2: false },
  moleskine: { x: 0, y: 68, rot: 0, delay: 0.08, dur: 1.28, v2: true },
  'orchid-petal': { x: -78, y: 24, rot: -14, delay: 0.32, dur: 1.25, v2: true },
  'muji-pen-2': { x: 86, y: 32, rot: 10, delay: 0.42, dur: 1.25, v2: true },
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))

/**
 * Compute world-space right brass pivot of the lamp arm, anchored around its off-screen left mount
 * so swinging arm.rotation smoothly pivots the arm UP and DOWN from the left wall/desk clamp!
 */
function getLampArmPivot(arm) {
  const armH = arm.width * ASSET_META.lampArm.aspect
  const mountX = arm.x + arm.width * LAMP_ARM_MOUNT_U
  const mountY = arm.y + armH * LAMP_ARM_MOUNT_V
  const lx = (LAMP_ARM_PIVOT_U - LAMP_ARM_MOUNT_U) * arm.width
  const ly = (LAMP_ARM_PIVOT_V - LAMP_ARM_MOUNT_V) * armH
  const rad = (arm.rotation * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  return {
    x: mountX + lx * cos - ly * sin,
    y: mountY + lx * sin + ly * cos,
    mountX,
    mountY,
  }
}

const notebookHeight = 520
const turnTravel = 630
const stageHeight = ({ isMobile, v1CanonH }) =>
  v1CanonH + (isMobile ? notebookHeight + turnTravel + 224 : Math.max(v1CanonH, 1000))
const propHeight = prop => prop.height ?? prop.width * ASSET_META[prop.assetKey].aspect

function createInitialLayout(isPortrait, v1CanonH) {
  if (!isPortrait) {
    // Cap vertical stretch so highlighter stays anchored on paper edge and coffee rings stay beside mug
    const yScale = clamp(v1CanonH / CANON_V1_H, 1, 1.15)
    const v2Top = v1CanonH
    // Positioned so right brass pivot at rest (-22deg) matches (x: 151, y: 336) cleanly
    const lampArm = {
      x: -168,
      y: 422 * yScale,
      width: 392,
      rotation: -22,
    }
    const lampHeadWidth = 266
    const props = [
      {
        id: 'paper-under-2',
        assetKey: 'paperBottom',
        x: -140,
        y: 222 * yScale,
        width: 580,
        rotation: -16,
        tier: 1,
        z: 6,
        stainable: true,
        stains: [],
        shadowDepth: 0.72,
      },
      {
        id: 'paper-under-1',
        assetKey: 'paperMiddle',
        x: -118,
        y: 210 * yScale,
        width: 584,
        rotation: -25,
        tier: 1,
        z: 7,
        stainable: true,
        stains: [],
        shadowDepth: 0.78,
      },
      {
        id: 'paper-top',
        assetKey: 'paperTop',
        x: -102,
        y: 238 * yScale,
        width: 584,
        rotation: -21.5,
        tier: 1,
        z: 9,
        stainable: true,
        stains: [],
        shadowDepth: 0.85,
      },
      {
        id: 'moleskine',
        assetKey: 'moleskine',
        x: 281,
        y: v2Top + Math.max(56, (v1CanonH - 906) * 0.48),
        width: 1110,
        rotation: 0,
        tier: 1,
        z: 10,
        stainable: true,
        stains: [],
        shadowDepth: 1.15,
      },
      {
        id: 'orchid-petal',
        assetKey: 'orchidPetal',
        x: 119,
        y: v2Top + Math.max(360, v1CanonH * 0.41),
        width: 134,
        rotation: -6,
        tier: 2,
        z: 12,
        stainable: false,
        stains: [],
        shadowDepth: 0.55,
      },
      {
        id: 'muji-pen-2',
        assetKey: 'mujiPen',
        x: 1436,
        y: v2Top + Math.max(216, v1CanonH * 0.25),
        width: 58,
        rotation: 6.5,
        tier: 2,
        z: 13,
        stainable: false,
        stains: [],
        shadowDepth: 0.68,
      },
      {
        id: 'muji-highlighter',
        assetKey: 'mujiHighlighter',
        x: 478,
        y: 618 * yScale,
        width: 54,
        rotation: -41.5,
        tier: 2,
        z: 14,
        stainable: false,
        stains: [],
        shadowDepth: 0.75,
      },
      {
        id: 'orchid',
        assetKey: 'orchid',
        x: 1404,
        y: 306 * yScale,
        width: 458,
        rotation: 15,
        tier: 2,
        z: 15,
        stainable: false,
        stains: [],
        shadowDepth: 0.92,
      },
      {
        id: 'chi-badge',
        assetKey: 'chiBadge',
        x: 942,
        y: 54 * yScale,
        width: 494,
        rotation: 2,
        tier: 2,
        z: 16,
        stainable: false,
        stains: [],
        shadowDepth: 0.88,
      },
      {
        id: 'coffee-mug',
        assetKey: 'coffeeMug',
        x: 1196,
        y: 644 * yScale,
        width: 242,
        rotation: 0,
        tier: 2,
        z: 18,
        stainable: false,
        stains: [],
        shadowDepth: 1.25,
      },
    ]

    const deskStains = [
      {
        id: 'init-ring-1',
        variant: 3,
        x: 1188,
        y: 814 * yScale,
        size: 124,
        rotation: 28,
        opacity: 0.5,
      },
      {
        id: 'init-ring-2',
        variant: 0,
        x: 1399,
        y: 677 * yScale,
        size: 146,
        rotation: -16,
        opacity: 0.48,
      },
      {
        id: 'init-ring-v2',
        variant: 1,
        x: 1438,
        y: v2Top + 74,
        size: 152,
        rotation: 112,
        opacity: 0.42,
      },
    ]

    return {
      lampArm,
      lampHeadWidth,
      props,
      deskStains,
    }
  }

  // Portrait layout (phones & portrait tablets, canonical width = 390)
  const mw = 390
  const vh = v1CanonH
  const isShortPortrait = vh < 720
  const topRow = vh * 0.21
  const fit = Math.min(1, vh / 640)
  const lampArm = {
    x: -96,
    y: topRow + 30,
    width: 174,
    rotation: -16,
  }
  const lampHeadWidth = (isShortPortrait ? 104 : 114) * fit
  const props = [
    {
      id: 'paper-under-2',
      assetKey: 'paperBottom',
      x: -74 * fit,
      y: vh * 0.68,
      width: 224 * fit,
      rotation: -15,
      tier: 1,
      z: 6,
      stainable: true,
      stains: [],
      shadowDepth: 0.72,
    },
    {
      id: 'paper-under-1',
      assetKey: 'paperMiddle',
      x: -66 * fit,
      y: vh * 0.67,
      width: 226 * fit,
      rotation: -24,
      tier: 1,
      z: 7,
      stainable: true,
      stains: [],
      shadowDepth: 0.78,
    },
    {
      id: 'paper-top',
      assetKey: 'paperTop',
      x: -58 * fit,
      y: vh * 0.66,
      width: 226 * fit,
      rotation: -20,
      tier: 1,
      z: 9,
      stainable: true,
      stains: [],
      shadowDepth: 0.85,
    },
    {
      id: 'moleskine',
      assetKey: 'moleskine',
      x: 10,
      y: vh + 112,
      width: 370,
      height: notebookHeight,
      rotation: 0,
      tier: 1,
      z: 10,
      stainable: true,
      stains: [],
      shadowDepth: 1.1,
    },
    {
      id: 'orchid-petal',
      assetKey: 'orchidPetal',
      x: 26,
      y: vh + 29,
      width: 66,
      rotation: -12,
      tier: 2,
      z: 12,
      stainable: false,
      stains: [],
      shadowDepth: 0.55,
    },
    {
      id: 'muji-pen-2',
      assetKey: 'mujiPen',
      x: mw * 0.46,
      y: vh + notebookHeight + turnTravel + 60,
      width: 24,
      rotation: 84,
      tier: 2,
      z: 13,
      stainable: false,
      stains: [],
      shadowDepth: 0.65,
    },
    {
      id: 'muji-highlighter',
      assetKey: 'mujiHighlighter',
      x: 152 * fit,
      y: vh * 0.725,
      width: 28 * fit,
      rotation: -36,
      tier: 2,
      z: 14,
      stainable: false,
      stains: [],
      shadowDepth: 0.72,
    },
    {
      id: 'orchid',
      assetKey: 'orchid',
      x: mw - 122 * fit,
      y: vh * (isShortPortrait ? 0.58 : 0.56),
      width: (isShortPortrait ? 156 : 174) * fit,
      rotation: 14,
      tier: 2,
      z: 15,
      stainable: false,
      stains: [],
      shadowDepth: 0.9,
    },
    {
      id: 'chi-badge',
      assetKey: 'chiBadge',
      x: mw - 208 * fit,
      y: topRow - 54 * fit,
      width: (isShortPortrait ? 200 : 214) * fit,
      rotation: 2,
      tier: 2,
      z: 16,
      stainable: false,
      stains: [],
      shadowDepth: 0.85,
    },
    {
      id: 'coffee-mug',
      assetKey: 'coffeeMug',
      x: mw - 134,
      y: vh * (isShortPortrait ? 0.79 : 0.76),
      width: (isShortPortrait ? 108 : 118) * fit,
      rotation: 0,
      tier: 2,
      z: 18,
      stainable: false,
      stains: [],
      shadowDepth: 1.15,
    },
  ]

  const deskStains = [
    {
      id: 'init-ring-m1',
      variant: 3,
      x: mw - 138,
      y: vh * 0.84,
      size: 62,
      rotation: 24,
      opacity: 0.5,
    },
    {
      id: 'init-ring-m2',
      variant: 0,
      x: mw - 42,
      y: vh * 0.77,
      size: 68,
      rotation: -14,
      opacity: 0.46,
    },
    {
      id: 'init-ring-mv2',
      variant: 1,
      x: mw - 64,
      y: vh + 56,
      size: 74,
      rotation: 110,
      opacity: 0.42,
    },
  ]

  return {
    lampArm,
    lampHeadWidth,
    props,
    deskStains,
  }
}

export default function OverheadDesk() {
  const navigate = useNavigate()
  const stageRef = useRef(null)
  const headlineRef = useRef(null)
  const hitMasksRef = useRef({})
  const ringCounterRef = useRef(0)
  const zCounterRef = useRef(30)

  const measureViewport = () => {
    const w = typeof window !== 'undefined' ? window.innerWidth : CANON_W
    const h = typeof window !== 'undefined' ? window.innerHeight : CANON_V1_H
    // Landscape phones have room for the wide desk, even below 768px.
    const isMobile = w < 540 || (w < 768 && h > w * 0.8) || (w <= 1024 && h > w * 1.05)
    const canonW = isMobile ? 390 : CANON_W
    const scale = w / canonW
    const minV1CanonH = isMobile
      ? clamp(h / scale, w < 540 ? 640 : 520, 960)
      : Math.max(CANON_V1_H, h / scale)
    return { w, h, isMobile, canonW, scale, v1CanonH: minV1CanonH }
  }

  const [vp, setVp] = useState(measureViewport)
  const [lampAngle, setLampAngle] = useState(LAMP_REST_ANGLE)
  const [lampHeight, setLampHeight] = useState(0.35) // 0 (low focused spotlight) .. 1 (high wide glow)
  const [activeDragId, setActiveDragId] = useState(null)
  const [hoverInteractive, setHoverInteractive] = useState(false)
  const [headlineFontPx, setHeadlineFontPx] = useState(() => (vp.isMobile ? 36 : 80))
  const [v1Settled, setV1Settled] = useState(false)
  const [v2Visible, setV2Visible] = useState(false)
  const [v2Settled, setV2Settled] = useState(false)
  const v2SentinelRef = useRef(null)

  // Release entrance animation wrappers cleanly once V1 choreography finishes so dragging has zero extra transform layers
  useEffect(() => {
    const t = window.setTimeout(() => setV1Settled(true), 3300)
    return () => window.clearTimeout(t)
  }, [])

  // Trigger Viewport 2 smooth entrance when scrolling down to the notebook
  useEffect(() => {
    const el = v2SentinelRef.current
    if (!el || v2Visible) return
    if (typeof IntersectionObserver === 'undefined') {
      setV2Visible(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setV2Visible(true)
          io.disconnect()
        }
      },
      { threshold: 0.08 }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [v2Visible])

  useEffect(() => {
    if (!v2Visible) return
    const t = window.setTimeout(() => setV2Settled(true), 1950)
    return () => window.clearTimeout(t)
  }, [v2Visible])

  const initial = useMemo(
    () => createInitialLayout(vp.isMobile, vp.v1CanonH),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [vp.isMobile]
  )

  const [propsState, setPropsState] = useState(initial.props)
  const [deskStains, setDeskStains] = useState(initial.deskStains)
  const [lampArm, setLampArm] = useState(initial.lampArm)
  const [lampHeadWidth, setLampHeadWidth] = useState(initial.lampHeadWidth)

  const propsRef = useRef(propsState)
  propsRef.current = propsState
  const lampAngleRef = useRef(lampAngle)
  lampAngleRef.current = lampAngle
  const lampHeightRef = useRef(lampHeight)
  lampHeightRef.current = lampHeight
  const lampArmRef = useRef(lampArm)
  lampArmRef.current = lampArm
  const lampHeadWidthRef = useRef(lampHeadWidth)
  lampHeadWidthRef.current = lampHeadWidth
  const vpRef = useRef(vp)
  vpRef.current = vp

  const dragSessionRef = useRef(null)
  const travel = useRef(0)

  useEffect(() => {
    if (!vp.isMobile) {
      travel.current = 0
      return
    }
    const stage = stageRef.current
    const prop = stage.querySelector('[data-prop-id="moleskine"]')
    const book = prop.querySelector('.notebook-notes')
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    function scrollBook() {
      const center = (window.innerHeight / 2 - stage.getBoundingClientRect().top) / vp.scale
      const offset = clamp(center - vp.v1CanonH - 112 - notebookHeight / 2, 0, turnTravel)
      travel.current = offset
      prop.style.setProperty('--travel', `${offset * vp.scale}px`)
      const progress = clamp((offset - 135) / 360, 0, 1)
      const t = reduced.matches ? Math.round(progress) : progress * progress * (3 - 2 * progress)
      // Reflect the lifted corner across the diagonal crease. The paper
      // and its reverse share the same cut, so their edges always meet.
      const slope = .28 * Math.sin(Math.PI * t)
      const mid = 100 * (1 - t)
      const top = mid + slope * 50
      const bottom = mid - slope * 50
      prop.style.setProperty('--turn', t)
      prop.style.setProperty('--cut', `${top}% 0, ${bottom}% 100%`)
      prop.style.setProperty('--fold', `${mid}%`)
      prop.style.setProperty('--angle', `${2 * Math.atan(slope * 370 / notebookHeight)}rad`)
      prop.style.setProperty('--shade', Math.sin(Math.PI * t))
      book.dispatchEvent(new Event('turn'))
    }
    scrollBook()
    window.addEventListener('scroll', scrollBook, { passive: true })
    return () => {
      window.removeEventListener('scroll', scrollBook)
      prop.style.removeProperty('--travel')
    }
  }, [vp])

  useEffect(() => {
    const onResize = () => {
      const prev = vpRef.current
      const next = measureViewport()
      // Ignore small iOS Safari address-bar height-only jitter during vertical scrolling
      if (
        next.isMobile &&
        prev.isMobile &&
        next.w === prev.w &&
        Math.abs(next.h - prev.h) < 130
      ) {
        return
      }
      setVp(next)
      if (next.isMobile !== prev.isMobile || (next.isMobile && next.v1CanonH !== prev.v1CanonH)) {
        dragSessionRef.current = null
        setActiveDragId(null)
        const fresh = createInitialLayout(next.isMobile, next.v1CanonH)
        setPropsState(fresh.props)
        setDeskStains(fresh.deskStains)
        setLampArm(fresh.lampArm)
        setLampHeadWidth(fresh.lampHeadWidth)
        setLampAngle(LAMP_REST_ANGLE)
        setLampHeight(0.35)
      }
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // Build offscreen alpha hit-masks for pixel-accurate transparent pass-through
  useEffect(() => {
    let cancelled = false
    const entries = Object.entries(ASSET_META).filter(([k]) => k !== 'rings')
    entries.forEach(([key, { src }]) => {
      const img = new Image()
      img.crossOrigin = 'anonymous'
      img.onload = () => {
        if (cancelled) return
        const maxSide = 160
        const ratio = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight))
        const w = Math.max(8, Math.round(img.naturalWidth * ratio))
        const h = Math.max(8, Math.round(img.naturalHeight * ratio))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return
        ctx.drawImage(img, 0, 0, w, h)
        const rgba = ctx.getImageData(0, 0, w, h).data
        const alpha = new Uint8Array(w * h)
        for (let i = 0; i < w * h; i++) {
          alpha[i] = rgba[i * 4 + 3]
        }
        hitMasksRef.current[key] = { w, h, alpha }
      }
      img.src = src
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Calibrate exact Instrument Serif font size (matches abc.cjs 720px target at 1672px desktop)
  useEffect(() => {
    let active = true
    const fitHeadline = () => {
      const el = headlineRef.current
      if (!el || !active) return
      const currentVp = vpRef.current
      const probeSize = 80
      el.style.fontSize = `${probeSize}px`
      const measuredW = el.offsetWidth
      if (!measuredW) return
      const targetW = currentVp.isMobile
        ? Math.min(currentVp.w * 0.87, 560)
        : Math.min(currentVp.w * (720 / CANON_W), currentVp.w * 0.82)
      const computed = clamp((probeSize * targetW) / measuredW, 24, 118)
      el.style.fontSize = `${computed}px`
      setHeadlineFontPx(computed)
    }

    fitHeadline()
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(fitHeadline)
    }
    return () => {
      active = false
    }
  }, [vp.w, vp.isMobile])

  const sampleAlpha = useCallback((assetKey, u, v, forgivingRadius = 0) => {
    if (u < 0 || u > 1 || v < 0 || v > 1) return false
    const mask = hitMasksRef.current[assetKey]
    if (!mask) return true
    const cx = Math.min(mask.w - 1, Math.max(0, Math.floor(u * mask.w)))
    const cy = Math.min(mask.h - 1, Math.max(0, Math.floor(v * mask.h)))
    if (mask.alpha[cy * mask.w + cx] > 28) return true
    if (forgivingRadius > 0) {
      for (let dy = -forgivingRadius; dy <= forgivingRadius; dy++) {
        for (let dx = -forgivingRadius; dx <= forgivingRadius; dx++) {
          const nx = cx + dx
          const ny = cy + dy
          if (nx >= 0 && nx < mask.w && ny >= 0 && ny < mask.h) {
            if (mask.alpha[ny * mask.w + nx] > 28) return true
          }
        }
      }
    }
    return false
  }, [])

  const hitTestLampHead = useCallback(
    (canonX, canonY) => {
      const pivot = getLampArmPivot(lampArmRef.current)
      const heightScale = 0.94 + lampHeightRef.current * 0.14
      const w = lampHeadWidthRef.current * heightScale
      const h = w * ASSET_META.lampHead.aspect
      const dx = canonX - pivot.x
      const dy = canonY - pivot.y
      const rad = (-lampAngleRef.current * Math.PI) / 180
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad)
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad)
      const u = LAMP_HEAD_PIVOT_U + lx / w
      const v = LAMP_HEAD_PIVOT_V + ly / h
      return sampleAlpha('lampHead', u, v, 3)
    },
    [sampleAlpha]
  )

  const hitTestProp = useCallback(
    (prop, canonX, canonY) => {
      const h = propHeight(prop)
      const cx = prop.x + prop.width * 0.5
      const cy = prop.y + (prop.height ? travel.current : 0) + h * 0.5
      const dx = canonX - cx
      const dy = canonY - cy
      const rad = (-prop.rotation * Math.PI) / 180
      const lx = dx * Math.cos(rad) - dy * Math.sin(rad)
      const ly = dx * Math.sin(rad) + dy * Math.cos(rad)
      const u = 0.5 + lx / prop.width
      const v = 0.5 + ly / h
      if (prop.id === 'moleskine' && prop.height) {
        return u >= 0 && u <= 1 && v >= 0 && v <= 1
      }
      const radius =
        prop.assetKey === 'mujiPen' || prop.assetKey === 'mujiHighlighter' ? 5 : 1
      return sampleAlpha(prop.assetKey, u, v, radius)
    },
    [sampleAlpha]
  )

  const pickTarget = useCallback(
    (clientX, clientY) => {
      const stage = stageRef.current
      if (!stage) return null
      const rect = stage.getBoundingClientRect()
      const scale = vpRef.current.scale
      const canonX = (clientX - rect.left) / scale
      const canonY = (clientY - rect.top) / scale

      if (hitTestLampHead(canonX, canonY)) {
        return { kind: 'lamp-head', canonX, canonY }
      }

      const sorted = [...propsRef.current].sort((a, b) => b.z - a.z)
      for (const prop of sorted) {
        if (hitTestProp(prop, canonX, canonY)) {
          return { kind: 'prop', prop, canonX, canonY }
        }
      }
      return null
    },
    [hitTestLampHead, hitTestProp]
  )

  const stampCoffeeRing = useCallback((mugProp) => {
    const mugH = mugProp.width * ASSET_META.coffeeMug.aspect
    const cx = mugProp.x + mugProp.width * 0.5
    const cy = mugProp.y + mugH * 0.5
    const offX = (MUG_BOWL_U - 0.5) * mugProp.width
    const offY = (MUG_BOWL_V - 0.5) * mugH
    const rad = (mugProp.rotation * Math.PI) / 180
    const bowlX = cx + offX * Math.cos(rad) - offY * Math.sin(rad)
    const bowlY = cy + offX * Math.sin(rad) + offY * Math.cos(rad)

    ringCounterRef.current += 1
    const variant = ringCounterRef.current % ASSET_META.rings.length
    const ringSize = mugProp.width * (0.56 + ((ringCounterRef.current * 17) % 10) * 0.008)
    const ringRot = (ringCounterRef.current * 73 + Math.round(bowlX * 0.3)) % 360
    const ringOpacity = 0.44 + ((ringCounterRef.current * 11) % 7) * 0.028
    const stainId = `stain-${Date.now()}-${ringCounterRef.current}`

    const candidates = [...propsRef.current]
      .filter((p) => p.stainable)
      .sort((a, b) => b.z - a.z)

    for (const surface of candidates) {
      const sh = propHeight(surface)
      const scx = surface.x + surface.width * 0.5
      const scy = surface.y + (surface.height ? travel.current : 0) + sh * 0.5
      const dx = bowlX - scx
      const dy = bowlY - scy
      const srad = (-surface.rotation * Math.PI) / 180
      const lx = dx * Math.cos(srad) - dy * Math.sin(srad)
      const ly = dx * Math.sin(srad) + dy * Math.cos(srad)
      const u = 0.5 + lx / surface.width
      const v = 0.5 + ly / sh

      if (u >= 0.01 && u <= 0.99 && v >= 0.01 && v <= 0.99) {
        const localStain = {
          id: stainId,
          variant,
          u,
          v,
          sizeRatio: ringSize / surface.width,
          rotation: ringRot - surface.rotation,
          opacity: Math.min(0.76, ringOpacity + 0.16),
        }
        setPropsState((prev) =>
          prev.map((p) =>
            p.id === surface.id
              ? { ...p, stains: [...p.stains.slice(-14), localStain] }
              : p
          )
        )
        return
      }
    }

    setDeskStains((prev) => [
      ...prev.slice(-36),
      {
        id: stainId,
        variant,
        x: bowlX,
        y: bowlY,
        size: ringSize,
        rotation: ringRot,
        opacity: ringOpacity,
      },
    ])
  }, [])

  const beginInteraction = useCallback(
    (clientX, clientY, pointerId, isTouch) => {
      if (stageRef.current?.hasAttribute('data-flying')) return false
      const hit = pickTarget(clientX, clientY)
      if (!hit) return false
      // If user grabs any object mid-entrance, settle wrappers immediately so drag is instant & exact
      setV1Settled(true)
      if (hit.kind === 'prop' && ENTRANCE_CONFIG[hit.prop.id]?.v2) {
        setV2Visible(true)
        setV2Settled(true)
      }

      if (hit.kind === 'lamp-head') {
        const pivot = getLampArmPivot(lampArmRef.current)
        const startPointerAngle =
          (Math.atan2(hit.canonY - pivot.y, hit.canonX - pivot.x) * 180) / Math.PI
        dragSessionRef.current = {
          kind: 'lamp-head',
          pointerId,
          isTouch,
          pivot,
          startCanonX: hit.canonX,
          startCanonY: hit.canonY,
          startPointerAngle,
          startLampAngle: lampAngleRef.current,
          startArmAngle: lampArmRef.current.rotation,
          startLampHeight: lampHeightRef.current,
        }
        setActiveDragId('lamp-head')
        return true
      }

      const { prop } = hit
      zCounterRef.current += 1
      const liftedZ =
        prop.tier === 1
          ? 10 + (zCounterRef.current % 9)
          : 20 + (zCounterRef.current % 25)

      setPropsState((prev) =>
        prev.map((p) => (p.id === prop.id ? { ...p, z: liftedZ } : p))
      )

      dragSessionRef.current = {
        kind: 'prop',
        pointerId,
        isTouch,
        propId: prop.id,
        startClientX: clientX,
        startClientY: clientY,
        startCanonX: hit.canonX,
        startCanonY: hit.canonY,
        origX: prop.x,
        origY: prop.y,
        movedDist: 0,
      }
      setActiveDragId(prop.id)
      return true
    },
    [pickTarget]
  )

  const moveInteraction = useCallback((clientX, clientY) => {
    const sess = dragSessionRef.current
    if (!sess) return
    const stage = stageRef.current
    if (!stage) return
    const rect = stage.getBoundingClientRect()
    const currentVp = vpRef.current
    const scale = currentVp.scale
    const canonX = (clientX - rect.left) / scale
    const canonY = (clientY - rect.top) / scale

    if (sess.kind === 'lamp-head') {
      const dx = canonX - sess.startCanonX
      const dy = canonY - sess.startCanonY
      const sens = currentVp.isMobile ? 2.4 : 1.0

      // 2-Joint Arm Swing (up/down around off-screen left mount) + Head Swivel + 2.5D Height/Focus Pull
      const nextArmRot = clamp(
        sess.startArmAngle + dy * 0.145 * sens,
        ARM_MIN_ANGLE,
        ARM_MAX_ANGLE
      )
      setLampArm((prev) => ({ ...prev, rotation: nextArmRot }))

      const nextHeadAngle = clamp(
        sess.startLampAngle + dy * 0.22 * sens - dx * 0.14 * sens,
        LAMP_MIN_ANGLE,
        LAMP_MAX_ANGLE
      )
      setLampAngle(nextHeadAngle)

      const nextHeight = clamp(sess.startLampHeight + dx * 0.0036 * sens, 0, 1)
      setLampHeight(nextHeight)
      return
    }

    const dx = canonX - sess.startCanonX
    const dy = canonY - sess.startCanonY
    sess.movedDist = Math.max(sess.movedDist, Math.hypot(dx, dy))

    const totalCanonH = stageHeight(currentVp)
    setPropsState((prev) =>
      prev.map((p) => {
        if (p.id !== sess.propId) return p
        const ph = propHeight(p)
        const minX = -p.width * 0.65
        const maxX = currentVp.canonW - p.width * 0.35
        const minY = -ph * 0.35
        const maxY = totalCanonH - ph * 0.45
        return {
          ...p,
          x: clamp(sess.origX + dx, minX, maxX),
          y: clamp(sess.origY + dy, minY, maxY),
        }
      })
    )
  }, [])

  const endInteraction = useCallback(
    (wasCancelled = false) => {
      const sess = dragSessionRef.current
      if (!sess) return
      dragSessionRef.current = null
      setActiveDragId(null)

      if (sess.kind === 'prop' && sess.propId === 'coffee-mug' && sess.movedDist > 10) {
        const latestMug = propsRef.current.find((p) => p.id === 'coffee-mug')
        if (latestMug) {
          stampCoffeeRing(latestMug)
        }
      }

      // Click/tap without drag navigates cleanly from desk props to Research / About
      if (!wasCancelled && sess.kind === 'prop' && sess.movedDist < 6) {
        if (
          sess.propId === 'paper-top' ||
          sess.propId === 'paper-under-1' ||
          sess.propId === 'paper-under-2'
        ) {
          openResearch(stageRef.current, navigate)
        } else if (sess.propId === 'orchid' || sess.propId === 'orchid-petal') {
          navigate('/about')
        }
      }
    },
    [stampCoffeeRing, navigate]
  )

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return

    const onPointerDown = (e) => {
      if (e.pointerType === 'touch') return
      if (e.button !== 0) return
      if (e.target.closest('nav a, nav button, .notebook-notes a')) return
      const started = beginInteraction(e.clientX, e.clientY, e.pointerId, false)
      if (started) {
        e.preventDefault()
        try {
          stage.setPointerCapture(e.pointerId)
        } catch {
          // ignore
        }
      }
    }

    const onPointerMove = (e) => {
      if (e.pointerType === 'touch') return
      if (dragSessionRef.current && !dragSessionRef.current.isTouch) {
        e.preventDefault()
        moveInteraction(e.clientX, e.clientY)
        return
      }
      if (e.target.closest('nav a, nav button, .notebook-notes a')) {
        setHoverInteractive(false)
        return
      }
      const hit = pickTarget(e.clientX, e.clientY)
      setHoverInteractive(Boolean(hit))
    }

    const onPointerUp = (e) => {
      if (e.pointerType === 'touch') return
      if (dragSessionRef.current && !dragSessionRef.current.isTouch) {
        endInteraction(e.type === 'pointercancel')
        try {
          stage.releasePointerCapture(e.pointerId)
        } catch {
          // ignore
        }
      }
    }

    let pending = null
    const onTouchStart = (e) => {
      pending = null
      if (e.touches.length !== 1) {
        if (dragSessionRef.current?.isTouch) endInteraction(true)
        return
      }
      if (e.target.closest('nav a, nav button, .notebook-notes a')) return
      const { clientX: x, clientY: y, identifier } = e.touches[0]
      const target = pickTarget(x, y)
      if (target) pending = { x, y, identifier, time: e.timeStamp, book: target.prop?.id === 'moleskine' }
    }

    const onTouchMove = (e) => {
      if (e.touches.length !== 1) return
      const t = e.touches[0]
      if (pending) {
        const { x, y, identifier, time, book } = pending
        const dx = t.clientX - x
        const dy = t.clientY - y
        if (Math.hypot(dx, dy) < 6) return
        pending = null
        if ((book && Math.abs(dy) >= Math.abs(dx)) || !e.cancelable || isPageSwipe(dx, dy, e.timeStamp - time)) return
        beginInteraction(x, y, identifier, true)
      }
      if (!dragSessionRef.current?.isTouch || !e.cancelable) return
      e.preventDefault()
      moveInteraction(t.clientX, t.clientY)
    }

    const onTouchEnd = (e) => {
      const tap = pending
      pending = null
      if (tap && e.type === 'touchend') {
        const t = e.changedTouches[0]
        if (Math.hypot(t.clientX - tap.x, t.clientY - tap.y) > 8) return
        beginInteraction(tap.x, tap.y, tap.identifier, true)
      }
      if (!dragSessionRef.current?.isTouch) return
      if (e.cancelable) e.preventDefault()
      // A drag that returns to its starting point must never open a link.
      endInteraction(!tap)
    }

    stage.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    stage.addEventListener('touchstart', onTouchStart, { passive: true })
    stage.addEventListener('touchmove', onTouchMove, { passive: false })
    stage.addEventListener('touchend', onTouchEnd, { passive: false })
    stage.addEventListener('touchcancel', onTouchEnd)

    return () => {
      stage.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
      stage.removeEventListener('touchstart', onTouchStart)
      stage.removeEventListener('touchmove', onTouchMove)
      stage.removeEventListener('touchend', onTouchEnd)
      stage.removeEventListener('touchcancel', onTouchEnd)
    }
  }, [beginInteraction, moveInteraction, endInteraction, pickTarget])

  // Compute live lamp illumination geometry & responsive dynamic shadows
  const pivot = getLampArmPivot(lampArm)
  const heightScale = 0.94 + lampHeight * 0.14
  const lampHeadH = lampHeadWidth * ASSET_META.lampHead.aspect
  const aimAngleDeg = lampAngle - 90
  const aimRad = (aimAngleDeg * Math.PI) / 180
  const lampDomeCenterX = pivot.x + Math.cos(aimRad) * (lampHeadH * 0.44 * heightScale)
  const lampDomeCenterY = pivot.y + Math.sin(aimRad) * (lampHeadH * 0.44 * heightScale)
  const lightOriginX = pivot.x + Math.cos(aimRad) * (lampHeadH * 0.88 * heightScale)
  const lightOriginY = pivot.y + Math.sin(aimRad) * (lampHeadH * 0.88 * heightScale)

  const beamReachMult = 0.82 + lampHeight * 0.42
  const beamSpreadMult = 0.76 + lampHeight * 0.48
  const lampMoved =
    activeDragId === 'lamp-head' ||
    Math.abs(lampAngle - LAMP_REST_ANGLE) > 3 ||
    Math.abs(lampArm.rotation - (vp.isMobile ? -16 : -22)) > 2 ||
    Math.abs(lampHeight - 0.35) > 0.08
  const lampBeamStrength = lampMoved
    ? clamp(0.84 + (1 - lampHeight) * 0.16, 0.78, 1.0)
    : 0.62

  const angleDeltaNorm = (lampAngle - LAMP_REST_ANGLE) / 60

  const getResponsiveShadow = (prop, isLifted) => {
    const h = propHeight(prop)
    const cx = prop.x + prop.width * 0.5
    const cy = prop.y + (prop.height ? travel.current : 0) + h * 0.5

    const vx = cx - lightOriginX
    const vy = cy - lightOriginY
    const dist = Math.max(120, Math.hypot(vx, vy))
    const ux = vx / dist
    const uy = vy / dist

    const beamDot = clamp(ux * Math.cos(aimRad) + uy * Math.sin(aimRad), -0.3, 1)
    const heightShadowFactor = 1.15 - lampHeight * 0.3
    const lampInfluence =
      clamp(0.35 + beamDot * 0.55, 0.15, 0.92) *
      clamp(980 / dist, 0.25, 1) *
      heightShadowFactor

    const baseDx = 6 + angleDeltaNorm * 3.5
    const baseDy = 10 + Math.abs(angleDeltaNorm) * 1.5
    const lampDx = ux * 16 * lampInfluence
    const lampDy = uy * 16 * lampInfluence

    const depth = prop.shadowDepth || 0.85
    const liftMult = isLifted ? 1.85 : 1
    const dx = (baseDx * 0.6 + lampDx * 0.88) * depth * liftMult * vp.scale
    const dy = (baseDy * 0.6 + lampDy * 0.88) * depth * liftMult * vp.scale
    const blur = 13 * depth * (isLifted ? 1.85 : 1) * vp.scale
    const alpha = isLifted
      ? 0.36
      : clamp(0.24 + depth * 0.08 + lampInfluence * 0.06, 0.2, 0.42)

    return `drop-shadow(${dx.toFixed(1)}px ${dy.toFixed(1)}px ${blur.toFixed(1)}px rgba(46, 20, 7, ${alpha.toFixed(2)}))`
  }

  const stageHeightPx = Math.round(stageHeight(vp) * vp.scale)
  const v1HeightPx = Math.round(vp.v1CanonH * vp.scale)

  const stageCursor = activeDragId
    ? 'grabbing'
    : hoverInteractive
      ? 'grab'
      : 'default'

  const navFontSize = vp.isMobile
    ? clamp(15 * vp.scale, 14, 19)
    : clamp(20 * vp.scale, 15, 22)
  const navGap = clamp(58 * vp.scale, 28, 64)
  const socialSize = vp.isMobile
    ? clamp(21 * vp.scale, 20, 24)
    : clamp(26 * vp.scale, 20, 28)

  const footerContacts = vp.w < 540
  const socialLinks = (
    <div
      className="overhead-nav-socials"
      style={
        vp.isMobile
          ? undefined
          : {
              right: `${Math.round(34 * vp.scale)}px`,
              top: `${Math.round(18 * vp.scale)}px`,
              '--social-gap': `${Math.round(12 * vp.scale)}px`,
            }
      }
    >
      <a
        href="https://github.com/lgomezt"
        target="_blank"
        rel="noopener noreferrer"
        className="overhead-social-link"
        aria-label="GitHub"
      >
        <svg width={socialSize} height={socialSize} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
        </svg>
      </a>
      <a
        href="https://www.linkedin.com/in/lucasgomeztobon"
        target="_blank"
        rel="noopener noreferrer"
        className="overhead-social-link"
        aria-label="LinkedIn"
      >
        <svg width={socialSize} height={socialSize} viewBox="0 0 24 24" fill="currentColor">
          <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
        </svg>
      </a>
      <a
        href="mailto:lgomezto@uwaterloo.ca"
        className="overhead-social-link"
        aria-label="Email"
      >
        <svg
          width={socialSize}
          height={socialSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2.5" y="4.5" width="19" height="15" rx="2.2" />
          <path d="M3.5 6l8.5 6.5L20.5 6" />
        </svg>
      </a>
    </div>
  )

  const lampHeadShadowMult = 0.78 + lampHeight * 0.72

  return (
    <div className={`overhead-desk-root ${vp.isMobile ? 'overhead-desk-root--portrait' : ''}`}>
      <div className="overhead-daylight-wash" />

      <div
        ref={stageRef}
        className="overhead-upper-stage"
        style={{
          height: `${stageHeightPx}px`,
          cursor: stageCursor,
        }}
      >
        {/* Live DOM Navbar */}
      <nav
        className="overhead-nav overhead-nav--enter"
        aria-label="Primary"
        style={
          vp.isMobile
            ? undefined
            : {
                height: `${Math.round(76 * vp.scale)}px`,
              }
        }
      >
        <div
          className="overhead-nav-links"
          style={
            vp.isMobile
              ? undefined
              : {
                  '--nav-gap': `${navGap}px`,
                  '--nav-offset': `${Math.round(-20 * vp.scale)}px`,
                }
          }
        >
          <Link
            to="/"
            className="overhead-nav-link overhead-nav-link--active"
            style={{ fontSize: `${navFontSize}px` }}
          >
            Home
          </Link>
          <Link
            to="/research"
            onClick={(event) => {
              if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              openResearch(stageRef.current, navigate)
            }}
            className="overhead-nav-link"
            style={{ fontSize: `${navFontSize}px` }}
          >
            Research
          </Link>
          <Link
            to="/#side-projects"
            className="overhead-nav-link"
            style={{ fontSize: `${navFontSize}px` }}
          >
            Projects
          </Link>
          <Link
            to="/about"
            className="overhead-nav-link"
            style={{ fontSize: `${navFontSize}px` }}
          >
            About me
          </Link>
        </div>

        {!footerContacts && socialLinks}
      </nav>

      {/* Viewport 2 scroll sentinel */}
      <div
        ref={v2SentinelRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: `${v1HeightPx + Math.round(60 * vp.scale)}px`,
          height: '120px',
          pointerEvents: 'none',
        }}
      />

      {/* Desk-surface coffee rings */}
      {deskStains.map((stain) => {
        const sizePx = stain.size * vp.scale
        const isInitialV1 = stain.id === 'init-ring-1' || stain.id === 'init-ring-2'
        const isInitialV2 = stain.id === 'init-ring-v2' || stain.id === 'init-ring-mv2'
        const ringEnterClass =
          isInitialV1 && !v1Settled
            ? 'overhead-stain-enter'
            : isInitialV2 && v2Visible && !v2Settled
              ? 'overhead-stain-enter'
              : ''
        return (
          <div
            key={stain.id}
            data-desk-stain={stain.id}
            className={`overhead-desk-stain ${ringEnterClass}`}
            style={{
              left: `${(stain.x - stain.size * 0.5) * vp.scale}px`,
              top: `${(stain.y - stain.size * 0.5) * vp.scale}px`,
              width: `${sizePx}px`,
              transform: `rotate(${stain.rotation}deg)`,
              opacity: isInitialV2 && !v2Visible ? 0 : stain.opacity,
              zIndex: 4,
              '--enter-delay': isInitialV2 ? '0.26s' : '0.98s',
            }}
          >
            <img src={ASSET_META.rings[stain.variant]} alt="" draggable={false} />
          </div>
        )
      })}

      {/* Draggable physical objects */}
      {propsState.map((prop) => {
        const isLifted = activeDragId === prop.id
        const wPx = prop.width * vp.scale
        const xPx = prop.x * vp.scale
        const yPx = prop.y * vp.scale
        const liftScale = isLifted ? 1.032 : 1
        const effectiveZ = isLifted ? 58 : prop.z
        const enterCfg = ENTRANCE_CONFIG[prop.id]
        const isV2 = Boolean(enterCfg?.v2)
        const settled = isV2 ? v2Settled : v1Settled
        const waitingV2 = isV2 && !v2Visible
        const wrapClass = waitingV2
          ? 'overhead-enter-layer--waiting'
          : settled || isLifted
            ? 'overhead-enter-layer--done'
            : 'overhead-enter-layer'
        const enterScale = vp.isMobile ? 0.55 : vp.scale

        return (
          <div
            key={prop.id}
            data-sheet={prop.id.startsWith('paper-') ? '' : undefined}
            className={wrapClass}
            style={{
              zIndex: effectiveZ,
              '--enter-x': `${Math.round((enterCfg?.x || 0) * enterScale)}px`,
              '--enter-y': `${Math.round((enterCfg?.y || 0) * enterScale)}px`,
              '--enter-rot': `${enterCfg?.rot || 0}deg`,
              '--enter-delay': `${enterCfg?.delay || 0}s`,
              '--enter-dur': `${enterCfg?.dur || 1}s`,
            }}
          >
            <div
              data-prop-id={prop.id}
              className={`overhead-prop ${isLifted ? 'overhead-prop--dragging' : 'overhead-prop--settled'}`}
              style={{
                width: `${wPx}px`,
                height: prop.height && prop.height * vp.scale,
                transform: `translate3d(${xPx}px, ${yPx}px, 0) rotate(${prop.rotation}deg) scale(${liftScale})`,
                filter: getResponsiveShadow(prop, isLifted),
              }}
            >
              {prop.id === 'moleskine' && <Notebook mobile={vp.isMobile} top={yPx} scale={vp.scale} />}
              {!(prop.id === 'moleskine' && vp.isMobile) && (
                <img
                  src={ASSET_META[prop.assetKey].src}
                  alt=""
                  draggable={false}
                  className="overhead-prop-img"
                />
              )}
              {prop.stainable && prop.stains.length > 0 && (
                <div className="overhead-paper-stains">
                  {prop.stains.map((st) => {
                    const stSizePct = st.sizeRatio * 100
                    return (
                      <div
                        key={st.id}
                        data-paper-stain={`${prop.id}:${st.id}`}
                        className="overhead-desk-stain"
                        style={{
                          left: `${st.u * 100}%`,
                          top: `${st.v * 100}%`,
                          width: `${stSizePct}%`,
                          transform: `translate(-50%, -50%) rotate(${st.rotation}deg)`,
                          opacity: st.opacity,
                        }}
                      >
                        <img src={ASSET_META.rings[st.variant]} alt="" draggable={false} />
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )
      })}

      {/* Warm sweeping lamp illumination beam (centered soft ellipse so zero hard left edge shows on mobile/desktop) */}
      <div
        className={`overhead-lamp-beam-wrap ${v1Settled ? '' : 'overhead-lamp-beam-wrap--enter'}`}
        aria-hidden="true"
      >
        <div
          className="overhead-lamp-beam"
          data-lamp-angle={Math.round(lampAngle)}
          data-lamp-arm-angle={Math.round(lampArm.rotation)}
          data-lamp-height={lampHeight.toFixed(2)}
          style={{
            left: `${(lampDomeCenterX - (vp.isMobile ? 90 : 210) * beamReachMult) * vp.scale}px`,
            top: `${(lampDomeCenterY - (vp.isMobile ? 220 : 450) * beamSpreadMult) * vp.scale}px`,
            width: `${(vp.isMobile ? 540 : 1260) * beamReachMult * vp.scale}px`,
            height: `${(vp.isMobile ? 440 : 900) * beamSpreadMult * vp.scale}px`,
            transformOrigin: `${(vp.isMobile ? 90 : 210) * beamReachMult * vp.scale}px ${(vp.isMobile ? 220 : 450) * beamSpreadMult * vp.scale}px`,
            transform: `rotate(${aimAngleDeg}deg)`,
            opacity: lampBeamStrength,
            background:
              'radial-gradient(ellipse 46% 42% at 45% 50%, rgba(255, 240, 192, 0.56) 0%, rgba(255, 224, 156, 0.28) 38%, rgba(255, 206, 130, 0.10) 68%, transparent 100%)',
          }}
        />
        <div
          className="overhead-lamp-glow"
          style={{
            left: `${(lampDomeCenterX - (vp.isMobile ? 65 : 150) * beamReachMult) * vp.scale}px`,
            top: `${(lampDomeCenterY - (vp.isMobile ? 150 : 290) * beamSpreadMult) * vp.scale}px`,
            width: `${(vp.isMobile ? 390 : 900) * beamReachMult * vp.scale}px`,
            height: `${(vp.isMobile ? 300 : 580) * beamSpreadMult * vp.scale}px`,
            transformOrigin: `${(vp.isMobile ? 65 : 150) * beamReachMult * vp.scale}px ${(vp.isMobile ? 150 : 290) * beamSpreadMult * vp.scale}px`,
            transform: `rotate(${aimAngleDeg}deg)`,
            opacity: lampBeamStrength,
            background:
              'radial-gradient(ellipse 44% 40% at 42% 50%, rgba(255, 232, 168, 0.28) 0%, rgba(255, 214, 136, 0.09) 48%, transparent 100%)',
          }}
        />
      </div>

      {/* Rigid Red Lamp Assembly (arm + head glide in together from outside left so hinge never separates!) */}
      <div
        className={v1Settled || activeDragId === 'lamp-head' ? 'overhead-enter-layer--done' : 'overhead-enter-layer'}
        style={{
          zIndex: 50,
          '--enter-x': `${Math.round(-210 * (vp.isMobile ? 0.55 : vp.scale))}px`,
          '--enter-y': `${Math.round(-26 * (vp.isMobile ? 0.55 : vp.scale))}px`,
          '--enter-rot': '0deg',
          '--enter-delay': '0.34s',
          '--enter-dur': '1.45s',
        }}
      >
        <div
          data-prop-id="lamp-arm"
          data-arm-angle={Math.round(lampArm.rotation)}
          className="overhead-prop"
          style={{
            width: `${lampArm.width * vp.scale}px`,
            zIndex: 1,
            transformOrigin: `${LAMP_ARM_MOUNT_U * 100}% ${LAMP_ARM_MOUNT_V * 100}%`,
            transform: `translate3d(${lampArm.x * vp.scale}px, ${lampArm.y * vp.scale}px, 0) rotate(${lampArm.rotation}deg)`,
            filter: `drop-shadow(${(9 * lampHeadShadowMult * vp.scale).toFixed(1)}px ${(16 * lampHeadShadowMult * vp.scale).toFixed(1)}px ${(16 * lampHeadShadowMult * vp.scale).toFixed(1)}px rgba(42, 16, 5, 0.35))`,
          }}
        >
          <img
            src={ASSET_META.lampArm.src}
            alt=""
            draggable={false}
            className="overhead-prop-img"
          />
        </div>

        <div
          data-prop-id="lamp-head"
          data-lamp-angle={Math.round(lampAngle)}
          data-lamp-height={lampHeight.toFixed(2)}
          className="overhead-prop"
          style={{
            width: `${lampHeadWidth * vp.scale}px`,
            height: `${lampHeadH * vp.scale}px`,
            zIndex: 2,
            transformOrigin: `${LAMP_HEAD_PIVOT_U * 100}% ${LAMP_HEAD_PIVOT_V * 100}%`,
            transform: `translate3d(${(pivot.x - lampHeadWidth * LAMP_HEAD_PIVOT_U) * vp.scale}px, ${(pivot.y - lampHeadH * LAMP_HEAD_PIVOT_V) * vp.scale}px, 0) rotate(${lampAngle}deg) scale(${heightScale.toFixed(3)})`,
            filter: `drop-shadow(${(12 * lampHeadShadowMult * vp.scale).toFixed(1)}px ${(18 * lampHeadShadowMult * vp.scale).toFixed(1)}px ${(20 * lampHeadShadowMult * vp.scale).toFixed(1)}px rgba(40, 15, 5, 0.40))`,
          }}
        >
          <img
            src={ASSET_META.lampHead.src}
            alt=""
            draggable={false}
            className="overhead-prop-img"
          />
        </div>
      </div>

      {/* Exact Instrument Serif Regular Headline centered at 50%, 58% desktop — fades in last */}
      <h1
        ref={headlineRef}
        className="overhead-headline overhead-headline--enter"
        style={{
          top: `${Math.round(v1HeightPx * (vp.isMobile ? 0.46 : 0.58))}px`,
          fontSize: `${headlineFontPx}px`,
        }}
      >
        I’m a researcher exploring how
        <br />
        AI can help us{' '}
        <span className="overhead-headline-highlight">learn</span> and
        <br />
        <span className="overhead-headline-highlight overhead-headline-highlight--second">
          create together
        </span>
        .
      </h1>
      </div>

      {/* Side Projects section directly below the Moleskine notebook */}
      <SideProjectsSection portrait={vp.isMobile} />
      {footerContacts && <footer className="overhead-contact" aria-label="Contact">{socialLinks}</footer>}
    </div>
  )
}
