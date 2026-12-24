// A hidden developer menu for playtesting. Tap the word Counterpoint on the title screen five times, or press ` on a keyboard.
// Everything in here runs on a copy of the save, so real progress is never touched.
{
const CP = globalThis.CP, $ = q => document.querySelector(q), KEY = 'counterpoint-dev';
const PLAY = ['vol', 'band', 'foe', 'offset', 'labels', 'motion', 'gfx', 'diff'];
CP.Dev = class {
  constructor(G) {
    this.G = G; this.on = false; this.real = null; this.opt = { tab: 0, god: 0, story: 0, walk: 0 }; try { Object.assign(this.opt, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
    this.openR = null; const b = this.tab = document.createElement('button'); b.id = 'dev'; b.textContent = 'Dev'; b.setAttribute('aria-label', 'Developer menu'); document.body.append(b); b.addEventListener('click', () => this.open());
    let n = 0, t0 = 0; $('#title h1').addEventListener('pointerdown', () => { const t = performance.now(); n = t - t0 < 700 ? n + 1 : 1; t0 = t; if (n >= 5) { n = 0; this.open(); } });
    addEventListener('keydown', e => { if (e.key === '`' && !e.repeat) { e.preventDefault(); this.shown ? this.close() : this.open(); } }); this.mark();
  }
  get save() { return this.G.save; } get J() { return this.G.J; } get shown() { return this.G.screen() === 'dev'; }
  keep() { try { localStorage.setItem(KEY, JSON.stringify(this.opt)); } catch {} this.mark(); }
  mark() { this.tab.classList.toggle('go', !!this.opt.tab); this.tab.classList.toggle('on', this.on); }

  // ---- the copy of the save ----
  begin() { if (this.on) return; this.G.store(); this.real = JSON.stringify(this.save); this.on = true; this.mark(); }
  put(o) { const s = this.save, k = Object.fromEntries(PLAY.map(q => [q, s[q]])); for (const q in s) delete s[q]; Object.assign(s, o, k); this.J.stale = true; }
  restore() { if (!this.on) return; this.put(JSON.parse(this.real)); this.on = false; this.real = null; this.G.store(); this.mark(); }
  fresh() { return CP.migrate(Object.assign(CP.blankSave(), { road2: 1, rules3: 1 })); }
  // The save somebody would have if they had just walked up to this spot.
  at(i, node) {
    const s = this.fresh(), T = s.story, R = CP.REGIONS; let shards = 0; Object.assign(T, { begun: 1, b_start: 1, start: 1, letter3: 1 }); s.quick = 1; s.region = i;
    const pass = (r, n) => {
      const d = s.nodes[r.id]; d[n.id] = 1; const id = n.t === 'boss' ? r.boss : n.foe;
      if (n.t === 'strix') { s.lessons[r.boss] = 1; T['l_' + r.boss] = 1; T['l' + R.indexOf(r)] = 1; shards += 10; }
      if (n.t === 'trial') { T['m_' + n.tr] = 1; shards += 8; if (n.tr === 'mothling') T.hBlock = 1; if (n.tr === 'toadlet') T.hSteal = 1; if (n.tr === 'cricket') T.hJoin = 1; }
      if (id) { s.wins[id] = 1; s.stars[id] = 3; T['f_' + id] = 1; s.know = Math.max(s.know, CP.ORDER.indexOf(id)); shards += n.t === 'boss' ? 42 : 22; }
      if (n.t === 'stone') shards += 15; if (n.t === 'bud') shards += 8; const x = n.t === 'chest' ? n.relic : n.t === 'shrine' ? n.pick[0] : null; if (n.t === 'chest') shards += 18; if (x) s.relics.push(x);
      // A camp is where shards turn into a better lute.
      if (n.t === 'camp') for (;;) { const k = Object.keys(CP.UPGRADES).sort((a, b) => (s.ups[a] || 0) - (s.ups[b] || 0))[0], c = CP.UPCOST[s.ups[k] || 0]; if (!c || c > shards) break; shards -= c; s.ups[k] = (s.ups[k] || 0) + 1; }
    };
    R.forEach((r, k) => { if (k < i) { r.nodes.forEach(n => pass(r, n)); s.nodes[r.id].seen = 1; T['b_' + r.id] = 1; } });
    if (node) { const r = R[i]; r.nodes.filter(n => n.z < node.z).forEach(n => pass(r, n)); s.nodes[r.id].seen = 1; T['b_' + r.id] = 1; }
    for (const [w, l] of [['pell', 'fiddle'], ['vesper', 'glass'], ['orsino', 'reed'], ['umbral', 'organ']]) if (s.wins[w]) s.lutes.push(l);
    s.worn = s.relics.slice(0, CP.slots(s)); s.shards = shards; s.earned = shards; if (s.wins.pell) s.coach = { block: 4, steal: 4, chord: 4 }; if (!this.opt.story) this.hush(s); return s;
  }
  // Mark every one-time scene as already seen.
  hush(s) { const T = s.story; for (const k in CP.STORY.lesson) T['l_' + k] = 1; for (const k in CP.STORY.meet) T['m_' + k] = 1; for (const k of [...Object.keys(CP.STORY.foe), ...Object.keys(CP.STORY.boss)]) T['f_' + k] = 1; for (const k in CP.STORY.book) T['b_' + k] = 1; }

  // ---- opening and closing ----
  open() {
    if (this.shown || !this.J) return; const { G, J } = this, M = G.M(); this.from = null; if (!this.opt.tab) { this.opt.tab = 1; this.keep(); }
    if (M && !M.over) { G.pause(true); this.from = 'match'; } else { if (M) G.quit(); if (J.on) { J.leave(); this.from = 'road'; } this.tidy(); } this.menu();
  }
  // Put away whatever scene was running.
  tidy() { const { J, G } = this; clearTimeout(J.wt); clearInterval(J.ty); clearTimeout(J.nx); clearTimeout(J.dt); J.talkQ = null; J.menuBack = null; document.body.classList.remove('story', 'talking'); $('#talk').className = ''; $('#iris').className = ''; $('#ask').className = ''; G.world.setInset(0); G.still(); }
  close() { const f = this.from; if (f === 'match' && this.G.M()) return this.G.resume(); if (f === 'road') return this.J.back(); this.G.title(); }
  // Leave whatever is running, load a save, then start something.
  run(save, fn) { const { G, J } = this; this.begin(); if (G.M()) G.quit(); if (J.on) J.leave(); this.tidy(); if (save) this.put(save); G.show('scene', ''); fn(); }

  // ---- jumping ----
  node(i, id, o = {}) {
    const { G, J } = this, r = CP.REGIONS[i], n = r.nodes.find(q => q.id === id), direct = !this.opt.story, ctx = { road: id };
    this.run(this.at(i, n), () => {
      if (o.after) return J.won(CP.byId(r.boss), 'boss');
      if (n.t === 'trial' && (o.step != null || (direct && !this.opt.walk))) return G.startTrial(n.tr, { ...ctx, step: o.step || 0 });
      if (n.t === 'strix' && (o.step != null || (direct && !this.opt.walk))) return G.startLesson(r.boss, { ...ctx, step: o.step });
      if (o.phase) { G.startMatch({ kind: 'duel', spec: CP.byId(r.boss), ctx }); return this.phase(o.phase); }
      if ((n.t === 'foe' || n.t === 'boss') && direct && !this.opt.walk) return G.intro(CP.byId(n.foe || r.boss), ctx);
      J.go(i, Math.max(2, n.z - Math.max(3, (n.block || { foe: 3.8, trial: 3.4 }[n.t] || 0) + .5))); if (n.side && !n.block) { const P = J.road.p, q = J.road.nodes.find(q => q.id === id); P.z = Math.max(2, n.z - .8); P.x = q.x - Math.sign(n.side) * Math.min(1.5, Math.abs(n.side)); J.road.yaw = Math.atan2(q.x - P.x, q.z - P.z); } if (!this.opt.walk) { J.nn = J.road.nodes.find(q => q.id === id); J.act(); }
    });
  }
  phase(k) { const m = this.G.M(), t = setInterval(() => { if (this.G.M() !== m || m.over) return clearInterval(t); const d = m.duel; if (d.brk || this.G.paused() || d.beat < .2) return; clearInterval(t); while (d.phaseN < k - 1 && d.phases.length > 1) { const q = d.phases.shift(); d.phaseN++; if (q.traits) d.traits = q.traits; if (q.power) d.rivalPower *= q.power; } this.next(d); }, 120); }
  next(d) { const p = d.phases[0]; if (!p || d.brk) return; d.a.r.hp = Math.min(d.a.r.hp, d.a.r.max * p.at); d.breakPhase(); }
  tool(k) {
    const { G } = this, m = G.M(), d = m && m.duel; if (!d) return; this.begin();
    G.resume(() => {
      if (G.M() !== m || m.over) return; const end = w => { d.duet = null; d.over = w; if (w === 'p') d.a.r.hp = 0; else d.a.p.hp = 0; d.emit('over', { winner: w }); };
      if (k === 'win') end('p'); if (k === 'lose') end('r'); if (k === 'phase') this.next(d); if (k === 'heal') d.a.p.hp = d.a.p.max;
      if (k === 'duet') d.accord = 100; if (k === 'solo') d.solo = 100; if (k === 'last') { d.phases.length = 0; d.a.r.hp = 1; }
      if (k === 'orb') { d.tension = 95; d.tensionBy = 'p'; }
    });
  }
  god() { const m = this.G.M(); if (m && m.kind === 'duel') m.duel.safe = this.opt.god ? 'p' : ''; }

  // ---- the menu ----
  label(r, n) { return { strix: () => 'Lesson: ' + CP.LESSONS.find(l => l.id === r.boss).title, npc: () => 'Talk to ' + n.name, stone: () => 'Gate: ' + n.title, trial: () => 'Training: ' + CP.TRIALS[n.tr].learn, foe: () => 'Duel: ' + CP.FOES[n.foe].name, boss: () => 'Boss: ' + CP.byId(r.boss).name, chest: () => 'Chest: ' + CP.RELICS[n.relic].name, shrine: () => 'Shrine', camp: () => 'Luthier', bud: () => 'Sleeping bud' }[n.t](); }
  menu() {
    const { G, J, opt, save } = this, e = G.esc, m = this.from === 'match' && G.M(), d = m && m.duel, y = this.top || 0; this.top = 0;
    const chip = (a, t, c = '') => `<button class="${c}" data-go="${a}">${e(t)}</button>`, nums = (a, k, w) => k > 1 ? `<span class="st">${[...Array(k)].map((_, x) => `<button data-go="${a}:${x}" aria-label="${w} ${x + 1}">${x + 1}</button>`).join('')}</span>` : '';
    const row = (r, i, n) => { const a = `n:${i}:${n.id}`, k = n.t === 'trial' ? CP.TRIALS[n.tr].steps.length : n.t === 'strix' ? CP.LESSONS.find(l => l.id === r.boss).steps.length : 0, ph = n.t === 'boss' ? (CP.byId(r.boss).phases || []).length : 0; return `<div class="dl t-${n.t}">${chip(a, this.label(r, n))}${nums(a, k, 'Step')}${ph ? `<span class="st">${[...Array(ph)].map((_, x) => `<button data-go="p:${i}:${n.id}:${x + 2}">Part ${x + 2}</button>`).join('')}</span>` : ''}${n.t === 'boss' ? `<span class="st"><button data-go="w:${i}:${n.id}">${r.boss === 'tacet' ? 'The ending' : 'After you win'}</button></span>` : ''}</div>`; };
    const tog = (k, a, b) => `<div class="seg">${[[0, a], [1, b]].map(([v, t]) => `<button data-t="${k}" data-v="${v}" class="${+!!opt[k] === v ? 'sel' : ''}">${t}</button>`).join('')}</div>`, first = CP.BASICS.flat1;
    G.show('dev', G.head('Developer menu', m ? 'Resume' : 'Close') + `<p>${this.on ? 'You are playing on a test copy. Your real progress is safe.' : 'Tap anything to jump there. It runs on a test copy, so your real progress is safe.'}</p>${this.on ? '<div class="row"><button class="hot" data-go="real">Back to my real game</button></div>' : ''}
      ${d && m.kind === 'duel' ? `<h3>This duel</h3><div class="chipsD">${[['win', 'Win it'], ['lose', 'Lose it'], d.phases.length ? ['phase', 'Next part'] : 0, ['last', 'Enemy at 1 health'], ['heal', 'Heal me'], d.feat.duet ? ['duet', 'Fill the Duet bar'] : 0, d.feat.solo ? ['solo', 'Fill the solo'] : 0, ['orb', 'Fill the orb to 95']].filter(Boolean).map(([k, t]) => chip('x:' + k, t)).join('')}</div>` : ''}
      <h3>How to jump</h3>${tog('walk', 'Start it right away', 'Stand in front of it')}${tog('story', 'Skip the story scenes', 'Play the story scenes')}${tog('god', 'I can lose', 'I can’t lose')}${G.diffSeg()}
      <h3>The beginning</h3><div class="chipsD">${chip('new', 'Brand new player')}${chip('book:start', 'Opening story')}</div><div class="dl">${chip('f:0', 'New to music')}${nums('f', CP.FIRST.length, 'Step')}</div>
      ${CP.REGIONS.map((r, i) => `<details data-r="${i}" ${(this.openR ?? save.region) === i ? 'open' : ''}><summary>${i + 1}. ${e(r.name)}</summary><div class="dl">${chip('r:' + i, 'Arrive here')}${CP.STORY.book[r.id] ? chip('book:' + r.id, 'Its story') : ''}</div>${r.nodes.map(n => row(r, i, n)).join('')}</details>`).join('')}
      <details><summary>Every button explained</summary>${CP.BASICS.map((c, k) => `<div class="dl">${chip('b:' + first.findIndex(s => s.ci === k), c.name)}<span class="st">${first.map((s, x) => s.ci === k ? `<button data-go="b:${x}" aria-label="Step ${s.k + 1}">${s.k + 1}</button>` : '').join('')}</span></div>`).join('')}</details>
      <h3>After the story</h3><div class="chipsD">${chip('encore', 'Encore, the harder second run')}${[1, 5, 10, 15].map(k => chip('mic:' + k, 'Open mic, round ' + k)).join('')}</div>
      <h3>Unlocks</h3><div class="chipsD">${chip('all', 'Own everything')}${chip('hints', 'Show first-time hints again')}</div>
      <div class="row"><button data-go="hide">Hide this menu</button></div>`);
    $('#sheet').scrollTop = y; const again = () => { this.top = $('#sheet').scrollTop; this.menu(); };
    G.click('#back', () => this.close()); G.click('[data-go]', b => this.pick(b.dataset.go)); G.click('[data-t]', b => { opt[b.dataset.t] = +b.dataset.v; this.keep(); this.god(); again(); }); G.wireDiff(again);
    document.querySelectorAll('#sheet details[data-r]').forEach(q => q.addEventListener('toggle', () => { if (q.open) this.openR = +q.dataset.r; }));
  }
  pick(a) {
    const { G, J } = this, [k, x, y, z] = a.split(':'), R = CP.REGIONS, end = () => { const s = this.at(4, R[4].nodes[R[4].nodes.length - 1]); s.wins.tacet = 1; s.nodes.rest.boss = 1; s.ended = 1; s.know = 99; return s; };
    if (k === 'x') return this.tool(x);
    if (k === 'n') return this.node(+x, y, z != null ? { step: +z } : {}); if (k === 'p') return this.node(+x, y, { phase: +z }); if (k === 'w') return this.node(+x, y, { after: 1 });
    if (k === 'r') return this.run(this.at(+x), () => J.go(+x, 2));
    if (k === 'book') { const i = Math.max(0, R.findIndex(r => r.id === x)); return x === 'start' ? this.run(this.fresh(), () => J.begin()) : this.run(Object.assign(this.at(i), {}), () => { this.save.story['b_' + x] = 1; J.book(CP.STORY.book[x], () => J.go(i, 2)); }); }
    if (k === 'new') return this.run(this.fresh(), G.title);
    if (k === 'f') return this.run(null, () => G.startBasics(+x, { quick: 1, back: () => this.open() })); if (k === 'b') return this.run(null, () => G.startBasics(+x, { back: () => this.open() }));
    if (k === 'encore') return this.run(end(), () => J.encore());
    if (k === 'mic') return this.run(end(), () => { J.run = { round: +x, hp: null, relics: [...this.save.worn], seen: [] }; J.next(); });
    if (k === 'all') { const s = end(); s.relics = Object.keys(CP.RELICS); s.lutes = Object.keys(CP.LUTES); for (const u in CP.UPGRADES) s.ups[u] = CP.UPCOST.length; s.shards = 999; return this.run(s, G.title); }
    if (k === 'hints') { this.begin(); const s = this.save; s.know = -1; s.coach = {}; for (const q in s.story) if (!/^(b_|l_|m_|f_|begun|start|letter)/.test(q)) delete s.story[q]; return this.menu(); }
    if (k === 'real') return this.run(null, () => { this.restore(); G.title(); });
    if (k === 'hide') { this.opt = { tab: 0, god: 0, story: 0, walk: 0 }; this.keep(); return this.run(null, () => { this.restore(); G.title(); }); }
  }
};
}
