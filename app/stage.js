// The tassel: every thread is one simulated future of the student.
// Down is time. Sideways is money compared with the quoted price, which hangs
// straight like a plumb line. At rest the view is a flat, exact chart; dragging
// turns it so that the groups separate in depth.
import { MAX_TERMS } from '../engine/random.js';

const NODES = MAX_TERMS + 1, SUB = 7, SEGS = MAX_TERMS * SUB;
export const GROUP = ['#0a8a74', '#a80d3a', '#b87a00', '#4a48b5'];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

const VS = `#version 300 es
precision highp float; precision highp sampler2D;
uniform sampler2D D; uniform vec2 R; uniform float px, y0, dy, scale0, scale1, mixv, grow, yaw, width, planned, dim; uniform int mask;
uniform vec3 C[4];
out vec3 col; out float side;
float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
vec2 lim(vec2 a, vec2 b){ return mix(vec2(0.), 2.*a*b/max(abs(a+b),vec2(1e-6))*sign(a+b), step(vec2(1e-9), a*b)); }
vec2 node(int k,int i){ return texelFetch(D, ivec2(k,i),0).xy; }
void main(){
  int i = gl_InstanceID; vec4 inf = texelFetch(D, ivec2(${NODES},i),0);
  float len = mix(inf.x, inf.y, mixv); int cls = int(inf.z+.5); float lost = inf.w;
  float s = float(gl_VertexID/2) / ${SUB}.0; s = min(min(s, len), grow);
  int k = int(floor(min(s, len-1e-4))); float f = s - float(k);
  vec2 a = node(max(k-1,0),i), b = node(k,i), c = node(k+1,i), d = node(min(k+2,int(len+.5)),i);
  vec2 q = vec2(scale0,scale1); a*=q; b*=q; c*=q; d*=q;
  vec2 m0 = k==0 ? (c-b)*.6 : lim(b-a,c-b), m1 = float(k)+1.5>len ? (c-b) : lim(c-b,d-c);
  float f2=f*f, f3=f2*f;
  vec2 p = (2.*f3-3.*f2+1.)*b + (f3-2.*f2+f)*m0 + (-2.*f3+3.*f2)*c + (f3-f2)*m1;
  vec2 v = (6.*f2-6.*f)*b + (3.*f2-4.*f+1.)*m0 + (-6.*f2+6.*f)*c + (3.*f2-2.*f)*m1;
  float x = mix(p.x,p.y,mixv), slope = mix(v.x,v.y,mixv)/dy;
  float r1=h(float(i)+.5), r2=h(float(i)+77.3), r3=h(float(i)+191.7);
  float ang=r1*6.2832, rad=sqrt(r2);
  float body = mix(.55,1.,smoothstep(0.,.8,s)) * (1.-.45*smoothstep(1.2,4.,s));
  float jx = cos(ang)*rad*6.*body, jz = sin(ang)*rad*6.*body;
  float lane = cls==1 ? 84. : cls==2 ? -84. : cls==3 ? 168. : 0.;
  float ev = (cls==1||cls==3) ? lost : planned;
  float z = jz + lane*smoothstep(ev-.3, ev+2.6, s) + (r3-.5)*46.*smoothstep(.6,5.,s);
  float cy=cos(yaw), sy=sin(yaw);
  vec2 pos = vec2(px + (x+jx)*cy + z*sy, y0 + s*dy);
  float depth = z*cy - (x+jx)*sy;
  vec2 t = normalize(vec2(slope*cy,1.)), n = vec2(t.y,-t.x);
  float sd = float(gl_VertexID%2)*2.-1.;
  bool on = (mask>>cls & 1)==1;
  pos += n*sd*width*.5*(on?1.:.0);
  side = sd;
  float A = (cls==1||cls==3) ? step(lost+.02, s) : 0., B = cls>=2 ? step(planned+.02, s) : 0.;
  vec3 base = A>.5 ? (B>.5 ? C[3] : C[1]) : (B>.5 ? C[2] : C[0]);
  // Silk: bright where the strand turns across the light, darker behind and inside the bundle.
  float th = dot(t, normalize(vec2(.55,.83)));
  float spec = pow(max(0.,1.-th*th),6.)*.0 + pow(max(0., 1.-abs(sin((r1+s*.035+slope*.55)*6.2832))),3.);
  float shade = .80 + .34*(r2-.5) + .10*smoothstep(-90.,120.,depth);
  col = base*shade + spec*vec3(.30,.27,.27);
  col = mix(col, vec3(.945,.867,.882), dim);
  gl_Position = vec4(pos.x/R.x*2.-1., 1.-pos.y/R.y*2., -depth/900., 1.);
}`;
const FS = `#version 300 es
precision mediump float; in vec3 col; in float side; out vec4 o;
void main(){ o = vec4(col*(1.-.16*side*side), 1.); }`;
// The binding: a wound cylinder and the cord it hangs from.
const KV = `#version 300 es
uniform vec2 R; uniform vec4 box; out vec2 uv; void main(){ uv=vec2(gl_VertexID%2,gl_VertexID/2); vec2 p=box.xy+uv*box.zw; gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,-.5,1.); }`;
const KF = `#version 300 es
precision highp float; in vec2 uv; uniform vec4 box; uniform float kind; out vec4 o;
void main(){ float x=uv.x*2.-1.; float n=sqrt(max(0.,1.-x*x)); vec3 ink=vec3(.078,.188,.169);
  if(kind<.5){ float w=abs(fract((uv.y*box.w+x*x*3.+x*1.2)/4.2)-.5)*2.; o=vec4(ink*(.55+.9*n)+vec3(.5,.46,.46)*pow(max(0.,n*.9+x*-.42),14.)*(.3+.7*w)-.10*(1.-w),1.); }
  else { float w=abs(fract((uv.y*box.w+x*4.)/9.)-.5)*2.; o=vec4(ink*(.5+.9*n)*(.7+.5*w),1.); } }`;

export class Stage {
  constructor(canvas, over, { onPick, onYaw } = {}) {
    this.canvas = canvas; this.over = over; this.onPick = onPick; this.yaw = 0; this.grow = 0; this.mix = 1; this.mask = 15; this.sets = []; this.pick = null; this.scale = [1, 1];
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gl = !/nogl/.test(location.search) && canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: false });
    if (gl) try { this.init(gl); this.gl = gl; } catch (e) { console.warn('WebGL unavailable, drawing in 2D', e.message); }
    if (!this.gl) this.flat = canvas.getContext('2d');
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(gl); this.sets.forEach(s => this.upload(s)); this.draw(); });
    new ResizeObserver(() => { this.layout(); this.draw(); }).observe(canvas);
  }
  init(gl) {
    const make = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); return p; };
    this.pt = make(VS, FS); this.pk = make(KV, KF); this.vao = gl.createVertexArray();
    const cache = new Map(); this.u = (p, n) => { const k = p === this.pt ? 't' + n : 'k' + n; if (!cache.has(k)) cache.set(k, gl.getUniformLocation(p, n)); return cache.get(k); };
  }
  /** threads: worker output per offer; meta: {quoted, planned} per offer. */
  setData(threads, stats) {
    const old = this.sets, first = !old.length;
    this.sets = threads.map((t, k) => {
      const { quoted, planned } = stats[k], n = t.keep, dev = new Float32Array(n * NODES), prev = old[k], W = NODES + 1;
      for (let i = 0; i < n; i++) for (let s = 1; s < NODES; s++) { const v = t.path[i * NODES + s]; dev[i * NODES + s] = s <= t.len[i] ? v - quoted * Math.min(s, planned) / planned : dev[i * NODES + s - 1]; }
      const tex = new Float32Array(n * W * 4);
      for (let i = 0; i < n; i++) {
        for (let s = 0; s < NODES; s++) { const o = (i * W + s) * 4; tex[o] = prev ? prev.dev[i * NODES + s] : dev[i * NODES + s]; tex[o + 1] = dev[i * NODES + s]; }
        const o = (i * W + NODES) * 4; tex[o] = prev ? prev.len[i] : t.len[i]; tex[o + 1] = t.len[i]; tex[o + 2] = t.cls[i]; tex[o + 3] = t.lost[i];
      }
      const order = Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => t.cost[a] - t.cost[b]), rank = new Uint32Array(n); order.forEach((i, r) => rank[i] = r);
      const set = { ...t, dev, tex, quoted, planned, n, stats: stats[k], order, rank };
      if (this.gl && !this.lost) this.upload(set, prev);
      return set;
    });
    old.slice(threads.length).forEach(s => s.t && this.gl?.deleteTexture(s.t));
    this.prevScale = this.scale[1]; this.layout(); this.scale = [first ? this.scale[1] : this.prevScale, this.scale[1]];
    this.animate(first);
  }
  upload(s, prev) {
    const gl = this.gl; s.t = prev?.t || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, s.t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, NODES + 1, s.n, 0, gl.RGBA, gl.FLOAT, s.tex);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
  }
  animate(first) {
    cancelAnimationFrame(this.raf);
    if (this.still) { this.grow = MAX_TERMS; this.mix = 1; this.draw(); return; }
    const t0 = performance.now(), g0 = first ? 0 : MAX_TERMS, D = first ? 2600 : 650; this.mix = first ? 1 : 0;
    const step = now => {
      const p = Math.min(1, (now - t0) / D), e = 1 - (1 - p) ** 3;
      if (first) this.grow = g0 + (MAX_TERMS - g0) * (p * p * (3 - 2 * p)); else { this.grow = MAX_TERMS; this.mix = e; }
      this.draw(); if (p < 1) this.raf = requestAnimationFrame(step);
    };
    step(t0); this.raf = requestAnimationFrame(step);
  }
  layout() {
    const b = this.canvas.getBoundingClientRect(); this.w = b.width; this.h = b.height; const dpr = Math.min(2, devicePixelRatio || 1);
    if (!this.w) return;
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr); this.dpr = dpr;
    this.top = 70; this.bottom = 62; this.rows = Math.max(1, ...this.sets.map(s => s.stats.last));
    this.dy = (this.h - this.top - this.bottom) / this.rows;
    // One money scale for all offers. Each column is as wide as its own spread needs.
    const small = this.w < 700, L = i => small ? (i ? 24 : 48) : (i ? 64 : 84), Rr = small ? 14 : 36, k = Math.max(1, this.sets.length);
    const ext = this.sets.map(s => { const d = Array.from(s.cost, c => c - s.quoted).sort((a, b) => a - b); return [Math.min(0, d[Math.floor(d.length * .004)]), Math.max(0, d[Math.floor(d.length * .994)])]; });
    this.lo = Math.min(0, ...ext.map(e => e[0])); this.hi = Math.max(1e-9, ...ext.map(e => e[1]));
    const need = ext.map(e => e[1] - e[0]), min = this.w * [1, .36, .25][k - 1];
    const least = need.map((_, i) => small ? L(i) + 20 + 7.4 * Math.min(12, this.names?.[i].length ?? 8) : min), crowd = Math.min(1, .82 * this.w / least.reduce((x, y) => x + y, 0));
    const widths = q => need.map((n, i) => Math.max(least[i] * crowd, n * q + (L(i) + Rr) * crowd));
    let a = 0, top = this.w / Math.max(...need, 1e-9);
    for (let i = 0; i < 50; i++) { const m = (a + top) / 2; if (widths(m).reduce((x, y) => x + y, 0) > this.w) top = m; else a = m; }
    const W = widths(a), over = this.w / (W.reduce((x, y) => x + y, 0) || 1); this.cols = W.map(v => v * over); this.left = this.cols.map((_, i) => this.cols.slice(0, i).reduce((x, y) => x + y, 0));
    this.zeros = ext.map((e, i) => this.left[i] + L(i) - e[0] * a); this.scale = [a, a];
  }
  x(k, dev) { return this.zeros[k] + dev * this.scale[1]; }
  y(t) { return this.top + t * this.dy; }
  draw() {
    if (!this.w) return;
    if (this.gl) this.drawGL(); else this.drawFlat();
    this.drawPick();
  }
  drawGL() {
    const gl = this.gl; if (this.lost) return;
    const { u, pt, pk } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clearDepth(1); gl.enable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.bindVertexArray(this.vao); gl.useProgram(pt); gl.uniform2f(u(pt, 'R'), this.w, this.h); gl.uniform3fv(u(pt, 'C'), GROUP.flatMap(rgb));
    const f = (n, v) => gl.uniform1f(u(pt, n), v);
    f('y0', this.top); f('dy', this.dy); f('scale0', this.scale[0]); f('scale1', this.scale[1]); f('mixv', this.mix); f('grow', this.grow); f('yaw', this.yaw); f('width', this.w < 700 ? .9 : 1.15); f('dim', this.pick ? .62 : 0);
    gl.uniform1i(u(pt, 'mask'), this.mask);
    this.sets.forEach((s, k) => {
      gl.bindTexture(gl.TEXTURE_2D, s.t); f('px', this.zeros[k]); f('planned', s.planned);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (SEGS + 1) * 2, s.n);
    });
    gl.disable(gl.DEPTH_TEST); gl.useProgram(pk); gl.uniform2f(u(pk, 'R'), this.w, this.h);
    this.sets.forEach((_, k) => { const x = this.zeros[k];
      for (const [kind, ...b] of [[1, x - 2.5, 14, 5, this.top - 36], [0, x - 8, this.top - 26, 16, 25]]) { gl.uniform4f(u(pk, 'box'), ...b); gl.uniform1f(u(pk, 'kind'), kind); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } });
  }
  drawFlat() {
    const c = this.flat; c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h);
    this.sets.forEach((s, k) => {
      c.globalAlpha = this.pick ? .12 : .42; c.lineWidth = .9;
      for (const g of [0, 2, 3, 1]) { c.strokeStyle = GROUP[g]; c.beginPath();
        for (let i = 0; i < s.n; i += 2) if (this.mask >> s.cls[i] & 1) for (const [a, b, q] of this.parts(k, i)) if (q === g && a < this.grow) this.trace(c, k, i, Math.min(this.grow, b), a);
        c.stroke(); }
      c.globalAlpha = 1; c.fillStyle = '#14302b'; const x = this.zeros[k]; c.fillRect(x - 2, 14, 4, this.top - 36); c.fillRect(x - 8, this.top - 26, 16, 25);
    });
  }
  at(k, i, s) {
    const S = this.sets[k], n = i * NODES, len = S.len[i]; s = Math.min(s, len); const j = Math.floor(Math.min(s, len - 1e-4)), f = s - j, d = S.dev;
    const a = d[n + Math.max(j - 1, 0)], b = d[n + j], c = d[n + j + 1], e = d[n + Math.min(j + 2, len)], lim = (p, q) => p * q > 0 ? 2 * p * q / (p + q) : 0, m0 = j === 0 ? (c - b) * .6 : lim(b - a, c - b), m1 = j + 1.5 > len ? c - b : lim(c - b, e - c);
    return (2 * f ** 3 - 3 * f * f + 1) * b + (f ** 3 - 2 * f * f + f) * m0 + (-2 * f ** 3 + 3 * f * f) * c + (f ** 3 - f * f) * m1;
  }
  /** The part of thread i between two moments. */
  trace(c, k, i, end, from = 0) { c.moveTo(this.x(k, this.at(k, i, from)), this.y(from)); for (let q = Math.floor(from * SUB) + 1; q <= end * SUB; q++) c.lineTo(this.x(k, this.at(k, i, q / SUB)), this.y(q / SUB)); }
  /** A thread changes colour where its future changes: [from, to, group]. */
  parts(k, i) {
    const s = this.sets[k], cut = [...new Set([0, s.lost[i] || 0, s.len[i] > s.planned ? s.planned : 0, s.len[i]])].sort((a, b) => a - b), out = [];
    for (let j = 1; j < cut.length; j++) out.push([cut[j - 1], cut[j], (s.lost[i] && cut[j - 1] >= s.lost[i] ? 1 : 0) + (cut[j - 1] >= s.planned ? 2 : 0)]);
    return out;
  }
  drawPick() {
    const c = this.over.getContext('2d'); if (this.over.width !== this.canvas.width || this.over.height !== this.canvas.height) { this.over.width = this.canvas.width; this.over.height = this.canvas.height; }
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.clearRect(0, 0, this.w, this.h); if (!this.pick || Math.abs(this.yaw) > .01) return;
    this.sets.forEach((s, k) => {
      const i = this.pick.i, main = k === this.pick.k;
      c.lineJoin = c.lineCap = 'round'; c.lineWidth = main ? 7 : 6; c.strokeStyle = '#f1dde1'; c.beginPath(); this.trace(c, k, i, s.len[i]); c.stroke();
      c.lineWidth = main ? 3.5 : 2.5; for (const [a, b, g] of this.parts(k, i)) { c.strokeStyle = GROUP[g]; c.beginPath(); this.trace(c, k, i, b, a); c.stroke(); }
      const dot = (t, fill) => { const x = this.x(k, this.at(k, i, t)), y = this.y(t); c.beginPath(); c.arc(x, y, 5, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 2; c.strokeStyle = '#f1dde1'; c.stroke(); };
      if (s.lost[i]) dot(s.lost[i], GROUP[1]);
      if (s.short[i]) { const x = this.x(k, this.at(k, i, s.short[i])), y = this.y(s.short[i]); c.fillStyle = '#14302b'; c.fillRect(x - 5, y - 5, 10, 10); c.strokeStyle = '#f1dde1'; c.lineWidth = 2; c.strokeRect(x - 6, y - 6, 12, 12); }
      dot(s.len[i], GROUP[s.cls[i]]);
    });
  }
  nearest(px, py) {
    let k = this.sets.length - 1; while (k > 0 && px < this.left[k]) k--; const s = this.sets[k]; if (!s) return null;
    const t = (py - this.top) / this.dy; if (t < .25 || t > this.rows + .3) return null;
    let best = null, bd = 26;
    for (let i = 0; i < s.n; i++) { if (!(this.mask >> s.cls[i] & 1) || s.len[i] < t - .3) continue; const d = Math.abs(this.x(k, this.at(k, i, Math.max(0, t))) - px); if (d < bd) { bd = d; best = { k, i }; } }
    return best;
  }
  select(p) { this.pick = p; this.draw(); this.onPick?.(p); }
  turn(a) { this.yaw = Math.max(-1.25, Math.min(1.25, a)); this.draw(); }
  settle() { if (this.still) return this.turn(0); const a0 = this.yaw, t0 = performance.now(); const f = n => { const p = Math.min(1, (n - t0) / 500); this.turn(a0 * (1 - p) ** 3); if (p < 1) this.sraf = requestAnimationFrame(f); }; cancelAnimationFrame(this.sraf); this.sraf = requestAnimationFrame(f); }
}
