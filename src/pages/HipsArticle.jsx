import { useId, useState } from 'react'
import worldCup from '../constants/hipsWorldCup.json'
import './HipsArticle.css'

const colors = { spain: '#a9212d', argentina: '#285f9e', donor: '#6e6a61' }
const countries = ['spain', 'argentina']
const metrics = ['happiness', 'sadness']
const labels = { spain: 'Spain', argentina: 'Argentina', happiness: 'Happiness', sadness: 'Sadness' }
const results = { spain: 'won', argentina: 'lost' }
const days = Array.from({ length: 11 }, (_, index) => index - 5)
const observedScale = { min: -7.25, max: 5.45, ticks: [-6, -4, -2, 0, 2, 4] }

function signed(value) {
  if (value < 0) return `−${Math.abs(value)}`
  return value > 0 ? `+${value}` : '0'
}

function comparisonScale(comparison) {
  const values = countries.flatMap((country) => Object.values(comparison[country]).flat())
  const low = Math.min(...values)
  const high = Math.max(...values)
  const step = high - low > 0.11 ? 0.04 : 0.02
  const first = Math.floor(low / step)
  const last = Math.ceil(high / step)
  return {
    min: first * step,
    max: last * step,
    ticks: Array.from({ length: last - first + 1 }, (_, index) => (first + index) * step),
    raw: true,
  }
}

function LegendItem({ color, dashed, children }) {
  return (
    <li>
      <span className={dashed ? 'hips-key hips-key--dashed' : 'hips-key'} style={{ color }} aria-hidden="true" />
      {children}
    </li>
  )
}

function MoodChart({ title, series, scale, directLabels = false, legend }) {
  const titleId = useId()
  const descriptionId = useId()
  const left = directLabels ? 35 : 48
  const right = directLabels ? 321 : 390
  const top = 19
  const bottom = 209
  const x = (day) => left + (day + 5) / 10 * (right - left)
  const y = (value) => bottom - (value - scale.min) / (scale.max - scale.min) * (bottom - top)
  const format = scale.raw ? (value) => value.toFixed(2) : signed

  return (
    <div className="hips-chart">
      <h3 id={titleId}>{title}</h3>
      {legend}
      <svg viewBox="0 0 406 250" role="img" aria-labelledby={titleId} aria-describedby={descriptionId}>
        <desc id={descriptionId}>{series.map(({ name, result, values }) => (
          `${result ? `${name} ${result}` : name}, day minus five through day plus five: ${values.map((value) => value.toFixed(3)).join(', ')}`
        )).join('. ')}.</desc>
        <rect className="hips-post-window" x={x(0)} y={top} width={right - x(0)} height={bottom - top} />
        {scale.ticks.map((tick) => (
          <g key={tick}>
            <line className={tick === 0 ? 'hips-axis' : 'hips-gridline'} x1={left} x2={right} y1={y(tick)} y2={y(tick)} />
            <text x={left - 9} y={y(tick)} textAnchor="end" dominantBaseline="middle">{format(tick)}</text>
          </g>
        ))}
        <line className="hips-final-line" x1={x(0)} x2={x(0)} y1={top} y2={bottom} />
        {days.map((day) => (
          <text
            key={day}
            className={day === 0 ? 'hips-final-tick' : Math.abs(day) % 2 === 1 && Math.abs(day) !== 5 ? 'hips-extra-tick' : undefined}
            x={x(day)}
            y={bottom + 22}
            textAnchor="middle"
          >
            {day === 0 ? '19 Jul' : signed(day)}
          </text>
        ))}
        {series.map(({ name, values, color, dashed, dots, result }) => (
          <g key={name}>
            <polyline
              className="hips-series"
              points={values.map((value, index) => `${x(days[index])},${y(value)}`).join(' ')}
              stroke={color}
              strokeWidth={dots ? 2.5 : 1.7}
              strokeDasharray={dashed ? '5 4' : undefined}
            />
            {dots && values.map((value, index) => (
              <circle key={days[index]} cx={x(days[index])} cy={y(value)} r={3.3} fill={color} className="hips-point" />
            ))}
            {directLabels && (
              <text className="hips-line-label" x={right + 8} y={y(values.at(-1)) - 2} style={{ fill: color }}>
                {name}
                <tspan x={right + 8} dy="15" className="hips-line-result">{result}</tspan>
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}

function WorldCupCharts() {
  const [view, setView] = useState('trends')
  const [metric, setMetric] = useState('happiness')
  const isComparison = view === 'comparison'
  const comparison = worldCup.synthetic[metric]
  const scale = isComparison ? comparisonScale(comparison) : observedScale

  return (
    <figure className="hips-figure">
      <div className="hips-figure-head">
        <h2 className="pd-section-heading">Spain and Argentina around the final</h2>
        <div className="hips-chart-controls" role="group" aria-label="Chart view">
          <button type="button" aria-pressed={!isComparison} onClick={() => setView('trends')}>Listening trends</button>
          <button type="button" aria-pressed={isComparison} onClick={() => setView('comparison')}>Synthetic control</button>
        </div>
      </div>

      {isComparison && (
        <div className="hips-metric-controls" role="group" aria-label="Emotion index">
          {metrics.map((key) => (
            <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)}>
              {labels[key]}
            </button>
          ))}
        </div>
      )}
      <p className="hips-axis-label">{isComparison ? `${labels[metric]} score` : 'Standard deviations from each country’s pre-final average'}</p>
      <div className="hips-chart-grid">
        {isComparison ? countries.map((country) => (
          <MoodChart
            key={country}
            title={`${labels[country]} ${results[country]}`}
            scale={scale}
            legend={(
              <ul className="hips-legend" aria-label={`${labels[country]} chart key`}>
                <LegendItem color={colors[country]}>Observed</LegendItem>
                <LegendItem color={colors[country]} dashed>Synthetic control</LegendItem>
                <LegendItem color={colors.donor}>Donor pool average</LegendItem>
              </ul>
            )}
            series={[
              { name: 'Donor pool average', values: comparison[country].donorMean, color: colors.donor },
              { name: `Synthetic ${labels[country]}`, values: comparison[country].synthetic, color: colors[country], dashed: true },
              { name: labels[country], values: comparison[country].observed, color: colors[country], dots: true },
            ]}
          />
        )) : metrics.map((key) => (
          <MoodChart
            key={key}
            title={`${labels[key]} index`}
            scale={scale}
            directLabels
            series={countries.map((country) => ({
              name: labels[country], result: results[country], values: worldCup.observed[key][country], color: colors[country], dots: true,
            }))}
          />
        ))}
      </div>
      <p className="hips-axis-label hips-axis-label--x">Days from the final</p>
      <figcaption className="pd-inline-caption">
        {isComparison
          ? `The dashed lines use ${worldCup.donorCount} other countries to estimate how each finalist’s index might have moved. The comparison is fitted on the two weeks before the final.`
          : 'Happiness and sadness scores in the five days before and after the final. Each index is measured against its own average in the 28 days before the match.'}
      </figcaption>
    </figure>
  )
}

export default function HipsArticle() {
  return (
    <div className="hips-story">
      <WorldCupCharts />
      <p className="pd-paragraph">
        It was also cool to see that, judging by their music, Spain’s euphoria seemed to last more than a month!!!
        And my Argentinian friends seemed to forget what happened after around 4 days.
      </p>
      <p className="pd-paragraph">
        In economics, we use monthly surveys to measure how people feel about the economy and what they expect next.
        By the time the numbers come out, we’re already looking back. <strong>With music, we can nowcast how people feel.</strong>
        {' '}I’m building a daily emotion index by country based on what people listen to.
      </p>
    </div>
  )
}
