// Rules of the duel. No sound, no graphics, no wall clock: every call is given a beat.
// Emits events that the audio, the 3D world and the interface listen to.
{
const CP = globalThis.CP;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// Own-chord progressions. 's' after a degree means it must be mode-shifted.
const PROGS = {
  any:      [{ id: 'turnaround', seq: '2 5 1' }, { id: 'full', seq: '4 5 1' }],
  major:    [{ id: 'storm', seq: '1 5 6 4' }, { id: 'doowop', seq: '1 6 4 5' }],
  harmonic: [{ id: 'andalusian', seq: '1 7s 6 5' }, { id: 'doowop', seq: '1 6 4 5' }],
  minor:    [{ id: 'andalusian', seq: '1 7 6 5s' }],
  dorian:   [{ id: 'vamp', seq: '1 4 1 4' }],
  mixolydian: [{ id: 'storm', seq: '1 5 6 4' }],
  phrygian: [{ id: 'andalusian', seq: '4 3 2 1s' }],
};
const MOTIFS = [
  { id: 'gale', seq: [1, 2, 3, 4, 5] },
  { id: 'lament', seq: [1, 7, 6, 5] },
  { id: 'turn', seq: [2, 1, 7, 1] },
  { id: 'enclosure', seq: [4, 2, 3] },
];
const endsWith = (a, b) => a.length >= b.length && b.every((x, i) => a[a.length - b.length + i] === x);

CP.ALL = { steal: true, duet: true, shift: true, step: true, solo: true, call: true };
CP.PHRASE = 8;   // beats each bard holds the spotlight
const SPARK = 5, SPARKS = 4;     // what one lit note adds on the beat (half as much off it), and how many each chord can take
const VOLLEY = [1, 1.25, 1.5];   // each further attack in the same turn hits harder
const SCALE = .27, MEND = .42;   // damage and healing per point of spell power

CP.Duel = class {
  constructor(o) {
    Object.assign(this, { key: o.key, bpm: o.bpm, swing: o.swing || 0, lesson: !!o.lesson, emit: o.emit || (() => {}), rng: o.rng || Math.random });
    this.window = o.window || 1;                     // timing leniency
    this.rivalPower = o.rivalPower ?? 1;
    this.mod = o.mods || {}; this.mastery = o.mastery || (() => 1); this.traits = o.traits || {}; this.phases = (o.phases || []).slice(); this.phaseN = 1; this.brk = null;
    this.feat = o.feat || CP.ALL; this.slow = 0; this.grace = .18 / this.spb(); this.window *= this.mod.window || 1; this.solo = 0; this.soloUntil = -9; this.soloStat = null; this.muted = null; this.finale = o.finale || null; this.cp = []; this.minHp = 1;
    const mk = (hp) => ({ hp, max: hp, ward: 0, wardBeat: -9, veil: 0, streak: 0, chain: 0, hist: [], notes: [], stale: {}, dot: 0,
      mirror: -9, mirrorCd: -9, dodge: -9, dodgeCd: -9, mark: false, lastChordBeat: -9, lastNoteBeat: -9, stunned: 0,
      st: { notes: 0, perfect: 0, good: 0, loose: 0, best: 0, dealt: 0, healed: 0, cad: {}, blocked: 0 } });
    this.a = { p: mk((o.playerHp || 100) + (this.mod.hp || 0)), r: mk(o.rivalHp || 120) };
    this.tension = 0; this.tensionBy = null; this.tensionBeat = 0; this.lock = null; this.snapAt = null;
    if (o.hpNow) this.a.p.hp = Math.min(this.a.p.max, o.hpNow); this.accord = Math.max(o.accord ?? 15, this.mod.startAccord || 0); this.last = null; this.call = null; this.song = [];
    this.sparks = 0; this.fed = 0; this.lastFed = 0; this.fedX = 0; this.gaps = [0, 0]; this.safe = ''; this.cap = 100; this.strict = !!o.strict; this.volley = 0; this.turnAt = -99; this.along = []; this.alongV = 8;
    this.proj = []; this.pid = 0; this.beat = 0; this.nextTick = 0; this.over = null;
    this.phase0 = o.phase0 ?? 4; this.first = 'p'; this.forced = o.lesson ? 'p' : null; this.curSpot = null;
    this.duet = null; this.duets = 0;
  }
  foe(w) { return w === 'p' ? 'r' : 'p'; }
  spb() { return 60 / this.bpm; }
  soloing(b = this.beat) { return b < this.soloUntil; }
  m(who, k) { return who === 'p' ? this.mod[k] || 1 : 1; }
  spot(b = this.beat) {
    if (this.soloUntil > b) return 'p';
    if (this.forced) return this.forced;
    if (b < this.phase0) return this.first;
    return Math.floor((b - this.phase0) / CP.PHRASE) % 2 === 0 ? this.first : this.foe(this.first);
  }
  nextSwap(b = this.beat) {
    if (b < this.phase0) return this.phase0 + CP.PHRASE;
    return this.phase0 + (Math.floor((b - this.phase0) / CP.PHRASE) + 1) * CP.PHRASE;
  }
  // Distance to the pulse. Off-beats count, and they swing with the band.
  grade(b, chord) {
    const f = b - Math.floor(b), off = .5 + this.swing;
    const on = Math.min(f, 1 - f) * this.spb(), half = Math.abs(f - off) * this.spb();
    const w = this.window, e = Math.min(on, half);
    const g = e <= .065 * w ? 'perfect' : e <= .125 * w ? 'good' : 'loose';
    const signed = on <= half ? (f < .5 ? f : f - 1) * this.spb() : (f - off) * this.spb();
    return { g: chord && g === 'perfect' && half < on ? 'good' : g, err: signed };
  }
  // The rings on the rival's turn are what fills the Duet bar. Everything else only helps a little.
  addAccord(x, ring) { this.accord = clamp(this.accord + (this.strict && x > 0 && !ring ? x * .4 : x), 0, 100); }
  addTension(who, x, beat) {
    if (who === 'p') x *= this.mod.tension || 1; this.tension = clamp(this.tension + x, 0, this.cap);
    this.tensionBy = who; this.tensionBeat = beat;
    if (this.tension >= 100 && this.snapAt == null && !this.lesson) { this.snapBy = who; this.snapAt = Math.ceil(beat / 4) * 4 + 4 + (who === 'p' ? this.mod.snap || 0 : 0); this.emit('overtone', { at: this.snapAt }); }
    if (this.tension < 100) this.snapAt = null;
  }
  heal(who, x) { x *= MEND * this.m(who, 'heal'); const A = this.a[who], h = Math.min(x, A.max - A.hp); A.hp += h; A.st.healed += h; if (x > .5) this.emit('heal', { who, x }); }
  addWard(who, x, beat) { const A = this.a[who]; x *= this.m(who, 'ward'); A.ward = clamp(A.ward + x, 0, 40); A.wardBeat = beat; this.emit('ward', { who, x, total: A.ward }); }
  spell(who, id, extra = {}) { const A = this.a[who]; A.st.cad[id] = (A.st.cad[id] || 0) + 1; this.emit('spell', { who, id, ...extra }); }
  // On the rival's turn the player's chords rest. Only home wakes, when the rival has left an orb to take.
  rests(deg, beat = this.beat) {
    if (!this.strict || this.spot(beat) === 'p' || this.duet || this.brk) return false;
    // An overstrung orb of your own can always be let go, whoever has the floor.
    if (deg === 1 && this.overstrung()) return false;
    const L = this.last; return !(deg === 1 && this.feat.steal && L && L.by === 'r' && L.func === 'D' && this.tension > 4 && beat - L.beat > .7);
  }
  overstrung() { return this.snapAt != null && this.snapBy === 'p'; }
  // One press answers one attack. It always helps; closer to the line is better, and dead on sends some back.
  shield(who, beat) {
    const p = this.proj.filter(p => p.to === who && !p.pierce && !p.sh).sort((a, b) => a.at - b.at)[0]; if (!p || this.over) return null;
    const off = p.at - beat; p.sh = { beat, g: Math.abs(off) * this.spb() <= .13 * this.window ? 'perfect' : off <= 1 ? 'good' : 'early' };
    this.spell(who, 'fifth', { quiet: true }); this.emit('shieldup', { who, p, g: p.sh.g }); return p;
  }
  staleness(who, sig, beat, commit = true) {
    // Playing the same cadence again in one turn is a combo, not a repeat.
    const m = this.a[who].stale, u = (m[sig] || []).filter(b => beat - b < 34 && !(who === 'p' && sig.startsWith('rel:') && b >= this.turnAt));
    if (commit) m[sig] = [...u, beat];
    return Math.max(.4, 1 - .22 * u.length);
  }
  power(who, tm, mine) {
    const A = this.a[who];
    return tm * (1 + Math.min(A.streak, 24) / 60) * (mine ? 1 : .6) * (1 + this.accord / 250) * (who === 'p' ? (this.mod.dmg || 1) * (this.mod.rage && A.hp < A.max * .34 ? this.mod.rage : 1) : 1) * (who === 'r' ? this.rivalPower * (this.a.p.hp < this.a.p.max * .35 ? .72 : 1) : 1);
  }
  launch(from, dmg, beat, o = {}) {
    if (from === 'r' && !this.feat.step) o = { ...o, pierce: false }; const base = Math.round(beat), p = { id: ++this.pid, from, to: this.foe(from), dmg, born: beat, at: base + (o.flight || (from === 'r' && this.slow) || 2), kind: o.kind || 'bolt', pierce: !!o.pierce, noMirror: !!o.noMirror, label: o.label || '', volley: o.volley || 0 };
    this.proj.push(p); this.emit('launch', p); return p;
  }

  // ---- input -------------------------------------------------------------
  // degs: scale degrees struck together. opts: shift, soft (no game effect on arps), force grade.
  play(who, degs, beat, opts = {}) {
    if (this.over) return null;
    const A = this.a[who], shift = !!opts.shift, uniq = [...new Set(degs)];
    if (this.brk) { this.emit('strike', { who, degs, uniq, beat, g: 'good', err: null, shift }); return { rest: true }; }
    if (this.duet && who === 'p') return this.duetPlay(uniq, beat, shift);
    const chordish = uniq.length > 2;
    const { g, err } = this.grade(beat, chordish);
    A.st.notes++; A.st[g]++;
    if (g === 'loose') { A.streak = Math.floor(A.streak / 2); this.addAccord(-1.2); }
    else { A.streak++; A.st.best = Math.max(A.st.best, A.streak); this.addAccord(g === 'perfect' ? .45 : .2); }
    if (who === 'p') { this.charge(g === 'perfect' ? 1.7 : g === 'good' ? .9 : -3); if (g === 'perfect' && this.mod.perfectHeal && A.hp < A.max) A.hp = Math.min(A.max, A.hp + this.mod.perfectHeal); }
    const tm = g === 'perfect' ? 1.25 : g === 'good' ? 1 : .65;
    const ctx = { who, beat, g, err, tm, shift, mine: this.spot(beat) === who, opts };
    this.emit('strike', { who, degs, uniq, beat, g, err, shift });

    if (who === 'p' && this.soloing(beat) && uniq.length < 3) return this.soloNote(ctx, uniq);
    if (degs.length === 2 && uniq.length === 1) return this.octave(ctx);
    if (uniq.length === 1) return this.note(ctx, uniq[0]);
    if (uniq.length === 2) return this.dyad(ctx, uniq);
    if (who === 'p' && this.rests(degs[0], beat)) { this.emit('asleep', { deg: degs[0] }); return { asleep: true }; }
    const ch = this.key.identify(degs, shift, this.last && this.last.deg);
    if (!ch) { this.addTension(who, 6, beat); this.addAccord(-3); this.emit('cluster', { who }); return { cluster: true }; }
    return this.cast(ctx, ch);
  }

  note(c, deg) {
    const A = this.a[c.who], { beat } = c;
    if (A.notes.length && beat - A.notes[A.notes.length - 1].beat > 1.4) A.notes = [];
    A.notes.push({ deg, beat, shift: c.shift }); if (A.notes.length > 8) A.notes.shift();
    const inChord = this.last ? this.last.degs.includes(deg) : [1, 3, 5].includes(deg);
    const paced = beat - A.lastNoteBeat > .3; A.lastNoteBeat = beat;
    if (inChord && paced && c.g !== 'loose') this.chip(c.who, 1.1 * this.m(c.who, 'chip') * this.power(c.who, c.tm, c.mine), beat);
    // Singing along: a ring caught on the rival's turn fills the Duet bar.
    if (c.who === 'p' && !c.mine) { const w = .19 * this.window / this.spb(), n = this.along.find(n => n.hit == null && n.degs[0] === deg && Math.abs(n.b - beat) < w); if (n) { n.hit = 1; this.addAccord(this.alongV, true); this.emit('along', { n, deg }); } }
    // Chords make the spell and notes feed it: after your own green or red, each lit note adds to the orb.
    // On the rival's turn a lit note cannot feed anything. It fills the Accord instead.
    if (c.who === 'p' && inChord && paced && this.last) {
      const L = this.last;
      if (c.mine && L.by === 'p' && L.func !== 'T' && this.tension > 0 && this.sparks < SPARKS && beat - L.beat < 5) { this.sparks++; this.fed++; this.gaps[L.func === 'D' ? 1 : 0]++; const x = Math.max(0, Math.min(c.g === 'loose' ? SPARK / 2 : SPARK, 94 - this.tension)), t0 = this.tension; if (x) this.addTension('p', x, beat); this.fedX += this.tension - t0; this.emit('spark', { n: this.fed, x, deg }); }
      else if (!c.mine && c.g !== 'loose') this.addAccord(.8);
    }
    if (!inChord && c.g === 'perfect' && Math.abs(beat - Math.round(beat)) < .15) this.addTension(c.who, 1.5, beat);
    this.emit('note', { who: c.who, deg, beat, inChord, g: c.g });
    if (!c.opts.plain) this.motif(c);
    return { note: deg };
  }

  motif(c) {
    const A = this.a[c.who], N = A.notes.map(n => n.deg), pw = this.power(c.who, c.tm, c.mine) * this.m(c.who, 'melody'), b = c.beat;
    const done = () => { A.notes = []; };
    const call = this.call;
    if (c.who === 'p' && call && !call.used && b - call.end < 12 && b > call.beat + .5) {
      if (endsWith(N, call.degs)) { call.used = true; done(); this.addWard(c.who, 18, b); this.addAccord(9); A.streak += 4; if (this.mod.echoHit) this.launch('p', this.mod.echoHit, b, { kind: 'shadow', label: 'Echo' }); return this.spell(c.who, 'echo'); }
      const rev = [...call.degs].reverse();
      if (endsWith(N, rev) && rev.join() !== call.degs.join()) { call.used = true; done(); this.launch(c.who, 15 * pw, b, { kind: 'shadow', label: 'Retrograde' }); this.addAccord(7); return this.spell(c.who, 'retro'); }
    }
    for (const m of MOTIFS) if (endsWith(N, m.seq)) {
      done(); const s = this.staleness(c.who, m.id, b) * this.mas(c.who, m.id);
      if (m.id === 'gale') { this.launch(c.who, 13 * pw * s, b, { kind: 'gale', label: 'Gale' }); this.a[this.foe(c.who)].stunned = b + 2.5; this.emit('stun', { who: this.foe(c.who) }); }
      if (m.id === 'lament') this.a[this.foe(c.who)].dot = Math.max(this.a[this.foe(c.who)].dot, Math.round(8 * s));
      if (m.id === 'turn') { this.addWard(c.who, 11 * s, b); A.streak += 6; }
      if (m.id === 'enclosure') A.mark = true;
      this.addAccord(3); return this.spell(c.who, m.id);
    }
    if (N.length >= 3 && !c.opts.noArp) {
      const [x, y, z] = N.slice(-3);
      if (CP.wrap(x + 2) === y && CP.wrap(x + 4) === z) {
        const span = b - A.notes[A.notes.length - 3].beat;
        if (span <= 2.6) {
          const s = this.staleness(c.who, 'arp', b) * this.mas(c.who, 'arp'); done();
          for (let i = 0; i < 3; i++) this.chip(c.who, 2.4 * pw * s, b + i * .5, true);
          this.spell(c.who, 'arp', { quiet: true });
          if (c.who !== 'p' || !this.rests(x, b)) this.cast(c, this.key.chord(x, { shift: c.shift }), true);
        }
      }
    }
  }
  chip(who, dmg, beat, shard) { this.chips = this.chips || []; this.chips.push({ who, dmg, at: beat + .75, shard }); this.emit('chip', { who, beat, shard }); }

  dyad(c, [x, y]) {
    const A = this.a[c.who], F = this.a[this.foe(c.who)], b = c.beat;
    const kind = CP.intervalKind(this.key.pc(y, c.shift) - this.key.pc(x, c.shift));
    if (b - (A.lastDyad ?? -9) < .4) return { rushed: true };
    A.lastDyad = b;
    const s = this.staleness(c.who, kind, b) * this.mas(c.who, kind), res = { dyad: kind };
    if (kind === 'fifth' && c.who === 'p' && this.strict && this.shield('p', b)) return res;
    if (kind === 'fifth') { this.addWard(c.who, 13 * c.tm * (c.mine ? .85 : 1.3) * Math.max(s, .55), b); this.spell(c.who, 'fifth', { quiet: true }); }
    if (kind === 'third') { this.heal(c.who, 3.5 * c.tm * s); this.addAccord(2 * s); this.spell(c.who, 'third', { quiet: true }); }
    if (kind === 'second') { this.addTension(c.who, 6 * s, b); this.chip(c.who, 3 * c.tm * s, b); this.spell(c.who, 'second', { quiet: true }); }
    if (kind === 'tritone') { const w = F.ward; F.ward = 0; this.addTension(c.who, 9 * s, b); this.addAccord(-2); this.spell(c.who, 'tritone', { broke: w }); if (w > 0) this.emit('shatter', { who: this.foe(c.who), w }); }
    return res;
  }
  octave(c) {
    const A = this.a[c.who];
    if (c.beat < A.mirrorCd) { this.emit('cooldown', { who: c.who, id: 'octave' }); return { cd: true }; }
    A.mirror = c.beat + 1.1; A.mirrorCd = c.beat + 8;
    this.spell(c.who, 'octave'); this.emit('mirror', { who: c.who }); return { dyad: 'octave' };
  }

  mas(who, id) { return who === 'p' ? this.mastery(id) : 1; }
  progs() { return [...(PROGS[this.key.mode] || []), ...PROGS.any]; }
  matchProg(hist) {
    const tail = hist.map(h => h.deg + (h.shift ? 's' : ''));
    for (const p of this.progs()) {
      const q = p.seq.split(' ');
      if (tail.length < q.length) continue;
      const t = tail.slice(-q.length), h = hist.slice(-q.length);
      // A shifted chord may stand in for a plain one, never the other way round.
      if (q.every((x, i) => t[i] === x || (t[i] === x + 's')) && h.every((x, i) => !i || x.beat - h[i - 1].beat <= 5)) return p.id;
    }
    return null;
  }
  // What would this chord do right now? Shared by cast() and the on-screen suggestions.
  forecast(who, ch, beat) {
    const L = this.last, A = this.a[who], live = L && (beat - L.beat <= 8 || (this.strict && this.lesson) || this.snapAt != null), F = this.foe(who);
    const same = live && L.deg === ch.deg;
    const locked = this.lock && this.lock.by !== who && beat < this.lock.until;
    const soon = live && L.by !== who && beat - L.beat < .8;
    const f = { same, prog: null, kind: 'colour', stolen: live && L.by !== who };
    const h = same && A.hist.length && A.hist[A.hist.length - 1].deg === ch.deg ? A.hist : [...A.hist, { deg: ch.deg, shift: ch.shift, beat }];
    f.prog = same ? null : this.matchProg(h);
    const prev = A.hist[A.hist.length - 1];
    f.chain = prev && beat - prev.beat <= 5 && (ch.deg - prev.deg + 7) % 7 === 3 ? A.chain + 1 : same ? A.chain : 0;
    if (ch.sus) f.kind = 'sus';
    else if (ch.func === 'D') { f.kind = 'build'; f.prep = live && L.func === 'S'; }
    else if (ch.func === 'S') f.kind = 'build';
    else if (ch.deg === 1) {
      if (live && (L.func === 'D' || (this.snapAt != null && this.snapBy === who)) && this.tension > 4) f.kind = locked ? 'held' : soon ? 'early' : 'release';
      else if (live && L.func === 'S' && this.tension > 4) f.kind = locked ? 'held' : soon ? 'early' : 'plagal';
      else f.kind = 'ground';
    } else if (ch.deg === 6) f.kind = live && L.func === 'D' && this.tension > 8 && !locked && !soon ? 'deceive' : 'siphon';
    else if (ch.deg === 3) f.kind = 'veil';
    return f;
  }
  cast(c, ch, viaArp) {
    const { who, beat, tm, mine } = c, A = this.a[who];
    if (!viaArp && beat - A.lastChordBeat < .4) { this.emit('rushed', { who }); return { rushed: true }; }
    const f = this.forecast(who, ch, beat), echo = viaArp && f.same;
    // Running up the chord you already hold is decoration: it should not move your next beat.
    if (!echo) { A.lastChordBeat = beat; if (who === 'p') { this.sparks = 0; if (ch.func === 'S') { this.gaps = [0, 0]; } else if (ch.func === 'D') this.gaps[1] = 0; } }
    const pw = this.power(who, tm, mine), sev = ch.sev ? (1 + .2 * (who === 'p' && this.mod.seventh ? 2.5 : 1)) : 1;
    A.chain = f.chain; const cb = 1 + .12 * Math.min(f.chain, 5) * this.m(who, 'chain');
    if (who === 'p') { this.charge(f.same ? 0 : 1.6); this.traitChord(ch, beat, f); }
    if (f.chain >= 3) this.spell(who, 'circle', { quiet: true, chain: f.chain });
    if (!f.same) { A.hist.push({ deg: ch.deg, shift: ch.shift, beat }); if (A.hist.length > 6) A.hist.shift(); this.addAccord(f.kind === 'colour' ? .6 : 1.2); }
    else this.addAccord(-1);
    if (ch.sev) this.spell(who, 'seventh', { quiet: true });
    const res = { chord: ch, f }; this.cur = ch; this.prevCh = this.last;
    const before = this.tension;

    if (f.kind === 'sus') { this.addTension(who, 9 * tm, beat); this.lock = { by: who, until: beat + 2.2 }; this.spell(who, 'sus'); }
    if (f.kind === 'build') {
      let base = ch.func === 'D' ? (ch.deg === 7 ? 16 : ch.q === 'dim' && ch.deg === 5 ? 13 : 20) : (ch.deg === 4 ? 12 : 11);
      if (ch.sev) base += 5; if (ch.shift) base += 4; if (f.prep) base *= 1.4;
      if (f.prog === 'doowop') base *= 1.8;
      if (f.same) base *= .25;
      res.gain = base * tm * cb; this.addTension(who, res.gain, beat);
    }
    if (f.kind === 'release') {
      const pic = ch.q === 'maj' && CP.MODES[this.key.mode].ref === 'minor';
      const id = f.prog === 'full' || f.prog === 'turnaround' ? f.prog : 'authentic';
      const sig = 'rel:' + A.hist.slice(-3).map(h => h.deg + (h.shift ? 's' : '')).join('-');
      const vol = who === 'p' && mine ? ++this.volley : 1, mult = VOLLEY[Math.min(vol, 3) - 1] * this.mas(who, id) * this.m(who, 'release') * (who === 'p' && this.mod.firstBell && !this.rung ? 2 : 1) * (f.stolen && who === 'p' && this.mod.steal ? this.mod.steal * (mine ? 1 : 1.67) : 1) * (id === 'full' ? 1.2 : id === 'turnaround' ? 1.35 : 1) * cb * sev * (A.mark ? 1.35 : 1) * this.staleness(who, sig, beat);
      A.mark = false; if (who === 'p') { this.rung = 1; this.charge(5); if (this.muted) { this.muted = null; this.emit('unmute', {}); } }
      const dmg = (4 + this.tension * .55) * pw * mult; const bare = (4 + Math.max(0, this.tension - this.fedX) * .55) * pw * mult; if (who === 'p') { this.lastFed = this.fed; this.lastBare = bare * SCALE; this.lastHit = dmg * SCALE; this.fed = 0; this.gaps = [0, 0]; } this.fedX = 0;
      this.tension = 0; this.snapAt = null; this.lock = null; this.addAccord(f.stolen ? 7 : 5);
      this.launch(who, dmg, beat, { kind: 'release', label: ch.num, volley: who === 'p' ? vol : 0, flight: who === 'p' ? 1 : 0 });
      if (pic) { this.heal(who, before * .25 * tm); this.spell(who, 'picardy', { dmg }); }
      if (f.stolen) this.spell(who, 'steal', { dmg, volley: vol, via: L(this, who) });
      if (!pic && !f.stolen) this.spell(who, id, { dmg, chain: f.chain, volley: vol });
      res.dmg = dmg;
    }
    if (f.kind === 'plagal') { const h = (3 + this.tension * .5) * this.mas(who, 'plagal') * this.m(who, 'plagal') * tm * (mine ? .9 : 1.1) * this.staleness(who, 'plagal', beat); this.tension = 0; this.snapAt = null; this.lock = null; A.dot = 0; this.heal(who, h); if (who === 'p' && this.mod.plagalWard) this.addWard('p', this.mod.plagalWard, beat); this.addAccord(5); this.spell(who, 'plagal', { heal: h }); }
    if (this.tension === 0) this.fedX = 0;
    if (f.kind === 'deceive') { const d = (3 + this.tension * .38) * this.mas(who, 'deceptive') * pw * sev * this.staleness(who, 'deceptive', beat); this.tension *= who === 'p' && this.mod.deceiveKeep ? this.mod.deceiveKeep : .5; this.launch(who, d, beat, { kind: 'shadow', pierce: true, label: ch.num }); this.addAccord(4); this.spell(who, 'deceptive', { dmg: d }); }
    if (f.kind === 'siphon' && !f.same) { const s = this.staleness(who, 'siphon', beat); this.launch(who, 5 * pw * s, beat, { kind: 'bolt', label: ch.num }); this.heal(who, 2.5 * tm * s); this.spell(who, 'siphon', { quiet: true }); }
    if (f.kind === 'veil' && !f.same) { A.veil = 1; this.spell(who, 'veil'); }
    if (f.kind === 'ground' && !f.same) this.addWard(who, 5 * tm, beat);
    if (f.kind === 'held' || f.kind === 'early') this.emit(f.kind, { who });

    if (f.prog === 'storm') { this.launch(who, 15 * pw * this.mas(who, 'storm') * this.staleness(who, 'storm', beat), beat, { kind: 'storm', label: 'Storm' }); this.addAccord(8); this.spell(who, 'storm'); A.hist = A.hist.slice(-1); }
    if (f.prog === 'andalusian') { this.launch(who, 17 * pw * this.mas(who, 'andalusian') * this.staleness(who, 'andalusian', beat), beat, { kind: 'storm', label: 'Fire' }); this.addAccord(8); this.spell(who, 'andalusian'); A.hist = A.hist.slice(-1); }
    if (f.prog === 'vamp') { A.streak += 8; this.launch(who, 12 * pw * this.mas(who, 'vamp') * this.staleness(who, 'vamp', beat), beat, { kind: 'storm', label: 'Vamp' }); this.addAccord(6); this.spell(who, 'vamp'); A.hist = A.hist.slice(-1); }
    if (f.prog === 'doowop') { this.spell(who, 'doowop'); A.hist = A.hist.slice(-1); }

    this.last = { ...ch, by: who, beat: echo ? this.last.beat : beat };
    this.song.push({ num: ch.num, name: ch.name, by: who, beat, func: ch.func });
    this.emit('chord', { who, ch, beat, f, gain: res.gain || 0, tension: this.tension, viaArp });
    return res;
  }

  // ---- solo --------------------------------------------------------------
  // Clean playing charges it. While it lasts every note strikes, but repeating yourself is dull.
  charge(x) { if ((this.lesson && !this.soloLesson) || !this.feat.solo) return; const was = this.solo; if (this.soloUntil > this.beat) return; this.solo = clamp(this.solo + x * (x > 0 ? this.mod.solo || 1 : 1), 0, 100); if (this.solo >= 100 && was < 100) this.emit('soloready', {}); }
  startSolo(beat) {
    if (this.solo < 100 || this.duet || this.brk || this.over) return false;
    this.solo = 0; this.soloUntil = Math.ceil(beat + .3) + Math.round(8 * (this.mod.soloLen || 1)); this.soloStat = { n: 0, dmg: 0, fresh: 0, last: [] }; this.proj = this.proj.filter(p => p.to !== 'p'); this.emit('solo', { until: this.soloUntil }); return true;
  }
  soloNote(c, uniq) {
    const S = this.soloStat; if (!S) return null; const d = uniq[0], dull = S.last.includes(d) ? (S.last[S.last.length - 1] === d ? .35 : .75) : 1;
    S.last.push(d); if (S.last.length > 3) S.last.shift(); S.n++;
    if (c.g === 'loose') { this.emit('soloNote', { deg: d, w: .2 }); return { solo: true }; }
    const run = S.n > 1 && dull === 1 ? 1.15 : 1, dmg = 6 * dull * run * c.tm * (uniq.length > 1 ? 1.25 : 1) * (1 + this.accord / 300) * (this.mod.dmg || 1); S.dmg += dmg * SCALE; this.addAccord(.5);
    const T = this.a.r; T.ward = Math.max(0, T.ward - 3); this.chips = this.chips || []; this.chips.push({ who: 'p', dmg, at: c.beat + .4, shard: true, solo: true }); this.emit('soloNote', { deg: d, w: dull, uniq }); return { solo: true };
  }

  // ---- boss phases: the song modulates ------------------------------------
  breakPhase() {
    const ph = this.phases.shift(); this.proj = []; this.chips = []; this.soloUntil = -9; this.soloStat = null; this.tension = 0; this.snapAt = null; this.lock = null; this.call = null; this.muted = null;
    this.brk = { at: Math.ceil((this.beat + 9) / 4) * 4, ph }; this.phaseN++; this.emit('break', { ph, at: this.brk.at });
  }
  enterPhase() {
    const { ph, at } = this.brk; this.brk = null; this.phase0 = at; this.first = ph.first || 'p'; this.curSpot = null; this.last = null;
    if (ph.key) this.key = ph.key; if (ph.traits) this.traits = ph.traits; if (ph.power) this.rivalPower *= ph.power;
    for (const w of ['p', 'r']) { const A = this.a[w]; A.hist = []; A.notes = []; A.stale = {}; A.dot = 0; } this.heal('p', 28); this.addAccord(8);
    this.emit('phase', { ph, at });
  }
  startFinale() {
    const n = Math.ceil((this.beat + 1) / 4) * 4, start = n + 4, k = this.key, C = [1, 4, 5, 1, 1, 4, 5, 1], chords = C.map(d => k.chord(d));
    const notes = this.finale.map(([d, b]) => ({ b: start + b, degs: [d], ch: chords[Math.min(7, Math.floor(b / 4) * 1)], hit: null }));
    notes.push({ b: start + 14, degs: k.chord(5).degs, ch: k.chord(5), gem: 5, hit: null }, { b: start + 16, degs: k.chord(1).degs, ch: k.chord(1), gem: 1, hit: null });
    this.proj = []; this.chips = []; this.tension = 0; this.snapAt = null; this.call = null; this.soloUntil = -9; this.soloStat = null; this.accord = 100;
    this.duet = { n, start, end: start + 17, notes, chords, finale: true }; this.emit('duet', this.duet);
  }

  // ---- creature traits ----------------------------------------------------
  traitChord(ch, beat, f) {
    const t = this.traits; if (t.copy) { if (!f.same && this.cp.slice(-3).includes(ch.deg) && ch.deg !== 1) { this.a.r.hp = Math.min(this.a.r.max, this.a.r.hp + this.a.r.max * .03); this.emit('copied', { num: ch.num }); } if (!f.same) this.cp.push(ch.deg); }
  }
  traitTick(n) {
    const t = this.traits, k = n - this.phase0; if (k < 0 || this.soloing(n)) return;
    if (this.muted && n >= this.muted.until) { this.muted = null; this.emit('unmute', {}); }
    if (t.mute && k % 16 === 6 && !this.muted) { const c = [0, 1, 2, 4, 5, 6, 7, 8]; this.muted = { pads: [c[Math.floor(this.rng() * 8)], ...(t.mute > 1 ? [c[Math.floor(this.rng() * 8)]] : [])], until: n + 12 }; this.emit('mute', this.muted); }
    if (t.armor && k % 8 === 0) this.addWard('r', t.armor, n);
    if (t.tense && k % 4 === 2 && this.tension < 96) { this.tension = Math.min(96, this.tension + t.tense); this.tensionBeat = n; this.emit('tense', {}); }
    if (t.heavy && k % 16 === 8) this.launch('r', t.heavy * this.rivalPower * 2, n, { flight: 4, kind: 'boulder', label: '!' });
    if (t.accel && k > 0 && k % 16 === 0 && this.bpm < t.accel) { this.bpm = Math.min(t.accel, this.bpm * 1.06); this.emit('tempo', { bpm: this.bpm, at: n }); }
    if (t.hush && this.spot(n) === 'r') this.addAccord(-t.hush);
  }

  dash(who, beat) {
    const A = this.a[who];
    if (beat < A.dodgeCd || this.over || this.brk) { this.emit('cooldown', { who, id: 'dash' }); return false; }
    A.dodge = beat + 1; A.dodgeCd = beat + (who === 'p' && this.mod.dodgeCd || 4); this.emit('dash', { who }); return true;
  }

  // Up to three useful next chords, for the hint row.
  suggest(who, beat, shift) {
    const out = [];
    for (let d = 1; d <= 7; d++) {
      const ch = this.key.chord(d, { shift }), f = this.forecast(who, ch, beat);
      let label = null, w = 0;
      if (f.kind === 'release') { label = (f.stolen ? 'Steal ' : 'Release ') + Math.round(this.tension); w = 50 + this.tension; }
      if (f.kind === 'plagal') { label = 'Heal ' + Math.max(1, Math.round((3 + this.tension * .5) * MEND)); w = this.a[who].hp < this.a[who].max * .6 ? 60 : 22; }
      if (f.kind === 'deceive') { label = 'Slip past'; w = this.a[this.foe(who)].ward > 8 ? 85 : 34; }
      if (f.kind === 'build' && !f.same) {
        label = ch.func === 'D' ? 'Sharpen' : 'Gather'; w = ch.func === 'D' ? (f.prep ? 48 : 26) : (this.last && this.last.func === 'S' ? 4 : 30 - this.tension * .3);
        if (d === 7 || ch.q === 'dim') w -= 8;
      }
      if (f.kind === 'ground' && !f.same) { label = 'Settle'; w = 8; }
      if (f.prog && ['storm', 'andalusian', 'vamp', 'doowop'].includes(f.prog)) { label = CP.SPELL[f.prog].name; w = 120; }
      if (label) out.push({ deg: d, num: ch.num, label, w, func: ch.func });
    }
    return out.sort((x, y) => y.w - x.w).slice(0, 3);
  }

  // ---- time --------------------------------------------------------------
  update(beat) {
    if (this.over) return;
    this.beat = beat;
    if (this.brk && beat >= this.brk.at) this.enterPhase();
    if (this.soloStat && beat >= this.soloUntil) { const q = this.soloStat; this.soloStat = null; this.phase0 = Math.ceil(beat / 4 - .01) * 4; this.first = 'r'; this.curSpot = null; this.emit('soloend', q); }
    if (this.chips) { const due = this.chips.filter(c => c.at <= beat); this.chips = this.chips.filter(c => c.at > beat); for (const c of due) this.hit(c.who, this.foe(c.who), c.dmg, { small: true }); }
    for (const p of [...this.proj]) if (p.at + (p.to === 'p' && !p.sh ? this.grace : 0) <= beat && !this.over) { this.proj.splice(this.proj.indexOf(p), 1); this.impact(p); }
    while (this.nextTick <= beat && !this.over) { this.tick(this.nextTick); this.nextTick++; }
    if (this.duet) this.duetUpdate(beat);
    const s = this.spot(beat);
    if (s !== this.curSpot && !this.duet && beat >= this.phase0) { this.curSpot = s; this.turnAt = beat - .5; this.volley = 0; this.emit('spot', { who: s }); }
  }
  tick(n) {
    this.emit('beat', { n, spot: this.spot(n) });
    for (const w of ['p', 'r']) { const A = this.a[w]; if (A.dot > 0) { A.dot--; this.hit(this.foe(w), w, 3, { small: true, dot: true }); if (this.over) return; } if (n % 4 === 0 && A.ward > 0) A.ward = Math.max(0, A.ward - 1.5); }
    if (this.duet || this.lesson || this.brk) return;
    this.traitTick(n);
    if (this.mod.regen && n % 4 === 0 && this.spot(n) === 'r') { const A = this.a.p; if (A.hp < A.max) A.hp = Math.min(A.max, A.hp + 1.2 * this.mod.regen); }
    if (n - this.tensionBeat > 6 && this.tension > 0) this.tension = Math.max(0, this.tension - 2);
    const sp = this.spot(n), A = this.a[sp];
    if (n > this.phase0 && n - Math.max(A.lastChordBeat, A.lastNoteBeat) > 3) this.addAccord(-.8);
    if (this.snapAt != null && n >= this.snapAt) {
      const w = this.snapBy; this.tension = 0; this.fedX = 0; this.snapAt = null; this.addAccord(-12);
      this.emit('snap', { who: w }); this.hit(this.foe(w), w, 15, {}); if (this.over) return;
    }
    if (this.feat.duet && this.accord >= 100 && n >= this.phase0 && (n - this.phase0) % CP.PHRASE === 0 && !this.proj.length && !this.soloing(n)) this.startDuet(n);
  }
  impact(p) {
    const T = this.a[p.to];
    if (T.dodge >= p.at && T.dodge - 1.05 - this.grace <= p.at) { T.dodge = -9; if (!(p.to === 'p' && this.mod.dodgeFree)) T.streak = Math.floor(T.streak / 2); this.emit('dodged', { who: p.to, p }); return; }
    if (T.mirror >= p.at - .05 && !p.noMirror) { T.mirror = -9; this.emit('reflect', { who: p.to, p }); this.launch(p.to, p.dmg * .9, p.at, { kind: p.kind, noMirror: true, label: p.label }); return; }
    let dmg = p.dmg, perfect = false, blocked = 0;
    if (p.sh) {
      const g = p.sh.g, w = this.m(p.to, 'ward'); dmg *= { perfect: 0, good: .15, early: .4 }[g] / w; blocked = p.dmg - dmg; T.st.blocked += blocked; this.addAccord(g === 'perfect' ? 5 : 2);
      this.emit('impact', { p, who: p.to, dmg: dmg * SCALE, blocked, perfect: g === 'perfect', sh: g });
      if (g === 'perfect') this.launch(p.to, p.dmg * .4, p.at, { kind: 'release', noMirror: true, label: '↩', flight: 1 });
      if (dmg > 0) this.hit(p.from, p.to, dmg, { direct: true }); return;
    }
    if (T.veil) { dmg *= .5; T.veil = 0; this.emit('veiled', { who: p.to }); }
    if (!p.pierce && T.ward > 0) {
      perfect = Math.abs(T.wardBeat - p.at) <= .55 || (p.at - T.wardBeat > 0 && p.at - T.wardBeat < 1.05);
      if (perfect) { blocked += dmg * .55; dmg *= .45; }
      const ab = Math.min(T.ward, dmg); T.ward -= ab; dmg -= ab; blocked += ab; T.st.blocked += blocked;
    }
    this.emit('impact', { p, who: p.to, dmg: dmg * SCALE, blocked, perfect });
    if (dmg > 0) this.hit(p.from, p.to, dmg, { direct: true });
  }
  hit(from, to, dmg, o) {
    const T = this.a[to];
    if (o.small && T.ward > 0 && !o.dot) { const ab = Math.min(T.ward, dmg); T.ward -= ab; dmg -= ab; }
    dmg *= SCALE;
    if (dmg <= 0) return;
    if (this.lesson) dmg = Math.min(dmg, Math.max(0, T.hp - T.max * .25));
    if (this.safe.includes(to)) dmg = Math.min(dmg, Math.max(0, T.hp - 1));
    let brk = false; const ph = to === 'r' && this.phases[0];
    if (ph && T.hp - dmg <= T.max * ph.at) { dmg = Math.max(0, T.hp - T.max * ph.at); brk = true; }
    if (to === 'p' && T.hp - dmg <= 0 && this.mod.second && !this.breathed) { this.breathed = 1; dmg = Math.max(0, T.hp - T.max * .25); T.hp = Math.max(T.hp, T.max * .25); this.addWard('p', 25, this.beat); this.emit('second', {}); }
    T.hp = Math.max(0, T.hp - dmg); this.a[from].st.dealt += dmg;
    this.emit('hurt', { who: to, dmg, ...o });
    if (brk) return this.breakPhase();
    if (to === 'r' && T.hp <= 0 && this.finale && !this.finaleOn) { T.hp = 1; this.finaleOn = true; return this.startFinale(); }
    if (this.finaleOn && T.hp <= 0) { T.hp = 1; return; }
    if (T.hp <= 0) { this.over = from; this.emit('over', { winner: from }); }
  }

  // ---- the duet ----------------------------------------------------------
  // When the shared Accord fills, both bards must play one written melody together.
  startDuet(n, easy) {
    const degsOf = { major: [1, 4, 5, 1], harmonic: [1, 4, 5, 1], dorian: [1, 4, 7, 1], phrygian: [1, 2, 7, 1], mixolydian: [1, 7, 4, 1] }[this.key.mode] || [1, 4, 5, 1];
    const chords = degsOf.map(d => this.key.chord(d)), start = n + 4, notes = [];
    const R = easy ? [[0, 2], [0, 2], [0, 2], [0]] : [[0, 1, 2, 2.5, 3], [0, 1, 1.5, 2, 3], [0, .5, 1, 2, 3], [0, 1]];
    let cur = 3;
    chords.forEach((ch, i) => {
      for (const o of R[i]) {
        const strong = o % 2 === 0; let d;
        if (strong) { const o2 = [...ch.degs].sort((a, b) => dist(a, cur) - dist(b, cur)); d = o2[0] === cur ? o2[1] : o2[0]; }
        else d = CP.wrap(cur + (this.rng() < .5 ? 1 : -1));
        cur = d; notes.push({ b: start + i * 4 + o, degs: [d], ch, hit: null });
      }
    });
    notes.push({ b: start + 14, degs: this.key.chord(CP.MODES[this.key.mode].func[2] === 'D' ? 2 : 5).degs, ch: this.key.chord(5), gem: CP.MODES[this.key.mode].func[2] === 'D' ? 2 : 5, hit: null });
    notes.push({ b: start + 16, degs: this.key.chord(1).degs, ch: this.key.chord(1), gem: 1, hit: null });
    this.duet = { n, start, end: start + 17, notes, chords }; this.duets++;
    this.tension = 0; this.snapAt = null; this.lock = null; this.call = null;
    this.emit('duet', this.duet);
  }
  duetPlay(uniq, beat) {
    const D = this.duet, w = .2 * this.window / this.spb();
    let best = null;
    for (const n of D.notes) if (n.hit == null && Math.abs(n.b - beat) < w && n.degs.length === (uniq.length >= 3 ? 3 : 1) && (uniq.length >= 3 ? n.degs.every(d => uniq.includes(d)) : uniq.includes(n.degs[0]))) if (!best || Math.abs(n.b - beat) < Math.abs(best.b - beat)) best = n;
    this.emit('strike', { who: 'p', degs: uniq, uniq, beat, g: best ? 'good' : 'loose', err: null });
    if (best) { const e = Math.abs(best.b - beat) * this.spb(); best.hit = e < .075 * this.window ? 1 : .75; this.emit('duethit', { n: best }); if (best.gem) this.last = { ...best.ch, by: 'p', beat }; }
    return { duet: !!best };
  }
  duetUpdate(beat) {
    const D = this.duet, w = .2 * this.window / this.spb();
    for (const n of D.notes) if (n.hit == null && beat > n.b + w) { n.hit = 0; this.emit('duetmiss', { n }); }
    if (beat >= D.end) {
      const score = D.notes.reduce((s, n) => s + n.hit * (n.gem ? 2 : 1), 0) / D.notes.reduce((s, n) => s + (n.gem ? 2 : 1), 0);
      if (D.finale) { this.duet = null; if (score >= .45) { this.over = 'p'; this.a.r.hp = 0; this.emit('duetend', { score, won: true, finale: true }); this.emit('over', { winner: 'p' }); } else { this.finaleOn = false; this.a.r.hp = this.a.r.max * .14; this.accord = 60; this.phase0 = Math.ceil((beat + 2) / 4) * 4; this.first = 'p'; this.curSpot = null; this.emit('duetend', { score, won: false, finale: true }); } return; }
      const won = score >= .6; this.duet = null; this.accord = 35;
      this.phase0 = Math.ceil((beat + 2) / 4) * 4; this.first = won ? 'p' : 'r'; this.curSpot = null; this.last = null;
      this.a.p.hist = []; this.a.r.hist = [];
      this.emit('duetend', { score, won });
      if (won) this.launch('p', 14 + 24 * score, beat, { kind: 'release', pierce: true, noMirror: true, label: 'Duet' });
      else this.launch('r', (8 + 22 * (1 - score)) * this.rivalPower, beat, { kind: 'release', noMirror: true, label: 'Duet' });
    }
  }
};
const dist = (a, b) => Math.min((a - b + 7) % 7, (b - a + 7) % 7);
const L = (d) => d.last && d.last.num;
}
