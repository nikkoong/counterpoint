// Characters built from simple shapes with toon shading and ink outlines.
{
const CP = globalThis.CP, T = THREE;
const C = c => new T.Color(c);
let ramp;
const toonRamp = () => ramp || (ramp = Object.assign(new T.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, T.RedFormat), { minFilter: T.NearestFilter, magFilter: T.NearestFilter, needsUpdate: true }));
const toon = CP.toon = (color, o = {}) => new T.MeshToonMaterial({ color: C(color), gradientMap: toonRamp(), ...o });
const inkCache = {};
CP.fogU = { fc: { value: C('#fff') }, fn: { value: 20 }, ff: { value: 80 } };
// Ink outline: the shape again, inside out and a little fatter. Thins and fades with distance.
const ink = CP.ink = (w, color = '#1a0f16') => inkCache[w + color] || (inkCache[w + color] = new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: w }, c: { value: C(color) }, ...CP.fogU },
  vertexShader: `uniform float w; varying float d; void main(){ vec4 q=vec4(position,1.); vec3 m=normal;
    #ifdef USE_INSTANCING
      q=instanceMatrix*q; m=mat3(instanceMatrix)*m;
    #endif
    vec4 p = modelViewMatrix*q; vec3 n = normalize(normalMatrix*m); d=-p.z; p.xyz += n*w*mix(1.,.25,smoothstep(8.,50.,d)); gl_Position = projectionMatrix*p; }`,
  fragmentShader: 'uniform vec3 c,fc; uniform float fn,ff; varying float d; void main(){ gl_FragColor = vec4(mix(c,fc,clamp((d-fn)/(ff-fn),0.,1.)),1.); \n#include <colorspace_fragment>\n }' }));
// Merge coloured parts into one geometry: [geometry, colour, position, rotation, scale]
CP.merge = parts => {
  const P = [], N = [], K = [], I = []; let off = 0; const o = new T.Object3D(), v = new T.Vector3(), nm = new T.Matrix3();
  for (const [g, c, p = [0, 0, 0], r = [0, 0, 0], s = 1] of parts) { o.position.set(...p); o.rotation.set(...r); typeof s === 'number' ? o.scale.setScalar(s) : o.scale.set(...s); o.updateMatrix(); nm.getNormalMatrix(o.matrix); const a = g.attributes, col = C(c), top = Array.isArray(c) ? C(c[1]) : null, n = a.position.count; if (top) col.set(c[0]); let lo = 1e9, hi = -1e9; if (top) for (let i = 0; i < n; i++) { const y = a.position.getY(i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i); const k = top ? (v.y - lo) / (hi - lo || 1) : 0; v.applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); if (top) K.push(col.r + (top.r - col.r) * k, col.g + (top.g - col.g) * k, col.b + (top.b - col.b) * k); else K.push(col.r, col.g, col.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(g.index.getX(i) + off); else for (let i = 0; i < n; i++) I.push(i + off); off += n; }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(K, 3)); G.setIndex(I); return G;
};
// Freeze a whole character into one mesh, for bystanders who only need to sway.
const baked = {};
CP.bake = sp => {
  if (!baked[sp]) { const b = CP.makeActor(sp), P = [], N = [], K = [], I = []; let off = 0; b.g.updateMatrixWorld(true); const v = new T.Vector3(), nm = new T.Matrix3(); b.body.traverse(o => { if (!o.isMesh || !o.visible || o.material.side === T.BackSide || o.material.transparent || o.isSprite) return; const a = o.geometry.attributes, c = o.material.color || C('#fff'); nm.getNormalMatrix(o.matrixWorld); for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b); } if (o.geometry.index) for (let i = 0; i < o.geometry.index.count; i++) I.push(o.geometry.index.getX(i) + off); else for (let i = 0; i < a.position.count; i++) I.push(i + off); off += a.position.count; });
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setAttribute('color', new T.Float32BufferAttribute(K, 3)); G.setIndex(I); baked[sp] = G; }
  const g = new T.Group(), m = new T.Mesh(baked[sp], CP.vtoon()); m.castShadow = m.receiveShadow = true; g.add(m, new T.Mesh(baked[sp], ink(.014))); return g;
};
let vt; CP.vtoon = () => vt || (vt = toon('#ffffff', { vertexColors: true, side: T.DoubleSide }));

CP.mesh = (geo, mat, parent, pos = [0, 0, 0], o = {}) => {
  const m = new T.Mesh(geo, typeof mat === 'string' ? toon(mat, o.mat) : mat); m.position.set(...pos);
  if (o.rot) m.rotation.set(...o.rot); if (o.s) typeof o.s === 'number' ? m.scale.setScalar(o.s) : m.scale.set(...o.s);
  if (m.material.isMeshToonMaterial) { m.castShadow = true; m.receiveShadow = true; }
  if (o.ink !== 0) { const k = new T.Mesh(geo, ink(o.ink || .018)); m.add(k); }
  parent && parent.add(m); return m;
};
const mesh = CP.mesh;
const sph = (r, w = 18, h = 14) => new T.SphereGeometry(r, w, h);
const cone = (r, h, s = 12) => new T.ConeGeometry(r, h, s);
const cyl = (a, b, h, s = 14, open) => new T.CylinderGeometry(a, b, h, s, 1, open);
const lathe = (pts, s = 26) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), s);
const tube = (pts, r, seg = 18, rs = 8) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), seg, r, rs);

const LOOK = {
  fox:   { robe: '#2f6b4f', trim: '#f3d9a4', cape: '#a8323c', fur: '#e0702b', pale: '#fff1dc', dark: '#3a1c18', sleeve: '#3d8463', wide: 1 },
  heron: { robe: '#7a1f3d', trim: '#f0c9a0', cape: '#2a1230', fur: '#c9d6dc', pale: '#ffffff', dark: '#26202e', sleeve: '#96304f', wide: .92 },
  bear:  { robe: '#22558c', trim: '#f2b25c', cape: '#e8dcc4', fur: '#7a4a2c', pale: '#d9a877', dark: '#2b1710', sleeve: '#2d6db0', wide: 1.32 },
  raven: { robe: '#2b2530', trim: '#d8463a', cape: '#5a1218', fur: '#35303f', pale: '#e9e2d6', dark: '#120e14', sleeve: '#3b3342', wide: 1.05 },
  hare:  { robe: '#8a6a3c', trim: '#f3e6c0', cape: '#4f7a4a', fur: '#c9b08c', pale: '#fff3e0', dark: '#3a2418', sleeve: '#a58350', wide: .95 },
  owl:   { robe: '#5a3d78', trim: '#f3d9a4', cape: '#e6b65a', fur: '#b98a5a', pale: '#fbeed6', dark: '#33211c', sleeve: '#7352a0', wide: 1.12 },
};

function eyes(head, x, y, z, r, L, o = {}) {
  const lids = [];
  for (const s of [-1, 1]) {
    const e = mesh(sph(r), o.white || '#fffaf0', head, [s * x, y, z], { ink: .009, s: [1, 1.15, .6] });
    mesh(sph(r * .58), o.iris || '#1c1016', e, [s * -.1 * r, -.05 * r, r * .72], { ink: 0, s: [1, 1.2, .6] });
    mesh(sph(r * .18), new T.MeshBasicMaterial({ color: '#ffffff' }), e, [r * .18, r * .35, r * 1.02], { ink: 0 });
    const lid = mesh(sph(r * 1.12, 14, 8), L.fur, e, [0, r * .95, r * .1], { ink: 0, s: [1.05, .7, 1.1] }); lids.push(lid);
  }
  return lids;
}

CP.Bard = class {
  constructor(species) {
    const L = this.L = LOOK[species], g = this.g = new T.Group(); this.sp = species; this.t = Math.random() * 9; this.act = { strum: 0, cast: 0, hit: 0, hop: 0, bow: 0, sing: 0 }; this.mood = 'idle'; this.parts = [];
    const body = this.body = new T.Group(); g.add(body); const W = L.wide;
    // Robe with a flared hem, belt, mantle and collar.
    mesh(lathe([[.02, 0], [.62 * W, 0], [.66 * W, .05], [.5 * W, .45], [.36 * W, .85], [.33 * W, 1.12], [.3 * W, 1.4], [.16, 1.62], [.02, 1.64]]), L.robe, body);
    mesh(new T.TorusGeometry(.645 * W, .035, 8, 34), L.trim, body, [0, .06, 0], { rot: [Math.PI / 2, 0, 0], ink: .01 });
    mesh(new T.TorusGeometry(.35 * W, .045, 8, 26), L.trim, body, [0, .92, 0], { rot: [Math.PI / 2, 0, 0], ink: .01 });
    for (let i = 0; i < 4; i++) mesh(sph(.028), L.trim, body, [0, 1.06 + i * .11, .345 * W - i * .012], { ink: .006 });
    const cape = this.cape = new T.Group(); cape.position.set(0, 1.5, -.04); body.add(cape);
    const cg = new T.CylinderGeometry(.27 * W, .74 * W, 1.42, 20, 5, true, Math.PI * .56, Math.PI * .88); mesh(cg, toon(L.cape, { side: T.DoubleSide }), cape, [0, -.71, 0], { ink: 0 });
    mesh(lathe([[.13, .16], [.22, .13], [.4 * W, -.08], [.47 * W, -.26], [.42 * W, -.27]]), toon(L.cape, { side: T.DoubleSide }), body, [0, 1.56, 0], { ink: .014 });
    const head = this.head = new T.Group(); head.position.set(0, 1.78, .02); body.add(head);
    this['make_' + species](L, head, body);
    // Arms: sleeve cones stretched between shoulder and hand every frame.
    this.arms = [-1, 1].map(s => {
      const sleeve = mesh(new T.CylinderGeometry(.13, .085, 1, 12), L.sleeve, body), cuff = mesh(new T.CylinderGeometry(.15, .13, .1, 14), L.trim, body, [0, 0, 0], { ink: .01 }), hand = mesh(sph(.085), species === 'raven' || species === 'heron' ? L.dark : L.fur, body);
      return { s, sleeve, cuff, hand, from: new T.Vector3(s * .3 * W, 1.45, .03), to: new T.Vector3(s * .3, 1.1, .4), cur: new T.Vector3(s * .3, 1.1, .4) };
    });
    const sh = new T.Mesh(new T.CircleGeometry(.85 * W, 30), new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: .3, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .015; g.add(sh);
    g.scale.setScalar(1.12);
  }
  make_fox(L, head, body) {
    mesh(sph(.29), L.fur, head, [0, .06, 0], { s: [1.05, .95, .95] });
    mesh(cone(.17, .42, 14), L.fur, head, [0, -.03, .33], { rot: [Math.PI / 2 + .12, 0, 0] });
    mesh(cone(.13, .36, 14), L.pale, head, [0, -.085, .32], { rot: [Math.PI / 2 + .02, 0, 0], ink: 0 });
    for (const s of [-1, 1]) { mesh(sph(.13), L.pale, head, [s * .17, -.05, .15], { s: [1, .8, .8], ink: 0 }); const e = mesh(cone(.12, .34, 10), L.fur, head, [s * .19, .38, -.03], { rot: [-.1, 0, -s * .22] }); mesh(cone(.07, .22, 8), L.dark, e, [0, .0, .05], { ink: 0 }); }
    mesh(sph(.05), L.dark, head, [0, -.055, .54], { ink: .006 }); this.lids = eyes(head, .125, .1, .235, .062, L);
    // A soft cap with one long feather.
    const hat = new T.Group(); hat.position.set(.02, .3, -.02); hat.rotation.z = -.16; head.add(hat);
    mesh(lathe([[.02, .2], [.14, .19], [.24, .1], [.25, .02], [.22, 0], [.02, 0]]), L.cape, hat); mesh(new T.TorusGeometry(.225, .035, 8, 24), L.trim, hat, [0, .02, 0], { rot: [Math.PI / 2, 0, 0], ink: .008 });
    mesh(tube([[.2, .06, 0], [.36, .3, -.1], [.32, .56, -.3], [.12, .7, -.5]], .035, 14, 6), '#f6e27a', hat, [0, 0, 0], { s: [1, 1, 1] });
    const tail = this.tail = new T.Group(); tail.position.set(0, .5, -.45); body.add(tail);
    [[0, 0, .15], [.12, .06, .2], [.26, .18, .23], [.38, .36, .22], [.44, .56, .17]].forEach(([x, y, r], i) => mesh(sph(r), i > 3 ? L.pale : L.fur, tail, [x, y, -.12 - i * .04]));
    mesh(cone(.13, .3, 10), L.pale, tail, [.46, .78, -.3]);
    this.fiddle(body, '#8a3b1c'); this.style = 'bow';
  }
  make_heron(L, head, body) {
    const nk = tube([[0, -.32, -.02], [0, -.05, -.1], [0, .2, -.02], [0, .42, .04]], .085, 16, 10); mesh(nk, L.fur, head);
    const h = new T.Group(); h.position.set(0, .47, .06); head.add(h);
    mesh(sph(.17), L.fur, h, [0, 0, 0], { s: [.95, .95, 1.15] }); mesh(cone(.07, .62, 10), '#e39a3b', h, [0, -.04, .46], { rot: [Math.PI / 2 + .08, 0, 0], ink: .012 });
    for (const s of [-1, 1]) mesh(sph(.075), L.dark, h, [s * .115, .035, .1], { s: [.5, .7, 1.6], ink: 0 }); this.lids = eyes(h, .11, .045, .115, .04, L, { iris: '#7a1f3d' });
    for (let i = 0; i < 4; i++) mesh(cone(.028, .5 - i * .05, 6), L.dark, h, [(i - 1.5) * .04, .12, -.27], { rot: [-1.85 + i * .12, 0, 0], ink: .006 });
    // Opera tiara and a trailing veil.
    for (let i = -2; i <= 2; i++) mesh(cone(.022, .13 + (2 - Math.abs(i)) * .045, 6), '#f0c860', h, [i * .06, .17, .03 - Math.abs(i) * .015], { ink: .005 });
    mesh(lathe([[.17, .1], [.24, -.1], [.3, -.42]], 18), new T.MeshBasicMaterial({ color: '#1c0d22', transparent: true, opacity: .45, side: T.DoubleSide, depthWrite: false }), h, [0, .04, -.08], { ink: 0 });
    // Ruff
    mesh(new T.TorusGeometry(.2, .075, 8, 18), L.pale, body, [0, 1.62, 0], { rot: [Math.PI / 2, 0, 0], ink: .012 });
    // Water-tuned glasses that circle her.
    this.orbit = new T.Group(); this.orbit.position.y = 1.1; body.add(this.orbit); const gm = new T.MeshBasicMaterial({ color: '#bdf3ee', transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false });
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, r = .85, s = .8 + i * .06; const cup = mesh(lathe([[.01, 0], [.05, .01], [.12, .08], [.13, .22]], 14), gm, this.orbit, [Math.cos(a) * r, Math.sin(a * 2) * .1, Math.sin(a) * r], { ink: 0, s }); mesh(new T.TorusGeometry(.13, .009, 6, 20), '#fff6da', cup, [0, .22, 0], { rot: [Math.PI / 2, 0, 0], ink: 0 }); mesh(new T.CircleGeometry(.12, 16), new T.MeshBasicMaterial({ color: '#4fc9c0' }), cup, [0, .1 + i * .012, 0], { rot: [-Math.PI / 2, 0, 0], ink: 0 }); }
    this.style = 'conduct';
  }
  make_bear(L, head, body) {
    head.position.y = 1.86; mesh(sph(.37), L.fur, head, [0, .08, 0], { s: [1.08, .98, .95] });
    for (const s of [-1, 1]) { const e = mesh(sph(.125), L.fur, head, [s * .29, .37, -.02]); mesh(sph(.075), L.pale, e, [0, 0, .075], { ink: 0, s: [1, 1, .6] }); mesh(new T.CapsuleGeometry(.025, .1, 4, 8), L.dark, head, [s * .15, .3, .31], { rot: [0, 0, Math.PI / 2 - s * .18], ink: 0 }); }
    mesh(sph(.19), L.pale, head, [0, -.03, .27], { s: [1.08, .82, .9] }); mesh(sph(.07), L.dark, head, [0, .05, .43], { s: [1.3, .85, .8], ink: .006 }); this.lids = eyes(head, .15, .16, .3, .055, L);
    // Brass-buttoned porkpie hat and scarf.
    const hat = new T.Group(); hat.position.set(-.04, .4, 0); hat.rotation.z = .14; head.add(hat); mesh(cyl(.4, .42, .035, 26), '#1d3557', hat); mesh(cyl(.25, .28, .2, 24), '#1d3557', hat, [0, .11, 0]); mesh(cyl(.285, .29, .06, 24), L.trim, hat, [0, .05, 0], { ink: 0 });
    mesh(new T.TorusGeometry(.26, .09, 10, 22), '#d9482b', body, [0, 1.6, .02], { rot: [Math.PI / 2 - .1, 0, 0] }); mesh(new T.BoxGeometry(.16, .5, .05), '#d9482b', body, [.2, 1.34, .4], { rot: [-.12, 0, .1] });
    // Bass clarinet with an upturned bell.
    const c = this.inst = new T.Group(); c.position.set(0, 1.3, .5); body.add(c); c.rotation.x = -.34;
    mesh(cyl(.038, .045, .95), '#2a1a18', c, [0, -.12, 0]); mesh(tube([[0, .35, 0], [0, .5, -.02], [0, .56, -.12], [0, .52, -.2]], .02, 12, 7), '#e6c063', c, [0, 0, 0], { ink: .008 });
    mesh(tube([[0, -.6, 0], [0, -.74, .06], [0, -.7, .2], [0, -.55, .26]], .05, 14, 9), '#e6c063', c); mesh(lathe([[.05, 0], [.075, .08], [.15, .2]], 18), toon('#e6c063', { side: T.DoubleSide }), c, [0, -.56, .26]);
    for (let i = 0; i < 6; i++) mesh(cyl(.02, .02, .03, 8), '#f4dc97', c, [0, .22 - i * .12, .05], { rot: [Math.PI / 2, 0, 0], ink: .005 });
    this.style = 'reed';
  }
  make_raven(L, head, body) {
    mesh(sph(.25), L.fur, head, [0, .08, 0], { s: [.95, 1, 1] });
    mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, .06, .16], [0, .07, .38], [0, .0, .6], [0, -.14, .76]].map(p => new T.Vector3(...p))), 14, .07, 10), L.pale, head, [0, 0, 0], {}); mesh(cone(.07, .16, 10), L.pale, head, [0, -.2, .81], { rot: [Math.PI - .45, 0, 0] });
    for (const s of [-1, 1]) { const r = mesh(new T.TorusGeometry(.08, .02, 8, 18), '#c79a4a', head, [s * .13, .13, .19], { rot: [0, s * .5, 0], ink: .007 }); mesh(new T.CircleGeometry(.075, 16), new T.MeshBasicMaterial({ color: '#ff5a36' }), r, [0, 0, 0], { ink: 0 }); }
    // Tall conductor's hat, layered feather collar.
    const hat = new T.Group(); hat.position.set(0, .28, -.03); hat.rotation.x = -.08; head.add(hat); mesh(cyl(.42, .42, .03, 28), L.dark, hat); mesh(cyl(.27, .22, .5, 22), L.dark, hat, [0, .26, 0]); mesh(cyl(.226, .224, .08, 22), L.trim, hat, [0, .06, 0], { ink: 0 });
    for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * Math.PI * 1.5 + Math.PI; mesh(cone(.075, .52 + (i % 2) * .16, 6), i % 2 ? L.cape : L.dark, body, [Math.sin(a) * .34, 1.74, Math.cos(a) * .3], { rot: [Math.cos(a) * .55, 0, -Math.sin(a) * .55], ink: .01 }); }
    // Portative organ.
    const o = this.inst = new T.Group(); o.position.set(0, 1.0, .46); body.add(o); mesh(new T.BoxGeometry(.72, .16, .26), '#4a1518', o); mesh(new T.BoxGeometry(.62, .03, .12), '#f1e8d4', o, [0, .1, .1], { ink: .007 });
    for (let i = 0; i < 9; i++) { const h = .22 + (1 - Math.abs(i - 4) / 4) * .3; mesh(cyl(.03, .03, h, 10), '#d9b45c', o, [(i - 4) * .072, .08 + h / 2, -.06], { ink: .007 }); }
    this.style = 'keys';
  }
  make_hare(L, head, body) {
    mesh(sph(.27), L.fur, head, [0, .05, 0], { s: [.95, 1.02, .95] }); mesh(sph(.13), L.pale, head, [0, -.05, .19], { s: [1.15, .8, .8] }); mesh(sph(.035), '#d9707a', head, [0, .01, .29], { ink: .005 });
    for (const s of [-1, 1]) { const e = mesh(new T.CapsuleGeometry(.065, .42, 5, 10), L.fur, head, [s * .11, .5, -.04], { rot: [s > 0 ? -.1 : -.35, 0, -s * .16] }); mesh(new T.CapsuleGeometry(.035, .34, 4, 8), '#e8a7a0', e, [0, 0, .045], { ink: 0 }); }
    this.lids = eyes(head, .12, .09, .2, .055, L); mesh(cyl(.3, .32, .03, 22), '#d9b45c', head, [0, .27, 0], { rot: [.08, 0, 0] }); mesh(cyl(.17, .2, .13, 18), '#d9b45c', head, [0, .34, 0]);
    this.fiddle(body, '#7a4a22'); this.style = 'bow';
  }
  make_owl(L, head, body) {
    mesh(sph(.34), L.fur, head, [0, .08, 0], { s: [1.08, .95, .92] });
    for (const s of [-1, 1]) { mesh(cyl(.17, .17, .03, 22), L.pale, head, [s * .145, .11, .27], { rot: [Math.PI / 2, 0, 0], ink: .008 }); mesh(cone(.075, .26, 8), L.fur, head, [s * .24, .4, .02], { rot: [0, 0, -s * .5] }); }
    this.lids = eyes(head, .145, .11, .29, .1, L, { iris: '#3a1c4a', white: '#ffd36b' }); mesh(cone(.045, .14, 8), '#e39a3b', head, [0, 0, .33], { rot: [Math.PI - .5, 0, 0], ink: .008 });
    for (const s of [-1, 1]) mesh(new T.TorusGeometry(.13, .013, 6, 24), '#c79a4a', head, [s * .145, .11, .34], { ink: 0 });
    mesh(cyl(.3, .3, .04, 4), '#4b2c6b', head, [0, .42, -.02], { rot: [0, Math.PI / 4, 0] }); mesh(cyl(.17, .19, .1, 16), '#4b2c6b', head, [0, .36, -.02], { ink: 0 });
    this.fiddle(body, '#c98a3a'); this.style = 'bow';
  }
  fiddle(body, col) {
    const f = this.inst = new T.Group(); f.position.set(.12, 1.32, .42); f.rotation.set(-.35, -.2, -1.05); body.add(f);
    const s = new T.Shape(); s.moveTo(0, -.26); s.bezierCurveTo(.24, -.27, .2, -.04, .1, -.02); s.bezierCurveTo(.1, .05, .19, .08, .15, .19); s.bezierCurveTo(.1, .29, -.1, .29, -.15, .19); s.bezierCurveTo(-.19, .08, -.1, .05, -.1, -.02); s.bezierCurveTo(-.2, -.04, -.24, -.27, 0, -.26);
    mesh(new T.ExtrudeGeometry(s, { depth: .07, bevelSize: .012, bevelThickness: .012, bevelSegments: 2, curveSegments: 10 }), col, f, [0, 0, -.04]);
    mesh(new T.BoxGeometry(.045, .5, .035), '#2a1512', f, [0, .4, .05], { ink: .008 }); mesh(sph(.045), '#2a1512', f, [0, .67, .05], { ink: .008 }); mesh(new T.BoxGeometry(.09, .02, .03), '#f3e3bf', f, [0, -.04, .065], { ink: 0 });
    const bow = this.bow = new T.Group(); body.add(bow); mesh(cyl(.01, .012, .95, 7), '#5a2a18', bow, [0, 0, 0], { ink: .006 }); mesh(new T.BoxGeometry(.004, .86, .012), '#fff6e0', bow, [.035, 0, 0], { ink: 0 });
  }
  do(k, v = 1) { this.act[k] = v; }

  update(dt, beat, look) {
    const A = this.act, t = this.t += dt, B = this.body; for (const k in A) A[k] = Math.max(0, A[k] - dt * (k === 'strum' ? 4 : k === 'cast' ? 1.7 : k === 'hit' ? 2.4 : k === 'hop' ? 2.8 : k === 'bow' ? .45 : 2));
    const ph = beat - Math.floor(beat), dip = Math.exp(-ph * 5) , sway = Math.sin(beat * Math.PI) * .045, ease = x => x * x * (3 - 2 * x);
    const cast = ease(Math.min(1, A.cast)), hit = A.hit, bow = Math.sin(Math.min(1, A.bow) * Math.PI);
    B.position.y = -dip * .035 + Math.sin(A.hop * Math.PI) * .3 + cast * .05; B.scale.set(1 + dip * .012, 1 - dip * .016, 1 + dip * .012);
    B.rotation.set(bow * .45 - cast * .1 - hit * .28 + (this.mood === 'lose' ? .22 : 0), sway * .8, sway + Math.sin(t * 30) * hit * .04);
    this.head.rotation.set(-bow * .1 + (this.mood === 'lose' ? .5 : Math.sin(t * .9) * .04) - cast * .16, Math.sin(t * .63) * .1 + (this.style === 'bow' ? -.12 : 0), -sway * 1.5 + (this.style === 'bow' ? .16 : 0));
    this.cape.rotation.x = .06 + Math.sin(t * 1.7) * .035 + cast * .16; if (this.tail) this.tail.rotation.set(0, Math.sin(beat * Math.PI) * .22, Math.sin(t * 2) * .06);
    if (this.orbit) { this.orbit.rotation.y += dt * (.35 + cast * 2 + A.strum); this.orbit.position.y = 1.08 + Math.sin(t) * .05 + cast * .3; }
    const blink = (t % 3.7) < .13 ? 1 : 0; if (this.lids) for (const l of this.lids) l.position.y = (blink ? .012 : .058 + cast * .02 - (this.mood === 'lose' ? .03 : 0)) * (this.sp === 'owl' ? 1.7 : 1);
    const [l, r] = this.arms, s = A.strum, dir = Math.floor(beat * 2) % 2 ? 1 : -1;
    // Hands follow the instrument, and rise when casting.
    if (this.style === 'bow') { r.to.set(.62, 1.42, .52); l.to.set(-.2 + Math.sin(beat * Math.PI) * .13 + s * dir * .16, 1.22 + cast * .55, .62 + cast * .1); }
    if (this.style === 'conduct') { r.to.set(.62 + s * .14, 1.3 + Math.sin(beat * Math.PI) * .1 + cast * .75, .42); l.to.set(-.62 - s * .14, 1.3 - Math.sin(beat * Math.PI) * .1 + cast * .75, .42); }
    if (this.style === 'reed') { r.to.set(.1, 1.02 + s * .05 + cast * .3, .6 + cast * .06); l.to.set(-.1, 1.26 - s * .05 + cast * .3, .52 + cast * .06); this.inst.rotation.x = -.34 - cast * .85 - s * .06; this.inst.position.y = 1.3 + cast * .22; }
    if (this.style === 'keys') { r.to.set(.2 + s * dir * .06, 1.2 + s * .07 + cast * .8, .6); l.to.set(-.2 + s * dir * .06, 1.2 + (1 - s) * .03 + cast * .8, .6); this.inst.position.y = 1 + Math.sin(beat * Math.PI) * .015; }
    for (const a of this.arms) {
      a.cur.lerp(a.to, Math.min(1, dt * 16)); const d = a.cur.clone().sub(a.from), len = d.length(); d.normalize();
      a.sleeve.position.copy(a.from).addScaledVector(d, len * .46); a.sleeve.scale.y = len * .94; a.sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d);
      a.cuff.position.copy(a.from).addScaledVector(d, len * .9); a.cuff.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); a.hand.position.copy(a.cur);
    }
    if (this.bow) { this.bow.position.copy(l.cur).add(new T.Vector3(.3, .03, .06)); this.bow.rotation.set(.1, 0, -1.35 + cast * .9); }
  }
};
}
