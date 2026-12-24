// Ties everything together: clock, input, events to sound and light, lessons, screens.
{
const CP = globalThis.CP, $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const COL = { p: '#ffd98a', r: '#ff8a5e' }, clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// ---- saved progress ----
let dev; const save = CP.loadSave(), store = () => { if (!dev || !dev.on) CP.storeSave(save); };
const buzz = ms => { if (save.motion) try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

const audio = new CP.Audio(); audio.vol = save.vol; audio.bandVol = save.band; audio.foeVol = save.foe ?? 1;
let J, coach, basics, trials, world, lattice, M = null, paused = false, shift = false, shiftHeld = false, demo = null, screen = 'title';
const mel = { p: 67, r: 72 };

// ---- pitch choice: every note takes the octave nearest to the last one ----
function near(pc, ref, centre) { let best = 0, bc = 1e9; for (let m = 52; m <= 88; m++) if (m % 12 === pc) { const c = Math.abs(m - ref) + .22 * Math.abs(m - centre); if (c < bc) { bc = c; best = m; } } return best; }
const playDegs = (...a) => playOn(audio, ...a);
function playOn(audio, key, degs, sh, t, inst, who, v = 1) {
  if (!audio.ctx) return; audio.who = who; const pcs = degs.map(d => key.pc(d, sh)), top = who === 'p'; if (top && inst !== 'lute') v *= degs.length > 2 ? .72 : .95;
  if (degs.length >= 3) {
    const bass = pcs[0] + (pcs[0] < 5 ? 48 : 36) + (top ? 0 : 12), v0 = near(pcs[0], 62, 62); let last = bass, out = [bass];
    for (const pc of [...pcs.slice(1), pcs[0]]) { let m = pc + 48; while (m <= last + 2) m += 12; out.push(m); last = m; }
    if (!top) out = out.slice(1); out.forEach((m, i) => audio.voice(inst, m, t + i * .016, top ? .5 : .75, v * (i ? .62 : .8) * (top ? 1 : .8)));
    mel[who] = near(pcs[0], mel[who], top ? 67 : 72); audio.who = null; return;
  }
  const seen = {}; for (const pc of pcs) { let m = near(pc, mel[who], top ? 67 : 72); if (seen[pc]) m += 12; seen[pc] = 1; audio.voice(inst, m, t, .34, v); mel[who] = m; } audio.who = null;
}

// ---- match ----
const toKey = p => new CP.Key(p.tonic, p.mode);
function startMatch(o) {
  world.wideShot = 0;  audio.start(); demo = null; stopReplay(); audio.ambience(o.spec.arena === 'study' ? 'meadow' : o.spec.arena); const spec = o.spec, D = CP.DIFF[save.diff], real = o.kind === 'duel', ctx = o.ctx || {}, enc = 1 + .22 * save.encore * (real && !ctx.mic ? 1 : 0), run = ctx.mic && J.run;
  const key = toKey(spec), kind = o.kind, boss = real && !spec.creature, lead = real ? (boss ? 3.4 : 2) : .7;
  M = { kind, spec, key, ctx, spb: 60 / spec.bpm, less: o.less, i: 0, n: 0, calib: [], last: -99, trail: [] }; M.segs = [{ b: 0, t: audio.now() + lead, s: M.spb }];
  // Each early fight switches on one more rule. Free duels and open mic use what the player has met.
  const lv = CP.ORDER.indexOf(spec.id), know = save.know; M.fresh = real && !ctx.mic && lv > know; M.feat = kind === 'lesson' ? (o.less.id === 'pell' ? CP.feats(-1) : { ...CP.ALL, solo: false }) : kind === 'trial' ? { steal: true } : real ? CP.feats(ctx.mic ? Math.max(2, know) : Math.max(lv, know)) : CP.ALL;
  M.won0 = !!save.wins[spec.id];
  M.duel = new CP.Duel({ key, feat: M.feat, bpm: spec.bpm, swing: spec.swing, lesson: !real, strict: real || kind === 'trial', rivalHp: (spec.hp || 150) * (real ? D.hp * enc : 1), playerHp: 100, rivalPower: real ? spec.skill.power * D.power * enc : .6, window: real ? D.window : 1.5, accord: real ? 15 : 40, emit: onEvent,
    mods: real ? CP.buildMods(run ? run.relics : save.worn, save.ups, save.lute) : {}, mastery: real ? id => 1 + .06 * CP.tier(save.use[id]) : null, traits: real ? spec.traits : null, phases: real ? (spec.phases || []).map(p => ({ ...p, key: toKey(p) })) : [], finale: real && spec.finale ? CP.THEME : null, hpNow: run ? run.hp : null }); if (real && dev && dev.opt.god) M.duel.safe = 'p';
  M.ai = real ? new CP.Rival(M.duel, spec, D.ai) : null; if (M.fresh && (spec.id === 'moth' || spec.id === 'toad')) { M.ai.teach = spec.id === 'moth' ? 'block' : 'steal'; M.duel.slow = 3; M.duel.traits = {}; } coach.start(M); document.body.classList.remove('hold');
  M.band = new CP.Band(audio, key, spec); M.band.level = 1; audio.log = real ? [] : null; mel.p = 67; mel.r = 72;
  const pals = [['pell', 'fox', 'fiddle'], ['vesper', 'heron', 'glass'], ['orsino', 'bear', 'reed'], ['umbral', 'raven', 'organ']].filter(q => save.wins[q[0]] && q[0] !== spec.id && real); if (spec.id !== 'tacet') pals.splice(0, Math.max(0, pals.length - 2)); M.band.friends = pals.map(q => q[2]);
  world.setArena(spec.arena); world.setRival(spec.species); world.setFriends(pals.map(q => q[1])); world.setLute(CP.LUTES[save.lute].wood); world.mode = 'duel'; world.luteOut = false; world.accTo = 0; world.acc = 0; world.hype = 0; world.koT = 0; world.pTo = 0; world.tension(0); for (const k of [...world.shots.keys()]) world.endShot(k); world.shield('p', 0); world.shield('r', 0);
  setShift(false); lattice.mute([]); lattice.setKey(key, false); lattice.sounding([1, 3, 5]); lattice.hint(null); lattice.clearFx(); labels();
  document.body.classList.toggle('basic', kind === 'basics'); document.body.classList.toggle('drill', kind === 'trial'); $('#callout').textContent = ''; $('#lesson').className = 'play'; $('#lesson').textContent = ''; $('#solo').className = 'play' + (real && M.feat.solo ? '' : ' off'); $('#shift').classList.toggle('off', !M.feat.shift); $('#step').classList.toggle('off', !M.feat.step); $('#accord').classList.toggle('off', !M.feat.duet); show(null); paused = false; layout(); hud(true);
  if (real) { world.opening(lead + 1.2); plate(spec.name, M.fresh && CP.NEWS[spec.id] ? 'New: ' + CP.NEWS[spec.id][0].toLowerCase() : spec.creature ? spec.rule : spec.role, key.label, lead + .6); audio.fx('rise'); if (boss) audio.fx('cheer', 60, .6); }
  if (kind === 'lesson') { M.nextBeat = 0; M.from = o.less.id === 'pell' && save.quick && !ctx.help ? 1 : 0; setStep(ctx.step ?? M.from); } if (kind === 'practice') practiceCard(); if (kind === 'basics') { world.shotCap = 0; basics.i = null; basics.set(o.step || 0); }
  world.perch = kind === 'trial'; if (world.perch && spec.species !== 'mothling') CP.stump(world.bard.g);
  if (kind === 'trial') { M.q = () => trials.q; world.shotCap = .7; trials.begin(); }
}
function labels() { $('#lifeR b').textContent = innerWidth < 700 ? M.spec.short : M.spec.name; const key = M.key, al = [1, 2, 3, 4, 5, 6, 7].filter(q => key.altered(q, true)).map(q => key.name(q, true)); $('#shift small').textContent = al.length < 3 ? al.join(' ') : 'minor'; }
function plate(a, b, c, sec) { const e = $('#plate'); e.innerHTML = `<h2>${esc(a)}</h2><p>${esc(b || '')}</p><small>${esc(c)}</small>`; e.className = ''; void e.offsetWidth; e.style.animationDuration = sec + 's'; e.className = 'go'; document.body.classList.add('cine'); clearTimeout(plate.h); plate.h = setTimeout(() => document.body.classList.remove('cine'), sec * 1000 - 300); }
// Tempo can change mid-duel, so beats and seconds are joined by a list of segments.
const segAtT = t => { const L = M.segs; let i = L.length - 1; while (i && t < L[i].t) i--; return L[i]; }, segAtB = b => { const L = M.segs; let i = L.length - 1; while (i && b < L[i].b) i--; return L[i]; };
const beatAt = t => { const s = segAtT(t); return s.b + (t - s.t) / s.s; }, timeOf = b => { const s = segAtB(b); return s.t + (b - s.b) * s.s; };
const retime = (b, bpm) => M.segs.push({ b, t: timeOf(b), s: 60 / bpm });
const heard = () => M.hold ? M.hold.beat : beatAt(audio.now() - audio.latency);
// A held beat, like a fermata: the music waits for the one press that answers it.
function hold(h) {
  M.hold = { ...h, a: beatAt(audio.now()), at: audio.now(), got: [] }; const c = $('#coach'), t = CP.HOLD[h.kind]; c.innerHTML = `<b>${t[0]}</b><p>${t[1]}</p>`; c.className = 'go'; document.body.classList.add('hold'); audio.fx('swell'); buzz(20);
}
function answer(h, ts) {
  const H = M.hold, g = H.got; for (const d of new Set(h.degs)) g.push({ d, ts }); while (g.length && ts - g[0].ts > 160) g.shift(); let degs = null;
  if (H.kind === 'steal' && h.degs.length > 2 && h.degs[0] === 1) degs = h.degs;
  if (H.kind === 'join' && h.degs.length === 1 && h.degs[0] === H.deg) degs = h.degs;
  if (H.kind === 'block' && h.degs.length < 3) for (const x of g) for (const y of g) if (CP.intervalKind(M.key.pc(y.d) - M.key.pc(x.d)) === 'fifth') degs = [x.d, y.d];
  if (!degs) return; release(); submit(degs, H.beat);
}
function release() { const H = M.hold, dur = audio.now() - H.at; for (const s of M.segs) s.t += dur; M.hold = null; save.story[{ block: 'hBlock', steal: 'hSteal', join: 'hJoin' }[H.kind]] = 1; store(); $('#coach').className = ''; document.body.classList.remove('hold'); audio.fx('open', M.key.root + 60); }

// ---- events from the rules ----
function onEvent(type, e) {
  const d = M.duel, w = world, root = M.band ? M.band.ch.root + 60 : 60; coach.event(type, e);
  if (type === 'strike' && e.who === 'r') {
    const t = timeOf(e.beat); playDegs(M.key, e.degs, e.shift, t, M.spec.inst || 'fiddle', 'r', e.degs.length > 2 ? .9 : .85);
    e.uniq.forEach(x => w.noteFly('r', x, COL.r, e.degs.length > 2)); w.bard.do('strum'); if (M.kind !== 'duel' && !(M.kind === 'trial' && trials.dark)) lattice.show(e.degs, 'foe');
  }
  if (type === 'strike' && e.who === 'p' && e.err != null) judge(e);
  if (extra(type, e, d, w, root)) return;
  if (type === 'comp') { playDegs(M.key, [e.deg], false, timeOf(e.beat), M.spec.inst || 'fiddle', 'r', .18); w.bard.do('strum', .5); }
  if (type === 'chord') {
    M.band.setChord(e.ch, e.who === 'r' ? timeOf(e.beat) : audio.ctx.currentTime, d.beat); lattice.sounding(e.ch.degs); w.tension(d.tension, e.ch.func);
    if (e.who === 'r') w.float(e.ch.num, 'r', '#ffcfae', 1.25);
    w.castFx(e.who, CP.FUNC[e.ch.func], .6 + e.gain / 24); if (e.who === 'p') { w.fretAt = e.ch.deg; if (e.f.kind === 'build') w.float('+' + Math.round(e.gain), 'orb', CP.FUNC[e.ch.func], .9); }
    if (e.ch.func === 'D' && d.tension > 45) audio.fx('swell');
  }
  if (type === 'along') { sparkle(e.n); buzz(6); w.hype = Math.min(1, w.hype + .05); }
  if (type === 'asleep') { audio.damp(M.key.chord(e.deg).pcs.map((pc, i) => 48 + pc + (i && pc < M.key.pc(e.deg) ? 12 : 0))); coach.nag = performance.now(); }
  if (type === 'shieldup') { audio.shieldUp(M.band.ch.root + 60, timeOf(e.p.at), e.g); w.shield('p', 40, true); w.ring(w.staffAt(.1, 0), '#a6f2df', 2.6, .5); w.burst(w.staffAt(.08, 0), '#c9fff0', 30, 2.2, .06, .7, 0); buzz([20, 30, 40]); }
  if (type === 'spark') { w.float('+' + Math.round(e.x), 'orb', '#ffe9a8', .8); w.ring(w.orb.position, '#ffe08f', .9, .35); }
  if (type === 'launch') { w.shot(e); audio.fx('launch', root); if (e.from === 'r') w.bard.do('cast'); }
  if (type === 'impact' || type === 'dodged' || type === 'reflect') {
    const p = e.p; w.endShot(p.id);
    if (type === 'impact') { w.hitFx(p.to, e.dmg, e.blocked > 0 && e.dmg < 1.5); if (p.to === 'r' && p.volley && e.dmg >= .5) coach.hitN = { n: Math.round(e.dmg), b: e.blocked > 0, t: performance.now() }; if (e.sh) { w.shield('p', 0, true); w.shake(.35); w.post.punch('#d8fff2', .3, .5); for (const [z, q] of [[3.4, .5], [5.2, .8]]) w.ring(w.staffAt(.12, 0), '#a6f2df', z, q); w.burst(w.staffAt(.14, 0), '#e8fff8', 50, 4.2, .09, .9, -2); toast({ perfect: 'Perfect shield', good: 'Shielded', early: 'Shielded early' }[e.sh], e.sh === 'perfect' ? 'Some of it flies back' : e.sh === 'early' ? 'Closer to the line blocks more' : '', 'p', e.sh === 'perfect' ? 1.2 : .8); } else audio.fx(p.to === 'p' ? 'hurt' : 'impact', root, Math.min(1, .45 + e.dmg / 14)); if (e.blocked && !e.sh) { audio.fx('block', root); w.shield(p.to, d.a[p.to].ward, true); } if (e.perfect && !e.sh) toast(e.who === 'p' ? 'Perfect ward' : 'Warded', '', e.who); }
    if (type === 'dodged') { toast(p.to === 'p' ? 'Stepped aside' : M.spec.short + ' dodges', '', p.to); w.ring(p.to === 'p' ? w.staffAt(.3, 0) : w.rHand, '#ffffff', 2, .4); }
    if (type === 'reflect') { audio.fx('shatter', root); w.shield(e.who, 20, true); toast('Reflected', 'Octave', e.who); }
  }
  if (type === 'hurt') { if (e.dmg >= .5) w.float('−' + Math.max(1, Math.round(e.dmg)), e.who, e.who === 'r' ? '#ffe9a8' : '#ff9a80', e.small ? .6 : 1.2); if (e.small && e.who === 'r') w.burst(w.rHand, COL.p, 5, 1.4, .06, .35); if (e.who === 'p' && !e.small) flash(); }
  if (type === 'heal') { audio.fx('heal', root); w.float('+' + Math.max(1, Math.round(e.x)), e.who, '#a6f2c4', .9); w.burst(e.who === 'r' ? w.rHand : w.staffAt(.15, 0), '#8fe8b4', 16, 1.2, .07, .9, .8); }
  if (type === 'ward') { w.shield(e.who, e.total, true); if (e.who === 'p') audio.fx('ward', root); }
  if (type === 'shatter') { audio.fx('shatter', root); w.shield(e.who, 0, true); w.burst(e.who === 'r' ? w.rHand : w.staffAt(.2, 0), '#d9fff4', 40, 3.4, .1, .8, -5); toast('Shattered', 'Tritone breaks the ward', d.foe(e.who)); }
  if (type === 'spell') onSpell(e);
  if (type === 'dash') { w.hop(e.who); audio.fx('dash', root); }
  if (type === 'held') toast('Held', 'A suspension locks the tension', d.foe(e.who)); if (type === 'early' && e.who === 'p') toast('Too soon', 'Steal on the next beat', 'p');
  if (type === 'fumble') toast('Fumbled!', M.spec.short + ' loses a move', 'p');
  if (type === 'overtone') { audio.fx('swell'); if (d.tensionBy !== 'p') toast('Overstrung', 'Their string is about to snap', 'r'); else once('over', 'Overstrung', 'The orb is too full. Tap gold I and it all flies') || toast('Overstrung', 'Tap gold I before it snaps', 'p', 1.6); }
  if (type === 'snap') { toast('The string snaps', e.who === 'p' ? 'The orb was too full for too long' : 'They held the tension too long', d.foe(e.who)); w.ring(w.orb.position, '#ff5a3c', 6, .8); w.burst(w.orb.position, '#ff5a3c', 60, 5, .13, 1); audio.fx('hurt', root); }
  if (type === 'spot') { $('#panel').classList.toggle('mine', e.who === 'p'); }
  if (type === 'duet') { M.duetN = 0; toast(e.finale ? 'The First Song' : 'Duet', e.finale ? 'All four verses, then home. Play each ring as it closes' : 'Play each ring as it closes', 'p', 3); if (e.finale) { w.slow = w.slowTo = .3; w.slowT = .6; w.post.punch('#fff', .7, 1); for (const k of [...w.shots.keys()]) w.endShot(k); } audio.fx('cheer', root, .7); w.hype = 1; lattice.mute([]); audio.fx('swell'); lattice.hint(null); w.tension(0); }
  if (type === 'duethit') { w.ring(w.staffAt(.75, 0), '#ffe08f', .8, .4); w.hype = Math.min(1, w.hype + .08); buzz(8); }
  if (type === 'duetend') { lattice.clearFx(); toast(e.finale ? e.won ? 'The song is whole' : 'Almost. Bring it down once more' : e.won ? 'You carry the duet' : M.spec.short + ' carries the duet', Math.round(e.score * 100) + '% together', e.won ? 'p' : 'r', 2); }
  if (type === 'call' && M.kind === 'duel') toast(e.quoted ? 'Your phrase, returned' : 'A call', e.degs.join(' ') + ' · echo it, or play it backwards', 'r', 1, true);
  if (type === 'over' && M.kind === 'duel') endDuel(e.winner);
  if (M.kind === 'lesson') lessonEvent(type, e); if (M.kind === 'basics') basics.event(type, e); if (M.kind === 'trial') trials.event(type, e);
  if (['chord', 'strike', 'spell', 'snap', 'duet'].includes(type)) world.tension(d.tension);
}
// The newer rules: solos, modulating bosses, and creatures that bend one rule each.
function once(k, a, b) { if (save.story[k]) return false; save.story[k] = 1; store(); toast(a, b, 'p', 3.2); return true; }
function extra(type, e, d, w, root) {
  if (type === 'soloready') { audio.fx('ready', root); buzz(20); once('solo', 'Solo ready', 'Tap Solo, then play single notes') || toast('Solo ready', '', 'p'); }
  if (type === 'solo') { audio.fx('cheer', root, 1); audio.fx('swell'); w.hype = 1; w.post.punch('#ffe08f', .35, .6); toast('Solo', 'Every note strikes. Try not to repeat yourself', 'p', 2); }
  if (type === 'soloNote') { w.burst(w.staffAt(.5, w.lane(e.deg)), '#ffe08f', 5 + e.w * 8 | 0, 2, .08, .5, 0); if (e.w > .9) w.hype = Math.min(1, w.hype + .06); }
  if (type === 'soloend') { audio.fx('cheer', root, .4 + Math.min(1, e.n / 14)); toast(e.n > 12 ? 'They will talk about that one' : e.n > 6 ? 'A fine solo' : 'The solo ends', e.n + ' notes, ' + Math.round(e.dmg) + ' damage', 'p', 1.6); }
  if (type === 'break') {
    const p = e.ph, a = M.key, b = p.key; M.changing = e; retime(e.at, p.bpm); M.band.fill = Math.floor(e.at / 4) - 1; for (const k of [...w.shots.keys()]) w.endShot(k); audio.fx('break', root); audio.fx('cheer', root, .8); w.slow = w.slowTo = .35; w.slowT = .5; w.post.punch('#fff', .5, 1); w.bard.do('hit', 1); w.hype = 1; buzz([30, 40, 60]); lattice.mute([]); $('#callout').textContent = '';
    setTimeout(() => { if (!M || M.duel !== d) return; audio.fx('rise'); if (/[a-z]/i.test(p.line)) audio.speak(M.spec.inst, a, 9); const mv = [1, 2, 3, 4, 5, 6, 7].filter(q => !([1, 2, 3, 4, 5, 6, 7].some(x => a.name(x) === b.name(q)))).map(q => b.name(q)); const L = $('#lesson'); L.className = 'play mod'; L.innerHTML = `<h2>${esc(p.line)}</h2><p><b>${esc(a.label)} to ${esc(b.label)}.</b> ${esc(p.teach)}</p><footer><span>${mv.length ? 'New notes: ' + mv.map(esc).join(' ') : 'Same notes, new home'}</span></footer>`; frameUp(); }, 700);
  }
  if (type === 'phase') { const p = e.ph; M.changing = null; M.key = d.key; d.bpm = p.bpm; M.band.quiet = false; lattice.setKey(M.key, shift); lattice.sounding([1, 3, 5]); labels(); $('#lesson').textContent = ''; $('#lesson').className = 'play'; frameUp(); w.tension(0); toast(M.key.label, p.bpm + ' beats a minute', 'r', 1.6); w.ring(w.rHand, '#ffe08f', 7, 1); }
  if (type === 'tempo') { retime(Math.ceil(e.at + 1), e.bpm); toast('Faster', Math.round(e.bpm) + ' beats a minute', 'r'); audio.fx('boulder', root, .6); }
  if (type === 'mute') { lattice.mute(e.pads); audio.fx('mute', root); once('mute', 'A cell goes quiet', 'Land a cadence to shake it loose') || toast('Hushed', '', 'r'); }
  if (type === 'unmute') { lattice.mute([]); audio.fx('ward', root); }
  if (type === 'copied') toast(e.num + ' again?', 'It feeds on repeats', 'r');
  if (type === 'tense') { w.tension(d.tension); w.ring(w.orb.position, '#ff5a3c', 1.6, .5); if (e.first !== false) once('tense', 'It winds the string', 'Tension it adds is yours to release'); }
  if (type === 'second') { toast('Second wind', 'Still standing', 'p', 2); audio.fx('open', root); w.post.punch('#fff', .5, 1); }
  if (type === 'impact' && e.p.to === 'r' && e.dmg > 6) { audio.fx('cheer', root, Math.min(1, e.dmg / 16)); if (e.dmg > 11) { w.slow = w.slowTo = .4; w.slowT = .16; } }
  if (type === 'launch' && e.kind === 'boulder') audio.fx('boulder', root, .7);
  if (type === 'hurt' && e.who === 'p' && !e.small) buzz(Math.min(60, 15 + e.dmg * 3 | 0));
  return ['copied', 'tempo', 'phase', 'break'].includes(type);
}
// The big shield: one press answers whatever is on its way.
function raise() {
  if (!M || paused || M.over) return; audio.start(); if (M.hold) { if (M.hold.kind !== 'block') return; const b = M.hold.beat; release(); M.duel.shield('p', b); return; }
  M.duel.shield('p', beatAt(audio.now() - audio.latency - save.offset));
}
// A caught note flies from its cell up into the Duet bar.
function sparkle(n) {
  const a = $('#accord .track').getBoundingClientRect(), l = $('#lattice').getBoundingClientRect(), k = l.width / lattice.w, x = document.createElement('i'); if (!n.at || !a.width) return; x.className = 'spk'; document.body.append(x);
  const X = l.left + n.at.x * k, Y = l.top + n.at.y * k, X1 = a.left + a.width * Math.max(.1, M.duel.accord / 100), Y1 = a.top + a.height / 2, T = (p, q, s) => `translate(${p}px,${q}px) scale(${s})`;
  const go = x.animate([{ transform: T(X, Y, 1.3) }, { transform: T((X + X1) / 2 - 30, (Y + Y1) / 2, 1), offset: .5 }, { transform: T(X1, Y1, .7) }], { duration: 480, easing: 'ease-in' }); go.onfinish = go.oncancel = () => { x.remove(); const e = $('#accord'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
}
function solo() { if (!M || M.hold || paused || M.over || !(M.kind === 'duel' || M.kind === 'basics')) return; if (M.duel.startSolo(heard())) buzz(30); }
function onSpell(e) {
  const s = CP.SPELL[e.id]; let fresh = false;
  if (e.who === 'p') { const u = save.use[e.id] = (save.use[e.id] || 0) + (M.kind === 'duel' ? 1 : 0); if (M.kind === 'duel' && CP.TIERS.includes(u)) { M.tiers = (M.tiers || []).concat(s.name); setTimeout(() => M && !M.over && toast(s.name + ' ' + ['', 'II', 'III', 'IV'][CP.tier(u)], 'Mastery: 6% stronger from now on', 'p', 1.6), 900); } if (!save.found[e.id]) { save.found[e.id] = 1; fresh = true; store(); } }
  if (e.id === 'tritone' && e.broke) return; if (e.quiet && !fresh) return;
  const d = M.duel, back = { authentic: 1, plagal: 1, deceptive: 1, picardy: 1, steal: 1, full: 2, turnaround: 2, storm: 3, andalusian: 3, vamp: 3, doowop: 3 }[e.id];
  const path = back ? [...d.song.slice(-back).map(c => c.num), d.cur.num].join(' → ') : s.r.length < 26 ? s.r : '', P = d.prevCh;
  const name = e.id === 'authentic' && P ? (P.deg === 2 ? 'Phrygian cadence' : P.q === 'dim' ? 'Leading-tone cadence' : P.q === 'maj' && P.deg === 5 ? s.th : 'Modal cadence') : s.th, th = name + (path ? ' · ' + path : '');
  if (M.kind === 'trial' && e.id !== 'steal') return; if (M.kind === 'basics' && (basics.quick || basics.s.tour)) return; toast(s.name, e.volley > 1 ? 'Attack ' + e.volley + ' this turn: ' + (e.volley > 2 ? '50' : '25') + '% harder' : th, e.who, 1, false, fresh);
}
let toastT = 0, toastP = 0;
function toast(a, b, who, dur = 1, soft, fresh) {
  const now = performance.now(), pr = soft ? 0 : 1; if (soft && now < toastT) return; toastT = now + 1100 * dur; toastP = pr;
  const x = document.createElement('div'); x.className = who || 'p'; const h = document.createElement('b'); h.textContent = a; x.append(h); if (b) { const s = document.createElement('span'); s.textContent = b; x.append(s); } if (fresh && M && M.kind === 'duel') { const m = document.createElement('em'); m.textContent = 'New page in your grimoire'; x.append(m); } x.style.animationDuration = 1.7 * dur + 's'; $('#callout').replaceChildren(x);
}
function flash() { const p = $('#hud'); if (p.animate && world && !world.calm) p.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], 160); }
let jud = { t: 0, s: '' };
function judge(e) {
  // Learn this device's constant delay from the player's own average error.
  if (Math.abs(e.err) < .14) { M.calib.push(e.err); if (M.calib.length > 14) { const s = [...M.calib].sort((a, b) => a - b), m = s[s.length >> 1]; save.offset = clamp(save.offset + m * .35, -.16, .2); M.calib = []; store(); } }
  jud = { t: performance.now(), s: e.g === 'perfect' ? 'Perfect' : e.g === 'good' ? 'Good' : e.err > 0 ? 'Late' : 'Early', g: e.g };
}

// ---- input ----
let pend = null;
function press(h, ts, slide) {
  const key = M ? M.key : lattice.key, road = J && J.pz; audio.start();
  if (M && !road && !paused && !M.over && !M.hold && h.degs.length > 2 && M.duel.rests(h.degs[0])) { onEvent('asleep', { deg: h.degs[0] }); return; }
  const lag = clamp((performance.now() - ts) / 1000, 0, .08), t = audio.ctx.currentTime;
  playDegs(key, h.degs, road ? false : shift, t, save.lute, 'p', 1); if (world.mode === 'duel') { [...new Set(h.degs)].forEach(d => world.noteFly('p', d, COL.p, h.degs.length > 2)); world.fretAt = h.degs[0]; }
  if (road) { const say = () => { const p = pend; pend = null; clearTimeout(p.h); J.heard([...new Set(p.degs)]); }; if (pend && ts - pend.ts > 85) say(); if (pend) pend.degs.push(...h.degs); else pend = { road: 1, ts, degs: [...h.degs], h: setTimeout(say, 90) }; return; }
  if (!M || paused || M.over) return;
  if (M.hold) { answer(h, ts); return; } if (M.kind === 'basics' && basics.press(h, ts)) return;
  const b = beatAt(audio.now() - audio.latency - lag - save.offset); M.ai && M.ai.heard(b);
  if (h.degs.length === 1) { M.pp = (M.pp || []).filter(x => b - x.b < 9); M.pp.push({ b, d: h.degs[0] }); if (M.ai) M.ai.playerPhrase = M.pp.map(x => x.d); }
  if (slide) { flush(); submit(h.degs, b); return; }
  if (pend && b - pend.b < .085 / M.spb) { pend.degs.push(...h.degs); if (pend.degs.length >= 5) flush(); return; }
  flush(); pend = { degs: [...h.degs], b, h: setTimeout(flush, 82) };
}
function flush() { if (!pend || pend.road) return; const p = pend; pend = null; clearTimeout(p.h); submit(p.degs, p.b); }
function submit(degs, b) { if (!M || M.over) return; if (b < 0) return; if (M.kind === 'basics') b = basics.snap(b); const u = [...new Set(degs)]; M.duel.play('p', u.length === 1 && degs.length > 1 ? [u[0], u[0]] : u, b, { shift }); if (shift && !shiftHeld && u.length > 1) setShift(false); }
function setShift(v) { if (v && M && (!M.feat.shift || (M.kind === 'basics' && $('#shift').classList.contains('off')))) return; if (v && !shift && M && M.kind === 'basics') setTimeout(() => M && M.kind === 'basics' && basics.button('shift')); shift = v; $('#shift').classList.toggle('lit', v); if (lattice && lattice.key) lattice.setKey(lattice.key, v); }
function dash(dir) { if (M && !(M.kind === 'basics' && $('#step').classList.contains('off')) && !paused && !M.over && !M.hold && M.feat.step) M.duel.dash('p', heard()); }
const KEYS = { q: 0, a: 1, w: 2, s: 3, e: 4, d: 5, r: 6, f: 7, t: 8 };
addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.target.matches('input,select')) return; const k = e.key.toLowerCase();
  if (k === 'escape' || k === 'p') { if (M && !M.over && screen === null) pause(); else if (paused) resume(); return; }
  if (J && J.pz) { if (k in KEYS) lattice.fire({ kind: 'note', pads: [KEYS[k]] }, e.timeStamp, false); const m = /^(Digit|Numpad)([1-7])$/.exec(e.code); if (m) { const g = lattice.gems.find(g => g.deg === +m[2]); lattice.fire({ kind: 'gem', pads: g.pads, gem: g.i }, e.timeStamp, false); } return; }
  if (world.mode !== 'duel') return; if (k === 'enter') solo(); if (k === 'b') raise();
  if (k === 'shift') { shiftHeld = true; setShift(true); } if (k === ' ') { e.preventDefault(); setShift(!shift); }
  if (k === 'arrowleft' || k === 'arrowright') { e.preventDefault(); dash(); }
  if (k in KEYS) { const h = { kind: 'note', pads: [KEYS[k]] }; lattice.fire(h, e.timeStamp, false); }
  const m = /^(Digit|Numpad)([1-7])$/.exec(e.code); if (m) { const g = lattice.gems.find(g => g.deg === +m[2]); lattice.fire({ kind: 'gem', pads: g.pads, gem: g.i }, e.timeStamp, false); }
});
addEventListener('keyup', e => { if (e.key === 'Shift') { shiftHeld = false; setShift(false); } });
$('#shift').addEventListener('pointerdown', e => { e.preventDefault(); audio.start(); setShift(!shift); });
$('#shield').addEventListener('pointerdown', e => { e.preventDefault(); raise(); }); $('#step').addEventListener('pointerdown', e => { e.preventDefault(); dash(); }); $('#solo').addEventListener('pointerdown', e => { e.preventDefault(); solo(); });
{ let sx = 0, sy = 0, id = null, done = false; const c = $('#scene');
  c.addEventListener('pointerdown', e => { if (!M) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; done = false; });
  c.addEventListener('pointermove', e => { if (!world || world.mode === 'road') return; if (e.pointerId === id) { const dx = e.clientX - sx, dy = e.clientY - sy; world.lookTo.x = clamp(-dx / innerWidth * .5, -.25, .25); world.lookTo.y = clamp(-dy / innerHeight * .3, -.12, .12); if (!done && Math.abs(dx) > 46 && M) { done = true; world.hopDir = Math.sign(dx); dash(); } } else if (e.pointerType === 'mouse' && id === null) { world.lookTo.x = -(e.clientX / innerWidth - .5) * .16; world.lookTo.y = -(e.clientY / innerHeight - .4) * .06; } });
  for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { if (e.pointerId === id) { id = null; if (world) world.lookTo = { x: 0, y: 0 }; } }); }
document.addEventListener('gesturestart', e => e.preventDefault());

// ---- lessons ----
const kit = () => ({ say: (degs, n) => M.duel.play('r', degs, n, { noArp: true, plain: true }), motif: M.motif || (M.motif = [[1, 2, 3], [5, 4, 3], [3, 5, 4], [1, 3, 2]][Math.floor(Math.random() * 4)]) });
function setStep(i) {
  M.i = i; M.n = 0; M.done = false; M.motif = null; const d = M.duel, s = M.less.steps[i]; d.a.p.hp = d.a.p.max; d.a.r.hp = d.a.r.max; d.a.p.hist = []; d.a.p.notes = []; d.a.p.stale = {}; if (s.on) { d.tension = 0; d.last = null; world.tension(0); } d.call = null;
  lattice.hint(s.hi || null); $('#shift').classList.toggle('hint', !!(s.hi && s.hi.shift)); $('#step').classList.toggle('hint', !!(s.hi && s.hi.step)); lessonCard();
}
function lessonCard() {
  const L = $('#lesson'), s = M.less.steps[M.i], rival = CP.RIVALS.find(r => r.id === M.less.id); L.className = 'play' + (M.done ? ' done' : '');
  L.innerHTML = `<h2>${esc(s.t)}</h2><p>${esc(s.s)}</p><footer>${s.end ? '<span></span>' : `<span>${M.done ? 'Well played' : `${M.n} of ${s.n} ${esc(s.unit)}`}</span>`}${s.end ? `<button class="go">${M.ctx.road ? M.ctx.help ? 'Done' : 'Back to the road' : M.ctx.help ? 'Done' : 'Duel ' + esc(rival.short)}</button>` : M.i === M.from && M.less.id === 'pell' ? '<button class="quiet" data-k="1">I know how to duel</button>' : `<button class="quiet">Skip ${M.i + 1 - M.from} of ${M.less.steps.length - M.from}</button>`}</footer>`;
  if (s.call && M.motif && !M.done) { const f = L.querySelector('footer span'); f.textContent = `My call: ${M.motif.join('  ')}` + (s.t.startsWith('Now') ? ', so play ' + [...M.motif].reverse().join('  ') : ''); }
  frameUp(); L.querySelector('button').onclick = e => { if (e.currentTarget.dataset.k) { coach.skip(); store(); setStep(M.less.steps.length - 1); return; } if (s.end) { save.lessons[M.less.id] = 1; const c = M.ctx; if (c.road) save.nodes[CP.REGIONS[save.region].id][c.road] = 1; store(); if (c.road) { J.wipe(() => { quit(); const R = world.road, n = R && R.nodes.find(q => q.id === c.road); if (n) n.done = true; if (!save.story['l' + save.region]) { save.story['l' + save.region] = 1; J.gain(10); } J.back(); }); } else if (c.help) { quit(); title(); } else intro(rival); } else setStep(M.i + 1); };
}
function lessonEvent(type, e) {
  const s = M.less.steps[M.i]; if (!s || M.done || !s.on || !s.on(type, e)) return;
  M.n++; if (M.n >= s.n) { M.done = true; audio.fx('heal', M.key.root + 60); const at = M.i; setTimeout(() => { if (M && M.kind === 'lesson' && M.i === at && !paused) setStep(at + 1); else if (M) M.stuck = at; }, 1500); } lessonCard();
}
function startLesson(id, ctx) { const L = CP.LESSONS.find(l => l.id === id), r = CP.RIVALS.find(r => r.id === id); startMatch({ kind: 'lesson', ctx, less: L, spec: { ...L, name: 'Maestra Strix', short: 'Strix', species: 'owl', arena: 'study', inst: 'fiddle', loop: r.loop, hp: 150, skill: {} } }); }
// ---- First Notes, for people who have never played ----
function look(q) { document.querySelectorAll('.lookat').forEach(e => e.classList.remove('lookat')); if (q) document.querySelectorAll(q).forEach(e => e.classList.add('lookat')); }
const basicsHost = { M: () => M, save, store, esc, get lattice() { return lattice; }, get coach() { return coach; }, get world() { return world; }, beat: () => heard(), shift: v => setShift(v), submit: g => submit(g, heard()),
  jump: k => { for (const s of M.segs) s.t -= k * M.spb; }, hush: () => audio.setPad(null, audio.ctx.currentTime), chime: () => audio.fx('heal', M.key.root + 60), corner: k => $('#shift').classList.toggle('hint', k === 'shift'),
  stage: s => { const on = s.show || []; for (const k of ['shift', 'step', 'accord', 'solo']) $('#' + k).classList.toggle('off', !on.includes(k)); $('#shift').classList.remove('hint'); $('#step').classList.remove('hint'); look(s.look); for (const k of [...world.shots.keys()]) world.endShot(k); world.tension(0); lattice.clearFx(); lattice.only = !!s.cells; document.body.classList.toggle('quick', basics.quick); document.body.classList.toggle('cells', !!s.cells); if (!s.timed) audio.setPad(null, audio.ctx.currentTime); },
  card: (h, done, next, out) => { const L = $('#lesson'); L.className = 'play bas' + (done ? ' done' : ''); L.innerHTML = h; const n = L.querySelector('[data-n]'); if (n) n.onclick = next; L.querySelector('[data-x]').onclick = out; frameUp(); },
  over: w => { toast(w === 'p' ? 'You win' : 'Almost. Once more', '', w, 1.6); if (w === 'p') { world.ko(); audio.fx('cheer', M.key.root + 60, 1); } },
  last: () => M.ctx.first || M.ctx.go ? 'Begin the journey' : 'Done', leave: end => { const c = M.ctx; world.koT = 0; if (c.first || (end && c.go)) return J.wipe(() => { quit(); J.begin(); }); quit(); c.back ? c.back() : title(); } };
// ---- training on the first road ----
const trialHost = { M: () => M, esc, get lattice() { return lattice; }, get coach() { return coach; }, get world() { return world; }, beat: () => heard(), chime: () => audio.fx('heal', M.key.root + 60), fed: () => { world.hype = 1; audio.fx('cheer', M.key.root + 60, .6); }, card: (...a) => basicsHost.card(...a),
  stage: s => { $('#accord').classList.toggle('off', !s.show); look(s.duet || s.join ? '#accord' : null); world.koT = 0; world.tension(0); lattice.clearFx(); world.bard.mood = 'idle'; },
  last: () => M.ctx.road ? 'Walk on' : 'Done', leave: () => { const c = M.ctx; world.koT = 0; if (c.road) { const id = c.road; J.wipe(() => { quit(); J.trainedNow(id); }); } else { quit(); practice(); } } };
function startTrial(id, ctx = {}) { startMatch({ kind: 'trial', ctx, spec: CP.TRIALS[id] }); }
function startFirst(ctx = {}) { startBasics(0, { ...ctx, quick: 1 }); }
function startBasics(i, ctx = {}) { startMatch({ kind: 'basics', step: i, ctx, spec: { id: 'basics', tonic: 'C', mode: 'major', bpm: ctx.quick ? 66 : 76, swing: 0, band: 'folk', name: 'Maestra Strix', short: 'Strix', species: 'owl', arena: 'study', inst: 'fiddle', loop: [1, 4, 1, 5], hp: 150, skill: {} } }); }
function basicsMenu(back, ctx = {}) {
  const sv = save.basics || { done: {} }, at = sv.at || 0, L = CP.BASICS.flat1; show('basics', head('Every button explained') + `<p>The long version. Press each button once and read what it is in music and what it does as magic. Pick any chapter.</p><div class="row"><button class="hot" id="bgo">${at ? 'Carry on: ' + esc(L[at].ch.name.toLowerCase()) : 'Start'}</button>${at ? '<button id="bnew">Start over</button>' : ''}</div><div class="chaps">${CP.BASICS.map((c, i) => `<button data-c="${c.id}" class="${sv.done[c.id] ? 'got' : ''}"><i>${i + 1}</i><b>${esc(c.name)}</b><span>${esc(c.sub)}</span></button>`).join('')}</div>`);
  on('#back', back); on('#bgo', () => startBasics(at, ctx)); on('#bnew', () => startBasics(0, ctx)); on('[data-c]', b => startBasics(basics.first(b.dataset.c), ctx));
}
function newcomer() {
  show('newcomer', head('New to music?') + '<div class="row col"><button class="hot" id="nw">Yes, show me</button><button id="kn">No, take me to the road</button></div><p>It takes about a minute.</p>');
  on('#back', title); on('#nw', () => startFirst({ first: 1 })); on('#kn', () => J.wipe(() => J.begin()));
}
function practiceCard() { const L = $('#lesson'); L.innerHTML = `<p><b>${esc(M.key.label)}</b>, ${M.spec.bpm} beats a minute. Nothing can hurt you here.</p><footer><button class="quiet" id="pg">Grimoire</button><button id="pc">Change key</button></footer>`; frameUp(); $('#pg').onclick = () => { pause(true); grimoire(); }; $('#pc').onclick = () => { quit(); practice(); }; }

// ---- frame loop ----
let prev = 0, ribbon, rx, chipKey = '', chipT = 0;
function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (ts - prev) / 1000 || .016); prev = ts; let beat = ts / 1000 * 1.35;
  if (M && !paused) {
    const now = audio.now(), a = M.hold ? M.hold.a : beatAt(now), d = M.duel; M.spb = segAtT(now).s; beat = beatAt(now - audio.latency); if (M.hold) beat = M.hold.beat; world.accTo = d.accord / 100;
    if (M.changing && !M.flip && a >= M.changing.at - .2) { M.flip = 1; M.band.key = M.changing.ph.key; M.band.ch = M.band.key.chord(1); M.band.lastCast = -99; M.band.quiet = false; audio.setPad(M.band.voiced(M.band.ch), timeOf(M.changing.at), .6); } if (!M.changing) M.flip = 0;
    if (!M.over) {
      M.band.level = d.duet || d.soloing(beat) ? 3 : d.accord >= 66 ? 3 : d.accord >= 33 ? 2 : 1;
      if (M.ai) M.ai.update(a, .09 / M.spb);
      if (M.kind === 'lesson') while (M.nextBeat <= a + .09 / M.spb) { const s = M.less.steps[M.i]; if (s && s.script && !M.done) { if (M.stepAt !== M.i) { M.stepAt = M.i; M.b0 = M.nextBeat + 2; } if (M.nextBeat >= M.b0) { s.script(M.nextBeat - M.b0 === 0 ? 0 : M.nextBeat - M.b0, proxy(d, M.nextBeat, M.b0), kit2(M.b0)); if (s.call && (M.nextBeat - M.b0) % 8 === 0) lessonCard(); } } M.nextBeat++; }
      if (M.kind === 'duel' && !M.hold && !M.over) { const h = coach.frame(beat); world.orbPull = coach.pull; world.shotCap = coach.cap; $('#orbn').classList.toggle('mine', coach.mine); if (h && !pend) { hold(h); beat = h.beat; } }
      if (M.kind === 'basics') basics.frame(a, beat, .09 / M.spb);
      if (M.kind === 'trial' && !M.hold) { const h = trials.frame(a, beat, .09 / M.spb); if (h && !pend) { hold(h); beat = h.beat; } }
      if (!M.over) d.update(beat); if (M && d.duet && !M.over) { lattice.approach(d.duet.notes, beat); while (M.duetN < d.duet.notes.length && d.duet.notes[M.duetN].b <= a + .2 / M.spb) { const n = d.duet.notes[M.duetN++]; playDegs(M.key, n.gem ? n.degs : [CP.wrap(n.degs[0] + 2)], false, timeOf(n.b), M.spec.inst, 'r', .7); if ((n.b - d.duet.start) % 4 === 0 || n.gem) { M.band.setChord(n.ch, timeOf(n.b), n.b); lattice.sounding(n.ch.degs); } world.noteFly('r', n.degs[0], '#ffe08f'); world.bard.do('strum'); } }
      if (M && !M.over && d.along.length) lattice.approach(d.along, beat);
      if (M && !M.over) { const c = Math.floor(beat); if (c !== M.last) { M.last = c; if (c >= 0 && c < 4 && M.kind === 'duel') $('#count').innerHTML = `<span>${4 - c}</span>`; if (c === 4) $('#count').textContent = ''; if (d.phaseN === 1 && c % 32 === 31 && M.kind === 'duel') M.band.fill = Math.floor((c + 1) / 4); if (M.kind === 'duel' && c === 4) toast('Your turn', 'Green, red, gold. It fires the moment you press gold', 'p', 1.5); } }
      // Let the bass hear the rival's next chord before it lands, or it plays the old root on the downbeat.
      if (M && (M.ai || M.q) && !d.duet && !d.brk && !M.over) for (const x of coach.queue()) if (x.t === 'chord' && x.b > a && x.b - a < .17 / M.spb) M.band.ch = M.key.chord(x.deg, { sev: x.sev, shift: x.shift });
      if (M && !M.over && !(M.kind === 'basics' && basics.still)) M.band.update(a, timeOf, .16 / M.spb);
    }
    if (M && !document.body.classList.contains('menu')) { hud(); drawRibbon(beat); tell(beat); audio.duck(!M.over && !M.duel.duet && !M.duel.brk && (M.kind === 'duel' || M.kind === 'trial') && M.duel.spot(beat) === 'r' ? .5 : 1); const o = world.screen(world.orb.position); $('#hud').style.opacity = $('#panel').style.opacity = world.cineT > .45 || M.over ? 0 : ''; const e = $('#orbn'), v = Math.round(M.duel.tension); e.style.display = v > 0 && world.orb.visible ? '' : 'none'; if (v > 0) { e.style.transform = `translate(${o.x.toFixed(1)}px,${o.y.toFixed(1)}px) translate(-50%,-50%)`; if (e._v !== v) { e._v = v; e.innerHTML = v + (v >= 100 ? '<small>Overstrung</small>' : ''); } } }
  } else if (J && J.on) { J.frame(); beat = J.beat(); }
  if (!paused || world.mode === 'menu') world.frame(dt, beat, M && M.duel);
  if (roll) roll();
}
// Lesson scripts count beats from the start of the step but act on real beats.
const proxy = (d, real, b0) => ({ get proj() { return d.proj; }, get a() { return d.a; }, launch: (w, x, n, o) => d.launch(w, x, real, o), addWard: (w, x) => d.addWard(w, x, real), emit: (...a) => d.emit(...a), set call(c) { d.call = { ...c, beat: c.beat + b0, end: c.end + b0 }; }, get call() { return d.call; } });
const kit2 = b0 => { const k = kit(); return { motif: k.motif, say: (g, n) => k.say(g, n + b0) }; };

function hud(force) {
  if (!M) return; const d = M.duel;
  for (const w of ['p', 'r']) { const A = d.a[w], L = $(w === 'p' ? '#lifeP' : '#lifeR'), sig = [A.hp | 0, A.ward | 0, A.veil, A.dot, A.mark, d.beat < A.mirror, w === 'p' ? Math.min(24, A.streak) : 0].join(); if (L._s === sig && !force) continue; L._s = sig; L.querySelector('i').style.width = Math.max(0, A.hp / A.max * 100) + '%'; L.querySelector('s').style.width = A.ward / 40 * 100 + '%';
    L.querySelector('small').innerHTML = [A.ward > 1 ? 'Ward ' + Math.round(A.ward) : '', A.veil ? 'Veil' : '', d.beat < A.mirror ? 'Mirror' : '', A.dot ? 'Cursed' : '', A.mark ? 'Marked' : '', w === 'p' && A.streak > 3 ? 'Groove ×' + (1 + Math.min(A.streak, 24) / 60).toFixed(2) : ''].filter(Boolean).slice(0, 3).map(q => `<span>${q}</span>`).join(' '); world.shield(w, A.ward); }
  $('#accord i').style.width = Math.max(6, d.accord) + '%'; $('#accord').classList.toggle('full', d.accord >= 100); { const x = d.duet ? 'Duet!' : d.accord >= 100 ? 'Duet next!' : 'Duet', q = $('#accord small'); if (q.textContent !== x) q.textContent = x; } $('#step').classList.toggle('cd', d.beat < d.a.p.dodgeCd);
  const now = performance.now(); if (now - chipT > 140) { chipT = now; const sl = $('#solo'), sv = d.soloing() ? 100 : Math.round(d.solo); if (sl._v !== sv + '' + d.soloing()) { sl._v = sv + '' + d.soloing(); sl.style.setProperty('--v', sv + '%'); sl.classList.toggle('ready', d.solo >= 100); sl.classList.toggle('live', d.soloing()); } const cl = M.kind === 'duel' && !d.duet && !M.over && d.call && !d.call.used && d.beat >= d.call.beat && d.beat - d.call.end < 11 ? d.call.degs.join(' ') : '', k = cl; if (k !== chipKey) { chipKey = k; $('#chips').innerHTML = (cl ? `<span class="cl"><b>Call</b>${cl}</span>` : ''); } }
}
// The reader above the ribbon: what the rival is doing, and what to press. It stays through the first road.
let tellK = '', litK = '';
function tell(b) {
  const T = M.kind === 'trial', d = M.duel, live = !M.hold && !M.over, on = live && (T ? trials.s && trials.s.tell !== false && !trials.done : M.kind === 'duel' && save.guide !== 'off');
  const q = on ? coach.tell(b, T && trials.s.quiz && !trials.missed) : null, S = q && q.slots, k = q ? q.slice(0, 3).join('|') + (S ? S.n + '.' + S.gaps + S.x : '') : '';
  // What sleeps, what wakes, and the shield: these are the rules on show, so they do not fade with the guiding lights.
  const act = !M.over && d.strict && !d.duet && !d.brk && !d.soloing(b), rest = act && d.spot(b) === 'r' && (d.forced || b >= d.phase0 - .5) && !(T && trials.done), st = act ? coach.opening(b) : null, inc = act && d.proj.filter(p => p.to === 'p' && !p.pierce && !p.sh && !(d.a.p.mirror >= p.at)).sort((x, y) => x.at - y.at)[0], P = $('#panel'), H = $('#shield');
  P.classList.toggle('rest', !!rest); P.classList.toggle('wake', (st != null && b >= st - .3) || !!(act && d.overstrung())); P.classList.toggle('sings', !!rest && coach.sings()); $('#accord').classList.toggle('sing', !!rest && coach.sings());
  H.classList.toggle('go', !!inc && inc.at - b < 2.6); if (inc) { const u = Math.max(0, Math.min(1, (inc.at - b) / 2.2)); H.style.setProperty('--u', (1 + u * .9).toFixed(3)); H.classList.toggle('now', inc.at - b < .22); }
  if (M.kind === 'duel' || (T && trials.s && trials.s.turn === 'both')) { const lit = q && q.lit, lk = lit ? lit.join() : ''; if (lk !== litK) { litK = lk; lattice.hint(lit ? { pads: CP.PADS.map((g, i) => lit.includes(g) ? i : -1).filter(i => i >= 0) } : null); } }
  if (k === tellK) return; tellK = k; const e = $('#tell'); document.body.classList.toggle('telling', !!q); e.className = q ? 'go t-' + q[0] : ''; if (!q) return;
  const pips = i => `<u class="${S.n === i ? 'at' : ''}">${[0, 1, 2, 3].map(x => x < S.gaps[i - 1] ? '<s class="on"></s>' : x === S.gaps[i - 1] && S.n === i ? '<s class="add">+</s>' : '<s></s>').join('')}</u>`;
  e.innerHTML = `<b>${esc(q[1])}${S && S.x ? ` <em>${S.x}</em>` : ''}</b>` + (S ? `<i class="slots">${S.num.map((x, i) => `<q class="f${'SDT'[i]} ${i < S.n ? 'on' : i === S.n ? 'at' : ''}">${esc(x)}</q>${i < 2 ? pips(i + 1) : ''}`).join('')}</i>` : q[2] ? `<i>${esc(q[2])}</i>` : '');
}
// The ribbon: whose phrase it is, what is about to land, and what the rival is about to play.
function drawRibbon(b) {
  const c = ribbon, dpr = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight; if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } const x = rx, d = M.duel; x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  const y0 = 3, h = H - 6, px = W * .16, u = (W - px) / 8.5, X = q => px + (q - b) * u; x.save(); x.beginPath(); x.roundRect ? x.roundRect(0, y0, W, h, h / 2) : x.rect(0, y0, W, h); x.clip(); x.fillStyle = '#2b1119'; x.fillRect(0, 0, W, H);
  for (let q = Math.floor(b - 2); q < b + 10; q++) { const s = d.brk && q < d.brk.at ? 'n' : q < d.soloUntil && d.soloStat ? 's' : d.duet && q < d.duet.end ? 'd' : q < d.phase0 && !d.lesson ? 'n' : d.spot(q + .01); x.fillStyle = { p: '#f2bd4e', r: '#8a2838', d: '#2f9f86', n: '#5b3a40', s: q % 2 ? '#ffe9a8' : '#fff6d8' }[s]; x.fillRect(X(q) + .5, 0, u + .5, H); x.fillStyle = s === 'r' || s === 'n' ? '#fff3' : '#2b111955'; x.fillRect(X(q), y0, q % 4 === 0 ? 2.5 : 1, h); }
  x.font = '700 14px "Alegreya Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; const mid = H / 2 + .5;
  if (d.brk) { x.fillStyle = '#ffe3cf'; x.fillText('Changing key', px + 24, mid); } else if (d.soloing(b)) { x.fillStyle = '#7a3a10'; x.fillText('Solo: ' + Math.ceil(d.soloUntil - b) + ' beats', px + 24, mid); } else if (!d.lesson && !d.duet && b >= d.phase0) { const nx = d.nextSwap(b), cur = d.spot(b), lab = s => s === 'p' ? 'Your turn' : M.spec.short + '’s turn'; if (nx < b + 8) { x.fillStyle = d.foe(cur) === 'p' ? '#2b1119' : '#ffe3cf'; x.fillText(lab(d.foe(cur)), X(nx) + 8, mid); } }
  if (d.duet) { x.fillStyle = '#fff'; x.fillText(b < d.duet.start - .5 ? 'Duet: get ready' : 'Duet', px + 24, mid); }
  if (M.ai || M.q) { x.textAlign = 'center'; for (const q of coach.queue()) if (M.feat.steal && q.t === 'chord' && q.b > b && q.b < b + 5 && d.spot(q.b) === 'r') { const ch = M.key.chord(q.deg, { sev: q.sev, shift: q.shift }); x.fillStyle = { T: '#d08c15', S: '#1f8b74', D: '#dc3f26' }[ch.func]; x.beginPath(); x.arc(X(q.b), mid, h * .44, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `700 ${ch.num.length > 3 ? 11 : 15}px "Grenze Gotisch",serif`; x.fillText(ch.num, X(q.b), mid + 1); } }
  // Red with no gold right behind it: an empty ring marks the beat where the player may take the orb.
  if ((M.ai || M.q) && M.feat.steal && d.strict && !d.duet && !d.brk) { const Q = coach.queue().filter(q => q.t === 'chord'), L = d.last, V = Q.filter(q => M.key.chord(q.deg).func === 'D'); if (L && L.by === 'r' && L.func === 'D' && b - L.beat < 1.2) V.push({ b: L.beat }); for (const q of V) { const at = Math.round(q.b) + 1; if (at < b - .2 || at > b + 5 || d.spot(at) !== 'r' || Q.some(o => o.b > q.b && o.b <= at + .1)) continue; M.ringAt = at; x.strokeStyle = '#ffcf5a'; x.lineWidth = 2.5; x.setLineDash([4, 3.5]); x.beginPath(); x.arc(X(at), mid, h * .38, 0, 7); x.stroke(); x.setLineDash([]); } }
  if (d.snapAt != null) { x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 14px "Alegreya Sans",sans-serif'; x.fillText('Snap', X(d.snapAt), mid); }
  const f = Math.exp(-(b - Math.floor(b)) * 5); x.fillStyle = '#fff'; x.fillRect(px - 2, 0, 4, H); x.beginPath(); x.arc(px, mid, 5 + f * 6, 0, 7); x.fill();
  // Only what is coming at the player is marked. Their own spells are on show in the scene.
  for (const p of d.proj) if (p.to === 'p') { const X0 = X(p.at), r = h * .42; x.save(); x.translate(X0, mid); x.rotate(Math.PI / 4); x.fillStyle = p.to === 'p' ? '#ff2f1f' : '#fff4dc'; x.strokeStyle = '#2b1119'; x.lineWidth = 3; x.beginPath(); x.rect(-r * .7, -r * .7, r * 1.4, r * 1.4); x.fill(); x.stroke(); x.restore(); if (p.to === 'p') { x.fillStyle = '#fff'; x.font = '800 15px "Alegreya Sans",sans-serif'; x.textAlign = 'center'; x.fillText(p.pierce ? '!!' : '!', X0, mid); } }
  const age = performance.now() - jud.t; if (age < 520) { x.globalAlpha = 1 - age / 520; x.textAlign = 'left'; x.font = '800 15px "Alegreya Sans",sans-serif'; const tx = jud.s, wd = x.measureText(tx).width; x.fillStyle = '#2b1119'; x.fillRect(px + 14, 0, wd + 14, H); x.fillStyle = { perfect: '#ffe08f', good: '#a6f2df', loose: '#ffab98' }[jud.g]; x.fillText(tx, px + 21, mid); x.globalAlpha = 1; }
  x.restore(); x.strokeStyle = '#4a1a24'; x.lineWidth = 2.5; x.beginPath(); x.roundRect ? x.roundRect(1.2, y0, W - 2.4, h, h / 2) : x.rect(0, y0, W, h); x.stroke();
}

// ---- screens ----
function show(id, html, glass) { screen = id; document.body.classList.toggle('menu', id !== null); $('#sheet').style.background = ''; $('#title').classList.toggle('show', id === 'title'); const s = $('#sheet'); s.classList.toggle('show', !!html); s.classList.toggle('glass', !!glass); if (html) { s.innerHTML = `<div>${html}</div>`; s.scrollTop = 0; } }
const on = (q, f) => document.querySelectorAll(q).forEach(b => b.addEventListener('click', () => { audio.start(); f(b); }));
const head = (t, back = 'Back') => `<div class="top"><h2>${t}</h2><button id="back">${back}</button></div>`;
function nextFoe() { return CP.RIVALS.find(r => !save.wins[r.id]) || CP.RIVALS[4]; }
function title() {
  stopReplay(); M = null; if (J.on) J.leave(); J.menuBack = null; J.run = null; audio.ctx && audio.stopAll(); const r = CP.REGIONS[save.region], b = CP.byId(r.boss), begun = save.story.begun || Object.keys(save.lessons).length;
  world.wideShot = 0; world.mode = 'menu'; world.setInset(0); world.accTo = .5; world.setArena(b.arena); if (world.bard.sp !== b.species) world.setRival(b.species); world.bard.mood = 'idle'; world.setFriends([]); audio.ctx && audio.ambience(r.biome);
  $('#title p').style.display = begun ? 'none' : ''; $('.acts').innerHTML = `<button class="big" id="go">${begun ? 'Walk on' : 'Begin the journey'}</button>${begun ? `<span class="where">${esc(r.name)}${save.encore ? ', encore ' + save.encore : ''}</span><button id="mM">Map</button><button id="mB">Satchel</button><button id="mO">${save.wins.pell ? 'Open mic' : 'Practice'}</button>` : ''}<button id="mR">Duels</button><button id="mG">Grimoire</button>${begun && save.wins.pell ? '<button id="mP">Practice</button>' : begun ? '<button id="mS2">Settings</button>' : '<button id="mP">Practice</button>'}`;
  $('#load').innerHTML = '<button id="mN">New to music?</button><button id="mH">How to duel</button><button id="mS">Settings</button><button id="mT">Trailer</button>'; on('#mT', trailer); on('#mH', () => help(title)); on('#mN', () => startFirst(begun ? {} : { go: 1 }));
  on('#go', () => begun ? J.wipe(() => J.go(save.region)) : save.quick ? J.wipe(() => J.begin()) : newcomer()); on('#mM', () => J.map()); on('#mB', () => J.satchel()); on('#mO', () => save.wins.pell ? J.mic() : practice()); on('#mR', rivals); on('#mP', practice); on('#mG', grimoire); on('#mS', settings); on('#mS2', settings); show('title');
}
function trailer() {
  audio.ambience(null); show('trailer', head('Trailer') + '<video id="vid" src="trailer.mp4" poster="trailer.jpg" controls playsinline preload="metadata"></video>'); const v = $('#vid');
  $('#back').onclick = () => { v.pause(); title(); }; v.play().catch(() => {});
}
const SEAL = { pell: '#c25a1f', vesper: '#7a1f3d', orsino: '#22558c', umbral: '#2b1a24', tacet: '#141216', moth: '#6a5a86', toad: '#4f6a34', wraith: '#4a2c5e', crab: '#9a5a24', magpie: '#23253a', imp: '#c8324a', golem: '#7a4a1c', imp2: '#5a1420' };
function diffSeg() { return `<div class="seg" id="dif">${Object.entries(CP.DIFF).map(([k, d]) => `<button data-k="${k}" class="${save.diff === k ? 'sel' : ''}">${d.name}</button>`).join('')}</div>`; }
function wireDiff(re) { on('#dif button', b => { save.diff = b.dataset.k; store(); re(); }); }
function rivals() {
  const nx = nextFoe(), met = [...CP.RIVALS.filter(r => r.id !== 'tacet' || save.ended), ...Object.values(CP.FOES).filter(f => save.wins[f.id])]; show('rivals', head('Duels') + `<p>Free play, outside the story. Take the rivals in any order. Creatures you have beaten on the road turn up here too.</p>${diffSeg()}<div class="foes">` + met.map(r => `<div class="foe-c ${r === nx ? 'next' : ''}"><span class="seal" style="background:${SEAL[r.id]}">${esc(r.tonic)}</span><b>${esc(r.name)}</b><em>${esc(r.role)}</em><span>${esc(new CP.Key(r.tonic, r.mode).label)}, ${r.bpm} bpm</span>${starRow(r.id)}<p>${esc(r.known || r.rule)}</p><div>${CP.LESSONS.some(l => l.id === r.id) ? `<button data-l="${r.id}">Lesson</button>` : ''}<button class="go" data-d="${r.id}">Duel</button></div></div>`).join('') + '</div>');
  on('#back', title); on('[data-l]', b => startLesson(b.dataset.l)); on('[data-d]', b => intro(CP.byId(b.dataset.d))); wireDiff(rivals);
}
const starRow = id => { const n = save.stars[id] || 0; return `<span class="stars" aria-label="${n} of 3 stars">${[1, 2, 4].map(b => `<i class="${n & b ? 'on' : ''}"></i>`).join('')}</span>`; };
function intro(r, ctx = {}) {
  M = null; world.setArena(r.arena); world.setRival(r.species); world.mode = 'menu'; world.setInset(0); world.setFriends([]); audio.start(); audio.stopAll(); world.bard.do('bow'); audio.ambience(r.arena); if (r.creature) audio.fx('boulder', 50, .4); else audio.speak(r.inst, toKey(r), 8); $('#lesson').textContent = '';
  const k = new CP.Key(r.tonic, r.mode); show('title'); $('#title').classList.remove('show'); show('intro', '');
  const nw = !ctx.mic && CP.ORDER.indexOf(r.id) > save.know && CP.NEWS[r.id]; const s = $('#sheet'); s.classList.add('show', 'glass'); s.style.background = innerHeight < 620 && innerWidth > innerHeight ? 'linear-gradient(90deg,#5e1826f7 34%,#5e182600 64%)' : `linear-gradient(#0000 ${innerHeight < 720 ? 18 : 40}%,#5e1826f2 ${innerHeight < 720 ? 40 : 60}%)`; s.innerHTML = `<div style="min-height:100%;display:flex;flex-direction:column;justify-content:flex-end"><h2>${esc(r.name)}</h2><p><b>${esc(r.role)}. ${esc(k.label)}, ${r.bpm} beats a minute.</b></p><p>${nw && (r.id === 'moth' || r.id === 'toad') ? '' : r.creature ? esc(r.rule) : r.line ? '“' + esc(r.line) + '”' : esc(r.known)}</p>${nw ? `<p class="news"><b>New: ${esc(nw[0].toLowerCase())}</b>${esc(nw[1])}</p>` : ''}${ctx.mic ? `<p><b>Round ${J.run.round}.</b> ${J.run.hp ? 'You have ' + Math.round(J.run.hp) + ' health.' : ''}</p>` : `<p class="goals">${starRow(r.id)} Win · keep half your health · ${esc(r.ask.t.toLowerCase())}</p>`}${ctx.mic ? '' : diffSeg()}<div class="row"><button class="hot" id="fight">${ctx.mic ? 'Play' : 'Begin the duel'}</button>${r.creature || ctx.mic || r.id === 'tacet' ? '' : '<button id="les">Lesson first</button>'}<button id="back">${ctx.mic ? 'End the set' : 'Step back'}</button></div></div>`;
  on('#fight', () => { s.style.background = ''; startMatch({ kind: 'duel', spec: r, ctx }); }); on('#les', () => { s.style.background = ''; startLesson(r.id, ctx.road ? { road: 'l' } : {}); }); on('#back', () => { s.style.background = ''; ctx.road ? J.wipe(() => J.back()) : ctx.mic ? (J.run = null, title()) : rivals(); }); wireDiff(() => intro(r, ctx));
}
function practice() {
  const P = [['C', 'major'], ['A', 'harmonic'], ['D', 'dorian'], ['E', 'phrygian'], ['G', 'mixolydian'], ['F', 'lydian']], nt = { major: 'Bright and settled. Where most songs live.', harmonic: 'Dark, with a sharp pull home.', dorian: 'Minor with a hopeful sixth.', phrygian: 'Tense from the first step.', mixolydian: 'Major with a loose, bluesy seventh.', lydian: 'Major that floats: its fourth is raised.' }; let bpm = M ? M.spec.bpm : 84;
  show('practice', head('Practice') + '<p>A quiet room with a band and a patient owl. Pick a key and try anything.</p><h3>Duel training</h3><div class="row">' + Object.values(CP.TRIALS).map(t => `<button data-t="${t.id}">${t.learn}</button>`).join('') + '<button id="pev">Every button explained</button></div><h3>Free play</h3><div class="foes">' + P.map(([t, m], i) => `<div class="foe-c"><span class="seal" style="background:${['#c25a1f', '#7a1f3d', '#22558c', '#2b1a24', '#2f6b4f', '#5a3486'][i]}">${t}</span><b>${esc(new CP.Key(t, m).label)}</b><span>${nt[m]}</span><div style="margin-top:8px"><button class="go" data-i="${i}">Play</button></div></div>`).join('') + '</div>');
  on('#back', title); on('#pev', () => basicsMenu(practice)); on('[data-t]', b => startTrial(b.dataset.t)); on('[data-i]', b => { const [t, m] = P[b.dataset.i]; startMatch({ kind: 'practice', spec: { tonic: t, mode: m, bpm: 84, band: ['folk', 'tango', 'swing', 'march', 'folk', 'swing'][b.dataset.i], swing: 0, name: 'Maestra Strix', short: 'Strix', species: 'owl', arena: 'study', inst: 'fiddle', loop: [1, 4, 1, 5], hp: 999, skill: {} } }); });
}
function grimoire() {
  const inGame = !!M, C = i => { const p = i % 2; return `${46 + i * 41},${p ? 104 : 42}`; }; const K = new CP.Key('C', 'major');
  const map = `<svg class="map" viewBox="0 0 420 148" role="img" aria-label="The lattice: D A E B F over F C G D, with triads where three cells meet">${CP.PADS.map((d, i) => { const [x, y] = C(i).split(','); return `<g transform="translate(${x} ${y})"><path d="${[0, 1, 2, 3, 4, 5].map(q => { const a = Math.PI / 6 + q * Math.PI / 3; return (q ? 'L' : 'M') + (Math.cos(a) * 45).toFixed(1) + ' ' + (Math.sin(a) * 40).toFixed(1); }).join('')}Z" fill="${d === 1 ? '#8a3438' : '#4a1a24'}" stroke="#dba663" stroke-width="2"/><text y="${i % 2 ? 22 : -8}" text-anchor="middle" fill="#fbf0d9" font-size="22" font-family="Grenze Gotisch,serif" font-weight="700">${K.name(d)}</text></g>`; }).join('')}${[0, 1, 2, 3, 4, 5, 6].map(i => { const c = K.chord(CP.PADS[i]); return `<g transform="translate(${46 + (i + 1) * 41} ${i % 2 ? 84 : 62})"><circle r="15" fill="${{ T: '#d08c15', S: '#1f8b74', D: '#dc3f26' }[c.func]}" stroke="#fbf0d9" stroke-width="2"/><text y="5" text-anchor="middle" fill="#fff" font-size="13" font-family="Grenze Gotisch,serif" font-weight="700">${c.num}</text></g>`; }).join('')}</svg>`;
  show('grimoire', head('Grimoire') + `<p>The lattice is a Tonnetz, a map of harmony first drawn by Leonhard Euler in 1739. Touching cells are thirds, neighbours in a row are fifths, and three cells meet at every chord. Green gems gather tension, red ones sharpen it, and gold ones are home.</p>${map}<p>Any chord works in any key. Numbers are scale degrees, so 1 is always home.</p>` + CP.SPELLS.map(g => `<h3>${g.g}</h3>` + g.list.map(s => `<div class="sp ${save.found[s.id] ? '' : 'dim'}"><b>${esc(s.name)}${CP.tier(save.use[s.id]) ? ' ' + ['', 'II', 'III', 'IV'][CP.tier(save.use[s.id])] : ''}</b><em>${esc(s.th)}: ${esc(s.r)}</em>${s.demo ? `<button data-h="${s.id}">Hear it</button>` : ''}<p>${esc(s.fx)}</p><p class="why">${esc(s.why)}</p></div>`).join('')).join(''));
  on('#back', () => { demo = null; inGame ? pauseMenu() : J.menuBack ? J.menuBack() : title(); }); on('[data-h]', b => { const s = CP.SPELL[b.dataset.h], k = new CP.Key({ harmonic: 'A', dorian: 'D' }[s.mode] || (s.id === 'picardy' ? 'E' : 'C'), s.mode || (s.id === 'picardy' ? 'phrygian' : 'major')); mel.p = 67; const t = audio.ctx.currentTime + .06; let D = s.demo; if (s.id === 'picardy') D = [[0, [2, 4, 6]], [2, [1, 3, 5], 1]]; for (const [bt, dg, sh] of D) { const st = t + bt * .56; if (dg.length === 2 && dg[0] === dg[1]) { audio.pluck(near(k.pc(dg[0]), 62, 62), st, .9); audio.pluck(near(k.pc(dg[0]), 62, 62) + 12, st, .9); } else playDegs(k, dg, !!sh, st, 'lute', 'p', .95); } });
}
function settings() {
  const back = M ? pauseMenu : J.menuBack || title;
  show('settings', head('Settings') + `<h3>Difficulty</h3>${diffSeg()}<h3>Sound</h3><label class="sl">Everything<input type="range" id="vol" min="0" max="1" step=".05" value="${save.vol}"><span></span></label><label class="sl">Your opponent<input type="range" id="foev" min="0.4" max="1.6" step=".05" value="${save.foe ?? 1}"><span></span></label><label class="sl">Backing band<input type="range" id="bnd" min="0" max="1" step=".05" value="${save.band}"><span></span></label><p>No sound on a phone? Check the silent switch.</p><h3>Timing</h3><label class="sl">Offset<input type="range" id="ofs" min="-160" max="200" step="5" value="${Math.round(save.offset * 1000)}"><span id="ofv">${Math.round(save.offset * 1000)} ms</span></label><p>The game learns your device’s delay as you play. Bluetooth headphones may need a nudge to the right.</p><h3>Cell labels</h3><div class="seg" id="lab">${[['names', 'Note names'], ['degrees', 'Scale numbers'], ['solfege', 'Movable do']].map(([k, n]) => `<button data-k="${k}" class="${save.labels === k ? 'sel' : ''}">${n}</button>`).join('')}</div><h3>Guiding lights</h3><div class="seg" id="hin">${[['auto', 'Fade as I learn'], ['on', 'Always'], ['off', 'Off']].map(([k, n]) => `<button data-k="${k}" class="${save.guide === k ? 'sel' : ''}">${n}</button>`).join('')}</div><h3>Graphics</h3><div class="seg" id="gfx">${[['auto', 'Adjust for me'], ['high', 'Best'], ['low', 'Fastest']].map(([k, n]) => `<button data-k="${k}" class="${save.gfx === k ? 'sel' : ''}">${n}</button>`).join('')}</div><h3>Shake and vibration</h3><div class="seg" id="mot"><button data-k="1" class="${save.motion ? 'sel' : ''}">On</button><button data-k="" class="${save.motion ? '' : 'sel'}">Off</button></div><h3>Keyboard</h3><p>Q W E R T are the top row, A S D F the bottom. Three neighbours make a chord, or press 1 to 7. Hold Shift to Modeshift. B raises your shield, left and right arrows step aside, Enter starts a solo. On the road, W A S D walks, drag looks, and E does whatever the gold button says.</p><h3>Start over</h3><p>Forget the whole journey: relics, shards, stars and story.</p><button class="pill" id="wipe">Erase progress</button>`); let sure = 0; on('#wipe', b => { if (!sure++) { b.textContent = 'Tap again to erase everything'; return; } const keep = ['vol', 'band', 'offset', 'labels', 'motion', 'gfx', 'hints', 'diff'].map(k => [k, save[k]]); for (const k in save) delete save[k]; Object.assign(save, CP.blankSave(), Object.fromEntries(keep)); CP.migrate(save); store(); J.stale = true; J.menuBack = null; title(); }); on('#gfx button', b => { save.gfx = b.dataset.k; world.quality(save.gfx); store(); settings(); });
  on('#back', back); wireDiff(settings); $('#foev').oninput = () => { save.foe = +$('#foev').value; audio.setFoe(save.foe); store(); }; $('#vol').oninput = $('#bnd').oninput = () => { save.vol = +$('#vol').value; save.band = +$('#bnd').value; audio.setVol(save.vol, save.band); store(); }; $('#ofs').oninput = () => { save.offset = $('#ofs').value / 1000; $('#ofv').textContent = $('#ofs').value + ' ms'; store(); };
  on('#lab button', b => { save.labels = lattice.labels = b.dataset.k; store(); lattice.key && lattice.setKey(lattice.key, shift); settings(); }); on('#hin button', b => { save.guide = b.dataset.k; if (save.guide === 'auto') save.coach = {}; store(); settings(); }); on('#mot button', b => { save.motion = !!b.dataset.k; world.calm = !save.motion || matchMedia('(prefers-reduced-motion: reduce)').matches; store(); settings(); });
}
// How to duel, on one screen: four pictures and four lines.
function help(back) {
  const g = (x, y, t, c, r = 13) => `<g transform="translate(${x} ${y})"><circle r="${r + 3}" fill="#f0cf9f"/><circle r="${r}" fill="${c}"/><text y="5" text-anchor="middle" font-size="${t.length > 2 ? 12 : 15}">${t}</text></g>`, A = '#1f8b74', B = '#dc3f26', C = '#d08c15', dia = (x, y, f = '#ff2f1f', t = '!') => `<g transform="translate(${x} ${y})"><path d="M0-13 13 0 0 13-13 0Z" fill="${f}" stroke="#2b1119" stroke-width="2.5"/><text y="5" text-anchor="middle" font-size="15">${t}</text></g>`, arr = (x, y) => `<path d="M${x} ${y}h12m-5-5 5 5-5 5" fill="none" stroke="#f0cf9f" stroke-width="3" stroke-linecap="round"/>`, svg = s => `<svg viewBox="0 0 150 64" aria-hidden="true">${s}</svg>`, orb = (x, y, r = 12) => `<circle cx="${x}" cy="${y}" r="${r + 6}" fill="#ffb84a44"/><circle cx="${x}" cy="${y}" r="${r}" fill="#ffb84a"/>`, ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="3"/>`;
  const hex = (x, y, f = '#d9a22c', k = .62) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-13 11-6.5V6.5L0 13-11 6.5V-6.5Z" fill="${f}" stroke="#fff4dc" stroke-width="3"/>`, sh = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-19 16-13V1C16 11 8 17 0 21-8 17-16 11-16 1V-13Z" fill="#1f8b74" stroke="#dff5ec" stroke-width="3"/></g>`, bar = (x, y, w, v) => `<rect x="${x}" y="${y}" width="${w}" height="14" rx="7" fill="#2b1119" stroke="#f0cf9f" stroke-width="2"/><rect x="${x + 3}" y="${y + 3}" width="${(w - 6) * v}" height="8" rx="4" fill="#f2bd4e"/>`;
  const P = [
    ['Attack', svg(g(22, 32, 'IV', A) + arr(42, 32) + g(75, 32, 'V', B) + arr(95, 32) + g(128, 32, 'I', C)), 'Green gathers, red sharpens, gold fires. It flies the moment you press gold and lands one beat later.'],
    ['Feed it', svg(g(20, 32, 'IV', A) + [44, 60, 76].map((x, i) => hex(x, 32 + (i % 2 ? 5 : -5))).join('') + arr(90, 32) + orb(126, 32, 15)), 'Between those chords you can tap lit cells. None is fine, four after each chord is the most. Every note makes the attack stronger, and on the beat it counts double.'],
    ['Too full', svg(orb(32, 32, 17) + '<text x="32" y="37" font-size="15" text-anchor="middle">100</text>' + arr(66, 32) + g(114, 32, 'I', C) + ring(114, 32, 22)), 'At 100 the orb is overstrung. Tap gold I to let it go, even on their turn. Wait too long and the string snaps.'],
    ['And again', svg([0, 1, 2].map(i => `<circle cx="${24 + i * 48}" cy="32" r="${10 + i * 4}" fill="#ffb84a"/><text x="${24 + i * 48}" y="37" text-anchor="middle" font-size="15" fill="#2b1119">${i + 1}</text>`).join('')), 'You can fire more than once in a turn. The second attack hits 25% harder, the third 50%.'],
    ['Their turn', svg(hex(30, 38, '#d9a22c', 1) + ring(30, 38, 21) + arr(56, 30) + bar(76, 22, 68, .7) + '<text x="110" y="54" text-anchor="middle" font-size="13" fill="#f0cf9f">Duet</text>'), 'Your chord buttons sleep. Tap each cell as its ring closes. That fills the Duet bar.'],
    ['Shield', svg(dia(36, 32) + arr(58, 32) + sh(106, 31, 1.15) + ring(106, 32, 29)), 'When they play gold, a red diamond flies at you. Tap the big shield. Right as the ring closes, some of it flies back.'],
    ['Steal', svg(g(24, 32, 'V', B) + arr(44, 32) + orb(75, 32) + arr(95, 32) + g(128, 32, 'I', C) + '<text x="24" y="62" text-anchor="middle" font-size="11">theirs</text><text x="128" y="62" text-anchor="middle" font-size="11">yours</text>'), 'An empty ring after their red V is your chance. Tap gold I there, before they play theirs, and the attack is yours.'],
    ['Duet', svg(bar(16, 8, 118, 1) + [30, 60, 90, 120].map((x, i) => hex(x, 44 + (i % 2 ? 4 : -4), '#2f9f86', .8)).join('')), 'When the bar is full you play a tune together. Play it well and it lands a big hit.'],
    ['The bar', svg('<clipPath id="hc"><rect x="6" y="20" width="138" height="24" rx="12"/></clipPath><g clip-path="url(#hc)"><rect x="6" y="20" width="70" height="24" fill="#f2bd4e"/><rect x="76" y="20" width="70" height="24" fill="#8a2838"/></g><rect x="26" y="14" width="4" height="36" fill="#fff"/>' + g(112, 32, 'IV', A, 9)), 'It slides towards the white line. Gold is your turn and red is theirs.'],
  ];
  show('help', head('How to duel') + `<div class="how">${P.map(([t, s, c]) => `<div>${s}<b>${t}</b><p>${c}</p></div>`).join('')}</div><p>Tap on the beat. When a ring closes on a button, that is the one to press.</p>${M ? '' : '<div class="row"><button class="hot" id="hb">Practise attacking</button><button id="hn">New to music?</button></div>'}`);
  on('#back', back); on('#hn', () => startFirst({ back: () => help(back) })); on('#hb', () => { coach.reset(); store(); startLesson('pell', { help: 1 }); });
}
function pause(silent) { if (!M || paused || M.over) return; flush(); paused = true; M.pausedAt = audio.now(); audio.ctx && audio.ctx.suspend(); if (!silent) pauseMenu(); }
function pauseMenu() { show('pause', `<h2>Paused</h2><p>${M.kind === 'duel' ? esc(M.spec.name) + ' is waiting.' : 'Take your time.'}</p><div class="row"><button class="hot" id="res">Resume</button>${M.kind === 'basics' && !M.ctx.quick ? '<button id="pch">Chapters</button>' : ''}<button id="phe">How to duel</button><button id="pgr">Grimoire</button><button id="pse">Settings</button>${M.ctx.mic ? '' : '<button id="prs">Restart</button>'}<button id="pqu">Leave</button></div>`, true); on('#phe', () => help(pauseMenu)); on('#pch', () => { const c = M.ctx; quit(); basicsMenu(practice, c); }); on('#pgr', grimoire); on('#pse', settings); $('#res').onclick = resume; if ($('#prs')) $('#prs').onclick = () => { const m = M; quit(true); m.ctx.quick ? startFirst(m.ctx) : m.kind === 'basics' ? startBasics(basics.first(basics.s.ch.id), m.ctx) : m.kind === 'trial' ? startTrial(m.spec.id, m.ctx) : m.kind === 'lesson' ? startLesson(m.less.id, m.ctx) : startMatch({ kind: m.kind, spec: m.spec, ctx: m.ctx }); }; $('#pqu').onclick = () => { const c = M.ctx; quit(); c.road ? J.wipe(() => J.back()) : title(); }; }
function resume(fn) { if (!M) return; audio.ctx.resume().then(() => { show(null); paused = false; layout(); if (M.stuck != null && M.kind === 'lesson' && M.stuck === M.i) setStep(M.i + 1); M.stuck = null; if (typeof fn === 'function') fn(); }); }
function quit() { M = null; audio.duck(1); lattice && lattice.hint(null); litK = ''; $('#panel').classList.remove('rest', 'wake', 'sings'); $('#shield').classList.remove('go'); $('#accord').classList.remove('sing', 'bump'); world.perch = false; tellK = ''; $('#tell').className = ''; look(null); document.body.classList.remove('telling', 'drill', 'still', 'basic', 'quick', 'cells'); lattice.only = false; look(null); coach.clear(); $('#coach').className = ''; document.body.classList.remove('hold'); paused = false; audio.ctx.resume(); audio.stopAll(); $('#lesson').textContent = ''; $('#count').textContent = ''; $('#hud').style.opacity = $('#panel').style.opacity = ''; $('#plate').className = ''; document.body.classList.remove('cine'); world.cineT = 0; }
$('#pause').onclick = () => pause(); document.addEventListener('visibilitychange', () => { if (document.hidden && M && !M.over) pause(); else if (!M && audio.ctx) document.hidden ? audio.ctx.suspend() : audio.ctx.resume(); });

function endDuel(winner) {
  const m = M; M.over = winner; coach.clear(); if (winner === 'p' && m.kind === 'duel' && !m.ctx.mic) save.know = Math.max(save.know, CP.ORDER.indexOf(m.spec.id)); m.log = audio.log; audio.log = null; audio.stopAll(); lattice.clearFx(); const won = winner === 'p'; world.bard.mood = won ? 'lose' : 'idle'; m.back = save.wins[m.spec.id]; if (won) { world.burst(world.rHand, '#ffd98a', 90, 5, .16, 1.6, -3); world.ko(); audio.fx('cheer', 60, 1); audio.fx('impact', m.key.root + 60, 1); buzz([40, 60, 120]); if (!m.ctx.mic) save.wins[m.spec.id] = 1; } $('#lesson').textContent = ''; store();
  // End the piece properly: the winner plays the final cadence.
  const t = audio.ctx.currentTime + .75, dom = m.key.mode === 'phrygian' ? 2 : 5, inst = won ? save.lute : m.spec.inst; const D = m.key.chord(dom).degs, I = m.key.chord(1).degs; audio.log = m.log; playDegs(m.key, D, false, t, inst, winner, 1); playDegs(m.key, I, won && m.key.mode !== 'major', t + .7, inst, winner, 1.1); audio.setPad(m.band.voiced(m.key.chord(1, { shift: won && m.key.mode !== 'major' && m.key.mode !== 'dorian' && m.key.mode !== 'harmonic' })), t + .7, 1); audio.log = null;
  toast(won ? 'The last word is yours' : esc(m.spec.short) + ' has the last word', '', winner, 2); setTimeout(() => { audio.stopAll(); if (M === m) results(m, won); }, 3300);
}
let roll = null, rep = null; const stopReplay = () => { if (rep) rep.stop(); rep = null; roll = null; };
function results(m, won) {
  const st = m.duel.a.p.st, tot = st.perfect + st.good + st.loose || 1, tim = Math.round((st.perfect + st.good) / tot * 100), i = CP.RIVALS.indexOf(m.spec), nx = i >= 0 && i < 3 ? CP.RIVALS[i + 1] : null, rel = ['authentic', 'full', 'turnaround', 'plagal', 'deceptive', 'picardy', 'steal'].reduce((s, k) => s + (st.cad[k] || 0), 0), song = m.duel.song.filter((s, i, a) => !i || a[i - 1].num !== s.num || a[i - 1].by !== s.by).slice(-40);
  const tip = !won ? (rel < 4 ? 'Try more cadences: build with IV and V, then release on I.' : tim < 70 ? 'Slow down. Chords on the beat hit nearly twice as hard as loose ones.' : (st.cad.fifth || 0) < 3 ? 'When a red diamond comes, tap the big shield.' : 'Sing along on their turn to fill the Duet bar, and try for two attacks in yours.') : st.cad.steal ? 'You finished their sentence ' + st.cad.steal + (st.cad.steal > 1 ? ' times.' : ' time.') : 'Next time, wait for their V and steal the resolution.';
  const ctx = m.ctx, id = m.spec.id, hpk = m.duel.a.p.hp / m.duel.a.p.max, ask = m.spec.ask, old = save.stars[id] || 0, now = won && !ctx.mic ? 1 | (hpk >= .5 ? 2 : 0) | (ask && (st.cad[ask.id] || 0) >= ask.n ? 4 : 0) : 0, all = old | now, fresh = [1, 2, 4].filter(b => now & b && !(old & b)).length;
  let pay = ctx.mic ? 0 : won ? (m.back ? 5 : m.spec.creature ? 16 : 36) + fresh * 6 : 3; if (!ctx.mic) { save.stars[id] = all; J.gain(pay); }
  const goals = ctx.mic ? '' : `<div class="goalL">${[['Win the duel', 1], ['Keep half your health', 2], [ask && ask.t, 4]].map(([t, b]) => `<div class="${now & b ? 'on' : all & b ? 'had' : ''}"><i></i>${esc(t)}</div>`).join('')}</div>`, onward = ctx.mic ? 'Continue' : ctx.road ? won ? m.spec.creature ? 'Back to the road' : 'Go on' : 'Try again' : won && nx ? 'Next: ' + nx.short : 'Play again';
  world.mode = 'menu'; world.koT = 0; show('results', `<h2>${won ? 'Victory' : 'Defeat'}</h2><p>${m.spec.creature ? esc(won ? m.spec.win : m.spec.lose) : '“' + esc(won ? m.spec.win : m.spec.lose) + '”'}</p>${goals}<div class="nums"><div><b>${tim}%</b>in time</div><div><b>${rel}</b>${rel === 1 ? 'cadence' : 'cadences'}</div><div><b>${ctx.mic ? m.duel.duets : '+' + pay}</b>${ctx.mic ? 'duets' : 'shards'}</div></div>${m.tiers ? `<p><b>Mastered further:</b> ${m.tiers.map(esc).join(', ')}.</p>` : ''}<p>${esc(tip)}</p><div class="row"><button class="hot" id="nxt">${esc(onward)}</button><button id="lis">Hear the piece</button>${ctx.road && !won ? '<button id="rod">Back to the road</button>' : !ctx.road && !ctx.mic && won && nx ? '<button id="aga2">Play again</button>' : ''}${ctx.road || ctx.mic ? '' : '<button id="hom">Home</button>'}</div><h3>The piece you wrote together</h3><canvas id="roll"></canvas><p style="margin-top:8px">Gold notes are yours, red are ${esc(m.spec.short)}’s. The chords, in order:</p><div class="prog">${song.map(s => `<i class="c${s.func} ${s.by}" title="${s.by === 'p' ? 'You' : esc(m.spec.name)}">${esc(s.num)}</i>`).join('')}</div>`);
  const log = m.log || [], again = () => startMatch({ kind: 'duel', spec: m.spec, ctx }); on('#aga2', again); on('#hom', title); on('#rod', () => { stopReplay(); J.wipe(() => J.back()); });
  on('#nxt', () => { stopReplay(); if (ctx.mic) J.micEnd(won, m.duel.a.p.hp); else if (ctx.road) won ? J.won(m.spec, ctx.road) : again(); else if (won && nx) intro(nx); else again(); });
  const c = $('#roll'), dp = Math.min(devicePixelRatio || 1, 2), W = c.clientWidth, H = c.clientHeight, x = c.getContext('2d'); c.width = W * dp; c.height = H * dp; const V = log.filter(e => e.kind === 'voice'), t0 = log.length ? log[0].t : 0, len = Math.max(20, (log.length ? log[log.length - 1].t : 0) - t0 + 1); const view = Math.min(len, 26);
  const draw = T => { const s = clamp(T - view * .35, 0, Math.max(0, len - view)); x.setTransform(dp, 0, 0, dp, 0, 0); x.fillStyle = '#fbf0d9'; x.fillRect(0, 0, W, H); x.fillStyle = '#4a1a2433'; for (let i = 0; i < 5; i++) x.fillRect(0, H * (.24 + i * .13), W, 1.5); for (const e of V) { const X = (e.t - t0 - s) / view * W; if (X < -20 || X > W) continue; const [inst, midi, dur] = e.a, who = e.a[4] || 'b', Y = H - (midi - 34) / 58 * H; x.fillStyle = { p: '#d08c15', r: '#c0392b', b: '#4a1a2440' }[who]; const w = Math.max(5, dur / view * W); x.beginPath(); x.roundRect ? x.roundRect(X, Y - 3.5, w, 7, 3.5) : x.rect(X, Y - 3, w, 6); x.fill(); } if (rep) { x.fillStyle = '#2b1119'; x.fillRect((T - s) / view * W, 0, 2.5, H); } };
  draw(0); on('#lis', b => { if (rep) { stopReplay(); b.textContent = 'Hear the piece'; draw(0); return; } if (!log.length) return; b.textContent = 'Stop'; const r = audio.replay(log, () => { b.textContent = 'Hear the piece'; rep = null; roll = null; draw(0); }); rep = r; roll = () => draw(Math.max(0, r.time())); });
}

// ---- layout and boot ----
function layout() {
  if (!world) return; world.resize(); if (document.body.classList.contains('menu') || (J && J.on && !J.pz)) return; const p = $('#panel'); if (!p.clientWidth) return; const land = innerWidth > innerHeight && innerHeight < 621, h = lattice.layout(p.clientWidth, land ? innerHeight * .42 : Math.min(330, innerHeight * .36)); const gap = Math.max(44, lattice.leftGap - 3);
  if (!land) for (const b of [$('#shift'), $('#step')]) { b.style.width = Math.min(96, gap) + 'px'; b.style.height = Math.max(58, lattice.R * 1.55) + 'px'; } else for (const b of [$('#shift'), $('#step')]) b.style.width = b.style.height = '';
  if (M) lattice.sounding(M.band.ch.degs); chipKey = ''; document.body.style.setProperty('--ph', p.offsetHeight + 'px'); frameUp();
}
function frameUp() { const L = J && J.pz ? $('#ask') : $('#lesson'), port = innerHeight > innerWidth; world.setInset($('#panel').offsetHeight - (port ? (L.offsetHeight ? L.offsetTop + L.offsetHeight : 64) : 46)); }
addEventListener('resize', () => { layout(); });
async function boot() {
  try { await Promise.race([Promise.all([document.fonts.load('700 40px "Grenze Gotisch"', 'CV♭'), document.fonts.load('700 16px "Alegreya Sans"'), document.fonts.load('800 15px "Alegreya Sans"')]), new Promise(r => setTimeout(r, 2500))]); } catch {}
  try { world = new CP.World($('#scene')); } catch (e) { $('#load').textContent = 'This game needs WebGL, which this browser has turned off.'; return; }
  world.calm = world.calm || !save.motion; ribbon = $('#ribbon'); rx = ribbon.getContext('2d'); lattice = new CP.Lattice($('#lattice'), press); lattice.onMute = () => { audio.fx('mute', M ? M.key.root + 60 : 60); toast('Hushed', '', 'r', .6); }; world.quality(save.gfx); world.setLute(CP.LUTES[save.lute].wood);
  coach = new CP.Coach(save, lattice); basics = new CP.Basics(basicsHost); trials = new CP.Trials(trialHost); J = CP.journey = new CP.Journey({ clear: () => { if (M) quit(); }, save, store, buzz, audio, world, lattice, mel, show, click: on, head, playDegs, layout, frameUp, title, esc, intro, startMatch, startLesson, startTrial, grimoire, settings, help });
  lattice.labels = save.labels; world.setRival(CP.byId(CP.REGIONS[save.region].boss).species); title(); requestAnimationFrame(frame);
  dev = CP.dev = new CP.Dev({ M: () => M, J, save, store, world, show, head, click: on, esc, title, pause, resume, quit, intro, startMatch, startLesson, startTrial, startBasics, diffSeg, wireDiff, screen: () => screen, paused: () => paused, still: () => { stopReplay(); demo = null; if (audio.ctx) audio.stopAll(); } });
  CP.debug = { dev, playOn, get M() { return M; }, world, lattice, audio, save, startMatch, startLesson, intro, press, setStep, results, J, coach, help, basics, trials, startTrial, startFirst, startBasics, basicsMenu };
}
boot();
}
