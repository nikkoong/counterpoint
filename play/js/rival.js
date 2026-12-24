// The rivals and how they improvise. A rival plays by the same rules through Duel.play().
{
const CP = globalThis.CP;
// Phrase plans: [beat, degree, flags]. '7' adds a seventh, 's' uses the mode shift.
CP.RIVALS = [
  { id: 'pell', ask: { id: 'turnaround', n: 1, t: 'Play a full turnaround' }, name: 'Pell Thistlebrush', short: 'Pell', role: 'Hedge minstrel', species: 'fox', arena: 'meadow', tonic: 'C', mode: 'major', bpm: 84, swing: 0, hp: 195,
    inst: 'fiddle', band: 'folk', loop: [1, 4, 1, 5], known: 'He plays every cadence by the book, which makes him easy to steal from.',
    skill: { steal: .1, ward: .3, dodge: .05, motif: .35, power: .4, quote: .5, dense: .55 },
    plans: [[[0, 1], [2, 4], [4, 5], [7, 1]], [[0, 4], [3, 5], [6, 1]], [[0, 6], [2, 4], [4, 5]], [[0, 2], [3, 5], [6, 1]]],
    mend: [[0, 1], [3, 4], [6, 1]], phases: [{ at: .45, tonic: 'G', mode: 'major', bpm: 92, line: 'Ha! Then let us take it up a fifth!', teach: 'Home moves up a fifth, and only one note changes to follow it.' }], art: 'fiddle', line: 'Try to keep up, hatchling. I only know eleven songs, but I know them loudly.', win: 'Ha! You finished my own tune for me.', lose: 'Go home and hum it till it sticks.' },
  { id: 'vesper', ask: { id: 'steal', n: 2, t: 'Finish two of Vesper’s sentences' }, name: 'Vesper Quill', short: 'Vesper', role: 'The Drowned Opera’s last soprano', species: 'heron', arena: 'opera', tonic: 'A', mode: 'harmonic', bpm: 92, swing: 0, hp: 235,
    inst: 'glass', band: 'tango', loop: [1, 4, 6, 5], known: 'She hides strikes behind deceptive cadences. Wards will not stop those. A veil will.',
    skill: { steal: .2, ward: .42, dodge: .1, motif: .5, power: .52, quote: .5, dense: .5 },
    plans: [[[0, 1], [2, 4], [4, 5, '7'], [6, 1]], [[0, 1], [2, 7, 's'], [4, 6], [6, 5]], [[0, 2], [2, 5], [5, 6]], [[0, 4], [3, 5, '7'], [6, 6]], [[0, 6], [2, 2], [4, 5], [7, 1]]],
    mend: [[0, 6], [3, 4], [6, 1]], phases: [{ at: .5, tonic: 'C', mode: 'major', bpm: 96, line: 'No. I was happy here, once. Listen.', teach: 'The relative major shares almost everything. Only G♯ falls to G.' }, { at: .2, tonic: 'A', mode: 'harmonic', bpm: 104, line: 'And then the water came in.', teach: 'G climbs back to G♯, and the sharp pull home returns.' }], line: 'Every note you leave hanging, I will finish for you.', win: 'So the house can still be moved to weep.', lose: 'The curtain falls on you, darling.' },
  { id: 'orsino', ask: { id: 'deceptive', n: 2, t: 'Fool Orsino twice' }, name: 'Orsino Blue', short: 'Orsino', role: 'King of the copper roofs', species: 'bear', arena: 'roofs', tonic: 'D', mode: 'dorian', bpm: 100, swing: .11, hp: 290,
    inst: 'reed', band: 'swing', loop: [1, 4, 1, 4], known: 'He swings his off-beats late and never repeats himself. Echo his calls.',
    skill: { steal: .28, ward: .46, dodge: .16, motif: .65, power: .56, quote: .75, dense: .75 },
    plans: [[[0, 1], [2, 4], [4, 1], [6, 4]], [[0, 2], [2, 5, 's7'], [4, 1], [6, 4]], [[0, 3], [2, 7], [4, 1]], [[0, 4], [2, 7, '7'], [5, 1]], [[0, 2, '7'], [3, 5, 's7'], [6, 1]]],
    mend: [[0, 1], [2, 4], [5, 1]], phases: [{ at: .5, tonic: 'E', mode: 'dorian', bpm: 108, line: 'Up a step! Everybody up a step!', teach: 'Musicians call this a truck driver’s gear change. Same shapes, everything a whole step higher.' }], line: 'Relax. Lay back on the beat. Now fall off it.', win: 'Kid, that was filthy. Come back any night.', lose: 'You were playing notes. I was playing you.' },
  { id: 'umbral', ask: { id: 'picardy', n: 1, t: 'Raise the third: one Picardy cadence' }, name: 'Maestro Umbral', short: 'Umbral', role: 'Organist of the last eclipse', species: 'raven', arena: 'ash', tonic: 'E', mode: 'phrygian', bpm: 112, swing: 0, hp: 330,
    inst: 'organ', band: 'march', loop: [1, 2, 1, 7], known: 'Home is pulled from above here: ♭II falls to i. He steals often, so lock your tension with a suspension.',
    skill: { steal: .4, ward: .5, dodge: .2, motif: .75, power: .68, quote: .7, dense: .8 },
    plans: [[[0, 4], [2, 3], [4, 2], [6, 1, 's']], [[0, 1], [2, 2], [4, 1], [5, 7], [7, 1]], [[0, 7], [2, 2, '7'], [5, 1]], [[0, 4], [2, 2], [5, 6]], [[0, 4, '7'], [3, 2, '7'], [6, 1]]],
    mend: [[0, 6], [2, 4], [4, 1]], phases: [{ at: .62, tonic: 'E', mode: 'phrygdom', bpm: 118, line: 'You raise my third? I will burn it into the scale.', teach: 'G rises to G♯, so home turns major while the flat second still presses down.' }, { at: .28, tonic: 'E', mode: 'phrygian', bpm: 126, line: 'Enough. Faster. Until nothing is left.', teach: 'G♯ falls back to G. Same notes, less time.', traits: { tense: 5 } }], line: 'I have been composing your silence for nine hundred years.', win: 'A major third. In my hall. How dare it sound so warm.', lose: 'Rest. It is the only notation you have earned.' },
];

// The final rival: every mode in turn, and then the whole song.
CP.RIVALS.push({ id: 'tacet', ask: { id: 'plagal', n: 2, t: 'Say amen twice' }, name: 'Tacet', short: 'Tacet', role: 'The rest at the end of the page', species: 'tacet', arena: 'rest', tonic: 'A', mode: 'minor', bpm: 88, swing: 0, hp: 380, inst: 'choir', band: 'march', loop: [1, 6, 4, 5], known: 'It eats the Duet bar while it sings. Keep the music full and it cannot hold its shape.',
  skill: { steal: .3, ward: .45, dodge: .1, motif: .6, power: .66, quote: .85, dense: .6 }, traits: { hush: .8, mute: 1 }, finale: true,
  plans: [[[0, 1], [2, 6], [4, 7], [6, 1]], [[0, 4], [2, 5, 's'], [5, 1]], [[0, 2], [2, 5, 's7'], [5, 6]], [[0, 1], [3, 4], [5, 7], [7, 1]]], mend: [[0, 6], [3, 4], [6, 1]],
  phases: [{ at: .72, tonic: 'D', mode: 'dorian', bpm: 96, line: '…', teach: 'The very same seven notes, with a different home.' }, { at: .46, tonic: 'E', mode: 'phrygian', bpm: 104, line: '… …', teach: 'Still the same seven notes. Home moves up a step, and F presses down on it.' }, { at: .22, tonic: 'C', mode: 'major', bpm: 100, line: 'Oh.', teach: 'And the same seven notes again, from C. It was major all along.', traits: { hush: .4 }, first: 'p' }],
  line: '', win: 'So that is how it goes.', lose: 'The page is blank. Turn it over and begin again.' });

// Discords: creatures made of wrong notes. Each one bends a single rule.
const PL = {
  major: [[[0, 1], [2, 4], [4, 5], [7, 1]], [[0, 4], [3, 5], [6, 1]], [[0, 2], [3, 5]], [[0, 6], [3, 4], [5, 5]]],
  harmonic: [[[0, 1], [2, 4], [4, 5], [6, 1]], [[0, 2], [3, 5], [6, 6]], [[0, 4], [3, 5]]],
  dorian: [[[0, 1], [2, 4], [4, 1], [6, 4]], [[0, 3], [2, 7], [5, 1]], [[0, 4], [3, 7]]],
  phrygian: [[[0, 1], [2, 2], [5, 1]], [[0, 4], [2, 2], [6, 1]], [[0, 7], [3, 2]]],
};
const foe = (id, o) => ({ id, short: o.name.split(' ').pop(), role: 'Discord', plans: PL[o.mode], mend: PL[o.mode][0], loop: { major: [1, 4, 1, 5], harmonic: [1, 4, 6, 5], dorian: [1, 4, 1, 4], phrygian: [1, 2, 1, 7] }[o.mode], swing: 0, creature: true, win: 'It unravels into plain notes and drifts off, in tune.', lose: 'The wrong notes close over you.', ...o });
CP.FOES = {
  moth:   foe('moth',   { name: 'Hush Moth', species: 'moth', arena: 'meadow', tonic: 'C', mode: 'major', bpm: 84, band: 'folk', hp: 115, inst: 'buzz', traits: { mute: 1 }, rule: 'It hushes one cell of your lute. Land a cadence to shake it off.', skill: { steal: .03, ward: .15, dodge: .15, motif: .1, power: .36, quote: .2, dense: .4 }, ask: { id: 'authentic', n: 3, t: 'Land three plain cadences' } }),
  toad:   foe('toad',   { name: 'Offbeat Toad', species: 'toad', arena: 'meadow', tonic: 'G', mode: 'major', bpm: 80, band: 'folk', hp: 125, inst: 'reed', traits: { heavy: 30 }, rule: 'It hurls a boulder every four bars. Raise your shield as it lands, or step aside.', skill: { steal: .04, ward: .2, dodge: 0, motif: .1, power: .4, quote: .2, dense: .4 }, ask: { id: 'fifth', n: 3, t: 'Raise three wards' } }),
  wraith: foe('wraith', { name: 'Encore Wraith', species: 'wraith', arena: 'opera', tonic: 'A', mode: 'harmonic', bpm: 90, band: 'tango', hp: 140, inst: 'glass', traits: { copy: 1 }, rule: 'It feeds on repetition. Any chord you reuse within three heals it, except home.', skill: { steal: .08, ward: .25, dodge: .2, motif: .3, power: .52, quote: .9, dense: .5 }, ask: { id: 'deceptive', n: 2, t: 'Tell two lies' } }),
  crab:   foe('crab',   { name: 'Gilded Crab', species: 'crab', arena: 'opera', tonic: 'D', mode: 'harmonic', bpm: 86, band: 'tango', hp: 130, inst: 'fiddle', traits: { armor: 17 }, rule: 'It rebuilds its shell every phrase. Shatter it with a tritone, or slip past with a lie.', skill: { steal: .06, ward: .4, dodge: 0, motif: .2, power: .55, quote: .3, dense: .4 }, ask: { id: 'tritone', n: 2, t: 'Shatter with two tritones' } }),
  magpie: foe('magpie', { name: 'Clockwork Magpie', species: 'magpie', arena: 'roofs', tonic: 'D', mode: 'dorian', bpm: 98, swing: .11, band: 'swing', hp: 170, inst: 'glass', traits: {}, rule: 'It steals almost every cadence you leave open. Lock yours with a suspension, or resolve at once.', skill: { steal: .85, ward: .25, dodge: .25, motif: .3, power: .56, quote: .5, dense: .6 }, ask: { id: 'steal', n: 1, t: 'Steal one back' } }),
  imp:    foe('imp',    { name: 'Tritone Imp', species: 'imp', arena: 'roofs', tonic: 'G', mode: 'dorian', bpm: 102, swing: .08, band: 'swing', hp: 185, inst: 'buzz', traits: { tense: 9 }, rule: 'It winds the tension for you. Release often, before it snaps in your hands.', skill: { steal: .2, ward: .25, dodge: .2, motif: .3, power: .68, quote: .4, dense: .6 }, ask: { id: 'plagal', n: 2, t: 'Heal with two plagal cadences' } }),
  golem:  foe('golem',  { name: 'Bell Golem', species: 'golem', arena: 'ash', tonic: 'E', mode: 'phrygian', bpm: 92, band: 'march', hp: 215, inst: 'bell', traits: { accel: 134, heavy: 26 }, rule: 'The longer it lives, the faster it tolls. Finish early.', skill: { steal: .1, ward: .3, dodge: 0, motif: .25, power: .62, quote: .3, dense: .5 }, ask: { id: 'circle', n: 1, t: 'Chain three falling fifths' } }),
  imp2:   foe('imp2',   { name: 'Cinder Twins', species: 'imp', arena: 'ash', tonic: 'B', mode: 'phrygian', bpm: 112, band: 'march', hp: 225, inst: 'buzz', traits: { tense: 6, mute: 1 }, rule: 'One winds the tension, one hushes your strings.', skill: { steal: .25, ward: .3, dodge: .2, motif: .4, power: .74, quote: .5, dense: .7 }, ask: { id: 'octave', n: 1, t: 'Mirror one attack' } }),
};
CP.byId = id => CP.RIVALS.find(r => r.id === id) || CP.FOES[id];

CP.DIFF = {
  apprentice: { name: 'Apprentice', ai: .8, hp: .85, power: .5, window: 1.5 },
  journeyman: { name: 'Journeyman', ai: 1, hp: 1, power: .9, window: 1.15 },
  virtuoso:   { name: 'Virtuoso', ai: 1.3, hp: 1.2, power: 1.25, window: .9 },
};

CP.Rival = class {
  constructor(duel, spec, diff = 1) {
    this.d = duel; this.spec = spec; this.q = []; this.planned = -1; this.k = { ...spec.skill };
    if (diff < 1) { this.k.steal *= .4; this.k.ward *= .65; this.k.dodge *= .4; }
    if (diff > 1) { this.k.steal *= 1.5; this.k.ward = Math.min(.8, this.k.ward * 1.3); this.k.dodge *= 1.5; }
    if (!duel.feat.steal) this.k.steal = 0; this.teach = null; this.lastPlan = -1; this.deg = 3; this.nextComp = 0;
  }
  r() { return this.d.rng(); }
  pick(a) { return a[Math.floor(this.r() * a.length)]; }
  // How busy has the player been? The rival leaves room when they are busy.
  density(b) { return this.playerBeats.filter(x => b - x < 8).length; }
  playerBeats = [];
  heard(b) { this.playerBeats.push(b); if (this.playerBeats.length > 40) this.playerBeats.shift(); }

  planPhrase(s) {
    const d = this.d, me = d.a.r, sp = this.spec;
    let plan; const P = PL[d.key.mode === 'phrygdom' ? 'phrygian' : d.key.mode === 'minor' ? 'harmonic' : d.key.mode]; const plans = d.key.mode === sp.mode || !P ? sp.plans : P;
    if (me.hp < me.max * .4 && this.r() < .45) plan = sp.mend;
    else { let i; do i = Math.floor(this.r() * plans.length); while (i === this.lastPlan && plans.length > 1); this.lastPlan = i; plan = plans[i]; }
    // Teaching fights: one slow attack to block, or a full orb left hanging to steal.
    if (this.teach === 'block') plan = [[0, 4], [2, 5], [4, 1]]; if (this.teach === 'steal') plan = [[0, 4], [2, 5], [7, 1]];
    this.q = [];
    for (const [b, deg, fl = ''] of plan) this.q.push({ b: s + b, t: 'chord', deg, sev: fl.includes('7'), shift: fl.includes('s') });
    // The call: a short tune, sometimes a transformation of what the player just played.
    const off = .5 + d.swing, hist = this.playerPhrase || [];
    let call, quoted = false;
    if (hist.length >= 3 && this.r() < this.k.quote) {
      quoted = true; const src = hist.slice(-Math.min(4, hist.length)), t = this.pick([0, 0, 2, -2, 4]);
      call = src.map(x => CP.wrap(x + t));
    } else {
      const n = this.pick([3, 4, 4]); let c = this.pick([1, 3, 5]); call = [c];
      while (call.length < n) { c = CP.wrap(c + this.pick([1, -1, 1, -1, 2, -2])); call.push(c); }
    }
    const rh = this.pick([[0, 1, 2, 3], [1, 1 + off, 2, 3], [0, off, 1, 2], [1, 2, 2 + off, 3]]).slice(0, call.length);
    call.forEach((deg, i) => this.q.push({ b: s + rh[i], t: 'note', deg, call: true, v: 1 }));
    if (d.feat.call) { d.call = { degs: call, beat: s, end: s + rh[rh.length - 1], used: false, quoted }; d.emit('call', d.call); }
    // Fill the second bar with a walk, or with a real melodic spell.
    if (this.r() < this.k.motif) {
      const m = this.pick([[1, 7, 6, 5], [1, 2, 3, 4, 5], [2, 1, 7, 1], [4, 2, 3]]);
      m.forEach((deg, i) => this.q.push({ b: s + 4 + (i % 2 ? Math.floor(i / 2) + off : i / 2), t: 'note', deg, v: .9, spell: true }));
    } else {
      let c = call[call.length - 1];
      for (const o of [4, 4 + off, 5, 6, 6 + off, 7]) if (this.r() < this.k.dense) { c = CP.wrap(c + this.pick([1, -1, 1, -1, 2])); this.q.push({ b: s + o, t: 'note', deg: c, v: .75, fit: true }); }
    }
    this.q.sort((a, b) => a.b - b.b);
  }

  // Called every frame with a small lookahead so notes sound exactly on the beat.
  update(beat, look) {
    const d = this.d; if (d.over || d.duet || d.brk || d.soloing(beat)) { this.q = []; this.planned = -1; return; }
    const b = beat + look;
    if (b < d.phase0) return;
    // The phrase is decided two beats early, so the bar and the singing rings can show what is coming.
    const ph = b + 2, sw = d.nextSwap(ph) - CP.PHRASE, mine = d.spot(b) === 'r';
    if (this.planned !== sw) { this.planned = sw; if (d.spot(ph) === 'r') this.planPhrase(sw); else this.q = this.q.filter(x => x.b < sw); }
    if (this.nextComp < b - 1) this.nextComp = Math.ceil(b);
    while (this.q.length && this.q[0].b <= b) this.exec(this.q.shift());
    while (this.nextComp <= b) { if (!mine) this.react(this.nextComp); else this.guard(this.nextComp, .55); this.nextComp++; }
  }
  exec(x) {
    const d = this.d;
    if (d.a.r.stunned > x.b) { if (!x.dropped) d.emit('fumble', {}); d.a.r.stunned = 0; return; }
    const jit = 0;
    if (x.t === 'chord') {
      let deg = x.deg;
      // If the player stole the tension, start building again instead of resolving nothing.
      if (deg === 1 && d.tension < 5 && d.last && d.last.func !== 'T' ) deg = this.pick([4, 2]);
      const ch = d.key.chord(deg, { sev: x.sev, shift: x.shift });
      d.play('r', ch.degs, x.b + jit, { shift: x.shift, noArp: true });
    } else {
      let deg = x.deg;
      if (x.fit && x.b % 1 === 0 && d.last && !d.last.degs.includes(deg)) deg = d.last.degs.map(z => z).sort((p, q) => near(p, deg) - near(q, deg))[0];
      this.deg = deg;
      d.play('r', [deg], x.b, { noArp: true, plain: !x.spell, v: x.v, call: x.call });
    }
  }
  guard(n, k) {
    const d = this.d, inc = d.proj.find(p => p.to === 'r' && p.at - n <= 1 && p.at - n >= 0 && !p.pierce);
    if (!inc || inc.seen) return false; inc.seen = true;
    if (this.r() < this.k.dodge * k) { d.dash('r', n + .3); return true; }
    if (this.r() < this.k.ward * k) { d.play('r', this.pick([[1, 5], [4, 1], [6, 3]]), n, {}); return true; }
    return false;
  }
  react(n) {
    const d = this.d, L = d.last;
    if (this.guard(n, 1)) return;
    // Take an unfinished cadence. Bigger tension is more tempting.
    if (L && L.by === 'p' && L.func === 'D' && n - L.beat >= 1.4 && d.tension > 18 && !(d.lock && n < d.lock.until)) {
      const mercy = d.a.p.hp < 30 ? .5 : 1;
      if (this.r() < this.k.steal * (d.tension / 45) * mercy) { d.play('r', d.key.chord(1).degs, n, { noArp: true }); return; }
    }
    // Comping: light chord tones in the gaps, thinner when the player is busy.
    const busy = this.density(n);
    if (this.r() < (busy > 10 ? .12 : busy > 5 ? .3 : .55)) d.emit('comp', { beat: n + (this.r() < .6 ? .5 + d.swing : 0), deg: this.pick(L ? L.degs : [1, 3, 5]) });
  }
};
const near = (a, b) => Math.min((a - b + 7) % 7, (b - a + 7) % 7);
}
