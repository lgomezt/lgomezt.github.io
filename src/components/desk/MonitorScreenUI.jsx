import React, { useState, useEffect, useRef } from 'react'
import { deskAudio } from '../../utils/deskAudio'

const GREETING = 'Hi, I’m Lucas'

/**
 * Pure, distraction-free editorial monitor canvas matching the reference image:
 * types "Hi, I’m Lucas" in crisp Newsreader serif centered on the luminous
 * warm-ivory browser canvas, then settles cleanly after typing completes.
 */
export default function MonitorScreenUI() {
  const isInstantMode = () => {
    if (typeof window === 'undefined') return false
    const params = new URLSearchParams(window.location.search)
    return (
      params.get('screenshot') === '1' ||
      params.get('reducedMotion') === '1' ||
      Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
    )
  }

  const [typedText, setTypedText] = useState(() =>
    isInstantMode() ? GREETING : ''
  )
  const [showCaret, setShowCaret] = useState(() => !isInstantMode())
  const [typingDone, setTypingDone] = useState(() => isInstantMode())
  const [runId, setRunId] = useState(0)
  const userTriggeredRef = useRef(false)

  useEffect(() => {
    if (runId === 0 && isInstantMode()) {
      setTypedText(GREETING)
      setTypingDone(true)
      setShowCaret(false)
      return
    }

    let cancelled = false
    setTypedText('')
    setTypingDone(false)
    setShowCaret(true)

    const chars = Array.from(GREETING)
    const schedule = []
    let elapsed = 460
    for (let i = 1; i <= chars.length; i++) {
      const ch = chars[i - 1]
      const delay =
        ch === ','
          ? 280
          : ch === ' '
          ? 100
          : 74 + ((i * 29) % 46)
      elapsed += delay
      schedule.push({
        text: chars.slice(0, i).join(''),
        at: elapsed,
        isLast: i === chars.length,
      })
    }

    const timers = schedule.map(({ text, at, isLast }) =>
      setTimeout(() => {
        if (cancelled) return
        setTypedText(text)
        deskAudio.playTypeKey(userTriggeredRef.current)
        if (isLast) {
          setTypingDone(true)
        }
      }, at)
    )

    const settleTimer = setTimeout(() => {
      if (!cancelled) setShowCaret(false)
    }, elapsed + 1600)

    return () => {
      cancelled = true
      timers.forEach(clearTimeout)
      clearTimeout(settleTimer)
    }
  }, [runId])

  const handleScreenClick = (e) => {
    e.stopPropagation()
    userTriggeredRef.current = true
    deskAudio.init()
    setRunId((n) => n + 1)
  }

  return (
    <div
      onClick={handleScreenClick}
      className="w-full h-full flex items-center justify-center select-none cursor-pointer"
      style={{
        background: 'transparent',
        paddingTop: '2.5%',
      }}
    >
      <div
        style={{
          fontFamily: "'Newsreader', Georgia, serif",
          fontOpticalSizing: 'auto',
          fontWeight: 400,
          fontSize: '82px',
          lineHeight: 1.06,
          letterSpacing: '-0.015em',
          color: '#221F1C',
          display: 'inline-flex',
          alignItems: 'center',
          minHeight: '1.15em',
        }}
      >
        <span>{typedText}</span>
        {showCaret && (
          <span
            aria-hidden="true"
            className={typingDone ? 'desk-typing-caret' : ''}
            style={{
              display: 'inline-block',
              width: '2.2px',
              height: '0.86em',
              marginLeft: '4px',
              backgroundColor: '#221F1C',
              opacity: typingDone ? undefined : 0.85,
            }}
          />
        )}
      </div>
    </div>
  )
}
