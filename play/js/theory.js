// Music theory: modes, chord naming, function, and the lattice layout.
// Everything is expressed in scale degrees (1-7) so the magic works in any key.
globalThis.CP = globalThis.CP || {};
{
const CP = globalThis.CP;
const T = 'T', S = 'S', D = 'D';
const std = { 1: T, 2: S, 3: T, 4: S, 5: D, 6: T, 7: D };

CP.MODES = {
  major:    { name: 'major',          iv: [0, 2, 4, 5, 7, 9, 11],  shift: 'minor',    ref: 'major', func: std },
  minor:    { name: 'natural minor',  iv: [0, 2, 3, 5, 7, 8, 10],  shift: 'harmonic', ref: 'minor', func: std },
  harmonic: { name: 'harmonic minor', iv: [0, 2, 3, 5, 7, 8, 11],  shift: 'minor',    ref: 'minor', func: std },
  dorian:   { name: 'Dorian',         iv: [0, 2, 3, 5, 7, 9, 10],  shift: 'harmonic', ref: 'minor', func: std },
  mixolydian:{ name: 'Mixolydian',    iv: [0, 2, 4, 5, 7, 9, 10],  shift: 'major',    ref: 'major', func: std },
  lydian:   { name: 'Lydian',         iv: [0, 2, 4, 6, 7, 9, 11],  shift: 'major',    ref: 'major', func: std },
  // In Phrygian the pull home comes from the flat second, not the fifth.
  phrygian: { name: 'Phrygian',       iv: [0, 1, 3, 5, 7, 8, 10],  shift: 'phrygdom', ref: 'minor', func: { 1: T, 2: D, 3: T, 4: S, 5: D, 6: T, 7: D } },
  phrygdom: { name: 'Phrygian dominant', iv: [0, 1, 4, 5, 7, 8, 10], shift: 'phrygian', ref: 'minor', func: { 1: T, 2: D, 3: T, 4: S, 5: D, 6: T, 7: D } },
};

// Nine cells, a chain of thirds folded into two rows. Even index = top row, odd = bottom.
// Any three neighbours in the chain are a triad, any four are a seventh chord,
// and two neighbours in the same row are a fifth apart.
CP.PADS = [2, 4, 6, 1, 3, 5, 7, 2, 4];
CP.wrap = d => ((d - 1) % 7 + 7) % 7 + 1;

const LET = 'CDEFGAB', LETPC = [0, 2, 4, 5, 7, 9, 11];
const NUM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const SOL = ['', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Ti'];
CP.FUNCNAME = { T: 'tonic', S: 'subdominant', D: 'dominant' };

CP.Key = class {
  constructor(tonic, mode) {           // tonic: 'C', 'A', 'E' ...
    this.tonic = tonic; this.mode = mode;
    this.li = LET.indexOf(tonic[0]);
    this.root = LETPC[this.li] + (tonic[1] === '♭' ? -1 : tonic[1] === '♯' ? 1 : 0);
  }
  get label() { return this.tonic + ' ' + CP.MODES[this.mode].name; }
  modeOf(shift) { return shift ? CP.MODES[this.mode].shift : this.mode; }
  pc(deg, shift) { return (this.root + CP.MODES[this.modeOf(shift)].iv[deg - 1]) % 12; }
  name(deg, shift) {
    const l = (this.li + deg - 1) % 7;
    const d = ((this.pc(deg, shift) - LETPC[l] + 18) % 12) - 6;
    return LET[l] + (d === 1 ? '♯' : d === -1 ? '♭' : d === 2 ? '𝄪' : d === -2 ? '♭♭' : '');
  }
  solfege(deg) { return SOL[deg]; }
  altered(deg, shift) { return !!shift && this.pc(deg, true) !== this.pc(deg, false); }
  chord(deg, { sev = false, shift = false, sus = false } = {}) {
    const degs = sus ? [deg, CP.wrap(deg + 3), CP.wrap(deg + 4)] : [deg, CP.wrap(deg + 2), CP.wrap(deg + 4)];
    if (sev) degs.push(CP.wrap(deg + 6));
    const pcs = degs.map(d => this.pc(d, shift));
    const iv = pcs.map(p => (p - pcs[0] + 12) % 12);
    let q = sus ? 'sus' : iv[1] === 4 ? (iv[2] === 8 ? 'aug' : iv[2] === 6 ? 'flat5' : 'maj') : (iv[2] === 6 ? 'dim' : 'min');
    const up = q === 'maj' || q === 'aug' || q === 'sus' || q === 'flat5';
    const refIv = CP.MODES[CP.MODES[this.mode].ref].iv;
    const diff = (this.pc(deg, shift) - this.root + 12) % 12 - refIv[deg - 1];
    let num = (diff < 0 ? '♭' : '') + (up ? NUM[deg] : NUM[deg].toLowerCase());
    let name = this.name(deg, shift) + (q === 'min' ? 'm' : q === 'dim' ? '°' : q === 'aug' ? '+' : '');
    if (q === 'dim') num += '°'; if (q === 'aug') num += '+';
    if (sus) { num += 'sus'; name += 'sus4'; }
    if (sev) {
      const s7 = iv[3];
      if (q === 'dim') { num = num.replace('°', s7 === 9 ? '°7' : 'ø7'); name = name.replace('°', s7 === 9 ? '°7' : 'ø7'); }
      else { num += '7'; name += (q !== 'min' && s7 === 11 ? 'maj7' : '7'); }
    }
    return { deg, sev, shift: !!shift && degs.some(d => this.altered(d, true)), sus, degs, pcs, root: pcs[0], q, num, name,
      func: CP.MODES[this.mode].func[deg] };
  }
  // Which chord is this set of scale degrees?  null if it is not one.
  identify(set, shift, prevDeg) {
    const s = [...new Set(set)], has = d => s.includes(CP.wrap(d));
    if (s.length === 3) {
      for (const r of s) if (has(r + 2) && has(r + 4)) return this.chord(r, { shift });
      const c = s.filter(r => has(r + 3) && has(r + 4));
      if (c.length) return this.chord(c.find(r => r === 5) || c.find(r => r === prevDeg) || c.find(r => r === 1) || c[0], { shift, sus: true });
    }
    if (s.length >= 4) {
      const c = s.filter(r => has(r + 2) && has(r + 4) && has(r + 6));
      if (c.length) return this.chord(c.find(r => r === set[0]) || c[0], { shift, sev: true });
    }
    return null;
  }
};

CP.intervalKind = semis => {
  const s = ((semis % 12) + 12) % 12;
  if (s === 0) return 'octave';
  if (s === 7 || s === 5) return 'fifth';
  if (s === 6) return 'tritone';
  if (s === 3 || s === 4 || s === 8 || s === 9) return 'third';
  return 'second';
};
}
