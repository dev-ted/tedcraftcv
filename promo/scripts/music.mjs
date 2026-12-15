// Writes public/music.wav: an original, upbeat 120 BPM track. Bars are 2 seconds, and
// Promo.tsx times its cuts to land on bar lines. Run: node scripts/music.mjs
import { writeFileSync } from "node:fs"

const RATE = 44100
const BPM = 120
const BEAT = 60 / BPM
const BAR = 4 * BEAT
const LENGTH = 33
const n = Math.ceil(LENGTH * RATE)
const hz = (m) => 440 * 2 ** ((m - 69) / 12)
const L = new Float32Array(n)
const R = new Float32Array(n)
const duck = new Float32Array(n).fill(1)

// Sections, in bars: intro build, groove, breakdown under the privacy lines, groove, outro.
const DROP = 2
const BREAK = [10, 12]
const END = 14
const inGroove = (bar) => bar >= DROP && bar < END && !(bar >= BREAK[0] && bar < BREAK[1])

// A major, bright and a little jazzy: Amaj9, F#m9, Dmaj9, E6/9.
const CHORDS = [
  { root: 45, notes: [61, 64, 68, 71] },
  { root: 42, notes: [61, 64, 66, 69] },
  { root: 38, notes: [61, 64, 66, 69] },
  { root: 40, notes: [61, 64, 66, 68] },
]
const chordAt = (bar) => CHORDS[Math.floor(bar) % 4]

const add = (t0, len, fn, pan = 0.5) => {
  const a = Math.floor(t0 * RATE)
  for (let i = Math.max(0, a); i < Math.min(n, a + len * RATE); i++) {
    const v = fn((i - a) / RATE)
    L[i] += v * (1 - pan)
    R[i] += v * pan
  }
}
const noise = () => Math.random() * 2 - 1

// Layers kept apart so the chords can pump against the kick.
const ML = new Float32Array(n)
const MR = new Float32Array(n)
const addMusic = (t0, len, fn, pan = 0.5) => {
  const a = Math.floor(t0 * RATE)
  for (let i = Math.max(0, a); i < Math.min(n, a + len * RATE); i++) {
    const v = fn((i - a) / RATE)
    ML[i] += v * (1 - pan)
    MR[i] += v * pan
  }
}

const kick = (t0) => {
  add(t0, 0.4, (t) => {
    const f = 45 + 110 * Math.exp(-t * 28)
    const ph = 2 * Math.PI * (45 * t + (110 / 28) * (1 - Math.exp(-t * 28)))
    return Math.sin(ph) * Math.exp(-t * 7) * 0.9 + (t < 0.003 ? noise() * 0.3 : 0) + 0 * f
  })
  const a = Math.floor(t0 * RATE)
  for (let i = a; i < Math.min(n, a + 0.3 * RATE); i++) {
    const t = (i - a) / RATE
    duck[i] = Math.min(duck[i], 1 - 0.55 * Math.exp(-t * 9))
  }
}
const clap = (t0) => {
  let lp = 0
  add(t0, 0.3, (t) => {
    const burst = [0, 0.01, 0.022].reduce((s, d) => s + (t >= d ? Math.exp(-(t - d) * 60) : 0), 0)
    const x = noise()
    lp = 0.7 * lp + 0.3 * x
    return (x - lp) * (burst * 0.35 + Math.exp(-t * 14) * 0.25) * 0.55
  }, 0.55)
}
const hat = (t0, open, level = 1) => {
  let lp = 0
  add(t0, open ? 0.25 : 0.06, (t) => {
    const x = noise()
    lp = 0.5 * lp + 0.5 * x
    return (x - lp) * Math.exp(-t * (open ? 16 : 75)) * 0.16 * level
  }, open ? 0.6 : 0.42)
}
const bass = (t0, m, len = 0.22) => {
  const f = hz(m)
  addMusic(t0, len + 0.05, (t) => {
    const w = 2 * Math.PI * f * t
    const env = Math.min(1, t / 0.005) * (t < len ? 1 : Math.exp(-(t - len) * 60))
    return (Math.sin(w) + 0.35 * Math.sin(2 * w) * Math.exp(-t * 12) + 0.12 * Math.sin(3 * w) * Math.exp(-t * 18)) * env * 0.32
  })
}
const pluck = (t0, notes, level = 1) => {
  notes.forEach((m, k) => {
    for (const d of [-0.08, 0.08]) {
      const f = hz(m + d)
      addMusic(t0, 0.6, (t) => {
        let v = 0
        for (let h = 1; h <= 10; h++) v += Math.sin(2 * Math.PI * f * h * t) / h * Math.exp(-t * (3 + h * 3.2))
        return v * Math.min(1, t / 0.003) * 0.05 * level
      }, d < 0 ? 0.3 + k * 0.05 : 0.7 - k * 0.05)
    }
  })
}
const bell = (t0, m, level = 1) => {
  const f = hz(m)
  addMusic(t0, 0.9, (t) => {
    const env = Math.min(1, t / 0.002)
    return (Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 5) + 0.35 * Math.sin(2 * Math.PI * f * 4 * t) * Math.exp(-t * 16)) * env * 0.16 * level
  }, 0.62)
}
const pad = (t0, len, notes, level) => {
  notes.forEach((m, k) => {
    const f = hz(m)
    const ph = Math.random() * 6
    addMusic(t0, len, (t) => {
      const env = Math.min(1, t / 0.4) * Math.min(1, (len - t) / 0.4)
      return (Math.sin(2 * Math.PI * f * t + ph) + 0.2 * Math.sin(4 * Math.PI * f * t)) * env * 0.035 * level
    }, 0.35 + k * 0.1)
  })
}

// The hook: two bars over the four-chord loop, in A major pentatonic.
const HOOK = [
  [0, 76], [0.75, 73], [1.5, 76], [2, 78], [2.75, 76], [3.5, 73],
  [4, 71], [4.75, 73], [5.5, 76], [6.5, 73], [7, 71],
]

const bars = Math.ceil(LENGTH / BAR)
for (let bar = 0; bar < bars; bar++) {
  const t = bar * BAR
  const chord = chordAt(bar)
  const groove = inGroove(bar)

  // Chords throughout; softer and swelling in the intro and outro.
  if (bar < END) {
    pad(t, BAR + 0.4, chord.notes, groove ? 1 : 1.6)
    const stabs = groove ? [0, 0.75, 1.5, 2.5, 3.25] : [0, 1.5, 2.5]
    for (const s of stabs) pluck(t + s * BEAT, chord.notes, bar < DROP ? 0.5 + bar * 0.3 : 1)
  }

  if (groove) {
    for (let b = 0; b < 4; b++) {
      kick(t + b * BEAT)
      hat(t + (b + 0.5) * BEAT, true)
      for (const s of [0, 0.25, 0.75]) hat(t + (b + s) * BEAT, false, s ? 0.6 : 0.9)
      // Bounce: offbeat root, octave up on the "and" of 2 and 4.
      bass(t + (b + 0.5) * BEAT, chord.root + (b % 2 ? 12 : 0))
    }
    clap(t + BEAT)
    clap(t + 3 * BEAT)
    if (bar >= 6) for (const [at, m] of HOOK) if (at < 4 === (bar % 2 === 0)) bell(t + (at % 4) * BEAT, m)
  } else if (bar < DROP) {
    // Build: hats speed up, then a snare roll into the drop.
    const step = bar === 0 ? 1 : 0.5
    for (let s = 0; s < 4; s += step) hat(t + s * BEAT, false, 0.5 + bar * 0.4)
    if (bar === DROP - 1) for (let s = 2; s < 4; s += 0.125) clap(t + s * BEAT)
  } else if (bar < END) {
    // Breakdown: the hook on its own over the chords, and a roll back in.
    for (const [at, m] of HOOK) if (at < 4 === (bar % 2 === 0)) bell(t + (at % 4) * BEAT, m, 1.1)
    if (bar === BREAK[1] - 1) for (let s = 3; s < 4; s += 0.125) clap(t + s * BEAT)
  } else if (bar === END) {
    // A last hit, then the chord rings out under the logo.
    kick(t)
    pluck(t, chordAt(0).notes.map((m) => m + 12), 1.2)
    bass(t, 45, 1.2)
    pad(t, LENGTH - t, chordAt(0).notes, 2)
    bell(t + 0.5, 76)
    bell(t + 0.75, 81)
  }
}

// Riser into the drop.
let lp = 0
add(0, DROP * BAR, (t) => {
  const x = noise()
  lp = 0.95 * lp + 0.05 * x
  const k = t / (DROP * BAR)
  return (x - lp * (1 - k)) * k ** 3 * 0.12
}, 0.5)

// Pump the chords against the kick, add a little room to them, then mix.
const room = [1229, 1601, 1867].map((d) => ({ d, buf: new Float32Array(n) }))
for (let i = 0; i < n; i++) {
  const l = ML[i] * duck[i]
  const r = MR[i] * duck[i]
  let wet = 0
  for (const { d, buf } of room) {
    buf[i] = (l + r) * 0.5 + (i >= d ? buf[i - d] * 0.55 : 0)
    wet += i >= d ? buf[i - d] : 0
  }
  L[i] += l + wet * 0.05
  R[i] += r + wet * 0.05
}

let peak = 0
for (let i = 0; i < n; i++) {
  const t = i / RATE
  const fade = Math.min(1, t / 0.05) * Math.min(1, (LENGTH - t) / 1.5)
  L[i] *= fade
  R[i] *= fade
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
}
const scale = 1.1 / peak
const data = Buffer.alloc(n * 4)
for (let i = 0; i < n; i++) {
  data.writeInt16LE(Math.round(Math.tanh(L[i] * scale) * 0.92 * 32767), i * 4)
  data.writeInt16LE(Math.round(Math.tanh(R[i] * scale) * 0.92 * 32767), i * 4 + 2)
}
const head = Buffer.alloc(44)
head.write("RIFF", 0)
head.writeUInt32LE(36 + data.length, 4)
head.write("WAVEfmt ", 8)
head.writeUInt32LE(16, 16)
head.writeUInt16LE(1, 20)
head.writeUInt16LE(2, 22)
head.writeUInt32LE(RATE, 24)
head.writeUInt32LE(RATE * 4, 28)
head.writeUInt16LE(4, 32)
head.writeUInt16LE(16, 34)
head.write("data", 36)
head.writeUInt32LE(data.length, 40)
writeFileSync(new URL("../public/music.wav", import.meta.url), Buffer.concat([head, data]))
console.log("music.wav", LENGTH + "s at", BPM, "BPM")
