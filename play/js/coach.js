// The coach: teaches one rule per fight, and lights the one button that matters now.
// A ring closes on the button and meets it on the beat. Each light fades out once the
// player does that move well by themselves, and returns if they start missing it.
{
const CP = globalThis.CP;
CP.ORDER = ['moth', 'toad', 'pell', 'wraith', 'crab', 'vesper', 'magpie', 'imp', 'orsino', 'golem', 'imp2', 'umbral', 'tacet'];
CP.feats = l => ({ steal: l >= 1, duet: l >= 0, shift: l >= 3, step: l >= 3, solo: l >= 4, call: l >= 6 });
CP.NEWS = {
  moth: ['A real one', 'Just like Flit: attack while the bar is gold, and raise your shield while it is red.'],
  toad: ['It stops on red', 'Just like Hiccup: when it stops, tap gold.'],
  pell: ['A real rival', 'Everything the small ones taught you, all in one duel.'],
  crab: ['Solos', 'Good timing charges the round button by your strings.'],
  magpie: ['Calls', 'Play a rival’s tune back for a strong ward.'],
};
const NEED = 6, BACK = 2;
CP.Coach = class {
  constructor(save, lattice) { this.save = save; this.L = lattice; }
  on(k) { if (this.force) return this.force.includes(k); const s = this.save; return s.guide === 'on' || (s.guide !== 'off' && !s.coach[k + 'Off']); }
  score(k, x) {
    const c = this.save.coach; c[k] = Math.max(0, Math.min(NEED + 2, (c[k] || 0) + x));
    if (c[k] >= NEED) c[k + 'Off'] = 1; else if (c[k] <= BACK) c[k + 'Off'] = 0;
  }
  skip() { const s = this.save; for (const k of CP.TRAINING) s.nodes.hedgerow[k] = 1; s.know = 99; s.story.hBlock = s.story.hSteal = 1; s.coach = { block: NEED, steal: NEED, chord: NEED, blockOff: 1, stealOff: 1, chordOff: 1 }; }
  reset() { const s = this.save; s.coach = {}; delete s.story.hBlock; delete s.story.hSteal; }
  start(M) { this.M = M; this.gap = 0; this.rings = false; this.feeds = []; this.fedL = null; this.force = null; this.holdFor = null; this.singAt = null; this.phr = 0; this.did = 0; this.stolen = 0; this.blocked = 0; this.flip = 0; this.clear(); }
  clear() { this.L.cue(null); const b = document.querySelector('#step'); b.classList.remove('cue'); for (const n of this.feeds || []) if (n.el) n.el.remove(); this.feeds = []; }

  event(t, e) {
    const M = this.M; if (M && t === 'spark') this.fedNote(e.deg, M.duel.beat); if (!M || M.kind !== 'duel') return; const d = M.duel;
    if (t === 'impact' && e.who === 'p') { this.score('block', e.blocked > 0 ? 1 : e.p.pierce ? 0 : -2); if (e.blocked > 0) this.block(); }
    if ((t === 'dodged' || t === 'reflect') && e.who === 'p') { this.score('block', 1); this.block(); }
    if (t === 'spell' && e.who === 'p' && e.id === 'steal') { this.score('steal', 1); this.save.story.hSteal = 1; if (++this.stolen >= 2 && M.ai && M.ai.teach === 'steal') this.graduate(); }
    if (t === 'spell' && e.who === 'r' && ['authentic', 'full', 'turnaround'].includes(e.id) && this.open) this.score('steal', -1);
    if (t === 'chord' && e.who === 'p') { this.did = 1; if (['release', 'plagal', 'deceive'].includes(e.f.kind)) this.score('chord', 1); }
    if (t === 'snap' && e.who === 'p') this.score('chord', -2);
    if (t === 'spot') { if (e.who === 'r' && this.phr && !this.did) this.score('chord', -2); this.phr = e.who === 'p'; this.did = 0; }
  }
  block() { this.save.story.hBlock = 1; if (++this.blocked >= 3 && this.M.ai && this.M.ai.teach === 'block') this.graduate(); }
  // The first fights bend their rules to teach. Once the lesson lands, they play for real.
  graduate() { const M = this.M; M.ai.teach = null; M.duel.slow = 0; if (M.spec.id !== 'moth') M.duel.traits = M.spec.traits || {}; }

  threat(b) {
    const d = this.M.duel, A = d.a.p, inc = d.proj.filter(p => p.to === 'p').sort((x, y) => x.at - y.at)[0];
    if (!inc || inc.at - b > 2.2) return null;
    const safe = inc.sh || A.dodge >= inc.at || (A.mirror >= inc.at && !inc.noMirror) || (!inc.pierce && A.ward > 0 && inc.at - A.wardBeat < 1.05);
    return safe ? null : inc;
  }
  opening(b) {
    const d = this.M.duel, L = d.last; if (!this.M.feat.steal || !L || L.by !== 'r' || L.func !== 'D' || d.tension <= 12 || b - L.beat > 7.5 || (d.lock && d.lock.by === 'r' && b < d.lock.until)) return null;
    // If its own gold is one beat away there is nothing to take: it is about to fire.
    const st = Math.round(L.beat) + 1; return this.queue().some(x => x.t === 'chord' && x.deg === 1 && x.b > L.beat && x.b <= st + .1) ? null : st;
  }
  queue() { return this.M.ai ? this.M.ai.q : this.M.q ? this.M.q() : []; }
  gemOk(deg) { const g = this.L.gems.find(g => g.deg === deg); return g && !g.pads.some(i => this.L.muted.includes(i)); }
  // Beginners get the plain sentence: gather, sharpen, release. Later, the best move there is.
  chord(b) {
    const d = this.M.duel, L = d.last, live = L && b - L.beat <= 7, c = this.save.coach.chord || 0, key = d.key; let deg;
    if (c >= 3 && this.save.know >= 2) { const s = d.suggest('p', b, false)[0]; deg = s && s.deg; }
    else if (live && L.func === 'D' && d.tension > 4) deg = 1;
    else if (live && L.func === 'S') deg = [5, 2, 7].find(q => key.chord(q).func === 'D');
    else { deg = c % 2 ? 2 : 4; if (key.chord(deg).func !== 'S') deg = 4; }
    // Two beats a chord for the first attack. If there is time left over, a second one goes twice as fast.
    const last = d.a.p.lastChordBeat, quick = !d.forced && d.volley > 0; let at = Math.round(last) + (quick ? 1 : this.gap || 2); if (at < b - .35) at = quick ? Math.ceil(b - .35) : Math.ceil((b - .35 - d.phase0) / 2) * 2 + d.phase0;
    // Do not start a sentence there is no time to finish.
    const f = deg && key.chord(deg).func, left = d.forced ? 99 : d.nextSwap(b) - at; if (!deg || d.spot(at + .01) !== 'p' || d.spot(b + .4) !== 'p' || !this.gemOk(deg) || (f === 'S' && left < (quick ? 2.9 : 5)) || (f === 'D' && left < (quick ? 1.9 : 3))) return null;
    return { deg, at };
  }

  // The reader: what the rival is doing in plain words, and what to press about it.
  // quiet leaves the answer out, for the moments when the player has to find it.
  tell(b, quiet) {
    const M = this.M, d = M.duel, who = M.spec.short, L = d.last; if (d.duet || d.brk || d.over || d.soloing(b) || (!d.forced && b < d.phase0 - 1)) return null;
    const inc = d.proj.filter(p => p.to === 'p' && p.at > b).sort((x, y) => x.at - y.at)[0], A = d.a.p;
    const say = (k, a, b2, o) => Object.assign([k, a, quiet ? '' : b2 || ''], o);
    if (inc) return inc.sh || (!inc.pierce && A.ward > 0 && inc.at - A.wardBeat < 1.6) ? say('ok', 'Shield is up') : say('atk', who + ' fired!', inc.pierce ? 'Press Step' : 'Raise your shield');
    const st = this.opening(b); if (st != null && d.tension > 12 && b > st - .6) return say('open', who + ' left the orb', 'Tap gold I to take it');
    const t = performance.now(), nag = t - (this.nag || -9e9) < 1500;
    if (d.overstrung()) return say('last', 'Overstrung!', 'Tap gold I now');
    if (d.spot(b) === 'r') {
      const f = L && L.by === 'r' && b - L.beat < 3 ? L.func : '', sings = this.sings();
      return say(f === 'S' ? 'S' : f === 'D' ? 'D' : 'r', nag ? 'Chords are asleep' : f === 'S' ? who + ' gathers' : f === 'D' ? who + ' sharpens' : who + '’s turn', sings ? d.along.some(n => n.hit == null) ? 'Tap the rings to fill Duet' : 'Listen' : M.spec.rest || 'Get ready');
    }
    // The player's own turn: one attack drawn as three buttons, with the notes fed between them.
    const mine = d.proj.find(p => p.to === 'r' && p.volley), hit = this.hitN && t - this.hitN.t < 900 ? this.hitN : null, left = d.forced ? 99 : d.nextSwap(b) - b;
    if (mine) return say('fire', 'Attack ' + mine.volley + ' fired!'); if (hit) return say('fire', hit.b ? 'They blocked it' : 'Hit!', '−' + hit.n);
    const live = L && L.by === 'p' && b - L.beat < 7 && d.tension > 4, n = live ? L.func === 'D' ? 2 : L.func === 'S' ? 1 : 0 : 0, k = d.volley, num = q => d.key.chord(q).num, dom = [5, 2, 7].find(q => d.key.chord(q).func === 'D') || 5;
    if (n === 2 && left < 1.9) return say('last', 'Last beat', 'Tap gold I to fire'); if (!n && left < 2.6) return say('p', 'Turn is ending', 'Get ready');
    return say('p', 'Attack ' + (k + 1), '', { slots: { n, gaps: n ? d.gaps : [0, 0], num: [num(4), num(dom), num(1)], x: k ? k > 1 ? '×1.5' : '×1.25' : '' }, lit: n && d.sparks < 4 ? L.degs : null });
  }

  // ---- singing along ----
  // On the rival's turn, rings close on notes of whatever chord is sounding. Catching them fills the Duet bar.
  sings() { const M = this.M; return M.kind === 'duel' ? !!M.feat.duet : M.kind === 'trial' ? !!M.sing : false; }
  sing(b) {
    const d = this.M.duel, w = .22 * d.window / d.spb(); for (const n of d.along) if (n.hit == null && b > n.b + w) n.hit = 0; d.along = d.along.filter(n => n.hit == null || n.el);
    const drop = from => { for (const n of d.along) if (n.hit == null && n.b > from) { n.hit = 0; n.drop = 1; } };
    if (!this.sings() || d.duet || d.brk || d.over || d.soloing(b)) { drop(-99); this.singAt = null; return; }
    const inc = d.proj.find(p => p.to === 'p' && !p.sh), st = this.opening(b); if (inc || st != null || d.overstrung()) { drop(-99); this.singAt = Math.ceil(inc ? inc.at : b) + 1; return; }
    if (this.singAt == null || this.singAt < b + .9) this.singAt = Math.ceil(b + .9);
    while (this.singAt <= b + 1.9) {
      const n = this.singAt++, k = d.forced ? 2 : (n - d.phase0) % CP.PHRASE; if (n < d.phase0 || d.spot(n) !== 'r' || k < 1) continue;
      const q = this.queue().filter(x => x.t === 'chord' && x.b <= n + .01).pop();
      // Its gold is about to turn into an attack: leave the hands free for the shield.
      // Likewise when it means to stop on red: from then on, the gold button is the thing to look at.
      const before = this.queue().filter(x => x.t === 'chord' && q && x.b < q.b).pop(), prev = before || (d.last && d.last.by === 'r' ? d.last : null);
      const from = q || (d.last && d.last.by === 'r' ? { deg: d.last.deg, b: d.last.beat } : null), gold = q => this.queue().some(x => x.t === 'chord' && x.deg === 1 && x.b > q.b && x.b <= q.b + 1.1);
      if (this.M.kind === 'duel' && from && ((from.deg === 1 || from.deg === 6) ? q && n - from.b < 2 && (from.deg === 6 || (prev && d.key.chord(prev.deg).func === 'D')) : this.M.feat.steal && d.key.chord(from.deg).func === 'D' && n - from.b >= 1 && n - from.b < 7.5 && !gold(from))) continue;
      const D = q ? d.key.chord(q.deg, { shift: q.shift }).degs : d.last ? d.last.degs : [1, 3, 5], muted = g => CP.PADS.some((x, i) => x === g && this.L.muted.includes(i)), c = this.singD || 3;
      const deg = D.filter(g => !muted(g)).sort((x, y) => near(x, c) - near(y, c)).find(g => g !== c); if (!deg) continue; this.singD = deg; d.along.push({ b: n, degs: [deg], hit: null, sing: 1 });
    }
  }

  // ---- feeding the orb ----
  // Between the player's own chords, gold rings close on lit cells to show where extra notes fit. Missing one costs nothing.
  feed(b) {
    const d = this.M.duel, L = d.last, F = this.feeds, w = .3; const mine = L && L.by === 'p' && L.func !== 'T' && d.spot(b) === 'p' && d.tension > 0 && !d.duet && !d.brk && !d.over && !d.soloing(b);
    const show = this.rings || (this.M.kind === 'duel' && this.on('chord') && !d.volley);
    if (this.fedL !== L) { for (const n of F) n.hit = n.hit == null ? 0 : n.hit; this.fedL = L;
      if (mine && show) { const gap = this.gap || 2, at = Math.round(L.beat); let c = L.degs[0]; for (let i = 1; i < gap; i++) { const deg = L.degs[i % 3]; if (d.spot(at + i) === 'p' && !CP.PADS.some((x, k) => x === deg && this.L.muted.includes(k))) F.push({ b: at + i, degs: [deg], hit: null, feed: 1 }); } } }
    for (const n of F) if (n.hit == null && (!mine || b > n.b + w)) n.hit = 0;
    this.L.approach(F, b); this.feeds = F.filter(n => n.hit == null || n.el);
  }
  fedNote(deg, b) { const n = this.feeds.find(n => n.hit == null && Math.abs(n.b - b) < .45); if (n) n.hit = 1; }

  // Called every frame with the beat the player hears. Returns a reason to hold the music, if any.
  frame(b) {
    const M = this.M, d = M.duel, S = this.save.story; let cue = null, step = false, hold = null; this.open = false; this.sing(b); this.feed(b);
    if (!d.duet && !d.brk && !d.soloing(b) && !d.over) {
      const inc = this.threat(b), st = inc ? null : this.opening(b); this.open = st != null && b > st + .2;
      if (inc) {
        if (inc.pierce) { if (this.on('block') && M.feat.step && b >= d.a.p.dodgeCd && inc.at - b < 1.02) step = true; }
        else {
          const first = this.holdFor != null ? this.holdFor === 'block' : !S.hBlock && this.save.guide !== 'off';
          if (d.strict) { if (first && b >= inc.at - .03) hold = { kind: 'block', beat: inc.at }; }
          else if (first || this.on('block')) { const s = this.L.studs.filter(s => s.kind === 'fifth' && ![s.a, s.b].some(i => this.L.muted.includes(i))).sort((x, y) => Math.abs(x.a - 3) - Math.abs(y.a - 3))[0]; if (s) { cue = { key: 'b' + inc.id, stud: this.L.studs.indexOf(s), u: (inc.at - b) / 2.2 }; if (first && b >= inc.at - .03) hold = { kind: 'block', beat: inc.at }; } }
        }
      } else if (st != null) {
        const first = this.holdFor != null ? this.holdFor === 'steal' : !S.hSteal && this.save.guide !== 'off' && d.tension > 18;
        if ((first || this.on('steal')) && this.gemOk(1)) { cue = { key: 's' + st, gem: 1, u: st - b, gold: 1 }; if (first && b >= st - .03) hold = { kind: 'steal', beat: Math.max(st, b) }; }
      } else if (d.overstrung() && this.gemOk(1)) { const u = Math.ceil(b - .15) - b; cue = { key: 'o' + Math.ceil(b - .15), gem: 1, u, gold: 1 };
      } else if (this.on('chord') && (d.forced ? d.forced === 'p' : b >= d.phase0 - 2)) { const c = this.chord(b); if (c && c.at - b < 1.6) cue = { key: 'c' + c.at + c.deg, gem: c.deg, u: (c.at - b) / 1.6 }; }
      // The very first ring to sing along with waits until it is caught.
      const n0 = !hold && !S.hJoin && this.save.guide !== 'off' && d.along.find(n => n.hit == null); if (n0 && b >= n0.b - .03) { const i = this.L.pads.filter(p => p.deg === n0.degs[0]).sort((x, y) => Math.abs(x.i - 4) - Math.abs(y.i - 4))[0].i; hold = { kind: 'join', beat: n0.b, deg: n0.degs[0] }; cue = { key: 'j' + n0.b, pad: i, u: 0 }; }
      // The orb leans towards whoever may fire it next.
      const L = d.last; this.pull = !L || L.func !== 'D' || d.tension < 6 ? 0 : L.by === 'r' ? (b - L.beat > .8 && M.feat.steal ? -1 : 1) : d.spot(b) === 'p' ? -1 : M.feat.steal ? 1 : -1; this.mine = st != null && b >= st - .2;
    } else { this.pull = 0; this.mine = false; }
    this.cap = hold && hold.kind === 'block' || (!S.hBlock && this.save.guide !== 'off') ? .7 : 0; this.L.cue(cue); const e = document.querySelector('#step'); if (e._c !== step) { e._c = step; e.classList.toggle('cue', step); }
    return hold;
  }
};
const near = (a, b) => Math.min((a - b + 7) % 7, (b - a + 7) % 7);
CP.HOLD = {
  block: ['Shield!', 'A red diamond is an attack, and this is where it lands. Tap the shield.'],
  steal: ['Take it!', 'They filled the orb and left it. Your gold button is awake: tap it, and the attack is yours.'],
  join: ['Sing along', 'On their turn your chord buttons sleep. Tap the cell in the ring instead. Every ring you catch fills the Duet bar at the top.'],
};
}
