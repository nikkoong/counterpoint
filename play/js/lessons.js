// Lessons. Each step waits until the player has actually done the thing.
// on(type, e) returns true when an event counts towards the goal.
{
const CP = globalThis.CP;
const isP = e => e.who === 'p';
const chord = (deg, x = {}) => (t, e) => t === 'chord' && isP(e) && e.ch.deg === deg && (x.shift == null || e.ch.shift === x.shift) && (x.sev == null || e.ch.sev === x.sev);
const spell = (...ids) => (t, e) => t === 'spell' && isP(e) && ids.includes(e.id);

CP.LESSONS = [
  { id: 'pell', title: 'Home and away', tonic: 'C', mode: 'major', bpm: 76, band: 'folk', steps: [
    { t: 'Find the pulse', s: 'Tap any cell in time with the drum. The dot on the ribbon jumps on each beat.', n: 6, unit: 'notes in time', on: (t, e) => t === 'strike' && isP(e) && e.g !== 'loose' },
    { t: 'The home chord', s: 'A round button plays the three cells around it. Press I. It is built on C, so it sounds like home.', n: 2, unit: 'chords', hi: { gems: [1] }, on: chord(1) },
    { t: 'Make it lean', s: 'Press V. Hear how it wants to go home? That pull is called tension, and it fills the orb between us.', n: 1, unit: 'tense chord', hi: { gems: [5] }, on: chord(5) },
    { t: 'Let it fall', s: 'Play V, then I a beat or two later. The tension lets go and flies at me. That is a cadence.', n: 2, unit: 'cadences', hi: { gems: [5, 1] }, on: spell('authentic', 'full', 'turnaround') },
    { t: 'Wind it tighter', s: 'Start with IV and V gets stronger. Play green, red, gold, with a beat or two on each.', n: 1, unit: 'full cadence', hi: { gems: [4, 5, 1] }, on: spell('full') },
    { t: 'Ready', s: 'Green, red, gold: that is your attack. The small ones on the road will teach you the rest.', n: 0, end: true },
  ] },
  { id: 'vesper', title: 'Minor, and how to lie', tonic: 'A', mode: 'harmonic', bpm: 80, band: 'tango', steps: [
    { t: 'The darker room', s: 'We are in A minor. The middle note of the home chord sits a semitone lower, and small letters mean minor, so home is now written i. Play it.', n: 2, unit: 'minor tonics', hi: { gems: [1] }, on: chord(1) },
    { t: 'The raised seventh', s: 'Harmonic minor raises the seventh note from G to G♯, so it still sits a semitone below home. That keeps V major. Play V, then i.', n: 1, unit: 'cadence', hi: { gems: [5, 1] }, on: spell('authentic', 'full', 'turnaround') },
    { t: 'Tell a lie', s: 'Play V, then VI where I expect i. This is a deceptive cadence. It slips past shields and keeps half the tension for later.', n: 2, unit: 'lies told', hi: { gems: [5, 6] }, on: spell('deceptive') },
    { t: 'Amen', s: 'Play iv, then i, with no V between them. Without the G♯ there is no sharp pull home, so this plagal cadence heals you.', n: 1, unit: 'plagal cadence', hi: { gems: [4, 1] }, on: spell('plagal') },
    { t: 'Lament', s: 'Walk four steps down from home: A, G♯, F, E, or 1, 7, 6, 5 on the lattice. Keep the notes even. It curses your rival for two bars.', n: 1, unit: 'lament', hi: { pads: [3, 6, 2, 5] }, on: spell('lament') },
    { t: 'Modeshift', s: 'Press Shift and the lattice bends to a sister scale for one move. Here G♯ falls to G and you gain VII. Play i, then Shift and VII, then VI, then V. That is the Andalusian cadence.', n: 1, unit: 'Andalusian cadence', hi: { gems: [1, 7, 6, 5], shift: true }, on: spell('andalusian') },
    { t: 'Step aside', s: 'Some spells slip past a shield. They are marked !! on the ribbon. Swipe the scene, or press Step, in the last beat before one lands.', n: 1, unit: 'dodge', hi: { step: true }, on: (t, e) => t === 'dodged' && e.who === 'p', script: (n, d) => { if (n % 6 === 0 && !d.proj.length) d.launch('r', 30, n, { flight: 4, pierce: true, label: 'V' }); } },
    { t: 'She is waiting', s: 'Vesper hides strikes behind deceptive cadences, and shields cannot stop those. Play III for a veil that halves the next hit, or step aside.', n: 0, end: true },
  ] },
  { id: 'orsino', title: 'The Dorian groove', tonic: 'D', mode: 'dorian', bpm: 88, band: 'swing', swing: .11, steps: [
    { t: 'Minor with a window open', s: 'Dorian is minor with a raised sixth. Here that note is B, and it turns IV into a major chord. Rock between them: i, IV, i, IV.', n: 1, unit: 'Dorian vamp', hi: { gems: [1, 4] }, on: spell('vamp') },
    { t: 'Swing', s: 'The off-beats land late here. Lean back and play notes between the beats, just after where you expect them.', n: 5, unit: 'swung notes', on: (t, e) => t === 'strike' && isP(e) && e.g !== 'loose' && Math.abs(e.beat % 1 - .6) < .22 },
    { t: 'Two, five, one', s: 'Plain Dorian has a soft v. Borrow a real dominant: ii, then Shift and V, then i. The roots fall by fifths: E, A, D.', n: 1, unit: 'turnaround', hi: { gems: [2, 5, 1], shift: true }, on: spell('turnaround') },
    { t: 'Break a chord', s: 'You can cast with a melody too. Slide or tap D, F, A, one after another. This arpeggio counts as the whole chord and throws three shards as well.', n: 2, unit: 'arpeggios', hi: { pads: [3, 4, 5] }, on: spell('arp') },
    { t: 'Answer the call', s: 'I will play three notes. Play the same three back. Imitation is how canons and fugues are built, and it raises a strong ward.', n: 1, unit: 'echo', on: spell('echo'), call: true, script: (n, d, k) => { const p = n % 8, c = k.motif; if (p === 0) { d.call = { degs: c, beat: n, end: n + 2, used: false }; d.emit('call', d.call); } if (p < 3) k.say([c[p]], n); } },
    { t: 'Now backwards', s: 'I play the call again, and you play it in reverse. This is retrograde, and it turns my tune into your attack.', n: 1, unit: 'retrograde', on: spell('retro'), call: true, script: (n, d, k) => { const p = n % 8, c = k.motif; if (p === 0) { d.call = { degs: c, beat: n, end: n + 2, used: false }; d.emit('call', d.call); } if (p < 3) k.say([c[p]], n); } },
    { t: 'Hold it there', s: 'Suspension: press 5, 1 and 2 together (A, D and E). The fourth hangs where the third should be. It locks the tension so nobody can steal it for two beats.', n: 1, unit: 'suspension', hi: { pads: [5, 3, 7] }, on: spell('sus') },
    { t: 'Up on the roofs', s: 'Orsino borrows your phrases and hands them back changed. Listen for his call at the start of each phrase and answer it.', n: 0, end: true },
  ] },
  { id: 'umbral', title: 'Gravity from above', tonic: 'E', mode: 'phrygian', bpm: 92, band: 'march', steps: [
    { t: 'The flat second', s: 'Phrygian starts with a half step, so the pull towards home comes from the note above it. Play ♭II, then i.', n: 2, unit: 'Phrygian cadences', hi: { gems: [2, 1] }, on: spell('authentic', 'full', 'turnaround') },
    { t: 'The devil’s interval', s: 'B to F is six semitones, exactly half an octave. This is the tritone. Press the red stud to shatter my ward.', n: 1, unit: 'shattered ward', hi: { studs: [5] }, on: (t, e) => t === 'shatter' && e.who === 'r', script: (n, d) => { if (d.a.r.ward < 12) d.addWard('r', 25, n); } },
    { t: 'Andalusian, at home', s: 'The Andalusian cadence belongs in this mode. Step down iv, III, ♭II, then Shift and a major I.', n: 1, unit: 'Andalusian cadence', hi: { gems: [4, 3, 2, 1], shift: true }, on: spell('andalusian') },
    { t: 'Picardy dawn', s: 'End a dark phrase in the light. Play ♭II, then Shift and I. One note rises a semitone and the release heals you too.', n: 1, unit: 'Picardy third', hi: { gems: [2, 1], shift: true }, on: spell('picardy') },
    { t: 'Mirror', s: 'An octave is the same note vibrating twice as fast. Press both 4s at once, one thumb at each end, just before my spell lands. It goes back where it came from.', n: 1, unit: 'reflection', hi: { pads: [1, 8] }, on: (t, e) => t === 'reflect' && e.who === 'p', script: (n, d) => { if (n % 10 === 0 && !d.proj.length) { d.a.p.mirrorCd = -9; d.launch('r', 30, n, { flight: 4, label: '♭II' }); } } },
    { t: 'Add the seventh', s: 'One more third on top makes a seventh chord. Press the ♭II and iv gems together, a thumb on each. It pulls harder than ♭II alone.', n: 1, unit: 'seventh chord', hi: { gems: [2, 4] }, on: (t, e) => t === 'chord' && isP(e) && e.ch.sev },
    { t: 'Gale', s: 'Climb the scale: 1, 2, 3, 4, 5. It knocks the next move out of a rival’s hands.', n: 1, unit: 'gale run', hi: { pads: [3, 7, 4, 1, 5] }, on: spell('gale') },
    { t: 'The last eclipse', s: 'You know everything I know. Umbral steals often, so lock your tension or resolve it fast.', n: 0, end: true },
  ] },
];
}
