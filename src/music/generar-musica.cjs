/* Pista original de cumbia navideña. Ejecuta node src/music/generar-musica.cjs */
const fs = require('node:fs');
const path = require('node:path');
const rate = 32000, beat = 60 / 108, bars = 16;
const length = Math.round(bars * 4 * beat * rate);
const left = new Float32Array(length), right = new Float32Array(length);
const tau = Math.PI * 2;
let seed = 17391;
function noise() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2147483648 - 1; }
function hz(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
function mix(at, seconds, pan, voice) {
  const start = Math.round(at * rate), count = Math.round(seconds * rate);
  const l = Math.sqrt((1 - pan) / 2), r = Math.sqrt((1 + pan) / 2);
  for (let n = 0; n < count; n++) {
    const i = ((start + n) % length + length) % length, v = voice(n / rate);
    left[i] += v * l; right[i] += v * r;
  }
}
function marimba(at, midi, gain, pan) {
  const f = hz(midi);
  mix(at, .8, pan, t => gain * Math.min(1, t / .006) * Math.exp(-5.8 * t) *
    (Math.sin(tau * f * t) + .36 * Math.exp(-5 * t) * Math.sin(tau * f * 2.76 * t) + .13 * Math.sin(tau * f * 4.05 * t)));
}
function bass(at, midi) {
  const f = hz(midi);
  mix(at, .42, 0, t => .22 * Math.min(1, t / .012) * Math.exp(-5.5 * t) *
    (Math.sin(tau * f * t) + .28 * Math.sin(tau * f * 2 * t) + .1 * Math.sin(tau * f * 3 * t)));
}
function chord(at, notes, pan) {
  notes.forEach((midi, j) => {
    const f = hz(midi);
    mix(at + j * .009, .23, pan, t => .035 * Math.min(1, t / .005) * Math.exp(-16 * t) *
      (Math.sin(tau * f * t) + .45 * Math.sin(tau * f * 2 * t) + .2 * Math.sin(tau * f * 3 * t)));
  });
}
function drum(at, high, pan) {
  let previous = 0;
  mix(at, high ? .19 : .3, pan, t => {
    const n = noise(), crack = n - previous; previous = n;
    const f = high ? 155 : 53, drop = high ? 65 : 85;
    const phase = tau * (f * t + drop * .027 * (1 - Math.exp(-t / .027)));
    return Math.min(1, t / .002) * (high ? .055 : .25) * Math.exp(-t * (high ? 29 : 18)) *
      (Math.sin(phase) + crack * (high ? .62 : .12));
  });
}
function brush(at, accent) {
  let previous = 0;
  mix(at, .135, .52, t => {
    const n = noise(), high = n - previous; previous = n;
    return high * (accent ? .063 : .039) * Math.min(1, t / .012) * Math.exp(-26 * t) *
      (.72 + .28 * Math.sin(tau * 43 * t));
  });
}
function bell(at, pan) {
  mix(at, .65, pan, t => .038 * Math.min(1, t / .004) * Math.exp(-7 * t) *
    (Math.sin(tau * 1046.5 * t) + .5 * Math.sin(tau * 1480 * t) + .25 * Math.sin(tau * 2235 * t)));
}
const chords = [
  [50, 62, 66, 69], [43, 59, 62, 67], [45, 61, 64, 69], [50, 62, 66, 69],
  [47, 59, 62, 66], [43, 59, 62, 67], [45, 61, 64, 69], [50, 62, 66, 69]
];
// Melodía original, escrita en pulsos y notas MIDI.
const melody = [
  [[.5, 74], [1.5, 78], [2.5, 81], [3.25, 78]],
  [[0, 76], [1, 74], [2, 71], [3, 74]],
  [[.5, 73], [1.5, 76], [2.5, 81], [3.5, 76]],
  [[0, 78], [1, 76], [2, 74], [3.5, 69]],
  [[.5, 71], [1.5, 74], [2.5, 78], [3.25, 76]],
  [[0, 74], [1, 71], [2, 67], [3, 71]],
  [[.5, 73], [1.5, 76], [2.5, 81], [3.5, 73]],
  [[0, 74], [1.5, 78], [2.5, 74]]
];
for (let bar = 0; bar < bars; bar++) {
  const chordNotes = chords[bar % 8], base = bar * 4;
  [0, 2].forEach(p => drum((base + p) * beat, false, -.08));
  [1.5, 3.5].forEach(p => drum((base + p) * beat, true, -.38));
  for (let h = 0; h < 8; h++) brush((base + h / 2) * beat, h % 2 === 0);
  [.5, 1.5, 2.5, 3.5].forEach(p => chord((base + p) * beat, chordNotes.slice(1), -.38));
  bass(base * beat, chordNotes[0]);
  bass((base + 1.75) * beat, chordNotes[0] + 7);
  bass((base + 2.5) * beat, chordNotes[0] + 12);
  bass((base + 3.5) * beat, chordNotes[0] + 7);
  melody[bar % 8].forEach(([p, note], i) => marimba((base + p) * beat, note + (bar >= 8 && i === 1 ? 12 : 0), .105, .18));
  bell((base + .02) * beat, -.55);
  if (bar % 2 === 1) bell((base + 2.75) * beat, .55);
}
// Reverberación corta y circular para que el final enlace con el inicio.
const dryL = left.slice(), dryR = right.slice();
for (const [seconds, gain] of [[.047, .11], [.089, .075], [.137, .04]]) {
  const delay = Math.round(seconds * rate);
  for (let i = 0; i < length; i++) {
    const j = (i - delay + length) % length;
    left[i] += dryR[j] * gain; right[i] += dryL[j] * gain;
  }
}
let peak = 0;
for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
const scale = .82 / peak, bytes = length * 4, wav = Buffer.alloc(44 + bytes);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + bytes, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28); wav.writeUInt16LE(4, 32);
wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(bytes, 40);
for (let i = 0; i < length; i++) {
  wav.writeInt16LE(Math.round(left[i] * scale * 32767), 44 + i * 4);
  wav.writeInt16LE(Math.round(right[i] * scale * 32767), 46 + i * 4);
}
const output = path.join(__dirname, '..', '..', 'assets', 'music', 'navidad-colombiana-original.wav');
fs.writeFileSync(output, wav);
console.log(output + ' · ' + (length / rate).toFixed(2) + ' s');
