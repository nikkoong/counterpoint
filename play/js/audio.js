// All sound is synthesised here: plucked lute, rival instruments, backing band, spell sounds.
// Every voice call can be logged so a finished duel can be replayed as a piece of music.
{
const CP = globalThis.CP;
const hz = m => 440 * 2 ** ((m - 69) / 12);

// How much each instrument needs to stand level with the lute when a rival plays it.
const LIFT = { fiddle: 2.6, reed: 1.9, buzz: 2.7, glass: 1.2, organ: 2.9, bell: 1.95, choir: 2.5 };

CP.Audio = class {
  constructor() { this.ctx = null; this.vol = .9; this.bandVol = .8; this.foeVol = 1; this.dk = 1; this.log = null; this.buf = {}; this.off = 0; this.lastPerf = 0; }
  start() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    this.master = C.createGain(); this.master.gain.value = this.vol;
    const lim = C.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 6; lim.attack.value = .004; lim.release.value = .18;
    this.master.connect(lim); this.lim = lim; lim.connect(C.destination);
    this.dry = C.createGain(); this.dry.connect(this.master);
    this.band = C.createGain(); this.band.gain.value = this.bandVol; this.band.connect(this.master);
    const rev = C.createConvolver(); rev.buffer = this.impulse(2.4); const rg = C.createGain(); rg.gain.value = .5; rev.connect(rg); rg.connect(this.master); this.rev = rev;
    this.foe = C.createGain(); this.foe.gain.value = this.foeVol; this.foe.connect(this.master); this.sendV = this.send(this.foe, .22); this.sendV.pan.pan.value = -.16;
    this.sendP = this.send(this.dry, .3); this.sendR = this.send(this.dry, .5); this.sendB = this.send(this.band, .28);
    this.sendP.pan.pan.value = .12; this.sendR.pan.pan.value = -.12;
    this.noise = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    C.resume();
  }
  // An input bus with its own pan and reverb amount.
  send(out, wet) {
    const C = this.ctx, g = C.createGain(), pan = C.createStereoPanner ? C.createStereoPanner() : Object.assign(C.createGain(), { pan: { value: 0 } }), w = C.createGain(); w.gain.value = wet;
    g.connect(pan); pan.connect(out); pan.connect(w); w.connect(this.rev); g.pan = pan; return g;
  }
  impulse(sec) {
    const C = this.ctx, n = C.sampleRate * sec | 0, b = C.createBuffer(2, n, C.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n; lp += (Math.random() * 2 - 1 - lp) * (.75 - .6 * t); d[i] = lp * (1 - t) ** 2.6; } }
    return b;
  }
  setVol(v, b) { this.vol = v; this.bandVol = b; if (this.ctx) { this.master.gain.setTargetAtTime(v, this.ctx.currentTime, .03); this.band.gain.setTargetAtTime(b * this.dk, this.ctx.currentTime, .03); } }
  setFoe(v) { this.foeVol = v; if (this.ctx) this.foe.gain.setTargetAtTime(v, this.ctx.currentTime, .03); }
  // Bring the band down while the rival has the floor, so their part can be heard.
  duck(k) { if (!this.ctx || k === this.dk) return; this.dk = k; this.band.gain.setTargetAtTime(this.bandVol * k, this.ctx.currentTime, .12); }
  // Audio time smoothed against the system clock, so motion and judgement do not stutter.
  now() {
    if (!this.ctx) return performance.now() / 1000;
    const p = performance.now() / 1000, c = this.ctx.currentTime;
    if (this.ctx.state !== 'running') return c;
    const e = p + this.off - c; if (Math.abs(e) > .08) this.off = c - p; else this.off -= e * .05;
    return p + this.off;
  }
  get latency() { const C = this.ctx; if (!C) return 0; const o = C.outputLatency || C.baseLatency || 0; return Math.min(.25, o); }
  rec(kind, t, a) { if (this.log) this.log.push({ kind, t, a }); }

  // Karplus-Strong string, rendered once per pitch and cached.
  string(m, bright) {
    const id = m + ':' + bright; if (this.buf[id]) return this.buf[id];
    const sr = this.ctx.sampleRate, f = hz(m), per = sr / f, N = Math.floor(per - .5), frac = per - .5 - N, len = Math.floor(sr * (m < 48 ? 2.6 : 2.1));
    const b = this.ctx.createBuffer(1, len, sr), d = b.getChannelData(0), line = new Float32Array(N + 1);
    let lp = 0; for (let i = 0; i <= N; i++) { lp += ((Math.random() * 2 - 1) - lp) * bright; line[i] = lp; }
    // Pluck near the bridge: comb out some harmonics.
    const pk = Math.max(1, N * .18 | 0), c = line.slice(); for (let i = 0; i <= N; i++) line[i] = c[i] - .7 * c[(i + pk) % (N + 1)];
    let i0 = 0, ap = 0, prevIn = 0; const damp = m > 72 ? .9925 : m > 60 ? .9955 : .9975, a = (1 - frac) / (1 + frac); let peak = 0;
    for (let i = 0; i < len; i++) {
      const i1 = (i0 + 1) % (N + 1), x = line[i0]; d[i] = x; peak = Math.max(peak, Math.abs(x));
      const y = damp * (.5 * x + .5 * line[i1]); ap = a * y + prevIn - a * ap; prevIn = y; line[i0] = ap; i0 = i1;
    }
    for (let i = 0; i < len; i++) d[i] = d[i] / (peak || 1) * Math.min(1, (len - i) / (sr * .25));
    return this.buf[id] = b;
  }
  pluck(m, t, v = 1, bus = this.sendP, bright = .55) {
    if (!this.ctx) return; const C = this.ctx, s = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter();
    s.buffer = this.string(m, bright); f.type = 'peaking'; f.frequency.value = 220; f.gain.value = 5; f.Q.value = .8; g.gain.value = .5 * v;
    s.connect(f); f.connect(g); g.connect(bus); s.start(Math.max(t, C.currentTime));
  }
  // A chord on sleeping strings: a palm over the lute, short and dull, but still yours to hear.
  damp(ms) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime; ms.forEach((m, i) => { const s = C.createBufferSource(), g = C.createGain(), f = C.createBiquadFilter(), t0 = t + i * .012; s.buffer = this.string(m, .3); f.type = 'lowpass'; f.frequency.value = 1100; g.gain.setValueAtTime(.55, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + .16); s.connect(f); f.connect(g); g.connect(this.sendP); s.start(t0); s.stop(t0 + .18); });
  }
  env(g, t, a, peak, dur, rel) { const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(peak, t + a); G.setTargetAtTime(peak * .72, t + a, .12); G.setTargetAtTime(0, t + dur, rel); }
  osc(type, f, t, end, out, det = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(out); o.start(t); o.stop(end); return o; }

  // One note of any instrument.
  voice(inst, m, t, dur = .5, v = 1, bus) {
    if (!this.ctx) return; const C = this.ctx; t = Math.max(t, C.currentTime); this.rec('voice', t, [inst, m, dur, v, this.who || 'b']);
    if (this.who === 'r' && !bus) { bus = this.sendV; v *= LIFT[inst] || 1; }
    if (inst === 'lute') return this.pluck(m, t, v, bus || this.sendP);
    if (inst === 'bass') return this.pluck(m, t, v * 1.15, bus || this.sendB, .3);
    if (inst === 'harp') return this.pluck(m, t, v * .4, bus || this.sendB, .3);
    const g = C.createGain(), f = hz(m), out = bus || this.sendR;
    if (inst === 'fiddle') {
      const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(1200, t); lp.frequency.linearRampToValueAtTime(3400, t + .08); lp.frequency.setTargetAtTime(1900, t + .1, .2);
      const end = t + dur + .5, vib = C.createOscillator(), vg = C.createGain(); vib.frequency.value = 5.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(14, t + .3); vib.connect(vg); vib.start(t); vib.stop(end);
      for (const d of [-6, 5]) { const o = this.osc('sawtooth', f, t, end, lp, d); vg.connect(o.detune); }
      lp.connect(g); this.env(g, t, .035, .13 * v, dur, .09); g.connect(out);
    } else if (inst === 'glass') {
      const end = t + dur + 1.6, mod = C.createOscillator(), mg = C.createGain(); mod.frequency.value = f * 2.76; mg.gain.setValueAtTime(f * 1.1 * v, t); mg.gain.exponentialRampToValueAtTime(f * .02, t + .35); mod.connect(mg); mod.start(t); mod.stop(end);
      const o = this.osc('sine', f, t, end, g); mg.connect(o.frequency); const o2 = C.createGain(); o2.gain.value = .35; o2.connect(g); this.osc('sine', f * 2.003, t, end, o2);
      this.env(g, t, .012, .24 * v, dur, .38); g.connect(out);
    } else if (inst === 'reed') {
      const lp = C.createBiquadFilter(), end = t + dur + .4; lp.type = 'lowpass'; lp.Q.value = 1.5; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1700, t + .06); lp.frequency.setTargetAtTime(1100, t + .08, .15);
      const o = this.osc('square', f, t, end, lp); o.detune.setValueAtTime(-45, t); o.detune.linearRampToValueAtTime(0, t + .07);
      const s = C.createGain(); s.gain.value = .5; s.connect(lp); this.osc('triangle', f, t, end, s); lp.connect(g); this.env(g, t, .025, .17 * v, dur, .07); g.connect(out);
    } else if (inst === 'choir') {
      // Three formants over detuned saws: an "ah" with nobody singing it.
      const end = t + dur + .9; for (const [F, q, a] of [[720, 7, .9], [1150, 9, .55], [2700, 10, .22]]) { const b = C.createBiquadFilter(), x = C.createGain(); b.type = 'bandpass'; b.frequency.value = F; b.Q.value = q; x.gain.value = a; for (const d of [-9, 8]) this.osc('sawtooth', f, t, end, b, d); b.connect(x); x.connect(g); }
      const s = C.createGain(); s.gain.value = .3; s.connect(g); this.osc('sine', f, t, end, s); this.env(g, t, .05, .3 * v, dur, .22); g.connect(out);
    } else if (inst === 'buzz') {
      const lp = C.createBiquadFilter(), end = t + dur + .35, tr = C.createGain(), lfo = C.createOscillator(), lg = C.createGain(); lp.type = 'lowpass'; lp.Q.value = 5; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(700, t + .25); lfo.frequency.value = 27; lg.gain.value = .35; tr.gain.value = .65; lfo.connect(lg); lg.connect(tr.gain); lfo.start(t); lfo.stop(end);
      this.osc('sawtooth', f, t, end, lp, -4); this.osc('square', f / 2, t, end, lp, 4); lp.connect(tr); tr.connect(g); this.env(g, t, .012, .13 * v, dur, .06); g.connect(out);
    } else if (inst === 'bell') {
      const end = t + dur + 2.4; [[1, .5, 1.1], [2, .3, .7], [2.4, .22, .5], [3, .14, .4], [4.5, .08, .2], [.5, .3, 1.3]].forEach(([h, a, d]) => { const x = C.createGain(); x.gain.setValueAtTime(a * .32 * v, t); x.gain.exponentialRampToValueAtTime(.0008, t + d * 1.9); x.connect(g); this.osc('sine', f * h, t, end, x); }); g.gain.value = 1; g.connect(out);
    } else if (inst === 'organ') {
      const end = t + dur + .4; [[1, .5], [2, .34], [3, .2], [4, .16], [.5, .3], [6, .06]].forEach(([h, a]) => { const x = C.createGain(); x.gain.value = a; x.connect(g); this.osc('sine', f * h, t, end, x, h * 1.5); });
      this.env(g, t, .02, .17 * v, dur, .09); g.connect(out);
    }
  }

  // Sustained harmony bed. Glides to a new voicing whenever the chord changes.
  setPad(ms, t, level = 1) {
    if (!this.ctx) return; const C = this.ctx; t = Math.max(t, C.currentTime); this.rec('pad', t, [ms, level]);
    if (this.padOut) { const p = this.padOut; p.g.gain.cancelScheduledValues(t); p.g.gain.setTargetAtTime(0, t, .16); for (const o of p.o) o.stop(t + 1.2); }
    this.padOut = null; if (!ms || !level) return;
    const g = C.createGain(), lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(420, t); lp.frequency.linearRampToValueAtTime(700 + 700 * level, t + .5); lp.connect(g); g.connect(this.sendB);
    // Rest at silence, so a pad cancelled before its fade-in starts cannot burst out at full volume.
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05 + .035 * level, t + .12);
    const o = []; ms.forEach((m, i) => { for (const d of [-7, 7]) { const x = C.createOscillator(); x.type = i ? 'sawtooth' : 'triangle'; x.frequency.value = hz(m); x.detune.value = d + i; x.connect(lp); x.start(t); o.push(x); } });
    this.padOut = { g, o };
  }
  drum(k, t, v = 1) {
    if (!this.ctx) return; const C = this.ctx; t = Math.max(t, C.currentTime); this.rec('drum', t, [k, v]);
    const g = C.createGain(); g.connect(this.sendB);
    if (k === 'kick' || k === 'tom') {
      const o = C.createOscillator(), hi = k === 'kick' ? 118 : 190, lo = k === 'kick' ? 46 : 96; o.frequency.setValueAtTime(hi, t); o.frequency.exponentialRampToValueAtTime(lo, t + .09);
      g.gain.setValueAtTime(.62 * v, t); g.gain.exponentialRampToValueAtTime(.001, t + (k === 'kick' ? .3 : .26)); o.connect(g); o.start(t); o.stop(t + .35); return;
    }
    const n = C.createBufferSource(), f = C.createBiquadFilter(); n.buffer = this.noise; n.connect(f); f.connect(g);
    const P = { snare: ['bandpass', 1900, .7, .16, .3], hat: ['highpass', 7200, .7, .045, .13], shaker: ['bandpass', 5600, .9, .07, .14], clap: ['bandpass', 1300, 1.2, .12, .3], rim: ['bandpass', 2600, 4, .04, .5] }[k];
    f.type = P[0]; f.frequency.value = P[1]; f.Q.value = P[2]; g.gain.setValueAtTime(P[4] * v, t); g.gain.exponentialRampToValueAtTime(.001, t + P[3]); n.start(t, Math.random() * .5); n.stop(t + P[3] + .02);
  }
  // Spell sounds are tuned to the current chord root, so nothing clashes.
  fx(k, root = 60, v = 1) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime, g = C.createGain(); g.connect(this.sendR);
    const lo = root % 12 + 36;
    const swish = (f0, f1, d, a) => { const n = C.createBufferSource(), f = C.createBiquadFilter(), q = C.createGain(); n.buffer = this.noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); q.gain.setValueAtTime(.001, t); q.gain.linearRampToValueAtTime(a, t + d * .4); q.gain.linearRampToValueAtTime(0, t + d); n.connect(f); f.connect(q); q.connect(g); n.start(t); n.stop(t + d); };
    const boom = (m, d, a) => { const o = C.createOscillator(), q = C.createGain(); o.frequency.setValueAtTime(hz(m + 12), t); o.frequency.exponentialRampToValueAtTime(hz(m), t + .1); q.gain.setValueAtTime(a, t); q.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(q); q.connect(g); o.start(t); o.stop(t + d); };
    if (k === 'launch') swish(300, 2600, .5, .16 * v);
    if (k === 'impact') { boom(lo, .7, .6 * v); swish(2400, 180, .45, .28 * v); }
    if (k === 'hurt') { boom(lo - 5, .8, .7 * v); swish(900, 120, .4, .34 * v); }
    if (k === 'ward') { this.pluck(lo + 36, t, .3, this.sendR, .9); this.pluck(lo + 43, t + .03, .3, this.sendR, .9); }
    if (k === 'block') { swish(3800, 1500, .22, .2); this.pluck(lo + 31, t, .7, this.sendR, .95); }
    if (k === 'shatter') { swish(5200, 700, .5, .35); boom(lo + 6, .3, .3); }
    if (k === 'dash') swish(500, 1500, .22, .14);
    if (k === 'heal') [0, 7, 12].forEach((i, n) => this.pluck(lo + 24 + i, t + n * .07, .32, this.sendR, .4));
    if (k === 'swell') swish(180, 3200, 1.6, .16);
    if (k === 'boulder') { boom(lo - 12, 1, .8 * v); swish(500, 90, .5, .3); }
    if (k === 'pick') { const s = [0, 2, 4, 7, 9, 12]; [0, 1, 2].forEach(i => this.pluck(lo + 36 + s[(v + i * 2) % 6 | 0], t + i * .05, .3, this.sendR, .8)); }
    if (k === 'open') [0, 7, 12, 16, 19, 24].forEach((i, n) => this.pluck(lo + 24 + i, t + n * .09, .5, this.sendR, .5));
    if (k === 'mute') { boom(lo - 3, .14, .3); swish(500, 200, .1, .1); }
    if (k === 'ready') { [12, 19, 24].forEach((i, n) => this.pluck(lo + 24 + i, t + n * .06, .5, this.sendR, .9)); swish(800, 5200, .5, .08); }
    if (k === 'break') { boom(lo - 12, 1.6, .9); swish(4200, 90, 1.4, .4); }
    if (k === 'rise') swish(120, 6000, 2.6, .2);
    if (k === 'step') { const n = C.createBufferSource(), f = C.createBiquadFilter(), q = C.createGain(); n.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = v * (.85 + Math.random() * .3); f.Q.value = .9; q.gain.setValueAtTime(.055, t); q.gain.exponentialRampToValueAtTime(.001, t + .09); n.connect(f); f.connect(q); q.connect(this.dry); n.start(t, Math.random() * .8); n.stop(t + .1); }
    if (k === 'cheer') { const n = C.createBufferSource(), q = C.createGain(); n.buffer = this.noise; n.loop = true; for (const F of [900, 1500, 2600]) { const f = C.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.2; f.frequency.setValueAtTime(F * .8, t); f.frequency.linearRampToValueAtTime(F * 1.15, t + .3); f.frequency.linearRampToValueAtTime(F * .9, t + 1.6); n.connect(f); f.connect(q); } q.gain.setValueAtTime(.001, t); q.gain.linearRampToValueAtTime(.09 * v, t + .22); q.gain.setTargetAtTime(0, t + .5, .5); q.connect(this.sendB); n.start(t); n.stop(t + 3); for (let i = 0; i < 9 * v; i++) { const c = t + .1 + Math.random() * 1.4, b = C.createBufferSource(), f = C.createBiquadFilter(), g2 = C.createGain(); b.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1100 + Math.random() * 900; f.Q.value = 1.5; g2.gain.setValueAtTime(.1 * v, c); g2.gain.exponentialRampToValueAtTime(.001, c + .05); b.connect(f); f.connect(g2); g2.connect(this.sendB); b.start(c, Math.random() * .8); b.stop(c + .06); } }
  }
  // Root and fifth, stacked over three octaves: no third, so it fits whatever chord is sounding.
  // It rises the moment it is pressed, whenever that is, and the clash waits for the beat.
  shieldUp(root, at, g) {
    if (!this.ctx) return; const C = this.ctx, t = C.currentTime + .005, lo = root % 12 + (root % 12 > 6 ? 24 : 36), hit = Math.max(t, at), len = hit - t; this.who = null;
    [0, 7, 12, 19, 24, 31].forEach((i, n) => this.voice('lute', lo + i, t + n * .02, .9, n < 3 ? .95 : .6));
    [12, 19, 24].forEach(i => this.voice('choir', lo + i, t, len + .7, .62)); [0, 12].forEach(i => this.voice('organ', lo + i, t, len + .5, .5));
    if (len > .12) this.voice('bell', lo + 36, t, .2, .4);
    [0, 12, 19, 24].forEach(i => this.voice('bell', lo + 12 + i, hit, .8, g === 'perfect' ? .85 : .55)); [0, 7, 12].forEach((i, n) => this.voice('lute', lo + i, hit + n * .012, .9, .8));
    if (g === 'perfect') [24, 31, 36, 43].forEach((i, n) => this.voice('bell', lo + i, hit + .09 + n * .07, .3, .5));
    const o = C.createOscillator(), q = C.createGain(); o.frequency.setValueAtTime(hz(lo + 12), hit); o.frequency.exponentialRampToValueAtTime(hz(lo), hit + .12); q.gain.setValueAtTime(.0001, t); q.gain.setValueAtTime(.55, hit); q.gain.exponentialRampToValueAtTime(.001, hit + .9); o.connect(q); q.connect(this.sendR); o.start(hit); o.stop(hit + 1);
    const n = C.createBufferSource(), f = C.createBiquadFilter(), z = C.createGain(); n.buffer = this.noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(5200, hit); f.frequency.exponentialRampToValueAtTime(700, hit + .5); z.gain.setValueAtTime(.0001, t); z.gain.setValueAtTime(.22, hit); z.gain.exponentialRampToValueAtTime(.001, hit + .55); n.connect(f); f.connect(z); z.connect(this.sendR); n.start(hit); n.stop(hit + .6);
  }
  // Everyone speaks in their own instrument: a few quick notes in the current key.
  speak(inst, key, n = 7, hi = 0) {
    if (!this.ctx) return; const t = this.ctx.currentTime, b = this.sendR; let d = 1 + Math.floor(Math.random() * 5), w = this.who, L = this.log; this.log = null; for (let i = 0; i < n; i++) { d = Math.max(1, Math.min(9, d + [-2, -1, 1, 1, 2, -1][Math.floor(Math.random() * 6)])); const pc = key.pc(CP.wrap(d)), m = 60 + hi + (d > 7 ? 12 : 0) + (pc - key.pc(1) + 12) % 12 + (key.pc(1) > 6 ? key.pc(1) - 12 : key.pc(1)); this.voice(inst, m, t + i * .085 + Math.random() * .02, .06, .42, b); } this.who = w; this.log = L;
  }
  // Weather for each region: filtered noise with a slow swell, and the odd small creature.
  ambience(id) {
    if (this.amb && this.amb.id === id) return; if (this.amb) { const a = this.amb, t = this.ctx.currentTime; a.g.gain.setTargetAtTime(0, t, .5); a.n.stop(t + 3); a.l.stop(t + 3); clearInterval(a.h); this.amb = null; } if (!id || !this.ctx) return;
    const C = this.ctx, P = { meadow: [520, .5, .05, .09], opera: [380, 1.2, .07, .16], roofs: [300, .6, .045, .06], ash: [160, .9, .11, .3], rest: [2400, 3, .006, .04] }[id] || [500, .5, .03, .1], n = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), l = C.createOscillator(), lg = C.createGain(); n.buffer = this.noise; n.loop = true; n.playbackRate.value = .6; f.type = 'bandpass'; f.frequency.value = P[0]; f.Q.value = P[1]; g.gain.value = 0; g.gain.setTargetAtTime(P[2], C.currentTime, 1); l.frequency.value = P[3]; lg.gain.value = P[0] * .45; l.connect(lg); lg.connect(f.frequency); n.connect(f); f.connect(g); g.connect(this.sendB); n.start(0, Math.random()); l.start();
    const chirp = (f0, f1, d, a, k = 'sine') => { const t = C.currentTime + .02, o = C.createOscillator(), q = C.createGain(), pan = C.createStereoPanner ? C.createStereoPanner() : null; o.type = k; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); q.gain.setValueAtTime(0, t); q.gain.linearRampToValueAtTime(a, t + d * .2); q.gain.linearRampToValueAtTime(0, t + d); o.connect(q); if (pan) { pan.pan.value = Math.random() * 1.6 - .8; q.connect(pan); pan.connect(this.sendB); } else q.connect(this.sendB); o.start(t); o.stop(t + d + .05); };
    const h = setInterval(() => { if (C.state !== 'running' || Math.random() < .55) return; if (id === 'meadow') { const b = 2300 + Math.random() * 1500; for (let i = 0; i < 2 + Math.random() * 3; i++) setTimeout(() => chirp(b, b * (1.1 + Math.random() * .3), .09, .02), i * 130); } if (id === 'opera') chirp(900 + Math.random() * 700, 380, .1, .05); if (id === 'roofs' && Math.random() < .5) chirp(520, 700 + Math.random() * 200, .3, .012, 'triangle'); if (id === 'ash') for (let i = 0; i < 3; i++) setTimeout(() => chirp(1800 + Math.random() * 1500, 300, .02, .05, 'square'), i * 60 + Math.random() * 90); }, 1500);
    this.amb = { id, n, g, l, h };
  }
  stopAll() { if (this.padOut) this.setPad(null, this.ctx.currentTime); }

  // Replay a logged duel. Returns a stop function.
  replay(log, onend) {
    const t0 = log.length ? log[0].t : 0, base = this.ctx.currentTime + .15; let i = 0; const saved = this.log; this.log = null;
    const run = () => { const T = this.ctx.currentTime + .4; while (i < log.length && log[i].t - t0 + base < T) { const e = log[i++], t = e.t - t0 + base; if (e.kind === 'voice') { this.who = e.a[4] === 'r' ? 'r' : null; this.voice(e.a[0], e.a[1], t, e.a[2], e.a[3]); this.who = null; } else if (e.kind === 'pad') this.setPad(e.a[0], t, e.a[1]); else this.drum(e.a[0], t, e.a[1]); } if (i >= log.length) { stop(); onend && onend(); } };
    const h = setInterval(run, 100); let dead = false;
    const stop = () => { if (dead) return; dead = true; clearInterval(h); this.stopAll(); this.log = saved; };
    run(); return { stop, time: () => this.ctx.currentTime - base };
  }
};

// The backing band follows whichever chord was cast last, so the two bards
// write the progression between them. More Accord adds more players.
const GROOVES = {
  folk:  { kick: [0, 2], tom: [1.5, 3.5], hat: [], shaker: [0, .5, 1, 1.5, 2, 2.5, 3, 3.5], snare: [], rim: [1, 3], bass: [[0, 0], [2, 7]] },
  tango: { kick: [0, 1.5, 2.5], tom: [3], hat: [.5, 1, 2, 3.5], shaker: [], snare: [3.5], rim: [1, 3], bass: [[0, 0], [1.5, 0], [2, 7], [3, 12]] },
  swing: { kick: [0, 2.5], tom: [], hat: [0, 1, 1.5, 2, 3, 3.5], shaker: [1, 3], snare: [1, 3], rim: [2.5], bass: [[0, 0], [1, 7], [2, 12], [3, 7]] },
  march: { kick: [0, 1, 2, 3], tom: [.5, 3.5], hat: [.5, 1.5, 2.5, 3.5], shaker: [], snare: [1, 3, 3.5], rim: [], bass: [[0, 0], [1.5, 0], [2, 0], [3.5, 7]] },
};
CP.Band = class {
  constructor(audio, key, spec) { this.a = audio; this.key = key; this.g = GROOVES[spec.band] || GROOVES.folk; this.loop = spec.loop; this.swing = spec.swing || 0; this.n = -8; this.ch = key.chord(1); this.pad = null; this.level = 1; this.lastCast = -99; this.quiet = false; this.friends = []; this.fill = -1; this.solo = false; }
  // Move each voice of the chord to its nearest neighbour: smooth voice leading.
  voiced(ch) {
    const lead = this.pad || [55, 60, 64], out = [];
    ch.pcs.forEach((pc, i) => { const ref = lead[Math.min(i, lead.length - 1)]; let m = Math.round((ref - pc) / 12) * 12 + pc; if (m < 50) m += 12; if (m > 72) m -= 12; while (out.includes(m)) m += 12; out.push(m); });
    return this.pad = out.sort((x, y) => x - y);
  }
  setChord(ch, t, beat) { this.ch = ch; this.lastCast = beat; if (this.level > 0 && !this.quiet) this.a.setPad(this.voiced(ch), t, this.level / 3); }
  update(beat, timeOf, look) {
    while (this.n <= beat + look) { this.step(this.n, timeOf); this.n += .5; }
  }
  step(n, timeOf) {
    const L = this.level, bar = Math.floor(n / 4), p = ((n % 4) + 4) % 4, G = this.g, t = timeOf(p % 1 ? n + this.swing : n), A = this.a;
    if (n < 0) return;
    if (p === 0 && n - this.lastCast > 7.5) { this.ch = this.key.chord(this.loop[((bar % 4) + 4) % 4]); if (!this.quiet && L > 0) A.setPad(this.voiced(this.ch), t, L / 3); }
    if (this.fill === bar && p >= 2) { A.drum(p % 1 ? 'snare' : 'tom', t, .5 + p * .1); if (p === 3.5) A.drum('kick', t, .8); return; }
    const pd = this.pad || [60, 64, 67];
    // Friends join as the Accord rises, each with a part of their own.
    if (L >= 2 && !this.quiet) for (const f of this.friends) { if (f === 'fiddle' && (p === 0 || p === 2.5)) A.voice('fiddle', pd[(bar + (p ? 2 : 1)) % 3] + 12, t, p ? .5 : .95, .3, A.sendB); if (f === 'glass' && (p === 1.5 || p === 3)) A.voice('glass', pd[Math.floor(n) % 3] + 24, t, .2, .3, A.sendB); if (f === 'reed' && (p === .5 || p === 2)) for (const m of pd.slice(0, 2)) A.voice('reed', m, t, .14, .32, A.sendB); if (f === 'organ' && p === 0) A.voice('organ', this.ch.root + 48, t, 1.7, .4, A.sendB); }
    if (this.quiet) { if (p % 1 === 0) A.drum(p === 0 ? 'tom' : 'rim', t, .5); return; }
    if (G.kick.includes(p)) A.drum('kick', t, p === 0 ? .85 : .6);
    if (G.rim.includes(p)) A.drum('rim', t, .35);
    if (L >= 1 && G.shaker.includes(p)) A.drum('shaker', t, p % 1 ? .5 : .85);
    if (L >= 2 && G.hat.includes(p)) A.drum('hat', t, p % 1 ? .6 : .9);
    if (L >= 2 && G.tom.includes(p)) A.drum('tom', t, .5);
    if (L >= 2 && G.snare.includes(p)) A.drum('snare', t, .55);
    if (L >= 1) for (const [b, iv] of G.bass) if (b === p) { const r = this.ch.root + 36, fifth = ((this.ch.pcs[2] - this.ch.root + 12) % 12); A.voice('bass', (r > 44 ? r - 12 : r) + (iv === 7 ? fifth : iv), t, .5, .75); }
    if (L >= 3) { const v = this.pad || [60, 64, 67]; A.voice('harp', v[Math.round(n * 2) % v.length] + 12, t, .3, .55); }
  }
};
}
