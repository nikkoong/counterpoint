// The instrument. Nine cells in a chain of thirds: a thumb on a cell plays a note,
// on a gem plays the triad that meets there, on a stud plays a fifth.
{
const CP = globalThis.CP, NS = 'http://www.w3.org/2000/svg', S3 = Math.sqrt(3);
const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e; };
const hexPath = (r) => { let d = ''; for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } return d + 'Z'; };
// Fifth studs: pads i and i+2 share a row.
const STUDS = [0, 1, 2, 3, 4, 5, 6].map(i => [i, i + 2]);

CP.Lattice = class {
  constructor(svg, onPress) {
    this.svg = svg; this.onPress = onPress; this.ptr = new Map(); this.labels = 'names'; this.enabled = true;
    svg.addEventListener('pointerdown', e => this.down(e)); svg.addEventListener('pointermove', e => this.move(e));
    for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) svg.addEventListener(k, e => this.ptr.delete(e.pointerId));
    svg.addEventListener('contextmenu', e => e.preventDefault()); svg.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
  }
  layout(w, maxH) {
    const R = this.R = Math.min((w - 12) / (5 * S3), maxH / 4.5, 64), W = R * S3, x0 = w / 2 - 2 * W; this.w = w; this.h = Math.ceil(R * 4.5);
    this.pads = CP.PADS.map((deg, i) => ({ i, deg, x: x0 + i * W / 2, y: R * 1.5 + (i % 2 ? 1.5 * R : 0) }));
    this.gems = [0, 1, 2, 3, 4, 5, 6].map(i => ({ i, deg: CP.PADS[i], x: x0 + (i + 1) * W / 2, y: R * 1.5 + (i % 2 ? R : R * .5), pads: [i, i + 1, i + 2] }));
    this.studs = STUDS.map(([a, b]) => ({ a, b, x: (this.pads[a].x + this.pads[b].x) / 2, y: a % 2 ? this.pads[a].y + R * .74 : this.pads[a].y - R * .74 }));
    this.svg.setAttribute('viewBox', `0 0 ${w} ${this.h}`); this.svg.style.height = this.h + 'px'; this.cornerW = Math.max(40, x0 - W * 0 + W * 0); this.leftGap = this.pads[1].x - W / 2; this.draw(); return this.h;
  }
  draw() {
    const s = this.svg, R = this.R; s.textContent = '';
    this.pe = this.pads.map(p => { const g = el('g', { class: 'pad', transform: `translate(${p.x} ${p.y})` }, s); el('path', { d: hexPath(R * .955), class: 'cell' }, g); el('path', { d: hexPath(R * .83), class: 'inlay' }, g); const t = el('text', { class: 'nn', y: R * (p.i % 2 ? .22 : -.02), 'font-size': R * .5 }, g), u = el('text', { class: 'nd', y: R * (p.i % 2 ? .56 : .34) - (p.i % 2 ? 0 : R * .68 + R * .12), 'font-size': Math.max(11, R * .27) }, g); return { g, t, u }; });
    this.se = this.studs.map(d => { const g = el('g', { class: 'stud', transform: `translate(${d.x} ${d.y})` }, s); el('circle', { r: R * .26 }, g); el('text', { y: R * .1, 'font-size': R * .28 }, g).textContent = '5'; return g; });
    this.ge = this.gems.map(d => { const g = el('g', { class: 'gem', transform: `translate(${d.x} ${d.y})` }, s); el('circle', { r: R * .4, class: 'halo' }, g); el('circle', { r: R * .37, class: 'set' }, g); el('circle', { r: R * .31, class: 'stone' }, g); return { g, t: el('text', { y: R * .1, 'font-size': R * .32 }, g) }; });
    this.fx = el('g', {}, s); this.cu = el('g', {}, s); this.cueK = null; this.mute(this.muted); if (this.key) this.setKey(this.key, this.shift);
  }
  setKey(key, shift) {
    this.key = key; this.shift = shift; if (!this.pe) return;
    this.pads.forEach((p, i) => { const e = this.pe[i]; e.t.textContent = this.labels === 'degrees' ? p.deg : this.labels === 'solfege' ? key.solfege(p.deg) : key.name(p.deg, shift); e.u.textContent = this.labels === 'degrees' ? key.name(p.deg, shift) : p.deg; e.g.classList.toggle('home', p.deg === 1); e.g.classList.toggle('alt', key.altered(p.deg, shift)); });
    this.gems.forEach((d, i) => { const c = key.chord(d.deg, { shift }); this.ge[i].t.textContent = c.num; this.ge[i].t.setAttribute('font-size', this.R * (c.num.length > 3 ? .23 : .31)); this.ge[i].g.setAttribute('class', 'gem d' + d.deg + ' f' + c.func + (['min', 'dim'].includes(c.q) ? ' minor' : '')); });
    this.studs.forEach((d, i) => { const k = CP.intervalKind(key.pc(this.pads[d.b].deg, shift) - key.pc(this.pads[d.a].deg, shift)); d.kind = k; this.se[i].classList.toggle('tt', k !== 'fifth'); this.se[i].querySelector('text').textContent = k === 'fifth' ? '5' : k === 'tritone' ? '×' : '6'; });
    if (this.hintSet) this.hint(this.hintSet);
  }
  // Which cells belong to the chord that is sounding right now.
  sounding(degs) { this.pads && this.pads.forEach((p, i) => this.pe[i].g.classList.toggle('tone', degs.includes(p.deg))); }
  suggest(list) { this.gems.forEach((d, i) => this.ge[i].g.classList.toggle('sug', list.includes(d.deg))); }
  hint(h) { this.hintSet = h; if (!this.pe) return; const H = h || {}; this.pads.forEach((p, i) => this.pe[i].g.classList.toggle('hint', !!(H.pads && H.pads.includes(i)))); this.gems.forEach((d, i) => this.ge[i].g.classList.toggle('hint', !!(H.gems && H.gems.includes(d.deg)))); this.studs.forEach((d, i) => this.se[i].classList.toggle('hint', !!(H.studs && H.studs.includes(i)))); }

  at(x, y) {
    const R = this.R; if (!this.only) for (const g of this.gems) if (Math.hypot(x - g.x, y - g.y) < R * .45) return { kind: 'gem', pads: g.pads, gem: g.i };
    if (!this.only) for (let i = 0; i < 7; i++) { const s = this.studs[i], out = s.a % 2 ? y > s.y : y < s.y; if (Math.hypot(x - s.x, (y - s.y) * (out ? .6 : 1)) < R * .42) return { kind: 'stud', pads: [s.a, s.b], stud: i }; }
    const d = this.pads.map(p => ({ i: p.i, d: Math.hypot(x - p.x, y - p.y) })).sort((a, b) => a.d - b.d);
    if (d[0].d > R * 1.15) return null; if (!this.only && d[1].d - d[0].d < R * .16) return { kind: 'seam', pads: [d[0].i, d[1].i].sort((a, b) => a - b) };
    return { kind: 'note', pads: [d[0].i] };
  }
  pos(e) { const r = this.svg.getBoundingClientRect(); return [(e.clientX - r.left) * this.w / r.width, (e.clientY - r.top) * this.h / r.height]; }
  down(e) { if (!this.enabled) return; e.preventDefault(); try { this.svg.setPointerCapture(e.pointerId); } catch {} const h = this.at(...this.pos(e)); if (!h) return; this.ptr.set(e.pointerId, h.kind === 'note' ? h.pads[0] : -1); this.fire(h, e.timeStamp, false); }
  move(e) { if (!this.ptr.has(e.pointerId) || !this.enabled) return; const [x, y] = this.pos(e), cur = this.ptr.get(e.pointerId); for (const p of this.pads) if (Math.hypot(x - p.x, y - p.y) < this.R * .6 && p.i !== cur) { this.ptr.set(e.pointerId, p.i); this.fire({ kind: 'note', pads: [p.i] }, e.timeStamp, true); break; } }
  // Hushed cells go silent. A chord that needs one borrows its twin if there is one.
  mute(pads) { this.muted = pads || []; if (this.pe) this.pe.forEach((e, i) => e.g.classList.toggle('mute', this.muted.includes(i))); }
  fire(h, ts, slide) {
    if (this.muted && this.muted.length && h.pads.some(i => this.muted.includes(i))) { const p = h.pads.filter(i => !this.muted.includes(i)); this.onMute && this.onMute(); if (!p.length) return; h = { kind: 'note', pads: p }; }
    this.flash(h); this.onPress({ ...h, degs: h.pads.map(i => CP.PADS[i]) }, ts, slide); }
  flash(h, cls = 'on') { const go = g => { g.classList.remove(cls); void g.getBoundingClientRect(); g.classList.add(cls); clearTimeout(g._t); g._t = setTimeout(() => g.classList.remove(cls), 190); }; h.pads.forEach(i => go(this.pe[i].g)); if (h.gem != null) go(this.ge[h.gem].g); if (h.stud != null) go(this.se[h.stud]); }
  // Light the cells for a set of degrees (demos and the rival's playing).
  show(degs, cls = 'on') { if (!this.pe) return; const g = degs.length >= 3 ? this.gems.find(g => g.deg === degs[0]) : null; const pads = g ? g.pads : degs.map(d => this.pads.filter(p => p.deg === d).sort((a, b) => Math.abs(a.i - 4) - Math.abs(b.i - 4))[0].i); this.flash({ pads, gem: g && g.degs !== 0 ? g.i : null }, cls); }

  // Duet: rings close on each cell and meet it on the beat.
  approach(notes, beat) {
    const lead = 2.2; for (const n of notes) {
      const u = (n.b - beat) / lead; if (n.hit != null || u > 1 || u < -.25) { if (n.el) { n.el.remove(); n.el = null; } continue; }
      if (!n.at) { const o = n.gem ? this.gems.find(g => g.deg === n.gem) : this.pads.filter(p => p.deg === n.degs[0]).sort((a, b) => Math.abs(a.i - 4) - Math.abs(b.i - 4))[0]; n.at = o; }
      if (!n.el) n.el = el('g', { class: 'appr' + (n.gem ? ' big' : n.sing ? ' sing' : n.feed ? ' feed' : ''), transform: `translate(${n.at.x} ${n.at.y})` }, this.fx), n.c = el('circle', {}, n.el), n.e2 = el('circle', { class: 'tgt', r: this.R * (n.gem ? .5 : .78) }, n.el);
      n.c.setAttribute('r', this.R * ((n.gem ? .5 : .78) + Math.max(0, u) * 1.5)); n.el.style.opacity = Math.min(1, (1 - u) * 2.5);
    }
  }
  // The coach's light: one ring closing on one button. It meets the button on the beat.
  cue(c) {
    if (!this.pe) return; const k = c ? c.key : null;
    if (k !== this.cueK) { this.cueK = k; this.cu.textContent = ''; for (const g of [...this.ge.map(x => x.g), ...this.se, ...this.pe.map(x => x.g)]) g.classList.remove('cue'); if (!c) return;
      const o = c.pad != null ? this.pads[c.pad] : c.stud != null ? this.studs[c.stud] : this.gems.find(g => g.deg === c.gem); this.cueR = c.pad != null ? .78 : c.stud != null ? .34 : .44; (c.pad != null ? this.pe[c.pad].g : c.stud != null ? this.se[c.stud] : this.ge[o.i].g).classList.add('cue');
      this.cueE = el('circle', { class: 'cuer' + (c.stud != null ? ' ward' : c.gold ? ' gold' : ''), cx: o.x, cy: o.y }, this.cu); }
    if (c) { this.cueE.setAttribute('r', this.R * (this.cueR + Math.max(0, c.u) * 1.15)); this.cueE.style.opacity = c.u > 1 ? 0 : Math.min(1, (1 - c.u) * 3); this.cueE.classList.toggle('now', c.u <= .12); }
  }
  clearFx() { if (this.fx) this.fx.textContent = ''; }
};
}
