import { memo, useState } from 'react'
import country from './colombia.json'

// Approximate locations and label anchors on the same 460 × 434 projection.
const places = [
  ['Quibdó', 'CHO', 'Wounaan and Afro-Colombian communities', 151.5, 196.8, 114, 230],
  ['Nuquí', 'CHO', 'Emberá Dobidá community', 138.1, 196.4, 88, 191],
  ['Bahía Solano', 'CHO', 'Afro-Colombian community', 135.2, 184.9, 116, 147],
  ['Los Flamencos', 'LAG', 'Wayuu community near Riohacha', 230, 70.8, 179, 64],
  ['Punta Gallinas', 'LAG', 'Wayuu community', 261.3, 47.9, 302, 33],
  ['Güejar Canyon', 'MET', 'Survivors of the armed conflict', 209.6, 248.1, 296, 219],
  ['Río Pato', 'CAQ', 'Former guerrilla fighters near San Vicente del Caguán', 192, 265.7, 307, 268],
  ['Florencia', 'CAQ', 'Rainforest restoration project', 174.6, 286.4, 135, 311],
  ['Mocagua', 'AMA', 'Tikuna families in the community of Mocagua, near Leticia', 292.5, 406, 265, 402],
]
const regions = { CHO: 'Chocó', LAG: 'La Guajira', MET: 'Meta', CAQ: 'Caquetá', AMA: 'Amazonas' }

function fade(value, from, to) {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

function exposure(opacity) {
  return { opacity, visibility: opacity > 0 ? undefined : 'hidden' }
}

const Colombia = memo(function Colombia({ progress }) {
  const [choice, choose] = useState(0)
  // On reverse scroll, keep the detail tied to a point that is still visible.
  const selected = progress >= .395 + choice * .058 ? choice : 0
  const [town, region, description] = places[selected]
  const details = fade(progress, .29, .46)
  return (
    <div className="mxc-atlas" style={exposure(fade(progress, 0, .22))}>
      <div className="mxc-description">
        <h2>Colombia</h2>
        <p>
          From the Caribbean coast to the Amazon, we worked with Indigenous and
          Afro-Colombian communities, survivors of the conflict and former guerrilla fighters.
        </p>
        <div className="mxc-place" aria-live="polite" aria-atomic="true" style={exposure(details)}>
          <span>{regions[region]}</span>
          <strong>{town}</strong>
          <p>{description}</p>
        </div>
      </div>
      <svg viewBox="0 8 460 416" role="group" aria-label="Explore nine locations in Colombia">
        <path fill="#143a32" opacity={fade(progress, .08, .55)} d={country.outline} />
        <path fill="none" stroke="#c4dec1" strokeWidth=".6" opacity={.39 * fade(progress, .2, .57)} d={country.borders} />
        {Object.keys(regions).map((key, i) =>
          <path key={key} className={key === region ? 'mxc-area active' : 'mxc-area'}
            d={country.regions[key]} opacity={fade(progress, .26 + i * .105, .43 + i * .105)} />
        )}
        <path className="mxc-outline" pathLength="1" strokeDasharray="1" strokeDashoffset={1 - fade(progress, .03, .68)} d={country.outline} />
        {places.map(([name, code, who, x, y, tx, ty], i) => {
          const sign = tx > x ? 1 : -1
          const visibility = fade(progress, .32 + i * .058, .47 + i * .058)
          const active = visibility > .5
          return (
            <g key={name} className="mxc-pin" role="button" aria-pressed={selected === i}
              aria-label={name + ', ' + regions[code] + '. ' + who}
              tabIndex={active ? 0 : -1} style={{ ...exposure(visibility), pointerEvents: active ? 'auto' : 'none' }}
              onPointerEnter={event => { if (event.pointerType === 'mouse') choose(i) }}
              onClick={() => choose(i)} onFocus={() => choose(i)}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault()
                  choose(i)
                }
              }}>
              <path className="mxc-leader" d={`M${x},${y} L${tx - sign * 13},${ty} H${tx}`} />
              <circle fill="transparent" cx={x} cy={y} r="8" />
              <circle className="mxc-ring" cx={x} cy={y} r="9" />
              <circle className="mxc-dot" cx={x} cy={y} r="3.3" />
              <text x={tx + sign * 5} y={ty + 5} textAnchor={sign > 0 ? 'start' : 'end'}>{name}</text>
              <rect x={sign > 0 ? tx - 3 : Math.max(0, tx - 139)} y={ty - 19}
                width={sign > 0 ? 142 : Math.min(142, tx + 3)} height="38" fill="transparent" />
            </g>
          )
        })}
      </svg>
    </div>
  )
})

const TravelMap = memo(function TravelMap({ time }) {
  const travel = 1 - fade(time, 3.58, 4.08) - fade(time, 6.72, 7.14)
  const atlas = Math.max(0, Math.min(1, (time - 4.83) / 1.18))
  return (
    <div className="mxc-forest" style={{
      ...exposure(fade(time, 3.58, 3.92) * (1 - fade(time, 6.95, 7.14))),
      '--paper-travel': travel,
      '--unfold': fade(time, 4.55, 5.18),
    }}>
      <img className="mxc-waterfall" src="/passage/web/waterfall.webp" alt="" decoding="async" />
      <div className="mxc-sheet" aria-hidden="true" />
      <div className="mxc-print mxc-sunset">
        <img src="/passage/web/sunset.webp" alt="Sunset by the river" decoding="async" />
      </div>
      <div className="mxc-print mxc-swimmers">
        <img src="/passage/web/swimmers.webp" alt="Swimmers floating in the canyon" decoding="async" />
      </div>
      <div className="mxc-mission" style={exposure(1 - fade(time, 4.55, 4.85))}>
        <p>
          We started <span className="overhead-headline-highlight" style={{ '--swipe': fade(time, 3.98, 4.38) }}>Mochileros x Colombia</span> to help communities affected by the war build their own tourism businesses, protect their surroundings and earn a living from welcoming travelers.
        </p>
        <p>We wanted Colombians to see these places, and the people who lived there, differently.</p>
      </div>
      <Colombia progress={atlas} />
    </div>
  )
})

const LastPrint = memo(function LastPrint({ time }) {
  const enter = fade(time, 12.51, 13.21)
  const leave = fade(time, 13.59, 14.34)
  return (
    <figure className="mxc-print mxc-visit" style={{
      ...exposure(fade(time, 12.51, 12.75) * (1 - fade(time, 14.14, 14.34))),
      '--drift': enter + leave - 1,
    }}>
      <img src="/passage/web/visit.webp" alt="Two kids doing my hair by the painted wall" decoding="async" />
      <figcaption>In good hands.</figcaption>
    </figure>
  )
})

// The arrow goes to the next readable frame, even when visitors stop mid-dissolve.
const stops = [
  [.78, 1.14, 'Mochileros x Colombia'], [1.25, 1.49, 'Backpacking in Colombia'],
  [1.92, 2.42, 'Rafting'], [2.95, 3.46, 'Quibdó market'],
  [4.18, 4.44, 'Why we started Mochileros'], [5.88, 6.15, 'Explore the map'],
  [7.22, 7.46, 'Beadwork'], [8.26, 8.52, 'Murals'], [9.24, 9.48, 'Dancing'],
  [10.19, 10.39, 'Pacific coast'], [11.12, 11.24, 'Whale watching in Nuquí'],
  [11.43, 11.54, 'Our first year'],
  [11.95, 12.33, 'Tourism medal'], [13.15, 13.4, 'In good hands'], [14.45, 14.85, 'Los Flamencos'],
]

export default function Mochileros({ time, onAdvance }) {
  const between = (a, b, c, d) => exposure(fade(time, a, b) * (1 - fade(time, c, d)))
  const next = stops.find(([until]) => time < until)
  const cue = fade(time, -.43, -.22)
  const onPaper = time >= 4.04 && time < 6.78

  return (
    <div className={onPaper ? 'mxc mxc--paper' : 'mxc'} aria-label="Mochileros x Colombia" role="region">
      <div className="mxc-raft" style={between(1.96, 2.15, 2.51, 2.72)}>
        <p>Back then, backpacking around Colombia sounded like a pretty crazy idea.</p>
      </div>
      <div className="mxc-market" style={between(2.96, 3.11, 3.5, 3.69)}>
        <p>We knew these places from the news. <span>Mostly for the wrong reasons.</span></p>
      </div>
      {time >= 1.64 && <TravelMap time={Math.min(7.14, Math.max(3.58, time))} />}
      <div className="mxc-nuqui" style={between(10.96, 11.12, 11.29, 11.36)}>
        <h2>Nuquí</h2>
        <p>Local guides take travelers out to see humpback whales and show them why this stretch of the Pacific is worth protecting.</p>
      </div>
      <div className="mxc-year" style={between(11.36, 11.44, 11.62, 11.8)}>
        <p>In our first year, five communities welcomed <span>200 travelers.</span></p>
      </div>
      <div className="mxc-medal" style={between(11.93, 12.13, 12.47, 12.73)}>
        <p>In 2022, the Colombian government awarded us a national medal for our work in community tourism.</p>
      </div>
      {time >= 10 && <LastPrint time={Math.min(14.34, Math.max(12.51, time))} />}
      <div className="mxc-camp" style={exposure(fade(time, 14.12, 14.49))}>
        <a href="https://mochileros.co" target="_blank" rel="noopener noreferrer">
          Visit Mochileros x Colombia ↗
        </a>
        <small>
          Los Flamencos, La Guajira<br />
          Photo by <a href="https://www.instagram.com/juampabloguevara/" target="_blank" rel="noopener noreferrer"
            aria-label="Juan Pablo “El profe” Guevara on Instagram">Juan Pablo “El profe” Guevara</a>
        </small>
      </div>
      {next && cue > 0 && (
        <button type="button" className="mxc-advance" aria-label={'Continue to ' + next[2]}
          style={{ opacity: cue * (1 - fade(time, 14.14, 14.45)) }} onClick={() => onAdvance(next[1])}>
          {time < .23 && (
            <span className="mxc-invite" style={{ opacity: 1 - fade(time, .02, .23) }}>
              <span>Another side of me</span>
              The NGO I started in Colombia
            </span>
          )}
          <span className="about-scroll-arrow" aria-hidden="true">↓</span>
        </button>
      )}
    </div>
  )
}
