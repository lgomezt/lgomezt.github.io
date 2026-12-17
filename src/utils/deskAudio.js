/**
 * Zero-dependency Web Audio API procedural Foley & spatial transition sound engine.
 * Crafts tactile physical sounds for every desk interaction and scene transition:
 * - Mechanical lamp switch clicks & articulated tension-spring ticks
 * - Ceramic mug pickup, hard-desk porcelain clink vs. muffled paper-stack thud
 * - Multi-sheet stereo paper cascade & stack-align taps
 * - Botanical breeze + wooden Colombian marimba de chonta portal harmonics
 * - Cardboard vinyl sleeve slide, platter drop, and analog stylus dust crackle
 * - Subtle editorial keystroke ticks for "Hi, I'm Lucas"
 */

class DeskAudioEngine {
  constructor() {
    this.ctx = null
    this.muted = false
  }

  init() {
    if (this.muted) return null
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (AudioCtx) {
        this.ctx = new AudioCtx()
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  /** Only play passive/ambient sounds (like auto-typing on mount) if AudioContext is already running */
  getRunningCtx() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null
    return this.ctx
  }

  setMuted(muted) {
    this.muted = muted
  }

  _connectPan(ctx, node, panVal = 0) {
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner()
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, panVal)), ctx.currentTime)
      node.connect(panner)
      panner.connect(ctx.destination)
    } else {
      node.connect(ctx.destination)
    }
  }

  /** Soft tactile editorial keystroke tick */
  playTypeKey(forceInit = false) {
    const ctx = forceInit ? this.init() : this.getRunningCtx()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(750 + Math.random() * 220, now)
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.016)

    gain.gain.setValueAtTime(0.022, now)
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.018)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.02)
  }

  /** Crisp mechanical brass switch click (lamp toggle) */
  playLampSwitch(isOn = true) {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(isOn ? 1520 : 980, now)
    osc.frequency.exponentialRampToValueAtTime(isOn ? 410 : 250, now + 0.04)

    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045)

    osc.connect(gain)
    this._connectPan(ctx, gain, -0.45)
    osc.start(now)
    osc.stop(now + 0.05)
  }

  /** Subtle brass hinge tick while swiveling the red lamp head */
  playLampPivotTick() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(640 + Math.random() * 140, now)
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.018)

    gain.gain.setValueAtTime(0.026, now)
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.02)

    osc.connect(gain)
    this._connectPan(ctx, gain, -0.45)
    osc.start(now)
    osc.stop(now + 0.022)
  }

  /** Metallic tension-spring creak/detent while moving the articulated lamp arms */
  playLampSpringTick() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(340 + Math.random() * 110, now)
    osc.frequency.exponentialRampToValueAtTime(480 + Math.random() * 90, now + 0.025)

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(1100, now)
    filter.Q.setValueAtTime(3.2, now)

    gain.gain.setValueAtTime(0.024, now)
    gain.gain.exponentialRampToValueAtTime(0.0007, now + 0.028)

    osc.connect(filter)
    filter.connect(gain)
    this._connectPan(ctx, gain, -0.5)
    osc.start(now)
    osc.stop(now + 0.03)
  }

  /** Soft ceramic lift when picking up the tinto mug */
  playMugPickup() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(310, now)
    osc.frequency.exponentialRampToValueAtTime(530, now + 0.065)

    gain.gain.setValueAtTime(0.065, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.08)
  }

  /** Warm ceramic-on-desk thud + porcelain ring when setting down the mug on the table */
  playMugDrop(onPaper = false) {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    if (onPaper) {
      // Softer muffled paper-stack thud + crisp paper crinkle!
      const bodyOsc = ctx.createOscillator()
      const bodyGain = ctx.createGain()
      bodyOsc.type = 'sine'
      bodyOsc.frequency.setValueAtTime(125, now)
      bodyOsc.frequency.exponentialRampToValueAtTime(48, now + 0.085)
      bodyGain.gain.setValueAtTime(0.16, now)
      bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095)
      bodyOsc.connect(bodyGain)
      this._connectPan(ctx, bodyGain, -0.35)
      bodyOsc.start(now)
      bodyOsc.stop(now + 0.1)

      this._playFilteredNoise(ctx, now + 0.005, 0.085, 2400, 1.8, 0.055, -0.35)
      return
    }

    // Hard desk body thump
    const bodyOsc = ctx.createOscillator()
    const bodyGain = ctx.createGain()
    bodyOsc.type = 'sine'
    bodyOsc.frequency.setValueAtTime(168, now)
    bodyOsc.frequency.exponentialRampToValueAtTime(62, now + 0.09)
    bodyGain.gain.setValueAtTime(0.2, now)
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
    bodyOsc.connect(bodyGain)
    bodyGain.connect(ctx.destination)
    bodyOsc.start(now)
    bodyOsc.stop(now + 0.11)

    // Ceramic overtone clink
    const rimOsc = ctx.createOscillator()
    const rimGain = ctx.createGain()
    rimOsc.type = 'triangle'
    rimOsc.frequency.setValueAtTime(1840 + Math.random() * 120, now)
    rimOsc.frequency.exponentialRampToValueAtTime(1480, now + 0.08)
    rimGain.gain.setValueAtTime(0.055, now)
    rimGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085)
    rimOsc.connect(rimGain)
    rimGain.connect(ctx.destination)
    rimOsc.start(now)
    rimOsc.stop(now + 0.09)
  }

  _playFilteredNoise(ctx, startTime, duration, freq, q = 1.4, peakGain = 0.06, pan = 0) {
    const bufferSize = Math.max(128, Math.floor(ctx.sampleRate * duration))
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI)
      data[i] = (Math.random() * 2 - 1) * env
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq, startTime)
    filter.frequency.exponentialRampToValueAtTime(freq * 0.72, startTime + duration)
    filter.Q.setValueAtTime(q, startTime)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(peakGain, startTime)
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration)

    noise.connect(filter)
    filter.connect(gain)
    this._connectPan(ctx, gain, pan)
    noise.start(startTime)
  }

  /** Single paper sheet hover/select slide */
  playPaperRustle(intense = false) {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime
    this._playFilteredNoise(
      ctx,
      now,
      intense ? 0.2 : 0.11,
      intense ? 2700 : 3300,
      1.5,
      intense ? 0.09 : 0.045,
      -0.25
    )
  }

  /**
   * SPATIAL TRANSITION 1A: Clicking the Stack of Papers ->
   * Multi-sheet cascade fanning across the white desk + soft manuscript settle taps
   */
  playPaperCascadeOpen() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    // 5 staggered sheets fanning left-to-right across the white desk!
    const offsets = [0.0, 0.075, 0.16, 0.255, 0.36]
    offsets.forEach((dt, i) => {
      const pan = -0.45 + i * 0.22
      const freq = 2300 + i * 260
      this._playFilteredNoise(ctx, now + dt, 0.17, freq, 1.35, 0.075, pan)

      // Subtle paper corner settle tap
      const tap = ctx.createOscillator()
      const tapGain = ctx.createGain()
      tap.type = 'sine'
      tap.frequency.setValueAtTime(210 + i * 22, now + dt + 0.11)
      tap.frequency.exponentialRampToValueAtTime(75, now + dt + 0.15)
      tapGain.gain.setValueAtTime(0.045, now + dt + 0.11)
      tapGain.gain.exponentialRampToValueAtTime(0.0008, now + dt + 0.155)
      tap.connect(tapGain)
      this._connectPan(ctx, tapGain, pan)
      tap.start(now + dt + 0.11)
      tap.stop(now + dt + 0.16)
    })
  }

  /**
   * SPATIAL TRANSITION 1B: Gathering the Papers back into a neat pile on the desk
   * ("shhhk-shhhk + double stack-align tap on table")
   */
  playPaperGatherClose() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    this._playFilteredNoise(ctx, now, 0.16, 2900, 1.4, 0.07, 0.2)
    this._playFilteredNoise(ctx, now + 0.09, 0.15, 2500, 1.4, 0.065, -0.25)

    // Crisp "tap-tap" aligning the bottom edge of the paper stack on the desk!
    ;[0.22, 0.31].forEach((dt, idx) => {
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(idx === 0 ? 175 : 155, now + dt)
      osc.frequency.exponentialRampToValueAtTime(58, now + dt + 0.055)
      g.gain.setValueAtTime(idx === 0 ? 0.11 : 0.14, now + dt)
      g.gain.exponentialRampToValueAtTime(0.001, now + dt + 0.06)
      osc.connect(g)
      this._connectPan(ctx, g, -0.35)
      osc.start(now + dt)
      osc.stop(now + dt + 0.065)
    })
  }

  /**
   * SPATIAL TRANSITION 2A: Clicking the Cattleya Orchid ->
   * Botanical breeze swell + wooden Colombian marimba de chonta chord into Mochileros x Colombia
   */
  playOrchidPortalOpen() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    // Soft leaf & páramo wind shimmer
    this._playFilteredNoise(ctx, now, 0.52, 1150, 0.9, 0.04, 0.35)

    // Warm wooden marimba de chonta harmonic arpeggio (Gmaj9: G4, B4, D5, F#5, A5)
    const notes = [392.0, 493.88, 587.33, 739.99, 880.0]
    notes.forEach((freq, idx) => {
      const t = now + 0.03 + idx * 0.065
      // Fundamental wooden bar
      const osc = ctx.createOscillator()
      // 4th harmonic marimba overtone
      const overtone = ctx.createOscillator()
      const g = ctx.createGain()
      const og = ctx.createGain()

      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      overtone.type = 'triangle'
      overtone.frequency.setValueAtTime(freq * 3.98, t)

      g.gain.setValueAtTime(0.001, t)
      g.gain.linearRampToValueAtTime(0.075, t + 0.012)
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55)

      og.gain.setValueAtTime(0.022, t)
      og.gain.exponentialRampToValueAtTime(0.0005, t + 0.09)

      osc.connect(g)
      overtone.connect(og)
      og.connect(g)
      this._connectPan(ctx, g, 0.15 + idx * 0.08)

      osc.start(t)
      overtone.start(t)
      osc.stop(t + 0.58)
      overtone.stop(t + 0.11)
    })
  }

  /** SPATIAL TRANSITION 2B: Returning from Mochileros x Colombia back to the Desk */
  playOrchidPortalClose() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime
    const notes = [739.99, 587.33, 392.0]
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.055
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, t)
      g.gain.setValueAtTime(0.05, t)
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.32)
      osc.connect(g)
      g.connect(ctx.destination)
      osc.start(t)
      osc.stop(t + 0.34)
    })
  }

  /**
   * SPATIAL TRANSITION 3A: Clicking the Wall Vinyl ->
   * Camera pans up the wall: cardboard sleeve whoosh + stylus needle cue + warm analog vinyl crackle
   */
  playVinylWallOpen() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    // Cardboard jacket slide
    this._playFilteredNoise(ctx, now, 0.26, 1650, 1.1, 0.055, 0.35)

    // Soft stylus drop onto rotating vinyl lead-in groove
    const thump = ctx.createOscillator()
    const tg = ctx.createGain()
    thump.type = 'sine'
    thump.frequency.setValueAtTime(195, now + 0.14)
    thump.frequency.exponentialRampToValueAtTime(52, now + 0.22)
    tg.gain.setValueAtTime(0.12, now + 0.14)
    tg.gain.exponentialRampToValueAtTime(0.001, now + 0.23)
    thump.connect(tg)
    this._connectPan(ctx, tg, 0.3)
    thump.start(now + 0.14)
    thump.stop(now + 0.24)

    // Warm analog vinyl surface dust pops
    ;[0.18, 0.25, 0.34, 0.43, 0.51].forEach((dt) => {
      const pop = ctx.createOscillator()
      const pg = ctx.createGain()
      pop.type = 'square'
      pop.frequency.setValueAtTime(2200 + Math.random() * 1600, now + dt)
      pg.gain.setValueAtTime(0.014 + Math.random() * 0.01, now + dt)
      pg.gain.exponentialRampToValueAtTime(0.0004, now + dt + 0.008)
      pop.connect(pg)
      this._connectPan(ctx, pg, 0.2 + (Math.random() - 0.5) * 0.3)
      pop.start(now + dt)
      pop.stop(now + dt + 0.01)
    })
  }

  /** Swapping a project record out of its sleeve onto the spinning wall platter */
  playVinylCue() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime

    // Crisp paper inner-sleeve pull
    this._playFilteredNoise(ctx, now, 0.15, 2200, 1.3, 0.05, -0.15)

    // Platter lock & stylus cue
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(185, now + 0.09)
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.16)
    gain.gain.setValueAtTime(0.11, now + 0.09)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + 0.09)
    osc.stop(now + 0.175)

    ;[0.13, 0.19, 0.26].forEach((offset) => {
      const popOsc = ctx.createOscillator()
      const popGain = ctx.createGain()
      popOsc.type = 'square'
      popOsc.frequency.setValueAtTime(2400 + Math.random() * 1200, now + offset)
      popGain.gain.setValueAtTime(0.016, now + offset)
      popGain.gain.exponentialRampToValueAtTime(0.0005, now + offset + 0.008)
      popOsc.connect(popGain)
      popGain.connect(ctx.destination)
      popOsc.start(now + offset)
      popOsc.stop(now + offset + 0.01)
    })
  }

  /** Tilting back down from the Wall Vinyl Listening Room to the Desk */
  playVinylWallClose() {
    const ctx = this.init()
    if (!ctx) return
    const now = ctx.currentTime
    this._playFilteredNoise(ctx, now, 0.18, 1400, 1.0, 0.045, 0.15)
  }
}

export const deskAudio = new DeskAudioEngine()
