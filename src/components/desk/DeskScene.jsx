import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { deskAudio } from '../../utils/deskAudio'
import { solveHomographyMatrix3d } from '../../utils/homography'
import VinylDiscArt from './VinylDiscArt'
import MonitorScreenUI from './MonitorScreenUI'

// Virtual 16:9 isotropic coordinate space (1px X === 1px Y -> zero rotation shear)
const STAGE_W = 1920
const STAGE_H = 1080

const STAIN_TEXTURES = [
  '/desk/stain-clean-1.webp',
  '/desk/stain-clean-2.webp',
  '/desk/stain-clean-3.webp',
  '/desk/stain-clean-4.webp',
]

// Exact dried coffee ring marks around the mug's resting spot, matching desk_master_v2_red_lamp.png
const INITIAL_DESK_STAINS = [
  { id: 'init-1', x: 63.4, y: 85.4, rot: 22, texIdx: 0, createdAt: 0, scale: 0.96 },
  { id: 'init-2', x: 65.8, y: 90.0, rot: 148, texIdx: 1, createdAt: 0, scale: 1.02 },
  { id: 'init-3', x: 74.4, y: 94.4, rot: 268, texIdx: 3, createdAt: 0, scale: 1.05 },
  { id: 'init-4', x: 79.6, y: 89.6, rot: 86, texIdx: 2, createdAt: 0, scale: 0.94 },
]

// Diameter of mug bottom terracotta rim in stage % at reference depth
const STAIN_BASE_WIDTH_PCT = 5.8

// ============================================================================
// PIXEL-REGISTERED STAGE 1 ELEMENT PLACEMENTS (MATCHING REFERENCE IMAGE 1:1)
// ============================================================================
const MONITOR_BOX = {
  // Exact 1:1 registration from warp_perspective.mjs (offX=650, offY=240, S=1.60, 980x880)
  left: (650 / STAGE_W) * 100,        // 33.854%
  top: (240 / STAGE_H) * 100,         // 22.222%
  width: (980 / 1.6 / STAGE_W) * 100, // 31.901%
  aspectW: 980,
  aspectH: 880,
}
MONITOR_BOX.height =
  MONITOR_BOX.width * (MONITOR_BOX.aspectH / MONITOR_BOX.aspectW) * (16 / 9)

// Exact homography viewport quad inside `monitor-persp.webp` (below subtle top browser bar)
const MONITOR_SCREEN_QUAD_PCT = [
  [8.2291, 7.7996],   // topLeft
  [95.9060, 19.2750], // topRight
  [93.1590, 74.6643], // bottomRight
  [5.8400, 62.7821],  // bottomLeft
]
const CANONICAL_SCREEN_W = 960
const CANONICAL_SCREEN_H = 558

const PAPERS_BOX = {
  // Exact 1:1 registration from warp_perspective.mjs (offX=215, offY=692, S=2.20, 980x580)
  left: (215 / STAGE_W) * 100,        // 11.198%
  top: (692 / STAGE_H) * 100,         // 64.074%
  width: (980 / 2.2 / STAGE_W) * 100, // 23.201%
  aspectW: 980,
  aspectH: 580,
}
PAPERS_BOX.height =
  PAPERS_BOX.width * (PAPERS_BOX.aspectH / PAPERS_BOX.aspectW) * (16 / 9)

const ORCHID_BOX = {
  left: 79.2,
  top: 41.0,
  width: 17.6,
  aspectW: 706,
  aspectH: 914,
}
ORCHID_BOX.height =
  ORCHID_BOX.width * (ORCHID_BOX.aspectH / ORCHID_BOX.aspectW) * (16 / 9)

const VINYL_BOX = {
  left: 71.2,
  top: 11.8,
  width: 16.8,
}
VINYL_BOX.height = VINYL_BOX.width * (16 / 9)

// ============================================================================
// STAGE 4: 4-PART SIGNAL-RED ARCHITECT LAMP REGISTERED TO REFERENCE DESK PLANE
// ============================================================================
const LAMP_GEOM = {
  // Part 1: lamp-base-persp.webp (907 x 385, foreshortened to 24° desk plane!)
  base: {
    scale: 0.247,
    w: 907 * 0.247, // 224.03
    h: 385 * 0.247, // 95.10
    left: 196,      // Red disc spans x=234..418 (12.2%..21.8%), 100% flat on horizontal desk!
    top: 625,       // Red disc spans y=658..720 (60.9%..66.7%), well forward of wall seam!
    turretX: 514.0 * 0.247,
    turretY: 66.0 * 0.247,
  },
  // Part 2: lamp-lower-arm-clean.webp (360 x 618)
  lower: {
    scale: 0.538,
    w: 360 * 0.538,
    h: 618 * 0.538,
    botPivX: 324.0 * 0.538,
    botPivY: 600.0 * 0.538,
    topPivX: 50.5 * 0.538,
    topPivY: 47.5 * 0.538,
    restDeg: 2.6,
  },
  // Part 3: lamp-upper-arm-clean.webp (375 x 617)
  upper: {
    scale: 0.435,
    w: 375 * 0.435,
    h: 617 * 0.435,
    botPivX: 43.5 * 0.435,
    botPivY: 571.0 * 0.435,
    topPivX: 338.0 * 0.435,
    topPivY: 65.0 * 0.435,
    restDeg: 19.8,
  },
  // Part 4: lamp-head-clean.webp (444 x 548)
  head: {
    scale: 0.392,
    w: 444 * 0.392,
    h: 548 * 0.392,
    lugPivX: 203.3 * 0.392,
    lugPivY: 74.9 * 0.392,
    bulbX: 228.0 * 0.392,
    bulbY: 462.0 * 0.392,
    rimLX: 54.0 * 0.392,
    rimLY: 396.0 * 0.392,
    rimRX: 414.0 * 0.392,
    rimRY: 534.0 * 0.392,
    neckCordX: 262.0 * 0.392,
    neckCordY: 56.0 * 0.392,
    nativeNormalDeg: 110.97,
    restDeg: -73.0,
  },
}

function rotateVec(dx, dy, deg) {
  const r = (deg * Math.PI) / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  return { x: dx * c - dy * s, y: dx * s + dy * c }
}

/** Back wall-to-desk seam Y% at a given X% */
function deskBackSeamY(xPct) {
  return xPct < 14.8
    ? 69.5 - (xPct / 14.8) * 16.7
    : 52.8 + ((xPct - 14.8) / 85.2) * 16.7
}

/**
 * 3D Perspective Depth Scale across the tilted desk surface:
 * Objects pushed toward the back wall recede naturally (~0.84x);
 * objects pulled toward the front foreground edge grow subtly (~1.06x),
 * calibrated to 1.00x at the mug's resting spot (72.5%, 80.5%).
 */
function computeDeskDepthScale(xPct, yPct) {
  const backY = deskBackSeamY(xPct)
  const depthProgress = (yPct - backY) / 32.0 // ~0 at back edge, ~0.52 at mug rest, ~1.0 at front
  return Math.max(0.83, Math.min(1.08, 0.855 + depthProgress * 0.28))
}

function clampToDiagonalDesk(xPct, yPct) {
  const x = Math.max(6.2, Math.min(93.8, xPct))
  const rimOffset = 3.8
  const minSurfaceY = deskBackSeamY(x)
  const maxSurfaceY = x < 56.0 ? 84.2 + (x / 56.0) * 15.8 : 98.2

  const minY = minSurfaceY - rimOffset + 2.6
  const maxY = Math.min(91.8, maxSurfaceY - rimOffset - 0.8)
  const y = Math.max(minY, Math.min(maxY, yPct))
  return { x, y }
}

export default function DeskScene() {
  const scrollWrapRef = useRef(null)
  const stageRef = useRef(null)

  // Articulated Lamp Joint Deltas
  const [shoulderDelta, setShoulderDelta] = useState(0)
  const [elbowDelta, setElbowDelta] = useState(0)
  const [headDelta, setHeadDelta] = useState(0)
  const [lampOn, setLampOn] = useState(true)
  const [lampDragMode, setLampDragMode] = useState(null)
  const armDragRef = useRef({ startX: 0, startY: 0, sh: 0, el: 0 })
  const lastTickRef = useRef(0)

  // Draggable Colombian Tinto Mug (resting at exact reference spot 72.5%, 80.5%)
  const [mugPos, setMugPos] = useState({ x: 72.5, y: 80.5 })
  const [isDraggingMug, setIsDraggingMug] = useState(false)
  const mugOffsetRef = useRef({ dx: 0, dy: 0 })
  const mugStartRef = useRef({ x: 72.5, y: 80.5 })
  const [deskStains, setDeskStains] = useState(INITIAL_DESK_STAINS)
  const [paperStains, setPaperStains] = useState([])
  const [nowTick, setNowTick] = useState(() => Date.now())

  const [papersLift, setPapersLift] = useState(false)

  // Subtle 2.5D pointer parallax & responsive portrait centering
  const [parallax, setParallax] = useState({ x: 0, y: 0 })
  const [reducedMotion, setReducedMotion] = useState(false)
  const [isPortrait, setIsPortrait] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const params = new URLSearchParams(window.location.search)
    if (mq?.matches || params.get('reducedMotion') === '1') {
      setReducedMotion(true)
    }
    const onChange = (e) => setReducedMotion(e.matches)
    mq?.addEventListener?.('change', onChange)
    return () => mq?.removeEventListener?.('change', onChange)
  }, [])

  useEffect(() => {
    const updateViewportMode = () => {
      const portrait = window.innerWidth / Math.max(1, window.innerHeight) < 1.05
      setIsPortrait(portrait)
      if (portrait && scrollWrapRef.current) {
        requestAnimationFrame(() => {
          const el = scrollWrapRef.current
          if (el) {
            el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) * 0.48)
          }
        })
      }
    }
    updateViewportMode()
    window.addEventListener('resize', updateViewportMode)
    return () => window.removeEventListener('resize', updateViewportMode)
  }, [])

  useEffect(() => {
    const all = [...deskStains, ...paperStains]
    const anyWet = all.some(
      (s) => s.createdAt > 0 && Date.now() - s.createdAt < 12000
    )
    if (!anyWet) return
    const id = setInterval(() => setNowTick(Date.now()), 250)
    return () => clearInterval(id)
  }, [deskStains, paperStains, nowTick])

  const monitorHomographyCss = useMemo(() => {
    const dstPx = MONITOR_SCREEN_QUAD_PCT.map(([px, py]) => [
      (px / 100) * MONITOR_BOX.aspectW,
      (py / 100) * MONITOR_BOX.aspectH,
    ])
    return solveHomographyMatrix3d(
      CANONICAL_SCREEN_W,
      CANONICAL_SCREEN_H,
      dstPx
    )
  }, [])

  const clientToStagePct = useCallback((clientX, clientY) => {
    const rect = stageRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 }
    return {
      x: ((clientX - rect.left) / rect.width) * 100,
      y: ((clientY - rect.top) / rect.height) * 100,
    }
  }, [])

  // ============================================================================
  // EXACT ISOTROPIC 1920x1080 FORWARD KINEMATICS + RIM-WELDED BEAM
  // ============================================================================
  const shWorldDeg = LAMP_GEOM.lower.restDeg + shoulderDelta
  const elWorldDeg = shWorldDeg + LAMP_GEOM.upper.restDeg + elbowDelta
  const hdWorldDeg = elWorldDeg + LAMP_GEOM.head.restDeg + headDelta

  const fk = useMemo(() => {
    const shoulder = {
      x: LAMP_GEOM.base.left + LAMP_GEOM.base.turretX,
      y: LAMP_GEOM.base.top + LAMP_GEOM.base.turretY,
    }
    const lowerVec = rotateVec(
      LAMP_GEOM.lower.topPivX - LAMP_GEOM.lower.botPivX,
      LAMP_GEOM.lower.topPivY - LAMP_GEOM.lower.botPivY,
      shWorldDeg
    )
    const elbow = {
      x: shoulder.x + lowerVec.x,
      y: shoulder.y + lowerVec.y,
    }
    const upperVec = rotateVec(
      LAMP_GEOM.upper.topPivX - LAMP_GEOM.upper.botPivX,
      LAMP_GEOM.upper.topPivY - LAMP_GEOM.upper.botPivY,
      elWorldDeg
    )
    const wrist = {
      x: elbow.x + upperVec.x,
      y: elbow.y + upperVec.y,
    }

    const xformHeadPt = (hx, hy) => {
      const v = rotateVec(
        hx - LAMP_GEOM.head.lugPivX,
        hy - LAMP_GEOM.head.lugPivY,
        hdWorldDeg
      )
      return { x: wrist.x + v.x, y: wrist.y + v.y }
    }

    const bulb = xformHeadPt(LAMP_GEOM.head.bulbX, LAMP_GEOM.head.bulbY)
    const rimL = xformHeadPt(LAMP_GEOM.head.rimLX, LAMP_GEOM.head.rimLY)
    const rimR = xformHeadPt(LAMP_GEOM.head.rimRX, LAMP_GEOM.head.rimRY)
    const cordNeck = xformHeadPt(LAMP_GEOM.head.neckCordX, LAMP_GEOM.head.neckCordY)

    const chordX = rimR.x - rimL.x
    const chordY = rimR.y - rimL.y
    const chordLen = Math.hypot(chordX, chordY) || 1
    const beamDir = { x: -chordY / chordLen, y: chordX / chordLen }
    const beamAngleDeg = (Math.atan2(beamDir.y, beamDir.x) * 180) / Math.PI

    const heightFactor = Math.max(0.55, Math.min(1.48, (660 - bulb.y) / 310))
    const reachPx = 520 + heightFactor * 320
    const targetPx = {
      x: Math.max(80, Math.min(STAGE_W - 60, bulb.x + beamDir.x * reachPx)),
      y: Math.max(120, Math.min(STAGE_H - 30, bulb.y + beamDir.y * reachPx)),
    }

    const farDist = 1100
    const spreadHalf = 420 * heightFactor
    const farCenter = {
      x: bulb.x + beamDir.x * farDist,
      y: bulb.y + beamDir.y * farDist,
    }
    const tang = { x: chordX / chordLen, y: chordY / chordLen }
    const coneFarL = {
      x: farCenter.x - tang.x * spreadHalf,
      y: farCenter.y - tang.y * spreadHalf,
    }
    const coneFarR = {
      x: farCenter.x + tang.x * spreadHalf,
      y: farCenter.y + tang.y * spreadHalf,
    }

    return {
      shoulder,
      elbow,
      wrist,
      bulb,
      rimL,
      rimR,
      cordNeck,
      beamDir,
      beamAngleDeg,
      heightFactor,
      targetPx,
      farCenter,
      coneFarL,
      coneFarR,
      bulbPct: { x: (bulb.x / STAGE_W) * 100, y: (bulb.y / STAGE_H) * 100 },
      targetPct: {
        x: (targetPx.x / STAGE_W) * 100,
        y: (targetPx.y / STAGE_H) * 100,
      },
    }
  }, [shWorldDeg, elWorldDeg, hdWorldDeg])

  const lightTargetX = fk.targetPct.x
  const lightTargetY = fk.targetPct.y
  const heightFactor = fk.heightFactor
  const spotRadiusX = Math.round(32 + heightFactor * 14)
  const spotRadiusY = Math.round(24 + heightFactor * 10)
  const lightIntensity = lampOn ? 1.0 : 0.08

  /**
   * Local prop illumination `(0.80 .. 1.08)` — keeps the desk sunlit & warm at rest,
   * while visibly brightening whichever zone the lamp aims at!
   */
  const computeLocalLightBoost = (objXPct, objYPct) => {
    if (!lampOn) return 0.56
    const ox = (objXPct / 100) * STAGE_W
    const oy = (objYPct / 100) * STAGE_H
    const vx = ox - fk.bulb.x
    const vy = oy - fk.bulb.y
    const dist = Math.hypot(vx, vy) || 1
    const cosAng = (vx / dist) * fk.beamDir.x + (vy / dist) * fk.beamDir.y
    const angularCone = Math.max(0, (cosAng - 0.1) / 0.9)
    const distAtten = Math.max(0.3, 1 - dist / 1950)
    return 0.84 + Math.pow(angularCone, 1.2) * distAtten * 0.24
  }

  /**
   * Physically grounded directional shadow vector projected onto the horizontal desk plane!
   */
  const computeDirectionalShadow = (objXPct, objYPct, tallness = 1.0) => {
    if (!lampOn) {
      return { dx: 2, dy: 3 * tallness, blur: 10, alpha: 0.14 }
    }
    const ox = (objXPct / 100) * STAGE_W
    const oy = (objYPct / 100) * STAGE_H
    const vx = ox - fk.bulb.x
    const vy = oy - fk.bulb.y
    const dist = Math.hypot(vx, vy) || 1
    const nx = vx / dist
    const ny = vy / dist

    const cosAng = Math.max(0.15, nx * fk.beamDir.x + ny * fk.beamDir.y)
    const raking = 1.32 / Math.max(0.6, heightFactor)
    const stretch =
      Math.min(2.8, Math.max(0.5, (dist / 720) * raking)) * tallness

    return {
      // Desk-plane foreshortened shadow: longer horizontally along desk, flatter vertically (`0.38` grazing ratio!)
      dx: nx * 26 * stretch,
      dy: Math.max(1.2, ny * 9.5 * stretch),
      blur: 6 + stretch * 5.5 * heightFactor,
      alpha: Math.min(
        0.42,
        (0.14 + 0.26 * cosAng) * (1.12 / Math.max(0.75, heightFactor * 0.9))
      ),
    }
  }

  // ============================================================================
  // LAMP ARTICULATION HANDLERS
  // ============================================================================
  const handleLampHeadDown = (e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    deskAudio.init()
    setLampDragMode('head')
  }

  const handleLampStructureDown = (e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    deskAudio.init()
    const pt = clientToStagePct(e.clientX, e.clientY)
    armDragRef.current = {
      startX: pt.x,
      startY: pt.y,
      sh: shoulderDelta,
      el: elbowDelta,
    }
    setLampDragMode('structure')
  }

  const handleLampPointerMove = (e) => {
    if (!lampDragMode) return
    const pt = clientToStagePct(e.clientX, e.clientY)

    if (lampDragMode === 'head') {
      const curPxX = (pt.x / 100) * STAGE_W
      const curPxY = (pt.y / 100) * STAGE_H
      const dx = curPxX - fk.wrist.x
      const dy = curPxY - fk.wrist.y
      const targetDeg = (Math.atan2(dy, dx) * 180) / Math.PI
      const desiredWorldHead = targetDeg - LAMP_GEOM.head.nativeNormalDeg
      const baseRestWorldHead =
        shWorldDeg + LAMP_GEOM.upper.restDeg + elbowDelta + LAMP_GEOM.head.restDeg
      let diff = desiredWorldHead - baseRestWorldHead
      while (diff > 180) diff -= 360
      while (diff < -180) diff += 360
      const clamped = Math.max(-52, Math.min(50, diff))
      setHeadDelta(clamped)

      if (Math.abs(clamped - lastTickRef.current) > 6) {
        lastTickRef.current = clamped
        deskAudio.playLampPivotTick()
      }
    } else if (lampDragMode === 'structure') {
      const dX = pt.x - armDragRef.current.startX
      const dY = pt.y - armDragRef.current.startY

      const nextSh = Math.max(
        -15,
        Math.min(22, armDragRef.current.sh + dX * 1.1 + dY * 0.24)
      )
      const nextEl = Math.max(
        -24,
        Math.min(30, armDragRef.current.el + dY * 1.45 + dX * 0.35)
      )
      setShoulderDelta(nextSh)
      setElbowDelta(nextEl)

      const sum = nextSh + nextEl
      if (Math.abs(sum - lastTickRef.current) > 5.5) {
        lastTickRef.current = sum
        deskAudio.playLampSpringTick()
      }
    }
  }

  const handleLampPointerUp = (e) => {
    if (!lampDragMode) return
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    setLampDragMode(null)
  }

  const handleToggleLampSwitch = (e) => {
    e.stopPropagation()
    const next = !lampOn
    setLampOn(next)
    deskAudio.playLampSwitch(next)
  }

  // ============================================================================
  // DRAGGABLE TINTO MUG WITH 3D PERSPECTIVE DEPTH SCALING & COFFEE MARKS
  // ============================================================================
  const mugDepthScale = computeDeskDepthScale(mugPos.x, mugPos.y)

  const handleMugDown = (e) => {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = clientToStagePct(e.clientX, e.clientY)
    mugOffsetRef.current = { dx: mugPos.x - pt.x, dy: mugPos.y - pt.y }
    mugStartRef.current = { ...mugPos }
    setIsDraggingMug(true)
    deskAudio.playMugPickup()
  }

  const handleMugMove = (e) => {
    if (!isDraggingMug) return
    const pt = clientToStagePct(e.clientX, e.clientY)
    setMugPos(
      clampToDiagonalDesk(
        pt.x + mugOffsetRef.current.dx,
        pt.y + mugOffsetRef.current.dy
      )
    )
  }

  const handleMugUp = (e) => {
    if (!isDraggingMug) return
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
    setIsDraggingMug(false)

    const dScale = computeDeskDepthScale(mugPos.x, mugPos.y)
    const ringX = mugPos.x - 0.5 * dScale
    const ringY = mugPos.y + 3.95 * dScale

    const inPaperBounds =
      ringX >= PAPERS_BOX.left - 3.2 &&
      ringX <= PAPERS_BOX.left + PAPERS_BOX.width + 3.2 &&
      ringY >= PAPERS_BOX.top - 2.4 &&
      ringY <= PAPERS_BOX.top + PAPERS_BOX.height + 2.4

    deskAudio.playMugDrop(inPaperBounds)

    const moved = Math.hypot(
      mugPos.x - mugStartRef.current.x,
      mugPos.y - mugStartRef.current.y
    )
    if (moved > 0.45) {
      const createdAt = Date.now()
      const rot = Math.floor(Math.random() * 360)
      const texIdx = Math.floor(Math.random() * STAIN_TEXTURES.length)
      const scale = (0.95 + Math.random() * 0.1) * dScale

      if (inPaperBounds) {
        const localX = ((ringX - PAPERS_BOX.left) / PAPERS_BOX.width) * 100
        const localY = ((ringY - PAPERS_BOX.top) / PAPERS_BOX.height) * 100
        setPaperStains((prev) => [
          ...prev.slice(-20),
          {
            id: `ps-${createdAt}-${Math.random().toString(36).slice(2, 5)}`,
            localX,
            localY,
            rot,
            texIdx,
            createdAt,
            scale,
          },
        ])
      }

      setDeskStains((prev) => [
        ...prev.slice(-36),
        {
          id: `ds-${createdAt}-${Math.random().toString(36).slice(2, 5)}`,
          x: ringX,
          y: ringY,
          rot,
          texIdx,
          createdAt,
          scale,
        },
      ])
      setNowTick(createdAt)
    }
  }

  const handleStageMouseMove = (e) => {
    if (reducedMotion || isDraggingMug || lampDragMode || isPortrait) return
    if (window.matchMedia?.('(pointer: coarse)')?.matches) return
    const pt = clientToStagePct(e.clientX, e.clientY)
    // Calibrated subtle 2.5D parallax so ground contact never breaks!
    setParallax({
      x: ((pt.x - 50) / 50) * 3.2,
      y: ((pt.y - 50) / 50) * 2.0,
    })
  }

  // Real-time directional shadows & local cone light boosts
  const vinylCenter = {
    x: VINYL_BOX.left + VINYL_BOX.width * 0.5,
    y: VINYL_BOX.top + VINYL_BOX.height * 0.5,
  }
  const vinylAngleFromLamp =
    (Math.atan2(
      (vinylCenter.y / 100) * STAGE_H - fk.bulb.y,
      (vinylCenter.x / 100) * STAGE_W - fk.bulb.x
    ) *
      180) /
    Math.PI

  const vinylShadow = computeDirectionalShadow(vinylCenter.x, vinylCenter.y, 0.55)
  const monitorShadow = computeDirectionalShadow(49.5, 67.0, 1.0)
  const papersShadow = computeDirectionalShadow(22.5, 76.0, 0.35)
  const orchidShadow = computeDirectionalShadow(88.0, 74.0, 1.1)
  const mugShadow = computeDirectionalShadow(
    mugPos.x,
    mugPos.y + 3.8,
    isDraggingMug ? 1.5 : 0.85
  )

  const vinylLight = computeLocalLightBoost(vinylCenter.x, vinylCenter.y)
  const papersLight = computeLocalLightBoost(22.5, 76.0)
  const orchidLight = computeLocalLightBoost(88.0, 60.0)
  const mugLight = computeLocalLightBoost(mugPos.x, mugPos.y)

  return (
    <div
      ref={scrollWrapRef}
      onMouseMove={handleStageMouseMove}
      className={`fixed inset-0 bg-[#2A2622] select-none ${
        isPortrait
          ? 'overflow-x-auto overflow-y-hidden flex items-center justify-start'
          : 'overflow-hidden flex items-center justify-center'
      }`}
    >
      <div
        ref={stageRef}
        className="relative overflow-hidden shrink-0"
        style={
          isPortrait
            ? {
                height: '100dvh',
                width: 'calc(100dvh * 16 / 9)',
                containerType: 'inline-size',
              }
            : {
                width: 'max(100vw, calc(100dvh * 16 / 9))',
                height: 'max(100dvh, calc(100vw * 9 / 16))',
                containerType: 'inline-size',
              }
        }
      >
        {/* ================================================================ */}
        {/* PLANE 0 (`z-scene`): 4K NANO BANANA CORNER WALL + WHITE DESK     */}
        {/* ================================================================ */}
        <img
          src="/desk/desk-scene-3840.webp"
          alt="Warm editorial studio desk"
          draggable={false}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          style={{
            transform: `scale(1.018) translate3d(${-parallax.x * 0.3}px, ${
              -parallax.y * 0.3
            }px, 0)`,
            transition: reducedMotion
              ? 'none'
              : 'filter 240ms cubic-bezier(0.22, 1, 0.36, 1)',
            // Crisp warm sunlit studio gallery light matching reference image!
            filter: lampOn
              ? 'brightness(1.04) contrast(1.01)'
              : 'brightness(0.45) contrast(1.08) saturate(0.85)',
          }}
        />

        {/* ================================================================ */}
        {/* WARM GOLDEN STUDIO LAMP GLOW ON PLASTER WALL & WHITE DESK        */}
        {/* ================================================================ */}
        {lampOn && (
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
            style={{ mixBlendMode: 'soft-light' }}
          >
            <defs>
              <radialGradient id="wallWarmBounce" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFD294" stopOpacity="0.62" />
                <stop offset="50%" stopColor="#FFBE70" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#FFB058" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* Warm golden-peach wall glow directly beneath the red lamp head, matching reference! */}
            <ellipse
              cx={fk.bulb.x + fk.beamDir.x * 210}
              cy={fk.bulb.y + fk.beamDir.y * 190}
              rx={380 * heightFactor}
              ry={300 * heightFactor}
              fill="url(#wallWarmBounce)"
            />
          </svg>
        )}

        {lampOn && (
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
            style={{ mixBlendMode: 'screen' }}
          >
            <defs>
              <radialGradient id="deskWarmPool" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFF5DF" stopOpacity="0.34" />
                <stop offset="48%" stopColor="#FFE1AA" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#FFC874" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse
              cx={fk.targetPx.x}
              cy={fk.targetPx.y}
              rx={540 * heightFactor}
              ry={340 * heightFactor}
              transform={`rotate(${fk.beamAngleDeg} ${fk.targetPx.x} ${fk.targetPx.y})`}
              fill="url(#deskWarmPool)"
            />
          </svg>
        )}

        {/* Gentle Peripheral Falloff Outside the Aimed Lamp Beam (keeps white desk crisp white!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200"
          style={{
            background: lampOn
              ? `radial-gradient(
                  ellipse ${spotRadiusX + 24}% ${spotRadiusY + 24}% at ${lightTargetX}% ${lightTargetY}%,
                  rgba(0, 0, 0, 0) 0%,
                  rgba(36, 28, 20, 0.06) 66%,
                  rgba(24, 18, 12, 0.17) 100%
                )`
              : `radial-gradient(
                  ellipse 34% 24% at 50% 64%,
                  rgba(255, 248, 236, 0.12) 0%,
                  rgba(8, 8, 12, 0.36) 100%
                )`,
          }}
        />

        {/* ================================================================ */}
        {/* PLANE 1 (`z-wall`): FRAMELESS SPINNING "DREAMER" WALL VINYL      */}
        {/* ================================================================ */}
        <div
          className="absolute z-15"
          style={{
            left: `${VINYL_BOX.left}%`,
            top: `${VINYL_BOX.top}%`,
            width: `${VINYL_BOX.width}%`,
            aspectRatio: '1 / 1',
            transform: `translate3d(${-parallax.x * 0.18}px, ${
              -parallax.y * 0.18
            }px, 0)`,
            filter: `brightness(${vinylLight.toFixed(3)})`,
          }}
        >
          {/* Tight 2px wall contact shadow */}
          <div
            aria-hidden="true"
            className="absolute inset-[2.5%] rounded-full pointer-events-none"
            style={{
              background: 'rgba(38, 30, 22, 0.44)',
              transform: 'skewY(6.4deg) skewX(-2.2deg) scaleX(0.915) translate(2.5px, 3px)',
              filter: 'blur(3px)',
              mixBlendMode: 'multiply',
            }}
          />
          {/* Dynamic warm-taupe lamp-cast wall shadow */}
          <div
            aria-hidden="true"
            className="absolute inset-[3.5%] rounded-full pointer-events-none"
            style={{
              background: 'rgba(42, 33, 24, 0.55)',
              transform: `skewY(6.4deg) skewX(-2.2deg) scaleX(0.915) translate(${
                vinylShadow.dx * 0.45
              }px, ${vinylShadow.dy * 0.55}px)`,
              filter: `blur(${vinylShadow.blur * 0.65}px)`,
              opacity: vinylShadow.alpha * 1.15,
              mixBlendMode: 'multiply',
            }}
          />

          <VinylDiscArt
            spinning={!reducedMotion}
            lightAngleDeg={vinylAngleFromLamp}
            lightIntensity={lightIntensity * vinylLight}
            onClick={() => deskAudio.playVinylCue?.()}
          />
        </div>

        {/* ================================================================ */}
        {/* PLANE 2 (`z-desk-stains`): FORESHORTENED COFFEE RING MARKS       */}
        {/* ================================================================ */}
        <div
          className="absolute inset-0 z-15 pointer-events-none"
          style={{
            transform: `translate3d(${parallax.x * 0.15}px, ${
              parallax.y * 0.15
            }px, 0)`,
            clipPath:
              'polygon(0% 69.5%, 14.8% 52.8%, 100% 69.5%, 100% 100%, 57.5% 100%, 0% 84.5%)',
          }}
        >
          {deskStains.map((stain) => {
            const ageMs =
              stain.createdAt === 0 ? 99999 : Math.max(0, nowTick - stain.createdAt)
            const wetness =
              stain.createdAt === 0 ? 0.08 : Math.max(0.08, 1 - ageMs / 10000)
            const distToLight = Math.hypot(
              stain.x - lightTargetX,
              stain.y - lightTargetY
            )
            const specular = lampOn
              ? Math.max(0, 1 - distToLight / 34) * wetness * lightIntensity
              : 0

            return (
              <div
                key={stain.id}
                className="absolute"
                style={{
                  left: `${stain.x}%`,
                  top: `${stain.y}%`,
                  width: `${STAIN_BASE_WIDTH_PCT * (stain.scale || 1)}%`,
                  aspectRatio: '1 / 1',
                  // Exact ~24° grazing desk-plane ellipse aligned with the +9.5° desk horizon!
                  transform: `translate(-50%, -50%) rotate(9.5deg) scaleY(0.41) rotate(${stain.rot}deg)`,
                }}
              >
                <img
                  src={STAIN_TEXTURES[stain.texIdx % STAIN_TEXTURES.length]}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain"
                  style={{
                    opacity: 0.88 + wetness * 0.12,
                    filter: 'sepia(0.32) saturate(1.9) brightness(0.96)',
                    mixBlendMode: 'multiply',
                  }}
                />
                {specular > 0.05 && (
                  <div
                    className="absolute inset-[16%] rounded-full"
                    style={{
                      border: '1.5px solid rgba(255, 248, 226, 0.85)',
                      opacity: Math.min(0.75, specular),
                      filter: 'blur(1px)',
                      mixBlendMode: 'screen',
                    }}
                  />
                )}
              </div>
            )
          })}
        </div>

        {/* ================================================================ */}
        {/* PLANE 3A (`z-mid`): PERSPECTIVE-LOCKED STUDIO MONITOR            */}
        {/* ================================================================ */}
        <div
          className="absolute z-20"
          style={{
            left: `${MONITOR_BOX.left}%`,
            top: `${MONITOR_BOX.top}%`,
            width: `${MONITOR_BOX.width}%`,
            aspectRatio: `${MONITOR_BOX.aspectW} / ${MONITOR_BOX.aspectH}`,
            transform: `translate3d(${parallax.x * 0.22}px, ${
              parallax.y * 0.2
            }px, 0)`,
            containerType: 'inline-size',
          }}
        >
          {/* Soft warm-taupe wall shadow behind monitor */}
          <div
            aria-hidden="true"
            className="absolute left-[6%] right-[6%] top-[7%] bottom-[29%] rounded-xl pointer-events-none"
            style={{
              background: 'rgba(46, 36, 26, 0.34)',
              transform: `skewY(6.2deg) translate(${monitorShadow.dx * 0.4}px, ${
                monitorShadow.dy * 0.3
              }px)`,
              filter: 'blur(12px)',
              opacity: monitorShadow.alpha * 1.1,
              mixBlendMode: 'multiply',
            }}
          />

          {/* Soft warm-taupe desk shadow cast leftward/behind the L-stand foot (matching reference!) */}
          <div
            aria-hidden="true"
            className="absolute bottom-[13.5%] left-[26%] w-[34%] h-[6.5%] rounded-full pointer-events-none"
            style={{
              background: 'rgba(92, 76, 58, 0.34)',
              transform: `rotate(9deg) translate(${monitorShadow.dx * 0.4 - 14}px, ${
                monitorShadow.dy * 0.22
              }px)`,
              filter: 'blur(9px)',
              mixBlendMode: 'multiply',
            }}
          />

          {/* Pixel-exact 1.5px gravity contact crease derived directly from monitor-persp.webp's stand foot! */}
          <img
            aria-hidden="true"
            src="/desk/monitor-persp.webp"
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{
              clipPath: 'inset(78% 0% 0% 0%)',
              transform: 'translate(0px, 1.8px)',
              filter: 'brightness(0.18) blur(1.6px)',
              opacity: 0.62,
              mixBlendMode: 'multiply',
            }}
          />

          {/* Perspective-warped Studio Display (silver rim on right, L-stand pointing forward-left!) */}
          <img
            src="/desk/monitor-persp.webp"
            alt="Studio Display monitor"
            draggable={false}
            className="relative w-full h-full object-contain pointer-events-none select-none"
            style={{
              filter: lampOn
                ? 'brightness(1.01) contrast(1.01)'
                : 'brightness(0.84) contrast(1.04)',
            }}
          />

          {/* Self-Emissive 3D Homography-Projected Live "Hi, I’m Lucas" Screen */}
          <div
            className="absolute top-0 left-0 origin-top-left pointer-events-none"
            style={{
              width: `${MONITOR_BOX.aspectW}px`,
              height: `${MONITOR_BOX.aspectH}px`,
              transform: `scale(calc(100cqw / ${MONITOR_BOX.aspectW}px))`,
            }}
          >
            <div
              className="absolute top-0 left-0 origin-top-left overflow-hidden pointer-events-auto"
              style={{
                width: `${CANONICAL_SCREEN_W}px`,
                height: `${CANONICAL_SCREEN_H}px`,
                transform: monitorHomographyCss,
                backgroundColor: lampOn
                  ? 'rgba(252, 249, 242, 0.36)'
                  : 'rgba(252, 249, 242, 0.88)',
              }}
            >
              <MonitorScreenUI />

              {/* Subtle screen glass sheen responding to the red lamp angle */}
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: `linear-gradient(${
                    122 - (shoulderDelta + elbowDelta + headDelta) * 0.85
                  }deg, rgba(255, 248, 232, ${
                    lampOn ? 0.14 : 0.04
                  }) 0%, rgba(255, 255, 255, 0.02) 38%, transparent 62%)`,
                }}
              />
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* PLANE 3B (`z-mid`): COLOMBIAN CATTLEYA ORCHID IN TERRACOTTA POT  */}
        {/* ================================================================ */}
        <div
          className="absolute z-20"
          style={{
            left: `${ORCHID_BOX.left}%`,
            top: `${ORCHID_BOX.top}%`,
            width: `${ORCHID_BOX.width}%`,
            aspectRatio: `${ORCHID_BOX.aspectW} / ${ORCHID_BOX.aspectH}`,
            transform: `translate3d(${parallax.x * 0.28}px, ${
              parallax.y * 0.25
            }px, 0)`,
          }}
        >
          {/* Soft warm-taupe wall silhouette shadow behind Cattleya blooms */}
          <img
            aria-hidden="true"
            src="/desk/orchid-clean.webp"
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{
              transformOrigin: '50% 94%',
              transform: `translate(${orchidShadow.dx * 0.55}px, ${
                orchidShadow.dy * 0.3
              }px) scaleY(0.94)`,
              filter: `brightness(0) blur(${Math.max(8, orchidShadow.blur * 0.8)}px)`,
              opacity: orchidShadow.alpha * 0.32,
              mixBlendMode: 'multiply',
            }}
          />

          {/* Soft warm-taupe directional desk shadow cast away from red lamp */}
          <div
            aria-hidden="true"
            className="absolute bottom-[1.2%] left-[57%] w-[44%] h-[7.5%] rounded-full pointer-events-none"
            style={{
              background: 'rgba(84, 66, 48, 0.42)',
              transform: `translate(calc(-50% + ${Math.max(4, orchidShadow.dx * 0.75)}px), ${
                orchidShadow.dy * 0.38
              }px) rotate(9deg)`,
              filter: `blur(${Math.max(7, orchidShadow.blur * 0.68)}px)`,
              opacity: orchidShadow.alpha * 1.25,
              mixBlendMode: 'multiply',
            }}
          />

          {/* Pixel-exact 1.5px terracotta base gravity contact crease from orchid-clean.webp! */}
          <img
            aria-hidden="true"
            src="/desk/orchid-clean.webp"
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{
              clipPath: 'inset(90% 0% 0% 0%)',
              transform: 'translate(0.5px, 1.8px)',
              filter: 'brightness(0.16) blur(1.6px)',
              opacity: 0.68,
              mixBlendMode: 'multiply',
            }}
          />

          <img
            src="/desk/orchid-clean.webp"
            alt="Colombian Cattleya trianae orchid"
            draggable={false}
            style={{
              transformOrigin: '50% 92%',
              filter: `brightness(${orchidLight.toFixed(3)}) contrast(1.01)`,
            }}
            className={`relative w-full h-full object-contain pointer-events-none select-none ${
              reducedMotion ? '' : 'desk-orchid-breeze'
            }`}
          />
        </div>

        {/* ================================================================ */}
        {/* PLANE 4A (`z-near`): PERSPECTIVE-FLAT ACADEMIC PAPERS STACK      */}
        {/* ================================================================ */}
        <div
          onMouseEnter={() => {
            setPapersLift(true)
            deskAudio.playPaperRustle?.(false)
          }}
          onMouseLeave={() => setPapersLift(false)}
          onClick={() => deskAudio.playPaperRustle?.(true)}
          className="absolute z-20 cursor-pointer"
          style={{
            left: `${PAPERS_BOX.left}%`,
            top: `${PAPERS_BOX.top}%`,
            width: `${PAPERS_BOX.width}%`,
            aspectRatio: `${PAPERS_BOX.aspectW} / ${PAPERS_BOX.aspectH}`,
            transform: `translate3d(${parallax.x * 0.36}px, ${
              parallax.y * 0.32
            }px, 0)`,
          }}
        >
          {/* Razor-tight 1.5px contact crease + directional right-edge shadow (ZERO floating front halo!) */}
          <img
            aria-hidden="true"
            src="/desk/papers-persp.webp"
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{
              transform: 'translate(1.5px, 2px)',
              filter: 'brightness(0.22) blur(1.6px)',
              opacity: 0.48,
              mixBlendMode: 'multiply',
            }}
          />
          <img
            aria-hidden="true"
            src="/desk/papers-persp.webp"
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{
              transform: `translate(${Math.max(3, papersShadow.dx * 0.55)}px, ${Math.max(
                2,
                papersShadow.dy * 0.45
              )}px)`,
              filter: `brightness(0.28) blur(${Math.max(4, papersShadow.blur * 0.55)}px)`,
              opacity: papersShadow.alpha * 0.85,
              mixBlendMode: 'multiply',
            }}
          />

          <div
            className="relative w-full h-full transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform:
                papersLift && !reducedMotion
                  ? 'translate3d(0, -1.5px, 0) scale(1.005)'
                  : 'none',
            }}
          >
            <img
              src="/desk/papers-persp.webp"
              alt="Stack of printed academic papers"
              draggable={false}
              className="w-full h-full object-contain pointer-events-none select-none"
              style={{
                filter: `brightness(${papersLight.toFixed(3)}) contrast(1.01)`,
              }}
            />

            {/* Coffee Ring Marks Stamped Directly ONTO the Flat Paper Stack! */}
            {paperStains.length > 0 && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  WebkitMaskImage: "url('/desk/papers-persp.webp')",
                  maskImage: "url('/desk/papers-persp.webp')",
                  WebkitMaskSize: '100% 100%',
                  maskSize: '100% 100%',
                  WebkitMaskRepeat: 'no-repeat',
                  maskRepeat: 'no-repeat',
                  mixBlendMode: 'multiply',
                }}
              >
                {paperStains.map((pst) => {
                  const ageMs = Math.max(0, nowTick - pst.createdAt)
                  const wetness = Math.max(0.1, 1 - ageMs / 10000)
                  return (
                    <div
                      key={pst.id}
                      className="absolute"
                      style={{
                        left: `${pst.localX}%`,
                        top: `${pst.localY}%`,
                        width: `${(STAIN_BASE_WIDTH_PCT / PAPERS_BOX.width) * 100 * (pst.scale || 1)}%`,
                        aspectRatio: '1 / 1',
                        transform: `translate(-50%, -50%) rotate(9.5deg) scaleY(0.41) rotate(${pst.rot}deg)`,
                      }}
                    >
                      <img
                        src={STAIN_TEXTURES[pst.texIdx % STAIN_TEXTURES.length]}
                        alt=""
                        draggable={false}
                        className="w-full h-full object-contain"
                        style={{
                          opacity: 0.88 + wetness * 0.12,
                          filter: 'sepia(0.32) saturate(1.9) brightness(0.96)',
                        }}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* ================================================================ */}
        {/* PLANE 4B (`z-near`): DRAGGABLE TINTO MUG WITH 3D DEPTH GRAVITY   */}
        {/* ================================================================ */}
        <div
          onPointerDown={handleMugDown}
          onPointerMove={handleMugMove}
          onPointerUp={handleMugUp}
          onPointerCancel={handleMugUp}
          className={`absolute z-30 touch-none ${
            isDraggingMug ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            left: `${mugPos.x}%`,
            top: `${mugPos.y}%`,
            width: `${9.5 * mugDepthScale}%`,
            aspectRatio: '483 / 447',
            transform: `translate(-50%, -50%) translate3d(${
              parallax.x * 0.42
            }px, ${parallax.y * 0.36}px, 0)`,
          }}
        >
          {/* Warm-taupe directional cast shadow on the white desk */}
          <div
            aria-hidden="true"
            className="absolute bottom-[3%] left-[48%] w-[78%] h-[22%] rounded-full pointer-events-none transition-transform duration-100"
            style={{
              background: 'rgba(82, 64, 46, 0.52)',
              transform: `translate(calc(-50% + ${mugShadow.dx * 0.85}px), ${
                mugShadow.dy * 0.45 + (isDraggingMug ? 9 : 0)
              }px) rotate(9deg) scale(${isDraggingMug ? 1.12 : 1})`,
              filter: `blur(${mugShadow.blur * (isDraggingMug ? 0.9 : 0.6)}px)`,
              opacity: mugShadow.alpha * (isDraggingMug ? 0.8 : 1.45),
              mixBlendMode: 'multiply',
            }}
          />

          {/* Tight 2px terracotta bottom gravity contact crease */}
          <div
            aria-hidden="true"
            className="absolute bottom-[3.8%] left-[44%] -translate-x-1/2 w-[56%] h-[14%] rounded-full pointer-events-none transition-all duration-150"
            style={{
              background: 'rgba(42, 28, 16, 0.68)',
              transform: `translateX(-50%) scale(${isDraggingMug ? 0.82 : 1})`,
              filter: `blur(${isDraggingMug ? 7 : 2}px)`,
              opacity: isDraggingMug ? 0.28 : 0.78,
              mixBlendMode: 'multiply',
            }}
          />

          <img
            src="/desk/mug-clean.webp"
            alt="Colombian tinto coffee mug"
            draggable={false}
            style={{
              filter: `brightness(${mugLight.toFixed(3)}) contrast(1.01)`,
            }}
            className={`relative w-full h-full object-contain pointer-events-none select-none transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isDraggingMug ? 'scale-[1.05] -translate-y-2 -rotate-1' : ''
            }`}
          />
        </div>

        {/* ================================================================ */}
        {/* RIM-WELDED ISOTROPIC 1920x1080 VOLUMETRIC LAMP BEAM CONE         */}
        {/* ================================================================ */}
        {lampOn && (
          <svg
            aria-hidden="true"
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-35"
            style={{
              mixBlendMode: 'screen',
              transform: `translate3d(${parallax.x * 0.34}px, ${
                parallax.y * 0.3
              }px, 0)`,
            }}
          >
            <defs>
              <linearGradient
                id="rimWeldedBeamGrad"
                x1={fk.bulb.x}
                y1={fk.bulb.y}
                x2={fk.farCenter.x}
                y2={fk.farCenter.y}
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#FFF7DF" stopOpacity="0.28" />
                <stop offset="32%" stopColor="#FFE3AC" stopOpacity="0.11" />
                <stop offset="72%" stopColor="#FFD07A" stopOpacity="0.025" />
                <stop offset="100%" stopColor="#FFC25C" stopOpacity="0" />
              </linearGradient>
              <filter id="rimConeBlur" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="24" />
              </filter>
            </defs>
            <polygon
              points={`${fk.rimL.x},${fk.rimL.y} ${fk.rimR.x},${fk.rimR.y} ${fk.coneFarR.x},${fk.coneFarR.y} ${fk.coneFarL.x},${fk.coneFarL.y}`}
              fill="url(#rimWeldedBeamGrad)"
              filter="url(#rimConeBlur)"
            />
          </svg>
        )}

        {/* ================================================================ */}
        {/* PLANE 6 (`z-lamp`): PERSPECTIVE-GROUNDED 4-PART RED LAMP         */}
        {/* ================================================================ */}
        <div
          className="absolute top-0 left-0 origin-top-left z-40 pointer-events-none"
          style={{
            width: `${STAGE_W}px`,
            height: `${STAGE_H}px`,
            transform: `translate3d(${parallax.x * 0.36}px, ${
              parallax.y * 0.32
            }px, 0) scale(calc(100cqw / ${STAGE_W}px))`,
          }}
        >
          {/* Soft warm-taupe base cast shadow + pixel-exact contact crease from lamp-base-persp.webp */}
          <div
            aria-hidden="true"
            className="absolute rounded-full"
            style={{
              left: `${LAMP_GEOM.base.left + 44}px`,
              top: `${LAMP_GEOM.base.top + LAMP_GEOM.base.h - 22}px`,
              width: '184px',
              height: '24px',
              background: 'rgba(84, 66, 48, 0.34)',
              transform: 'rotate(8deg)',
              filter: 'blur(7px)',
              mixBlendMode: 'multiply',
            }}
          />
          <img
            aria-hidden="true"
            src="/desk/lamp-base-persp.webp"
            alt=""
            draggable={false}
            className="absolute select-none pointer-events-none"
            style={{
              left: `${LAMP_GEOM.base.left}px`,
              top: `${LAMP_GEOM.base.top + 2}px`,
              width: `${LAMP_GEOM.base.w}px`,
              height: `${LAMP_GEOM.base.h}px`,
              clipPath: 'inset(52% 0% 0% 17%)',
              filter: 'brightness(0.15) blur(1.6px)',
              opacity: 0.65,
              mixBlendMode: 'multiply',
            }}
          />

          {/* Power cord tucking behind the back-left edge of the white desk + elbow & neck loops */}
          <svg
            aria-hidden="true"
            width={STAGE_W}
            height={STAGE_H}
            viewBox={`0 0 ${STAGE_W} ${STAGE_H}`}
            className="absolute inset-0 overflow-visible pointer-events-none"
          >
            {/* Cord exits back-left of red base and drops cleanly over the back-left edge of the desk! */}
            <path
              d={`M ${LAMP_GEOM.base.left + 58} ${LAMP_GEOM.base.top + 48} C ${
                LAMP_GEOM.base.left + 14
              } ${LAMP_GEOM.base.top + 46}, ${LAMP_GEOM.base.left - 18} ${
                LAMP_GEOM.base.top + 56
              }, 152 634`}
              fill="none"
              stroke="#201C19"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d={`M ${fk.elbow.x + 6} ${fk.elbow.y + 18} C ${fk.elbow.x - 22} ${
                fk.elbow.y + 2
              }, ${fk.elbow.x - 16} ${fk.elbow.y - 24}, ${fk.elbow.x + 14} ${
                fk.elbow.y - 15
              }`}
              fill="none"
              stroke="#1C1917"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
            <path
              d={`M ${fk.wrist.x - 10} ${fk.wrist.y + 4} C ${fk.wrist.x - 14} ${
                fk.wrist.y - 40
              }, ${fk.cordNeck.x - 16} ${fk.cordNeck.y - 36}, ${fk.cordNeck.x} ${
                fk.cordNeck.y + 6
              }`}
              fill="none"
              stroke="#1C1917"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>

          {/* PART 1: Perspective-Foreshortened Signal-Red Circular Base (`lamp-base-persp.webp`) */}
          <img
            src="/desk/lamp-base-persp.webp"
            alt=""
            draggable={false}
            className="absolute select-none"
            style={{
              left: `${LAMP_GEOM.base.left}px`,
              top: `${LAMP_GEOM.base.top}px`,
              width: `${LAMP_GEOM.base.w}px`,
              height: `${LAMP_GEOM.base.h}px`,
              filter: lampOn ? 'none' : 'brightness(0.62)',
            }}
          />

          {/* PART 2: Lower Articulated Twin-Rod Arm + Brass Tension Springs */}
          <div
            className="absolute overflow-visible"
            style={{
              left: `${fk.shoulder.x - LAMP_GEOM.lower.botPivX}px`,
              top: `${fk.shoulder.y - LAMP_GEOM.lower.botPivY}px`,
              width: `${LAMP_GEOM.lower.w}px`,
              height: `${LAMP_GEOM.lower.h}px`,
              transformOrigin: `${LAMP_GEOM.lower.botPivX}px ${LAMP_GEOM.lower.botPivY}px`,
              transform: `rotate(${shWorldDeg}deg)`,
            }}
          >
            <img
              src="/desk/lamp-lower-arm-clean.webp"
              alt=""
              draggable={false}
              className="w-full h-full object-contain select-none"
              style={{
                filter: lampOn ? 'none' : 'brightness(0.62)',
              }}
            />

            <div
              data-testid="lamp-lower-arm-handle"
              onPointerDown={handleLampStructureDown}
              onPointerMove={handleLampPointerMove}
              onPointerUp={handleLampPointerUp}
              onPointerCancel={handleLampPointerUp}
              className={`pointer-events-auto absolute inset-x-[4%] inset-y-[6%] rounded-2xl touch-none ${
                lampDragMode === 'structure' ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            />
          </div>

          {/* Brass Turret Collar Cap */}
          <div
            aria-hidden="true"
            className="absolute rounded-sm pointer-events-none"
            style={{
              left: `${fk.shoulder.x - 12}px`,
              top: `${fk.shoulder.y - 3}px`,
              width: '24px',
              height: '19px',
              background:
                'linear-gradient(90deg, #6E5126 0%, #D9BC7E 38%, #B58F4E 72%, #59401C 100%)',
              borderRadius: '3px',
              boxShadow: '0 1px 2px rgba(0,0,0,0.35)',
              filter: lampOn ? 'none' : 'brightness(0.62)',
            }}
          />

          {/* PART 3: Upper Articulated Red Strut Arm + Brass Elbow Cap */}
          <div
            className="absolute overflow-visible"
            style={{
              left: `${fk.elbow.x - LAMP_GEOM.upper.botPivX}px`,
              top: `${fk.elbow.y - LAMP_GEOM.upper.botPivY}px`,
              width: `${LAMP_GEOM.upper.w}px`,
              height: `${LAMP_GEOM.upper.h}px`,
              transformOrigin: `${LAMP_GEOM.upper.botPivX}px ${LAMP_GEOM.upper.botPivY}px`,
              transform: `rotate(${elWorldDeg}deg)`,
            }}
          >
            <img
              src="/desk/lamp-upper-arm-clean.webp"
              alt=""
              draggable={false}
              className="w-full h-full object-contain select-none"
              style={{
                filter: lampOn ? 'none' : 'brightness(0.62)',
              }}
            />

            <div
              data-testid="lamp-upper-arm-handle"
              onPointerDown={handleLampStructureDown}
              onPointerMove={handleLampPointerMove}
              onPointerUp={handleLampPointerUp}
              onPointerCancel={handleLampPointerUp}
              className={`pointer-events-auto absolute inset-x-[4%] inset-y-[6%] rounded-2xl touch-none ${
                lampDragMode === 'structure' ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            />
          </div>

          {/* PART 4: Signal-Red Vented Bell Dome Head + Top Switch + Physical Bulb State */}
          <div
            className="absolute overflow-visible"
            style={{
              left: `${fk.wrist.x - LAMP_GEOM.head.lugPivX}px`,
              top: `${fk.wrist.y - LAMP_GEOM.head.lugPivY}px`,
              width: `${LAMP_GEOM.head.w}px`,
              height: `${LAMP_GEOM.head.h}px`,
              transformOrigin: `${LAMP_GEOM.head.lugPivX}px ${LAMP_GEOM.head.lugPivY}px`,
              transform: `rotate(${hdWorldDeg}deg)`,
            }}
          >
            <img
              src="/desk/lamp-head-clean.webp"
              alt="Articulated signal-red desk lamp"
              draggable={false}
              className="w-full h-full object-contain select-none"
              style={{
                filter: lampOn ? 'none' : 'brightness(0.54) saturate(0.88)',
              }}
            />

            {lampOn ? (
              <div
                aria-hidden="true"
                className="absolute pointer-events-none rounded-full"
                style={{
                  left: '14%',
                  top: '68%',
                  width: '74%',
                  height: '28%',
                  transform: 'rotate(21deg)',
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(255, 253, 240, 0.94) 0%, rgba(255, 236, 185, 0.48) 56%, transparent 100%)',
                  filter: 'blur(4px)',
                  mixBlendMode: 'screen',
                }}
              />
            ) : (
              <div
                aria-hidden="true"
                className="absolute pointer-events-none rounded-full"
                style={{
                  left: '12%',
                  top: '71%',
                  width: '78%',
                  height: '24%',
                  transform: 'rotate(21deg)',
                  background:
                    'radial-gradient(ellipse at 50% 50%, rgba(44, 38, 34, 0.86) 0%, rgba(44, 38, 34, 0.65) 75%, transparent 100%)',
                  filter: 'blur(2px)',
                }}
              />
            )}

            <div
              data-testid="lamp-head-handle"
              onPointerDown={handleLampHeadDown}
              onPointerMove={handleLampPointerMove}
              onPointerUp={handleLampPointerUp}
              onPointerCancel={handleLampPointerUp}
              className={`pointer-events-auto absolute left-[8%] right-[6%] top-[18%] bottom-[6%] rounded-full touch-none ${
                lampDragMode === 'head' ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            />

            <button
              type="button"
              data-testid="lamp-switch-btn"
              onClick={handleToggleLampSwitch}
              aria-label={lampOn ? 'Turn desk lamp off' : 'Turn desk lamp on'}
              style={{ minHeight: 0, minWidth: 0 }}
              className="pointer-events-auto absolute left-[72%] top-[0%] w-[22%] h-[16%] rounded-full cursor-pointer"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
