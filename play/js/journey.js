// The journey: walking, talking, gates that listen, treasure, the luthier, open mic, and the ending.
{
const CP = globalThis.CP, $ = q => document.querySelector(q);
CP.Journey = class {
  constructor(G) { Object.assign(this, { G, on: false, rg: null, talkQ: null, pz: null, bar: -1, t0: 0 }); this.stick = { id: null }; this.wire(); }
  get save() { return this.G.save; } get road() { return this.G.world.road; }
  region() { return CP.REGIONS[this.save.region]; }
  open(i) { const s = this.save; return i === 0 || !!(s.nodes[CP.REGIONS[i - 1].id] || {}).boss || s.ended; }
  prog(r) { const d = this.save.nodes[r.id] || {}, ns = r.nodes; return ns.filter(n => d[n.id]).length / ns.length; }

  // ---- entering and leaving ----
  wipe(fn) { const e = $('#iris'); e.className = 'in'; clearTimeout(this.wt); this.wt = setTimeout(() => { fn(); e.className = 'out'; }, 430); }
  go(i, z) {
    // The first time you reach a new country, the storyteller tells you about it.
    const rid = CP.REGIONS[i].id, tl = 'b_' + rid; if (CP.STORY.book[rid] && !this.save.story[tl] && !(this.save.nodes[rid] || {}).seen) { this.save.story[tl] = 1; return this.book(CP.STORY.book[rid], () => this.go(i, z)); }
    const { G, save } = this, r = CP.REGIONS[i], w = G.world; G.clear(); G.audio.start(); save.region = i; const done = save.nodes[r.id] = save.nodes[r.id] || {}; done.motes = save.motes[r.id] || 0; const fresh = !done.seen; done.seen = 1;
    const re = w.road && w.road.rg === r && w.road.done === done && !this.stale; if (!re) { if (w.road) { w.road.dispose(); w.road = null; } this.stale = false; } const R = w.enterRoad(r, done); w.roadSky(); w.mode = 'road'; w.wideShot = 0; w.setFriends([]); w.slow = 1; w.cineT = 0; w.koT = 0;
    if (!re || z != null) { R.p.z = z ?? Math.max(2, Math.min(r.len - 10, save.at[r.id] || 2)); R.p.x = R.X(R.p.z); R.yaw = R.head2(R.p.z); R.pitch = -.04; } R.vx = R.vz = 0; R.look = null; R.lock = false; R.stick = { x: 0, y: 0 }; R.near = null;
    const b = CP.byId(r.boss); this.key = new CP.Key(b.tonic, b.mode); this.spb = 60 / (b.bpm * .72); this.t0 = G.audio.now() + .3; this.bar = -1; this.pad = null; this.on = true; this.rg = r; G.audio.ambience(r.biome); G.audio.log = null;
    R.onStep = f => G.audio.fx('step', 60, f); R.onNear = n => this.near(n); R.onMote = m => this.mote(m);
    G.show(null); document.body.classList.add('road'); this.lute(false); this.hud(); this.near(null);
    if (fresh) { this.card(r.name, r.sub); if (i === 0 && !save.story.start) { save.story.start = 1; setTimeout(() => this.on && this.tip(matchMedia('(pointer:coarse)').matches ? 'Walk with your left thumb and look around with your right. Come close to somebody and a gold button appears.' : 'Walk with W A S D or the arrow keys, and drag to look around. Come close to somebody and a gold button appears.'), 3600); } } G.store();
    // A letter for anyone who met the snail before he taught this.
    if ((save.nodes.hedgerow || {}).t1 && !save.story.letter3) { save.story.letter3 = 1; G.store(); setTimeout(() => this.on && !this.talkQ && !this.pz && this.talk(CP.STORY.letter), 1500); }
  }
  leave() { const R = this.road; if (R && this.on) { this.save.at[this.rg.id] = R.p.z; R.stick = { x: 0, y: 0 }; } this.on = false; this.lute(false); this.pz = null; document.body.classList.remove('road'); document.body.classList.remove('talking'); $('#talk').className = $('#place').className = $('#tip').className = ''; this.talkQ = null; this.G.audio.ctx && this.G.audio.stopAll(); this.G.store(); }
  // Return to where you stood, after a duel or a lesson.
  back() { this.go(this.save.region); }

  // ---- heads-up display ----
  hud() {
    const r = this.rg, d = this.save.nodes[r.id], left = r.nodes.filter(n => !d[n.id] && ['strix', 'stone', 'foe', 'trial', 'boss'].includes(n.t) && (n.t !== 'strix' || this.road.p.z < n.z + 6))[0], T = { strix: 'Find Maestra Strix for a lesson', stone: 'Open the singing gate', foe: left && left.foe && 'Face the ' + CP.FOES[left.foe].name, trial: left && left.tr && CP.TRIALS[left.tr].goal, boss: r.goal };
    $('#goal').textContent = left ? T[left.t] : 'The road ahead is open'; $('#shards').textContent = this.save.shards; const bits = r.nodes.filter(n => ['stone', 'foe', 'trial', 'shrine', 'boss'].includes(n.t)); $('#track').innerHTML = bits.map(n => `<i class="${d[n.id] ? 'on' : ''} n-${n.t}" style="left:${n.z / r.len * 100}%"></i>`).join('') + '<b></b>';
  }
  card(a, b) { const e = $('#place'); e.innerHTML = ''; const h = document.createElement('h2'), p = document.createElement('p'); h.textContent = a; p.textContent = b; e.append(h, p); e.className = ''; void e.offsetWidth; e.className = 'go'; }
  tip(t) { const e = $('#tip'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = 'go'; }
  near(n) {
    const a = $('#act'), d = n && n.done; this.nn = n; if (!n || this.pz || this.talkQ) { a.className = ''; return; }
    a.textContent = { strix: d ? 'Repeat the lesson' : 'Take the lesson', npc: 'Talk to ' + n.name, stone: 'Listen', bud: 'Play to the bud', chest: 'Open the chest', shrine: 'Choose a relic', camp: 'Visit the luthier', foe: n.foe && 'Face the ' + CP.FOES[n.foe].name, trial: n.tr && CP.TRIALS[n.tr].act, boss: d ? (this.save.region < 4 && this.open(this.save.region + 1) ? 'Walk on' : 'Play again') : 'Challenge ' + CP.byId(this.rg.boss).short }[n.t]; a.className = 'go';
    if (n.t === 'foe' && !n.hi) { n.hi = 1; this.G.audio.fx('boulder', this.key.root + 60, .4); }
  }
  act() {
    const n = this.nn; if (!n || this.talkQ || this.pz) return; const { G } = this; G.audio.start(); G.buzz(12);
    if (n.t === 'npc') this.talk(n.say, () => { this.road.finish(n); this.save.nodes[this.rg.id][n.id] = 1; G.store(); this.hud(); }, n);
    if (n.t === 'strix') this.once('l_' + this.rg.boss, CP.STORY.lesson[this.rg.boss], () => { this.wipe(() => { const id = this.rg.boss; this.leave(); G.startLesson(id, { road: n.id }); }); }, n);
    if (n.t === 'foe') this.once('f_' + n.foe, CP.STORY.foe[n.foe], () => this.fight(CP.FOES[n.foe], n), n);
    if (n.t === 'trial') this.once('m_' + n.tr, CP.STORY.meet[n.tr], () => this.wipe(() => { this.leave(); G.startTrial(n.tr, { road: n.id }); }), n);
    if (n.t === 'boss') { if (n.done && this.save.region < 4 && this.open(this.save.region + 1)) { const i = this.save.region + 1; this.wipe(() => { this.leave(); this.go(i); }); } else this.once('f_' + this.rg.boss, CP.STORY.boss[this.rg.boss], () => this.fight(CP.byId(this.rg.boss), n), { x: n.x, z: n.z + 2.6, d: 4.4 }); }
    if (n.t === 'chest') { this.road.finish(n); this.gain(18); this.take(n.relic); this.hud(); }
    if (n.t === 'shrine') this.pick(n);
    if (n.t === 'camp') { this.leave(); this.satchel(true); }
    if (n.t === 'stone' || n.t === 'bud') this.puzzle(n);
  }
  fight(f, n) { this.wipe(() => { this.leave(); this.G.intro(f, { road: n.id }); }); }
  // A training creature has been dealt with: it goes on its way and leaves the road clear.
  trainedNow(id) {
    const { save } = this, d = save.nodes[this.region().id], first = !d[id]; this.back(); const n = this.road.nodes.find(q => q.id === id), end = () => { if (n && !n.done) this.road.finish(n); d[id] = 1; this.hud(); this.near(null); if (first) { this.gain(8); this.G.audio.fx('open', this.key.root + 60); } this.G.store(); };
    d[id] = 1; if (id === 't1') save.story.letter3 = 1; this.G.store(); if (first && n && !n.done) this.talk(CP.STORY.part[n.tr], end, n); else end();
  }
  gain(k, quiet) { const s = this.save; s.shards += k; s.earned += k; $('#shards').textContent = s.shards; const e = $('#purse'); e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); this.G.store(); }
  mote(m) {
    const s = this.save, id = this.rg.id, was = s.motes[id] || 0, now = was | 1 << m.i; s.motes[id] = now; s.nodes[id].motes = now; const a = this.G.audio; if (a.ctx) this.G.playDegs(this.key, [m.d], false, a.ctx.currentTime, 'glass', 'p', .9); this.G.buzz(8); this.gain(1);
    if (now === 4095) { this.gain(20); this.card('A verse, whole again', 'Listen: the road is singing it back'); this.G.audio.fx('open', this.key.root + 60); } else if (!s.story.mote) { s.story.mote = 1; this.tip('A loose note from the First Song, still warm. There are twelve on this road, and if you gather them all, the road will sing.'); }
  }

  // ---- talking ----
  // Something that is only said the first time.
  once(k, lines, done, at) { const s = this.save; if (!lines || s.story[k]) return done(); this.talk(lines, () => { s.story[k] = 1; this.G.store(); done(); }, at); }
  talk(lines, done, at) { const R = this.road; this.talkQ = { L: lines, i: -1, done }; document.body.classList.add('talking'); if (R && this.on) { R.lock = true; if (at) R.look = { x: at.x, z: at.z, p: 0, d: at.d || 3.4 }; } $('#act').className = ''; this.say(); }
  say() {
    const q = this.talkQ; if (!q) return; if (q.typing) { q.typing = false; clearInterval(this.ty); $('#talk p').textContent = q.L[q.i].s; return; } q.i++; const R = this.road;
    if (q.i >= q.L.length) { this.talkQ = null; document.body.classList.remove('talking'); $('#talk').className = ''; if (R) { R.lock = false; R.look = null; } q.done && q.done(); if (this.on && !this.talkQ) this.near(R.near); return; }
    const l = q.L[q.i], b = $('#talk'); b.className = l.name ? 'go' : 'go tale'; b.querySelector('b').textContent = l.name; const p = b.querySelector('p'); p.textContent = ''; b.querySelector('button').textContent = q.i === q.L.length - 1 ? 'Done' : 'Next'; let k = 0; q.typing = true; clearInterval(this.ty);
    if (!l.name) this.harp(); else this.G.audio.speak({ snail: 'reed', toadlet: 'reed', mothling: 'buzz', cricket: 'fiddle', owl: 'fiddle', fox: 'fiddle', heron: 'glass', bear: 'reed', raven: 'organ', hare: 'buzz', tacet: 'choir' }[l.who] || 'lute', this.key || this.G.lattice.key, Math.min(14, 3 + l.s.length / 12 | 0), ['bear', 'raven', 'snail'].includes(l.who) ? -12 : l.who === 'mothling' || l.who === 'cricket' ? 12 : 0); this.ty = setInterval(() => { k += 2; p.textContent = l.s.slice(0, k); if (k >= l.s.length) { clearInterval(this.ty); q.typing = false; } }, 28);
  }

  // The storyteller has a harp.
  harp() { const a = this.G.audio, k = this.key || new CP.Key('C', 'major'), t = a.ctx ? a.ctx.currentTime + .05 : 0, c = k.chord([1, 6, 4, 2][this.hp = ((this.hp ?? -1) + 1) % 4]); a.who = null; [0, 1, 2, 0, 1, 2].forEach((x, i) => a.voice('harp', c.pcs[x] + (i > 2 ? 72 : 60) - (c.pcs[x] > 7 ? 12 : 0), t + i * .11, .5, .7)); }
  // ---- the book ----
  book(pages, done) {
    const { G } = this, w = G.world; let i = -1; G.clear(); if (this.on) this.leave(); G.audio.start(); this.key = new CP.Key('C', 'major'); G.lattice.key = this.key; w.setFriends([]); w.wideShot = 0; w.cineT = 0; w.koT = 0;
    const set = ([ar, sp]) => { w.setArena(ar); if (!w.bard || w.bard.sp !== sp) w.setRival(sp); w.bard.mood = 'idle'; w.mode = 'menu'; G.audio.ambience(ar === 'study' ? 'meadow' : ar); };
    const end = () => { w.setInset(0); document.body.classList.remove('story'); done(); };
    const page = () => {
      const p = pages[i], last = i === pages.length - 1; set(p); this.harp(); document.body.classList.add('story');
      G.show('book', `<div class="page"><p>${G.esc(p[2])}</p><footer><span class="dots" aria-label="Page ${i + 1} of ${pages.length}">${pages.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span><button class="quiet" id="sk">Skip</button><button class="go" id="ok">${last ? 'Go on' : 'Turn the page'}</button></footer></div>`);
      const el = $('.page'); w.setInset(innerHeight > innerWidth ? el.offsetHeight * .9 : 0); G.click('#sk', end); G.click('#ok', next);
    };
    const next = () => { if (++i >= pages.length) return end(); const p = pages[i], q = pages[i - 1]; if (q && (q[0] !== p[0] || q[1] !== p[1])) this.wipe(page); else page(); }; next();
  }

  // ---- gates and buds: ear training ----
  lute(v) { const { G } = this; document.body.classList.toggle('lute', v); G.world.luteOut = v; G.layout(); if (v) { G.lattice.mute([]); G.lattice.setKey(this.key, false); G.lattice.sounding([]); G.lattice.suggest([]); G.lattice.hint(null); } if (!v) G.world.setInset(0); }
  puzzle(n) { const R = this.road; R.lock = true; this.pz = { n, i: 0, miss: 0, ear: [] }; R.look = n.t === 'bud' ? { x: n.x, z: n.z, p: -.1, d: 2.6 } : { x: R.X(n.z + 6), z: n.z + 6, p: .02 }; $('#act').className = ''; this.lute(true); this.ask(); if (n.t === 'stone') setTimeout(() => this.pz && this.pz.n === n && this.demo(), 500); }
  ask(done) {
    const { n, i, miss } = this.pz, bud = n.t === 'bud', w = { T: 'a home chord. Gold gems are home', S: 'a gathering chord. Green gems gather', D: 'a chord that leans. Red gems lean' }[n.f], L = $('#ask'); L.className = 'go' + (done ? ' done' : '');
    L.innerHTML = `<h2>${bud ? 'A sleeping bud' : n.title}</h2><p>${done ? n.teach || 'The bud opens, as if it had only been waiting to be asked. That was the right colour of chord.' : bud ? 'It wants ' + w + '.' : n.ask}</p>${n.rounds && !done ? this.ears() : ''}<footer>${done ? '<span></span><button class="go" id="aOk">Walk on</button>' : `<span class="dots">${bud ? '' : (n.rounds || n.ans).map((_, k) => `<i class="${k < i ? 'on' : ''}"></i>`).join('')}</span>${bud ? '' : '<button id="aRe">Hear it</button>'}${n.rounds ? '<button class="shb" id="aSh">Shield</button>' : ''}${(miss > 0 && !n.rounds) || bud ? '<button id="aHi">Hint</button>' : ''}<button class="quiet" id="aNo">Leave</button>`}</footer>`;
    const c = (q, f) => { const e = L.querySelector(q); if (e) e.onclick = f; }; c('#aOk', () => this.endPz()); c('#aNo', () => this.endPz()); c('#aRe', () => this.demo()); c('#aSh', () => { const a = this.G.audio; if (this.pz.n.rounds[this.pz.i][1] === 'fire') a.shieldUp(this.key.root + 60, a.ctx.currentTime, 'good'); this.heard([1, 5]); }); c('#aHi', () => this.hint()); this.G.frameUp();
  }
  endPz() { const R = this.road; this.pz = null; $('#ask').className = ''; this.lute(false); R.lock = false; R.look = null; this.near(R.near && !R.near.done ? R.near : null); this.hud(); }
  demo() {
    const { G } = this, n = this.pz.n, play = n.rounds ? n.rounds[Math.min(this.pz.i, n.rounds.length - 1)][0] : n.play, a = G.audio, t = a.ctx.currentTime + .25; this.mute = t + play.length * .62 + 2.4; a.setPad(null, a.ctx.currentTime); G.mel.r = 64; clearTimeout(this.dt); if (n.rounds) this.hearing(n);
    play.forEach((d, i) => { if (!d) return; G.playDegs(this.key, d, false, t + i * .62, 'fiddle', 'r', 1.1); setTimeout(() => { if (this.road) d.forEach(x => this.road.twang(n, x)); }, (.25 + i * .62) * 1000); });
  }
  // The listening gate shows each chord as it sounds. The third place stays empty when the phrase stops on red.
  ears() { const E = this.pz.ear; return `<div class="ears">${[0, 1, 2].map(i => `<i class="${E[i] ? 'e' + E[i] : ''}">${{ S: 'IV', D: 'V', T: 'I' }[E[i]] || ''}</i>`).join('')}<span>${E[2] === 'T' ? 'Gold came. It fired.' : E[2] ? 'No gold. It stopped.' : 'Listen for the third'}</span></div>`; }
  hearing(n) {
    const z = this.pz, P = n.rounds[Math.min(z.i, n.rounds.length - 1)][0], set = (i, v) => () => { if (this.pz !== z || z.done) return; z.ear[i] = v; const e = $('#ask .ears'); if (e) e.outerHTML = this.ears(); };
    (this.eT || []).forEach(clearTimeout); z.ear = []; set(0, '')(); this.eT = P.map((d, i) => setTimeout(set(i, d ? this.key.chord(d[0]).func : 'x'), (.25 + i * .62 + (d ? 0 : .45)) * 1000));
  }
  hint() { const { n, i } = this.pz, L = this.G.lattice; if (n.t === 'bud') { const g = [1, 2, 3, 4, 5, 6, 7].filter(d => this.key.chord(d).func === n.f); return L.hint({ gems: g }); } if (n.rounds) return L.hint(n.rounds[i][1] === 'fire' ? (document.querySelector('#aSh').classList.add('hint'), null) : { gems: [1] }); const a = n.ans[i]; if (a.length === 3) L.hint({ gems: [a[0]] }); else L.hint({ pads: [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(p => a.includes(CP.PADS[p])) }); }
  heard(degs) {
    const z = this.pz; if (!z || z.done) return; const { n } = z, { G } = this, u = [...new Set(degs)].sort().join(), R = this.road; this.mute = Math.max(this.mute || 0, G.audio.ctx.currentTime + 3); G.audio.setPad(null, G.audio.ctx.currentTime);
    if (n.t === 'bud') { const ch = u.length === 5 && this.key.identify ? this.key.identify(degs) : null, d = ch && (ch.deg || ch), c = d && this.key.chord(d); if (!c) return this.tip('Buds only answer to whole chords. Tap a gem.'); if (c.func !== n.f) { G.audio.fx('mute', this.key.root + 60); z.miss++; return this.tip(c.num + ' is ' + { T: 'home', S: 'gathering', D: 'leaning' }[c.func] + '. Try another colour.'); } return this.solve(8); }
    // The listening gate: a phrase that fires wants the shield, a phrase that stops wants gold.
    if (n.rounds) {
      const w = n.rounds[z.i][1], q = [...new Set(degs)], five = q.length === 2 && CP.intervalKind(this.key.pc(q[1]) - this.key.pc(q[0])) === 'fifth', gold = u === '1,3,5'; if (!five && !gold) return this.tip('Answer with the shield or with the gold I.'); if (!z.ear[2]) return this.tip('Wait for the third place. Gold, or nothing?');
      if (five === (w === 'fire')) { degs.forEach(x => R.twang(n, x)); z.i++; z.miss = 0; z.ear = []; G.lattice.hint(null); G.buzz(8); if (z.i >= n.rounds.length) this.solve(15); else { this.ask(); clearTimeout(this.nx); this.nx = setTimeout(() => this.pz === z && this.demo(), 1100); } }
      else { z.miss++; G.audio.fx('mute', this.key.root + 60); this.tip(w === 'fire' ? 'It reached gold, so it fired. That wants the shield.' : 'It never reached gold. That wants the gold I.'); this.ask(); this.hint(); }
      return;
    }
    const cf = n.fn && degs.length > 2 && this.key.identify(degs), okf = cf && (cf.deg || cf) && this.key.chord(cf.deg || cf).func === this.key.chord(n.ans[z.i][0]).func;
    if (okf || u === [...n.ans[z.i]].sort().join()) { degs.forEach(x => R.twang(n, x)); z.i++; G.lattice.hint(null); G.buzz(8); if (z.i >= n.ans.length) this.solve(z.miss ? 10 : 15); else this.ask(); }
    else { const first = u === [...n.ans[0]].sort().join() && n.ans.length > 1; z.miss++; z.i = first ? 1 : 0; G.audio.fx('mute', this.key.root + 60); this.ask(); if (z.miss === 3) this.hint(); }
  }
  solve(k) { const z = this.pz, { n } = z, { G } = this; z.done = true; G.lattice.hint(null); this.road.finish(n); this.save.nodes[this.rg.id][n.id] = 1; this.gain(k); setTimeout(() => G.audio.fx('open', this.key.root + 60), 260); G.buzz(30); G.world.burst(new THREE.Vector3(n.x, 1.6, -n.z), CP.FUNC[n.f] || '#ffe6a0', 70, 3.4, .1, 1.4, -1); this.ask(true); this.hud(); }

  // ---- treasure ----
  relicCard(id, btn) { const r = CP.RELICS[id]; return `<div class="relic"><i class="ico" style="--h:${(Object.keys(CP.RELICS).indexOf(id) * 67) % 360}">${r.name[0]}</i><b>${r.name}</b><p>${r.fx}</p>${btn || ''}</div>`; }
  owned(id) { return this.save.relics.includes(id); }
  add(id) { const s = this.save; if (!this.owned(id)) s.relics.push(id); if (s.worn.length < CP.slots(s) && !s.worn.includes(id)) s.worn.push(id); this.G.store(); }
  take(id) { const { G } = this; this.add(id); G.audio.fx('open', this.key.root + 60); G.show('relic', `<h2>You found a relic</h2>${this.relicCard(id)}<p>${this.save.worn.includes(id) ? 'You are wearing it now.' : 'It is in your satchel. Swap it in from the menu.'}</p><div class="row"><button class="hot" id="ok">Walk on</button></div>`, true); G.click('#ok', () => this.resume()); }
  pick(n) { const { G } = this; let L = n.pick.filter(i => !this.owned(i)); const rest = Object.keys(CP.RELICS).filter(i => !this.owned(i) && !L.includes(i)); while (L.length < 3 && rest.length) L.push(rest.splice(Math.random() * rest.length | 0, 1)[0]); if (!L.length) { this.gain(40); this.road.finish(n); this.save.nodes[this.rg.id][n.id] = 1; this.hud(); return this.tip('You own every relic. The shrine leaves you 40 shards instead.'); } G.show('pick', `<h2>The shrine offers one</h2><p>Three relics turn slowly over the stone. Somebody left them here long ago, for whoever came by next. You may take one, and the other two will wait for another road.</p><div class="relics">${L.map(i => this.relicCard(i, `<button class="go" data-r="${i}">Take it</button>`)).join('')}</div><div class="row"><button id="ok">Decide later</button></div>`, true); G.click('[data-r]', b => { this.road.finish(n); this.save.nodes[this.rg.id][n.id] = 1; this.take(b.dataset.r); this.hud(); }); G.click('#ok', () => this.resume()); }
  resume() { this.G.show(null); document.body.classList.add('road'); this.on = true; this.near(this.road.near && !this.road.near.done ? this.road.near : null); this.hud(); this.G.layout(); }
  satchel(camp) {
    const { G, save } = this, n = CP.slots(save), out = () => camp ? this.back() : this.menuBack ? this.menuBack() : G.title();
    const ups = Object.entries(CP.UPGRADES).map(([k, u]) => { const l = save.ups[k] || 0, c = CP.UPCOST[l]; return `<div class="up"><b>${u.name}</b><span>+${l * u.per}${k === 'body' ? '' : '%'} ${u.fx}</span><em>${[0, 1, 2, 3, 4].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</em>${camp ? c ? `<button data-u="${k}" ${save.shards < c ? 'disabled' : ''}>${c} shards</button>` : '<span>Finished</span>' : ''}</div>`; }).join('');
    G.show('satchel', G.head(camp ? 'The luthier' : 'Satchel', camp ? 'Back to the road' : 'Back') + `<p>${camp ? 'Burdock’s cousin has a wagon, a kettle and a very small saw, and will work on any lute for shards.' : 'What you carry changes how you play.'} You have <b>${save.shards} shards</b>.</p><h3>Your lute</h3><div class="ups">${ups}</div>${camp ? '' : '<p>A luthier camps near the end of every road and can improve these.</p>'}<h3>Relics, ${save.worn.length} of ${n} worn</h3>${save.relics.length ? `<div class="relics">${save.relics.map(i => this.relicCard(i, `<button class="${save.worn.includes(i) ? 'go' : ''}" data-w="${i}">${save.worn.includes(i) ? 'Wearing' : save.worn.length < n ? 'Wear' : 'Swap in'}</button>`)).join('')}</div>` : '<p>None yet. Look for shrines, chests, and paths that wander off the road.</p>'}<h3>Instrument</h3><div class="relics">${Object.entries(CP.LUTES).map(([k, l]) => `<div class="relic ${save.lutes.includes(k) ? '' : 'locked'}"><i class="ico" style="background:${l.wood}">♪</i><b>${l.name}</b><p>${save.lutes.includes(k) ? l.fx : l.from}</p>${save.lutes.includes(k) ? `<button class="${save.lute === k ? 'go' : ''}" data-i="${k}">${save.lute === k ? 'Playing' : 'Play this'}</button>` : ''}</div>`).join('')}</div>`);
    const again = () => { const y = $('#sheet').scrollTop; this.satchel(camp); $('#sheet').scrollTop = y; }; G.click('#back', out);
    G.click('[data-u]', b => { const k = b.dataset.u, l = save.ups[k] || 0; if (save.shards < CP.UPCOST[l]) return; save.shards -= CP.UPCOST[l]; save.ups[k] = l + 1; G.audio.fx('ready', 60); G.store(); again(); });
    G.click('[data-w]', b => { const i = b.dataset.w, at = save.worn.indexOf(i); if (at >= 0) save.worn.splice(at, 1); else { if (save.worn.length >= n) save.worn.shift(); save.worn.push(i); } G.audio.fx('ward', 60); G.store(); again(); });
    G.click('[data-i]', b => { save.lute = b.dataset.i; G.world.setLute(CP.LUTES[save.lute].wood); G.playDegs(G.lattice.key || new CP.Key('C', 'major'), [1, 3, 5], false, G.audio.ctx.currentTime, save.lute, 'p', .9); G.store(); again(); });
  }

  // ---- after a duel on the road ----
  won(spec, nodeId) {
    const { save, G } = this, r = this.region(), d = save.nodes[r.id], first = !d[nodeId]; d[nodeId] = 1; const R = this.road, n = R && R.rg === r && R.nodes.find(q => q.id === nodeId); if (n) { n.done = true; n.block = 0; if (n.actor) { n.g.remove(n.actor.g); n.actor = null; } } G.store();
    const boss = r.boss === spec.id; if (boss && spec.id === 'tacet') return this.ending(); if (!boss || !first) return this.wipe(() => this.back());
    const give = { pell: ['fiddle', 'fox'], vesper: ['glass', 'heron'], orsino: ['reed', 'bear'], umbral: ['organ', 'raven'] }[spec.id];
    if (!save.lutes.includes(give[0])) save.lutes.push(give[0]); save.region = Math.min(4, save.region + 1); G.store();
    this.wipe(() => { G.world.mode = 'menu'; G.world.bard.mood = 'idle'; G.world.setRival(spec.species); G.world.setFriends([]); G.show('scene', ''); this.key = new CP.Key(spec.tonic, spec.mode); G.lattice.key = this.key;
      this.talk(CP.STORY.won[spec.id], () => { const L = CP.LUTES[give[0]]; G.show('gift', `<h2>${spec.short} joins you</h2><p>From now on, listen for a new part when your Duet bar is high.</p><div class="relic"><i class="ico" style="background:${L.wood}">♪</i><b>${L.name}</b><p>${L.fx}</p></div><p>You can also wear one more relic: ${CP.slots(save)} in all.</p><div class="row"><button class="hot" id="ok">On to ${CP.REGIONS[save.region].name}</button><button id="st">Open satchel</button></div>`, true); G.click('#ok', () => this.wipe(() => this.go(save.region))); G.click('#st', () => { this.menuBack = () => { this.menuBack = null; this.wipe(() => this.go(save.region)); }; this.satchel(); }); }); });
  }

  // ---- the story's two ends ----
  begin() {
    const { G } = this; this.save.story.b_start = 1; this.book(CP.STORY.book.start, () => { G.show('scene', '');
    this.talk(CP.STORY.send, () => { this.save.story.begun = 1; G.store(); this.wipe(() => this.go(0, 2)); }); });
  }
  ending() {
    const { G, save } = this, w = G.world, first = !save.ended; save.ended = 1; G.store();
    this.wipe(() => { w.setArena('meadow'); w.setRival('owl'); w.setFriends(['fox', 'heron', 'bear', 'raven']); w.ensemble(); w.mode = 'menu'; w.accTo = 1; G.show('scene', ''); this.key = new CP.Key('C', 'major'); G.lattice.key = this.key; this.finaleTune();
      this.talk(CP.STORY.end, () => {
        G.show('end', `<h2>The First Song</h2><p>You carried it through ${CP.RIVALS.length} keys and brought it home. ${Object.keys(save.found).length} spells found, ${Object.values(save.stars).reduce((a, b) => a + b, 0)} stars, ${save.earned} shards.</p><div class="row"><button class="hot" id="ok">Walk it again, harder</button><button id="mic">Open mic</button><button id="hm">Home</button></div><p>An encore keeps everything you own. The road resets, every rival plays harder, and the shrines offer relics you have not seen.</p>`, true); G.click('#ok', () => { this.encore(); }); G.click('#mic', () => this.mic()); G.click('#hm', G.title); }); });
  }
  encore() { const s = this.save; s.encore++; s.region = 0; s.at = {}; s.motes = {}; for (const r of CP.REGIONS) { const l = s.nodes[r.id].l; s.nodes[r.id] = l ? { l } : {}; } this.stale = true; this.G.store(); this.wipe(() => this.go(0, 2)); }
  finaleTune() { const a = this.G.audio, t = a.ctx.currentTime + .5, k = this.key; const C = [1, 4, 5, 1]; CP.THEME.forEach(([d, b]) => this.G.playDegs(k, [d], false, t + b * .6, 'fiddle', 'r', .55)); C.forEach((c, i) => { a.setPad(k.chord(c).pcs.map(p => 48 + p + (p < 5 ? 12 : 0)), t + i * 2.4, 1); a.voice('bass', k.chord(c).root + 36, t + i * 2.4, 1, .8); }); setTimeout(() => a.stopAll(), 12500); }

  // ---- map ----
  map() {
    const { G, save } = this; G.show('map', G.head('The road') + `<p>${save.encore ? `Encore ${save.encore}. ` : ''}Every region keeps what you left in it. Go back any time.</p><div class="map2">${CP.REGIONS.map((r, i) => { const o = this.open(i), p = Math.round(this.prog(r) * 100), b = CP.byId(r.boss), m = (save.motes[r.id] || 0).toString(2).replace(/0/g, '').length; return `<div class="reg r-${r.id} ${o ? '' : 'locked'} ${i === save.region ? 'here' : ''}"><b>${o ? r.name : 'Not yet'}</b><span>${o ? r.sub : 'Win the verse before it'}</span>${o ? `<em>${new CP.Key(b.tonic, b.mode).label} · ${p}% explored · ${m} of 12 notes</em><button data-g="${i}">${i === save.region ? 'Walk on' : 'Go here'}</button>` : ''}</div>`; }).join('')}</div>`); G.click('#back', G.title); G.click('[data-g]', b => this.wipe(() => this.go(+b.dataset.g)));
  }

  // ---- open mic: one health bar, no end ----
  mic() {
    const { G, save } = this; G.show('mic', G.head('Open mic') + `<p>You keep one health bar for the whole set. Every round brings a new challenger, and you borrow a relic after each win.</p><p>Your best: <b>${save.best ? 'round ' + save.best : 'not yet played'}</b>. Every second round you reach for the first time wins you a relic to keep.</p><div class="row"><button class="hot" id="ok">Take the stage</button></div>`, true); G.click('#back', G.title); G.click('#ok', () => { this.run = { round: 1, hp: null, relics: [...save.worn], seen: [] }; this.wipe(() => this.next()); });
  }
  next() {
    const R = this.run, all = [...Object.values(CP.FOES), ...CP.RIVALS.slice(0, 4)], tier = Math.min(all.length, 3 + R.round * 1.6 | 0), order = ['moth', 'toad', 'crab', 'wraith', 'pell', 'magpie', 'imp', 'vesper', 'golem', 'orsino', 'imp2', 'umbral']; let id, k = 0; do id = order[Math.max(0, tier - 4) + Math.random() * 4 | 0]; while ((!id || R.seen.slice(-3).includes(id)) && k++ < 30); id = id || 'imp2'; R.seen.push(id); const s = CP.byId(id), g = 1 + (R.round - 1) * .09;
    this.G.intro({ ...s, hp: Math.round(s.hp * (s.creature ? .8 : .6) * g), phases: s.creature ? s.phases : (s.phases || []).slice(0, 1), skill: { ...s.skill, power: s.skill.power * (.8 + R.round * .05) } }, { mic: 1 });
  }
  micEnd(won, hp) {
    const { G, save } = this, R = this.run; if (!won) { const n = R.round - 1; this.run = null; return G.show('micover', `<h2>${n ? 'You lasted ' + n + (n > 1 ? ' rounds' : ' round') : 'A short set'}</h2><p>${n && n >= save.best ? 'Your longest set yet.' : `Your best is ${save.best || 0}.`}</p><div class="row"><button class="hot" id="ok">Another set</button><button id="hm">Home</button></div>`, true), G.click('#ok', () => this.mic()), G.click('#hm', G.title); }
    const got = R.round > save.best && R.round % 2 === 0 ? Object.keys(CP.RELICS).filter(i => !this.owned(i))[0] : null; if (R.round > save.best) save.best = R.round; const pay = 5 + R.round * 2; this.gain(pay); if (got) this.add(got); R.hp = Math.min(200, hp + 30); R.round++; G.store();
    const pool = Object.keys(CP.RELICS).filter(i => !R.relics.includes(i)), L = []; while (L.length < 3 && pool.length) L.push(pool.splice(Math.random() * pool.length | 0, 1)[0]);
    G.show('mics', `<h2>Round ${R.round} is waiting</h2><p>${pay} shards, and 30 health back.${got ? ` You keep the <b>${CP.RELICS[got].name}</b> for good.` : ''} Borrow one relic for the rest of the set.</p><div class="relics">${L.map(i => this.relicCard(i, `<button class="go" data-r="${i}">Borrow</button>`)).join('')}</div>${L.length ? '' : '<div class="row"><button class="hot" data-r="">Next round</button></div>'}`, true); G.click('[data-r]', b => { if (b.dataset.r) R.relics.push(b.dataset.r); this.wipe(() => this.next()); });
  }

  // ---- every frame on the road ----
  beat() { return (this.G.audio.now() - this.t0) / this.spb; }
  frame() {
    if (!this.on) return; const R = this.road, r = this.rg, a = this.G.audio, b = $('#track b'); if (b) b.style.left = Math.min(100, R.p.z / r.len * 100) + '%';
    if (!a.ctx || a.ctx.state !== 'running') return; const now = a.now(), n = Math.floor((now + .3 - this.t0) / this.spb * 2); if (n <= this.bar) return; if (n - this.bar > 8) this.bar = n - 1;
    // Travelling music: soft chords, and as much of the lost tune as you have gathered.
    for (let i = this.bar + 1; i <= n; i++) { this.bar = i; const t = this.t0 + i * .5 * this.spb; if (t < (this.mute || 0) || this.pz) continue; a.who = null; const spec = CP.byId(r.boss), c = this.key.chord(spec.loop[(i >> 3) % 4]), p = i % 8, v = c.pcs.map(q => 60 + ((q + 5) % 12) - 5), lv = r.id === 'rest' ? .4 : .8; if (p === 0) a.setPad(v.map(m => m - 12 < 48 ? m : m - 12), t, lv * .5); if (r.id !== 'rest' && [0, 3, 4, 6].includes(p)) a.voice('harp', v[(p + (i >> 3)) % 3] + (p === 4 ? 12 : 0), t, .4, .42); if (p === 0) a.voice('bass', c.root + 36, t, .8, .4);
      const j = (i >> 1) % 16; if (i % 2 === 0 && j < 12 && (this.save.motes[r.id] || 0) >> j & 1) { const pc = this.key.pc(r.tune[j]); a.voice(spec.inst === 'choir' ? 'glass' : spec.inst, 72 + ((pc + 5) % 12) - 5, t, this.spb * .8, .22, a.sendB); } }
  }

  // ---- hands ----
  wire() {
    // The left thumb walks and the right thumb looks. Nothing else moves you.
    const c = $('#scene'), J = this, S = $('#stick'), nub = S.firstElementChild; let look = null; const walking = () => J.on && J.G.world.mode === 'road' && !J.talkQ;
    const rest = () => { J.stick = { id: null }; S.className = ''; S.style.transform = nub.style.transform = ''; if (J.road) J.road.stick = { x: 0, y: 0 }; };
    c.addEventListener('pointerdown', e => {
      if (!walking()) return; J.G.audio.start(); const b = S.getBoundingClientRect(), home = Math.hypot(e.clientX - b.left, e.clientY - b.top) < 70, touch = e.pointerType !== 'mouse';
      if (J.stick.id == null && (home || (touch && e.clientX < innerWidth * .45))) { J.stick = home ? { id: e.pointerId, x: b.left, y: b.top } : { id: e.pointerId, x: e.clientX, y: e.clientY }; S.className = 'go'; S.style.transform = `translate(${J.stick.x}px,${J.stick.y}px)`; move(e); }
      else if (!look) look = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
      try { c.setPointerCapture(e.pointerId); } catch {}
    });
    const move = e => {
      if (!J.on) return; const R = J.road, k = J.stick;
      if (k.id === e.pointerId) { let dx = e.clientX - k.x, dy = e.clientY - k.y; const d = Math.hypot(dx, dy), m = d < 7 ? 0 : Math.min(1, d / 52) / d; dx *= m; dy *= m; nub.style.transform = `translate(${dx * 38}px,${dy * 38}px)`; R.stick = { x: dx, y: -dy }; }
      else if (look && look.id === e.pointerId) { const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.far += Math.hypot(dx, dy); if (look.far > 5 && !R.lock) { R.dragging = true; R.looked = performance.now(); R.yaw += dx * .0052; R.pitch = Math.max(-.7, Math.min(.6, R.pitch - dy * .004)); } }
    };
    c.addEventListener('pointermove', move);
    const up = e => { if (J.stick.id === e.pointerId) rest(); if (look && look.id === e.pointerId) { look = null; if (J.road) J.road.dragging = false; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
    $('#act').onclick = () => J.act(); $('#talk').onclick = () => J.say(); $('#bagB').onclick = () => { J.leave(); J.menu(); };
    const K = {}, mv = () => { if (!J.road || !J.on || J.pz) return; J.road.stick = { x: (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0), y: (K.w || K.arrowup ? 1 : 0) - (K.s || K.arrowdown ? 1 : 0) }; };
    addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (J.talkQ && [' ', 'enter', 'e'].includes(k)) { e.preventDefault(); if (!e.repeat) J.say(); return; } if (!J.on || e.metaKey || e.ctrlKey) return; if (k === 'escape') { if (J.pz) J.endPz(); else { J.leave(); J.menu(); } return; } if (J.pz) return; if ([' ', 'enter', 'e'].includes(k) && !e.repeat) { e.preventDefault(); return J.act(); } if (/^arrow/.test(k)) e.preventDefault(); K[k] = 1; mv(); }); addEventListener('keyup', e => { K[e.key.toLowerCase()] = 0; mv(); }); addEventListener('blur', () => { for (const k in K) K[k] = 0; mv(); });
  }
  menu() { const { G } = this; G.show('rmenu', `<h2>${this.rg.name}</h2><p>${this.rg.sub}</p><div class="row"><button class="hot" id="ok">Walk on</button><button id="sa">Satchel</button><button id="mp">Map</button><button id="hw">How to duel</button><button id="gr">Grimoire</button><button id="se">Settings</button><button id="hm">Title screen</button></div>`, true); G.click('#hw', () => G.help(() => this.menu())); const back = () => { this.menuBack = null; this.menu(); }; G.click('#ok', () => this.back()); G.click('#sa', () => { this.menuBack = back; this.satchel(); }); G.click('#mp', () => this.map()); G.click('#gr', () => { this.menuBack = back; G.grimoire(); }); G.click('#se', () => { this.menuBack = back; G.settings(); }); G.click('#hm', G.title); }
};
}
