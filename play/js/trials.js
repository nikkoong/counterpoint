// Training on the first road. Each small creature teaches one part of a duel, a step at a time,
// using the real rules, bar and spells. Nobody can lose one of these.
{
const CP = globalThis.CP;
const mine = (...ids) => (t, e) => t === 'spell' && e.who === 'p' && ids.includes(e.id), ATTACK = ['authentic', 'full', 'turnaround'];
const blocked = (t, e) => t === 'impact' && e.who === 'p' && e.blocked > 0, won = (t, e) => t === 'over' && e.winner === 'p';
const hp = x => Math.max(1, Math.round(x)), more = d => Math.max(hp(d.lastBare) + 1, Math.round(d.lastHit));
// What the creature plays: [beat, degree] is a chord, [beat, degree, 1] a single note.
// Gold follows red at once when it means to fire, and never comes when it stops.
const FIRE = [[0, 4], [2, 5], [3, 1]], FAST = [[0, 4], [1, 5], [2, 1]], STOP = [[0, 4], [2, 5]], at = (P, k) => P.map(([b, ...x]) => [b + k, ...x]);

CP.TRIALS = {
  snail: { name: 'Old Grumble', species: 'snail', inst: 'reed', learn: 'Your turn', rest: 'Rest', act: 'Knock on the shell', goal: 'A snail is blocking the road', steps: [
    { t: 'Crack the shell', s: 'Green, red, gold. Press each one as its ring closes.', turn: 'p', force: ['chord'], n: 1, on: mine('full', 'turnaround'), r: 'That is one attack. It fired the moment you pressed gold.' },
    { t: 'Add a note', s: 'Green again. Then tap a lit cell when the small ring closes on it. That note goes into the orb. Then red, and gold.', turn: 'p', force: ['chord'], n: 1, sparks: 1, rings: 1, on: (t, e, d) => mine(...ATTACK)(t, e) && d.lastFed >= 1, miss: 'It fired with no extra notes in it. Tap a lit cell after green or red.', r: d => `Chords alone would have hit for ${hp(d.lastBare)}. Your ${d.lastFed > 1 ? d.lastFed + ' notes' : 'note'} made it ${more(d)}.` },
    { t: 'As many as you like', s: 'Notes are a bonus. Play none, one, or up to four after each chord. Any time counts, and on the ring counts double. Try three.', turn: 'p', force: ['chord'], n: 1, sparks: 3, rings: 1, gap: 4, on: (t, e, d) => mine(...ATTACK)(t, e) && d.lastFed >= 3, miss: 'It fired. This time put three notes in before gold.', r: d => `${d.lastFed} notes took it from ${hp(d.lastBare)} to ${more(d)}. From now on, you choose how many.` },
    { t: 'Two in one turn', s: 'Fire once, then go again, faster, before the gold bar runs out. Skip the extra notes if you need the time.', turn: 'both', force: ['chord'], len: 16, play: () => [[8, 1, 1], [10, 3, 1], [12, 5, 1], [14, 3, 1]], n: 1, on: (t, e) => t === 'spell' && e.who === 'p' && e.volley > 1, once: 'One that time. Start the next green right after your gold.', r: 'Fire as often as you can fit in. Each one after the first hits harder.' },
    { t: 'Take turns', s: 'Attack while the bar is gold. When it turns red, your chord buttons fall asleep.', turn: 'both', force: ['chord'], rings: 1, hp: 17, len: 16, play: () => [[8, 1, 1], [9, 2, 1], [10, 3, 1], [12, 5, 1], [13, 3, 1], [14, 1, 1]], n: 1, on: won, r: 'Red was its turn. All it did was hum. The next one bites.' },
  ] },
  mothling: { name: 'Flit', species: 'mothling', inst: 'buzz', learn: 'Blocking', act: 'Face the mothling', goal: 'A mothling flutters ahead', steps: [
    { t: 'Watch what it does', s: 'It attacks just like you: green, red, gold.', turn: 'r', force: ['block'], hold: 'block', len: 12, play: () => FIRE, n: 1, on: blocked, r: 'Its gold fires a red diamond. Enemy shots fly slower than yours, so you have time to raise the shield.' },
    { t: 'Shield up', s: 'Tap the shield when a diamond comes. Try to tap just as the ring closes.', turn: 'r', force: ['block'], len: 8, play: () => FAST, n: 2, unit: 'blocked', on: blocked, miss: 'That one got through. Tap the shield as soon as you see it.', r: 'Early still works. Right on time sends some of it back.' },
    { t: 'Now both', s: 'Gold bar: attack. Red bar: get ready to shield.', turn: 'both', force: ['chord', 'block'], hp: 25, len: 16, play: () => at(FAST, 8), n: 1, on: won, r: 'Attack, then defend. That is half of every duel.' },
  ] },
  toadlet: { name: 'Hiccup', species: 'toadlet', inst: 'reed', learn: 'Stealing', act: 'Face the toadlet', goal: 'Something is hiccuping up ahead', steps: [
    { t: 'Listen for the stop', s: 'Look at the bar. A gold I after the red V would mean it fires. This one stops, so there is only an empty ring.', turn: 'r', force: ['steal'], hold: 'steal', len: 12, play: () => STOP, n: 1, on: mine('steal'), r: 'You share the glowing orb. They filled it, and you fired it.' },
    { t: 'Take it', s: 'Empty ring after the red? Your gold button wakes up there. Tap it.', turn: 'r', force: ['steal'], len: 8, play: () => STOP, n: 2, unit: 'stolen', on: mine('steal'), miss: 'You had it. Tap gold one beat after the red.', r: 'An orb left glowing is yours to take.' },
    { t: 'Fire or stop?', s: 'Look at what follows the red V on the bar. Gold I: it will fire, so shield. Empty ring: it stops, so tap your gold.', turn: 'r', quiz: true, len: 8, play: k => [STOP, FIRE, FIRE, STOP, FIRE, STOP][k % 6], n: 4, unit: 'read right', on: (t, e) => blocked(t, e) || mine('steal')(t, e), r: 'That is how you read an enemy. In a real duel their gold can come after the ring, so tap in the ring and get there first.' },
    { t: 'Use all three', s: 'Gold bar: attack. Red bar: shield or steal.', turn: 'both', force: ['chord', 'block', 'steal'], hp: 34, len: 16, play: k => at(k % 2 ? FAST : STOP, 8), n: 1, on: won, r: 'Attack, shield, steal. Now you know all three.' },
  ] },
  cricket: { name: 'Pip', species: 'cricket', inst: 'fiddle', learn: 'Playing together', act: 'Play with the cricket', goal: 'Somebody is practising', steps: [
    { t: 'Copy me', s: 'It plays three notes. Play them back.', turn: 'p', copy: [1, 2, 3], lit: true, len: 8, tell: false, r: 'You just had a conversation.' },
    { t: 'Now by ear', s: 'No lights this time. Listen, then copy.', turn: 'p', copy: [5, 4, 3], len: 8, tell: false, r: 'Good ears. That was going down: 5, 4, 3.' },
    { t: 'Sing along', s: 'Its turn: your chords are asleep. Tap each cell as its ring closes, and watch the Duet bar.', turn: 'r', join: true, hold: 'join', len: 16, play: () => [[0, 1], [1, 3, 1], [2, 5, 1], [3, 3, 1], [4, 4], [5, 6, 1], [6, 1, 1], [7, 6, 1], [8, 1], [9, 5, 1], [10, 3, 1], [11, 5, 1], [12, 4], [13, 6, 1], [14, 4, 1], [15, 6, 1]], n: 8, unit: 'rings caught', show: true, on: t => t === 'along', r: 'The Duet bar is full, and you filled it. Do this on every enemy’s turn.' },
    { t: 'The duet', s: 'A full bar starts a duet. Tap every ring as it closes.', turn: 'r', duet: true, show: true, tell: false, n: 1, on: t => t === 'duetend', r: 'In a real duel, play the duet well and it lands a big spell.' },
  ] },
};
for (const k in CP.TRIALS) Object.assign(CP.TRIALS[k], { id: k, tonic: 'C', mode: 'major', bpm: 72, swing: 0, band: 'folk', arena: 'meadow', loop: [1, 4, 1, 5], hp: 100, skill: {}, creature: true, short: CP.TRIALS[k].name.split(' ').pop() });

CP.Trials = class {
  constructor(H) { this.H = H; this.q = []; }
  get dark() { return !!(this.s && this.s.copy && !this.s.lit && !this.missed); }
  get M() { return this.H.M(); } get d() { return this.M.duel; }
  begin() { this.T = this.M.spec; this.set(this.M.ctx.step || 0); }
  set(i) {
    const { H, M, d } = this, s = this.s = this.T.steps[i], A = d.a, b = Math.max(0, Math.ceil(H.beat())), start = Math.ceil((b + 2) / 4) * 4;
    Object.assign(this, { i, n: 0, k: 0, ptr: 0, q: [], done: false, note: '', missed: false, cyc: s.turn === 'both' ? start : b + 3, sat: -1, last: -9, dueted: false });
    for (const w of ['p', 'r']) { A[w].max = w === 'r' ? s.hp || 100 : 100; A[w].hp = A[w].max; A[w].ward = 0; A[w].hist = []; A[w].notes = []; A[w].stale = {}; A[w].streak = 0; A[w].lastChordBeat = A[w].lastNoteBeat = -9; }
    d.tension = 0; d.last = null; d.lock = null; d.snapAt = null; d.over = null; d.call = null; d.chips = []; d.solo = 0; d.sparks = d.fed = d.lastFed = d.fedX = 0; d.gaps = [0, 0]; this.clear(true); this.shots = 0;
    // Nobody can lose here, and a creature only goes down when that is the point of the step. Overfilling the orb waits for a real duel.
    d.safe = s.on === won ? 'p' : 'pr'; d.cap = 99;
    d.lesson = s.turn !== 'both'; d.forced = s.turn === 'both' ? null : s.turn; d.first = 'p'; d.phase0 = s.turn === 'both' ? start : 0; d.curSpot = null; d.slow = 4; d.accord = s.duet ? 100 : s.join ? 8 : 30; d.alongV = s.join ? 11.5 : 8; d.along = []; d.volley = 0; M.sing = !!s.join; M.over = null;
    H.coach.start(M); H.coach.force = s.force || []; H.coach.rings = !!s.rings; H.coach.gap = s.gap || 0; H.coach.holdFor = s.hold || ''; H.stage(s); this.light(); this.card();
  }
  clear(all) { const d = this.d; for (const p of d.proj) if (all || p.to === 'p') this.H.world.endShot(p.id); d.proj = all ? [] : d.proj.filter(p => p.to !== 'p'); }
  light() {
    const s = this.s, L = this.H.lattice, on = !this.done; let pads = null;
    if (on && s.copy && this.sat >= 0 && (s.lit || this.missed)) pads = [CP.PADS.indexOf(s.copy[this.ptr])]; if (pads && s.copy[this.ptr] === 1) pads = [3];
    const L0 = this.d.last; if (on && s.sparks && L0 && L0.by === 'p' && L0.func !== 'T' && this.d.sparks < 4) pads = CP.PADS.map((g, i) => L0.degs.includes(g) ? i : -1).filter(i => i >= 0);
    L.hint(pads ? { pads } : null);
  }
  card() {
    const { s, H, T } = this, e = H.esc, end = this.i === T.steps.length - 1, tot = s.copy ? s.copy.length : s.sparks || s.n, now = s.copy ? this.ptr : s.sparks ? Math.min(s.sparks, this.d.fed) : this.n, unit = s.sparks ? 'notes fed' : s.unit || '';
    H.card(`<header><span class="dots" role="img" aria-label="Step ${this.i + 1} of ${T.steps.length}">${T.steps.map((x, i) => `<i class="${i < this.i || (i === this.i && this.done) ? 'on' : i === this.i ? 'at' : ''}"></i>`).join('')}</span><button class="quiet" data-x>${this.done && end ? '' : 'Skip'}</button></header><h2>${e(s.t)}</h2><p>${e(this.done ? typeof s.r === 'function' ? s.r(this.d) : s.r : this.note || s.s)}</p><footer>${this.done ? `<button class="go" data-n>${end ? H.last() : 'Next'}</button>` : tot > 1 && !s.duet ? `<span>${now} of ${tot} ${e(unit)}</span>` : ''}</footer>`, this.done, () => end ? H.leave(true) : this.set(this.i + 1), () => H.leave(true));
  }
  win() { if (this.done) return; this.done = true; this.q = []; this.clear(); this.H.coach.clear(); this.H.coach.pull = 0; this.H.chime(); this.light(); this.card(); }
  hit() { this.n++; this.note = ''; this.missed = false; if (this.s.quiz) this.H.coach.force = []; if (this.n >= this.s.n) this.win(); else this.card(); }
  miss(why) { if (this.done) return; this.missed = true; this.note = why || this.s.miss || ''; if (this.s.quiz) this.H.coach.force = ['block', 'steal']; this.card(); }

  event(t, e) {
    const s = this.s, d = this.d; if (!s) return;
    if (t === 'over') this.H.world.ko();
    if (this.done) return;
    if (s.copy && t === 'strike' && e.who === 'p' && this.sat >= 0) {
      this.last = d.beat; const ok = e.uniq.length === 1 && e.uniq[0] === s.copy[this.ptr];
      if (ok) this.ptr++; else { this.ptr = e.uniq.length === 1 && e.uniq[0] === s.copy[0] ? 1 : 0; this.missed = true; this.note = 'Nearly. Follow the lights.'; }
      if (this.ptr >= s.copy.length) this.win(); else { this.light(); this.card(); } return;
    }
    if (t === 'chord' && s.sparks) this.light(); if (t === 'spark' && s.sparks) { this.light(); this.card(); }
    if (t === 'spell' && e.who === 'p' && e.id === 'steal') this.took = true;
    if (t === 'spell' && e.who === 'p' && ATTACK.includes(e.id)) this.shots++; if (t === 'spot' && e.who === 'r') { if (s.once && this.shots === 1) this.miss(s.once); this.shots = 0; }
    if (s.on && s.on(t, e, d)) { if (s.sparks) this.H.fed(); this.hit(); } else if (s.sparks && mine(...ATTACK)(t, e)) this.miss(); else if (t === 'impact' && e.who === 'p' && s.turn === 'r') this.miss(s.quiz ? 'It fired. There was a gold I after the red, and that means shield.' : '');
  }
  // Called every frame. Returns a reason to hold the music, like the coach does.
  frame(a, beat, look) {
    const s = this.s, d = this.d, H = this.H; if (!s) return null; if (this.done) { this.clear(); this.M.sing = false; H.coach.sing(beat); return null; }
    d.a.r.ward = 0; if (d.chips) d.chips = d.chips.filter(c => c.who === 'p');
    if (s.duet) { if (!this.dueted && a >= this.cyc - 2) { this.dueted = true; d.startDuet(Math.ceil(a / 4) * 4, true); } return null; }
    // Line up the next few bars so the bar above the lute can show what is coming.
    if (a >= this.cyc - 4 && !this.q.length) {
      if (s.copy && beat - this.last < 4) this.cyc = Math.ceil(a) + 4;
      else { this.q = (s.copy ? s.copy.map((g, i) => [i, g, 1]) : s.play ? s.play(this.k) : []).map(([b, deg, one]) => ({ b: this.cyc + b, t: one ? 'note' : 'chord', deg, open: b === 0 || (s.turn === 'both' && b === 8) })); if (!this.q.length) this.q.push({ b: this.cyc, t: 'none', open: true }); this.took = false; this.k++; this.cyc += s.len || 8; }
    }
    while (this.q.length && this.q[0].b <= a + look) {
      const x = this.q.shift(), A = d.a.p; if (x.open) { if (s.turn === 'r') { if (d.tension > 8 && d.last && d.last.by === 'r' && d.last.func === 'D' && !s.join && !s.copy) this.miss(s.quiz ? 'It stopped. The ring after the red was empty, and that means tap gold.' : ''); d.tension = 0; d.last = null; A.ward = 0; H.world.tension(0); } if (A.hp < 45) A.hp = 70; if (s.on !== won && d.a.r.hp < 40) d.a.r.hp = d.a.r.max; }
      // Once the player has taken the orb there is nothing left to fire.
      if (x.t === 'chord' && !(x.deg === 1 && this.took)) d.play('r', d.key.chord(x.deg).degs, x.b, { noArp: true }); if (x.t === 'note') { d.play('r', [x.deg], x.b, { plain: true, noArp: true }); if (s.copy && !this.q.length) { this.sat = x.b; this.light(); } }
    }
    const h = H.coach.frame(beat); H.world.orbPull = H.coach.pull; return h;
  }
};
}
