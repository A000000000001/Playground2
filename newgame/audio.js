// Lightweight procedural Web Audio sound effects.
// No audio files are loaded; every sound is synthesised on demand.

import { MUTE_KEY } from './data.js'

let ctx = null
let master = null
let noiseBuffer = null
let muted = readMuted()

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

function persistMuted() {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0')
  } catch { /* private mode */ }
}

function ensureContext() {
  if (muted) return null
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    return ctx
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
    master = ctx.createGain()
    master.gain.value = 0.52
    master.connect(ctx.destination)
  } catch {
    ctx = null
    return null
  }
  return ctx
}

function getNoise(ac) {
  if (noiseBuffer && noiseBuffer.sampleRate === ac.sampleRate) return noiseBuffer
  const length = Math.floor(ac.sampleRate * 0.5)
  noiseBuffer = ac.createBuffer(1, length, ac.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    last = last * 0.62 + white * 0.38
    data[i] = last
  }
  return noiseBuffer
}

function tone(ac, {
  freq = 440, to = null, type = 'sine', dur = 0.2, gain = 0.08,
  delay = 0, attack = 0.006, filter = null,
}) {
  const start = ac.currentTime + delay
  const osc = ac.createOscillator()
  const env = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(Math.max(20, freq), start)
  if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + dur)
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  let node = osc
  if (filter) {
    const biquad = ac.createBiquadFilter()
    biquad.type = filter.type || 'bandpass'
    biquad.frequency.value = filter.freq || 1200
    biquad.Q.value = filter.q || 0.8
    node.connect(biquad)
    node = biquad
  }
  node.connect(env)
  env.connect(master)
  osc.start(start)
  osc.stop(start + dur + 0.04)
}

function noise(ac, {
  dur = 0.2, gain = 0.07, delay = 0, freq = 1200, to = 400,
  q = 0.7, type = 'bandpass',
}) {
  const start = ac.currentTime + delay
  const src = ac.createBufferSource()
  src.buffer = getNoise(ac)
  src.loop = true
  const filter = ac.createBiquadFilter()
  filter.type = type
  filter.frequency.setValueAtTime(Math.max(80, freq), start)
  filter.frequency.exponentialRampToValueAtTime(Math.max(80, to), start + dur)
  filter.Q.value = q
  const env = ac.createGain()
  env.gain.setValueAtTime(0.0001, start)
  env.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.012)
  env.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  src.connect(filter)
  filter.connect(env)
  env.connect(master)
  src.start(start)
  src.stop(start + dur + 0.04)
}

export function isMuted() {
  return muted
}

export function toggleMuted() {
  muted = !muted
  persistMuted()
  if (!muted) {
    const ac = ensureContext()
    if (ac) playSfx('shrine')
  }
  return muted
}

export function playSfx(name) {
  const ac = ensureContext()
  if (!ac) return
  switch (name) {
    case 'slash':
      noise(ac, { dur: 0.13, gain: 0.045, freq: 2600, to: 700, q: 0.5 })
      tone(ac, { freq: 880, to: 420, type: 'triangle', dur: 0.09, gain: 0.025 })
      break
    case 'slash3':
      noise(ac, { dur: 0.22, gain: 0.08, freq: 3200, to: 520, q: 0.4 })
      tone(ac, { freq: 620, to: 240, type: 'sawtooth', dur: 0.18, gain: 0.04 })
      tone(ac, { freq: 1480, to: 640, type: 'sine', dur: 0.22, gain: 0.035, delay: 0.02 })
      break
    case 'dash':
      noise(ac, { dur: 0.24, gain: 0.07, freq: 380, to: 2400, q: 0.6 })
      tone(ac, { freq: 220, to: 520, type: 'sine', dur: 0.18, gain: 0.025 })
      break
    case 'shrine':
      tone(ac, { freq: 784, type: 'sine', dur: 0.9, gain: 0.05 })
      tone(ac, { freq: 1174, type: 'sine', dur: 1.1, gain: 0.035, delay: 0.08 })
      tone(ac, { freq: 1568, type: 'sine', dur: 0.8, gain: 0.02, delay: 0.16 })
      break
    case 'gather':
      tone(ac, { freq: 620, type: 'triangle', dur: 0.12, gain: 0.04 })
      tone(ac, { freq: 930, type: 'sine', dur: 0.18, gain: 0.03, delay: 0.06 })
      break
    case 'breakthrough':
      tone(ac, { freq: 110, to: 220, type: 'sine', dur: 1.4, gain: 0.09 })
      tone(ac, { freq: 330, to: 660, type: 'triangle', dur: 1.1, gain: 0.05, delay: 0.05 })
      tone(ac, { freq: 660, to: 1320, type: 'sine', dur: 0.9, gain: 0.035, delay: 0.14 })
      noise(ac, { dur: 0.9, gain: 0.05, freq: 220, to: 90, q: 0.3, type: 'lowpass' })
      break
    case 'shieldBreak':
      tone(ac, { freq: 1200, to: 260, type: 'triangle', dur: 0.4, gain: 0.07 })
      tone(ac, { freq: 180, to: 80, type: 'square', dur: 0.34, gain: 0.05 })
      noise(ac, { dur: 0.34, gain: 0.06, freq: 4200, to: 800, q: 0.5 })
      break
    case 'hit':
      tone(ac, { freq: 160, to: 70, type: 'square', dur: 0.09, gain: 0.035 })
      noise(ac, { dur: 0.08, gain: 0.03, freq: 1800, to: 600, q: 0.5 })
      break
    case 'hurt':
      tone(ac, { freq: 190, to: 92, type: 'sawtooth', dur: 0.22, gain: 0.05 })
      noise(ac, { dur: 0.2, gain: 0.035, freq: 700, to: 220, q: 0.4 })
      break
    case 'art':
      noise(ac, { dur: 0.36, gain: 0.06, freq: 700, to: 2800, q: 0.5 })
      tone(ac, { freq: 390, to: 980, type: 'sine', dur: 0.32, gain: 0.035 })
      break
    case 'victory':
      [523, 659, 784, 1047, 1319].forEach((freq, i) => {
        tone(ac, { freq, type: 'sine', dur: 1.1, gain: 0.05, delay: i * 0.13 })
      })
      tone(ac, { freq: 130, to: 260, type: 'triangle', dur: 1.8, gain: 0.06 })
      break
    case 'click':
      tone(ac, { freq: 620, type: 'square', dur: 0.05, gain: 0.02 })
      break
    default:
      break
  }
}
