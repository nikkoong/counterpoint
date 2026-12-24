// Light bloom, colour grading and screen effects. Written small so phones can keep up.
{
const CP = globalThis.CP, T = THREE;
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
CP.Post = class {
  constructor(r) {
    this.r = r; this.on = true; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new T.Scene(); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const m = (fs, un) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: un, vertexShader: VS, fragmentShader: fs });
    // Dual-filter blur: cheap wide glow from a few shrinking copies.
    this.dn = m('varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float th; void main(){ vec3 c=texture2D(t,u).rgb*4.; c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u-vec2(px.x,-px.y)).rgb; c/=8.; if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th+.8,l); c=min(c,vec3(4.)); } gl_FragColor=vec4(c,1.); }', { t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } });
    this.up = m('varying vec2 u; uniform sampler2D t,b; uniform vec2 px; uniform float k; void main(){ vec3 c=texture2D(t,u+vec2(-px.x*2.,0.)).rgb+texture2D(t,u+vec2(px.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,px.y*2.)).rgb+texture2D(t,u-vec2(0.,px.y*2.)).rgb+2.*(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u-vec2(px.x,-px.y)).rgb); gl_FragColor=vec4(texture2D(b,u).rgb+c/12.*k,1.); }', { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: 1 } });
    this.fin = m(`varying vec2 u; uniform sampler2D t,b; uniform float ex,k,sat,vig,ab,time,fl,warm,rev,asp; uniform vec3 fc,vc; uniform vec2 ctr;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2))+time)*43758.5); }
      void main(){ vec2 d=u-.5; float r2=dot(d,d); vec3 c; if(ab>.001){ vec2 o=d*r2*ab; c=vec3(texture2D(t,u+o).r,texture2D(t,u).g,texture2D(t,u-o).b); } else c=texture2D(t,u).rgb;
        c+=texture2D(b,u).rgb*k; vec2 q=(u-ctr)*vec2(asp,1.); float s=mix(sat,1.12,smoothstep(rev,rev-.25,length(q))); float l=dot(c,vec3(.25,.65,.1)); c=mix(vec3(l),c,s); c*=mix(vec3(1.),vec3(1.05,1.,.93),warm); c*=ex; c=mix(c,.72+.28*(1.-exp(-(c-.72)/.42)),step(.72,c)); c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),.22);
        c=mix(c,vc,smoothstep(.22,.95,r2*2.1)*vig); c=mix(c,fc,fl); c+=(h(u*700.)-.5)*.014; gl_FragColor=vec4(max(c,0.),1.);
        #include <colorspace_fragment>
      }`, { t: { value: null }, b: { value: null }, ex: { value: .86 }, k: { value: .8 }, sat: { value: 1.1 }, vig: { value: .5 }, ab: { value: 0 }, time: { value: 0 }, fl: { value: 0 }, fc: { value: new T.Color('#fff') }, vc: { value: new T.Color('#1a0710') }, warm: { value: 1 }, rev: { value: -1 }, ctr: { value: new T.Vector2(.5, .5) }, asp: { value: 1 } });
    this.flash = 0; this.hit = 0; this.sat = 1.1; this.satTo = 1.1; this.rev = -1; this.revTo = -1; this.vig = .45; this.glow = .62;
  }
  resize(w, h) {
    this.free(); const o = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; this.main = new T.WebGLRenderTarget(w, h, { ...o, samples: this.r.capabilities.isWebGL2 ? 4 : 0 }); this.lv = []; let a = w, b = h;
    for (let i = 0; i < 5; i++) { a = Math.max(4, a >> 1); b = Math.max(4, b >> 1); if (i) this.lv.push(new T.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); } this.fin.uniforms.asp.value = w / h;
  }
  free() { if (this.main) { this.main.dispose(); this.lv.forEach(t => t.dispose()); this.main = null; } }
  pass(mat, to) { this.q.material = mat; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  punch(color, a, hit = 0) { this.fin.uniforms.fc.value.set(color); this.flash = Math.max(this.flash, a); this.hit = Math.max(this.hit, hit); }
  render(scene, cam, dt) {
    const k = x => 1 - Math.exp(-dt * x); this.flash *= Math.exp(-dt * 5); this.hit *= Math.exp(-dt * 5); this.sat += (this.satTo - this.sat) * k(1.6); this.rev += (this.revTo - this.rev) * k(1.1);
    if (!this.on) { this.r.setRenderTarget(null); this.r.render(scene, cam); return; }
    if (!this.main) { const v = this.r.getDrawingBufferSize(new T.Vector2()); this.resize(v.x, v.y); }
    const r = this.r; r.setRenderTarget(this.main); r.render(scene, cam); const D = this.dn.uniforms, U = this.up.uniforms, L = this.lv, am = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    let src = this.main; L.forEach((t, i) => { D.t.value = src.texture; D.px.value.set(.75 / src.width, .75 / src.height); if (!i) D.px.value.multiplyScalar(2); D.th.value = i ? 0 : 1.12; this.pass(this.dn, t); src = t; });
    for (let i = L.length - 1; i > 0; i--) { const to = L[i - 1]; U.t.value = src.texture; U.b.value = null; U.px.value.set(.5 / src.width, .5 / src.height); this.tmp = this.tmp || []; const key = i - 1; if (!this.tmp[key] || this.tmp[key].width !== to.width || this.tmp[key].height !== to.height) { this.tmp[key] && this.tmp[key].dispose(); this.tmp[key] = new T.WebGLRenderTarget(to.width, to.height, { type: T.HalfFloatType, depthBuffer: false }); } U.b.value = to.texture; U.k.value = .9; this.pass(this.up, this.tmp[key]); src = this.tmp[key]; }
    const F = this.fin.uniforms; F.t.value = this.main.texture; F.b.value = src.texture; F.k.value = this.glow * .5; F.sat.value = this.sat; F.vig.value = this.vig; F.ab.value = this.hit * .16; F.fl.value = this.flash; F.time.value = (F.time.value + dt) % 10; F.rev.value = this.rev; this.pass(this.fin, null); r.shadowMap.autoUpdate = am;
  }
};
}
