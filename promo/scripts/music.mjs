// Writes public/music.wav: an original pad that changes chord at each scene, with a
// soft piano note on every cut. Run: node scripts/music.mjs
import { writeFileSync } from "node:fs"

const RATE = 44100
const FPS = 30
// Scene starts in frames, as Promo.tsx plays them (each cut is mid-fade).
const CUTS = [0, 84, 267, 402, 555, 699, 804]
const LENGTH = 936 / FPS
const n = Math.ceil(LENGTH * RATE)
const hz = (m) => 440 * 2 ** ((m - 69) / 12)

// One chord per scene, in D major: Dmaj9, Bm9, Gmaj9, Em9, Gmaj7, Asus, Dmaj9.
const CHORDS = [
  [38, 50, 57, 61, 64, 66],
  [35, 50, 54, 57, 61, 62],
  [31, 50, 54, 57, 59, 62],
  [28, 50, 55, 59, 62, 66],
  [31, 50, 54, 59, 62, 66],
  [33, 52, 57, 59, 62, 64],
  [38, 50, 57, 61, 64, 69],
]
const starts = CUTS.map((f) => f / FPS)

const L = new Float32Array(n)
const R = new Float32Array(n)

// Pad: three detuned soft voices per note, each chord swelling in over the last.
starts.forEach((start, c) => {
  const end = (starts[c + 1] ?? LENGTH) + 1.2
  CHORDS[c].forEach((m, k) => {
    const bass = k === 0
    const gain = bass ? 0.11 : 0.045
    for (const [detune, pan] of [[-0.06, 0.25], [0, 0.5], [0.07, 0.75]]) {
      const f = hz(m + detune)
      const phase = Math.random() * 6.28
      for (let i = Math.floor(start * RATE); i < Math.min(n, end * RATE); i++) {
        const t = i / RATE
        const env =
          Math.min(1, (t - start) / 1.1) * Math.min(1, Math.max(0, (end - t) / 1.2))
        const w = 2 * Math.PI * f * t + phase
        // Mostly sine, a little triangle-ish overtone for warmth.
        const v = (Math.sin(w) + 0.18 * Math.sin(2 * w) + 0.06 * Math.sin(3 * w)) * env * gain
        L[i] += v * (1 - pan)
        R[i] += v * pan
      }
    }
  })
})

// A soft piano note on each cut, rising through the chord.
starts.forEach((start, c) => {
  const notes = CHORDS[c].slice(-3).map((m) => m + 12)
  notes.forEach((m, k) => {
    const at = start + k * 0.16
    const f = hz(m)
    for (let i = Math.floor(at * RATE); i < Math.min(n, (at + 3.5) * RATE); i++) {
      const t = i / RATE - at
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 1.6)
      let v = 0
      for (let h = 1; h <= 5; h++) v += Math.sin(2 * Math.PI * f * h * t) * Math.exp(-t * h * 0.9) / h ** 1.6
      v *= env * 0.075
      L[i] += v * (0.6 - k * 0.1)
      R[i] += v * (0.4 + k * 0.1)
    }
  })
})

// A quiet ticking pulse from the press onwards, so it doesn't feel static.
const BEAT = 60 / 96 / 2
let noise = 0
for (let i = Math.floor(starts[1] * RATE); i < n; i++) {
  const t = i / RATE
  const since = (t - starts[1]) % BEAT
  noise = 0.6 * noise + 0.4 * (Math.random() * 2 - 1)
  const hi = (Math.random() * 2 - 1) - noise
  const v = hi * Math.exp(-since * 70) * 0.012 * Math.min(1, (t - starts[1]) / 2)
  L[i] += v * 0.7
  R[i] += v
}

// Room: a few feedback delays per side.
for (const [ch, lens] of [[L, [1557, 1617, 1491, 1422]], [R, [1580, 1640, 1514, 1445]]]) {
  const dry = Float32Array.from(ch)
  for (const d of lens) {
    const buf = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      buf[i] = dry[i] + (i >= d ? buf[i - d] * 0.72 : 0)
      ch[i] += (i >= d ? buf[i - d] : 0) * 0.06
    }
  }
}

// Fade in and out, then level to a safe peak.
let peak = 0
for (let i = 0; i < n; i++) {
  const t = i / RATE
  const fade = Math.min(1, t / 1.5) * Math.min(1, (LENGTH - t) / 3)
  L[i] *= fade
  R[i] *= fade
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]))
}
const scale = 0.7 / peak

const data = Buffer.alloc(n * 4)
for (let i = 0; i < n; i++) {
  data.writeInt16LE(Math.round(Math.tanh(L[i] * scale) * 32767), i * 4)
  data.writeInt16LE(Math.round(Math.tanh(R[i] * scale) * 32767), i * 4 + 2)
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
console.log("music.wav", LENGTH.toFixed(1) + "s", "peak scale", scale.toFixed(2))
