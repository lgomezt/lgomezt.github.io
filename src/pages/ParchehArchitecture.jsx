import { memo, useEffect, useRef, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCcw } from 'lucide-react'
import createMap from './parchehMap'
import './ParchehArchitecture.css'

const scenes = [
  ['Start', 'Cata starts a room for a hiking app', 'The agent calls one tool. Parcheh saves the project in Git, connects to the server and creates a link.'],
  ['Join', 'Tales opens the link with his own agent', 'He gets a full copy of the project, and they can see each other’s cursors.'],
  ['Change', 'Tales asks for something new', 'While his agent works, Cata sees where. The finished edit goes to Cata’s PC, which checks it and saves it.'],
  ['Update', 'Tales’s PC gets the new version', 'Nobody has to keep asking for changes. The connection is already open, so the update arrives by itself.'],
  ['Build', 'Cata’s agent picks up from there', 'It reads the project, finds the hearts Tales added and builds on them. Nobody had to explain.'],
]

const HEART = 'M7 13C0 8 .2 1.5 3.8 1.5C5.6 1.5 6.6 2.7 7 3.9C7.4 2.7 8.4 1.5 10.2 1.5C13.8 1.5 14 8 7 13Z'

const trails = [
  ['Pine Ridge', '8.4 km', '#e9ab6d', '#c4573b', '#7c3b30'],
  ['Mirror Lake', '2.1 km', '#9bd2e4', '#4798b8', '#205a80'],
  ['Fern Valley', '3.6 km', '#c3d892', '#81ad5b', '#1f5c50'],
]

function AgentIcon({ pc, x = 21, y = 47, size = 21 }) {
  return pc === 'c' ? (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 28 28">
      <path fill="#4943ae" d="M9.4 24a6 6 0 0 1-5.1-9.2 6.5 6.5 0 0 1 8.5-9.2 6.6 6.6 0 0 1 10 4.6 6.6 6.6 0 0 1-3 12.6 6.1 6.1 0 0 1-10.4 1.2Z" />
      <path fill="none" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" d="m9.1 11.5 3.4 3-3.4 3m6.4 0h4" />
    </svg>
  ) : (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 28 28">
      <path d="M4.3 20.4C7.4 15.8 9.9 8 14 8s6.6 7.8 9.7 12.4" fill="none" stroke="url(#pa-arc)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

const tips = {
  agent: '’s coding agent. It decides which Parcheh tool to call.',
  helper: 'The Parcheh helper runs Git, keeps the connection open and updates the canvas.',
  canvas: 'The canvas. Each PC runs its own copy of the app, so people can try it while it changes.',
  link: 'One link for the whole project. People can leave and come back to it later.',
  socket: 'A WebSocket. It stays open, so either side can send something at any moment.',
  otherSocket: 'Tales’s own WebSocket to the same server.',
  server: 'The server passes messages between the PCs. It can’t read the project.',
  changes: 'Every saved change gets a short name. Related changes are grouped together.',
}

// A part that explains itself on hover, tap or focus.
function Hint({ tip, children, ...props }) {
  return <g role="img" aria-label={tip} data-tip={tip} tabIndex="0" {...props}>{children}</g>
}

function Person({ pc }) {
  return (
    <>
      <circle cx="8" cy="8" r="8" className={`pa-avatar ${pc}`} />
      <text x="8" y="12" textAnchor="middle" className="pa-initial">{pc === 'c' ? 'C' : 'T'}</text>
    </>
  )
}

function Cursor({ pc }) {
  return (
    <g data-part={`cursor-${pc}`} className={`pa-cursor ${pc === 'c' ? 't' : 'c'}`}>
      <path d="M0 0L4.6 15L7.7 9L14 7.2Z" stroke="#fff" strokeWidth="1.3" />
      <rect x="9" y="13" width="40" height="17" rx="4" />
      <text x="15" y="25.3" />
      <circle cx="0" cy="21.5" r="3" fill="#fff" className="pa-pulse" />
    </g>
  )
}

function Thumbnail({ colors: [sky, hill, bank], ...props }) {
  return (
    <g {...props}>
      <rect width="38" height="24" rx="4" fill={sky} />
      <circle cx="26" cy="8" r="4" fill="#fff3bd" />
      <path d="M0 15C10 5 18 12 38 11V20A4 4 0 0 1 34 24H4A4 4 0 0 1 0 20Z" fill={hill} />
      <path d="M4 24C14 12 26 12 38 16V20A4 4 0 0 1 34 24Z" fill={bank} />
    </g>
  )
}

function SavedButton({ transform }) {
  return (
    <g transform={transform}>
      <g className="pa-saved">
        <rect width="54" height="17" rx="8.5" fill="#fff" />
        <path transform="translate(6 3.5) scale(.72)" d={HEART} fill="#c1503a" />
        <text x="19" y="12.2">Saved</text>
      </g>
    </g>
  )
}

function Canvas({ pc }) {
  return (
    <Hint tip={tips.canvas}>
      <svg data-part={`canvas-${pc}`} className="pa-canvas v0" x="14" y="212" width="212" height="168" viewBox="0 0 212 168">
        <defs><clipPath id={`pa-clip-${pc}`}><rect width="212" height="168" rx="11" /></clipPath></defs>
        <g clipPath={`url(#pa-clip-${pc})`}>
          <rect width="212" height="168" className="pa-blank" />
          <g className="pa-app">
            <rect width="212" height="168" fill="#fdf6e6" />
            <rect width="212" height="45" fill="#ffe2a8" />
            <circle cx="184" cy="17" r="11" fill="#ffad33" />
            <path d="M0 45V32C30 26 60 34 90 45Z" fill="#7fa86a" />
            <path d="M70 45C110 28 160 22 212 30V45Z" fill="#28635b" />
            <text x="10" y="23" className="pa-app-title">Trail picks</text>
            {trails.map(([name, distance, ...colors], i) => (
              <g key={name} style={{ '--i': i }} transform={`translate(8 ${52 + i * 37})`}>
                <rect width="196" height="32" rx="7" fill="#fff" stroke="#eee3cd" />
                <Thumbnail colors={colors} transform="translate(4 4)" />
                <text x="50" y="14" className="pa-trail">{name}</text>
                <text x="50" y="26" className="pa-distance">{distance}</text>
                <g transform="translate(172 9)"><path className="pa-heart" d={HEART} /></g>
              </g>
            ))}
            <SavedButton transform="translate(150 25)" />
          </g>
          <Cursor pc={pc} />
        </g>
        <rect x=".6" y=".6" width="210.8" height="166.8" rx="10.5" className="pa-outline" />
      </svg>
    </Hint>
  )
}

function Computer({ pc, x, name, agent }) {
  return (
    <g transform={`translate(${x} 0)`} className={`pa-pc ${pc}`}>
      <rect className="pa-outline" x=".6" y=".6" width="238.8" height="420.8" rx="16" />
      <circle cx="27" cy="22" r="11" className={`pa-avatar ${pc}`} />
      <text x="27" y="26.5" textAnchor="middle" className="pa-initial large">{name[0]}</text>
      <text x="45" y="27" className="pa-strong">{name}’s PC</text>
      <path className="pa-wire" d="M120 108V146M120 190V212" />

      <Hint data-part={`agent-${pc}`} tip={`${name}${tips.agent}`}>
        <rect className="pa-node" x="14" y="42" width="212" height="66" rx="11" />
        <AgentIcon pc={pc} />
        <text x="48" y="62.5" className="pa-strong">{agent}</text>
        <text data-part={`doing-${pc}`} x="216" y="62" textAnchor="end" className="pa-soft" />
        <text data-part={`line-${pc}0`} x="26" y="83" />
        <text data-part={`line-${pc}1`} x="26" y="99" />
      </Hint>

      <g data-part={`tool-${pc}`} className="pa-tool">
        <rect x="52" y="116.5" width="136" height="21" rx="10.5" />
        <text x="120" y="131" textAnchor="middle" className="pa-code" />
      </g>

      <Hint data-part={`helper-${pc}`} tip={tips.helper}>
        <rect className="pa-node" x="14" y="146" width="212" height="44" rx="11" />
        <image href="/projects/parcheh-mark.webp" x="22" y="157" width="22" height="22" className="pa-mark" />
        <text x="52" y="165" className="pa-strong">Parcheh</text>
        <text data-part={`helper-text-${pc}`} x="52" y="181" className="pa-soft" />
      </Hint>

      <Canvas pc={pc} />

      <Hint tip="Git on this PC. Each dot is a saved version, so both copies can be compared.">
        <rect x="10" y="386" width="220" height="28" fill="transparent" />
        <text x="17" y="405" className="pa-strong">Git</text>
        <g data-part={`git-${pc}`} className="pa-git">
          {[52, 74, 96].map((cx) => <circle key={cx} cx={cx} cy="400" r="5.5" />)}
        </g>
      </Hint>
    </g>
  )
}

function Socket({ pc, from, to, label, tip }) {
  const line = `M${from} 168H${to}`
  return (
    <Hint data-part={`socket-${pc}`} className="pa-socket" tip={tip}>
      <path className="pa-hit" d={line} />
      <path className="pa-tube" d={line} />
      <path className="pa-flow" d={line} />
      <text x={label} y="153" textAnchor="middle" className="pa-soft">WebSocket</text>
    </Hint>
  )
}

function Change({ index, pc, x = 12, y, children }) {
  return (
    <g data-part={`change-${index}`} className="pa-change" transform={`translate(${x} ${y})`}>
      <Person pc={pc} />
      <text x="23" y="12.5">{children}</text>
    </g>
  )
}

function Gradient() {
  return (
    <defs>
      <linearGradient id="pa-arc" x2="100%" y2="0%">
        <stop stopColor="#147c56" /><stop offset=".35" stopColor="#315cb1" />
        <stop offset=".63" stopColor="#763bc1" /><stop offset="1" stopColor="#be493a" />
      </linearGradient>
    </defs>
  )
}

function Message() {
  return (
    <g data-part="message" className="pa-message">
      <rect x="-39" y="-10.5" width="78" height="21" rx="10.5" />
      <text y="4" textAnchor="middle" />
    </g>
  )
}

function ServerIcon({ transform }) {
  return (
    <g className="pa-server-icon" transform={transform}>
      <rect x="324" y="157" width="16" height="9" rx="2.5" />
      <rect x="324" y="169" width="16" height="9" rx="2.5" />
      <path d="M328 161.5h.1M328 173.5h.1" />
    </g>
  )
}

// The scenes write into these drawings directly, so React must never draw them again.
const Drawing = memo(function Drawing() {
  return (
    <svg className="pa-map" viewBox="0 0 720 424" role="group" aria-label="Cata’s PC and Tales’s PC, connected through a server">
      <Gradient />
      <Computer pc="c" x={0} name="Cata" agent="Codex" />
      <Hint data-part="link" className="pa-link" tip={tips.link}>
        <path className="pa-wire dashed" d="M360 146V100" />
        <rect className="pa-node" x="256" y="56" width="208" height="44" rx="11" />
        <text x="360" y="74" textAnchor="middle" className="pa-strong">Project link</text>
        <text x="360" y="91" textAnchor="middle" className="pa-code small">parcheh.augi.ca/room/k7Qm…</text>
      </Hint>
      <Socket pc="c" from={228} to={314} label={277} tip={tips.socket} />
      <Socket pc="t" from={406} to={492} label={443} tip={tips.otherSocket} />
      <Message />
      <Hint data-part="server" className="pa-server" tip={tips.server}>
        <rect className="pa-node" x="314" y="146" width="92" height="44" rx="11" />
        <ServerIcon />
        <text x="348" y="172.5" className="pa-strong">Server</text>
      </Hint>
      <Hint transform="translate(256 212)" tip={tips.changes}>
        <rect className="pa-node" width="208" height="168" rx="11" />
        <text x="14" y="24" className="pa-strong">Changes</text>
        <text x="14" y="41" className="pa-soft">Saved in Git on both PCs</text>
        <Change index={0} pc="c" y={53}>Trail list</Change>
        <g data-part="change-group" className="pa-change">
          <path d="M20 104V152" className="pa-wire" />
          <text x="14" y="95" className="pa-strong">Saved hikes</text>
        </g>
        <Change index={1} pc="t" x={28} y={105}>Hearts on every hike</Change>
        <Change index={2} pc="c" x={28} y={130}>Button for saved hikes</Change>
      </Hint>
      <Computer pc="t" x={480} name="Tales" agent="Antigravity" />
    </svg>
  )
})

// Phones get their own drawing: both PCs side by side, with the server and the changes below.
function PhoneComputer({ pc, x, name, agent }) {
  return (
    <g transform={`translate(${x} 36)`} className={`pa-pc ${pc}`}>
      <rect className="pa-outline" x=".6" y=".6" width="168.8" height="268.8" rx="14" />
      <circle cx="18" cy="17" r="9" className={`pa-avatar ${pc}`} />
      <text x="18" y="21" textAnchor="middle" className="pa-initial">{name[0]}</text>
      <text x="33" y="21.5" className="pa-strong">{name}’s PC</text>

      <Hint tip={tips.canvas}>
        <svg data-part={`canvas-${pc}`} className="pa-canvas v0" x="8" y="32" width="154" height="100" viewBox="0 0 154 100">
          <defs><clipPath id={`pa-clip-${pc}`}><rect width="154" height="100" rx="9" /></clipPath></defs>
          <g clipPath={`url(#pa-clip-${pc})`}>
            <rect width="154" height="100" className="pa-blank" />
            <g className="pa-app">
              <rect width="154" height="100" fill="#fdf6e6" />
              <rect width="154" height="28" fill="#ffe2a8" />
              <circle cx="136" cy="10" r="7" fill="#ffad33" />
              <g transform="scale(.727 .622)">
                <path d="M0 45V32C30 26 60 34 90 45Z" fill="#7fa86a" />
                <path d="M70 45C110 28 160 22 212 30V45Z" fill="#28635b" />
              </g>
              <text x="8" y="16" className="pa-app-title">Trail picks</text>
              {trails.map(([trail, , ...colors], i) => (
                <g key={trail} style={{ '--i': i }} transform={`translate(5 ${31 + i * 23})`}>
                  <rect width="144" height="20" rx="5" fill="#fff" stroke="#eee3cd" />
                  <Thumbnail colors={colors} transform="translate(3 2.5) scale(.62)" />
                  <text x="33" y="14" className="pa-trail">{trail}</text>
                  <g transform="translate(126 4) scale(.85)"><path className="pa-heart" d={HEART} /></g>
                </g>
              ))}
              <SavedButton transform="translate(104 11) scale(.85)" />
            </g>
            <Cursor pc={pc} />
          </g>
          <rect x=".6" y=".6" width="152.8" height="98.8" rx="8.5" className="pa-outline" />
        </svg>
      </Hint>

      <path className="pa-wire" d="M85 202V228" />
      <Hint data-part={`agent-${pc}`} tip={`${name}${tips.agent}`}>
        <rect className="pa-node" x="8" y="140" width="154" height="62" rx="9" />
        <AgentIcon pc={pc} x={14} y={145} size={18} />
        <text x="37" y="158.5" className="pa-strong">{agent}</text>
        <text data-part={`doing-${pc}`} x="156" y="158.5" textAnchor="end" className="pa-soft" />
        <text data-part={`line-${pc}0`} x="17" y="176" />
        <text data-part={`line-${pc}1`} x="17" y="191" />
      </Hint>
      <g data-part={`tool-${pc}`} className="pa-tool">
        <rect x="24" y="206" width="122" height="18" rx="9" />
        <text x="85" y="218.8" textAnchor="middle" className="pa-code" />
      </g>
      <Hint data-part={`helper-${pc}`} tip={tips.helper}>
        <rect className="pa-node" x="8" y="228" width="154" height="34" rx="9" />
        <image href="/projects/parcheh-mark.webp" x="14" y="235" width="20" height="20" className="pa-mark" />
        <text x="40" y="242.5" className="pa-strong">Parcheh</text>
        <text data-part={`helper-text-${pc}`} x="40" y="255.5" className="pa-soft" />
      </Hint>
    </g>
  )
}

function PhoneSocket({ pc, x, label, anchor, tip }) {
  const line = `M${x} 298V338`
  return (
    <Hint data-part={`socket-${pc}`} className="pa-socket" tip={tip}>
      <path className="pa-hit" d={line} />
      <path className="pa-tube" d={line} />
      <path className="pa-flow" d={line} />
      <text x={label} y="326" textAnchor={anchor} className="pa-soft">WebSocket</text>
    </Hint>
  )
}

const PhoneDrawing = memo(function PhoneDrawing() {
  return (
    <svg className="pa-map phone" viewBox="0 0 350 452" role="group" aria-label="Cata’s PC and Tales’s PC, connected through a server">
      <Gradient />
      <Hint data-part="link" className="pa-link" tip={tips.link}>
        <rect className="pa-node" x="24" y="1" width="302" height="26" rx="13" />
        <text x="40" y="18.3" className="pa-strong">Project link</text>
        <text x="312" y="18" textAnchor="end" className="pa-code">parcheh.augi.ca/room/k7Qm…</text>
      </Hint>
      <PhoneComputer pc="c" x={0} name="Cata" agent="Codex" />
      <PhoneComputer pc="t" x={180} name="Tales" agent="Antigravity" />
      <PhoneSocket pc="c" x={148} label={104} anchor="end" tip={tips.socket} />
      <PhoneSocket pc="t" x={202} label={246} anchor="start" tip={tips.otherSocket} />
      <Message />
      <Hint data-part="server" className="pa-server" tip={tips.server}>
        <rect className="pa-node" x="105" y="338" width="140" height="32" rx="10" />
        <ServerIcon transform="translate(-180 186)" />
        <text x="167" y="358.5" className="pa-strong">Server</text>
      </Hint>
      <Hint transform="translate(0 379)" tip={tips.changes}>
        <rect className="pa-node" x=".6" y=".6" width="348.8" height="72" rx="12" />
        <text x="12" y="18" className="pa-strong">Changes</text>
        <text x="12" y="33" className="pa-soft">Saved in Git on both PCs</text>
        <Change index={0} pc="c" y={45}>Trail list</Change>
        <g data-part="change-group" className="pa-change">
          <path d="M168 26V63" className="pa-wire" />
          <text x="167" y="18" className="pa-strong">Saved hikes</text>
        </g>
        <Change index={1} pc="t" x={176} y={26}>Hearts on every hike</Change>
        <Change index={2} pc="c" x={176} y={46}>Button for saved hikes</Change>
      </Hint>
    </svg>
  )
})

const PHONE = '(max-width: 720px)' // keep in step with ParchehArchitecture.css

function CollaborationMap() {
  const story = useRef(null)
  const frame = useRef(null)
  const map = useRef(null)
  const go = useRef(() => {})
  const [scene, setScene] = useState(0)
  const [status, setStatus] = useState('playing')
  const [tip, setTip] = useState(null)
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches)

  useEffect(() => {
    const query = window.matchMedia(PHONE)
    const change = () => setPhone(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fill = (name) => (done) => story.current?.style.setProperty(name, done)
    const engine = createMap(frame.current.firstElementChild, phone ? 'phone' : 'wide', setStatus, fill('--done'), fill('--wait'))
    map.current = engine
    let started = false

    // Each scene leads into the next one unless the reader moves first. With reduced motion, the buttons show how each scene ends.
    async function play(i) {
      started = true
      setScene(i)
      fill('--done')(0)
      fill('--wait')(0)
      if (calm.matches) engine.settle(i)
      else if (await engine.play(i) && i < scenes.length - 1) play(i + 1)
    }
    go.current = play
    setScene(0)
    fill('--done')(0)
    fill('--wait')(0)
    if (calm.matches) play(0)

    const observer = new IntersectionObserver(([entry]) => {
      engine.show(entry.intersectionRatio >= 0.25)
      if (!started && entry.intersectionRatio >= 0.5) play(0)
    }, { threshold: [0.25, 0.5] })
    observer.observe(frame.current)
    return () => {
      engine.stop()
      observer.disconnect()
    }
  }, [phone])

  // The explanation is placed on the screen, so it goes away when the page moves.
  useEffect(() => {
    if (!tip) return undefined
    const close = () => setTip(null)
    window.addEventListener('scroll', close, { passive: true })
    return () => window.removeEventListener('scroll', close)
  }, [tip])

  function hint(event) {
    const target = event.target.closest?.('[data-tip]')
    if (!target) { setTip(null); return }
    const box = target.getBoundingClientRect()
    const below = box.top < 90
    setTip({
      text: target.dataset.tip,
      below,
      left: Math.max(130, Math.min(window.innerWidth - 130, box.left + box.width / 2)),
      top: below ? box.bottom + 8 : box.top - 8,
    })
  }

  const next = scene < scenes.length - 1

  return (
    <div className="pa-stage" ref={story}>
      <h2 className="pd-section-heading" id="parcheh-collaboration">How multiple agents build one project</h2>
      <ol className="pa-steps">
        {scenes.map(([name, title, body], i) => (
          <li key={name} className={i === scene ? 'on' : i < scene ? 'past' : undefined}>
            <button type="button" aria-current={i === scene ? 'step' : undefined} onClick={() => go.current(i)}>
              {name}
            </button>
            <p><strong>{title}. </strong>{body}</p>
          </li>
        ))}
      </ol>
      <div className="pa-controls">
        <button type="button" className="pa-next" disabled={!next && status !== 'done'}
          onClick={() => go.current(next ? scene + 1 : 0)}>
          {next || status !== 'done' ? <>Next <ArrowRight size={16} aria-hidden="true" /></> : <>Start over <RotateCcw size={15} aria-hidden="true" /></>}
        </button>
        {status !== 'done' && (
          <button type="button" className="pa-pause" onClick={() => map.current.pause(status === 'playing')}>
            {status === 'playing' ? <Pause size={15} aria-hidden="true" /> : <Play size={15} aria-hidden="true" />}
            {status === 'playing' ? 'Pause' : 'Play'}
          </button>
        )}
      </div>
      <div className="pa-frame" ref={frame}
        onPointerOver={(event) => event.pointerType === 'mouse' && hint(event)} onClick={hint}
        onPointerLeave={(event) => event.pointerType === 'mouse' && setTip(null)}
        onFocus={hint} onBlur={() => setTip(null)}>
        {phone ? <PhoneDrawing /> : <Drawing />}
      </div>
      {tip && (
        <div className={`pa-tip${tip.below ? ' below' : ''}`} style={{ left: tip.left, top: tip.top }} aria-hidden="true">
          {tip.text}
        </div>
      )}
    </div>
  )
}

const pluginLabel = 'Your coding agent reads the Parcheh skill and calls tools on the Parcheh MCP server. The Parcheh helper does the work with Git, the canvas and the server.'

function Box({ x, y, w, h, title, children }) {
  return (
    <>
      <rect className="pa-node" x={x} y={y} width={w} height={h} rx="10" />
      <text x={x + 14} y={y + (children ? 23 : 28)} className="pa-strong">{title}</text>
      {children?.map(([line, code], i) => (
        <text key={line} x={x + 14} y={y + 41 + i * 18} className={code ? 'pa-code' : 'pa-soft'}>{line}</text>
      ))}
    </>
  )
}

function Arrowhead({ id }) {
  return (
    <defs>
      <marker id={id} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto">
        <path d="M1 1L9 5L1 9" className="pa-arrow" />
      </marker>
    </defs>
  )
}

function PluginDiagram() {
  return (
    <>
      <svg className="pa-plugin wide" viewBox="0 0 720 286" role="img" aria-label={pluginLabel}>
        <Arrowhead id="pa-head" />
        <rect className="pa-outline" x="192" y="1" width="366" height="284" rx="16" />
        <image href="/projects/parcheh-mark.webp" x="208" y="10" width="20" height="20" className="pa-mark" />
        <text x="236" y="25" className="pa-strong">Parcheh plugin</text>
        <Box x={1} y={112} w={160} h={62} title="Any coding agent">{[['The one you use']]}</Box>
        <Box x={208} y={40} w={160} h={86} title="Skill">{[['When to use each tool'], ['and how to behave']]}</Box>
        <Box x={208} y={172} w={160} h={98} title="MCP server">{[['Tools the agent calls'], ['read_room', true], ['publish_changes', true]]}</Box>
        <Box x={406} y={172} w={136} h={98} title="Parcheh helper">{[['Does the work'], ['and stays on when'], ['the chat closes']]}</Box>
        <Box x={604} y={104} w={115} h={46} title="Git" />
        <Box x={604} y={164} w={115} h={46} title="Canvas" />
        <Box x={604} y={224} w={115} h={46} title="Server" />
        <g className="pa-arrow">
          {['M81 112C81 84 120 83 204 83', 'M81 174C81 222 120 222 204 222', 'M368 222H402',
            'M542 210C576 210 570 127 600 127', 'M542 222C572 222 570 187 600 187', 'M542 234C572 234 572 247 600 247',
          ].map((d) => <path key={d} d={d} markerEnd="url(#pa-head)" />)}
        </g>
        <text x="142" y="74" textAnchor="middle" className="pa-soft">reads</text>
        <text x="142" y="213" textAnchor="middle" className="pa-soft">calls</text>
        <text x="81" y="250" textAnchor="middle" className="pa-soft">The app asks you</text>
        <text x="81" y="266" textAnchor="middle" className="pa-soft">before the first use</text>
      </svg>

      <svg className="pa-plugin narrow" viewBox="0 0 340 474" role="img" aria-label={pluginLabel}>
        <Arrowhead id="pa-head-narrow" />
        <Box x={1} y={1} w={172} h={60} title="Any coding agent">{[['The one you use']]}</Box>
        <text x="188" y="27" className="pa-soft">The app asks you</text>
        <text x="188" y="44" className="pa-soft">before the first use</text>
        <rect className="pa-outline" x="1" y="106" width="338" height="272" rx="16" />
        <image href="/projects/parcheh-mark.webp" x="118" y="116" width="20" height="20" className="pa-mark" />
        <text x="146" y="131" className="pa-strong">Parcheh plugin</text>
        <Box x={13} y={148} w={151} h={98} title="Skill">{[['When to use'], ['each tool and'], ['how to behave']]}</Box>
        <Box x={176} y={148} w={151} h={98} title="MCP server">{[['Tools the agent calls'], ['read_room', true], ['publish_changes', true]]}</Box>
        <Box x={13} y={288} w={314} h={76} title="Parcheh helper">{[['Does the work and stays on'], ['when the chat closes']]}</Box>
        <Box x={1} y={420} w={100} h={46} title="Git" />
        <Box x={120} y={420} w={100} h={46} title="Canvas" />
        <Box x={239} y={420} w={100} h={46} title="Server" />
        <g className="pa-arrow">
          {['M60 61V144', 'M140 61C140 92 252 78 252 144', 'M252 246V284', 'M51 364V416', 'M170 364V416', 'M289 364V416',
          ].map((d) => <path key={d} d={d} markerEnd="url(#pa-head-narrow)" />)}
        </g>
        <text x="50" y="88" textAnchor="end" className="pa-soft">reads</text>
        <text x="226" y="82" className="pa-soft">calls</text>
      </svg>
    </>
  )
}

export default function ParchehArchitecture() {
  return (
    <>
      <section className="pa-section" aria-labelledby="parcheh-plugin">
        <h2 className="pd-section-heading" id="parcheh-plugin">One plugin, any coding agent</h2>
        <p className="pd-paragraph">
          Parcheh plugs into the coding agent you already use, and everyone on the team can use a
          different one. The skill teaches the agent, the MCP server gives it tools, and the helper
          does the work.
        </p>
        <PluginDiagram />
      </section>
      <section className="pa-section" aria-labelledby="parcheh-collaboration">
        <CollaborationMap />
      </section>
    </>
  )
}
