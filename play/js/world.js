// The 3D scene: arenas, camera, the staff of light between the bards, the tension orb and effects.
{
const CP = globalThis.CP, T = THREE, mesh = (...a) => CP.mesh(...a), toon = (...a) => CP.toon(...a);
const V = (x, y, z) => new T.Vector3(x, y, z), C = c => new T.Color(c), lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a);
CP.FUNC = { T: '#ffd98a', S: '#3fc3a4', D: '#ff5a3c' };

const ARENAS = {
  study:  { top: '#4a7fb5', mid: '#a9d8d4', low: '#fbe3b0', fog: '#cfe3cf', sun: '#fff6d8', sunAt: [-.35, .22], ground: '#7fae6a', key: '#fff0cf', sky: '#cfe8ff', gnd: '#7a8a5a', kI: 3.1, hI: 1.7, stage: '#d9c7a1', line: '#5a3d2a' },
  meadow: { top: '#e2705a', mid: '#ffb489', low: '#ffe9b8', fog: '#ffcfa0', sun: '#fffbe6', sunAt: [.16, .12], ground: '#5f8f4e', key: '#ffe2b0', sky: '#ffd0b0', gnd: '#4f6a3c', kI: 3.2, hI: 1.6, stage: '#e2cda6', line: '#6b2f2a' },
  opera:  { top: '#06262e', mid: '#0f5a5f', low: '#5fb8a4', fog: '#1c6467', sun: '#f3ffe6', sunAt: [-.2, .34], ground: '#0c4146', key: '#d6fff2', sky: '#5fb8b0', gnd: '#3a1626', kI: 2.6, hI: 1.7, stage: '#d9d2c4', line: '#7a1f3d' },
  roofs:  { top: '#16306b', mid: '#5a63ad', low: '#ff9f6b', fog: '#7f6a9c', sun: '#ffd9a0', sunAt: [.3, .05], ground: '#2a3a68', key: '#ffc890', sky: '#7f93e0', gnd: '#53385c', kI: 2.8, hI: 1.9, stage: '#c97f55', line: '#1d2b57' },
  ash:    { top: '#1a0b10', mid: '#7d1d18', low: '#f0692f', fog: '#8a2a1c', sun: '#120608', sunAt: [0, .27], ground: '#2a1416', key: '#ffb088', sky: '#9a5a86', gnd: '#2c1a3a', kI: 2.8, hI: 1.7, stage: '#8d7f78', line: '#1a0d10' },
  rest:   { top: '#cfd4e6', mid: '#eeeae0', low: '#ffffff', fog: '#f3efe6', sun: '#ffffff', sunAt: [0, .3], ground: '#f4f0e8', key: '#ffffff', sky: '#ffffff', gnd: '#cdbfb0', kI: 1.7, hI: 1.45, stage: '#ece6da', line: '#2a2024' },
};
CP.ARENAS = ARENAS;

function glowTex(inner = 0, col = '255,255,255') { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, inner, 64, 64, 64); g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.25, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); }

CP.World = class {
  constructor(canvas) {
    this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.dpr = Math.min(devicePixelRatio || 1, 2); this.r.shadowMap.enabled = true; this.r.shadowMap.type = T.PCFShadowMap; this.post = new CP.Post(this.r); this.q = 2;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(56, 1, .05, 160); this.scene.add(this.cam);
    this.glow = glowTex(); this.glyphs = {}; this.pTheta = 0; this.pTo = 0; this.rTheta = 0; this.rTo = 0; this.look = { x: 0, y: 0 }; this.lookTo = { x: 0, y: 0 };
    this.shakeV = 0; this.kick = 0; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.flyers = []; this.shots = new Map(); this.rings = []; this.mode = 'menu'; this.fps = 60; this.beatN = -1; this.inset = 0;
    this.hemi = new T.HemisphereLight('#fff', '#888', 1.6); this.key = new T.DirectionalLight('#fff', 3); this.key.position.set(-4, 7, 6); this.rim = new T.DirectionalLight('#fff', 1.4); this.rim.position.set(3, 4, -8);
    this.scene.add(this.hemi, this.key, this.key.target, this.rim); { const L = this.key.shadow; this.key.castShadow = true; L.mapSize.set(1024, 1024); L.camera.near = 1; L.camera.far = 40; L.camera.left = L.camera.bottom = -9; L.camera.right = L.camera.top = 9; L.bias = -.0012; L.normalBias = .03; }
    this.hype = 0; this.acc = 0; this.slow = 1; this.cineT = 0; this.friends = [];
    this.buildSky(); this.buildParticles(); this.buildStaff(); this.buildOrb(); this.buildHands(); this.buildShields();
    this.arenaG = new T.Group(); this.scene.add(this.arenaG); this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight; this.w = w; this.h = h; this.r.setPixelRatio(this.dpr); this.r.setSize(w, h, false); this.post.free();
    this.cam.aspect = w / h; this.portrait = h > w; this.cam.fov = this.portrait ? 62 : lerp(46, 54, Math.min(1, Math.max(0, (h - 380) / 500))); this.applyInset();
  }
  // Shift the picture up so the rival is centred in the space above the lute.
  setInset(px) { this.insetTo = px; }
  applyInset() { this.cam.setViewOffset(this.w, this.h, 0, this.inset / 2, this.w, this.h); this.cam.updateProjectionMatrix(); }

  buildSky() {
    this.skyM = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: C('#fff') }, b: { value: C('#fff') }, c: { value: C('#fff') }, s: { value: C('#fff') }, d: { value: V(0, .2, -1) }, ecl: { value: 0 }, t: { value: 0 }, au: { value: 0 }, bt: { value: 0 } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 a,b,c,s,d; uniform float ecl,t,au,bt;
        float h(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); }
        float n(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
        void main(){ vec3 v=normalize(p); float y=v.y; vec3 col=mix(c,b,smoothstep(-.02,.26,y)); col=mix(col,a,smoothstep(.2,.85,y));
          vec2 q=vec2(atan(v.x,-v.z)*3.2,y*11.); float k=n(q+vec2(t*.02,0.))*.6+n(q*2.3+vec2(t*.03,4.))*.4; float band=smoothstep(.52,.6,k)*smoothstep(.02,.12,y)*smoothstep(.75,.25,y); col=mix(col,mix(c,s,.35),band*(.5-.38*ecl));
          float g=dot(v,normalize(d)); float R=ecl>.5?.986:.992; col+=mix(s,vec3(1.,.38,.12),ecl)*pow(max(g,0.),ecl>.5?60.:26.)*(.32+.7*ecl); col=mix(col,s*mix(1.75,1.,ecl),smoothstep(R,R+.0012,g));
          // The staff in the sky: five ribbons that rise as the two bards agree.
          if(au>.01){ float az=atan(v.x,-v.z), wv=sin(az*2.6+t*.25)*.05+sin(az*5.3-t*.4)*.022; float A=0.; for(int i=0;i<5;i++){ float yy=.3+float(i)*.062+wv*(1.+float(i)*.22); float dd=y-yy; A+=exp(-dd*dd*26000.)*1.1+exp(-max(dd,0.)*26.)*step(0.,dd)*.16; } vec3 ac=mix(vec3(.25,.95,.72),vec3(1.,.78,.36),clamp(sin(az*3.+t*.3)*.5+.5,0.,1.)); col+=ac*A*au*(.62+.5*bt)*smoothstep(1.9,.8,abs(az)); }
          gl_FragColor=vec4(col,1.);
          #include <colorspace_fragment>
        }` });
    const m = new T.Mesh(new T.SphereGeometry(120, 40, 24), this.skyM); m.renderOrder = -10; m.frustumCulled = false; this.skyMesh = m; this.scene.add(m);
  }

  setArena(id) {
    if (this.arena === id) { this.setFog(this.P.fog, 16, id === 'opera' ? 60 : 78); return; } this.arena = id; const P = this.P = ARENAS[id], G = this.arenaG;
    G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); G.clear(); this.anim = [];
    const u = this.skyM.uniforms; u.a.value = C(P.top); u.b.value = C(P.mid); u.c.value = C(P.low); u.s.value = C(P.sun); u.ecl.value = id === 'ash' ? 1 : 0; u.d.value.set(P.sunAt[0], P.sunAt[1], -1);
    this.setFog(P.fog, 16, id === 'opera' ? 60 : 78); this.hemi.color = C(P.sky); this.hemi.groundColor = C(P.gnd); this.hemi.intensity = P.hI; this.key.color = C(P.key); this.key.intensity = P.kI; this.rim.color = C(P.sun === '#120608' ? '#ff6a3a' : P.sun);
    this.stage(P, G); this['arena_' + id](P, G); this.crowdG = null; if (id !== 'study' && id !== 'rest') this.buildCrowd(id, G); this.post.warm = id === 'opera' || id === 'rest' ? 0 : 1; this.post.fin.uniforms.warm.value = this.post.warm; this.post.fin.uniforms.vc.value.set({ opera: '#041a20', roofs: '#0d1030', ash: '#120406', rest: '#6a6070' }[id] || '#2a0f1a');
    this.mote.color = { study: '#fff3c4', meadow: '#fff0b8', opera: '#aef5e4', roofs: '#ffd08a', ash: '#ff7a3a', rest: '#ffffff' }[id]; this.mote.up = id === 'ash' ? .5 : id === 'opera' ? .18 : .08;
  }
  stage(P, G) {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.translate(512, 512); x.fillStyle = P.stage; x.fillRect(-512, -512, 1024, 1024);
    // Stone slabs, then five staff rings, then the circle of fifths around the rim.
    for (let i = 0; i < 90; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '40,20,10'},${.03 + Math.random() * .05})`; const a = Math.random() * 7, r = Math.random() * 480; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 20 + Math.random() * 70, 0, 7); x.fill(); }
    x.strokeStyle = P.line; x.globalAlpha = .85; x.lineWidth = 5; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(0, 0, 250 + i * 34, 0, 7); x.stroke(); }
    x.lineWidth = 3; x.globalAlpha = .35; for (let i = 0; i < 24; i++) { x.save(); x.rotate(i * Math.PI / 12); x.beginPath(); x.moveTo(0, -90); x.lineTo(0, -250); x.stroke(); x.restore(); }
    x.globalAlpha = .9; x.fillStyle = P.line; x.font = '700 58px "Grenze Gotisch", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    ['C', 'G', 'D', 'A', 'E', 'B', 'F♯', 'D♭', 'A♭', 'E♭', 'B♭', 'F'].forEach((n, i) => { x.save(); x.rotate(i * Math.PI / 6); x.fillText(n, 0, -444); x.restore(); });
    x.globalAlpha = .85; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, 496, 0, 7); x.stroke(); x.beginPath(); x.arc(0, 0, 88, 0, 7); x.stroke();
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    const top = new T.Mesh(new T.CircleGeometry(6.6, 64), CP.toon('#ffffff', { map: tx })); top.receiveShadow = true; top.rotation.x = -Math.PI / 2; G.add(top);
    CP.mesh(new T.CylinderGeometry(6.6, 6.1, 1.1, 48, 1, true), toon(C(P.stage).multiplyScalar(.72)), G, [0, -.55, 0], { ink: 0 }); CP.mesh(new T.TorusGeometry(6.62, .1, 8, 64), toon(P.line), G, [0, -.02, 0], { rot: [Math.PI / 2, 0, 0], ink: 0 });
  }
  inst(geo, mat, n, fn, G) { const m = new T.InstancedMesh(geo, typeof mat === 'string' ? toon(mat) : mat, n), o = new T.Object3D(); for (let i = 0; i < n; i++) { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); fn(o, i, m); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } G.add(m); return m; }
  hills(G, cols, y = -3) { cols.forEach((c, k) => { for (let i = 0; i < 7; i++) { const a = -1.5 + i * .5 + rnd(-.15, .15), r = 26 + k * 13; CP.mesh(new T.SphereGeometry(1, 24, 12), c, G, [Math.sin(a) * r, y - 2, -Math.cos(a) * r], { s: [rnd(9, 14), rnd(4, 6) + k * 2.6, 7], ink: 0 }); } }); }

  setFog(c, n, f) { this.scene.fog = new T.Fog(C(c), n, f); CP.fogU.fc.value = C(c); CP.fogU.fn.value = n; CP.fogU.ff.value = f; }
  // A crowd on curved benches either side. They bob with the beat and leap when the music agrees.
  buildCrowd(id, G) {
    const y0 = { meadow: -1, opera: -.85, roofs: -1.1, ash: -1.4 }[id], cols = { meadow: ['#c9b08c', '#a87a4a', '#e8dcc8', '#8a94a0'], opera: ['#8fc9c0', '#c8d6e0', '#6a9ab0', '#d9b8c8'], roofs: ['#b89a7a', '#8a8fc0', '#d9a07a', '#c8c0d8'], ash: ['#6a4a50', '#8a5a48', '#54424e', '#a86a4a'] }[id], coat = { meadow: ['#7a4a2a', '#4f7a4a', '#a8323c', '#d9a441'], opera: ['#3a2c5e', '#8a2a4a', '#1f5a60', '#c9a24a'], roofs: ['#2a3a78', '#a84a2a', '#4a2a5a', '#2f7a6a'], ash: ['#2a1218', '#5a1a18', '#3a2030', '#7a3a1a'] }[id];
    const cap = new T.CapsuleGeometry(.24, .3, 4, 9), hd = new T.SphereGeometry(.21, 10, 8), ear = new T.ConeGeometry(.08, .22, 6), eye = new T.SphereGeometry(.03, 5, 4);
    const kinds = [0, 1, 2].map(k => CP.merge([[cap, '#ffffff', [0, .36, 0], [0, 0, 0], [1, 1, .85]], [hd, '#f4ead8', [0, .86, 0]], ...[-1, 1].flatMap(q => [[eye, '#1a0f16', [q * .08, .9, .19]], k === 0 ? [ear, '#f4ead8', [q * .12, 1.1, 0], [0, 0, -q * .3]] : k === 1 ? [new T.CapsuleGeometry(.05, .3, 3, 6), '#f4ead8', [q * .09, 1.2, -.02], [0, 0, -q * .15]] : [new T.SphereGeometry(.09, 7, 6), '#f4ead8', [q * .17, 1.03, 0]]]), [new T.ConeGeometry(.05, .12, 6), '#d9a07a', [0, .83, .22], [1.57, 0, 0]]]));
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) { const sh = new T.Shape(), a0 = Math.PI / 2 - s * .62, a1 = Math.PI / 2 - s * 1.75, R = 7.7 + r * 1.15; sh.absarc(0, 0, R + 1.1, a0, a1, s > 0); sh.absarc(0, 0, R, a1, a0, s < 0); const g = new T.ExtrudeGeometry(sh, { depth: .5 + r * .55, bevelEnabled: false, curveSegments: 14 }); CP.mesh(g, C(this.P.stage).multiplyScalar(.5 - r * .06), G, [0, y0, 0], { rot: [-Math.PI / 2, 0, 0], ink: .02 }); }
    const list = kinds.map(() => []); for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 11 + r; i++) { const a = s * (.68 + i * .098 + r * .02), R = 8.25 + r * 1.15; list[(i * 7 + r * 3 + (s > 0 ? 1 : 0)) % 3].push({ x: Math.sin(a) * R + rnd(-.08, .08), y: y0 + .5 + r * .55, z: -Math.cos(a) * R + rnd(-.08, .08), a: -a, p: Math.random(), s: rnd(.82, 1.12), c: coat[(i * 5 + r) % 4] }); }
    this.crowdG = kinds.map((g, k) => { const L = list[k], m = new T.InstancedMesh(g, CP.vtoon(), L.length), ink = new T.InstancedMesh(g, CP.ink(.018), L.length); m.instanceMatrix.setUsage(T.DynamicDrawUsage); ink.instanceMatrix = m.instanceMatrix; L.forEach((o, i) => m.setColorAt(i, C(o.c).lerp(C(cols[i % 4]), .45).multiplyScalar(1.15))); m.frustumCulled = ink.frustumCulled = false; G.add(m, ink); return { m, L }; }); this.crowdD = new T.Object3D();
  }
  crowdFrame(beat, t) {
    if (!this.crowdG || this.frameN % 2) return; const D = this.crowdD, lv = .25 + this.acc * .75, h = this.hype;
    for (const { m, L } of this.crowdG) { L.forEach((o, i) => { const f = (beat + o.p * .22) % 1, j = Math.abs(Math.sin(f * Math.PI)); D.position.set(o.x, o.y + j * .07 * lv + Math.abs(Math.sin(t * 9 + o.p * 6)) * h * .38, o.z); D.rotation.set(0, o.a + Math.sin(beat * Math.PI / 2 + o.p) * .12, Math.sin((beat + (o.p > .5 ? 1 : 0)) * Math.PI) * .09 * lv); D.scale.set(o.s, o.s * (1 + (j - .5) * .08), o.s); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; }
  }
  // Beaten rivals who now travel with you, playing from the edge of the stage.
  setFriends(ids) {
    for (const f of this.friends) this.scene.remove(f.g); this.friends = ids.map((sp, i) => { const g = CP.bake(sp), n = ids.length, s = i % 2 ? 1 : -1, a = s * (n > 2 ? 1.02 + (i >> 1) * .36 : 1.05); g.position.set(Math.sin(a) * 4.5, 0, -Math.cos(a) * 4.5 + .4); g.rotation.y = Math.atan2(-g.position.x, 3.4 - g.position.z); this.scene.add(g); return { g, p: i * .5 }; });
  }
  arena_rest(P, G) {
    CP.mesh(new T.CircleGeometry(90, 48), toon('#f4f0e8'), G, [0, -1.3, 0], { rot: [-Math.PI / 2, 0, 0], ink: 0 });
    // Colossal notation standing in white space: colour comes back to it as you play.
    const note = (tail) => CP.merge([[new T.SphereGeometry(.62, 16, 10), '#ffffff', [0, 0, 0], [0, 0, .45], [1.25, .82, .5]], [new T.CylinderGeometry(.075, .075, 3.4, 7), '#ffffff', [.68, 1.75, 0]], ...(tail ? [[new T.CapsuleGeometry(.1, 1.1, 4, 7), '#ffffff', [1.05, 2.95, 0], [0, 0, .75]]] : [])]), col = ['#d94a4a', '#e8a63a', '#2f9f86', '#3f6ab0', '#8a4ab0', '#e07aa8'];
    [note(0), note(1)].forEach((g, k) => { const m = this.inst(g, CP.vtoon(), 16, (o, i) => { const a = (i + k * .5) / 16 * 5 - 2.5, r = rnd(11, 30); o.position.set(Math.sin(a) * r, rnd(-1.6, .4) + (r > 18 ? rnd(0, 7) : 0), -Math.cos(a) * r); o.rotation.set(rnd(-.2, .2), -a + rnd(-.5, .5), rnd(-.5, .5)); o.scale.setScalar(rnd(.9, 2.3)); }, G); for (let i = 0; i < 16; i++) m.setColorAt(i, C(col[(i * 5 + k) % 6])); const ik = new T.InstancedMesh(g, CP.ink(.035), 16); ik.instanceMatrix = m.instanceMatrix; G.add(ik); });
    for (let i = 0; i < 5; i++) { const pts = []; for (let j = 0; j <= 40; j++) { const a = (j / 40 - .5) * 4.4; pts.push(V(Math.sin(a) * (17 + Math.sin(a * 3) * 2), 3.4 + i * .55 + Math.sin(a * 2.5 + 1) * 1.6, -Math.cos(a) * 17)); } CP.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 70, .035, 5), '#2a2024', G, [0, 0, 0], { ink: 0 }); }
    const pg = new T.PlaneGeometry(.5, .7, 2, 4); { const q = pg.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, Math.sin(q.getY(i) * 4) * .06); pg.computeVertexNormals(); } const L = Array.from({ length: 46 }, () => ({ a: rnd(0, 6.28), r: rnd(7, 17), y: rnd(-1, 9), s: rnd(.05, .16), k: rnd(.7, 1.6) })), m = new T.InstancedMesh(pg, toon('#fffdf6', { side: T.DoubleSide }), 46), D = new T.Object3D(); m.frustumCulled = false; G.add(m);
    this.anim.push(t => { L.forEach((o, i) => { const a = o.a + t * o.s; D.position.set(Math.sin(a) * o.r, o.y + Math.sin(t * .6 + i) * .5, -Math.cos(a) * o.r); D.rotation.set(t * .5 + i, a, t * .3 * o.k); D.scale.setScalar(o.k); D.updateMatrix(); m.setMatrixAt(i, D.matrix); }); m.instanceMatrix.needsUpdate = true; });
  }

  arena_study(P, G) { this.arena_meadow(P, G, true); }
  arena_meadow(P, G, dawn) {
    CP.mesh(new T.CircleGeometry(70, 48), toon(P.ground), G, [0, -1.1, 0], { rot: [-Math.PI / 2, 0, 0], ink: 0 }); this.hills(G, dawn ? ['#6fa565', '#8fc09a', '#b4d6c4'] : ['#6d9a50', '#c98f58', '#e8a070']);
    // Giant foxgloves: stems hung with bells.
    const bell = new T.LatheGeometry([[.02, 0], [.16, -.06], [.2, -.3], [.3, -.52], [.34, -.56]].map(p => new T.Vector2(...p)), 12), cols = dawn ? ['#f7f0dc', '#e6b65a', '#b48ad0'] : ['#c2356b', '#f0e2c4', '#8f3fa0'];
    for (let i = 0; i < 15; i++) {
      const s = i % 2 ? 1 : -1, a = s * rnd(.32, 1.15), r = rnd(9.5, 17), h = rnd(4, 8), g = new T.Group(); g.position.set(Math.sin(a) * r, -1.1, -Math.cos(a) * r + 1.5); g.rotation.z = rnd(-.08, .08); G.add(g);
      CP.mesh(new T.CylinderGeometry(.05, .11, h, 7), '#3f6e3a', g, [0, h / 2, 0], { ink: 0 }); const m = toon(cols[i % 3], { side: T.DoubleSide });
      for (let j = 0; j < 13; j++) { const y = h * (.36 + j * .048), k = 1.25 - j * .075, b = j * 2.4; CP.mesh(bell, m, g, [Math.sin(b) * .24 * k, y, Math.cos(b) * .24 * k], { rot: [Math.cos(b) * .75, 0, -Math.sin(b) * .75], s: k, ink: .02 }); }
      for (const q of [0, 2.2, 4.2]) CP.mesh(new T.SphereGeometry(1, 10, 6), '#4d8445', g, [Math.sin(q) * .6, .35, Math.cos(q) * .6], { s: [.75, .1, .3], rot: [0, -q + 1.57, .4], ink: 0 });
      this.anim.push(t => { g.rotation.x = Math.sin(t * .8 + i) * .025; });
    }
    // Standing stones cut like organ pipes.
    for (let i = 0; i < 9; i++) { const a = (i - 4) * .27, h = 3.4 - Math.abs(i - 4) * .42; if (Math.abs(i - 4) < 1) continue; const s = CP.mesh(new T.CylinderGeometry(.5, .6, h, 9), dawn ? '#cbbd9d' : '#c7a98a', G, [Math.sin(a) * 9.2, h / 2 - 1.1, -Math.cos(a) * 9.2], { ink: .03 }); CP.mesh(new T.SphereGeometry(.24, 10, 8), '#3c2430', s, [-Math.sin(a) * .42, -h * .18, .42], { s: [1, .75, .5], ink: 0 }); }
    this.inst(new T.ConeGeometry(.07, .6, 4), dawn ? '#8fbf6c' : '#7da850', 420, o => { const a = rnd(-Math.PI, Math.PI), r = rnd(7, 24); o.position.set(Math.sin(a) * r, -.9, Math.cos(a) * r); o.rotation.set(rnd(-.3, .3), rnd(0, 3), rnd(-.3, .3)); o.scale.set(1, rnd(.6, 1.7), 1); }, G);
    this.inst(new T.SphereGeometry(.09, 7, 5), dawn ? '#fff4d0' : '#ffe07a', 130, o => { const a = rnd(-Math.PI, Math.PI), r = rnd(7, 20); o.position.set(Math.sin(a) * r, rnd(-.75, -.4), Math.cos(a) * r); }, G);
  }
  arena_opera(P, G) {
    const wm = this.waterM = new T.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 }, a: { value: C('#0b3d42') }, b: { value: C('#2c8a84') }, m: { value: C('#eafff0') } }, vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: 'varying vec3 w; uniform float t; uniform vec3 a,b,m; void main(){ float r=sin(w.x*1.3+t)+sin(w.z*2.1-t*1.4+w.x*.4)+sin((w.x+w.z)*.7+t*.6); float d=length(w.xz); vec3 c=mix(a,b,smoothstep(4.,46.,d)); c=mix(c,b*1.35,step(1.9,r)*.6); float s=smoothstep(3.4,0.,abs(w.x+w.z*.2+sin(w.z*3.+t*2.)*.8)); c=mix(c,m,s*step(.7,r)*smoothstep(-5.,-24.,w.z)*.75); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' });
    const w = new T.Mesh(new T.CircleGeometry(100, 40), wm); w.rotation.x = -Math.PI / 2; w.position.y = -.9; G.add(w); this.anim.push(t => { wm.uniforms.t.value = t; });
    // Half-sunk proscenium, columns and velvet.
    const stone = '#b9b3a2', gold = '#d9ab55';
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = s * (5.6 + i * 1.5), z = -6.5 - i * 3.4 + (i > 2 ? 3 : 0), h = 8 - i * .8, c = new T.Group(); c.position.set(x, -1.4, z); c.rotation.z = s * -.03 * i; G.add(c); CP.mesh(new T.CylinderGeometry(.5, .6, h, 14), stone, c, [0, h / 2, 0], { ink: .03 }); CP.mesh(new T.CylinderGeometry(.85, .55, .5, 14), gold, c, [0, h, 0], { ink: .03 }); for (const y of [.22, .5, .78]) CP.mesh(new T.TorusGeometry(.56, .07, 6, 18), gold, c, [0, h * y, 0], { rot: [Math.PI / 2, 0, 0], ink: 0 }); }
    const arch = new T.Group(); arch.position.set(0, -1.4, -15); G.add(arch); CP.mesh(new T.TorusGeometry(8.2, .75, 10, 40, Math.PI), stone, arch, [0, 4, 0], { ink: .04 }); CP.mesh(new T.TorusGeometry(7.3, .22, 8, 40, Math.PI), gold, arch, [0, 4, .5], { ink: 0 });
    for (const s of [-1, 1]) CP.mesh(new T.CylinderGeometry(.85, 1, 5, 14), stone, arch, [s * 8.2, 1.6, 0], { ink: .04 }); for (let i = -3; i <= 3; i++) CP.mesh(new T.SphereGeometry(.3, 12, 8), gold, arch, [Math.sin(i * .4) * 8.2, 4 + Math.cos(i * .4) * 8.2, .75], { ink: .02 });
    for (const s of [-1, 1]) { const geo = new T.PlaneGeometry(4.6, 11, 36, 10), p = geo.attributes.position, base = p.array.slice(), q = CP.mesh(geo, toon('#b3203f', { side: T.DoubleSide }), G, [s * 6.4, 4.2, -13.2], { ink: 0 });
      this.anim.push(t => { if (this.frameN % 2) return; for (let i = 0; i < p.count; i++) { const bx = base[i * 3], by = base[i * 3 + 1], k = (5.5 - by) / 11, gather = 1 - .5 * Math.exp(-(((by + .5) / 1.6) ** 2)); p.setX(i, bx * gather + s * (1 - gather) * 1.8); p.setZ(i, Math.sin(bx * 5 + t * .7) * .28 + Math.sin(t + by * .5) * .16 * k); } p.needsUpdate = true; geo.computeVertexNormals(); }); }
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * .34, L = new T.Group(); L.position.set(Math.sin(a) * 12, rnd(6.4, 8.4), -Math.cos(a) * 11); G.add(L); CP.mesh(new T.TorusGeometry(.62, .05, 6, 20), gold, L, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], ink: 0 }); for (let j = 0; j < 6; j++) { const b = j * 1.047; CP.mesh(new T.SphereGeometry(.09, 8, 6), new T.MeshBasicMaterial({ color: '#ffe9ae' }), L, [Math.cos(b) * .62, .14, Math.sin(b) * .62], { ink: 0 }); } this.sprite('#ffdf9a', 2.6, .5, L); this.anim.push(t => { L.rotation.z = Math.sin(t * .7 + i) * .06; }); }
    this.inst(new T.CylinderGeometry(.42, .42, .05, 14, 1, false, .3, 5.7), '#2f8f73', 46, o => { const a = rnd(-Math.PI, Math.PI), r = rnd(7.6, 22); o.position.set(Math.sin(a) * r, -.86, Math.cos(a) * r); o.rotation.y = rnd(0, 6); o.scale.setScalar(rnd(.7, 1.9)); }, G);
  }
  arena_roofs(P, G) {
    const wall = ['#3c4a80', '#4a4378', '#5a4a7c', '#33406e'], roof = ['#d9743f', '#c25a35', '#4fa08c', '#e08a4a'], win = new T.MeshBasicMaterial({ color: '#ffd37a' });
    const prism = (w, h, d) => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return g; };
    for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 9 + ring * 3; i++) {
      const n = 9 + ring * 3, a = (i / (n - 1) - .5) * 2.7 + rnd(-.05, .05), r = 11 + ring * 8 + rnd(-1, 1), w = rnd(2.6, 4), d = rnd(2.6, 4), top = rnd(-1.6, 1.4) + ring * 1.6, g = new T.Group(); g.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r); g.rotation.y = -a + rnd(-.25, .25); G.add(g);
      CP.mesh(new T.BoxGeometry(w, 12, d), wall[i % 4], g, [0, top - 6, 0], { ink: ring ? 0 : .03 }); CP.mesh(prism(w + .5, rnd(1.4, 2.4), d + .5), roof[(i + ring) % 4], g, [0, top, 0], { ink: ring ? 0 : .035 });
      for (const [x, y] of [[-.7, -.9], [.7, -.9], [-.7, -2.3], [.7, -2.3]]) if (Math.random() < .62) CP.mesh(new T.PlaneGeometry(.5, .75), win, g, [x * w * .32, top + y, d / 2 + .03], { ink: 0 });
      if (i % 2) { CP.mesh(new T.BoxGeometry(.4, 1.4, .4), '#7a3d38', g, [w * .28, top + 1.3, -.3], { ink: ring ? 0 : .025 }); CP.mesh(new T.CylinderGeometry(.13, .16, .35, 8), '#d9743f', g, [w * .28, top + 2.1, -.3], { ink: 0 }); }
    }
    // Clock tower off to one side.
    const t = new T.Group(); t.position.set(-9, -3, -21); G.add(t); CP.mesh(new T.BoxGeometry(3.4, 15, 3.4), '#46508c', t, [0, 7.5, 0], { ink: .05 }); CP.mesh(new T.ConeGeometry(3, 5, 4), '#4fa08c', t, [0, 17.4, 0], { rot: [0, Math.PI / 4, 0], ink: .05 }); CP.mesh(new T.CircleGeometry(1.25, 28), new T.MeshBasicMaterial({ color: '#ffe7ad' }), t, [0, 12.6, 1.75], { ink: 0 }); const hand = CP.mesh(new T.BoxGeometry(.12, 1, .05), '#1d2b57', t, [0, 12.6, 1.8], { ink: 0 }); hand.geometry.translate(0, .45, 0); this.anim.push((_, b) => { hand.rotation.z = -Math.floor(b) * Math.PI / 4; });
    // Lantern strings.
    for (const s of [-1, 1]) { const pts = [], A = V(s * 9, 5.6, -10), B = V(s * 2, 4.8, -14.5); for (let i = 0; i <= 14; i++) { const k = i / 14, p = A.clone().lerp(B, k); p.y -= Math.sin(k * Math.PI) * 1.5; pts.push(p); } G.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#1d2b57' }))); pts.forEach((p, i) => { if (i % 2 === 0) { const c = ['#ffcf70', '#ff8a5a', '#8fe0c4'][i / 2 % 3], l = new T.Group(); l.position.copy(p); l.position.y -= .28; G.add(l); CP.mesh(new T.SphereGeometry(.22, 12, 9), new T.MeshBasicMaterial({ color: c }), l, [0, 0, 0], { ink: 0, s: [1, 1.2, 1] }); this.sprite(c, 1.5, .5, l); } }); }
  }
  arena_ash(P, G) {
    CP.mesh(new T.CircleGeometry(80, 48), toon('#33181a'), G, [0, -1.6, 0], { rot: [-Math.PI / 2, 0, 0], ink: 0 });
    // A cathedral organ that rings the hall; pipes flare on the beat.
    const mats = ['#3b2a34', '#4c343a', '#5e3b36'].map(c => toon(c)), hot = this.hot = toon('#a83b22', { emissive: C('#ff4a1c'), emissiveIntensity: .5 });
    const geo = new T.CylinderGeometry(.42, .42, 1, 12);
    for (let row = 0; row < 3; row++) this.inst(geo, mats[row], 40, (o, i) => { const a = (i / 39 - .5) * 3.5, r = 12.5 + row * 2, w = Math.abs(Math.sin(i * .62)); const h = 4.2 + row * 3.4 + w * 4 + (1 - Math.abs(i - 19.5) / 20) * 3; o.position.set(Math.sin(a) * r, h / 2 - 1.6, -Math.cos(a) * r); o.scale.set(1, h, 1); }, G);
    this.inst(new T.BoxGeometry(.5, .16, .14), hot, 40, (o, i) => { const a = (i / 39 - .5) * 3.5, r = 12.06; o.position.set(Math.sin(a) * r, .7 + Math.sin(i * .62) * .35, -Math.cos(a) * r); o.rotation.y = -a; }, G);
    this.anim.push((t, b) => { hot.emissiveIntensity = .5 + 2.2 * Math.exp(-(b - Math.floor(b)) * 4); });
    for (let i = 0; i < 22; i++) { const s = CP.mesh(new T.OctahedronGeometry(rnd(.2, .8), 0), i % 3 ? '#2a1a20' : '#6b2a24', G, [rnd(-13, 13), rnd(2, 9), rnd(-11, -6)], { ink: .03 }), y = s.position.y; if (Math.abs(s.position.x) < 4) s.position.x += Math.sign(s.position.x || 1) * 4; this.anim.push(t => { s.position.y = y + Math.sin(t * .5 + i) * .35; s.rotation.x = t * .12 + i; }); }
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const c = CP.mesh(new T.CylinderGeometry(.09, .12, 1.7, 8), '#c79a4a', G, [s * (4.8 + i * .9), .8 - i * .1, -4.2 + i * 2.1], { ink: .02 }); const f = this.sprite('#ff8a3a', .9, .95, c); f.position.y = 1.1; const f2 = this.sprite('#fff0b0', .4, 1, c); f2.position.y = 1.05; this.anim.push(t => { f.scale.y = .95 + Math.sin(t * 9 + i * 2 + s) * .16; }); }
  }

  sprite(color, size, op, parent, map) { const s = new T.Sprite(new T.SpriteMaterial({ map: map || this.glow, color: C(color), transparent: true, opacity: op, depthWrite: false, blending: map ? T.NormalBlending : T.AdditiveBlending, fog: false })); s.scale.setScalar(size); parent && parent.add(s); return s; }
  glyph(txt, col = '#fff7e2') { const k = txt + col; if (this.glyphs[k]) return this.glyphs[k]; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d'); x.font = `700 ${txt.length > 5 ? 58 : 92}px "Grenze Gotisch", serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.lineJoin = 'round'; x.strokeStyle = 'rgba(30,10,20,.9)'; x.strokeText(txt, 128, 66); x.fillStyle = col; x.fillText(txt, 128, 66); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return this.glyphs[k] = t; }

  buildParticles() {
    const N = this.N = 900, g = new T.BufferGeometry(); this.pp = new Float32Array(N * 3); this.pc = new Float32Array(N * 4); this.ps = new Float32Array(N); this.pv = new Float32Array(N * 3); this.pl = new Float32Array(N); this.pm = new Float32Array(N); this.pg = new Float32Array(N); this.pi = 0;
    g.setAttribute('position', new T.BufferAttribute(this.pp, 3)); g.setAttribute('col', new T.BufferAttribute(this.pc, 4)); g.setAttribute('size', new T.BufferAttribute(this.ps, 1));
    this.pmat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { k: { value: 600 } }, vertexShader: 'attribute vec4 col; attribute float size; uniform float k; varying vec4 c; void main(){ c=col; vec4 p=modelViewMatrix*vec4(position,1.); gl_PointSize=min(90.,size*k/max(.3,-p.z)); gl_Position=projectionMatrix*p; }',
      fragmentShader: 'varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.0,d); a=a*a*.7+smoothstep(.45,.25,d)*.6; gl_FragColor=vec4(c.rgb,c.a*a);\n#include <colorspace_fragment>\n}' });
    const p = new T.Points(g, this.pmat); p.frustumCulled = false; this.scene.add(p); this.pgeo = g; this.mote = { color: '#fff', up: .1 };
  }
  spawn(p, v, col, size, life, grav = 0) { const i = this.pi = (this.pi + 1) % this.N, c = col.isColor ? col : C(col); this.pp.set([p.x, p.y, p.z], i * 3); this.pv.set([v.x, v.y, v.z], i * 3); this.pc.set([c.r, c.g, c.b, 1], i * 4); this.ps[i] = size; this.pl[i] = this.pm[i] = life; this.pg[i] = grav; }
  burst(p, col, n = 24, sp = 2.5, size = .09, life = .8, grav = -2) { const c = C(col); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, z = Math.random() * 2 - 1, r = Math.sqrt(1 - z * z), s = sp * rnd(.35, 1); this.spawn(p, V(Math.cos(a) * r * s, z * s, Math.sin(a) * r * s), c, size * rnd(.5, 1.4), life * rnd(.5, 1.2), grav); } }

  // Five strings of light, one musical staff, running from the player to the rival.
  buildStaff() {
    this.SEG = 22; const n = this.SEG + 1, g = new T.BufferGeometry(); this.sp = new Float32Array(5 * n * 2 * 3); const idx = [], uv = new Float32Array(5 * n * 2 * 2);
    for (let l = 0; l < 5; l++) for (let i = 0; i < n; i++) { const a = (l * n + i) * 2; uv.set([i / this.SEG, 0, i / this.SEG, 1], a * 2); if (i < this.SEG) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute('position', new T.BufferAttribute(this.sp, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    this.staffM = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: C('#fff3cf') }, ph: { value: 0 }, pw: { value: .5 }, fl: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float ph,pw,fl; void main(){ float e=smoothstep(0.,.12,u.x)*smoothstep(1.,.9,u.x); float p=exp(-pow((u.x-ph)*7.,2.)); gl_FragColor=vec4(c,(.34+pw*.3+p*.5+fl*.4)*e);\n#include <colorspace_fragment>\n}' });
    const m = this.staff = new T.Mesh(g, this.staffM); m.frustumCulled = false; this.scene.add(m); this.vib = [0, 0, 0, 0, 0];
  }
  // t runs 0 (player) to 1 (rival); lane runs -1 .. 1 across the staff.
  staffAt(t, lane, out = V()) { const a = this.pHand, b = this.rHand, w = lerp(.62, .3, t); out.lerpVectors(a, b, t); out.y -= Math.sin(t * Math.PI) * .22; out.addScaledVector(this.side, lane * w); return out; }
  updateStaff(t) {
    const n = this.SEG + 1, v = V(), eye = this.cam.position; let k = 0;
    for (let l = 0; l < 5; l++) { this.vib[l] *= .93; for (let i = 0; i < n; i++) { const u = i / this.SEG; this.staffAt(u, (l - 2) / 2, v); v.y += Math.sin(u * 22 + t * 46 + l) * this.vib[l] * .05 * Math.sin(u * Math.PI); const w = .004 + .0022 * v.distanceTo(eye); this.sp[k++] = v.x - this.side.x * w; this.sp[k++] = v.y; this.sp[k++] = v.z - this.side.z * w; this.sp[k++] = v.x + this.side.x * w; this.sp[k++] = v.y; this.sp[k++] = v.z + this.side.z * w; } }
    this.staff.geometry.attributes.position.needsUpdate = true;
  }

  buildOrb() {
    this.orb = new T.Group(); this.scene.add(this.orb);
    this.orbM = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { c: { value: C('#ffd98a') }, t: { value: 0 }, a: { value: 0 } }, vertexShader: 'uniform float t,a; varying vec3 n,e; varying float w; void main(){ float d=sin(position.y*7.+t*5.)*sin(position.x*6.-t*4.)*sin(position.z*8.+t*3.); w=d; vec3 p=position*(1.+d*.16*(.4+a)); vec4 m=modelViewMatrix*vec4(p,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); gl_Position=projectionMatrix*m; }',
      fragmentShader: 'uniform vec3 c; uniform float a; varying vec3 n,e; varying float w; void main(){ float f=1.-abs(dot(n,e)); float b=smoothstep(.1,.35,abs(w)); vec3 k=mix(c*.9,vec3(1.,.97,.88),smoothstep(.55,.05,f)*.75+b*.2); gl_FragColor=vec4(k,.35+f*.65);\n#include <colorspace_fragment>\n}' });
    this.orbCore = new T.Mesh(new T.IcosahedronGeometry(1, 5), this.orbM); this.orb.add(this.orbCore); this.orbGlow = this.sprite('#ffd98a', 3.4, .55, this.orb); this.orbCol = C('#ffd98a'); this.orbTo = C('#ffd98a'); this.orbR = .1; this.orbA = 0;
    this.orbRings = [0, 1].map(i => { const m = new T.Mesh(new T.TorusGeometry(1.35 + i * .22, .018, 6, 60), new T.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: .7 })); this.orb.add(m); return m; });
  }
  buildShields() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), R = 34, w = R * Math.sqrt(3); x.strokeStyle = '#fff'; x.lineWidth = 4;
    for (let r = -1; r < 12; r++) for (let q = -1; q < 11; q++) { const X = q * w + (r % 2 ? w / 2 : 0), Y = r * R * 1.5, d = Math.hypot(X - 256, Y - 256); if (d > 235) continue; x.globalAlpha = .25 + .75 * (d / 235) ** 2; x.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; x.lineTo(X + Math.cos(a) * R * .94, Y + Math.sin(a) * R * .94); } x.closePath(); x.stroke(); x.globalAlpha *= .22; x.fillStyle = '#fff'; x.fill(); }
    const tx = new T.CanvasTexture(c), mk = s => { const m = new T.Mesh(new T.PlaneGeometry(s, s), new T.MeshBasicMaterial({ map: tx, color: '#8fe8d4', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, fog: false })); m.renderOrder = 5; return m; };
    this.shP = mk(3.6); this.shP.position.set(0, .1, -1.7); this.cam.add(this.shP); this.shR = mk(3); this.scene.add(this.shR); this.shOp = { p: 0, r: 0 }; this.shFl = { p: 0, r: 0 };
  }
  // First-person view of your own lute neck and fretting hand.
  buildHands() {
    const h = this.hands = new T.Group(); this.cam.add(h); const n = this.neck = new T.Group(); h.add(n); const m = CP.mesh;
    this.woodM = [CP.toon('#4a2016'), null]; m(new T.BoxGeometry(.085, 1.25, .04), this.woodM[0], n, [0, .35, 0], { ink: .005 }); m(new T.BoxGeometry(.075, 1.25, .01), '#1f0f12', n, [0, .35, .025], { ink: 0 });
    for (let i = 0; i < 9; i++) m(new T.BoxGeometry(.078, .006, .006), '#e8cf94', n, [0, .9 - i * .115 - i * i * .002, .032], { ink: 0 });
    m(new T.BoxGeometry(.11, .24, .035), this.woodM[0], n, [0, 1.06, -.035], { rot: [-.35, 0, 0], ink: .005 }); for (let i = 0; i < 6; i++) m(new T.CylinderGeometry(.011, .015, .06, 7), '#f3e6c8', n, [(i % 2 ? 1 : -1) * .075, .98 + Math.floor(i / 2) * .075, -.03 - Math.floor(i / 2) * .025], { rot: [0, 0, Math.PI / 2], ink: .003 });
    this.lstr = [-2, -1, 0, 1, 2].map(i => m(new T.BoxGeometry(.0032, 1.3, .0032), new T.MeshBasicMaterial({ color: '#fff0c8' }), n, [i * .014, .33, .037], { ink: 0 }));
    const g = this.fret = new T.Group(); n.add(g); g.position.set(0, .5, 0); m(new T.SphereGeometry(.055, 12, 10), '#d9a07a', g, [-.075, -.01, -.02], { s: [.9, 1.25, .8], ink: .005 }); this.fing = [];
    for (let i = 0; i < 4; i++) { const f = new T.Group(); f.position.set(-.055, .05 - i * .031, .012); g.add(f); m(new T.CapsuleGeometry(.0125, .045, 4, 8), '#d9a07a', f, [.024, 0, .024], { rot: [0, .75, Math.PI / 2], ink: .004 }); m(new T.CapsuleGeometry(.0115, .025, 4, 8), '#e6b08a', f, [.056, 0, .034], { rot: [0, -.5, Math.PI / 2], ink: .004 }); this.fing.push(f); }
    m(new T.CylinderGeometry(.06, .1, .34, 14), '#a8323c', g, [-.18, -.15, -.05], { rot: [.25, 0, -.85], ink: .006 }); m(new T.TorusGeometry(.062, .012, 7, 18), '#f3d9a4', g, [-.108, -.075, -.03], { rot: [1.75, .85, 0], ink: .003 });
    this.pluckV = 0; h.visible = false; h.traverse(o => { o.castShadow = o.receiveShadow = false; });
  }

  setRival(species) { if (this.bard) { this.scene.remove(this.bard.g); this.bard = null; } this.bard = CP.makeActor(species); this.scene.add(this.bard.g); this.big = species === 'tacet' ? 1 : 0; this.rTheta = this.rTo = 0; this.bubble && this.scene.remove(this.bubble); this.bubble = null; }

  opening(d) { if (this.calm) return; this.cineT = 1; this.cineD = d; this.cineB = 0; }
  ensemble() { const n = this.friends.length; this.friends.forEach((f, i) => { const s = i % 2 ? 1 : -1, k = 1 + (i >> 1); f.g.position.set(s * k * 1.35, 0, -2.7 - k * .5); f.g.rotation.y = -s * k * .12; f.g.scale.setScalar(.95); }); this.wideShot = n; }
  ko() { this.slow = this.slowTo = .22; this.slowT = .9; this.koT = 3; this.post.punch('#fff3cf', .55, 1); this.hype = 1; }
  setLute(c) { this.woodM[0].color.set(c); }
  // ---- effects called by the game ----
  lane(deg) { return ((deg - 1) % 7) / 3 - 1; }
  noteFly(who, deg, col, big) { const s = this.sprite(col, big ? .5 : .32, 1), h = this.sprite('#ffffff', big ? .24 : .16, 1); this.scene.add(s, h); this.flyers.push({ who, lane: this.lane(deg), t: 0, s, h, col: C(col), d: big ? .5 : .62 }); this.vib[Math.max(0, Math.min(4, Math.round((this.lane(deg) + 1) * 2)))] = 1; if (who === 'p') this.pluckV = 1; if (this.flyers.length > 40) { const o = this.flyers.shift(); this.scene.remove(o.s, o.h); } }
  float(txt, who, col, size = 1.1) { const s = this.sprite('#ffffff', 1, 1, this.scene, this.glyph(txt, col)); s.material.depthTest = false; s.renderOrder = 8; const p = who === 'r' ? this.rHand.clone().add(V((this.fs = -(this.fs || 1)) * rnd(.75, .95), rnd(.35, .75), .2)) : who === 'orb' ? this.orb.position.clone().add(this.portrait ? V(.62, -.05, 0) : V(0, -.42, 0)) : this.pHand.clone().lerp(this.rHand, .3).add(V(rnd(-.3, .3), .6, 0)); s.position.copy(p); this.rings.push({ s, t: 0, d: 1.2, k: 'float', size }); }
  castFx(who, col, power = 1) { if (who === 'p') { this.kick = Math.min(1, this.kick + .5 * power); this.burst(this.staffAt(.1, 0), col, 10 + 14 * power | 0, 1.8, .05, .5, 0); } else { this.bard.do('cast'); this.burst(this.rHand.clone().add(V(0, .2, .2)), col, 14 + 18 * power | 0, 2.2, .1, .7, -.6); } }
  ring(p, col, size = 3, d = .7, flat) { const m = new T.Mesh(this.rgeo || (this.rgeo = new T.RingGeometry(.86, 1, 48)), new T.MeshBasicMaterial({ color: C(col), transparent: true, opacity: .9, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false })); m.userData.o = flat ? .4 : .9; m.position.copy(p); if (flat) m.rotation.x = -Math.PI / 2; else m.quaternion.copy(this.cam.quaternion); this.scene.add(m); this.rings.push({ s: m, t: 0, d, k: 'ring', size }); }
  shot(p) {
    const col = { release: CP.FUNC.T, shadow: '#b06cff', storm: '#6fd6ff', gale: '#d8ffe0', bolt: '#ffb06b', boulder: '#c9b49a' }[p.kind] || '#ffd98a', big = p.kind === 'release' || p.kind === 'storm' ? 1 : .65, g = new T.Group(); this.scene.add(g);
    const core = p.kind === 'boulder' ? CP.mesh(new T.DodecahedronGeometry(.42, 0), '#7a6a62', g, [0, 0, 0], { ink: .03 }) : new T.Mesh(new T.IcosahedronGeometry(.17 * big, 1), new T.MeshBasicMaterial({ color: C(col).lerp(C('#fff'), .45).multiplyScalar(1.9) })); g.add(core); this.sprite(col, 1.7 * big, .9, g); if (p.label) { const l = this.sprite('#fff', 1, 1, g, this.glyph(p.label)); l.scale.set(1.15 * big, .57 * big, 1); l.position.y = .5 * big; l.material.depthTest = false; }
    const from = p.kind === 'release' ? this.orb.position.clone() : p.from === 'p' ? this.staffAt(.06, 0) : this.rHand.clone(); this.shots.set(p.id, { p, g, core, col: C(col), from, side: Math.random() < .5 ? -1 : 1 });
  }
  endShot(id) { const s = this.shots.get(id); if (s) { this.scene.remove(s.g); this.shots.delete(id); } return s; }
  hitFx(who, amount, blocked) {
    const col = blocked ? '#8fe8d4' : '#ff7a4a';
    if (who === 'r') { const p = this.rHand.clone().add(V(0, .1, .3)); this.burst(p, col, 30 + amount * 2 | 0, 3.6, .13, .9, -4); this.ring(p, col, 1.4 + amount * .08, .5); if (amount > 5) { this.post.punch('#ffe9b0', Math.min(.3, amount / 60), Math.min(1, amount / 14)); this.hype = Math.min(1, this.hype + amount / 16); this.shake(Math.min(.5, amount / 40)); } this.bard.do('hit', Math.min(1, .3 + amount / 14)); }
    else { this.shake(Math.min(1, .25 + amount / 16)); this.post.punch('#c01828', Math.min(.32, .08 + amount / 45), Math.min(1, .2 + amount / 14)); const p = this.cam.localToWorld(V(0, .1, -1.6)); this.burst(p, col, 26, 2.2, .05, .6, -2); }
  }
  shake(v) { if (!this.calm) this.shakeV = Math.max(this.shakeV, v); }
  shield(who, v, flash) { this.shOp[who] = v; if (flash) this.shFl[who] = 1; }
  tension(v, func) { this.orbV = v / 100; if (func) this.orbTo = C(CP.FUNC[func]); }
  hop(who, dir) { if (who === 'p') { const d = dir || (this.pTo > 0 ? -1 : 1); this.pTo = Math.max(-.62, Math.min(.62, this.pTo + d * .36)); this.roll = d; } else { const d = this.rTo > 0 ? -1 : 1; this.rTo = Math.max(-.4, Math.min(.4, this.rTo + d * .3)); this.bard.do('hop'); } }

  frame(dt, beat, duel) {
    dt = Math.min(dt, .05); this.fps = lerp(this.fps, 1 / Math.max(dt, .001), .02); this.slow = lerp(this.slow, this.slowTo || 1, 1 - Math.exp(-dt * 6)); if (this.slowT > 0) { this.slowT -= dt; if (this.slowT <= 0) this.slowTo = 1; } dt *= this.slow; const t = this.time = (this.time || 0) + dt, k = x => 1 - Math.exp(-dt * x); this.frameN = (this.frameN || 0) + 1;
    if (this.frameN > 150 && this.fps < 40 && this.auto !== false) this.lower();
    this.hype *= Math.exp(-dt * .9); this.acc = lerp(this.acc, this.accTo || 0, k(1.5)); this.skyM.uniforms.au.value = lerp(this.skyM.uniforms.au.value, this.mode === 'road' ? this.roadAu || 0 : Math.max(0, this.acc - .12) * 1.05, k(1.2)); this.skyM.uniforms.bt.value = Math.exp(-(beat - Math.floor(beat)) * 4);
    if (Math.abs((this.insetTo || 0) - this.inset) > .5) { this.inset = lerp(this.inset, this.insetTo || 0, k(6)); this.applyInset(); }
    const ph = beat - Math.floor(beat);
    this.pTheta = lerp(this.pTheta, this.pTo, k(11)); this.rTheta = lerp(this.rTheta, this.rTo, k(8)); this.roll = lerp(this.roll || 0, 0, k(6)); this.look.x = lerp(this.look.x, this.lookTo.x, k(8)); this.look.y = lerp(this.look.y, this.lookTo.y, k(8));
    const rp = V(Math.sin(this.rTheta) * 2.7, 0, -Math.cos(this.rTheta) * 2.7);
    const c = this.cam;
    this.arenaG.visible = this.mode !== 'road'; if (this.bard) this.bard.g.visible = this.mode !== 'road'; if (this.road) this.road.g.visible = this.mode === 'road'; for (const f of this.friends) f.g.visible = this.mode !== 'road' && !this.hideFriends;
    if (this.mode === 'road') { this.road.frame(dt, beat, t); return this.finish(dt, beat, t, null); }
    if (this.mode === 'menu') { const a = Math.sin(t * .14) * .3, d = (this.portrait ? 5.3 : 4.3) + (this.wideShot ? this.portrait ? 6.5 : 2.6 : 0); c.position.set(rp.x + Math.sin(a) * d + (this.portrait ? 0 : -.9), 1.35 + Math.sin(t * .3) * .08, rp.z + Math.cos(a) * d); c.lookAt(rp.x + (this.portrait ? 0 : -.95), (this.portrait ? 1.0 : 1.42) + this.big * .35, rp.z); }
    else {
      const R = this.portrait ? 4.0 : 3.7, bob = this.calm ? 0 : Math.exp(-ph * 5) * .012; c.position.set(Math.sin(this.pTheta) * R, 1.66 - bob, Math.cos(this.pTheta) * R);
      const s = this.shakeV * .13; c.position.x += (Math.random() - .5) * s; c.position.y += (Math.random() - .5) * s; this.shakeV *= Math.exp(-dt * 6);
      // Opening shot: sweep up from the rival's feet and settle behind your own lute.
      if (this.cineT > 0) { this.cineT = Math.max(0, this.cineT - dt / this.cineD); const e = this.cineT, q = e * e * (3 - 2 * e); c.position.lerp(V(Math.sin(1.1 * q + .5) * 2.3 + rp.x, .55 + (1 - q) * .8, rp.z + 1.9), q); c.lookAt(lerp(rp.x * .7, rp.x, q), lerp(1.62, 1.75 + this.big * .5, q), lerp(rp.z * .7, rp.z, q)); if (this.cineT < .5 && !this.cineB) { this.cineB = 1; this.bard.do('bow'); } }
      else if (this.koT > 0) { this.koT -= dt; const q = 1 - Math.exp(-(3 - this.koT) * 1.4); c.position.lerp(V(rp.x + .8, 1.5, rp.z + 2.4), q * .75); c.lookAt(rp.x * .8, 1.6, rp.z * .85); }
      else c.lookAt(rp.x * .7, 1.62 + this.big * .2, rp.z * .7); c.rotateY(this.look.x + Math.sin(t * .5) * .006); c.rotateX(this.look.y + this.kick * .018 + Math.sin(t * .7) * .004); c.rotateZ(-this.roll * .06 * (this.calm ? 0 : 1)); this.kick *= Math.exp(-dt * 7);
    }
    c.updateMatrixWorld();
    this.pHand = c.position.clone().add(V(0, -.62, 0)).add(V(rp.x - c.position.x, 0, rp.z - c.position.z).normalize().multiplyScalar(.6)); this.rHand = rp.clone().add(V(0, 1.5, .5));
    const f = V(this.rHand.x - this.pHand.x, 0, this.rHand.z - this.pHand.z).normalize(); this.side = V(-f.z, 0, f.x);
    if (this.bard) { this.bard.g.position.copy(rp); if (this.perch) this.bard.g.position.y = this.bard.sp === 'mothling' ? (this.portrait ? -.25 : .1) : this.portrait ? .5 : this.bard.sp === 'cricket' ? .42 : .85; this.bard.g.rotation.y = Math.atan2(c.position.x - rp.x, c.position.z - rp.z) * (this.mode === 'menu' ? .6 : 1); this.bard.update(dt, beat); }
    for (const f of this.friends) { const e = Math.exp(-((beat + f.p) % 1) * 5), y = (this.hype + (this.wideShot ? .35 : 0)) * Math.abs(Math.sin(t * 8 + f.p * 5)) * .25; f.g.position.y = y; f.g.scale.set(1 + e * .02, 1 - e * .035, 1 + e * .02); f.g.rotation.z = Math.sin((beat + f.p) * Math.PI) * .05; }
    this.crowdFrame(beat, t); this.updateStaff(t); this.staff.visible = this.mode !== 'menu'; this.staffM.uniforms.ph.value = duel && duel.spot() === 'r' ? 1 - (beat % 1) : beat % 1; this.staffM.uniforms.pw.value = Math.exp(-ph * 4);
    // Tension orb
    const v = this.orbV || 0; this.orbR = lerp(this.orbR, v > .01 ? .1 + v * .25 : 0, k(9)); this.orbCol.lerp(this.orbTo, k(6)); this.orbP = lerp(this.orbP || 0, this.orbPull || 0, k(4)); this.orb.position.lerpVectors(this.pHand, this.rHand, .56 + this.orbP * .13).setY((this.portrait ? this.perch ? 2.3 : 2.74 : 2.02) + Math.sin(t * 1.3) * .04 + Math.min(0, this.orbP) * .22).addScaledVector(this.side, this.orbP * (this.portrait ? .2 : .3)); if (this.perch) this.orb.position.addScaledVector(this.side, this.portrait ? .42 : 2.1); if (!this.portrait) this.orb.position.addScaledVector(this.side, -1.05); this.orb.visible = this.mode !== 'menu' && this.orbR > .015; this.orb.scale.setScalar(Math.max(.001, this.orbR * (1 + Math.exp(-ph * 5) * .1))); this.orbM.uniforms.c.value.copy(this.orbCol); this.orbM.uniforms.t.value = t * (1 + v * 2); this.orbM.uniforms.a.value = v; this.orbGlow.material.color.copy(this.orbCol); this.orbRings.forEach((r, i) => { r.rotation.set(t * (1 + v) + i * 1.4, t * .7 * (i ? -1 : 1), 0); r.material.opacity = .25 + v * .6; });
    if (v > .3 && this.orb.visible && Math.random() < v) { const a = Math.random() * 6.28, r = this.orbR * 2.6; this.spawn(this.orb.position.clone().add(V(Math.cos(a) * r, rnd(-.3, .3), Math.sin(a) * r)), V(-Math.cos(a) * r * 1.4, 0, -Math.sin(a) * r * 1.4), this.orbCol, .06, .7); }
    // Notes travelling the staff
    for (let i = this.flyers.length; i--;) { const o = this.flyers[i]; o.t += dt / o.d; const u = o.who === 'p' ? .05 + o.t * .95 : 1 - o.t * .95; if (o.t >= 1) { this.scene.remove(o.s, o.h); o.s.material.dispose(); o.h.material.dispose(); this.flyers.splice(i, 1); continue; } this.staffAt(u, o.lane, o.s.position); o.h.position.copy(o.s.position); { const z = (o.s.userData.z = o.s.userData.z || o.s.scale.x) * Math.min(1, .3 + u * 1.3); o.s.scale.setScalar(z); o.h.scale.setScalar(z * .5); } o.s.material.opacity = Math.min(1, (1 - o.t) * 3); if (this.frameN % 3 === 0) this.spawn(o.s.position, V(0, .15, 0), o.col, .045, .35); }
    // Spells in flight, timed to land on the beat
    if (duel) for (const s of this.shots.values()) { const p = s.p, u = Math.max(0, Math.min(1, (beat - p.born) / (p.at - p.born), p.to === 'p' && this.shotCap || 1)), e = u * u * (3 - 2 * u) * .4 + u * u * .6, to = p.to === 'r' ? this.rHand : c.position.clone().lerp(this.rHand, .12).add(V(0, -.12, 0)), q = s.from.clone().lerp(to, e); const arc = Math.sin(e * Math.PI); q.y += arc * (p.kind === 'gale' ? .2 : .55); q.addScaledVector(this.side, arc * s.side * (p.kind === 'shadow' ? 1.3 : p.kind === 'release' ? .15 : .6)); s.g.position.copy(q); s.core.rotation.set(t * 5, t * 7, 0); s.g.scale.setScalar(1 + Math.sin(t * 20) * .06); if (u < (this.shotCap || 1)) for (let i = 0; i < 2; i++) this.spawn(q.clone().add(V(rnd(-.08, .08), rnd(-.08, .08), 0)), V(rnd(-.3, .3), rnd(-.3, .3), rnd(-.3, .3)), s.col, .1, .5); }
    for (let i = this.rings.length; i--;) { const o = this.rings[i]; o.t += dt / o.d; if (o.t >= 1) { this.scene.remove(o.s); o.s.material.dispose(); this.rings.splice(i, 1); continue; } if (o.k === 'ring') { o.s.scale.setScalar(.2 + o.size * (1 - (1 - o.t) ** 3)); o.s.material.opacity = (1 - o.t) * o.s.userData.o; } else { const pop = o.t < .15 ? o.t / .15 : 1; o.s.scale.set(o.size * pop, o.size * .5 * pop, 1); o.s.position.y += dt * .3; o.s.material.opacity = Math.min(1, (1 - o.t) * 2.2); } }
    // Pulse on the stage floor
    if (Math.floor(beat) !== this.beatN) { this.beatN = Math.floor(beat); if (this.mode !== 'menu' && !this.calm) this.ring(V(0, .04, 0), this.beatN % 4 === 0 ? '#ffe6b0' : '#c9a98a', 3.4, .75, true); }
    if (Math.random() < .35) this.spawn(V(rnd(-7, 7), rnd(-.3, 4), rnd(-9, 2)), V(rnd(-.15, .15), this.mote.up * rnd(.6, 1.6), rnd(-.1, .1)), this.mote.color, rnd(.025, .06), rnd(2, 4));
    for (const w of ['p', 'r']) { this.shFl[w] = Math.max(0, this.shFl[w] - dt * 2.4); const m = w === 'p' ? this.shP : this.shR; m.material.opacity = lerp(m.material.opacity, Math.min(.5, this.shOp[w] / 55) * (w === 'p' ? .55 : 1.4) + this.shFl[w] * .6, k(12)); m.visible = m.material.opacity > .01 && this.mode !== 'menu'; m.rotation.z += dt * .1; } this.shR.position.copy(rp).add(V((c.position.x - rp.x) * .16, 1.35, (c.position.z - rp.z) * .16)); { const z = this.shR.rotation.z; this.shR.lookAt(c.position); this.shR.rotateZ(t * .15); }
    this.finish(dt, beat, t, duel);
  }
  lower() {
    this.frameN = 0; this.fps = 60; if (this.dpr > 1.35) { this.dpr = Math.max(1.35, this.dpr - .4); this.resize(); } else if (this.key.castShadow) { this.key.castShadow = false; } else if (this.dpr > 1) { this.dpr = 1; this.resize(); } else if (this.post.on) { this.post.on = false; this.post.free(); } else this.auto = false;
  }
  quality(g) {
    this.auto = g === 'auto'; this.dpr = Math.min(devicePixelRatio || 1, g === 'low' ? 1.25 : 2); this.key.castShadow = g !== 'low'; this.post.on = g !== 'low'; this.frameN = 0; this.resize(); this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  }
  finish(dt, beat, t, duel) {
    const c = this.cam, k = x => 1 - Math.exp(-dt * x);
    if (this.mode === 'road') { this.staff.visible = false; this.orb.visible = false; this.shP.visible = this.shR.visible = false; for (let i = this.rings.length; i--;) { const o = this.rings[i]; o.t += dt / o.d; if (o.t >= 1) { this.scene.remove(o.s); o.s.material.dispose(); this.rings.splice(i, 1); } else if (o.k === 'ring') { o.s.scale.setScalar(.2 + o.size * (1 - (1 - o.t) ** 3)); o.s.material.opacity = (1 - o.t) * o.s.userData.o; } else { o.s.position.y += dt * .3; o.s.scale.set(o.size, o.size * .5, 1); o.s.material.opacity = Math.min(1, (1 - o.t) * 2.2); } } for (let i = this.flyers.length; i--;) { const o = this.flyers[i]; this.scene.remove(o.s, o.h); this.flyers.splice(i, 1); } }
    // Particles
    for (let i = 0; i < this.N; i++) { if (this.pl[i] <= 0) { this.ps[i] = 0; continue; } this.pl[i] -= dt; this.pv[i * 3 + 1] += this.pg[i] * dt; for (let j = 0; j < 3; j++) this.pp[i * 3 + j] += this.pv[i * 3 + j] * dt; this.pc[i * 4 + 3] = Math.max(0, Math.min(1, this.pl[i] / this.pm[i] * 1.6)); }
    this.pgeo.attributes.position.needsUpdate = this.pgeo.attributes.col.needsUpdate = this.pgeo.attributes.size.needsUpdate = true; this.pmat.uniforms.k.value = this.h * this.dpr * .95;
    // Lute neck
    this.hands.visible = (this.mode === 'duel' && !(this.cineT > .25) && !(this.koT > 0)) || (this.mode === 'road' && this.luteOut); this.hands.visible = !!this.hands.visible; this.pluckV *= Math.exp(-dt * 9); const sw = this.calm ? 0 : 1; const hh = Math.tan(c.fov * Math.PI / 360) * .95, hw = hh * c.aspect, low = -hh + (this.inset / this.h) * hh * 1.0;
    this.neck.position.set(-Math.min(hw * .82, .6) + Math.sin(t * .8) * .004 * sw, low - .36 + (this.portrait ? .02 : -.03) - this.kick * .02 * sw, -.95); this.neck.rotation.set(-.42, .3, (this.portrait ? .13 : .3) + this.look.x * .3 + this.roll * .05); this.neck.scale.setScalar(this.portrait ? .62 : .8);
    this.fret.position.y = lerp(this.fret.position.y, .62 - (this.fretAt || 0) * .055, k(14)); this.fing.forEach((g, i) => { g.rotation.y = lerp(g.rotation.y, (this.fretAt || 0) + i & 1 ? -.35 : .1, k(16)); }); this.lstr.forEach((s, i) => { s.position.x = (i - 2) * .014 + Math.sin(t * 120 + i) * this.pluckV * .004; });
    if (this.mode !== 'road') { for (const a of this.anim) a(t, beat); this.key.target.position.set(0, 0, -1); this.key.position.set(-4, 7, 5); }
    this.skyM.uniforms.t.value = t; if (this.mode !== 'menu' && this.arena === 'rest' && this.mode !== 'road') { this.post.satTo = .06; this.post.revTo = -.1 + this.acc * 1.25; } else { this.post.satTo = this.mode === 'road' && this.road.white ? .45 : 1.12; this.post.revTo = -1; }
    this.skyMesh.position.copy(c.position); this.post.render(this.scene, c, dt);
  }
  screen(v) { const p = v.clone().project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, behind: p.z > 1 }; }
};
}
