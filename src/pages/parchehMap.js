// Runs the scenes of the "How multiple agents build one project" map.
// `settle(i)` shows how scene i ends. `play(i)` starts from the end of the scene before it.

class Stopped extends Error {}

// Where things move in each drawing. `route` runs from Cata's Parcheh, through the server, to Tales's.
const layouts = {
  wide: {
    route: [[266, 168], [454, 168]],
    cataSees: { idle: [118, 98], first: [58, 60], second: [52, 98] },
    talesSees: { idle: [104, 130], header: [42, 34] },
    found: 'found the hearts',
  },
  phone: {
    route: [[148, 316], [148, 354], [202, 354], [202, 316]],
    cataSees: { idle: [92, 48], first: [10, 29], second: [8, 52] },
    talesSees: { idle: [70, 68], header: [6, 12] },
    found: 'found hearts',
  },
}

function pointAlong(route, done) {
  const lengths = route.slice(1).map(([x, y], i) => Math.hypot(x - route[i][0], y - route[i][1]))
  let left = done * lengths.reduce((a, b) => a + b)
  let i = 0
  while (i < lengths.length - 1 && left > lengths[i]) left -= lengths[i++]
  const [x, y] = route[i]
  const [toX, toY] = route[i + 1]
  const share = Math.min(1, left / lengths[i])
  return [x + (toX - x) * share, y + (toY - y) * share]
}

const START_ROOM = ['“Start a room with our', 'trail app”']
const JOIN = ['“Join this project”']
const HEARTS = ['“Let me save hikes', 'with a heart”']
const BUTTON = ['“Add a button to see my', 'saved hikes”']

export default function createMap(root, layoutName, onStatus, onProgress, onWait) {
  const { route, cataSees, talesSees, found } = layouts[layoutName]
  const part = (name) => root.querySelector(`[data-part="${name}"]`)
  const toggle = (name, on = true) => part(name).classList.toggle('on', on)
  const text = (name, value = '') => { part(name).textContent = value }

  let token = 0
  let paused = false
  let visible = true
  let measuring = false // adds up how long a scene lasts without playing it
  let elapsed = 0
  let length = 1

  function status(value) {
    root.classList.toggle('is-paused', value === 'paused')
    onStatus(value)
  }

  // Calls `step` with 0..1 over `ms`. Time stands still while paused or off screen.
  function tween(ms, id, step) {
    if (measuring) {
      elapsed += ms
      return Promise.resolve()
    }
    const before = elapsed
    return new Promise((resolve, reject) => {
      let spent = 0
      let last
      requestAnimationFrame(function tick(now) {
        if (id !== token) return reject(new Stopped())
        if (last !== undefined && !paused && visible) spent += Math.min(now - last, 100)
        last = now
        const done = Math.min(1, spent / ms)
        step?.(done)
        elapsed = before + ms * done
        onProgress(Math.min(1, elapsed / length))
        return done < 1 ? requestAnimationFrame(tick) : resolve()
      })
    })
  }

  function say(pc, [first = '', second = ''] = []) {
    text(`line-${pc}0`, first)
    text(`line-${pc}1`, second)
  }

  function canvas(pc, version) {
    part(`canvas-${pc}`).setAttribute('class', `pa-canvas v${version}`)
    part(`git-${pc}`)?.querySelectorAll('circle').forEach((dot, i) => dot.classList.toggle('on', i < version))
  }

  function changes(count) {
    for (let i = 0; i < 3; i++) toggle(`change-${i}`, i < count)
    toggle('change-group', count > 1)
  }

  function tool(pc, name) {
    toggle(`tool-${pc}`, Boolean(name))
    if (name) part(`tool-${pc}`).querySelector('text').textContent = name
  }

  // The cursor drawn on `pc` belongs to the person on the other PC.
  function cursor(pc, [x, y], doing) {
    const el = part(`cursor-${pc}`)
    const label = el.querySelector('text')
    label.textContent = doing || (pc === 'c' ? 'Tales' : 'Cata')
    const width = label.getComputedTextLength() + (doing ? 24 : 12)
    el.querySelector('rect').setAttribute('width', width)
    el.querySelector('.pa-pulse').setAttribute('cx', width)
    el.style.transform = `translate(${x}px, ${y}px)`
    el.classList.add('on')
    el.classList.toggle('busy', Boolean(doing))
  }

  function idleCursors() {
    cursor('c', cataSees.idle)
    cursor('t', talesSees.idle)
  }

  // The state once `count` scenes have finished.
  function state(count) {
    say('c', count === 0 ? [] : count < 5 ? START_ROOM : BUTTON)
    say('t', count < 2 ? [] : count === 2 ? JOIN : HEARTS)
    for (const pc of 'ct') {
      text(`doing-${pc}`)
      tool(pc)
      toggle(`agent-${pc}`, false)
      toggle(`helper-${pc}`, false)
    }
    text('helper-text-c', count > 0 ? 'Connected' : '')
    text('helper-text-t', count > 1 ? 'Connected' : '')
    toggle('socket-c', count > 0)
    toggle('socket-t', count > 1)
    toggle('server', count > 0)
    toggle('link', count > 0)
    canvas('c', [0, 1, 1, 2, 2, 3][count])
    canvas('t', [0, 0, 1, 1, 2, 3][count])
    changes([0, 1, 1, 2, 2, 3][count])
    part('message').style.opacity = 0
    if (count > 1) idleCursors()
    else for (const pc of 'ct') toggle(`cursor-${pc}`, false)
  }

  async function type(pc, lines, id) {
    toggle(`agent-${pc}`)
    const whole = lines.join('\n')
    await tween(whole.length * 24, id, (done) => say(pc, whole.slice(0, Math.ceil(done * whole.length)).split('\n')))
    await tween(300, id)
  }

  async function call(pc, name, id) {
    tool(pc, name)
    toggle(`helper-${pc}`)
    await tween(750, id)
  }

  async function send(from, label, id) {
    const message = part('message')
    message.querySelector('text').textContent = label
    message.dataset.from = from
    message.style.opacity = 1
    await tween(1400, id, (done) => {
      const eased = done < 0.5 ? 2 * done * done : 1 - (2 - 2 * done) ** 2 / 2
      message.setAttribute('transform', `translate(${pointAlong(route, from === 'c' ? eased : 1 - eased)})`)
    })
    message.style.opacity = 0
  }

  const scenes = [
    async (id) => {
      await type('c', START_ROOM, id)
      await call('c', 'start_room', id)
      text('helper-text-c', 'Saving the project')
      await tween(450, id)
      canvas('c', 1)
      await tween(700, id)
      text('helper-text-c', 'Connected')
      toggle('socket-c')
      toggle('server')
      await tween(600, id)
      toggle('link')
      changes(1)
    },
    async (id) => {
      await type('t', JOIN, id)
      await call('t', 'join_room', id)
      toggle('socket-t')
      text('helper-text-t', 'Asking to join')
      await tween(700, id)
      text('helper-text-c', 'Letting Tales in')
      toggle('helper-c')
      await tween(500, id)
      await send('c', 'project', id)
      text('helper-text-t', 'Connected')
      canvas('t', 1)
      await tween(500, id)
      idleCursors()
    },
    async (id) => {
      await type('t', HEARTS, id)
      await call('t', 'read_room', id)
      text('doing-t', 'writing…')
      tool('t')
      toggle('helper-t', false)
      cursor('c', cataSees.first)
      await tween(900, id)
      cursor('c', cataSees.first, 'Tales · adding hearts')
      await tween(900, id)
      cursor('c', cataSees.second, 'Tales · adding hearts')
      await tween(1200, id)
      text('doing-t')
      await call('t', 'publish_changes', id)
      await send('t', 'edit', id)
      toggle('helper-c')
      text('helper-text-c', 'Checking the edit')
      await tween(800, id)
      text('helper-text-c', 'Saved')
      canvas('c', 2)
      cursor('c', cataSees.idle)
      await tween(700, id)
      changes(2)
    },
    async (id) => {
      toggle('helper-c')
      text('helper-text-c', 'Announcing the update')
      await tween(700, id)
      await send('c', 'new version', id)
      toggle('helper-t')
      text('helper-text-t', 'Bringing it in')
      await tween(700, id)
      canvas('t', 2)
      text('helper-text-t', 'Up to date')
    },
    async (id) => {
      await type('c', BUTTON, id)
      await call('c', 'read_room', id)
      text('doing-c', found)
      tool('c')
      cursor('t', talesSees.header)
      await tween(900, id)
      cursor('t', talesSees.header, 'Cata · adding a button')
      await tween(1600, id)
      text('doing-c')
      await call('c', 'publish_changes', id)
      text('helper-text-c', 'Saved')
      canvas('c', 3)
      await tween(500, id)
      changes(3)
      await tween(400, id)
      await send('c', 'new version', id)
      toggle('helper-t')
      text('helper-text-t', 'Bringing it in')
      await tween(500, id)
      canvas('t', 3)
      text('helper-text-t', 'Up to date')
      cursor('t', talesSees.idle)
    },
  ]

  async function run(i, id) {
    state(i)
    await tween(400, id)
    await scenes[i](id)
  }

  // Goes through every scene before the first paint, so the progress lines know each length.
  async function measure() {
    const lengths = []
    measuring = true
    for (let i = 0; i < scenes.length; i++) {
      elapsed = 0
      await run(i)
      lengths.push(elapsed)
    }
    measuring = false
    state(0)
    return lengths
  }
  const lengths = measure()

  return {
    // Resolves to true if the scene reached its end.
    async play(i) {
      const id = ++token
      length = (await lengths)[i]
      if (id !== token) return false
      elapsed = 0
      paused = false
      status('playing')
      try {
        await run(i, id)
        if (i < scenes.length - 1) await tween(4000, id, onWait) // time to finish reading
        status('done')
        return true
      } catch (error) {
        if (error instanceof Stopped) return false
        throw error
      }
    },
    async settle(i) {
      const id = ++token
      await lengths
      if (id !== token) return
      paused = false
      state(i + 1)
      onProgress(1)
      status('done')
    },
    pause(value) {
      paused = value
      status(value ? 'paused' : 'playing')
    },
    show(value) { visible = value },
    stop() { token++ },
  }
}
