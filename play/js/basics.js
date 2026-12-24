// Two tutorials for someone who has never played music.
// CP.FIRST is the short one behind "New to music?": what a note is, where home is, when to tap,
// and what one, two and three notes do. It stops at the chord, where Strix's first lesson starts.
// CP.BASICS is the long reference behind "Every button explained". Every button gets pressed once and explained twice: what it is in music, and what it does as magic.
// Most steps have no clock at all. The beat only starts once the player knows the buttons.
{
const CP = globalThis.CP;
const P = (pad, t, mu, ma) => ({ pad, t, mu, ma }), S = (stud, t, mu, ma, x) => ({ stud, t, mu, ma, ...x }), G = (gem, t, mu, ma) => ({ gem, t, mu, ma }), W = (pair, t, mu, ma) => ({ pair, t, mu, ma });
const spell = (...ids) => (t, e) => t === 'spell' && e.who === 'p' && ids.includes(e.id);

CP.BASICS = [
  { id: 'lute', name: 'The lute', sub: 'Make some noise first', steps: [
    { t: 'Hello, hatchling', s: 'I am Strix. You will cast spells by playing this lute, and you do not need to know any music. We start from nothing. No clock is running and nothing can hurt you.' },
    { t: 'Make some noise', s: 'Big cells play one note. The small studs along the edges play two. The round gems in the middle play three. Tap whatever you like.', free: 6, hi: { gems: [1, 2, 3, 4, 5, 6, 7], studs: [0, 1, 2, 3, 4, 5, 6] }, unit: 'taps' },
  ] },
  { id: 'notes', name: 'Notes', sub: 'The nine big cells', steps: [
    { t: 'One note at a time', s: 'A note is a sound that sits at one height. A whistle is high and thunder is low. Notes are named after letters. Tap the lit cell, read about it, then tap the next.', unit: 'cells', tour: [
      P(3, 'C, number 1', 'This is home. Most tunes end on their home note, because that is where they sound finished.', 'Attacks are released from here. The cell always has a gold edge, so you can find it quickly.'),
      P(7, 'D, number 2', 'One step up from home. It sounds as if it is on its way somewhere.', 'A single note throws a small spark if it belongs to the chord that is ringing. Those cells glow redder.'),
      P(4, 'E, number 3', 'This note sets the mood. Lower it by the smallest step and a bright chord turns sad.', 'Played together with C, it heals you.'),
      P(1, 'F, number 4', 'It leans down towards E, which is right next to it.', 'The green IV button is built on this note. That button gathers power.'),
      P(5, 'G, number 5', 'The strongest note after home. Play C and then G, and you have the start of a fanfare.', 'Played together with C, it raises a shield called a ward.'),
      P(2, 'A, number 6', 'A softer note. Sad songs often use this one as their home instead of C.', 'The vi button is built on it. That button takes a little health back.'),
      P(6, 'B, number 7', 'The restless one. C is the very next sound above it, and your ear wants it to climb there.', 'Your strongest attacks use that pull.'),
      P(0, 'D again', 'The same D you met before. The board repeats two notes so that every chord fits under one thumb.', 'Both Ds do the same thing. Use whichever is closer.'),
      P(8, 'F again', 'The same F. So nine cells, but only seven different notes.', 'Both Fs do the same thing too.'),
    ] },
    { t: 'Climb the stairs', s: 'Seven notes in order make a scale. The small number on each cell is its place on the stairs. Follow the lights from 1 up to 7, then finish on 1.', unit: 'notes', seq: [{ p: 3 }, { p: 7 }, { p: 4 }, { p: 1 }, { p: 5 }, { p: 2 }, { p: 6 }, { p: 3 }],
      mu: 'You just played C major. Other keys start on other letters, but 1 is always home, so learn the numbers.', ma: 'Did you see the wind? 1 2 3 4 5 in a row is a spell called Gale Run. Some tunes are spells.' },
  ] },
  { id: 'pairs', name: 'Two at once', sub: 'The small studs, and two thumbs', steps: [
    { t: 'The studs', s: 'The gap between two notes is called an interval. Some gaps sound calm and some sound rough. Each stud plays two notes for you. Tap the lit one.', unit: 'studs', tour: [
      S(3, 'C and G', 'Count the letters: C D E F G. That is five, so the gap is called a fifth. It sounds open and steady.', 'Ward. A shield that soaks up damage. Every stud marked 5 does this.'),
      S(1, 'F and C', 'F G A B C is five letters again. The notes are different, but the gap sounds just as steady.', 'Ward. All the 5s work the same way, so press the nearest.'),
      S(5, 'G and D', 'These are the two lowest strings on a violin. Violins are tuned in fifths.', 'Ward. Wards add up, to a point. Look at the pale bar over your health.'),
      S(0, 'D and A', 'The middle two strings of the violin.', 'Ward. It leaks away slowly, so raise it when you need it.'),
      S(2, 'A and E', 'The top two strings of the violin.', 'Ward. Tap one on the beat an attack lands and it blocks far more.'),
      S(4, 'E and B', 'Rock guitarists play fifths all night and call them power chords.', 'Ward. That was the last of the 5s.'),
      S(6, 'B and F, the red stud', 'This gap is one small step short of a fifth. It is called a tritone, and it sounds as if something is wrong.', 'Shatter. It breaks a rival’s ward. I had one up, and you just broke it.', { pre: B => B.d.addWard('r', 25, B.b) }),
    ] },
    { t: 'Two thumbs', s: 'Some pairs have no stud. Press both lit cells together, one thumb on each. If they touch, you can also tap the line between them.', unit: 'pairs', tour: [
      W([3, 4], 'C and E', 'Cells that touch are a third apart. This is the wide kind, a major third, and it sounds bright.', 'Mend. Any two touching cells heal you a little.'),
      W([2, 3], 'A and C', 'Another third, but narrower by one small step. That makes it a minor third, and it sounds darker.', 'Mend. Bright or dark, all thirds heal.'),
      W([3, 7], 'C and D', 'Neighbours on the scale. Play them together and they rub against each other. That is dissonance.', 'Grit. A scratch for your rival and a little stored power.'),
      W([0, 7], 'D and D', 'The same note twice, one high and one low. The gap is an octave. The high one vibrates exactly twice as fast.', 'Mirror. Do this just before an attack lands and it bounces back.'),
    ] },
  ] },
  { id: 'chords', name: 'Chords', sub: 'The seven round gems', steps: [
    { t: 'Three at once', s: 'Three notes together make a chord. A gem plays the three cells around it. The labels are Roman numerals, which are just numbers: I is 1, IV is 4, V is 5. They name the note the chord is built on.', hi: { gems: [1, 2, 3, 4, 5, 6, 7] } },
    { t: 'Gold gems', s: 'Colour tells you what a chord does. Gold chords feel settled, like being at home. There are three of them.', unit: 'gold gems', tour: [
      G(1, 'I: C, E, G', 'The home chord. A numeral in capitals means a major chord, the bright kind.', 'Release. It fires all the power you have stored. With nothing stored, it raises a small ward.'),
      G(6, 'vi: A, C, E', 'Small letters mean a minor chord, the darker kind. It shares two notes with I, so it can pass for home.', 'Siphon. A small bolt that also heals you.'),
      G(3, 'iii: E, G, B', 'Minor again. It has two notes in common with I and two with V, so it sounds undecided.', 'Veil. The next hit you take does half damage.'),
    ] },
    { t: 'Green gems', s: 'Green chords sound like setting off. They have left home but they are not worried about it yet.', unit: 'green gems', tour: [
      G(4, 'IV: F, A, C', 'A major chord. You have heard it in thousands of songs, usually as the first step away from home.', 'Gather. It stores power in the orb between us. The number is how much.'),
      G(2, 'ii: D, F, A', 'The minor cousin of IV. Two of the three notes are the same.', 'Gather. Swap it for IV now and then, because spells you repeat get weaker.'),
    ] },
    { t: 'Red gems', s: 'Red chords contain B, the restless note. They sound like a question.', unit: 'red gems', tour: [
      G(5, 'V: G, B, D', 'A major chord, but it does not sound finished. It wants to go home to I.', 'Sharpen. It stores the most power, and it is what lets I strike.'),
      G(7, 'vii°: B, D, F', 'The small circle means diminished: the notes are packed closer than usual. It sounds nervous.', 'Sharpen. A little less power than V, and it leads home just as well.'),
    ] },
  ] },
  { id: 'spells', name: 'Spells', sub: 'Chords in the right order', steps: [
    { t: 'Ask, then answer', s: 'Play V and listen to it hang there. Then play I.', unit: 'chords', seq: [{ g: 5 }, { g: 1 }], clean: true,
      mu: 'That is a cadence. It works like the full stop at the end of a sentence.', ma: 'Homecoming. V filled the orb and I threw it at me. Red, then gold: that is an attack.' },
    { t: 'A whole sentence', s: 'Now start further back. Green, red, gold: IV, V, I.', unit: 'chords', seq: [{ g: 4 }, { g: 5 }, { g: 1 }], clean: true,
      mu: 'Set off, get restless, come home. A great many songs are made of these three chords.', ma: 'Threefold Homecoming. The green chord made the red one stronger. Use this as your main attack.' },
    { t: 'The gentle ending', s: 'Leave the red chord out. IV, then I.', unit: 'chords', seq: [{ g: 4 }, { g: 1 }], clean: true,
      mu: 'Without the restless B, it settles softly. Hymns end this way, on the word Amen.', ma: 'Amen. The stored power heals you instead of hitting me.' },
    { t: 'The trick ending', s: 'Play V, so I expect I. Then play vi.', unit: 'chords', seq: [{ g: 5 }, { g: 6 }], clean: true,
      mu: 'It shares two notes with home, so your ear is fooled for a moment.', ma: 'The Lie. It slips past a ward, and half the power stays in the orb for later.' },
    { t: 'A chord, spread out', s: 'You can also play a chord one note at a time. Tap 1, 3, 5, or slide your finger across them.', unit: 'notes', seq: [{ p: 3 }, { p: 4 }, { p: 5 }], clean: true,
      mu: 'This is an arpeggio. Your ear adds the notes back together into I.', ma: 'Shardfall. It counts as the whole chord and throws three extra bolts.' },
  ] },
  { id: 'beat', name: 'The beat', sub: 'When to press', steps: [
    { t: 'Tap along', s: 'The drum is the beat, the thing you nod your head to. The white dot below bounces with it. Tap a cell each time the ring closes.', unit: 'on the beat', timed: true, n: 8, on: (t, e) => t === 'strike' && e.who === 'p' && e.g !== 'loose', cue: 'pulse',
      mu: 'You kept time at 76 beats a minute, a slow walk. Notes halfway between two beats count as in time too.', ma: 'A spell on the beat does about twice the damage of a sloppy one.' },
    { t: 'Chords on the beat', s: 'Green, red, gold again, this time with the drum. One chord every two beats. Follow the rings, and if you miss one, just start over.', unit: 'attacks', timed: true, n: 2, on: spell('full', 'turnaround'), cue: 'full',
      mu: 'Chords need room to ring. Two beats each is a comfortable pace.', ma: 'Good timing also builds your groove, which makes every spell stronger.' },
  ] },
  { id: 'duel', name: 'Attack and defence', sub: 'What happens in a duel', steps: [
    { t: 'Whose turn is it?', s: 'The bar above the lute shows the next few beats sliding towards the white line. Gold is your turn, dark red is mine. On your turn, attack as often as you can. On mine, your chord buttons fall asleep.', timed: true, turns: true, look: '#ribbon' },
    { t: 'Block', s: 'I will throw slow spells at you. Each one is a red diamond on the bar. Tap the big shield when it comes, as near to the white line as you can.', unit: 'blocked', timed: true, n: 2, force: ['block'], on: (t, e) => t === 'impact' && e.who === 'p' && e.blocked > 0,
      script: (n, B) => { if (n % 8 === 0 && !B.d.proj.length) B.d.launch('r', 26, B.at, { flight: 5, label: 'V' }); },
      mu: 'The fifth is the steadiest gap there is after the octave. It makes a good wall.', ma: 'A shield raised on the exact beat blocks the most. A little early is fine, but late is too late.' },
    { t: 'Steal', s: 'We share one orb. When I play V, I fill it, and whoever plays I next gets to fire it. Wait one beat after my V, then tap the gold I.', unit: 'stolen', timed: true, n: 2, force: ['steal'], on: spell('steal'),
      script: (n, B) => { if (n % 8 === 0) { B.d.tension = 0; B.d.last = null; B.d.play('r', [5, 7, 2], B.at, { plain: true, noArp: true }); } },
      mu: 'I asked the question and you answered it. Players do this to each other all the time.', ma: 'Stolen Cadence. My power, your attack.' },
    { t: 'Step aside', s: 'A diamond marked !! goes straight through shields. Press Step in the last beat before it lands. The button will flash.', unit: 'dodged', timed: true, n: 1, show: ['step'], force: ['block'], on: (t, e) => t === 'dodged' && e.who === 'p',
      script: (n, B) => { if (n % 8 === 0 && !B.d.proj.length) B.d.launch('r', 26, B.at, { flight: 5, pierce: true, label: 'V' }); },
      mu: 'You played nothing at all. In music that is a rest, and rests count as much as notes.', ma: 'You can also swipe the picture to step. It needs a few beats before you can do it again.' },
  ] },
  { id: 'side', name: 'The other buttons', sub: 'Shift, Solo and the meters', steps: [
    { t: 'Shift', s: 'Press the Shift button, which is flashing. Then play I and listen to how it changes.', unit: 'steps', show: ['shift'], seq: [{ b: 'shift' }, { g: 1, shift: true }],
      mu: 'Three notes dropped by the smallest step, which turned C major into C minor. Home is the same place with the lights down.', ma: 'Modeshift lends you chords from the other scale for one move. A few of the best spells need one.' },
    { t: 'Solo', s: 'Good timing fills this round button. I have filled it for you. Press Solo, then play single notes for eight beats, as many different ones as you can.', unit: 'solo', timed: true, n: 1, show: ['solo'], look: '#solo', solo: true, on: (t, e) => t === 'soloend' && e.n > 2,
      mu: 'You made that up as you went, which is called improvising. Any of the seven notes will fit.', ma: 'Every note strikes during a solo. Repeating the same note does much less.' },
    { t: 'Copy me', s: 'Sometimes a rival plays a short tune at you. That is a call. Listen to mine, then play it back: 1, 2, 3.', unit: 'notes', seq: [{ p: 3 }, { p: 7 }, { p: 4 }], call: [1, 2, 3], clean: true, script: (n, B) => { if (n < 3) B.d.play('r', [[1, 2, 3][n]], B.at, { plain: true, noArp: true }); },
      mu: 'Musicians call this imitation. Row, Row, Row Your Boat is built on it.', ma: 'Echo. A strong ward. Play the call backwards and it becomes an attack.' },
    { t: 'The Duet bar', s: 'The meter at the top fills when the two of us make good music together. When it is full, we play a duet: rings close on the cells, and whoever plays more of it in time wins a big spell.', show: ['accord'], look: '#accord' },
    { t: 'Health', s: 'The long bars are health, yours on the left and mine on the right. Run a rival’s bar down to nothing and you win. If yours runs out, you can try again as often as you like.', look: '.life .hp' },
  ] },
  { id: 'spar', name: 'A small duel', sub: 'Put it together', steps: [
    { t: 'Your first duel', s: 'On gold, play green, red, gold. When a red diamond comes, tap the shield. Follow the rings. I will go easy.', timed: true, turns: true, fight: true, force: ['block', 'steal', 'chord'], n: 1, unit: 'win', on: (t, e) => t === 'over' && e.winner === 'p',
      mu: 'You played notes, chords and cadences in C major, in time, against another player.', ma: 'You gathered, sharpened, released and blocked. Every duel on the road is made of those.' },
    { t: 'That is everything', s: 'You have pressed every button on the lute. The rings will keep helping you on the road and fade as you improve. The grimoire lists every spell if you forget one.', end: true },
  ] },
];
const Q = { name: 'New to music' };
CP.FIRST = [
  { t: 'Tap any cell', s: 'Try a few. None of them are wrong.', free: 4, cells: true, r: 'One cell, one note.' },
  { t: 'Follow the light', s: 'Tap each cell as it lights up.', cells: true, seq: [{ p: 3 }, { p: 7 }, { p: 4 }, { p: 1 }, { p: 5 }, { p: 2 }, { p: 6 }, { p: 3, say: ['Not finished yet', 'Hear it asking for one more?'] }], r: 'That last note is home. Its cell has a gold edge.' },
  { t: 'Keep the beat', s: 'Tap when the ring closes.', cells: true, timed: true, tune: true, seq: [4, 4, 1, 5, 5, 1, 4, 7, 3].map(p => ({ p })), r: 'You just played Ode to Joy, by Beethoven.' },
  { t: 'One, two, three', s: 'Small buttons play two notes. Round ones play three.', end: true, tour: [
    { pad: 3, t: 'One note', r: 'A spark.' }, { stud: 3, t: 'Two notes', r: 'A shield.' }, { gem: 1, t: 'Three notes', r: 'A chord. Chords are your spells.' }] },
].map((s, i) => ({ ...s, ch: Q, ci: i, k: i }));
CP.BASICS.flat1 = CP.BASICS.flatMap((c, i) => c.steps.map((s, k) => ({ ...s, ch: c, ci: i, k })));

CP.Basics = class {
  constructor(H) { this.H = H; this.L = CP.BASICS.flat1; }
  get quick() { return this.L === CP.FIRST; }
  get M() { return this.H.M(); } get d() { return this.M.duel; } get b() { return this.d.beat; }
  get still() { return !this.s.timed; }
  first(id) { return CP.BASICS.flat1.findIndex(s => s.ch.id === id); }

  // ---- moving between steps ----
  set(i) {
    const { H, M, d } = this; this.L = M.ctx.quick ? CP.FIRST : CP.BASICS.flat1; const s = this.s = this.L[i], A = d.a, sv = H.save.basics = H.save.basics || { done: {} }, at = Math.max(0, Math.ceil(H.beat()));
    if (!this.quick) { if (this.i != null && this.L[this.i].ci < s.ci) sv.done[this.L[this.i].ch.id] = 1; sv.at = i; } this.i = i; H.store();
    Object.assign(this, { n: 0, got: new Set(), item: null, done: false, ptr: 0, one: null, tAt: at + 3, b0: at + 2, next: at + 2, lastB: at, idle: 0 });
    for (const w of ['p', 'r']) { A[w].hp = A[w].max = w === 'r' ? (s.fight ? 36 : 150) : 100; A[w].ward = 0; A[w].hist = []; A[w].notes = []; A[w].stale = {}; A[w].dot = 0; A[w].veil = 0; A[w].stunned = 0; A[w].streak = 0; A[w].lastChordBeat = A[w].lastNoteBeat = -9; } A.p.dodgeCd = A.p.mirrorCd = -9;
    d.tension = 0; d.last = null; d.call = null; d.lock = null; d.snapAt = null; d.over = null; d.proj = []; d.chips = []; d.soloUntil = -9; d.soloStat = null; d.solo = s.solo ? 100 : 0; d.accord = 40;
    d.lesson = !s.turns; d.strict = !!s.turns || s.unit === 'blocked'; d.along = []; d.volley = 0; d.forced = s.turns ? null : 'p'; d.first = 'p'; d.phase0 = s.turns ? Math.ceil((at + (s.fight ? 4 : 0)) / 4) * 4 : 0; d.curSpot = null; d.slow = 4; d.rivalPower = s.fight ? .5 : .6; d.feat = { ...CP.ALL, duet: false, solo: !!s.solo, call: !!s.call };
    M.ai = s.fight ? new CP.Rival(d, { ...CP.FOES.moth, traits: {} }, .8) : null; if (M.ai) M.ai.teach = 'block';
    if (s.call) d.call = { degs: s.call, beat: this.b0, end: this.b0 + 2, used: false };
    H.shift(false); H.coach.start(M); H.coach.force = s.force || []; H.stage(s); document.body.classList.toggle('still', this.still); if (!this.still) M.band.n = Math.ceil(H.beat() * 2) / 2 + .5;
    H.lattice.sounding(this.quick ? [] : [1, 3, 5]); this.light(); this.card();
  }
  // The next thing to press, lit.
  light() {
    const s = this.s, L = this.H.lattice, q = this.done ? null : s.tour ? s.tour.find(x => !this.got.has(x)) : s.seq ? s.seq[this.ptr] : null; this.want = q; if (q && q.pre) q.pre(this);
    L.hint(this.done ? null : q ? { pads: q.pair || (q.pad != null ? [q.pad] : q.p != null ? [q.p] : []), gems: q.gem || q.g ? [q.gem || q.g] : [], studs: q.stud != null ? [q.stud] : [] } : s.hi || null);
    this.H.corner(this.done ? null : q && q.b);
  }
  card() {
    if (this.quick) return this.small(); const { s, H } = this, e = H.esc, x = this.item || (this.done && s.mu ? s : null), body = x ? `<dl><dt>Music</dt><dd>${e(x.mu)}</dd><dt>Magic</dt><dd>${e(x.ma)}</dd></dl>` : `<p>${e(s.s)}</p>`;
    const tot = s.tour ? s.tour.length : s.seq ? s.seq.length : s.free || s.n, now = s.tour ? this.got.size : s.seq ? this.done ? tot : this.ptr : this.n, open = this.done || !tot;
    H.card(`<header><span>${s.ci + 1} of ${CP.BASICS.length}: ${e(s.ch.name)}</span><button class="quiet" data-x>${s.end ? '' : 'Skip tutorial'}</button></header><h2>${e(this.item ? this.item.t : s.t)}</h2>${body}<footer><span>${tot && !s.fight ? `${Math.min(now, tot)} of ${tot} ${e(s.unit || '')}` : ''}</span><button class="${open ? 'go' : 'quiet'}" data-n>${s.end ? H.last() : open ? 'Next' : 'Skip this step'}</button></footer>`, this.done, () => s.end ? this.finish() : this.set(this.i + 1), () => H.leave());
  }
  // The short tutorial's card: a title, one line, and four dots.
  small() {
    const { s, H } = this, e = H.esc, q = this.want, [t, r] = this.item ? [this.item.t, this.item.r] : this.done ? [s.t, s.r] : q && q.say ? q.say : [s.t, s.s];
    H.card(`<header><span class="dots" role="img" aria-label="Step ${this.i + 1} of ${this.L.length}">${this.L.map((x, i) => `<i class="${i < this.i || (i === this.i && this.done) ? 'on' : i === this.i ? 'at' : ''}"></i>`).join('')}</span><button class="quiet" data-x>${this.done && s.end ? '' : 'Skip'}</button></header><h2>${e(t)}</h2><p>${e(r)}</p><footer>${this.done ? `<button class="go" data-n>${s.end ? H.last() : 'Next'}</button>` : ''}</footer>`, this.done, () => s.end ? this.finish() : this.set(this.i + 1), () => H.leave());
  }
  finish() { if (this.quick) { this.H.save.quick = 1; this.H.store(); return this.H.leave(true); } const sv = this.H.save.basics; for (const c of CP.BASICS) sv.done[c.id] = sv.done[c.id] || (c.id === 'spar' ? 1 : 0); sv.at = 0; this.H.store(); this.H.leave(true); }
  win() { if (this.done) return; this.done = true; this.H.chime(); this.light(); this.card(); }

  // ---- what the player does ----
  // Returns true if the press has been dealt with here.
  press(h, ts) {
    const s = this.s; if (s.fight && this.d.over) return true; let pads = h.pads, two = null;
    if (h.kind === 'note') { const o = this.one; if (o && ts - o.ts < (s.tour && s.tour[0].pair ? 900 : 170) && o.pad !== pads[0]) { two = [o.pad, pads[0]]; this.one = null; } else this.one = { pad: pads[0], ts }; } else if (pads.length === 2) two = pads;
    if (s.free && !this.done) { this.n++; if (this.n >= s.free) this.win(); else this.card(); }
    if (s.tour) {
      const same = (a, b) => a.map(i => CP.PADS[i]).sort().join() === b.map(i => CP.PADS[i]).sort().join(), hit = s.tour.find(q => q.pair ? two && same(q.pair, two) : q.stud != null ? h.stud === q.stud || (two && Math.min(...two) === q.stud && Math.max(...two) === q.stud + 2) : q.gem ? h.gem != null && CP.PADS[h.gem] === q.gem : h.kind === 'note' && pads[0] === q.pad);
      const pairs = s.tour[0].pair; if (pairs && two) this.H.submit(two.map(i => CP.PADS[i])); if (hit) { this.got.add(hit); this.item = hit; if (this.got.size === s.tour.length && !this.done) this.win(); else { this.light(); this.card(); } } if (pairs) return true;
    }
    return false;
  }
  // No clock yet: every press is put on the next beat, and what came before is carried along with it.
  snap(b) {
    if (!this.still) return b; const d = this.d, to = Math.max(Math.round(b), this.lastB + 1), k = to - this.lastB - 1; if (to > b) this.H.jump(to - b);
    if (k > 0) { if (d.last) d.last.beat += k; for (const A of [d.a.p]) { A.notes.forEach(n => n.beat += k); A.hist.forEach(n => n.beat += k); A.lastChordBeat += k; A.lastNoteBeat += k; } if (d.call) d.call.end += k; }
    this.lastB = to; this.idle = 0; return to;
  }
  button(k) { const q = this.s.seq && !this.done && this.s.seq[this.ptr]; if (q && q.b === k) { this.ptr++; this.light(); this.card(); } }
  event(t, e) {
    const s = this.s; if (!s) return;
    if (t === 'over' && s.fight) { this.H.over(e.winner); if (e.winner !== 'p') { const i = this.i; setTimeout(() => this.M && this.M.kind === 'basics' && this.i === i && this.set(i), 1800); return; } }
    if (this.done) return;
    if (s.seq && t === 'strike' && e.who === 'p') {
      const ok = q => q.g ? e.uniq.length > 2 && e.uniq[0] === q.g && (!q.shift || e.shift) : q.p != null && e.uniq.length === 1 && e.uniq[0] === CP.PADS[q.p];
      if (ok(s.seq[this.ptr])) { this.ptr++; this.tAt = Math.ceil(this.d.beat + .5); } else if (s.seq[0].b == null && !this.quick) { this.ptr = ok(s.seq[0]) ? 1 : 0; if (s.clean && !this.ptr) { this.d.tension = 0; this.d.last = null; this.d.a.p.hist = []; } } if (this.ptr >= s.seq.length) { const i = this.i; this.light(); setTimeout(() => this.i === i && this.M && this.M.kind === 'basics' && this.win(), 250); } else { this.light(); this.card(); }
    }
    if (s.on && s.on(t, e)) { this.n++; if (this.n >= s.n) this.win(); else this.card(); }
    if (s.solo && t === 'soloend' && !this.done) this.d.solo = 100;
  }

  // ---- every frame ----
  frame(a, beat, look) {
    const s = this.s, d = this.d; if (!s) return;
    while (this.next <= a + look) { this.at = this.next; if (s.script && !this.done) s.script(this.next - this.b0, this); this.next++; }
    if (this.still) { if (beat - this.lastB > 6 && !this.idle) { this.idle = 1; this.H.hush(); } this.H.lattice.cue(null); return; }
    if (this.done || d.over) return this.H.lattice.cue(null);
    // The tune waits: a ring that is missed simply closes again on the next beat.
    if (s.tune) { const q = s.seq[this.ptr]; if (beat > this.tAt + .35) this.tAt = Math.ceil(beat + .5); return this.H.lattice.cue(q ? { key: 't' + this.ptr + '@' + this.tAt, pad: q.p, u: (this.tAt - beat) / 1.2 } : null); }
    if (s.cue === 'pulse') { const at = Math.ceil(beat - .15); this.H.lattice.cue({ key: 'n' + at, pad: [3, 4, 5, 4][((at % 4) + 4) % 4], u: at - beat }); }
    else if (s.cue === 'full') { const L = d.last && beat - d.last.beat < 7 ? d.last : null, g = !L ? 4 : L.func === 'S' ? 5 : L.func === 'D' ? 1 : 4; let at = Math.round(d.a.p.lastChordBeat) + 2; if (at < beat - .35) at = Math.ceil((beat - .35) / 2) * 2; this.H.lattice.cue(at - beat < 1.6 ? { key: 'c' + at + g, gem: g, u: (at - beat) / 1.6 } : null); }
    else if (s.force) { this.H.coach.frame(beat); this.H.world.orbPull = this.H.coach.pull; }
  }
};
}
