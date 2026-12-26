// Runs the detector from index.html on synthetic audio.  Usage: node --test tests/
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const code = html.match(/<script id="dsp">([\s\S]*?)<\/script>/)[1];
const { Detector, fft, bandNoise, exampleSignal, FFT_SIZE } =
  new Function(code + '; return { Detector, fft, bandNoise, exampleSignal, FFT_SIZE };')();

const SR = 48000, N = FFT_SIZE;
const win = Float64Array.from({ length: N }, (_, i) => 0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N));

// Same maths as AnalyserNode with smoothing 0: Blackman window, |X|/N in dB.
function spectrum(x, end) {
  const re = new Float64Array(N), im = new Float64Array(N);
  for (let i = 0; i < N; i++) re[i] = (x[end - N + i] || 0) * win[i];
  fft(re, im);
  return Float32Array.from({ length: N / 2 }, (_, k) => 20 * Math.log10(Math.hypot(re[k], im[k]) / N));
}
function run(x, sr = SR, threshold = 14) {
  const d = new Detector(sr), events = [];
  d.threshold = threshold;
  for (let end = N; end <= x.length; end += Math.round(sr * 0.05)) {
    const r = d.push(spectrum(x, end), end / sr);
    if (r.event && !events.includes(r.event)) events.push(r.event);
  }
  return events;
}
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const noise = (sec, rms = 0.0003, sr = SR) => Float32Array.from({ length: sec * sr }, () => gauss() * rms);
const add = (x, from, to, fn, sr = SR) => { for (let i = Math.round(from * sr); i < to * sr; i++) x[i] += fn(i / sr - from, i); return x; };

for (const sr of [44100, 48000]) test(`example shows both beacons at ${sr} Hz`, () => {
  const ev = run(exampleSignal(sr), sr);
  assert.deepEqual(ev.map(e => e.kind), ['Hopping tones', 'Wide block']);
  assert.equal(ev[0].list.length, 5);
  assert.ok(Math.abs(ev[0].lo - 18000) < 60 && Math.abs(ev[0].hi - 19600) < 60);
  assert.ok(Math.abs(ev[1].lo - 18500) <= 250 && Math.abs(ev[1].hi - 20000) <= 250);
});
test('20 minutes of plain noise gives no detection, even at high sensitivity', () => {
  assert.equal(run(noise(1200), SR, 12).length, 0);
});
test('steady tone', () => {
  const ev = run(add(noise(12), 0, 12, t => 0.0003 * Math.sin(2 * Math.PI * 19000 * t)));
  assert.deepEqual(ev.map(e => e.kind), ['Steady tone']);
});
test('tone at -5 dB SNR measured over the 18-20 kHz band is found', () => {
  const inBand = 0.0003 * Math.sqrt(2000 / (SR / 2)), amp = Math.SQRT2 * inBand * 10 ** (-5 / 20);
  assert.equal(run(add(noise(10), 3, 7, t => amp * Math.sin(2 * Math.PI * 18600 * t))).length, 1);
});
test('sweep', () => {
  const ev = run(add(noise(10), 3, 8, t => 0.003 * Math.sin(2 * Math.PI * (18000 * t + 200 * t * t))));
  assert.deepEqual(ev.map(e => e.kind), ['Sweep']);
});
test('broadband clatter and hiss are not reported', () => {
  const x = noise(20);
  for (let k = 0; k < 25; k++) add(x, 3 + k * 0.23, 3.05 + k * 0.23, t => gauss() * 0.02 * Math.exp(-t * 60));
  add(x, 12, 16, () => gauss() * 0.01);
  assert.equal(run(x).length, 0);
});
test('audible 1-15 kHz tones are not reported', () => {
  const x = add(noise(10), 3, 8, t => [1000, 4000, 9000, 15000].reduce((s, f) => s + 0.05 * Math.sin(2 * Math.PI * f * t), 0));
  assert.equal(run(x).length, 0);
});
test('silent or band-limited input is safe', () => {
  assert.equal(run(new Float32Array(SR * 4)).length, 0);
  assert.equal(run(noise(4, 0.001, 16000), 16000).length, 0);
});
test('masking noise stays inside 18-20.5 kHz, loops cleanly and does not clip at the cap', () => {
  const n = 262144, x = bandNoise(n, SR, 18000, 20500);
  const rms = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / n), peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  assert.ok(Math.abs(rms - 1) < 0.01);
  assert.ok(peak * 10 ** (-14 / 20) < 1.1, `peak ${peak}`);
  const joined = new Float32Array(N); joined.set(x.subarray(n - N / 2)); joined.set(x.subarray(0, N / 2), N / 2);
  const s = spectrum(joined, N), hz = SR / N;
  let inside = -Infinity, outside = -Infinity;
  s.forEach((v, k) => { const f = k * hz; if (f > 18100 && f < 20400) inside = Math.max(inside, v); if (f < 17900 || f > 20600) outside = Math.max(outside, v); });
  assert.ok(inside - outside > 80, `only ${inside - outside} dB`);
});
