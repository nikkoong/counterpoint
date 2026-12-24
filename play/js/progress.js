// The journey: what you own, where you are, and everything there is to earn.
{
const CP = globalThis.CP;

// ---- relics: small rule changes. Wear a few at a time on the road. ----
CP.RELICS = {
  fork:    { name: 'Tuning Fork', fx: 'Your timing window is a fifth wider.', m: { window: 1.2 } },
  ring:    { name: 'Leading Tone Ring', fx: 'Releases hit 20% harder.', m: { release: 1.2 } },
  amen:    { name: 'Amen Beads', fx: 'Plagal cadences heal 60% more and raise a ward.', m: { plagal: 1.6, plagalWard: 12 } },
  mask:    { name: 'Liar’s Mask', fx: 'Deceptive cadences keep three quarters of the tension.', m: { deceiveKeep: .75 } },
  fifth:   { name: 'Hollow Fifth', fx: 'Your wards are 40% stronger.', m: { ward: 1.4 } },
  capo:    { name: 'Thief’s Capo', fx: 'Stolen cadences hit at full power, plus a quarter.', m: { steal: 1.25 } },
  bell:    { name: 'Cracked Bell', fx: 'Your first release in every duel hits twice as hard.', m: { firstBell: 1 } },
  strap:   { name: 'Runner’s Strap', fx: 'Melody spells are 40% stronger.', m: { melody: 1.4 } },
  moth:    { name: 'Moth Lantern', fx: 'Single notes hit twice as hard.', m: { chip: 2 } },
  compass: { name: 'Circle Compass', fx: 'Falling fifths build power twice as fast.', m: { chain: 2 } },
  star:    { name: 'Seventh Star', fx: 'Seventh chords do half as much again.', m: { seventh: 1.5 } },
  candle:  { name: 'Patient Candle', fx: 'Overstrung tension lasts two bars longer.', m: { snap: 8 } },
  gloves:  { name: 'Velvet Gloves', fx: 'Stepping aside is quicker and never costs groove.', m: { dodgeCd: 2.5, dodgeFree: 1 } },
  rosin:   { name: 'Rosin of Fury', fx: 'Below a third of your health, you hit 45% harder.', m: { rage: 1.45 } },
  hymnal:  { name: 'Worn Hymnal', fx: 'You heal a little in every bar of your rival’s phrase.', m: { regen: 1 } },
  wind:    { name: 'Second Wind', fx: 'Once per duel, a killing blow leaves you standing.', m: { second: 1 } },
  heart:   { name: 'Metronome Heart', fx: 'Every perfect hit heals you.', m: { perfectHeal: .25 } },
  crowd:   { name: 'Crowd Favourite', fx: 'Duels begin with a third of the Duet bar already full.', m: { startAccord: 38 } },
  cicada:  { name: 'Silver Cicada', fx: 'Solos last half as long again.', m: { soloLen: 1.5 } },
  echo:    { name: 'Canyon Shell', fx: 'Echoing or reversing a call also strikes for 10.', m: { echoHit: 38 } },
};

// ---- the luthier ----
CP.UPGRADES = {
  strings: { name: 'Gut strings', fx: 'power', per: 6, m: l => ({ dmg: 1 + .06 * l }) },
  body:    { name: 'Deeper body', fx: 'health', per: 8, m: l => ({ hp: 8 * l }), flat: 1 },
  bridge:  { name: 'Bone bridge', fx: 'ward strength', per: 8, m: l => ({ ward: 1 + .08 * l }) },
  frets:   { name: 'Truer frets', fx: 'timing window', per: 5, m: l => ({ window: 1 + .05 * l }) },
  rosette: { name: 'Carved rosette', fx: 'solo charge', per: 10, m: l => ({ solo: 1 + .1 * l }) },
};
CP.UPCOST = [20, 40, 70, 105, 150];

// ---- instruments won from rivals ----
CP.LUTES = {
  lute:   { name: 'Hedgerow Lute', fx: 'Plays evenly, with no special effect.', from: 'Yours from the start', wood: '#4a2016', m: {} },
  fiddle: { name: 'Pell’s Fiddle', fx: 'Melody spells 25% stronger.', from: 'Beat Pell Thistlebrush', wood: '#9a4a1e', m: { melody: 1.25 } },
  glass:  { name: 'Drowned Harp', fx: 'Healing 40% stronger.', from: 'Beat Vesper Quill', wood: '#2c7f80', m: { heal: 1.4 } },
  reed:   { name: 'Rooftop Reed', fx: 'Solos charge 30% faster.', from: 'Beat Orsino Blue', wood: '#22558c', m: { solo: 1.3 } },
  organ:  { name: 'Ember Organ', fx: 'You add 20% more tension.', from: 'Beat Maestro Umbral', wood: '#7a1f1a', m: { tension: 1.2 } },
};

// Combine every source of bonuses. Numbers multiply, except the listed sums.
const SUM = { hp: 1, plagalWard: 1, firstBell: 1, snap: 1, dodgeFree: 1, regen: 1, second: 1, perfectHeal: 1, startAccord: 1, echoHit: 1, dodgeCd: 1, deceiveKeep: 1 };
CP.buildMods = (relics, ups = {}, lute = 'lute') => {
  const out = {}, add = m => { for (const k in m) out[k] = SUM[k] ? (out[k] || 0) + m[k] : (out[k] || 1) * m[k]; };
  for (const r of relics) if (CP.RELICS[r]) add(CP.RELICS[r].m);
  for (const u in ups) if (CP.UPGRADES[u] && ups[u]) add(CP.UPGRADES[u].m(ups[u]));
  if (CP.LUTES[lute]) add(CP.LUTES[lute].m);
  return out;
};

// ---- spell mastery: use a spell to deepen it ----
CP.TIERS = [8, 30, 80];
CP.tier = n => CP.TIERS.filter(t => (n || 0) >= t).length;

// ---- the First Song: twelve notes, three from each region, sung whole at the end ----
CP.THEME = [[1, 0], [5, 1], [6, 2], [5, 3], [4, 4], [3, 5], [2, 6], [5, 7], [1, 8], [5, 9], [6, 10], [7, 11], [1, 12]];

// ---- regions ----
// z runs from 0 (start) to len. side is metres left or right of the path.
CP.REGIONS = [
  { id: 'hedgerow', name: 'The Hedgerow Road', sub: 'where the sun has forgotten to set', boss: 'pell', arena: 'meadow', biome: 'meadow', len: 236, tune: [1, 2, 3, 1, 3, 4, 5, 5, 6, 5, 3, 1],
    goal: 'Find the fox who took the first verse', nodes: [
      // The first stretch is a tutorial: something to play with, then something to listen to, one idea at a time.
      { t: 'strix', z: 9, side: 2.1, id: 'l' },
      { t: 'bud', z: 20, side: -4, f: 'T', id: 'b1' },
      { t: 'stone', z: 31, id: 's1', title: 'A gate that hums', ask: 'Listen, then sing it back.', play: [[1], [2], [3], [1]], ans: [[1], [2], [3], [1]], teach: '1, 2, 3, 1. You found it by counting steps from home. Musicians call that relative pitch.' },
      { t: 'trial', z: 44, id: 't1', tr: 'snail' },
      { t: 'stone', z: 57, id: 'g1', title: 'A gate that mutters', ask: 'This is what an attack sounds like: green, red, gold. Play it back.', play: [[4, 6, 1], [5, 7, 2], [1, 3, 5]], ans: [[4, 6, 1], [5, 7, 2], [1, 3, 5]], fn: true, teach: 'Remember that sound. When a rival plays it, something is coming your way.' },
      { t: 'trial', z: 70, id: 't2', tr: 'mothling' },
      { t: 'stone', z: 84, id: 's2', title: 'An unfinished sentence', ask: 'Green, then red, then silence. Finish it.', play: [[4, 6, 1], [5, 7, 2], null], ans: [[1, 3, 5]], teach: 'I, the home chord. If a rival ever stops on red like that, you can finish it for them.' },
      { t: 'trial', z: 97, id: 't3', tr: 'toadlet' },
      { t: 'stone', z: 111, id: 'g2', title: 'The listening gate', ask: 'Wait for the third chord. Gold means it fired: tap the shield. Nothing means it stopped: tap gold.', play: [[4, 6, 1], [5, 7, 2]], ans: [[1, 3, 5]], rounds: [[[[4, 6, 1], [5, 7, 2], [1, 3, 5]], 'fire'], [[[4, 6, 1], [5, 7, 2], null], 'stop'], [[[2, 4, 6], [5, 7, 2], null], 'stop'], [[[2, 4, 6], [5, 7, 2], [1, 3, 5]], 'fire']], teach: 'You can hear an attack coming before you see it.' },
      { t: 'trial', z: 125, id: 't4', tr: 'cricket' },
      { t: 'npc', z: 138, side: -2.6, id: 'n1', who: 'hare', name: 'Burdock' },
      { t: 'foe', z: 150, id: 'f1', foe: 'moth' },
      { t: 'chest', z: 160, side: 7.4, id: 'c1', relic: 'moth' },
      { t: 'shrine', z: 170, side: -2.8, id: 'r1', pick: ['fork', 'ring', 'fifth'] },
      { t: 'bud', z: 180, side: 4, f: 'S', id: 'b2' },
      { t: 'foe', z: 194, id: 'f2', foe: 'toad' },
      { t: 'camp', z: 207, side: 2.8, id: 'k1' },
      { t: 'bud', z: 216, side: -3.6, f: 'D', id: 'b3' },
      { t: 'boss', z: 233, id: 'boss' } ] },
  { id: 'opera', name: 'The Drowned Opera', sub: 'every seat taken by the tide', boss: 'vesper', arena: 'opera', biome: 'opera', len: 150, tune: [1, 3, 5, 4, 3, 2, 1, 7, 1, 5, 6, 5],
    goal: 'Win the second verse from the last soprano', nodes: [
      { t: 'strix', z: 9, side: 1.9, id: 'l' },
      { t: 'npc', z: 21, side: -1.9, id: 'n1', who: 'fox', name: 'Pell' },
      { t: 'stone', z: 33, id: 's1', title: 'The box office', ask: 'You hear home, then one more chord. Which was the second?', play: [[1, 3, 5], [4, 6, 1]], ans: [[4, 6, 1]], teach: 'iv. It shares one note with home, and the other two lean over it like a cloud.' },
      { t: 'bud', z: 43, side: 2.4, f: 'T', id: 'b1' },
      { t: 'foe', z: 54, id: 'f1', foe: 'wraith' },
      { t: 'chest', z: 64, side: -5.4, id: 'c1', relic: 'mask' },
      { t: 'shrine', z: 76, side: 1.9, id: 'r1', pick: ['amen', 'hymnal', 'bell'] },
      { t: 'stone', z: 88, id: 's2', title: 'The understudy', ask: 'V promises home, and someone else walks on. Who?', play: [[5, 7, 2], null, [5, 7, 2], [6, 1, 3]], ans: [[6, 1, 3]], teach: 'VI. It has two of home’s three notes, which is how a deceptive cadence fools you.' },
      { t: 'bud', z: 98, side: -2.4, f: 'S', id: 'b2' },
      { t: 'foe', z: 109, id: 'f2', foe: 'crab' },
      { t: 'camp', z: 122, side: 1.9, id: 'k1' },
      { t: 'bud', z: 132, side: 2.4, f: 'D', id: 'b3' },
      { t: 'boss', z: 147, id: 'boss' } ] },
  { id: 'roofs', name: 'The Copper Roofs', sub: 'a city that only sleeps in summer', boss: 'orsino', arena: 'roofs', biome: 'roofs', len: 155, tune: [1, 3, 4, 5, 7, 5, 4, 3, 1, 3, 2, 1],
    goal: 'Win the third verse from the king of the roofs', nodes: [
      { t: 'strix', z: 9, side: 1.7, id: 'l' },
      { t: 'npc', z: 20, side: -1.7, id: 'n1', who: 'heron', name: 'Vesper' },
      { t: 'stone', z: 34, id: 's1', title: 'The night watchman', ask: 'A call from across the street. Sing it back.', play: [[1], [3], [4], [5], [4]], ans: [[1], [3], [4], [5], [4]], teach: '1, 3, 4, 5, 4. Skip the second and the sixth and you have half the blues.' },
      { t: 'foe', z: 48, id: 'f1', foe: 'magpie' },
      { t: 'bud', z: 58, side: 2, f: 'S', id: 'b1' },
      { t: 'chest', z: 68, side: 5, id: 'c1', relic: 'capo' },
      { t: 'shrine', z: 80, side: -1.7, id: 'r1', pick: ['compass', 'strap', 'cicada'] },
      { t: 'stone', z: 94, id: 's2', title: 'Falling fifths', ask: 'Each root falls a fifth: III, vi°, ii, v. Where does it land?', play: [[3, 5, 7], [6, 1, 3], [2, 4, 6], [5, 7, 2], null], ans: [[1, 3, 5]], teach: 'Home. Keep falling by fifths and you pass through every chord in the key.' },
      { t: 'foe', z: 111, id: 'f2', foe: 'imp' },
      { t: 'bud', z: 120, side: -2, f: 'D', id: 'b2' },
      { t: 'camp', z: 130, side: 1.7, id: 'k1' },
      { t: 'boss', z: 152, id: 'boss' } ] },
  { id: 'ash', name: 'The Cinder Cathedral', sub: 'built to hold one note for ever', boss: 'umbral', arena: 'ash', biome: 'ash', len: 160, tune: [1, 2, 1, 7, 1, 2, 3, 2, 1, 7, 6, 5],
    goal: 'Take back the last verse', nodes: [
      { t: 'strix', z: 9, side: 2, id: 'l' },
      { t: 'npc', z: 21, side: -2.6, id: 'n1', who: 'bear', name: 'Orsino' },
      { t: 'stone', z: 34, id: 's1', title: 'The devil’s door', ask: 'Two notes at once, and neither will sit still. Which two?', play: [[5, 2]], ans: [[5, 2]], teach: 'The tritone. It splits the octave exactly in half, so it leans in both directions at once.' },
      { t: 'bud', z: 46, side: -4, f: 'D', id: 'b1' },
      { t: 'foe', z: 57, id: 'f1', foe: 'golem' },
      { t: 'chest', z: 69, side: 7.6, id: 'c1', relic: 'candle' },
      { t: 'shrine', z: 80, side: -2.8, id: 'r1', pick: ['rosin', 'wind', 'star'] },
      { t: 'stone', z: 95, id: 's2', title: 'The missing step', ask: 'A staircase going down: iv, III, something, i. What is missing?', play: [[4, 6, 1], [3, 5, 7], null, [1, 3, 5]], ans: [[2, 4, 6]], teach: '♭II. A half step above home, pressing down. No other scale you have learned can do that.' },
      { t: 'foe', z: 112, id: 'f2', foe: 'imp2' },
      { t: 'bud', z: 122, side: 4, f: 'T', id: 'b2' },
      { t: 'camp', z: 134, side: 2.6, id: 'k1' },
      { t: 'boss', z: 157, id: 'boss' } ] },
  { id: 'rest', name: 'The Rest', sub: 'the silence between two notes', boss: 'tacet', arena: 'rest', biome: 'rest', len: 96, tune: [1, 5, 6, 5, 4, 3, 2, 5, 1, 5, 6, 7],
    goal: 'Finish the First Song', nodes: [
      { t: 'npc', z: 12, side: 1.6, id: 'n1', who: 'owl', name: 'Strix' },
      { t: 'stone', z: 30, id: 's1', title: 'The first line', ask: 'Four verses, one tune. Begin it.', play: [[1], [5], [6], [5]], ans: [[1], [5], [6], [5]], teach: 'Up a fifth, up a step, and back down. Twinkle, Twinkle, Little Star has the same shape.' },
      { t: 'npc', z: 44, side: -1.6, id: 'n2', who: 'raven', name: 'Umbral' },
      { t: 'stone', z: 58, id: 's2', title: 'The last line', ask: 'And how does it come home?', play: [[1], [5], [6], [7], null], ans: [[1]], teach: 'Up one semitone, from the seventh to home. You learned that move in the meadow.' },
      { t: 'camp', z: 72, side: 1.6, id: 'k1' },
      { t: 'boss', z: 92, id: 'boss' } ] },
];

CP.TRAINING = ['t1', 'g1', 't2', 't3', 'g2', 't4'];

// ---- saving ----
const KEY = 'counterpoint-1';
CP.blankSave = () => ({ v: 2, wins: {}, lessons: {}, found: {}, diff: 'journeyman', labels: 'names', vol: .9, band: .75, foe: 1, offset: 0, guide: 'auto', coach: {}, know: null, motion: true, gfx: 'auto',
  shards: 0, earned: 0, relics: [], worn: [], ups: {}, lutes: ['lute'], lute: 'lute', use: {}, nodes: {}, motes: {}, at: {}, region: 0, stars: {}, best: 0, story: {}, ended: 0, encore: 0, basics: null });
CP.loadSave = () => {
  const s = CP.blankSave(); try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) { Object.assign(s, o); s.v = o.v; } else s.road2 = 1; } catch {}
  return CP.migrate(s);
};
// Version 1 saves had wins and lessons only: turn them into progress on the road.
CP.migrate = s => {
  const old = s.v !== 2 || !s.nodes;
  if (old) { const b = CP.blankSave(); for (const k in b) if (s[k] == null) s[k] = b[k]; }
  CP.REGIONS.forEach(r => { s.nodes[r.id] = s.nodes[r.id] || {}; if (s.lessons[r.boss]) s.nodes[r.id].l = 1; if (s.wins[r.boss]) s.nodes[r.id].boss = 1; });
  for (const [w, l] of [['pell', 'fiddle'], ['vesper', 'glass'], ['orsino', 'reed'], ['umbral', 'organ']]) if (s.wins[w] && !s.lutes.includes(l)) s.lutes.push(l);
  if (old) { const i = CP.REGIONS.findIndex(r => !s.wins[r.boss]); s.region = i < 0 ? CP.REGIONS.length - 1 : i; }
  if (s.hints === false) s.guide = 'off'; delete s.hints; if (!s.coach) s.coach = {};
  if (s.know == null) s.know = Math.max(-1, ...CP.ORDER.map((id, i) => s.wins[id] ? i : -1));
  // The first road grew a training stretch. Anyone still on it walks it from the start; anyone past it keeps their finished road.
  if (!s.road2) { const h = s.nodes.hedgerow; s.road2 = 1; if (h.boss) for (const k of CP.TRAINING) h[k] = 1; delete s.at.hedgerow; }
  // The rules of the rival's turn and the shield changed: show them again to anyone who learned the old ones.
  if (!s.rules3) { s.rules3 = 1; delete s.story.hBlock; delete s.story.hJoin; if (s.coach.chord > 3) s.coach.chord = 3; s.coach.chordOff = 0; }
  s.v = 2; return s;
};
CP.storeSave = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };
CP.slots = s => 2 + Math.min(3, ['pell', 'vesper', 'orsino', 'umbral'].filter(w => s.wins[w]).length);
}
