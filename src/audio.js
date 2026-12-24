// Everything you hear is synthesised here: no sound files.
let A, out, amb, eng, drag, noiseB, muted = false
const now = () => A.currentTime
export function initAudio() {
  if (A) { A.resume(); return }
  try { A = new (window.AudioContext || window.webkitAudioContext)() } catch { return }
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient' } catch {}
  out = A.createGain(); out.gain.value = muted ? 0 : .9; const c = A.createDynamicsCompressor(); out.connect(c); c.connect(A.destination)
  noiseB = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); const d = noiseB.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = (b + .02 * w) / 1.02; d[i] = w * .5 + b * 2 }
  // water bed
  amb = A.createGain(); amb.gain.value = .045; const s = src(true), f = filt('lowpass', 520), l = A.createOscillator(), lg = A.createGain(); l.frequency.value = .17; lg.gain.value = .02; l.connect(lg); lg.connect(amb.gain); l.start(); s.connect(f); f.connect(amb); amb.connect(out); s.start()
  // outboard
  eng = { g: A.createGain(), f: filt('lowpass', 420), o: [] }; eng.g.gain.value = 0; for (const [t, m, g] of [['sawtooth', 1, .32], ['square', .5, .22], ['sawtooth', 2.01, .10]]) { const o = A.createOscillator(), q = A.createGain(); o.type = t; q.gain.value = g; o.connect(q); q.connect(eng.f); o.start(); eng.o.push([o, m]) } const n = src(true), nf = filt('bandpass', 900, .6), ng = A.createGain(); ng.gain.value = .16; n.connect(nf); nf.connect(ng); ng.connect(eng.f); n.start(); eng.f.connect(eng.g); eng.g.connect(out)
  drag = A.createGain(); drag.gain.value = 0; const dz = A.createOscillator(); dz.type = 'sawtooth'; dz.frequency.value = 62; const df = filt('bandpass', 3400, 2.2), dn = src(true); const am = A.createGain(); am.gain.value = 0; dz.connect(am.gain); dn.connect(am); am.connect(df); df.connect(drag); drag.connect(out); dz.start(); dn.start()
  setTimeout(bird, 1500); setTimeout(loon, 9000)
}
const src = loop => { const s = A.createBufferSource(); s.buffer = noiseB; s.loop = !!loop; return s }
const filt = (t, f, q = .7) => { const b = A.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; return b }
function env(g, a, d, v) { const t = now(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d) }
function tone(f0, f1, a, d, v, type = 'sine', when = 0) { if (!A) return; const o = A.createOscillator(), g = A.createGain(); const t = now() + when; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + .05) }
function hiss(f0, f1, q, a, d, v, type = 'bandpass') { if (!A) return; const s = src(), f = filt(type, f0, q), g = A.createGain(); f.frequency.exponentialRampToValueAtTime(f1, now() + a + d); env(g, a, d, v); s.connect(f); f.connect(g); g.connect(out); s.start(now(), Math.random() * 2, a + d + .1) }
export const sfx = {
  siren: () => { tone(620, 1350, .05, .55, .10, 'triangle'); tone(1350, 620, .02, .7, .09, 'triangle', .6) }, horn: () => { for (const f of [185, 233]) { tone(f, f * .99, .04, .5, .09, 'sawtooth'); tone(f, f * .98, .04, .9, .09, 'sawtooth', .62) } }, crunch: () => { hiss(420, 90, .6, .003, .7, 1, 'lowpass'); hiss(1800, 300, .8, .004, .5, .5); tone(95, 40, .003, .5, .5); for (let i = 0; i < 6; i++) tone(260 + Math.random() * 260, 90, .002, .09, .14, 'square', .05 + Math.random() * .5) },
  tick: () => { tone(2300 + Math.random() * 300, 1500, .001, .018, .05, 'square') },
  ui: () => { tone(520, 760, .004, .07, .10, 'triangle') }, buy: () => { tone(1240, 1240, .004, .12, .12, 'triangle'); tone(1660, 1660, .004, .3, .12, 'triangle', .08) }, no: () => tone(220, 160, .005, .16, .14, 'triangle'),
  cast: () => { hiss(600, 3800, 1.2, .05, .26, .5); drag && (drag.gain.setTargetAtTime(.10, now(), .02), drag.gain.setTargetAtTime(0, now() + .5, .15)) },
  plop: (s = 1) => { hiss(900, 260, .8, .004, .22 * s + .05, .5 * s, 'lowpass'); tone(420 / s, 130 / s, .003, .12, .22 * s) },
  splash: (s = 1) => { hiss(2600, 500, .5, .01, .55 * s, .65 * s); hiss(700, 200, .5, .01, .4 * s, .5 * s, 'lowpass'); for (let i = 0; i < 5; i++) tone(700 + Math.random() * 900, 300, .003, .05, .04 * s, 'sine', .15 + Math.random() * .4) },
  nibble: () => tone(300, 220, .003, .06, .12), bite: () => { tone(880, 880, .003, .09, .22, 'triangle'); tone(1320, 1320, .003, .16, .22, 'triangle', .09) },
  hook: () => { hiss(500, 4200, 1, .01, .16, .6); tone(180, 90, .003, .16, .3) }, snap: () => { hiss(5200, 900, 1.4, .001, .10, .9); tone(1500, 200, .001, .12, .25, 'square') },
  win: () => [392, 494, 587, 784, 988].forEach((f, i) => { tone(f, f, .01, .5, .13, 'triangle', i * .1); tone(f / 2, f / 2, .01, .6, .07, 'sine', i * .1) }), lose: () => [330, 277, 220].forEach((f, i) => tone(f, f * .98, .01, .35, .11, 'triangle', i * .14)), bump: () => { tone(110, 55, .003, .2, .4); hiss(300, 120, .7, .003, .15, .4, 'lowpass') },
}
function bird() { if (A && A.state === 'running' && !muted && amb._on !== false) { const n = 2 + Math.random() * 4 | 0, f = 2600 + Math.random() * 1700; for (let i = 0; i < n; i++) tone(f * (1 + Math.random() * .12), f * (.82 + Math.random() * .3), .012, .07 + Math.random() * .08, .010 + Math.random() * .014, 'sine', i * (.11 + Math.random() * .05)) } setTimeout(bird, 2200 + Math.random() * 6500) }
function loon() { if (A && A.state === 'running' && !muted) { const f = 620; tone(f, f * 1.36, .12, .5, .030); tone(f * 1.36, f * 1.33, .2, 1.0, .036, 'sine', .55); tone(f * 1.33, f * .98, .08, .6, .022, 'sine', 1.7) } setTimeout(loon, 38000 + Math.random() * 50000) }
export function engine(sp, thr) { if (!A || !eng) return; const on = thr > .03 || sp > .7, f = 34 + sp * 5.6 + thr * 22, t = now(); eng.g.gain.setTargetAtTime(on ? .10 + Math.min(.12, sp * .008) : 0, t, .18); eng.f.frequency.setTargetAtTime(280 + sp * 60 + thr * 260, t, .1); eng.o.forEach(([o, m]) => o.frequency.setTargetAtTime(f * m, t, .08)) }
export function dragSound(v) { if (A && drag) drag.gain.setTargetAtTime(v * .30, now(), .04) }
export function mute(m) { muted = m; if (out) out.gain.setTargetAtTime(m ? 0 : .9, now(), .05) }
export const suspend = v => { if (A) v ? A.suspend() : A.resume() }
// iOS 18+ gives a light tap when a switch input is toggled; harmless elsewhere
let sw; export function haptic(n = 1) { try { if (navigator.vibrate) return void navigator.vibrate(n * 14); if (!sw) { sw = document.createElement('label'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; sw.innerHTML = '<input type="checkbox" switch>'; document.body.append(sw) } for (let i = 0; i < n; i++) setTimeout(() => sw.click(), i * 70) } catch {} }
