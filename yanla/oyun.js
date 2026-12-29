// zemin yüksekliği: her şey düz çizilir, ekrana basılırken bulunduğu yerin yüksekliği kadar kaldırılır (yalnız Gönen)
globalThis.YUKSEK = (() => {
  const A = new THREE.Vector2(0, 0), B = new THREE.Vector4(0, 0, 1, 1), T = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType); T.needsUpdate = true; for (const q of [A, B, T]) q.clone = () => q;
  const C = THREE.ShaderChunk; C.common += '\n#ifndef YUKS\n#define YUKS\nuniform highp sampler2D uYuk; uniform highp vec4 uYB; uniform highp vec2 uYA;\nhighp float yukH(highp vec2 p) { p = clamp((p - uYB.xy) * uYB.zw - .5, vec2(0.), vec2(textureSize(uYuk, 0)) - 1.001); ivec2 i = ivec2(p); highp vec2 f = p - vec2(i); return mix(mix(texelFetch(uYuk, i, 0).r, texelFetch(uYuk, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(uYuk, i + ivec2(0, 1), 0).r, texelFetch(uYuk, i + ivec2(1, 1), 0).r, f.x), f.y); }\n#endif\n';
  C.project_vertex += `
  if (uYA.x > .5) { highp vec4 yw = vec4(transformed, 1.);
    #ifdef USE_INSTANCING
      yw = instanceMatrix * yw;
    #endif
    yw = modelMatrix * yw; highp float yh = yukH(yw.xz);
    #ifdef USE_INSTANCING
      yh = mix(yh, yukH((modelMatrix * vec4(instanceMatrix[3].xyz, 1.)).xz), smoothstep(.6, 3.4, yw.y));
    #endif
    mvPosition.xyz += viewMatrix[1].xyz * (yh - uYA.y); gl_Position = projectionMatrix * mvPosition; }
`;
  C.envmap_physical_pars_fragment = C.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureCubeUV( envMap, reflectVec, roughness );', '$&\n#ifdef GK_ORT\n envMapColor.rgb = gkYan(reflectVec, envMapColor.rgb, roughness);\n#endif'); // boya ve cam sokağın canlı resmini yansıtır
  const L = THREE.ShaderLib; for (const k of ['basic', 'lambert', 'phong', 'standard', 'physical', 'toon', 'points', 'dashed', 'sprite']) if (L[k]) Object.assign(L[k].uniforms, { uYuk: { value: T }, uYB: { value: B }, uYA: { value: A } });
  if (L.sprite) L.sprite.vertexShader = L.sprite.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'if (uYA.x > .5) mvPosition.xyz += viewMatrix[1].xyz * (yukH(modelMatrix[3].xz) - uYA.y);\n\tgl_Position = projectionMatrix * mvPosition;');
  return { A, B, T, H: () => 0 };
})();
// telefonda doku boyları küçülür; oyun geçen sefer yarıda kapandıysa daha da küçülür
globalThis.TEL = matchMedia('(pointer:coarse)').matches || !!globalThis.TEL_DENE;
globalThis.HAFIF = (() => { try { return TEL && localStorage.getItem('gk_acik') === '1'; } catch (e) { return false; } })();
// ---------- küçük yardımcılar ----------
const TAU = Math.PI * 2, DEG = Math.PI / 180;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
const wrapPi = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };

function makeRng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// değer gürültüsü, 0..1 — per verilirse o periyotta kendini tekrar eder (doku için)
function vnoise(x, y, per) {
  let xi = Math.floor(x), yi = Math.floor(y); const xf = x - xi, yf = y - yi;
  const u = xf * xf * xf * (xf * (xf * 6 - 15) + 10), v = yf * yf * yf * (yf * (yf * 6 - 15) + 10);
  let x1 = xi + 1, y1 = yi + 1;
  if (per) { xi = ((xi % per) + per) % per; yi = ((yi % per) + per) % per; x1 = ((x1 % per) + per) % per; y1 = ((y1 % per) + per) % per; }
  const a = hash2(xi, yi), b = hash2(x1, yi), c = hash2(xi, y1), d = hash2(x1, y1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, oct, per) {
  let s = 0, a = .5, n = 0;
  for (let i = 0; i < oct; i++) { s += a * vnoise(x, y, per); n += a; a *= .5; x *= 2; y *= 2; if (per) per *= 2; }
  return s / n;
}
function ridge(x, y, oct) {
  let s = 0, a = .5, n = 0;
  for (let i = 0; i < oct; i++) { const r = 1 - Math.abs(vnoise(x, y) * 2 - 1); s += a * r * r; n += a; a *= .5; x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; }
  return s / n;
}

// ---------- sonsuz dağ yolu ----------
// ileri = (sin h, cos h), sol = (cos h, -sin h); e: orta çizgiden sola doğru uzaklık
const STEP = 2; let HALF = 5.7, WALL = 6.0, RIB = 11, MU = 1; // harita değiştirir
class Road {
  constructor(seed) {
    this.rng = makeRng(seed); this.a = []; this.base = 0;
    this.cur = { x: 0, z: 0, y: 0, h: 0, k: 0, b: 0, s: 0 };
    this.g = 0; this.gT = 0; this.gLeft = 60;
    this.straight = 90; this.target = 0; this.R = 80; this.side = this.rng() < .5 ? 1 : -1;
    for (let i = 0; i < 40; i++) this.push();
  }
  get end() { return this.base + this.a.length - 1; }
  get(i) { return this.a[clamp(i - this.base, 0, this.a.length - 1)]; }
  push() {
    const c = this.cur, r = this.rng; this.a.push({ ...c });
    if (this.straight > 0) {
      this.straight -= STEP; c.k *= .8;
      if (this.straight <= 0) {
        const hard = clamp(c.s / 5000, 0, 1);
        let mag = lerp(MAP.dn[0], MAP.dn[1], r()) + hard * 16 * r();
        this.side = -this.side;
        if (c.x > 130) this.side = -1; else if (c.x < -130) this.side = 1;
        if (r() < .22) mag *= .45;
        this.target = this.side * mag * DEG;
        const turn = Math.abs(this.target - c.h);
        // keskin dönüşler dar, hafif kıvrımlar geniş
        this.R = lerp(lerp(MAP.R[0], MAP.R[0] * .62, hard * .7), lerp(MAP.R[1], MAP.R[1] * .7, hard), r()) * (turn < .7 ? 1.25 : 1);
        if (c.s < 260) this.R = Math.max(this.R, MAP.R[1] * .85);
      }
    } else {
      const rem = wrapPi(this.target - c.h), km = 1 / this.R, rate = km / 20;
      const stop = c.k * c.k / (2 * rate);
      if (Math.abs(rem) < .012 && Math.abs(c.k) < rate * STEP * 1.5) { c.k = 0; this.straight = lerp(MAP.st[0], MAP.st[1], r()); }
      else {
        const want = Math.abs(rem) <= stop + Math.abs(c.k) * STEP * .5 ? Math.sign(rem) * rate * .6 : Math.sign(rem) * km;
        c.k += clamp(want - c.k, -rate * STEP, rate * STEP);
      }
    }
    if ((this.gLeft -= STEP) <= 0) { this.gLeft = lerp(70, 170, r()); this.gT = (lerp(-.075, .075, r()) - clamp(c.y / 400, -.05, .05)) * MAP.eg; }
    this.g += (this.gT - this.g) * .045;
    c.b += (clamp(-c.k * 3.6, -.055, .055) * (MAP.eg ? 1 : 0) - c.b) * .12;
    c.h += c.k * STEP; c.x += Math.sin(c.h) * STEP; c.z += Math.cos(c.h) * STEP; c.y += this.g * STEP; c.s += STEP;
  }
  ensure(s) { while (this.a[this.a.length - 1].s < s) this.push(); }
  trim(s) { let n = 0; while (this.a[n].s < s) n++; if (n > 60) { this.a.splice(0, n); this.base += n; } }
  // yola izdüşüm; hint: son bilinen sıra numarası
  project(x, z, hint, out, span = 14) {
    let best = 1e9, bi = hint;
    for (let i = Math.max(this.base, hint - span); i <= Math.min(this.end - 1, hint + span); i++) {
      const p = this.get(i), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = i; }
    }
    const p = this.get(bi), al = (x - p.x) * Math.sin(p.h) + (z - p.z) * Math.cos(p.h);
    let i = bi; if (al < 0 && bi > this.base) i = bi - 1;
    const q = this.get(i), n = this.get(i + 1);
    const dx = n.x - q.x, dz = n.z - q.z, L2 = dx * dx + dz * dz || 1, t = clamp(((x - q.x) * dx + (z - q.z) * dz) / L2, 0, 1);
    const cx = q.x + dx * t, cz = q.z + dz * t;
    out.i = bi; out.t = t; out.s = q.s + t * STEP; out.h = q.h + wrapPi(n.h - q.h) * t; out.k = lerp(q.k, n.k, t);
    out.y = lerp(q.y, n.y, t); out.b = lerp(q.b, n.b, t); out.g = (n.y - q.y) / STEP;
    out.cx = cx; out.cz = cz; out.e = (x - cx) * Math.cos(out.h) - (z - cz) * Math.sin(out.h);
    return out;
  }
  // yol yüzeyi yüksekliği (enine eğim + kar yığını)
  static profile(e, s, b) {
    const a = Math.abs(e), n = fbm(s * .45 + (e > 0 ? 50 : 0), a * .9, 3) - .5;
    const up = smooth(HALF, HALF + MAP.bw, a), dn = smooth(HALF + 2.3, RIB, a);
    return e * b * (1 - smooth(HALF + 1.3, HALF + 3.8, a)) - (MAP.eg ? .012 : 0) * a * (1 - up) + up * (MAP.bh + n * MAP.bn) * (1 - dn * .52) + (1 - up) * n * .03;
  }
}

// ---------- haritalar ----------
// half: yolun yarı genişliği · bh/bw: kenardaki kar yığını · mu: tutuş çarpanı · R: viraj yarıçapı aralığı · dn: dönüş açısı aralığı
const HARITA = {
  dag: { ad: 'Dağ Geçidi', half: 8.2, bh: 1.05, bw: 1.7, bn: .95, mu: 1, R: [74, 112], dn: [28, 62], st: [8, 46], eg: 1, hava: [0, 2, 3, 1], ts: 1, tree: 1, rail: .42, stake: 1, chev: 1, pole: 1, cabin: .2, zemin: 'dag', uv: [14, 28] },
  mahalle: { ad: 'Karlı Mahalle', half: 7.8, bh: .42, bw: .8, bn: .5, mu: 1.04, R: [40, 62], dn: [34, 74], st: [34, 92], eg: .8, hava: [4, 3, 1, 0], ts: 1.22, tree: .1, rail: 0, stake: 0, chev: 1, pole: 0, cabin: 0, zemin: 'cadde', uv: [14, 28] },
  gol: { ad: 'Donmuş Göl', half: 18, bh: .9, bw: 2.2, bn: 1.1, mu: .74, R: [62, 100], dn: [40, 80], st: [6, 40], eg: 0, hava: [2, 3, 1, 0], ts: 1.14, tree: 1, rail: 0, stake: 0, chev: 0, pole: 0, cabin: .3, zemin: 'buz', uv: [24, 24], duba: 1 },
  peri: { ad: 'Peri Bacaları', half: 8.6, bh: .8, bw: 1.9, bn: .8, mu: 1, R: [58, 98], dn: [30, 72], st: [8, 40], eg: 1.15, hava: [5, 0, 2, 3], ts: 1.08, tree: .06, rail: .12, stake: 1, chev: 1, pole: 0, cabin: 0, zemin: 'toprak', uv: [14, 28], rock: 1, balon: 1 },
};
let MAP = HARITA.dag, DW = 0;
function setMap(id) { MAP = HARITA[id]; HALF = MAP.half; WALL = HALF + .3; RIB = HALF + 5.3; DW = HALF - 5.7; MU = MAP.mu; }

// ---------- araç dinamiği: 2 aks, birleşik kaymalı lastik, yük transferi, motor + şanzıman ----------
const CARS = {
  boran: { ad: 'Boran', tip: 'Arkadan itiş sedan', m: 1240, Iz: 1750, a: 1.24, b: 1.36, h: .5, T: 265, awd: 0, mu: .74, hp: 190, puan: 0 },
  doruk: { ad: 'Doruk', tip: 'Aile sedanı', m: 1230, Iz: 1760, a: 1.26, b: 1.36, h: .52, T: 262, awd: 0, mu: .75, hp: 150, puan: 0 },
  // awd 1: motor yalnız ön tekerleri çevirir. mr: arka lastik tutuşu
  kiragi: { ad: 'Kırağı', tip: 'Önden çekiş dizel', m: 1210, Iz: 1700, a: 1.18, b: 1.42, h: .52, T: 300, awd: 1, mu: .77, mr: .84, hp: 105, puan: 0 },
  lodos: { ad: 'Lodos', tip: 'Önden çekiş, akan tavan', m: 1290, Iz: 1800, a: 1.24, b: 1.44, h: .49, T: 340, awd: 1, mu: .79, mr: .84, hp: 160, puan: 0, L: 2.2, W: .9 },
  cig: { ad: 'Çığ', tip: 'Tüy gibi üç kapılı', m: 960, Iz: 1080, a: 1.12, b: 1.18, h: .53, T: 235, awd: 1, mu: .78, mr: .84, hp: 95, puan: 0, L: 1.75, W: .85 },
  zemheri: { ad: 'Zemheri', tip: 'Dört çeker çift kabin', m: 1980, Iz: 3500, a: 1.6, b: 1.62, h: .72, T: 560, awd: .3, mu: .79, mr: .96, hp: 205, puan: 0, L: 2.56, W: .97 },
  taksi: { ad: 'Taksi', tip: 'Taksimetre açık', m: 1260, Iz: 1780, a: 1.26, b: 1.36, h: .53, T: 285, awd: 0, mu: .75, hp: 165, puan: 30000 },
  tipi: { ad: 'Tipi', tip: 'Arkadan itiş coupe', m: 1190, Iz: 1560, a: 1.2, b: 1.32, h: .46, T: 360, awd: 0, mu: .77, hp: 290, puan: 60000 },
  dolmus: { ad: 'Dolmuş', tip: 'Arkayı beşleyelim', m: 1900, Iz: 3350, a: 1.5, b: 1.52, h: .78, T: 470, awd: 0, mu: .73, hp: 175, puan: 120000, L: 2.42, W: .95 },
  poyraz: { ad: 'Poyraz', tip: 'Dört çeker kamyonet', m: 1700, Iz: 2650, a: 1.38, b: 1.5, h: .66, T: 480, awd: .32, mu: .8, hp: 240, puan: 180000, L: 2.4, W: .92 },
  ayaz: { ad: 'Ayaz', tip: 'Dört çeker ralli', m: 1290, Iz: 1720, a: 1.23, b: 1.31, h: .5, T: 395, awd: .42, mu: .82, hp: 330, puan: 250000 },
};
Object.assign(CARS, MODEL.arabalar);
const GEARS = [3.35, 2.15, 1.55, 1.18, .93], FINAL = 3.9, RW = .315, IDLE = 900, RED = 7000;
class Physics {
  constructor(spec) { this.c = spec; this.f = { h: 0, e: 0, k: 0, b: 0, g: 0, cx: 0, cz: 0 }; this.reset(0, 0, 0); }
  reset(x, z, h, u = 0) {
    Object.assign(this, { x, z, h, u, v: 0, r: 0, wf: u / RW, wr: u / RW, d: 0, ax: 0, ay: 0, gear: 0, rpm: IDLE, shift: 0, cut: 0, thr: 0, slipR: 0, slipF: 0, hit: 0, scrape: 0, rev: false, side: 0 });
  }
  get speed() { return Math.hypot(this.u, this.v); }
  get beta() { return this.speed < 2 ? 0 : Math.atan2(this.v, Math.abs(this.u)); }
  // inp: {steer -1..1 (sol +), gas, brake, hand, assist}
  step(dt, inp) {
    const n = Math.max(1, Math.round(dt * 480)), q = dt / n; this.hit = 0; this.scrape = 0; this.side = 0;
    for (let i = 0; i < n; i++) this.sub(q, inp);
  }
  tire(vx, vy, w, Fz, mu, out) {
    const D = Math.max(Math.abs(vx), Math.abs(w * RW) * .6, 3.2), sx = (w * RW - vx) / D, sy = -vy / D, s = Math.hypot(sx, sy) + 1e-6;
    // gevşek kar: geniş tepe, kayınca tutuş az düşer
    const F = mu * Fz * Math.sin(1.42 * Math.atan(6.6 * s)); out.x = F * sx / s; out.y = F * sy / s; out.s = s;
  }
  sub(q, I) {
    const c = this.c, L = c.a + c.b, m = c.m, sp = this.speed, cs = Math.cos, sn = Math.sin;
    // --- direksiyon: kaster etkisi tekeri gidiş yönüne çeker, oyuncu ona göre çevirir
    const fwd = this.u > 1.5, al = fwd ? Math.atan2(this.v + c.a * this.r, this.u) : 0;
    const gain = I.assist ? .93 : .62, lim = lerp(.62, I.assist ? .27 : .34, smooth(4, 26, sp));
    const want = clamp(al * gain + I.steer * lim, -.76, .76);
    this.d += clamp(want - this.d, -7.5 * q, 7.5 * q);
    // --- dikey yük
    const dF = m * this.ax * c.h / L, Ff = Math.max(600, m * 9.81 * c.b / L - dF), Fr = Math.max(600, m * 9.81 * c.a / L + dF);
    const TF = Physics.tf, TR = Physics.tr, cd = cs(this.d), sd = sn(this.d), vf = this.v + c.a * this.r, vr = this.v - c.b * this.r;
    const ufw = this.u * cd + vf * sd, vfw = -this.u * sd + vf * cd;
    // el freninde arka yanal tutuş iyice düşer
    this.tire(ufw, vfw, this.wf, Ff, c.mu * MU * 1.04, TF); this.tire(this.u, vr, this.wr, Fr, c.mu * MU * (c.mr || 1), TR);
    this.slipR = Math.hypot(this.wr * RW - this.u, vr); this.slipF = Math.hypot(this.wf * RW - ufw, vfw);
    // --- motor
    this.rev = !I.norev && I.brake > 0 && this.u < .8 && I.gas < .05;
    let thr = this.rev ? 0 : I.gas; const on = c.awd === 1, spin = (on ? this.wf : this.wr) * RW - Math.max(this.u, 0);
    if (I.assist) { const t = 5.5 + this.u * .3; thr *= clamp(1 - (spin - t) / 7, .12, 1); if (Math.abs(this.beta) > .82) thr *= .45; }
    const ratio = GEARS[this.gear] * FINAL, wd = on ? this.wf : this.wr * (1 - c.awd * .5) + this.wf * c.awd * .5;
    const wheelRpm = Math.max(0, wd) * ratio * 9.549, launch = IDLE + thr * 2600;
    const rT = Math.max(wheelRpm, launch * clamp(1 - wheelRpm / 3800, 0, 1) + wheelRpm * clamp(wheelRpm / 3800, 0, 1), IDLE);
    this.rpm += (Math.min(rT, RED + 150) - this.rpm) * Math.min(1, q * (this.shift > 0 ? 14 : 34));
    if (this.cut > 0) this.cut -= q; else if (this.rpm > RED) this.cut = .045;
    if (this.shift > 0) this.shift -= q;
    else {
      const uf = this.u * ratio / RW * 9.549;
      if (this.rpm > 6500 && uf > 4300 && this.gear < 4) { this.gear++; this.shift = .2; }
      else if (this.gear > 0 && this.u * GEARS[this.gear - 1] * FINAL / RW * 9.549 < 4100 && this.rpm < 4600) { this.gear--; this.shift = .14; }
    }
    const x = this.rpm / RED, curve = clamp(.62 + 1.25 * x - .92 * x * x, .3, 1.05);
    let T = (this.cut > 0 || this.shift > .06) ? 0 : thr * c.T * curve * ratio * .9;
    if (thr < .05 && this.u > 3) T -= c.T * .13 * ratio * x; // motor freni
    if (this.rev) T = -c.T * 5.5 * clamp(1 + this.u / 7, 0, 1) * I.brake;
    this.thr = thr;
    const kb = this.rev ? 0 : I.brake, stop = (w, t) => clamp(w * 40, -1, 1) * t;
    const Bf = stop(this.wf, kb * 2300 + 12), Br = stop(this.wr, kb * 1250 + I.hand * 3400 + 12);
    const If = on ? 2.3 + .11 * ratio * ratio * .35 : 2.3, Ir = on || I.hand > .5 ? 3 : 3 + .11 * ratio * ratio * .35;
    const Tr = I.hand > .5 ? 0 : T * (1 - c.awd), Tf = I.hand > .5 && !on ? 0 : T * c.awd;
    const nf = this.wf + (Tf - Bf - TF.x * RW) / If * q, nr = this.wr + (Tr - Br - TR.x * RW) / Ir * q;
    // fren tekeri geri döndürmesin
    this.wf = (kb > 0 && nf * this.wf < 0) ? 0 : nf; this.wr = ((kb > 0 || I.hand > .5) && nr * this.wr < 0) ? 0 : nr;
    // --- gövde kuvvetleri
    let X = TF.x * cd - TF.y * sd + TR.x, Y = TF.x * sd + TF.y * cd + TR.y, M = c.a * (TF.x * sd + TF.y * cd) - c.b * TR.y;
    const air = .42 * sp + 5.5; X -= air * this.u; Y -= (air + 26) * this.v; // yan giderken kar kürer
    const f = this.f, dh = this.h - f.h, gl = -f.g * 9.81 * m, ge = -f.b * 9.81 * m; // yokuş + enine eğim
    X += gl * cs(dh) + ge * sn(dh); Y += -gl * sn(dh) + ge * cs(dh);
    if (I.assist && sp > 5) { // spin önleyici: açı büyüdükçe hafif sönüm
      const b = this.beta, o = smooth(.5, 1.05, Math.abs(b)); M -= (this.r - f.k * this.u * .8) * (Physics.D0 + Physics.D1 * o); M += Math.sign(b) * o * 5200;
    } else M -= this.r * 650;
    // --- kar yığını: dört köşe
    if (f.on !== false) for (let k = 0; k < 4; k++) {
      const hl = c.L || 2.12, hw = c.W || .86, lx = k < 2 ? hl : -hl, ly = k & 1 ? hw : -hw;
      const wx = this.x + sn(this.h) * lx + cs(this.h) * ly, wz = this.z + cs(this.h) * lx - sn(this.h) * ly;
      const al2 = (wx - f.cx) * sn(f.h) + (wz - f.cz) * cs(f.h), e = (wx - f.cx) * cs(f.h) - (wz - f.cz) * sn(f.h) - f.k * al2 * al2 * .5;
      const p = Math.abs(e) - WALL; if (p <= 0) continue;
      const sg = Math.sign(e), cu = this.u - this.r * ly, cv = this.v + this.r * lx; // köşe hızı (gövde)
      const ve = cu * sn(dh) + cv * cs(dh), vs = cu * cs(dh) - cv * sn(dh), out = ve * sg;
      const N = Math.max(0, 42000 * p * (1 + 2.2 * p) + (out > 0 ? 5200 : 900) * out), tf = -Math.sign(vs) * Math.min(Math.abs(vs) * 900, .3 * N + 700 * p);
      if (out > this.hit) this.hit = out; this.scrape = Math.max(this.scrape, Math.min(1, p * 2) * Math.min(1, Math.abs(vs) / 10)); this.side = sg;
      const Fe = -sg * N, fx = Fe * sn(dh) + tf * cs(dh), fy = Fe * cs(dh) - tf * sn(dh);
      X += fx; Y += fy; M += lx * fy - ly * fx;
    }
    const ax = X / m, ay = Y / m;
    this.ax += (ax - this.ax) * Math.min(1, q * 9); this.ay += (ay - this.ay) * Math.min(1, q * 9);
    const du = ax + this.r * this.v, dv = ay - this.r * this.u;
    this.u += du * q; this.v += dv * q; this.r += M / c.Iz * q;
    if (sp < .6 && I.gas < .05 && I.brake < .05) { this.u *= .995; this.v *= .98; this.r *= .98; }
    this.h += this.r * q;
    this.x += (sn(this.h) * this.u + cs(this.h) * this.v) * q; this.z += (cs(this.h) * this.u - sn(this.h) * this.v) * q;
  }
}
// yardım açıkken oyuncunun direksiyonuna hafif yol takibi ekler
function guide(P, road, I) {
  if (P.speed < 5) return I.steer; const f = P.f, n = road.get(f.i + Math.round((7 + P.speed * .72) / STEP)), vd = P.h + Math.atan2(P.v, Math.max(P.u, .5)), er = wrapPi(Math.atan2(n.x - P.x, n.z - P.z) - vd);
  return clamp(I.steer * (1 - Physics.G * .35) + clamp(er * 2, -1, 1) * Physics.G, -1, 1);
}
Physics.D0 = 2000; Physics.D1 = 6000; Physics.G = .5;
Physics.tf = { x: 0, y: 0, s: 0 }; Physics.tr = { x: 0, y: 0, s: 0 };

// ---------- dokular: hepsi açılışta hesaplanır, dışarıdan resim yüklenmez ----------
const NT = 512;
const Tex = {
  noise: null, // Float32 512x512 döşenebilir fbm
  buildNoise() { const a = new Float32Array(NT * NT); for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) a[y * NT + x] = fbm(x / 64, y / 64, 6, 8); let lo = 1, hi = 0; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < a.length; i++) a[i] = (a[i] - lo) / (hi - lo); this.noise = a; },
  n(x, y) { return this.noise[((y & 511) << 9) | (x & 511)]; },
  canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; },
  from(c, srgb, rep = true) {
    const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
  },
  normalFrom(H, w, h, k) {
    const c = this.canvas(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const l = H[y * w + (x + w - 1) % w], r = H[y * w + (x + 1) % w], u = H[((y + h - 1) % h) * w + x], b = H[((y + 1) % h) * w + x];
      const nx = (l - r) * k, ny = (b - u) * k, L = 1 / Math.sqrt(nx * nx + ny * ny + 1), i = (y * w + x) * 4;
      d[i] = (nx * L * .5 + .5) * 255; d[i + 1] = (ny * L * .5 + .5) * 255; d[i + 2] = (L * .5 + .5) * 255; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0); return this.from(c, false);
  },
  noiseTex() {
    const d = new Uint8Array(NT * NT * 4);
    for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) { const i = (y * NT + x) * 4; d[i] = this.n(x, y) * 255; d[i + 1] = this.n(x * 2 + 91, y * 2 + 37) * 255; d[i + 2] = this.n(x * 5 + 13, y * 5 + 71) * 255; d[i + 3] = 255; }
    const t = new THREE.DataTexture(d, NT, NT); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  },
  snowNormal() { // rüzgâr dalgalı toz kar
    const H = new Float32Array(NT * NT);
    for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) {
      const w = this.n(x, y) * 26, r = Math.sin((x * 8 + y * 3) / NT * TAU + w * .55);
      H[y * NT + x] = this.n(x, y) * 1.1 + r * .05 + this.n(x * 4, y * 4) * .22 + this.n(x * 11, y * 11) * .07;
    }
    return this.normalFrom(H, NT, NT, 7);
  },
  road(kind = 'dag') { // 14 m genişlik x 28 m boy: sıkışmış kar, teker izleri, yer yer asfalt
    const W = 1024, Hh = 1024, col = this.canvas(W, Hh), rg = this.canvas(W, Hh), cg = col.getContext('2d'), rc = rg.getContext('2d');
    const ci = cg.createImageData(W, Hh), ri = rc.createImageData(W, Hh), c = ci.data, r = ri.data, H = new Float32Array(W * Hh);
    const lanes = kind === 'cadde' ? [-3.3, -1.8, 1.8, 3.3] : [-3.45, -1.95, 1.95, 3.45], city = kind === 'cadde', soil = kind === 'toprak';
    for (let y = 0; y < Hh; y++) {
      const yy = y >> 1, wob = [0, 1, 2, 3].map(k => (this.n(k * 97 + 11, yy) - .5) * .8 + (this.n(k * 53, yy * 4) - .5) * .14);
      for (let x = 0; x < W; x++) {
        const e = (x / W - .5) * 14, i = y * W + x, j = i * 4, xx = x >> 1;
        let m = 0; for (let k = 0; k < 4; k++) { const q = (e - lanes[k] - wob[k]) / .42; m += Math.exp(-q * q); } m = Math.min(1, m);
        const n1 = this.n(xx, yy), n2 = this.n(xx * 3 + 40, yy), n3 = this.n(x * 3, y * 3), st = this.n(x * 5 + 7, yy >> 1), big = this.n((xx >> 1) + 200, (yy >> 1) + 90);
        const edge = city ? smooth(4.5, 5.3, Math.abs(e)) : smooth(4.7, 5.9, Math.abs(e));
        const pack = clamp(m * (.55 + st * .7) + (1 - edge) * .22 * n2, 0, 1) * (1 - edge);
        const asp = city ? smooth(.5, .74, m * .5 + n2 * .34 + big * .3 - .06) * (1 - edge) * Math.min(1, m * 1.25) : smooth(.72, .86, m * .42 + n2 * .4 + big * .34 - .03) * (1 - edge) * m;
        const n4 = this.n(x * 9 + 5, y * 9); let L = lerp(.93 - n1 * .08 - (n3 - .5) * .08 - (n4 - .5) * .06, .70 - st * .12 + (n3 - .5) * .1 + (n4 - .5) * .08, pack);
        let R = L * .985, G = L * .995, B = Math.min(1, L * 1.025 + pack * .035);
        const dirt = smooth(.6, .9, this.n(xx * 2 + 300, yy) * .7 + m * .3) * .2 * (1 - edge); R *= 1 - dirt * .8; G *= 1 - dirt; B *= 1 - dirt * 1.15;
        const a = (soil ? .5 : .25) + n3 * .1 + st * .05; R = lerp(R, a * 1.02, asp * .82); G = lerp(G, a * (soil ? .84 : 1.04), asp * .82); B = lerp(B, a * (soil ? .66 : 1.12), asp * .82); if (city) { const sl = smooth(.45, .8, n2) * edge * .22; R *= 1 - sl * .9; G *= 1 - sl; B *= 1 - sl * 1.05; }
        c[j] = R * 255; c[j + 1] = G * 255; c[j + 2] = B * 255; c[j + 3] = 255;
        const ro = lerp(lerp(.95, .4 + n3 * .22, pack), city ? .34 : .62, asp); r[j] = 0; r[j + 1] = ro * 255; r[j + 2] = 0; r[j + 3] = 255;
        H[i] = n1 * .8 + n3 * .28 * (1 - pack * .6) + this.n(x * 7, y * 7) * .16 + n4 * .1 - m * .55 + st * .22 * m - asp * .35;
      }
    }
    cg.putImageData(ci, 0, 0); rc.putImageData(ri, 0, 0);
    const o = { map: this.from(col, true), rough: this.from(rg, false), normal: this.normalFrom(H, W, Hh, 3.4) };
    for (const k in o) o[k].wrapS = THREE.ClampToEdgeWrapping; return o;
  },
  ice() { // 24 x 24 m: koyu göl buzu, çatlaklar, rüzgârın yığdığı kar
    const W = 1024, c = this.canvas(W, W), g = c.getContext('2d'), r = makeRng(41), im = g.createImageData(W, W), d = im.data;
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const n1 = this.n(x >> 1, y >> 1), n2 = this.n((x >> 1) * 3 + 70, (y >> 1) * 3), n3 = this.n(x * 3, y * 3), i = (y * W + x) * 4, f = smooth(.35, .85, n1 * .7 + n2 * .35); d[i] = lerp(40, 128, f) + n3 * 14; d[i + 1] = lerp(84, 168, f) + n3 * 14; d[i + 2] = lerp(110, 190, f) + n3 * 12; d[i + 3] = 255; }
    g.putImageData(im, 0, 0); g.lineCap = 'round'; const seg = []; // döşenebilir çatlaklar
    const crack = (x, y, a, L, w) => { let px = x, py = y; for (let t = 0; t < L; t += 14) { a += (r() - .5) * .55; const nx = px + Math.cos(a) * 14, ny = py + Math.sin(a) * 14; seg.push([px, py, nx, ny, w * (1 - t / L * .7)]); px = nx; py = ny; if (w > 1.2 && r() < .07) crack(px, py, a + (r() < .5 ? -1 : 1) * (.6 + r() * .7), L * .35, w * .55); } };
    for (let i = 0; i < 9; i++) crack(r() * W, r() * W, r() * TAU, 380 + r() * 620, 1.6 + r() * 2.2);
    for (const ox of [-W, 0, W]) for (const oy of [-W, 0, W]) for (const [a, b, e, f, w] of seg) { g.strokeStyle = 'rgba(20,52,74,.35)'; g.lineWidth = w * 2.6; g.beginPath(); g.moveTo(a + ox + 2, b + oy + 3); g.lineTo(e + ox + 2, f + oy + 3); g.stroke(); g.strokeStyle = 'rgba(232,246,252,.8)'; g.lineWidth = w; g.beginPath(); g.moveTo(a + ox, b + oy); g.lineTo(e + ox, f + oy); g.stroke(); }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(225,242,250,${.12 + r() * .3})`; g.beginPath(); g.arc(r() * W, r() * W, 1 + r() * 4, 0, TAU); g.fill(); } // hava kabarcıkları
    const b = g.getImageData(0, 0, W, W), e = b.data, rg = this.canvas(W, W), rc = rg.getContext('2d'), ri = rc.createImageData(W, W), q = ri.data, H = new Float32Array(W * W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, n = this.n((x >> 1) + 130, y >> 1) * .62 + this.n(x * 1 + 20, (y >> 1) * 3) * .3 + this.n(x * 4, y * 4) * .12, s = smooth(.53, .68, n), v = 232 - this.n(x * 5, y * 5) * 22; e[i] = lerp(e[i], v, s); e[i + 1] = lerp(e[i + 1], v + 5, s); e[i + 2] = lerp(e[i + 2], v + 14, s); q[i + 1] = lerp(.17 + (e[i] / 255) * .22, .95, s) * 255; q[i + 3] = 255; H[y * W + x] = s * (.8 + n * .7) + this.n(x * 7, y * 7) * .12 * s + this.n(x * 2, y * 2) * .06; }
    g.putImageData(b, 0, 0); rc.putImageData(ri, 0, 0); return { map: this.from(c, true), rough: this.from(rg, false), normal: this.normalFrom(H, W, W, 3) };
  },
  branch(seed) { // üstü kar yüklü ladin dalı; kök altta, uç yukarıda
    const c = this.canvas(256, 256), g = c.getContext('2d'), r = makeRng(seed); g.lineCap = 'round';
    const twig = (x, y, a, L, w) => {
      g.strokeStyle = '#2b2119'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y - Math.sin(a) * L); g.stroke();
      for (let t = .04; t < 1; t += 2.1 / L) for (const s of [-1, 1]) {
        const px = x + Math.cos(a) * L * t, py = y - Math.sin(a) * L * t, b = a + s * (.75 + r() * .4), l = (9 + r() * 5) * (1 - t * .45), v = r();
        g.strokeStyle = `rgb(${22 + v * 26 | 0},${44 + v * 34 | 0},${32 + v * 22 | 0})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l, py - Math.sin(b) * l); g.stroke();
      }
    };
    const tw = []; for (let t = .06; t < .95; t += .068) for (const s of [-1, 1]) { const L = (24 + 92 * Math.pow(1 - t, .75)) * (.82 + r() * .3); tw.push([128, 250 - t * 236, Math.PI / 2 - s * (.95 - t * .35 + r() * .15), L]); }
    for (const t of tw) twig(...t, 2.4); twig(128, 252, Math.PI / 2, 240, 5);
    const clump = (x, y, q) => { const v = 226 + r() * 29 | 0; g.fillStyle = `rgba(${v - 10},${v - 3},255,${.5 + r() * .45})`; g.beginPath(); g.ellipse(x, y, q * (1 + r() * .5), q * (.7 + r() * .4), r() * 3, 0, TAU); g.fill(); };
    for (const [x, y, a, L] of tw) for (let t = .05; t < .93; t += .05) if (r() < .86) clump(x + Math.cos(a) * L * t + (r() - .5) * 7, y - Math.sin(a) * L * t + (r() - .5) * 7, 3.2 + r() * 4.6 * (1 - t * .5));
    for (let t = .02; t < .97; t += .02) if (r() < .85) clump(128 + (r() - .5) * 10, 250 - t * 236, 4 + r() * 5);
    const t = this.from(c, true, false); t.anisotropy = 4; return t;
  },
  puff() {
    const c = this.canvas(128, 128), g = c.getContext('2d'), im = g.createImageData(128, 128), d = im.data;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
      const dx = (x - 63.5) / 64, dy = (y - 63.5) / 64, q = Math.sqrt(dx * dx + dy * dy), n = this.n(x * 3, y * 3), a = smooth(1, .1, q + (n - .5) * .75) * (.45 + n * .7), i = (y * 128 + x) * 4;
      d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = clamp(a, 0, 1) * 255 * smooth(1, .86, q);
    } g.putImageData(im, 0, 0); return this.from(c, false, false);
  },
  glow() { const c = this.canvas(128, 128), g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, '#fff'); q.addColorStop(.12, 'rgba(255,255,255,.7)'); q.addColorStop(.4, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return this.from(c, true, false); },
  track() { // teker izi: ezilmiş orta, kabarık kenar
    const c = this.canvas(64, 128), g = c.getContext('2d'), im = g.createImageData(64, 128), d = im.data;
    for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) {
      const u = Math.abs(x / 63 - .5) * 2, n = this.n(x * 4, y * 4), tread = (Math.sin((y + (x < 32 ? x : 64 - x) * .9) / 128 * TAU * 8) > .15 ? 1 : 0) * smooth(.74, .6, u), berm = smooth(.66, .82, u) * smooth(1, .88, u), i = (y * 64 + x) * 4;
      const v = lerp(150 - tread * 34 + n * 26, 255, berm); d[i] = v * .93; d[i + 1] = v * .97; d[i + 2] = Math.min(255, v * 1.06); d[i + 3] = 255 * clamp(smooth(1, .8, u) * lerp(.62 + tread * .2, .8, berm), 0, 1);
    } g.putImageData(im, 0, 0); const t = this.from(c, true); return t;
  },
  text(w, h, draw, srgb = true) { const c = this.canvas(w, h); draw(c.getContext('2d'), w, h); return this.from(c, srgb, false); },
};

// ---------- dünya: gök, ışık, yol, arazi, ağaçlar, yol kenarı ----------
const U = { // tüm malzemelerin paylaştığı değerler
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uScat: { value: new THREE.Color() }, uTime: { value: 0 }, uNoise: { value: null }, uVeil: { value: .5 }, uSpark: { value: 1 },
  uYag: { value: new THREE.Vector4() }, uKup: { value: null }, uKupK: { value: 0 }, uKab: { value: 0 }, uLm: { value: Array.from({ length: 10 }, () => new THREE.Vector4()) }, uGU: { value: new THREE.Color() }, uGH: { value: new THREE.Color() },
};
// yağmur ve yansıma: uYag = yağış, ıslaklık, birikinti, ekran aynası açık mı · uKup: arabanın çevresinin canlı resmi (gonen.js ekler37)
// bir telefon yeni gölgelendiriciyi derleyemezse oyun kendini eski görüntüyle yeniden açar
const GK_SURUM = '37', GK_SADE = (() => { try { return localStorage.getItem('gk_sade') === GK_SURUM; } catch (e) { return false; } })();
const GK_SU = `
float gkSu(vec2 p) { return smoothstep(.505, .6, texture2D(uNoise, p * .0163 + .17).r * .6 + texture2D(uNoise, p * .061).g * .4); }
vec3 gkSuYon(vec2 p, vec3 n, float su, float uz) { // su yüzeyinin yönü: damla halkaları ve hafif dalga
  n = normalize(mix(n, vec3(0., 1., 0.), max(su, clamp(uz / 60., 0., 1.) * .7)));
  if (uYag.x > .02 && uz < 17.) { vec2 t = vec2(0.); for (int i = 0; i < 2; i++) { vec2 q = p * (1.7 + float(i) * 1.1) + float(i) * 7.3, k = mod(abs(floor(q)), 289.), f = fract(q) - .5; vec3 h = fract(sin(vec3(dot(k, vec2(12.99, 78.23)), dot(k, vec2(39.35, 11.14)), dot(k, vec2(73.16, 52.24)))) * 4375.85); float z = fract(uTime * (.9 + h.x * .5) + h.x * 7.); vec2 d = f - (h.yz - .5) * .45; float r = length(d), w = r - z * .42; t += d / max(r, .001) * sin(w * 55.) * smoothstep(.075, 0., abs(w)) * (1. - z); } n.xz += t * uYag.x * (.04 + su * .17) * smoothstep(17., 5., uz); }
  vec2 dl = vec2(texture2D(uNoise, p * .23 + uTime * .013).r, texture2D(uNoise, p.yx * .21 - uTime * .011).g) - .5; n.xz += dl * (.012 + .03 * (1. - su)) * smoothstep(60., 8., uz); return normalize(n); }`;
const GK_ORT = GK_SADE ? `
#define GK_ORT
uniform float uKab; float gkE = .6, gkP = 1., gkK = 0., gkG = 0.; vec3 gkH = vec3(0.); float gkAc(vec3 c) { return c.g; } vec3 gkYan(vec3 r, vec3 g, float b) { return g; }` : `
#define GK_ORT
uniform vec4 uYag, uLm[10]; uniform samplerCube uKup; uniform float uKupK, uKab; uniform vec3 uGU, uGH;
float gkE = .6, gkP = 1., gkK = 0., gkG = 0.; vec3 gkH = vec3(0.);
float gkAc(vec3 c) { return dot(c, vec3(.3, .59, .11)); }
float gkPar(vec3 n, vec3 h, float u) { return pow(clamp(dot(n, h), 0., 1.), u) * (u + 8.) * .0398; }
vec3 gkYan(vec3 r, vec3 g, float b) { if (uKupK < .01) return g; vec3 k = pow(textureLod(uKup, r, clamp(b, 0., 1.) * 5.).rgb, vec3(2.2)); return mix(g, k * (1. + 2.6 * k * k * k), uKupK); }
vec3 gkKab(vec3 n, vec3 p, vec3 h, float g) { vec3 sx = dFdx(p), sy = dFdy(p), r1 = cross(sy, n), r2 = cross(n, sx); float d = dot(sx, r1); vec3 e = (d < 0. ? -1. : 1.) * ((h.y - h.x) * r1 + (h.z - h.x) * r2) * g * (1. - smoothstep(14., 46., length(p))); return normalize(max(abs(d), 1e-7) * n - e); }` + GK_SU;
const GK_LAMBA = `
#if defined(LAMBERT) || defined(PHONG) || defined(STANDARD)
  if (uLm[0].w > 0.) { float uz = length(vViewPosition); if (uz < 90.) { vec3 yr = cameraPosition + inverseTransformDirection(-vViewPosition, viewMatrix) * uz, lN = inverseTransformDirection(normal, viewMatrix), e = vec3(0.); // sokak lambası: duvara, ağaca, arabaya da vurur
    for (int i = 0; i < 10; i++) { if (uLm[i].w <= 0.) break; vec3 l = uLm[i].xyz - yr; float d2 = dot(l, l); if (d2 > 520.) continue; l /= sqrt(d2); float q = 1. - d2 / 520.; e += vec3(3.1, 1.95, .95) * (uLm[i].w * clamp(dot(lN, l) * .8 + .2, 0., 1.) * smoothstep(-.05, .55, l.y) * q * q * 9. / (4. + d2 * .22)); }
    outgoingLight += diffuseColor.rgb * e * RECIPROCAL_PI; } }
#endif
`;
const GK_ZEMIN = `
#if (defined(LAMBERT) || defined(PHONG)) && NUM_DIR_LIGHTS > 0
  if (uYag.y > .01) { vec3 iN = inverseTransformDirection(normal, viewMatrix); if (iN.y > .35) {
    if (vWP.y > .75 || iN.y < .82) outgoingLight *= 1. - .3 * uYag.y * smoothstep(.35, .9, iN.y); // çatı, tente, duvar üstü
    else { float uz = length(vViewPosition), w = uYag.y * gkP; vec3 V = inverseTransformDirection(-vViewPosition / uz, viewMatrix); vec2 p = vWP.xz; float su = gkSu(p) * uYag.z * smoothstep(.93, .99, iN.y); vec3 n2 = gkSuYon(p, iN, su, uz);
      float pr = mix(.34, .03, su), k = clamp((.025 + .975 * pow(1. - clamp(dot(n2, -V), 0., 1.), 5.)) * mix(.5, 1., su) + su * .05, 0., 1.) * w, us = mix(70., 1100., su);
      float gl = clamp(reflectedLight.directDiffuse.g / max(diffuseColor.g * RECIPROCAL_PI * directionalLights[0].color.g * max(dot(iN, uSun), .02), 1e-4), 0., 1.);
      outgoingLight *= mix(1., mix(gkE, gkE * .62, su), w); vec3 R = reflect(V, n2); vec3 g = pow(mix(uGH, uGU, clamp(R.y * 1.7 + .02, 0., 1.)), vec3(2.2)) * 1.25; outgoingLight = mix(outgoingLight, gkYan(R, g, pr), k);
      outgoingLight += directionalLights[0].color * gl * gkPar(n2, normalize(uSun - V), us) * .02 * w * max(dot(n2, uSun), 0.); vec3 yr = cameraPosition + V * uz;
      for (int i = 0; i < 6; i++) { if (uLm[i].w <= 0.) break; vec3 l = uLm[i].xyz - yr; float d = length(l); l /= d; outgoingLight += vec3(3.1, 1.95, .95) * (uLm[i].w * gkPar(n2, normalize(l - V), us * .55) * w * (.035 + su * .1) * clamp(1. - d / 48., 0., 1.)); }
      gkK = k; } } }
#endif
`;
// gölgelendiriciye ortak ekler: güneşe doğru parlayan sis, kar ışıltısı, yerde sürüklenen toz kar
function patch(mat, kind) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vLP;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vLP = position; vec4 wpI = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wpI = instanceMatrix * wpI;
      #endif
      vWP = (modelMatrix * wpI).xyz;`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vLP; uniform vec3 uSun; uniform vec3 uScat; uniform float uTime, uVeil, uSpark; uniform sampler2D uNoise;' + GK_ORT)
      .replace('#include <fog_fragment>', `
      #ifdef USE_FOG
        float ff = 1. - exp(-pow(vFogDepth * fogDensity * .66, 1.25));
        float sc = pow(max(dot(normalize(vWP - cameraPosition), uSun), 0.), 5.);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, uScat, sc * .75), ff);
      #endif`);
    // en sonda saydamlık kanalına ıslak yerin ne kadar yansıttığı yazılır; ekran aynası (Sinema) bunu okur
    if (!GK_SADE) f = f.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n#ifdef OPAQUE\n if (uYag.w > .5) gl_FragColor.a = gkK > .004 ? .4 * (1. - gkK) : 1.;\n#endif');
    if (kind === 'plain' && !GK_SADE) f = f.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if (gkG > 0. && uKab > 0.) normal = gkKab(normal, -vViewPosition, gkH, gkG * uKab);').replace('#include <opaque_fragment>', GK_LAMBA + GK_ZEMIN + '#include <opaque_fragment>');
    if ((kind === 'leaf' || kind === 'paint') && !GK_SADE) f = f.replace('#include <opaque_fragment>', GK_LAMBA + '#include <opaque_fragment>');
    if (kind === 'balon') f = f.replace('sc * .75), ff);', 'sc * .75), ff * .42);');
    if (kind === 'snow' || kind === 'road') f = f.replace('#include <color_fragment>', `#include <color_fragment>
        float nA = texture2D(uNoise, vWP.xz * .011).r, nB = texture2D(uNoise, vWP.xz * .071).g;
        diffuseColor.rgb *= .9 + nA * .1 + nB * .06;
        float vl = texture2D(uNoise, vWP.xz * vec2(.05, .017) + uTime * vec2(.21, .06)).r * texture2D(uNoise, vWP.xz * vec2(.013, .009) + uTime * vec2(.05, .02)).g;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93, .955, 1.), smoothstep(.27, .52, vl) * uVeil);`)
      .replace('#include <opaque_fragment>', `
        float dc = distance(cameraPosition, vWP); vec3 vv = (cameraPosition - vWP) / dc;
        vec2 gp = vWP.xz * 26., ic = mod(floor(gp), 397.), iq = fract(gp) - .5; float hs = fract(sin(dot(ic, vec2(12.9898, 78.233))) * 43758.5453);
        float rr = clamp(fwidth(gp.x) + fwidth(gp.y), .05, .5) * .55; iq -= (vec2(fract(hs * 57.), fract(hs * 131.)) - .5) * .6;
        float gl = step(.965, hs) * smoothstep(rr, rr * .3, length(iq)) * pow(max(0., sin(hs * 9000. + (vv.x - vv.z) * 17.)), 10.) * (1. - smoothstep(5., 30., dc));
        outgoingLight *= 1. + gl * 2.2 * uSpark;
        #include <opaque_fragment>`);
    if (kind === 'rock') f = f.replace('#include <normal_fragment_maps>', `
        vec2 q = vWP.xz * .11 + vWP.y * vec2(.013, .021), q2 = vec2(vWP.x + vWP.z, vWP.y * 1.6) * .09; float n0 = texture2D(uNoise, q2).r, nx = texture2D(uNoise, q2 + vec2(.008, 0.)).r, ny = texture2D(uNoise, q2 + vec2(0., .008)).r, nz = texture2D(uNoise, q).b;
        normal = normalize(normal - (viewMatrix * vec4((nx - n0) * 5., (ny - n0) * 4., (nx - n0) * 5., 0.)).xyz); vec3 wn = inverseTransformDirection(normal, viewMatrix);
        diffuseColor.rgb *= .78 + n0 * .3 + nz * .12; float sw = smoothstep(.36, .62, wn.y + (n0 - .5) * .7 + (nz - .5) * .25); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .9, .96), sw);`);
    if (kind === 'far') f = f.replace('#include <normal_fragment_maps>', `
        vec2 fp = vWP.xz * .0021; vec2 e1 = vec2(.006, 0.); float h0 = texture2D(uNoise, fp).r, hx = texture2D(uNoise, fp + e1.xy).r, hz = texture2D(uNoise, fp + e1.yx).r;
        vec2 f2 = fp * 4.3; float g0 = texture2D(uNoise, f2).r, gx = texture2D(uNoise, f2 + e1.xy).r, gz = texture2D(uNoise, f2 + e1.yx).r;
        vec2 gr = vec2(hx - h0, hz - h0) * 13. + vec2(gx - g0, gz - g0) * 6.5; normal = normalize(normal - (viewMatrix * vec4(gr.x, 0., gr.y, 0.)).xyz);
        vec3 wn = inverseTransformDirection(normal, viewMatrix); float rk = smoothstep(.25, .5, 1. - wn.y + (g0 - .5) * .5) * smoothstep(110., 260., distance(cameraPosition, vWP));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .19, .235), rk * .85);`);
    if (kind === 'paint') f = f.replace('#include <color_fragment>', `#include <color_fragment>
        float du = texture2D(uNoise, vLP.zy * .55 + vLP.x * .1).r, d2 = texture2D(uNoise, vLP.zy * 2.7).b;
        float dust = smoothstep(.5, .78, (1. - smoothstep(.2, .72, vLP.y)) * .8 + smoothstep(-2., -2.4, vLP.z) * .16 + (du - .5) * .55 + (d2 - .5) * .22);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.70, .745, .80), dust * .78);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .9, clamp(dust * 1.2, 0., 1.));')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - clamp(dust, 0., 1.);');
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'k' + kind; return mat;
}

// geometri birleştirici
class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
  add(g, m, col = [1, 1, 1]) {
    if (!g.attributes.normal) g.computeVertexNormals(); g = m ? g.clone().applyMatrix4(m) : g; const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, C = g.attributes.color;
    for (let i = 0; i < P.count; i++) { this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.u.push(T ? T.getX(i) : 0, T ? T.getY(i) : 0); C ? this.c.push(C.getX(i) * col[0], C.getY(i) * col[1], C.getZ(i) * col[2]) : this.c.push(...col); }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
    return this;
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

// ışık düzenleri — üst: gök tepe, hor: ufuk/sis, sis renkleri ekrana verildiği gibi (sRGB)
const HAVA = [
  { ad: 'Sabah ayazı', top: '#2f6fb8', hor: '#c9dcec', scat: '#fff1dc', sun: '#ffeed6', si: 4.3, el: 21, az: 38, sky: '#8fbdf5', gnd: '#dfe9f6', hi: 1.75, fog: .0031, snow: .16, cloud: .42, star: 0, night: 0, exp: .92, mtn: 1 },
  { ad: 'Tipi', top: '#8496a9', hor: '#c3ced8', scat: '#d6dee6', sun: '#e6eef8', si: 1.1, el: 42, az: 20, sky: '#c4d2e2', gnd: '#dbe4ee', hi: 2.75, fog: .0082, snow: 1, cloud: 1, star: 0, night: .25, exp: .86, mtn: .25 },
  { ad: 'Gün batımı', top: '#304b8c', hor: '#eab3a6', scat: '#ffc48e', sun: '#ffae78', si: 3.9, el: 9, az: -32, sky: '#8498e0', gnd: '#c9bfe0', hi: 1.35, fog: .0036, snow: .12, cloud: .55, star: .12, night: .35, exp: .95, mtn: 1 },
  { ad: 'Dolunay', top: '#060c1e', hor: '#1d2c4c', scat: '#4a6190', sun: '#a9c2ff', si: 1.05, el: 34, az: -48, sky: '#3f5a9c', gnd: '#33466e', hi: .62, fog: .0046, snow: .35, cloud: .3, star: 1, night: 1, exp: 1.05, mtn: .8 },
  { ad: 'Akşamüstü', top: '#15265e', hor: '#8c90c0', scat: '#f0a68c', sun: '#aebcff', si: .95, el: 30, az: -40, sky: '#6780d0', gnd: '#8e86b4', hi: 1.3, fog: .0040, snow: .5, cloud: .5, star: .3, night: .82, exp: 1.02, mtn: .7 },
  { ad: 'Gün doğumu', top: '#4a7cc2', hor: '#f3cba6', scat: '#ffdcb0', sun: '#ffcf9c', si: 4.1, el: 14, az: 34, sky: '#9fbcf2', gnd: '#eadacf', hi: 1.55, fog: .0027, snow: .04, cloud: .38, star: 0, night: .1, exp: .92, mtn: 1 },
];
const srgb = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace); // ekrana doğrudan giden renk

const TILE = 64, TN = 20, NTILE = 54, CH = 32, NCHUNK = 9;
class World {
  constructor(renderer) {
    this.r = renderer; this.scene = new THREE.Scene(); this.scene.fog = new THREE.FogExp2(0xffffff, .003);
    this.tiles = new Map(); this.freeT = []; this.chunks = new Map(); this.freeC = []; this.w = {}; this.tick = 0;
  }
  *build() {
    Tex.buildNoise(); yield .15; U.uNoise.value = Tex.noiseTex(); const sn = Tex.snowNormal(); yield .3; const rt = Tex.road(); yield .55;
    const S = this.scene;
    // ışıklar
    this.sun = new THREE.DirectionalLight(0xffffff, 4); this.sun.castShadow = true; const sc = this.sun.shadow; sc.mapSize.set(2048, 2048); sc.camera.left = sc.camera.bottom = -62; sc.camera.right = sc.camera.top = 62; sc.camera.near = 10; sc.camera.far = 420; sc.bias = -.00012; sc.normalBias = .035;
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.5); S.add(this.sun, this.sun.target, this.hemi);
    this.spot = new THREE.SpotLight(0xffecc8, 0, 130, .5, 1, 1); S.add(this.spot, this.spot.target); // farlar
    this.buildSky();
    // malzemeler
    this.mSnow = patch(new THREE.MeshLambertMaterial({ color: 0xe4eaf3, normalMap: sn, normalScale: new THREE.Vector2(.8, .8) }), 'snow');
    this.roads = {}; this.roadMat = (k, t) => this.roads[k] || (t = t || (k === 'buz' ? Tex.ice() : Tex.road(k)), this.roads[k] = patch(new THREE.MeshStandardMaterial({ map: t.map, roughnessMap: t.rough, roughness: 1, metalness: 0, normalMap: t.normal, normalScale: new THREE.Vector2(.9, .9) }), 'road')); this.mRoad = this.roadMat('dag', rt);
    this.mBank = patch(new THREE.MeshLambertMaterial({ color: 0xe4eaf3, normalMap: sn, normalScale: new THREE.Vector2(1.15, 1.15) }), 'snow');
    this.mVC = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 'plain');
    this.mRail = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'plain');
    // havuzlar
    const N1 = TN + 1, idx = []; for (let y = 0; y < TN; y++) for (let x = 0; x < TN; x++) { const a = y * N1 + x; idx.push(a, a + N1, a + 1, a + 1, a + N1, a + N1 + 1); }
    for (let i = 0; i < NTILE; i++) {
      const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N1 * N1 * n), n)); g.setIndex(idx);
      const m = new THREE.Mesh(g, this.mSnow); m.receiveShadow = true; m.visible = false; S.add(m); this.freeT.push({ m, trees: [], hs: new Float32Array((N1 + 2) * (N1 + 2)) });
    }
    // yol şeridi: orta (yol dokusu) + iki yan kar yığını
    this.edges();
    for (let i = 0; i < NCHUNK; i++) { const o = { road: this.strip(this.E1.length, this.mRoad), l: this.strip(this.E2.length, this.mBank), r: this.strip(this.E2.length, this.mBank, true), rail: null }; o.rail = this.railMesh(); S.add(o.road, o.l, o.r, o.rail); this.freeC.push(o); }
    this.buildFar(); yield .68; this.buildTrees(); yield .82; this.buildProps(); this.decor = new Decor(this); yield .9;
  }
  edges() { this.E1 = [-1, -.81, -.6, -.37, -.14, .14, .37, .6, .81, 1].map(v => v * HALF); this.E2 = [0, .35, .7, 1.1, 1.55, 2, 2.5, 3.2, 4.1, 5.3, 6.5].map(v => v + HALF); }
  setMap(id) {
    setMap(id); this.edges(); this.mRoad = this.roadMat(MAP.zemin); for (const o of [...this.chunks.values(), ...this.freeC]) o.road.material = this.mRoad; for (const g of this.gates) { const k = (HALF + 1.9) / 7.6; g.g.scale.x = k; g.bn.scale.x = g.bk.scale.x = Math.min(1, 1.15 / k); }
    this.decor.select(id);
  }
  strip(n, mat, flip) {
    const g = new THREE.BufferGeometry(), V = (CH + 1) * n; for (const [k, c] of [['position', 3], ['normal', 3], ['uv', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(V * c), c));
    const id = []; for (let y = 0; y < CH; y++) for (let x = 0; x < n - 1; x++) { const a = y * n + x, b = a + n; flip ? id.push(a, a + 1, b, a + 1, b + 1, b) : id.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setIndex(id); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = true; m.visible = false; return m;
  }
  // ---------- gök ----------
  buildSky() {
    const W = 4096, d = new Uint16Array(W * 4); // dağ sırtı profili
    for (let i = 0; i < W; i++) { const a = i / W * TAU, c = Math.cos(a), s = Math.sin(a); const p = (k, o, x) => ridge(c * k + x, s * k + x * .7, o); d[i * 4] = THREE.DataUtils.toHalfFloat(.045 + p(2.1, 6, 31) * .15); d[i * 4 + 1] = THREE.DataUtils.toHalfFloat(.02 + p(3.7, 6, 67) * .095); d[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1); }
    const mt = new THREE.DataTexture(d, W, 1, THREE.RGBAFormat, THREE.HalfFloatType); mt.wrapS = THREE.RepeatWrapping; mt.magFilter = mt.minFilter = THREE.LinearFilter; mt.needsUpdate = true;
    this.skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uSun: U.uSun, uScat: U.uScat, uNoise: U.uNoise, uM: { value: mt }, uTime: U.uTime, uCloud: { value: .5 }, uStar: { value: 0 }, uMtn: { value: 1 }, uNight: { value: 0 }, uLin: { value: 0 }, uBl: { value: 0 } };
    const m = new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform vec3 uTop, uHor, uSunC, uSun, uScat; uniform sampler2D uNoise, uM; uniform float uTime, uCloud, uStar, uMtn, uNight, uLin, uBl;
      float blt(vec2 p, float z) { vec2 q = p * .085 + z; return texture2D(uNoise, q).r * .54 + texture2D(uNoise, q * 2.3 - z * 1.4).g * .27 + texture2D(uNoise, q * 5.1 + z).b * .13 + texture2D(uNoise, q * 11.3 - z).r * .06; }
      vec3 mtn(vec3 c, float az, float y, float h, float k, float haze, vec3 hz){
        float t = clamp((h - y) / max(h, .001), 0., 1.); vec2 uv = vec2(az * k, y * k * .2);
        float a = texture2D(uNoise, uv).r + texture2D(uNoise, uv * 3.1).r * .45, b = texture2D(uNoise, uv + vec2(.012, .006)).r + texture2D(uNoise, uv * 3.1 + vec2(.02, .01)).r * .45;
        float lit = clamp(.42 + (a - b) * 5.5, 0., 1.), rock = smoothstep(.62, .9, a - t * .3) * .5;
        vec3 sn = mix(mix(uTop, vec3(.62, .72, .88), .62 - uNight * .5), mix(uSunC, vec3(1.), .45) * (1. - uNight * .62), lit);
        sn = mix(sn, uTop * .55 + .08 * (1. - uNight), rock);
        return mix(c, mix(sn, hz, clamp(haze + t * t * .6, 0., 1.)), smoothstep(-.0012, .0012, h - y)); }
      void main(){ vec3 d = normalize(vD); float y = d.y, s = max(dot(d, uSun), 0.);
        vec3 hz = mix(uHor, uScat, pow(s, 5.) * .75);
        vec3 c = mix(hz, uTop, 1. - exp(-max(y, 0.) * 3.6));
        vec2 cp = d.xz / (max(y, 0.) + .16); float n = texture2D(uNoise, cp * .11 + uTime * .0012).r * .62 + texture2D(uNoise, cp * .33 - uTime * .0018).g * .38;
        float cl = smoothstep(.74 - uCloud * .42, 1.02 - uCloud * .22, n) * smoothstep(.0, .22, y);
        if (uBl > .5) { vec2 bp = d.xz / (max(y, 0.) + .14), gn = normalize(uSun.xz + 1e-4) * .5; float rz = uTime * .0011, kp = mix(.66, .22, uCloud), b1 = blt(bp, rz), b2 = blt(bp + gn * .55, rz); cl = smoothstep(kp, kp + .3, b1) * smoothstep(0., .2, y);
          float kal = smoothstep(kp, kp + .55, b1), isk = exp(-max(0., b2 - kp + .08) * 3.4), tuy = smoothstep(.45, .85, texture2D(uNoise, bp * vec2(.05, .19) + rz * .6).r) * smoothstep(.05, .4, y) * .3 * (1. - uCloud); vec3 ay = mix(vec3(1.), uSunC, .45) * (1.02 - uNight * .86) + uScat * pow(s, 4.) * .35, ky = mix(uTop, uHor, .55) * mix(.92, .62, uCloud) * (1. - uNight * .25);
          c = mix(c, mix(uHor, ay, .75), tuy); c = mix(c, mix(ky, ay, isk * (1. - kal * .35 * (1. + uCloud))) + uScat * pow(s, 8.) * (1. - kal) * .5 * (1. - uCloud), cl * (.93 - uNight * .4)); }
        else c = mix(c, mix(mix(uHor, vec3(1.), .35 * (1. - uNight)), uScat, .25 + pow(s, 3.) * .6) * (.94 + .1 * n), cl * (.72 - uNight * .35));
        c += uSunC * (pow(s, 24.) * .16 + pow(s, 260.) * .5) * (1. - uCloud * .7); c = mix(c, vec3(1., .985, .95), smoothstep(.99955, .99985, s) * (1. - uCloud * .9 * step(.95, uCloud)));
        if (uStar > .01) { vec3 g = floor(d * 210.); float h = fract(sin(dot(g, vec3(12.99, 78.23, 37.72))) * 43758.55); vec3 q = fract(d * 210.) - .5; c += step(.9965, h) * smoothstep(.42, .0, length(q)) * uStar * (1. - cl) * smoothstep(.05, .3, y) * (.5 + .5 * fract(h * 991.)); }
        float az = atan(d.x, d.z) / 6.2831853; vec4 m = texture2D(uM, vec2(az, .5));
        if (uMtn > .01) { vec3 k = mtn(c, az, y, m.r, 9., .42, hz); k = mtn(k, az + .37, y, m.g, 14., .3, hz); c = mix(c, k, uMtn); }
        c = mix(c, hz, smoothstep(.012, -.02, y));
        if (uLin > .5) { c = pow(max(c, 0.), vec3(2.2)) * (y < 0. ? .8 : 1.15); c += uSunC * smoothstep(.985, .999, s) * 14. * (1. - uCloud * .7) * (1. - uNight * .7); }
        gl_FragColor = vec4(c, 1.); }`,
    });
    U.uGU = this.skyU.uTop; U.uGH = this.skyU.uHor;
    const g = new THREE.SphereGeometry(400, 48, 32); this.sky = new THREE.Mesh(g, m); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.scene.add(this.sky);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(g, m)); this.pm = new THREE.PMREMGenerator(this.r); this.envs = [];
  }
  bakeEnvs() { // arabanın boyasına yansıyan gök
    const cur = this.hv; HAVA.forEach((h, i) => { this.applyHava(h, h, 0); this.skyU.uLin.value = 1; this.envs[i] = this.pm.fromScene(this.envScene, .01, 1, 1000).texture; this.skyU.uLin.value = 0; }); this.hv = cur;
  }
  applyHava(a, b, t) {
    const L = k => lerp(a[k], b[k], t), C = (o, k) => o.copy(srgb(a[k])).lerp(srgb(b[k]), t), Q = (o, k) => o.set(a[k]).lerp(new THREE.Color(b[k]), t);
    C(this.skyU.uTop.value, 'top'); C(this.skyU.uHor.value, 'hor'); C(this.skyU.uSunC.value, 'sun'); C(U.uScat.value, 'scat');
    this.scene.fog.color.set(a.hor).lerp(new THREE.Color(b.hor), t); this.scene.fog.density = L('fog');
    Q(this.sun.color, 'sun'); this.sun.intensity = L('si'); Q(this.hemi.color, 'sky'); Q(this.hemi.groundColor, 'gnd'); this.hemi.intensity = L('hi');
    const el = L('el') * DEG, az = L('az') * DEG; U.uSun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    this.skyU.uCloud.value = L('cloud'); this.skyU.uStar.value = L('star'); this.skyU.uMtn.value = L('mtn'); this.night = this.skyU.uNight.value = L('night'); this.snowAmt = L('snow'); this.exp = L('exp');
    U.uVeil.value = .3 + this.snowAmt * .45; U.uSpark.value = 1 - this.skyU.uCloud.value * .75;
  }
  // ---------- uzak dağlar ----------
  buildFar() {
    const n = 64, cell = 32; this.far = { n, cell, x: 1e9, z: 1e9 }; const g = new THREE.BufferGeometry(), V = (n + 1) ** 2, id = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(V * 2), 2));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = y * (n + 1) + x; id.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } g.setIndex(id);
    this.far.m = new THREE.Mesh(g, patch(new THREE.MeshLambertMaterial({ color: 0xd9e1ec }), 'far')); this.far.m.frustumCulled = false; this.scene.add(this.far.m);
  }
  updateFar(px, pz, ci, force) {
    const F = this.far, c = F.cell; if (!force && Math.hypot(px - F.x, pz - F.z) < 60) return; F.x = px; F.z = pz;
    const n = F.n, x0 = (Math.round(px / c) - n / 2) * c, z0 = (Math.round(pz / c) - n / 2 + 8) * c, P = F.m.geometry.attributes.position, T = F.m.geometry.attributes.uv, S = []; const nq = Math.floor((Math.min(90, ci - this.road.base) + 185) / 10);
    for (let i = Math.max(this.road.base, ci - 90); i <= Math.min(this.road.end, ci + 260); i += 10) S.push(this.road.get(i));
    for (let j = 0, v = 0; j <= n; j++) for (let i = 0; i <= n; i++, v++) {
      const x = x0 + i * c, z = z0 + j * c; let ws = 0, hs = 0, md = 1e9, mn = 1e9; for (let q = 0; q < S.length; q++) { const p = S[q], d = (p.x - x) ** 2 + (p.z - z) ** 2, w = 1 / (d + 400); ws += w * w; hs += w * w * p.y; if (d < md) md = d; if (q <= nq && d < mn) mn = d; }
      const d = Math.sqrt(md) - DW; P.setXYZ(v, x, hs / ws + this.hill(x, z, d) - 4 - (1 - smooth(95, 150, Math.sqrt(mn))) * 26 + ridge(x / 560 + 5, z / 560, 5) * 300 * smooth(140, 820, d), z); T.setXY(v, x / 9, z / 9);
    }
    P.needsUpdate = T.needsUpdate = true; F.m.geometry.computeVertexNormals();
  }
  hill(x, z, d) {
    if (MAP.zemin === 'cadde') return (fbm(x / 170 + 9, z / 170, 3) - .4) * 52 * smooth(36, 130, d) + (MAP.bh * .48 + .02 - .42);
    if (MAP.zemin === 'buz') return (fbm(x / 170 + 3, z / 170, 3) - .32) * 74 * smooth(16, 120, d) + (fbm(x / 34, z / 34 + 40, 3) - .5) * 5 * smooth(11, 34, d);
    if (MAP.rock) return (fbm(x / 160 + 30, z / 160, 3) - .42) * 60 * smooth(12, 100, d) + ridge(x / 58 + 4, z / 58, 2) * 9 * smooth(13, 44, d) + (fbm(x / 20, z / 20, 2) - .5) * 3 * smooth(11, 26, d);
    return (fbm(x / 150 + 9, z / 150, 3) - .47) * 92 * smooth(10, 95, d) + (fbm(x / 34, z / 34 + 40, 3) - .5) * 9 * smooth(11, 34, d);
  }
  // ---------- arazi karesi ----------
  makeTile(o, tx, tz) {
    const N1 = TN + 1, E = N1 + 2, c = TILE / TN, x0 = tx * TILE, z0 = tz * TILE, S = [], R = this.road, mx = x0 + 32, mz = z0 + 32;
    for (let i = R.base; i <= R.end; i++) { const p = R.a[i - R.base]; if (Math.abs(p.x - mx) < 150 && Math.abs(p.z - mz) < 150) S.push(p); }
    if (!S.length) S.push(R.a[R.a.length - 1]);
    const H = o.hs, D = o.ds || (o.ds = new Float32Array(E * E));
    for (let j = 0; j < E; j++) for (let i = 0; i < E; i++) {
      const x = x0 + (i - 1) * c, z = z0 + (j - 1) * c; let ws = 0, hs = 0, md = 1e9;
      for (let q = 0; q < S.length; q++) { const p = S[q], ax = p.x - x, az = p.z - z, d = ax * ax + az * az, w = 1 / (d + 3); ws += w * w; hs += w * w * p.y; if (d < md) md = d; }
      const d = Math.sqrt(md) - DW; D[j * E + i] = d;
      H[j * E + i] = hs / ws + .42 + this.hill(x, z, d) + (fbm(x / 7, z / 7, 2) - .5) * .7 * smooth(12, 18, d) - (1 - smooth(9.6, 11.6, d)) * 1.9;
    }
    const g = o.m.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv; let v = 0;
    for (let j = 1; j <= N1; j++) for (let i = 1; i <= N1; i++, v++) {
      const k = j * E + i, nx = H[k - 1] - H[k + 1], nz = H[k - E] - H[k + E], ny = 2 * c, L = 1 / Math.hypot(nx, ny, nz), x = x0 + (i - 1) * c, z = z0 + (j - 1) * c;
      P.setXYZ(v, x, H[k], z); N.setXYZ(v, nx * L, ny * L, nz * L); T.setXY(v, x / 3.6, z / 3.6);
    }
    P.needsUpdate = N.needsUpdate = T.needsUpdate = true; g.computeBoundingSphere(); o.m.visible = true; o.tx = tx; o.tz = tz;
    // ağaçlar
    const r = makeRng((tx * 73856093) ^ (tz * 19349663) ^ this.seed); o.trees.length = 0; o.cabin = null; const at = (A, x, z) => { const fx = clamp((x - x0) / c, 0, TN - .001) + 1, fz = clamp((z - z0) / c, 0, TN - .001) + 1, i = fx | 0, j = fz | 0, u = fx - i, w = fz - j, k = j * E + i; return lerp(lerp(A[k], A[k + 1], u), lerp(A[k + E], A[k + E + 1], u), w); };
    if (r() < MAP.cabin) for (let t = 0; t < 12; t++) { const x = x0 + r() * TILE, z = z0 + r() * TILE, d = at(D, x, z); if (d > 25 && d < 46) { const h = at(H, x, z), sl = Math.abs(at(H, x + 4, z) - h) + Math.abs(at(H, x, z + 4) - h); if (sl < 1.9) { o.cabin = { x, y: h - .35, z, r: r() * TAU, s: .9 + r() * .25 }; break; } } }
    for (let t = 0; t < 62; t++) {
      const x = x0 + r() * TILE, z = z0 + r() * TILE, d = at(D, x, z), q = r(), s = r(), a = r(); if (d < (MAP.zemin === 'cadde' ? 40 : 14.5) || hash2(t + tx * 31, tz * 17) > MAP.tree) continue;
      const f = fbm(x / 60 + 20, z / 60, 2); if (q > smooth(.3, .6, f) * 1.05 + .1) continue; if (o.cabin && Math.hypot(x - o.cabin.x, z - o.cabin.z) < 10) continue;
      o.trees.push({ x, y: at(H, x, z) - .25, z, s: .62 + s * s * .95, r: a * TAU, k: q < .12 ? 1 : 0 });
    }
    this.decor.tile(o, r, x0, z0, (x, z) => at(H, x, z), (x, z) => at(D, x, z));
  }
  // ---------- yol parçası ----------
  makeChunk(o, ci) {
    const R = this.road, Pn = (m, es, sg, tex) => {
      const g = m.geometry, P = g.attributes.position, N = g.attributes.normal, T = g.attributes.uv, n = es.length; let v = 0;
      const pos = (p, e) => [p.x + Math.cos(p.h) * e, p.y + (tex ? Road.profile(e, p.s, p.b) : (Math.abs(e) > RIB ? Road.profile(sg * RIB, p.s, p.b) - (Math.abs(e) - RIB) * 1.4 : Road.profile(e, p.s, p.b))), p.z - Math.sin(p.h) * e];
      for (let i = 0; i <= CH; i++) { const p = R.get(ci * CH + i), pa = R.get(Math.max(R.base, ci * CH + i - 1)), pb = R.get(ci * CH + i + 1);
        for (let k = 0; k < n; k++, v++) { const e = es[k] * sg, A = pos(p, e); P.setXYZ(v, ...A);
          const L = pos(p, e - .3), Q = pos(p, e + .3), B = pos(pa, e), F = pos(pb, e), ax = Q[0] - L[0], ay = Q[1] - L[1], az = Q[2] - L[2], bx = F[0] - B[0], by = F[1] - B[1], bz = F[2] - B[2];
          let nx = by * az - bz * ay, ny = bz * ax - bx * az, nz = bx * ay - by * ax; const l = 1 / Math.hypot(nx, ny, nz) * (ny < 0 ? -1 : 1); N.setXYZ(v, nx * l, ny * l, nz * l);
          tex ? T.setXY(v, .5 - (MAP.uv[0] === 14 && Math.abs(e) > 4.4 ? Math.sign(e) * (4.4 + (Math.abs(e) - 4.4) * 2.5 / (HALF - 4.4)) : e) / MAP.uv[0], p.s / MAP.uv[1]) : T.setXY(v, e / 3, p.s / 3); } }
      P.needsUpdate = N.needsUpdate = T.needsUpdate = true; g.computeBoundingSphere(); m.visible = true; };
    Pn(o.road, this.E1, 1, true); Pn(o.l, this.E2, 1); Pn(o.r, this.E2, -1); this.fillRail(o.rail, ci); o.ci = ci;
  }
  railMesh() {
    const g = new THREE.BufferGeometry(), V = (CH + 1) * 5 + (CH / 2 + 1) * 8; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(V * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(V * 3), 3));
    const id = []; for (let y = 0; y < CH; y++) for (let x = 0; x < 4; x++) { const a = y * 5 + x, b = a + 5; id.push(a, b, a + 1, a + 1, b, b + 1); } const b0 = (CH + 1) * 5; for (let q = 0; q <= CH / 2; q++) for (let k = 0; k < 4; k++) { const a = b0 + q * 8 + k, n = b0 + q * 8 + (k + 1) % 4; id.push(a, n, a + 4, n, n + 4, a + 4); }
    g.setIndex(id); const m = new THREE.Mesh(g, this.mRail); m.castShadow = true; m.receiveShadow = true; m.visible = false; return m;
  }
  fillRail(m, ci) {
    const r = hash2(ci, this.seed); let k = 0; for (let i = 0; i <= CH; i += 4) k += this.road.get(ci * CH + i).k; m.visible = ci > 0 && r < MAP.rail; if (!m.visible) return;
    const sg = Math.abs(k) > .02 ? -Math.sign(k) : (r < MAP.rail * .5 ? 1 : -1), P = m.geometry.attributes.position, C = m.geometry.attributes.color, prof = [[0, 0], [.05, .09], [0, .17], [.05, .25], [-.03, .33]];
    for (let i = 0; i <= CH; i++) { const p = this.road.get(ci * CH + i), en = Math.min(i, CH - i), dn = en < 3 ? (3 - en) * .28 : 0, y = p.y + 1.5 - dn;
      for (let q = 0; q < 5; q++) { const e = sg * (HALF + 2.35 - prof[q][0]); P.setXYZ(i * 5 + q, p.x + Math.cos(p.h) * e, y + prof[q][1], p.z - Math.sin(p.h) * e); const v = q === 4 ? .95 : q & 1 ? .5 : .36; C.setXYZ(i * 5 + q, v, v * 1.02, v * 1.06); } }
    const b0 = (CH + 1) * 5; for (let q = 0; q <= CH / 2; q++) { const p = this.road.get(ci * CH + q * 2), en = Math.min(q * 2, CH - q * 2), dn = en < 3 ? .7 : 0; for (let t = 0; t < 8; t++) { const w = [[-.05, 0], [.05, 0], [.05, .12], [-.05, .12]][t % 4], e = sg * (HALF + 2.39 + w[1]), y = p.y + (t < 4 ? .4 : 1.76) - dn; P.setXYZ(b0 + q * 8 + t, p.x + Math.cos(p.h) * e + Math.sin(p.h) * w[0], y, p.z - Math.sin(p.h) * e + Math.cos(p.h) * w[0]); C.setXYZ(b0 + q * 8 + t, .33, .34, .36); } }
    P.needsUpdate = C.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere();
  }
  // ---------- ağaçlar: yakında dallı 3B, uzakta aynı ağacın resmi ----------
  buildTrees() {
    const kinds = [{ w: 15, b: 7, seed: 5, r: 2.15, h: 9.5, droop: .82 }, { w: 12, b: 6, seed: 9, r: 1.55, h: 7, droop: .62 }]; this.trees = kinds.map(k => {
      const G = new Geo(), r = makeRng(k.seed), tex = Tex.branch(k.seed), pos = [], nor = [], uv = [], col = [], id = [];
      for (let w = 0; w < k.w; w++) { const t = w / (k.w - 1), y = lerp(k.h * .1, k.h * .93, Math.pow(t, .92)), L = k.r * Math.pow(1 - t, .82) + .32;
        const nb = Math.max(4, Math.round(k.b - t * 2.5)); for (let b = 0; b < nb; b++) { const a = (b + (w & 1) * .5 + (r() - .5) * .45) / nb * TAU, l = L * (.8 + r() * .38), W = l * (.46 + t * .12), c = Math.cos(a), s = Math.sin(a), dr = k.droop * (1.05 - t * .9), b0 = pos.length / 3, sh = .62 + t * .28;
          for (const [q, dy] of [[0, .06], [.5, -.1], [1, -.52]]) for (const sd of [-1, 1]) { const wd = W * sd * (q === 0 ? .8 : 1), yy = y + dy * l * dr * 1.7 - Math.abs(sd) * .1 * l * q; pos.push(c * l * q - s * wd, yy, s * l * q + c * wd); const nl = 1 / Math.hypot(.6, .9); nor.push(c * .6 * nl, .9 * nl, s * .6 * nl); uv.push(sd * .5 + .5, q * .98 + .01); const v = lerp(sh * .62, Math.min(1, sh + .35), q); col.push(v, v, v); }
          id.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2, b0 + 2, b0 + 3, b0 + 4, b0 + 3, b0 + 5, b0 + 4); } }
      for (let q = 0; q < 2; q++) { const b0 = pos.length / 3, c = q ? 0 : .42, s = q ? .42 : 0; for (const [sd, y, v] of [[-1, k.h * .86, .02], [1, k.h * .86, .02], [-1, k.h * 1.04, .98], [1, k.h * 1.04, .98]]) { pos.push(c * sd, y, s * sd); nor.push(0, 1, 0); uv.push(sd * .5 + .5, v); col.push(1, 1, 1); } id.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); }
      for (let q = 0; q < 3; q++) { const y0 = k.h * (.1 + q * .27), y1 = y0 + k.h * .42, rr = k.r * [.34, .27, .18][q], b0 = pos.length / 3; for (let i = 0; i <= 7; i++) { const a = i / 7 * TAU, c = Math.cos(a), s = Math.sin(a), j = 1 + (i % 2) * .25 * (i < 7 ? 1 : 0); pos.push(c * rr * j, y0, s * rr * j, 0, y1, 0); nor.push(c * .7, .7, s * .7, c * .7, .7, s * .7); uv.push(.5 + (i % 2 ? .03 : -.03), .35, .5, .37); col.push(.05, .085, .07, .1, .15, .13); if (i < 7) id.push(b0 + i * 2, b0 + i * 2 + 1, b0 + i * 2 + 2); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(id);
      const mat = patch(new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: .42, side: THREE.DoubleSide, alphaToCoverage: true }), 'leaf');
      mat.shadowSide = THREE.DoubleSide; const near = new THREE.InstancedMesh(g, mat, 130); near.castShadow = near.receiveShadow = true; near.frustumCulled = false; near.count = 0;
      const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .17, k.h * .9, 5).translate(0, k.h * .45, 0), patch(new THREE.MeshLambertMaterial({ color: 0x3a2d24 }), 'plain'), 130); tr.frustumCulled = false; tr.count = 0;
      this.scene.add(near, tr);
      // resim: yandan çek
      const rtg = new THREE.WebGLRenderTarget(256, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 }), sc = new THREE.Scene(), hw = k.r * 1.25, cam = new THREE.OrthographicCamera(-hw, hw, k.h * 1.05, 0, .1, 40); cam.position.set(0, 0, 20);
      sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, toneMapped: false })), new THREE.Mesh(tr.geometry, new THREE.MeshBasicMaterial({ color: 0x3a2d24, toneMapped: false })));
      const old = this.r.getClearColor(new THREE.Color()), oa = this.r.getClearAlpha(); this.r.setClearColor(0x6d8079, 0); this.r.setRenderTarget(rtg); this.r.clear(); this.r.render(sc, cam); this.r.setRenderTarget(null); this.r.setClearColor(old, oa);
      const q = new Geo(), pl = new THREE.PlaneGeometry(hw * 2, k.h * 1.05).translate(0, k.h * .525, 0); for (let i = 0; i < 2; i++) q.add(pl, M4(0, 0, 0, 0, i * Math.PI / 2)); const ig = q.build(), IN = ig.attributes.normal; for (let i = 0; i < IN.count; i++) IN.setXYZ(i, IN.getX(i) * .3, .95, IN.getZ(i) * .3);
      const far = new THREE.InstancedMesh(ig, patch(new THREE.MeshLambertMaterial({ map: rtg.texture, alphaTest: .4, side: THREE.DoubleSide, alphaToCoverage: true }), 'leaf'), 1500); far.frustumCulled = false; far.count = 0; this.scene.add(far);
      return { near, tr, far };
    });
  }
  // ---------- yol kenarı ----------
  buildProps() {
    const S = this.scene, I = (g, n, sh = true, m = this.mVC) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; S.add(o); return o; };
    const cyl = (r, h, y, c) => [new THREE.CylinderGeometry(r, r, h, 6).translate(0, y, 0), null, c];
    // kar direkleri
    const st = new Geo(); for (let i = 0; i < 6; i++) st.add(...cyl(.045, .4, .2 + i * .4, i & 1 ? [.95, .3, .05] : [.05, .05, .06])); st.add(new THREE.SphereGeometry(.075, 6, 5), M4(0, 2.42, 0), [.95, .97, 1]); this.stakes = I(st.build(), 90);
    // viraj levhaları
    const chv = Tex.text(128, 160, (g, w, h) => { g.fillStyle = '#c8141c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f6f6f2'; g.beginPath(); g.moveTo(w * .7, 8); g.lineTo(w * .28, h / 2); g.lineTo(w * .7, h - 8); g.lineTo(w * .98, h - 8); g.lineTo(w * .58, h / 2); g.lineTo(w * .98, 8); g.fill(); g.strokeStyle = '#f6f6f2'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8); });
    const pg = new THREE.PlaneGeometry(.95, 1.18).translate(0, 2.05, 0); this.mChv = patch(new THREE.MeshLambertMaterial({ map: chv, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: chv, emissiveIntensity: .06 }), 'plain'); this.chev = I(pg, 40, true, this.mChv);
    this.chevP = I(new Geo().add(...cyl(.035, 2.7, 1.3, [.45, .46, .48])).add(new THREE.BoxGeometry(.98, .1, .12), M4(0, 2.68, 0), [.96, .98, 1]).build(), 40);
    // telefon direkleri + teller
    const po = new Geo().add(new THREE.CylinderGeometry(.1, .14, 8.4, 7).translate(0, 4, 0), null, [.2, .15, .11]).add(new THREE.BoxGeometry(2, .12, .12), M4(0, 7.6, 0), [.2, .15, .11]).add(new THREE.BoxGeometry(2.02, .06, .16), M4(0, 7.69, 0), [.95, .97, 1]); for (const x of [-.9, .9]) po.add(...cyl(.05, .2, 7.8, [.75, .8, .8]).map((g, i) => i === 0 ? g.translate(x, 0, 0) : g)); this.poles = I(po.build(), 14);
    this.wire = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x23282f, transparent: true, opacity: .7 })); this.wire.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * 2 * 8 * 2 * 3), 3)); this.wire.frustumCulled = false; S.add(this.wire);
    // dağ evleri
    const cb = new Geo(), wood = [.23, .13, .08], sn = [.95, .97, 1]; cb.add(new THREE.BoxGeometry(7, 3, 5.4), M4(0, 1.5, 0), wood); for (let i = 0; i < 7; i++) cb.add(new THREE.BoxGeometry(7.08, .05, 5.48), M4(0, .3 + i * .42, 0), [.13, .075, .045]);
    const gb = new THREE.BufferGeometry(); gb.setAttribute('position', new THREE.Float32BufferAttribute([3.5, 3, -2.7, 3.5, 3, 2.7, 3.5, 5, 0, -3.5, 3, 2.7, -3.5, 3, -2.7, -3.5, 5, 0], 3)); gb.computeVertexNormals(); cb.add(gb, null, [.27, .16, .1]);
    const pitch = Math.atan2(2, 2.7), rl = 3.95; for (const s of [-1, 1]) { cb.add(new THREE.BoxGeometry(8.2, .14, rl), M4(0, 3.93, s * 1.58, s * pitch), [.12, .08, .06]); const sg = new THREE.BoxGeometry(8.35, .42, rl + .1, 10, 1, 6), P = sg.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, .21 + vnoise(P.getX(i) * 1.1 + 9, P.getZ(i) * 1.1 + s * 5) * .22 - (Math.abs(P.getX(i)) > 4 ? .12 : 0)); sg.computeVertexNormals(); cb.add(sg, M4(0, 4.2, s * 1.66, s * pitch), sn); }
    cb.add(new THREE.BoxGeometry(.7, 1.7, .7), M4(1.9, 5.2, 1, 0), [.35, .3, .28]).add(new THREE.BoxGeometry(.85, .22, .85), M4(1.9, 6.1, 1), sn).add(new THREE.BoxGeometry(1, 2, .1), M4(.2, 1.1, 2.75), [.1, .06, .04]).add(new THREE.BoxGeometry(9, .5, 7.6), M4(0, .1, 0), sn); this.cabins = I(cb.build(), 8);
    const wn = new Geo(); for (const [x, z, w] of [[-2.1, 2.77, 1.25], [2.2, 2.77, 1.25], [-1.6, -2.77, 1.2], [1.6, -2.77, 1.2]]) wn.add(new THREE.PlaneGeometry(w, 1), M4(x, 1.75, z, 0, z < 0 ? Math.PI : 0)); for (const s of [-1, 1]) wn.add(new THREE.PlaneGeometry(1.4, 1), M4(s * 3.57, 1.75, 0, 0, s * Math.PI / 2)); this.mWin = new THREE.MeshBasicMaterial({ color: 0xffc069 }); this.wins = I(wn.build(), 8, false, this.mWin);
    // kontrol noktası kapısı
    this.gates = [0, 1].map(() => {
      const g = new THREE.Group(), f = new Geo(); for (const s of [-1, 1]) { for (const [dx, dz] of [[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]]) f.add(new THREE.CylinderGeometry(.045, .045, 6, 6), M4(s * 7.6 + dx, 3, dz), [.5, .52, .55]); for (let i = 0; i < 7; i++) f.add(new THREE.BoxGeometry(.05, .05, .7), M4(s * 7.6 - .22, .7 + i * .8, 0, i & 1 ? .85 : -.85), [.5, .52, .55]).add(new THREE.BoxGeometry(.05, .05, .7), M4(s * 7.6 + .22, .7 + i * .8, 0, i & 1 ? -.85 : .85), [.5, .52, .55]); }
      f.add(new THREE.BoxGeometry(15.6, .1, .55), M4(0, 5.98, 0), [.5, .52, .55]).add(new THREE.BoxGeometry(15.6, .1, .55), M4(0, 4.42, 0), [.5, .52, .55]); const cap = new THREE.BoxGeometry(15.7, .24, .7, 40, 1, 2), P = cap.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, .04 + vnoise(P.getX(i) * 1.4 + 60, P.getZ(i) * 2) * .26); cap.computeVertexNormals(); f.add(cap, M4(0, 6.12, 0), sn);
      const fr = new THREE.Mesh(f.build(), this.mVC); fr.castShadow = true; const cv = Tex.canvas(1024, 128), tx = Tex.from(cv, true, false), mt = patch(new THREE.MeshLambertMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: .1 }), 'plain'), bn = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.45), mt); bn.position.set(0, 5.2, -.3); bn.rotation.y = Math.PI; bn.castShadow = true; const bk = new THREE.Mesh(new THREE.PlaneGeometry(12, 1.45), this.mRail.clone()); bk.material.vertexColors = false; bk.material.color.set(0x5b636c); patch(bk.material, 'plain'); bk.position.set(0, 5.2, -.28); g.add(fr, bn, bk); g.visible = false; S.add(g); return { g, cv, tx, mt, bn, bk };
    });
  }
  setGate(i, s, name, sub) {
    const G = this.gates[i], p = this.sampleAt(s); G.g.position.set(p.x, p.y, p.z); G.g.rotation.y = p.h; G.g.visible = true; const g = G.cv.getContext('2d'), w = 1024, h = 128;
    g.fillStyle = '#0b4ea2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.roundRect ? g.roundRect(9, 9, w - 18, h - 18, 16) : g.rect(9, 9, w - 18, h - 18); g.stroke(); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = '800 74px Overpass, sans-serif'; g.textAlign = 'left'; g.fillText(name, 44, 70, 660); g.textAlign = 'right'; g.fillText(sub, w - 44, 70); G.tx.needsUpdate = true;
  }
  sampleAt(s) { this.road.ensure(s + 40); const i = Math.floor(s / STEP), p = this.road.get(i), n = this.road.get(i + 1), t = s / STEP - i; return { x: lerp(p.x, n.x, t), y: lerp(p.y, n.y, t), z: lerp(p.z, n.z, t), h: p.h + (n.h - p.h) * t, k: p.k, b: p.b, s }; }
  // ---------- akış ----------
  reset(seed) {
    this.seed = seed; this.road = new Road(seed); this.road.ensure(620);
    for (const o of this.tiles.values()) { o.m.visible = false; this.freeT.push(o); } this.tiles.clear(); for (const o of this.chunks.values()) { for (const k of ['road', 'l', 'r', 'rail']) o[k].visible = false; this.freeC.push(o); } this.chunks.clear();
    for (const g of this.gates) g.g.visible = false; this.tick = 0;
  }
  stream(px, pz, ci, budget) {
    const R = this.road, s = R.get(ci).s; R.ensure(s + 640); if (s > 420) R.trim(s - 260);
    // yol parçaları
    const c0 = Math.max(Math.ceil(R.base / CH), Math.floor(ci / CH) - 1); for (const [k, o] of this.chunks) if (k < c0 || k >= c0 + NCHUNK) { for (const q of ['road', 'l', 'r', 'rail']) o[q].visible = false; this.freeC.push(o); this.chunks.delete(k); }
    for (let k = c0; k < c0 + NCHUNK && budget > 0; k++) if (!this.chunks.has(k)) { const o = this.freeC.pop(); this.makeChunk(o, k); this.chunks.set(k, o); budget--; }
    // arazi
    const need = new Map(); for (let i = Math.max(R.base, ci - 26); i <= ci + 205; i += 8) { const p = R.get(i), f = (i - ci) * 2, tx = Math.floor(p.x / TILE), tz = Math.floor(p.z / TILE), rr = f < 0 ? 1 : 2; for (let a = -rr; a <= rr; a++) for (let b = -1; b <= 1; b++) { const X = tx + a, Z = tz + b, d = Math.hypot((X + .5) * TILE - p.x, (Z + .5) * TILE - p.z); if (d > 142) continue; const key = X + ',' + Z, pr = Math.max(0, f) + d; if (!(need.get(key)?.pr < pr)) need.set(key, { X, Z, pr }); } }
    for (const [k, o] of this.tiles) if (!need.has(k)) { o.m.visible = false; this.freeT.push(o); this.tiles.delete(k); }
    const L = [...need].filter(([k]) => !this.tiles.has(k)).sort((a, b) => a[1].pr - b[1].pr); let ch = false; for (const [k, v] of L) { if (budget <= 0 || !this.freeT.length) break; const o = this.freeT.pop(); this.makeTile(o, v.X, v.Z); this.tiles.set(k, o); budget--; ch = true; }
    return ch;
  }
  place(px, pz, ci, fx, fz) { // örnekleri doldur (ağaç, direk, levha, ev)
    const m = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), v = this._v || (this._v = new THREE.Vector3()), sc = this._s || (this._s = new THREE.Vector3()), up = this._u || (this._u = new THREE.Vector3(0, 1, 0)), set = (I, x, y, z, r, s) => { q.setFromAxisAngle(up, r); I.setMatrixAt(I.count++, m.compose(v.set(x, y, z), q, sc.set(s, s, s))); };
    for (const t of this.trees) t.near.count = t.tr.count = t.far.count = 0; this.cabins.count = this.wins.count = 0; const R2 = this.treeR || 62;
    const cand = []; for (const o of this.tiles.values()) { for (const t of o.trees) { const dx = t.x - px, dz = t.z - pz, al = dx * fx + dz * fz, d = Math.hypot(dx - fx * R2 * .45, dz - fz * R2 * .45); if (al < -42) continue; if (d < R2) cand.push([d, t]); else { const T = this.trees[t.k]; if (T.far.count < 1500) set(T.far, t.x, t.y, t.z, t.r, t.s); } } if (o.cabin && this.cabins.count < 8) { const c = o.cabin; set(this.cabins, c.x, c.y, c.z, c.r, c.s); set(this.wins, c.x, c.y, c.z, c.r, c.s); } }
    cand.sort((a, b) => a[0] - b[0]); const cap = this.treeCap || 110; cand.forEach(([, t], i) => { const T = this.trees[t.k]; if (i < cap && T.near.count < 130) { set(T.near, t.x, t.y, t.z, t.r, t.s); T.tr.count = T.near.count - 1; set(T.tr, t.x, t.y, t.z, t.r, t.s); } else if (T.far.count < 1500) set(T.far, t.x, t.y, t.z, t.r, t.s); });
    this.stakes.count = this.chev.count = this.chevP.count = this.poles.count = 0; const R = this.road, i0 = Math.max(R.base, ci - 14), ed = (p, e) => [p.x + Math.cos(p.h) * e, p.z - Math.sin(p.h) * e];
    for (let i = i0; i < ci + 170; i++) { const p = R.get(i);
      if (MAP.stake && i % 11 === 0) for (const s of [-1, 1]) if (this.stakes.count < 90) { const [x, z] = ed(p, s * (HALF + 1.65)), j = hash2(i, s * 7); set(this.stakes, x, p.y + .15 + j * .25, z, j * 6, 1); }
      if (MAP.chev && i % 5 === 0 && Math.abs(p.k) > 1 / 88 && this.chev.count < 40) { const s = -Math.sign(p.k), [x, z] = ed(p, s * (HALF + (MAP.zemin === 'cadde' ? 2.2 : 3.2))), y = p.y + (MAP.zemin === 'cadde' ? .1 : .35); q.setFromAxisAngle(up, p.h + Math.PI - s * .18); m.compose(v.set(x, y, z), q, sc.set(s, 1, 1)); this.chev.setMatrixAt(this.chev.count++, m); m.compose(v.set(x + Math.sin(p.h) * .05, y, z + Math.cos(p.h) * .05), q, sc.set(1, 1, 1)); this.chevP.setMatrixAt(this.chevP.count++, m); } }
    const W = this.wire.geometry.attributes.position; let w = 0, prev = null; for (let i = Math.ceil(i0 / 20) * 20; MAP.pole && i < ci + 190 && this.poles.count < 14; i += 20) { const p = R.get(i), [x, z] = ed(p, 13.2), y = p.y + .2; set(this.poles, x, y, z, p.h, 1); const T = [-.9, .9].map(o => [x + Math.cos(p.h) * o, y + 7.9, z - Math.sin(p.h) * o]); if (prev) for (let k = 0; k < 2; k++) for (let t = 0; t < 8; t++) for (const u of [t / 8, (t + 1) / 8]) W.setXYZ(w++, lerp(prev[k][0], T[k][0], u), lerp(prev[k][1], T[k][1], u) - Math.sin(u * Math.PI) * 1.1, lerp(prev[k][2], T[k][2], u)); prev = T; }
    this.wire.geometry.setDrawRange(0, w); W.needsUpdate = true;
    this.decor.place(px, pz, ci, fx, fz, set);
    for (const I of [this.stakes, this.chev, this.chevP, this.poles, this.cabins, this.wins, ...this.trees.flatMap(t => [t.near, t.tr, t.far])]) I.instanceMatrix.needsUpdate = true;
  }
  update(dt, px, py, pz, h, ci) {
    U.uTime.value += dt; const fx = Math.sin(h), fz = Math.cos(h), ch = this.stream(px, pz, ci, 1); if (ch || this.tick++ % 9 === 0) this.place(px, pz, ci, fx, fz); this.updateFar(px, pz, ci);
    const s = this.sun, d = U.uSun.value, tx = 124 / s.shadow.mapSize.x; // gölge kutusu: ızgaraya oturt, titremesin
    let x = px + fx * 34, z = pz + fz * 34; x = Math.round(x / tx / 8) * tx * 8; z = Math.round(z / tx / 8) * tx * 8; s.target.position.set(x, py, z); s.position.set(x + d.x * 200, py + d.y * 200, z + d.z * 200);
    this.decor.update(dt, px, py, pz, ci); this.spot.intensity = 14 + this.night * this.night * 125; this.mWin.color.setRGB(lerp(.16, 2.2, this.night), lerp(.17, 1.25, this.night), lerp(.2, .5, this.night)); this.mChv.emissiveIntensity = .05 + this.night * .35; for (const g of this.gates) g.mt.emissiveIntensity = .06 + this.night * .5;
  }
}

// ---------- haritalara özel dekor: mahalle, göl, peri bacaları ----------
const DUKKAN = [['BAKKAL', '#b3141d'], ['FIRIN', '#8a4b12'], ['ÇAY OCAĞI', '#0a6b3d'], ['BERBER', '#143c8c'], ['LASTİKÇİ', '#1c2026'], ['MANAV', '#2f7a1e'], ['KAHVEHANE', '#6b2d12'], ['TUHAFİYE', '#7a1f6b'], ['ÇİĞ KÖFTE', '#b3141d'], ['TERZİ', '#14606b']];
class Decor {
  constructor(W) { this.W = W; this.sets = {}; this.id = 'dag'; this.cones = new Map(); this.fly = []; }
  inst(g, m, n, sh = true, col = false) { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; o.count = 0; if (col) o.setColorAt(0, new THREE.Color(1, 1, 1)); this.W.scene.add(o); return o; }
  select(id) {
    this.id = id; if (id !== 'dag' && !this.sets[id]) this.sets[id] = this[{ mahalle: 'city', gol: 'lake', peri: 'peri' }[id]]();
    for (const k in this.sets) for (const o of Object.values(this.sets[k]).flat()) if (o.isObject3D) { o.visible = k === id; if (o.isInstancedMesh) o.count = 0; } this.slots = new Map(); this.cones.clear(); this.fly = [];
  }
  // ---------- mahalle ----------
  facade(v, W, F, r) { // sol yarı: ön cephe, sağ yarı: yan cephe; köşede beyaz pul (kutular için)
    const S = 1024, c = Tex.canvas(S, S), e = Tex.canvas(S, S), g = c.getContext('2d'), q = e.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, S, S); g.fillStyle = '#efebe2'; g.fillRect(0, 0, S, S);
    const im = g.getImageData(0, 0, S, S), d = im.data; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = (y * S + x) * 4, n = Tex.n(x, y >> 1) * .16 + Tex.n(x * 3, y >> 2) * .1 + Tex.n(x * 7, y * 7) * .05, k = 1.1 - n * .8; d[i] *= k; d[i + 1] *= k * .995; d[i + 2] *= k * .985; } g.putImageData(im, 0, 0);
    const H = .5 + F * 3, py = S / H, bal = [];
    const win = (x, y, w, h, lit, bl) => { g.fillStyle = '#f4f2ec'; g.fillRect(x - 5, y - 5, w + 10, h + 10); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#5f7d99'); gr.addColorStop(1, '#22303d'); g.fillStyle = gr; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(245,243,236,.72)'; const cu = .2 + r() * .28; g.fillRect(x, y, w * cu, h); g.fillRect(x + w * (1 - cu), y, w * cu, h); g.fillStyle = '#f4f2ec'; g.fillRect(x + w / 2 - 2, y, 4, h); if (r() < .3 && !bl) { g.fillStyle = '#d8d2c4'; const sh = h * (.25 + r() * .6); g.fillRect(x, y, w, sh); g.fillStyle = 'rgba(0,0,0,.12)'; for (let t = 0; t < sh; t += 6) g.fillRect(x, y + t, w, 1.5); if (sh > h * .6) lit = 0; } g.fillStyle = '#fbfdff'; g.fillRect(x - 7, y + h + 4, w + 14, 6); g.beginPath(); g.ellipse(x + w / 2, y + h + 4, w / 2 + 6, 6, 0, Math.PI, 0); g.fill();
      if (lit) { const col = r() < .75 ? [255, 190 + r() * 25, 110 + r() * 40] : r() < .5 ? [190, 215, 255] : [255, 225, 180], k = .55 + r() * .45; q.fillStyle = `rgb(${col.map(z => z * k | 0).join()})`; q.fillRect(x, y, w, h); q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(x + w * cu, y, w * (1 - 2 * cu), h); q.fillStyle = '#000'; q.fillRect(x + w / 2 - 2, y, 4, h); } };
    const side = (x0, wid, front) => { const n = Math.round(wid / 3.1), cw = (S / 2 - 8) / n, px = (S / 2 - 8) / wid; for (let f = 1; f < F; f++) { const yb = S - (f * 3 + .5) * py; g.fillStyle = 'rgba(60,50,40,.16)'; g.fillRect(x0, yb - 3, S / 2 - 8, 5); for (let i = 0; i < n; i++) { const cx = x0 + (i + .5) * cw, b = front && (i + v) % 3 === 1; if (!front && i % 2) continue; const lit = r() < .46; if (b) { win(cx - .95 * px, yb - 2.25 * py, 1.9 * px, 2.1 * py, lit, 1); if (!bal.some(z => z[0] === i && z[1] === f)) bal.push([i, f, n]); } else win(cx - .62 * px, yb - 2.05 * py, 1.24 * px, 1.3 * py, lit); if (front && !b && r() < .22) { g.fillStyle = '#dfe3e6'; g.fillRect(cx + .75 * px, yb - 1 * py, .62 * px, .5 * py); g.fillStyle = '#9aa2a8'; g.beginPath(); g.arc(cx + 1.06 * px, yb - .75 * py, .19 * py, 0, TAU); g.fill(); } } } };
    side(0, W, true); side(S / 2, 11, false);
    // zemin kat: dükkânlar
    const gy = S - 3.4 * py, shops = 2, sw = (S / 2 - 8) / shops, off = v * 2; for (let i = 0; i < shops; i++) { const [nm, col] = DUKKAN[(off + i) % DUKKAN.length], x = i * sw + 8, w = sw - 16; g.fillStyle = '#2a2f36'; g.fillRect(x, gy + .95 * py, w, 2.45 * py); g.fillStyle = '#6d8191'; g.fillRect(x + 8, gy + 1.05 * py, w * .62, 1.8 * py); g.fillStyle = '#4f606d'; g.fillRect(x + w * .7, gy + 1.05 * py, w * .24, 2.3 * py); const on = r() < .8; if (on) { q.fillStyle = '#ffd59a'; q.fillRect(x + 8, gy + 1.05 * py, w * .62, 1.8 * py); q.fillStyle = '#c99a62'; q.fillRect(x + w * .7, gy + 1.05 * py, w * .24, 2.3 * py); for (let t = 0; t < 7; t++) { q.fillStyle = 'rgba(60,30,10,.4)'; q.fillRect(x + 14 + t * w * .085, gy + (1.9 + r() * .4) * py, w * .06, .9 * py); } }
      g.fillStyle = col; g.fillRect(x, gy + .1 * py, w, .82 * py); q.fillStyle = on ? col : '#000'; q.fillRect(x, gy + .1 * py, w, .82 * py); for (const [z, k] of [[g, '#fff'], [q, on ? '#fff' : '#111']]) { z.fillStyle = k; z.font = `800 ${.55 * py}px Overpass, Arial`; z.textAlign = 'center'; z.textBaseline = 'middle'; z.fillText(nm, x + w / 2, gy + .55 * py, w - 20); } g.fillStyle = '#f7faff'; g.fillRect(x - 4, gy + .02 * py, w + 8, .12 * py); }
    g.fillStyle = '#fff'; g.fillRect(S - 6, 0, 6, 6); return { map: Tex.from(c, true, false), em: Tex.from(e, true, false), H, bal };
  }
  city() {
    const spec = [[12, 5], [14, 4], [11, 6], [15, 3], [13, 5], [12, 4]], sn = [.95, .97, 1], out = { b: [], mats: [] }; this.spec = spec;
    spec.forEach(([W, F], v) => {
      const r = makeRng(900 + v * 7), t = this.facade(v, W, F, r), D = 11, H = t.H, G = new Geo(), wuv = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, .9985, .9985); return g; }, box = (w, h, d, x, y, z, c, rx = 0) => G.add(wuv(new THREE.BoxGeometry(w, h, d)), M4(x, y, z, rx), c);
      const wall = (w, u0, m) => { const p = new THREE.PlaneGeometry(w, H), u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u0 + u.getX(i) * .492); G.add(p, m); }; wall(W, 0, M4(0, H / 2, D / 2)); wall(D, .5, M4(W / 2, H / 2, 0, 0, Math.PI / 2)); wall(D, .5, M4(-W / 2, H / 2, 0, 0, -Math.PI / 2)); wall(W, .5, M4(0, H / 2, -D / 2, 0, Math.PI)); box(W, 2.4, D, 0, -1.2, 0, [.45, .44, .43]);
      for (const [i, f, n] of t.bal) { const x = ((i + .5) / n * .984 - .492) * W, y = f * 3 + .5; box(2.7, .14, 1.15, x, y - .02, D / 2 + .57, [.8, .79, .77]); box(2.7, .85, .07, x, y + .45, D / 2 + 1.12, v % 2 ? [.86, .85, .82] : [.42, .45, .5]); for (const s of [-1, 1]) box(.07, .85, 1.1, x + s * 1.32, y + .45, D / 2 + .57, [.82, .81, .79]); box(2.8, .12, .2, x, y + .93, D / 2 + 1.12, sn); }
      box(W + .5, .28, D + .5, 0, H + .1, 0, [.72, .7, .68]);
      if (v % 2) { box(W + .3, .5, D + .3, 0, H + .42, 0, sn); box(1, 1.7, .9, W * .28, H + 1.2, -2, [.62, .42, .34]); box(1.15, .2, 1.05, W * .28, H + 2.1, -2, sn); for (const x of [-W * .25, -W * .02]) { box(2, .08, 1.5, x, H + 1.25, 1.4, [.08, .1, .16], .7); box(1.5, .55, .55, x, H + 1.75, .6, [.85, .87, .9]); box(1.55, .12, .6, x, H + 2.06, .6, sn); } }
      else { const rh = 2.3, p = [], hw = W / 2 + .45, hd = D / 2 + .45, y0 = H + .24, rx = W / 2 - 3.4; const f = (...a) => { for (let i = 1; i < a.length - 1; i++) p.push(...a[0], ...a[i], ...a[i + 1]); }; f([-hw, y0, hd], [hw, y0, hd], [rx, y0 + rh, 0], [-rx, y0 + rh, 0]); f([hw, y0, -hd], [-hw, y0, -hd], [-rx, y0 + rh, 0], [rx, y0 + rh, 0]); f([hw, y0, hd], [hw, y0, -hd], [rx, y0 + rh, 0]); f([-hw, y0, -hd], [-hw, y0, hd], [-rx, y0 + rh, 0]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2).fill(.9985), 2)); g.computeVertexNormals(); G.add(g, null, sn); for (const s of [-1, 1]) box(W + 1, .16, .3, 0, y0 + .02, s * hd, [.5, .26, .2]); box(.9, 1.8, .9, W * .2, y0 + 1.6, -1.6, [.6, .4, .33]); box(1.05, .22, 1.05, W * .2, y0 + 2.6, -1.6, sn); box(.04, 2.4, .04, -W * .2, y0 + 2.6, 1, [.3, .3, .32]); }
      const m = patch(new THREE.MeshLambertMaterial({ map: t.map, vertexColors: true, emissive: 0xffffff, emissiveMap: t.em, emissiveIntensity: 0 }), 'plain'); out.mats.push(m); out.b.push(this.inst(G.build(), m, 26, true, true));
    });
    this.tint = ['#ffffff', '#ffe6cc', '#ffd2c4', '#d3e6f6', '#dcefe0', '#ffefc4', '#ecdcf0', '#f6cfae'].map(c => new THREE.Color(c));
    // sokak lambası, ışık havuzu
    const L = new Geo(), mt = [.2, .22, .25]; L.add(new THREE.CylinderGeometry(.06, .1, 6.6, 8).translate(0, 3.3, 0), null, mt).add(new THREE.CylinderGeometry(.045, .05, 2.2, 6), M4(0, 6.75, .95, Math.PI / 2 - .16), mt).add(new THREE.BoxGeometry(.3, .12, .7), M4(0, 6.93, 2.05, -.1), mt).add(new THREE.BoxGeometry(.33, .08, .72), M4(0, 7.02, 2.05, -.1), sn); out.lamp = this.inst(L.build(), this.W.mVC, 30);
    const gt = Tex.glow(), add = (c, o) => new THREE.MeshBasicMaterial({ map: gt, color: c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, opacity: o }); out.pool = this.inst(new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), add(0xffa850, .5), 30, false); out.pool.renderOrder = 2; out.pool.receiveShadow = false;
    out.halo = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ map: gt, color: 0xffc27a, size: 3.4, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); out.halo.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30 * 3), 3)); out.halo.frustumCulled = false; out.halo.renderOrder = 6; this.W.scene.add(out.halo);
    // karla örtülü park etmiş araba
    const sec = (l, k) => { const e = Math.min(1, (2.08 - Math.abs(l)) / .5), top = l > -.95 && l < .75 ? 1 : 0; return .84 - .1 * (1 - e) ** 2 + k * .001; }, hy = l => l > 1 ? .82 - .1 * smooth(1.4, 2.1, l) : l < -1.35 ? .92 - .06 * smooth(1.7, 2.1, -l) : .9, B = new Geo(), O = new Geo(); B.add(gridGeo((u, v) => { const l = lerp(-2.1, 2.1, v), s = u * 2 - 1, a = Math.abs(s), w = sec(l, 0), h = hy(l), y = a > .55 ? lerp(h - .04, .22, (a - .55) / .45) : h; return [Math.sign(s) * (a > .55 ? w : w * a / .55 * .96), y, l]; }, 14, 22), null, [1, 1, 1]); for (const [z, f] of [[2.1, 0], [-2.1, 1]]) B.add(new THREE.PlaneGeometry(1.5, .58), M4(0, .5, z, 0, f ? Math.PI : 0));
    const cab = (o, k) => (u, v) => { const l = lerp(-1.4, .95, v), s = u * 2 - 1, a = Math.abs(s), t = smooth(0, .3, v) * smooth(1, .72, v), h = .9 + .5 * t + o; return [Math.sign(s) * (a > .6 ? lerp(.62, .77, (a - .6) / .4) + k : a / .6 * .62), a > .6 ? lerp(h - .03, .88, (a - .6) / .4) : h, l]; }; O.add(gridGeo(cab(0, 0), 14, 18), null, [.07, .09, .12]); const bump = (x, z) => fbm(x * 2.2 + 5, z * 2.2, 2) * .1; O.add(gridGeo((u, v) => { const u2 = lerp(.2, .8, u), p = cab(.03, 0)(u2, lerp(.06, .94, v)), e = Math.min(u, 1 - u, v, 1 - v) * 2; return [p[0], p[1] - .06 + smooth(0, .3, e) * (.14 + bump(p[0], p[2])), p[2]]; }, 14, 16), null, sn); for (const [a, b] of [[.95, 2.06], [-2.06, -1.38]]) O.add(gridGeo((u, v) => { const l = lerp(a, b, v), s = u * 2 - 1, e = Math.min(u, 1 - u, v, 1 - v) * 2; return [s * .76, hy(l) - .05 + smooth(0, .35, e) * (.13 + bump(s, l)), l]; }, 12, 8), null, sn);
    for (const x of [-1, 1]) for (const z of [1.28, -1.3]) O.add(new THREE.CylinderGeometry(.31, .31, .2, 14).rotateZ(Math.PI / 2), M4(x * .77, .31, z), [.04, .042, .046]); for (const x of [-.55, .55]) O.add(new THREE.BoxGeometry(.34, .13, .04), M4(x, .66, 2.12), [.7, .74, .78]).add(new THREE.BoxGeometry(.34, .14, .04), M4(x, .72, -2.12), [.4, .03, .03]);
    out.pb = this.inst(B.build(), patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'plain'), 46, true, true); out.po = this.inst(O.build(), patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'plain'), 46); this.pc = ['#8d1b1b', '#c9ced4', '#20262e', '#2a4d7d', '#e8e6df', '#5a6b4a', '#8a8f96', '#6e2f3a'].map(c => new THREE.Color(c));
    out.sm = this.snowman(); // kardan adam
    // sokağa gerilmiş ampuller
    out.bulb = this.inst(new THREE.SphereGeometry(.1, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), 130, false, true); out.line = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x15181c })); out.line.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 16 * 2 * 3), 3)); out.line.frustumCulled = false; this.W.scene.add(out.line); this.bc = ['#ffcf5a', '#ff5a4a', '#5ad27a', '#5aa8ff'].map(c => new THREE.Color(c).multiplyScalar(1.6)); return out;
  }
  snowman() { const G = new Geo(), sn = [.95, .97, 1], b = (r, y) => G.add(new THREE.SphereGeometry(r, 14, 10), M4(0, y, 0, 0, 0, 0, 1, .93, 1), sn); b(.55, .45); b(.4, 1.2); b(.28, 1.78); G.add(new THREE.ConeGeometry(.05, .32, 6), M4(0, 1.78, .38, Math.PI / 2), [.95, .4, .06]).add(new THREE.TorusGeometry(.27, .065, 6, 16), M4(0, 1.53, 0, Math.PI / 2), [.8, .08, .1]).add(new THREE.BoxGeometry(.13, .42, .05), M4(.16, 1.33, .36, -.2), [.8, .08, .1]).add(new THREE.CylinderGeometry(.2, .22, .26, 12), M4(0, 2.08, 0), [.12, .2, .45]).add(new THREE.SphereGeometry(.075, 8, 6), M4(0, 2.25, 0), sn); for (const x of [-.1, .1]) G.add(new THREE.SphereGeometry(.035, 6, 5), M4(x, 1.86, .25), [.02, .02, .02]); for (const s of [-1, 1]) G.add(new THREE.CylinderGeometry(.02, .03, .8, 5), M4(s * .62, 1.35, 0, 0, 0, -s * 1.05), [.2, .13, .08]); return this.inst(G.build(), this.W.mVC, 14); }
  slot(key, f) { let v = this.slots.get(key); if (v === undefined) { v = f(); this.slots.set(key, v); if (this.slots.size > 900) for (const k of this.slots.keys()) { this.slots.delete(k); if (this.slots.size < 700) break; } } return v; }
  clear(x, z, i, r) { const R = this.W.road; for (let k = i - 62; k <= i + 62; k += 2) { if (k < R.base || k > R.end) continue; const p = R.get(k); if ((p.x - x) ** 2 + (p.z - z) ** 2 < r * r) return false; } return true; }
  placeCity(px, pz, ci, set) {
    const S = this.sets.mahalle, R = this.W.road, q = new THREE.Vector3(), col = (I, c) => I.setColorAt(I.count - 1, c), at = (p, e) => [p.x + Math.cos(p.h) * e, p.z - Math.sin(p.h) * e]; for (const o of [...S.b, S.lamp, S.pool, S.pb, S.po, S.sm, S.bulb]) o.count = 0; const i0 = Math.max(R.base + 2, ci - 24), i1 = ci + 172; let hl = 0, w = 0; const HP = S.halo.geometry.attributes.position, LP = S.line.geometry.attributes.position;
    for (let i = i0; i < i1; i++) { const p = R.get(i);
      if (i % 7 === 0) for (const s of [-1, 1]) for (const row of [0, 1]) { const o = this.slot(`b${i}${s}${row}`, () => {
        const h = hash2(i * 3 + s, 77 + row * 13), v = (h * 997 | 0) % 6, [bw] = this.spec[v], e = s * (HALF + 4.3 + 5.5 + row * 19 + hash2(i, s + 9) * .8), [x, z] = at(p, e); if (row && h > .75) return null; for (let k = i - 14; k < i; k += 7) for (const r2 of [0, 1]) { const o2 = this.slots.get(`b${k}${s}${r2}`); if (o2 && Math.hypot(o2.x - x, o2.z - z) < (o2.w + bw) / 2 + .4) return null; }
        const r = p.h - s * Math.PI / 2, c = Math.cos(r), n = Math.sin(r); for (const [a, b] of [[-bw / 2, 6.8], [bw / 2, 6.8], [0, 6.8], [-bw / 2, -5.5], [bw / 2, -5.5]]) if (!this.clear(x + c * a + n * b, z - n * a + c * b, i, HALF + 2.2)) return null; return { x, z, y: p.y + .16, r, v, w: bw, t: (h * 7919 | 0) % 8 }; }); if (o && S.b[o.v].count < 26) { set(S.b[o.v], o.x, o.y, o.z, o.r, 1); col(S.b[o.v], this.tint[o.t]); } }
      if (i % 13 === 0 && S.lamp.count < 30) { const s = (i / 13) & 1 ? 1 : -1, [x, z] = at(p, s * (HALF + 1.25)), r = p.h - s * Math.PI / 2, y = p.y + .12, lx = x + Math.sin(r) * 2.05, lz = z + Math.cos(r) * 2.05; set(S.lamp, x, y, z, r, 1); set(S.pool, lx + Math.sin(r) * 1.2, p.y + .09, lz + Math.cos(r) * 1.2, 0, 1); HP.setXYZ(hl++, lx, y + 6.8, lz); }
      if (i % 4 === 0 && Math.abs(p.k) < 1 / 120 && i % 13 > 1 && S.pb.count < 46) for (const s of [-1, 1]) if (hash2(i, s * 31) < .52) { const [x, z] = at(p, s * (HALF + 1.85)), h = hash2(i * 7, s); set(S.pb, x, p.y + .05, z, p.h + (h > .5 ? Math.PI : 0) + (h - .5) * .08, 1); col(S.pb, this.pc[(h * 991 | 0) % 8]); set(S.po, x, p.y + .05, z, p.h + (h > .5 ? Math.PI : 0) + (h - .5) * .08, 1); }
      if (i % 29 === 0 && S.sm.count < 14) { const s = hash2(i, 5) < .5 ? 1 : -1, [x, z] = at(p, s * (HALF + 3.3)); set(S.sm, x, p.y + .15, z, p.h - s * Math.PI / 2, .85 + hash2(i, 8) * .3); }
      if (i % 26 === 6 && S.bulb.count < 112) { const a = at(p, -(HALF + 3.9)), b = at(p, HALF + 3.9), y = p.y + 7.6; let pr = null; for (let t = 0; t <= 16; t++) { const u = t / 16, c = [lerp(a[0], b[0], u), y - Math.sin(u * Math.PI) * 1.3, lerp(a[1], b[1], u)]; if (pr) { LP.setXYZ(w++, ...pr); LP.setXYZ(w++, ...c); } pr = c; if (t % 1 === 0 && t && t < 16) { set(S.bulb, c[0], c[1] - .12, c[2], 0, 1); col(S.bulb, this.bc[t % 4]); } } } }
    S.halo.geometry.setDrawRange(0, hl); S.line.geometry.setDrawRange(0, w); HP.needsUpdate = LP.needsUpdate = true; for (const o of [...S.b, S.lamp, S.pool, S.pb, S.po, S.sm, S.bulb]) { o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
  }
  // ---------- göl ----------
  lake() {
    const C = new Geo(); C.add(new THREE.BoxGeometry(.46, .05, .46), M4(0, .025, 0), [.9, .28, .04]); for (const [a, b, y0, y1, c] of [[.17, .125, .05, .27, [.98, .33, .04]], [.125, .085, .27, .44, [.96, .96, .96]], [.085, .035, .44, .7, [.98, .33, .04]]]) C.add(new THREE.CylinderGeometry(b, a, y1 - y0, 14), M4(0, (y0 + y1) / 2, 0), c); const out = { cone: this.inst(C.build(), this.W.mVC, 40), sm: this.snowman() };
    const G = new Geo(), wd = [.3, .19, .12], sn = [.95, .97, 1]; G.add(new THREE.BoxGeometry(2.4, 2.2, 2.2), M4(0, 1.2, 0), [.62, .12, .1]).add(new THREE.BoxGeometry(2.8, .12, 2.7), M4(0, 2.4, 0, .16), wd).add(new THREE.BoxGeometry(2.85, .24, 2.75, 6, 1, 6), M4(0, 2.56, 0, .16), sn).add(new THREE.BoxGeometry(.8, 1.7, .06), M4(-.4, .95, 1.12), [.92, .9, .84]).add(new THREE.BoxGeometry(.6, .5, .06), M4(.7, 1.5, 1.12), [.2, .28, .36]); for (const x of [-1.1, 1.1]) G.add(new THREE.BoxGeometry(.14, .14, 3), M4(x, .06, 0), wd); G.add(new THREE.CylinderGeometry(.06, .06, .9, 6), M4(.8, 2.9, -.4), [.2, .2, .22]).add(new THREE.CylinderGeometry(.012, .02, 2, 5), M4(1.9, .9, 1.2, .5, 0, -.3), wd).add(new THREE.BoxGeometry(.5, .4, .4), M4(1.7, .2, .7), [.15, .35, .6]); out.hut = this.inst(G.build(), this.W.mVC, 8);
    const P = new Geo(); for (let i = 0; i < 9; i++) P.add(new THREE.BoxGeometry(1.8, .07, .5), M4(0, .62, i * .56), wd).add(new THREE.BoxGeometry(1.8, .07, .48), M4(0, .67, i * .56), sn); for (const x of [-.85, .85]) for (const z of [.2, 2.2, 4.3]) P.add(new THREE.CylinderGeometry(.08, .08, 1.7, 7), M4(x, .4, z), wd).add(new THREE.CylinderGeometry(.09, .09, .1, 7), M4(x, 1.28, z), sn); out.pier = this.inst(P.build(), this.W.mVC, 6); return out;
  }
  placeLake(px, pz, ci, set) {
    const S = this.sets.gol, R = this.W.road, at = (p, e) => [p.x + Math.cos(p.h) * e, p.z - Math.sin(p.h) * e]; S.hut.count = S.pier.count = S.sm.count = 0; for (let i = Math.max(R.base, ci - 14); i < ci + 200; i++) { const p = R.get(i);
      if (i % 37 === 9 && S.hut.count < 8) { const s = hash2(i, 3) < .5 ? 1 : -1, [x, z] = at(p, s * (HALF + 3.6)); set(S.hut, x, p.y + MAP.bh * .75, z, p.h - s * Math.PI / 2 + (hash2(i, 4) - .5), 1); if (S.sm.count < 14) { const [a, b] = at(R.get(i + 3), s * (HALF + 3)); set(S.sm, a, p.y + MAP.bh * .85, b, p.h - s * Math.PI / 2, 1); } }
      if (i % 61 === 30 && S.pier.count < 6) { const s = hash2(i, 6) < .5 ? 1 : -1, [x, z] = at(p, s * (HALF + 5)); set(S.pier, x, p.y + .1, z, p.h - s * Math.PI / 2, 1); }
      if (i > 45 && i % 14 === 0 && !this.cones.has(i)) { const k = i / 14, e = ((k & 1) * 2 - 1) * (2.5 + hash2(k, 21) * 6.5), [x, z] = at(p, e); this.cones.set(i, { x, z, y: p.y + .01, i }); } }
    for (const k of this.cones.keys()) if (k < ci - 14) this.cones.delete(k); for (const o of [S.hut, S.pier, S.sm]) o.instanceMatrix.needsUpdate = true;
  }
  // araba dubaya değdi mi / sıyırdı mı
  touch(P) {
    if (this.id !== 'gol') return 0; const c = Math.cos(P.h), s = Math.sin(P.h), hl = (P.c.L || 2.12) + .32, hw = (P.c.W || .86) + .2; let r = 0; for (const [k, o] of this.cones) { const dx = o.x - P.x, dz = o.z - P.z; if (o.gone || dx * dx + dz * dz > 30) continue; const f = dx * s + dz * c, l = dx * c - dz * s; if (Math.abs(f) < hl && Math.abs(l) < hw) { const vx = s * P.u + c * P.v, vz = c * P.u - s * P.v; this.fly.push({ x: o.x, y: o.y, z: o.z, vx: vx * 1.05 + (Math.random() - .5) * 3, vy: 2.2 + P.speed * .14, vz: vz * 1.05 + (Math.random() - .5) * 3, a: 0, w: 6 + Math.random() * 8, t: 3.5 }); o.gone = 1; r = 1; } else if (Math.abs(f) < hl + 1 && Math.abs(l) < hw + .9) { if (!o.near) o.near = 1; } else if (o.near === 1) { o.near = 2; r = r || 2; } } return r; /* sıyırma, dubaya değmeden geçip gidince sayılır */
  }
  // ---------- peri bacaları ----------
  peri() {
    const mk = (seed, N, M) => { const r = makeRng(seed), kind = seed % 3, off = seed * 3.1, G = new Geo(), one = (x0, z0, H, Rb, cap) => { const pr = t => { const body = Rb * (Math.pow(1 - t, .62) * .72 + .28) * (1 + .1 * Math.sin(t * 9 + off)); if (!cap) return Rb * Math.pow(Math.max(0, 1 - t), .7) * (1 + .1 * Math.sin(t * 8 + off)) + .02; if (t < .74) return body * (1 - .34 * smooth(.45, .74, t)); if (t < .8) return Rb * lerp(.4, .66, smooth(.74, .8, t)); return Rb * .68 * Math.sqrt(Math.max(0, 1 - ((t - .8) / .2) ** 2)) + .02; }; const g = gridGeo((u, v) => { const a = -u * TAU, t = v, R = pr(t) * (.82 + fbm(Math.cos(a) * 1.3 + off, Math.sin(a) * 1.3 + t * 3 + off, 3) * .4); return [x0 + Math.cos(a) * R, t * H - .8, z0 + Math.sin(a) * R]; }, N, M), P = g.attributes.position, c = []; for (let i = 0; i < P.count; i++) { const t = (P.getY(i) + .8) / H, b = vnoise(t * 9 + off, 3) * .5 + vnoise(t * 26, off) * .3, cp = cap && t > .755; c.push(...(cp ? [.34, .27, .23] : [lerp(.86, .7, b), lerp(.7, .53, b), lerp(.54, .4, b)])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.add(g); if (N > 12 && H > 6) for (let k = 0; k < 3; k++) { const a = r() * TAU, t = .18 + r() * .34, R = pr(t) * .93; G.add(new THREE.CircleGeometry(.32 + r() * .2, 10).scale(1, 1.35, 1), M4(x0 + Math.cos(a) * R * 1.06, t * H - .8, z0 + Math.sin(a) * R * 1.06, 0, Math.PI / 2 - a), [.09, .06, .05]); } };
      if (kind === 0) one(0, 0, 10, 2.5, true); else if (kind === 1) { one(0, 0, 11, 2.8, true); one(3, 1.2, 7.4, 2, true); one(-2.4, 1.8, 6, 1.9, false); } else { one(0, 0, 9, 3.6, false); one(3.4, -1, 6.2, 2.4, false); } return G.build(); };
    const m = patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'rock'), out = { near: [], far: [], bal: [] }; for (const sd of [3, 4, 5, 6]) { out.near.push(this.inst(mk(sd, 18, 20), m, 40)); out.far.push(this.inst(mk(sd, 8, 9), m, 120, false)); }
    const pal = [[[.9, .12, .1], [.98, .82, .2]], [[.1, .32, .72], [.95, .95, .95]], [[.95, .5, .08], [.55, .1, .3]], [[.1, .55, .42], [.98, .88, .4]]]; for (const [a, b] of pal) { const G = new Geo(), g = gridGeo((u, v) => { const t = v * Math.PI * .93, R = 7 * Math.sin(t) * (1 - .24 * smooth(.45, 1, v)) + .9 * smooth(.9, 1, v), an = u * TAU, k = 1 + .025 * Math.cos(an * 16); return [Math.cos(an) * R * k, 8.5 - v * 17 + Math.sin(v * Math.PI) * 1.5, Math.sin(an) * R * k]; }, 32, 16), c = [], n = g.attributes.uv; for (let i = 0; i < n.count; i++) { const q = Math.floor(n.getX(i) * 15.999), z = n.getY(i), k = z > .42 && z < .56 ? (q + 1) & 1 : q & 1; c.push(...(k ? a : b)); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); G.add(g).add(new THREE.BoxGeometry(1.5, 1.2, 1.5), M4(0, -11.6, 0), [.3, .18, .09]); for (const x of [-.7, .7]) for (const z of [-.7, .7]) G.add(new THREE.CylinderGeometry(.03, .03, 3.4, 4), M4(x, -9.7, z), [.15, .12, .1]); out.bal.push(this.inst(G.build(), patch(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: .04 }), 'balon'), 5, false)); } return out;
  }
  tile(o, r, x0, z0, H, D) { o.rocks = null; if (!MAP.rock) return; o.rocks = []; for (let t = 0; t < 24; t++) { const x = x0 + r() * TILE, z = z0 + r() * TILE, d = D(x, z), q = r(), s = r(), a = r(), k = r(), f = fbm(x / 48 + 7, z / 48, 2); if (d < 15.5 || q > smooth(.36, .62, f) * .95 + .05) continue; const sc = Math.min(.5 + s * s * 1.15, (d - 8.5) / 5); if (o.rocks.some(b => Math.hypot(b.x - x, b.z - z) < (b.s + sc) * 3.4)) continue; o.rocks.push({ x, y: H(x, z) - .5, z, s: sc, r: a * TAU, k: k * 4 | 0 }); } }
  placePeri(px, pz, ci, fx, fz, set) { const S = this.sets.peri; for (const o of [...S.near, ...S.far]) o.count = 0; for (const o of this.W.tiles.values()) for (const t of o.rocks || []) { const dx = t.x - px, dz = t.z - pz; if (dx * fx + dz * fz < -46) continue; const n = Math.hypot(dx - fx * 30, dz - fz * 30) < 88 ? S.near[t.k] : S.far[t.k], cap = n === S.near[t.k] ? 40 : 120; if (n.count < cap) set(n, t.x, t.y, t.z, t.r, t.s); else if (S.far[t.k].count < 120) set(S.far[t.k], t.x, t.y, t.z, t.r, t.s); } for (const o of [...S.near, ...S.far]) o.instanceMatrix.needsUpdate = true; }
  // ---------- ortak ----------
  place(px, pz, ci, fx, fz, set) { if (this.id === 'mahalle') this.placeCity(px, pz, ci, set); else if (this.id === 'gol') this.placeLake(px, pz, ci, set); else if (this.id === 'peri') this.placePeri(px, pz, ci, fx, fz, set); }
  update(dt, px, py, pz, ci) {
    const n = this.W.night, t = U.uTime.value, m = this._m || (this._m = new THREE.Matrix4()), q = this._q || (this._q = new THREE.Quaternion()), v = this._v || (this._v = new THREE.Vector3()), s = this._s || (this._s = new THREE.Vector3()), ax = this._a || (this._a = new THREE.Vector3(0, 1, 0));
    if (this.id === 'mahalle') { const S = this.sets.mahalle; for (const x of S.mats) x.emissiveIntensity = lerp(.04, 1.25, smooth(.1, .8, n)); S.pool.material.opacity = .62 * smooth(.15, .85, n); S.pool.visible = n > .16; S.halo.material.opacity = smooth(.1, .8, n) * .9; S.halo.visible = n > .12; }
    if (this.id === 'peri') { const S = this.sets.peri; for (const b of S.bal) { b.count = 0; b.material.emissiveIntensity = .05 + n * .22; } const j0 = Math.floor((ci - 20) / 22); for (let j = j0; j < j0 + 18; j++) { if (hash2(j, 91) > .82) continue; const i = clamp(j * 22, this.W.road.base, this.W.road.end), p = this.W.road.get(i), a = hash2(j, 92), b = hash2(j, 93), e = (a < .5 ? -1 : 1) * (48 + b * 190), I = S.bal[j & 3], y = p.y + 42 + hash2(j, 94) * 78 + Math.sin(t * .22 + j * 2) * 5; if (I.count >= 5) continue; q.setFromAxisAngle(ax, t * .05 + j); const k = .9 + b * .6; I.setMatrixAt(I.count++, m.compose(v.set(p.x + Math.cos(p.h) * e + Math.sin(t * .05 + j) * 8, y, p.z - Math.sin(p.h) * e), q, s.set(k, k, k))); } for (const b of S.bal) b.instanceMatrix.needsUpdate = true; }
    if (this.id === 'gol') { const I = this.sets.gol.cone; I.count = 0; q.identity(); s.set(1.15, 1.15, 1.15); for (const o of this.cones.values()) if (!o.gone && I.count < 32) I.setMatrixAt(I.count++, m.compose(v.set(o.x, o.y, o.z), q, s)); for (const f of this.fly) { f.t -= dt; f.vy -= 9.8 * dt; f.x += f.vx * dt; f.z += f.vz * dt; f.y += f.vy * dt; if (f.y < py + .12 && f.vy < 0) { f.y = py + .12; f.vy *= -.35; f.vx *= .72; f.vz *= .72; f.w *= .6; } f.a += f.w * dt; ax.set(f.vz, 0, -f.vx).normalize(); if (ax.lengthSq() < .1) ax.set(1, 0, 0); q.setFromAxisAngle(ax, f.a); if (I.count < 40) I.setMatrixAt(I.count++, m.compose(v.set(f.x, f.y, f.z), q, s)); } ax.set(0, 1, 0); this.fly = this.fly.filter(f => f.t > 0); I.instanceMatrix.needsUpdate = true; }
  }
}

// ---------- araba gövdesi: kesit eğrilerinden örülür (özgün tasarım) ----------
const BODY = {
  boran: { nose: 2.08, tail: -2.3, cowl: .86, rf: .16, rr: -.78, deck: -1.36, roof: 1.37, hood: [[2.08, .70], [1.98, .765], [1.4, .845], [.86, .925]], trunk: [[-1.3, .965], [-1.6, .972], [-2.16, .955], [-2.3, .90]], belt: .925, fl: 0, spoiler: 0, rack: 1 },
  tipi: { nose: 2.1, tail: -2.24, cowl: .74, rf: .02, rr: -.62, deck: -1.62, roof: 1.285, hood: [[2.1, .62], [1.98, .70], [1.4, .80], [.74, .885]], trunk: [[-1.5, .945], [-1.75, .955], [-2.1, .95], [-2.24, .89]], belt: .885, fl: .03, spoiler: 1, rack: 0 },
  ayaz: { nose: 2.04, tail: -2.02, cowl: .84, rf: .18, rr: -1.5, deck: -1.93, roof: 1.42, hood: [[2.04, .72], [1.94, .79], [1.4, .87], [.84, .945]], trunk: [[-1.9, .955], [-1.94, .95], [-1.98, .94], [-2.02, .90]], belt: .945, fl: .05, spoiler: 2, rack: 0 },
};
Object.assign(BODY, {
  // yuvarlak hatlı aile sedanı; taksi aynı gövdeyi kullanır
  doruk: { nose: 2.17, tail: -2.27, cowl: 1.02, rf: .2, rr: -.86, deck: -1.6, roof: 1.47, hood: [[2.17, .70], [2.1, .775], [1.9, .845], [1.5, .925], [1.02, 1.0]], trunk: [[-1.54, 1.055], [-1.8, 1.075], [-2.12, 1.06], [-2.22, 1.02], [-2.27, .95]], belt: 1.0, fl: .012, spoiler: 0, rack: 0, hw: .86, cr: [.42, .2], mod: 1 },
  dolmus: { nose: 2.36, tail: -2.52, cowl: 1.72, rf: 1.12, rr: -2.26, deck: -2.47, roof: 2.14, hood: [[2.36, .84], [2.3, .93], [2.05, 1.06], [1.72, 1.17]], trunk: [[-2.42, 1.19], [-2.47, 1.185], [-2.5, 1.17], [-2.52, 1.12]], belt: 1.18, fl: 0, spoiler: 0, rack: 0, hw: .94, wb: .885, wr: .775, ry: .8, van: 1, cr: [.2, .1] },
  poyraz: { nose: 2.3, tail: -2.52, cowl: 1.0, rf: .28, rr: -.4, deck: -.62, roof: 1.74, hood: [[2.3, .86], [2.22, .96], [1.7, 1.06], [1.0, 1.12]], trunk: [[-.6, 1.12], [-1.2, 1.12], [-2.46, 1.12], [-2.52, 1.08]], belt: 1.12, fl: .04, spoiler: 0, rack: 0, hw: .9, wb: .82, wr: .66, ry: .84, pick: 1, lift: .09 },
  // --- arkadaş ekibinin arabaları: far ve stop imzaları tamamen bize ait
  // Kırağı: öne yatık camlı sedan, boydan boya ışık çizgisi ve altında buz sarkıtları
  kiragi: { nose: 2.14, tail: -2.26, cowl: 1.2, rf: .34, rr: -.8, deck: -1.5, roof: 1.5, hood: [[2.14, .80], [2.07, .865], [1.8, .945], [1.2, 1.035]], trunk: [[-1.44, 1.07], [-1.8, 1.085], [-2.16, 1.075], [-2.26, 1.0]], belt: 1.03, fl: .008, hw: .865, cr: [.36, .16], mod: 1, yz: 'buz' },
  // Lodos: kuyruğa kadar akan tavan, üç eğik rüzgâr çizgisi
  lodos: { nose: 2.24, tail: -2.32, cowl: .92, rf: -.02, rr: -1.02, deck: -2.0, roof: 1.395, hood: [[2.24, .735], [2.16, .795], [1.7, .87], [.92, .955]], trunk: [[-1.96, 1.05], [-2.1, 1.075], [-2.26, 1.09], [-2.32, 1.03]], belt: .955, fl: .035, hw: .88, cr: [.4, .19], mod: 1, yz: 'ruzgar', kk: 1, spl: [[.1, .5], [.53, .945]] },
  // Çığ: kısacık üç kapılı, üst üste kare lambalar, yanında zikzak
  cig: { nose: 1.84, tail: -1.72, cowl: .98, rf: .46, rr: -1.36, deck: -1.63, roof: 1.55, hood: [[1.84, .86], [1.78, .93], [1.5, .99], [.98, 1.04]], trunk: [[-1.6, 1.05], [-1.64, 1.045], [-1.68, 1.03], [-1.72, .97]], belt: 1.03, fl: .045, hw: .83, wr: .62, ry: .84, cr: [.14, .07], yz: 'kare', hb: 1, spl: [[.06, .36], [.41, .945]] },
  // Zemheri: çift kabin kamyonet, dikey lambalar, tavanda ışık barı
  zemheri: { nose: 2.5, tail: -2.74, cowl: 1.3, rf: .62, rr: -.72, deck: -.96, roof: 1.9, hood: [[2.5, 1.08], [2.43, 1.15], [2.0, 1.2], [1.3, 1.235]], trunk: [[-.94, 1.09], [-1.4, 1.09], [-2.7, 1.09], [-2.74, 1.06]], belt: 1.235, fl: .05, hw: .93, wb: .855, wr: .7, ry: .88, cr: [.12, .06], yz: 'dik', cift: 1, lift: .16, ws: 1.17, by: .1, spl: [[.06, .47], [.51, .945]] },
}); BODY.taksi = { ...BODY.doruk, taxi: 1 }; MODEL.govdeler(BODY);
const curve = (pts, x) => { if (pts[0][0] > pts[pts.length - 1][0]) pts = [...pts].reverse(); if (x <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) if (x <= pts[i + 1][0]) { const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]); return lerp(pts[i][1], pts[i + 1][1], t * t * (3 - 2 * t) * .4 + t * .6); } return pts[pts.length - 1][1]; };
// parametrik yama: f(u,v) -> [x,y,z]
function gridGeo(f, nu, nv, flip) {
  const p = [], id = [], uv = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; flip ? id.push(a, a + 1, b, a + 1, b + 1, b) : id.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); return g;
}
function rbox(w, h, d, r = .02, seg = 2) { const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; const R = Math.min(r, .4 * Math.min(w, h)); s.moveTo(-x, -h / 2 + 0); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2); s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2); const b = Math.min(R, d * .3); return new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: 0, bevelThickness: b, bevelSegments: seg, curveSegments: 4 }).translate(0, 0, -d / 2 + b); }

const PLAKA = { boran: '90 KAR 01', tipi: '90 TP 360', ayaz: '90 AYZ 40', doruk: '90 DRK 06', taksi: '90 T 5350', dolmus: '90 M 0034', poyraz: '90 PYR 58', kiragi: '90 KRG 27', lodos: '90 LDS 35', cig: '90 ÇIĞ 61', zemheri: '90 ZMH 25' };
const W4 = M4;
class CarModel {
  constructor(id, color, plaka) {
    const B = BODY[id], c = CARS[id]; this.id = id; this.g = new THREE.Group(); this.body = new THREE.Group(); this.g.add(this.body);
    const RV = RW * (B.ws || 1), ax = [c.a, -c.b], RA = .385 * (B.ws || 1), FL = B.fl; this.ax = ax; const paint = new Geo(), glass = new Geo(), dark = new Geo(), chrome = new Geo(), snow = new Geo(), lampR = new Geo(), lampW = new Geo(), amber = new Geo(), rev = new Geo();
    // --- alt gövde
    const topY = l => l >= B.cowl ? curve(B.hood, l) : l <= B.trunk[0][0] ? curve(B.trunk, l) : B.belt + .012;
    const shY = l => topY(l) - (l > B.cowl || l < B.trunk[0][0] ? .035 : .012);
    const halfW = l => { const c0 = B.cr || [.16, .085]; let w = B.hw || .842; if (l > 1.2) w -= .075 * ((l - 1.2) / (B.nose - 1.2)) ** 2; if (l < -1.5) w -= .055 * ((l + 1.5) / (B.tail + 1.5)) ** 2; const e = Math.min(B.nose - l, l - B.tail); if (e < c0[0]) w -= c0[1] * (1 - Math.sqrt(Math.max(0, 1 - (1 - e / c0[0]) ** 2))); for (const a of ax) w += (.024 + FL) * Math.exp(-(Math.abs((l - a) / .47) ** 5)); return w; };
    const botY = l => { let y = .215 + (B.lift || 0); if (l > 1.65) y += .05 * (l - 1.65) / .4; if (l < -1.75) y += .09 * (-1.75 - l) / .5; for (const a of ax) { const d = Math.abs(l - a); if (d < RA) y = Math.max(y, RV + .012 + Math.sqrt(RA * RA - d * d)); } return y; };
    const cols = new Set(); for (let i = 0; i <= 74; i++) cols.add(+(lerp(B.tail, B.nose, i / 74)).toFixed(4)); for (const a of ax) for (let i = 0; i <= 22; i++) cols.add(+(a - RA * Math.cos(i / 22 * Math.PI) * .9999).toFixed(4)); for (const a of ax) for (const s of [-1, 1]) cols.add(+(a + s * (RA + .001)).toFixed(4)); for (let i = 0; i <= 6; i++) { cols.add(+(B.nose - .16 * (i / 6) ** 2).toFixed(4)); cols.add(+(B.tail + .16 * (i / 6) ** 2).toFixed(4)); }
    const LS = [...cols].sort((a, b) => a - b), key = (l) => { const w = halfW(l), b = botY(l), s = shY(l), t = topY(l), m = Math.max(b + .02, .60); return [[w - .06, b], [w - .012, Math.min(b + .05, m)], [w, lerp(b, m, .55)], [w + .004, m], [w - .006, lerp(m, s, .45)], [w - .018, lerp(m, s, .82)], [w - .045, s - .006], [w - .1, lerp(s, t, .35)], [w * .62, lerp(s, t, .8)], [w * .3, t], [0, t + .004]]; };
    const sec = (l, p) => { const K = key(l), q = p * (K.length - 1), i = Math.min(K.length - 2, q | 0), t = q - i, P = j => K[clamp(j, 0, K.length - 1)], cr = d => { const a = P(i - 1)[d], b = P(i)[d], c2 = P(i + 1)[d], e = P(i + 2)[d]; const m1 = (c2 - a) * .5, m2 = (e - b) * .5, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c2 + (t3 - t2) * m2; }; return [Math.max(0, cr(0)), cr(1)]; };
    this.sec = sec; const NP = 28, sideAt = (l, y) => { let lo = 0, hi = .62; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; sec(l, m)[1] < y ? lo = m : hi = m; } return sec(l, lo)[0]; };
    paint.add(gridGeo((u, v) => { const l = LS[Math.round(v * (LS.length - 1))], s = u * 2 - 1, [x, y] = sec(l, 1 - Math.abs(s)); return [Math.sign(s) * x, y, l]; }, NP * 2, LS.length - 1));
    for (const [l, f] of [[B.nose, 0], [B.tail, 1]]) paint.add(gridGeo((u, v) => { const [x, y] = sec(l, v); return [x * (u * 2 - 1), y, l]; }, 6, NP, !!f));
    // çamurluk içi + taban
    for (const a of ax) for (const s of [-1, 1]) { const w = halfW(a) - .012; dark.add(gridGeo((u, v) => { const t = lerp(-.32, Math.PI + .32, u); return [s * lerp(w, .5, v), Math.max(.2, RV + .012 + Math.sin(t) * RA), a + Math.cos(t) * RA]; }, 24, 1, s < 0), null, [.018, .02, .024]).add(new THREE.CircleGeometry(RA, 20), M4(s * .5, RV + .012, a, 0, s * Math.PI / 2), [.015, .016, .018]); }
    dark.add(new THREE.PlaneGeometry(1.5, B.nose - B.tail - .2), M4(0, .235 + (B.cift ? B.lift : 0), (B.nose + B.tail) / 2, Math.PI / 2), [.015, .016, .018]);
    // --- kabin
    const K1 = (B.hw || .842) / .842, wb = B.wb || .772 * K1, wr = B.wr || .585 * K1, yb = B.belt, yr = B.roof - .055, FR = B.cowl, F2 = B.rf, R2 = B.rr, RR = B.deck, bow = b => Math.pow(b, 1.18);
    const sd = (a, b, o = 0) => { const l = lerp(lerp(RR, R2, b), lerp(FR, F2, b), a), e = Math.min(a, 1 - a), x = lerp(wb, wr, bow(b)) - .035 * Math.pow(1 - Math.min(1, e / .28), 2) + .012 * Math.sin(b * Math.PI); return [x + o, lerp(yb, yr, b) + o * .35, l]; };
    const ws = (u, b, o = 0) => { const s = u * 2 - 1, p = sd(1, b), bulge = .13 * (1 - s * s) * (1 - b * .35); return [s * (p[0]), p[1] + o * .6 + .012 * (1 - s * s) * b, p[2] + bulge + o]; };
    const rw = (u, b, o = 0) => { const s = u * 2 - 1, p = sd(0, b), bulge = .09 * (1 - s * s) * (1 - b * .4); return [s * p[0], p[1] + o * .6 + .012 * (1 - s * s) * b, p[2] - bulge - o]; };
    const rf = (u, a, o = 0) => { const s = u * 2 - 1, e = sd(a, 1), f = ws(u, 1), r = rw(u, 1), z = lerp(r[2], f[2], a), k = Math.pow(1 - Math.abs(s) ** 3.2, .8) * Math.pow(Math.max(0, 1 - Math.abs(a * 2 - 1) ** 5), .7); return [s * lerp(lerp(r[0] / (s || 1), f[0] / (s || 1), a), e[0], .999) || 0, yr + .012 * (1 - s * s) + k * .05 + o, z]; };
    const rfS = (u, a, o = 0) => { const p = rf(u, a, o); if (Math.abs(u - .5) < 1e-6) p[0] = 0; return p; };
    for (const s of [-1, 1]) { const mir = f => (u, v) => { const p = f(u, v); return [p[0] * s, p[1], p[2]]; }; paint.add(gridGeo(mir((a, b) => sd(a, b)), 20, 10, s > 0 ? false : true)); }
    paint.add(gridGeo((u, b) => ws(u, b), 18, 8, true)).add(gridGeo((u, b) => rw(u, b), 18, 8)).add(gridGeo((u, a) => rfS(u, a), 20, 16));
    // camlar + siyah fitil
    const box = (f, a0, a1, b0, b1, o) => (u, v) => f(lerp(a0, a1, u), lerp(b0, b1, v), o), hatch = id === 'ayaz' || !!B.hb;
    for (const s of [-1, 1]) { const mir = f => (u, v) => { const p = f(u, v); return [p[0] * s, p[1], p[2]]; };
      const spl = B.spl || (B.van ? [[.03, .2], [.225, .4], [.425, .6], [.625, .8], [.83, .955]] : B.pick ? [[.12, .93]] : B.mod ? [[.05, .155], [.185, .53], [.56, .945]] : hatch ? [[.045, .235], [.265, .585], [.615, .945]] : id === 'tipi' ? [[.09, .33], [.365, .93]] : [[.075, .455], [.49, .935]]);
      dark.add(gridGeo(mir(box(sd, .03, .965, .05, .93, .004)), 18, 4, s < 0), null, [.012, .013, .015]); for (const [a0, a1] of spl) glass.add(gridGeo(mir(box(sd, a0, a1, .1, .88, .008)), 12, 4, s < 0)); }
    dark.add(gridGeo(box(ws, .035, .965, .02, .965, .004), 16, 4, true), null, [.012, .013, .015]).add(gridGeo(box(rw, .06, .94, .06, .94, .004), 16, 4), null, [.012, .013, .015]);
    glass.add(gridGeo(box(ws, .06, .94, .07, .925, .008), 16, 6, true)).add(gridGeo(box(rw, .1, .9, .12, .885, .008), 16, 6));
    // --- çizgiler, kapı kolları, pervaz
    const strip = (l0, y0, l1, y1, w, col, o = .003, n = 14) => { for (const s of [-1, 1]) { const dl = l1 - l0, dy = y1 - y0, L = Math.hypot(dl, dy), nx = -dy / L * w / 2, ny = dl / L * w / 2; dark.add(gridGeo((u, v) => { const l = lerp(l0, l1, u) + nx * (v * 2 - 1), y = lerp(y0, y1, u) + ny * (v * 2 - 1); return [s * (sideAt(l, y) + o), y, l]; }, n, 1, (dl > 0) === (s < 0)), null, col); } };
    const K = [.02, .022, .026], doorF = FR - .1, doorM = B.cift ? .04 : B.hb ? -.5 : B.van ? .72 : B.pick ? -.36 : B.mod ? -.22 : hatch ? -.38 : id === 'tipi' ? -.62 : -.3; strip(doorF, .27, doorF, yb - .02, .009, K); strip(doorM, .27, doorM, yb - .02, .009, K); if (B.cift) strip(-.86, .4, -.84, yb - .02, .009, K); else if (id !== 'tipi' && !B.pick && !B.hb) strip(B.van ? -.5 : -.92, B.van ? .27 : .72, B.van ? -.5 : -.86, yb - .02, .009, K);
    if (B.van) { for (const [y, w, c] of [[.98, .16, [.05, .2, .62]], [.86, .035, [.8, .08, .08]]]) strip(B.tail + .1, y, B.nose - .34, y, w, c, .006, 60); } else if (!B.mod && !B.yz) strip(ax[1] + .45, .485 + (B.lift || 0), ax[0] - .45, .485 + (B.lift || 0), .06, [.05, .053, .058], .012, 20); if (B.taxi) for (let i = 0; i < 34; i++) for (const j of [0, 1]) if ((i + j) & 1) strip(-1.02 + i * .056, .74 + j * .05, -1.02 + (i + 1) * .056, .74 + j * .05, .05, [.02, .02, .02], .005, 1); strip(ax[1] + .42 + (B.ws ? .06 : 0), .27 + (B.lift || 0), ax[0] - .42 - (B.ws ? .06 : 0), .27 + (B.lift || 0), .08, [.03, .032, .036], .01, 20);
    if (B.yz === 'buz') strip(ax[1] + .44, .4, ax[0] - .44, .4, .018, [.62, .66, .7], .008, 20);
    if (B.yz === 'ruzgar') for (let i = 0; i < 3; i++) strip(ax[0] - .5 - i * .075, .56, ax[0] - .62 - i * .075, .74, .028, K, .006, 4);
    if (B.yz === 'kare') { const Z = [[.64, .66], [.44, .8], [.26, .62], [.02, .84], [-.2, .6], [-.5, .87], [-.72, .66]]; for (let i = 0; i < 6; i++) strip(...Z[i], ...Z[i + 1], .05, [.88, .9, .93], .007, 8); }
    for (const s of [-1, 1]) { for (const l of B.cift ? [doorM + .2, -.68] : B.hb ? [doorM + .22] : id === 'tipi' || B.pick ? [doorM + .22] : B.van ? [doorM + .2, .5] : [doorM + .2, -.72]) dark.add(rbox(.15, .032, .03, .012), M4(s * (sideAt(l, .76) + .012), .765, l, 0, Math.PI / 2), [.03, .032, .036]);
      const mx = sideAt(FR - .28, .9) + .12; paint.add(rbox(.2, .125, .1, .035, 3), M4(s * mx, yb + .075, FR - .3, 0, s * .12)); chrome.add(new THREE.PlaneGeometry(.17, .095), M4(s * mx, yb + .075, FR - .352, 0, Math.PI + s * .12)); dark.add(rbox(.1, .03, .05, .01), M4(s * (mx - .1), yb + .025, FR - .29), [.03, .032, .036]); }
    // --- tamponlar
    const bump = (l, dir, y, h) => gridGeo((u, v) => { const s = u * 2 - 1, a = v * TAU, wz = .83 * K1 + FL * .6 - (B.mod ? .05 : B.cift ? .13 : 0), x = s * wz, rnd = Math.pow(Math.abs(s), B.mod ? 4 : 7) * (B.mod ? .3 : .2), cy = Math.sin(a), cz = Math.cos(a), sq = q => Math.sign(q) * Math.pow(Math.abs(q), .45); return [x, y + (B.by || 0) + sq(cy) * h / 2, l + dir * (sq(cz) * .085 - rnd)]; }, 26, 16, dir > 0);
    paint.add(bump(B.nose - .03, 1, .44, .24)); paint.add(bump(B.tail + .03, -1, .47, .24)); if (!B.mod && !B.yz) for (const [l, d, y] of [[B.nose - .02, 1, .46], [B.tail + .02, -1, .49]]) dark.add(bump(l + d * .006, d, y, .055), null, [.035, .037, .042]); dark.add(bump(B.nose - .05, 1, .27, .1), null, [.03, .032, .036]).add(bump(B.tail + .06, -1, .30, .12), null, [.03, .032, .036]);
    // --- ön yüz
    const zf = B.nose + .004, hy = B.hood[0][1] - .06, KX = o => M4(0, 0, 0, 0, 0, 0, K1, 1, 1).multiply(o);
    // gövdeyi saran far/stop: t 0..1 önden köşeye, köşeden yana
    const wrap = (end, x0, back, yc, h0, h1, o) => (s, G, col, t0 = 0, t1 = 1, v0 = 0, v1 = 1) => { const dir = end > 0 ? 1 : -1, zE = end > 0 ? B.nose : B.tail; G.add(gridGeo((u, v) => { const t = lerp(t0, t1, u), h = lerp(h0, h1, t), y = yc + (end > 0 ? t * .055 : t * .02) + (lerp(v0, v1, v) - .5) * h, xe = sideAt(zE - dir * .002, y); let x, z; if (t < .5) { x = lerp(x0, xe, t * 2); z = zE + dir * o; } else { z = zE - dir * (t - .5) * 2 * back; x = sideAt(z, y) + o; } return [s * x, y, z]; }, 22, 4, (s > 0) !== (end > 0)), null, col); };
    if (B.yz) this.yuz(B, { wrap, zf, hy, zr: B.tail - .004, ry: B.ry || B.trunk[B.trunk.length - 1][1] - .1, dark, chrome, lampW, lampR, amber, rev, paint, snow, ax });
    else if (B.mod) {
      const hl = wrap(1, .37, .46, hy - .03, .15, .075, .006), hi = wrap(1, .395, .38, hy - .03, .112, .05, .012); for (const s of [-1, 1]) { hl(s, dark, [.03, .034, .04]); hi(s, lampW, [1, 1, 1], .04, .62); hi(s, amber, [1, 1, 1], .66, .95); }
      dark.add(rbox(.66, .075, .03, .02), M4(0, hy - .02, zf), [.02, .022, .026]); chrome.add(rbox(.62, .014, .02, .005), M4(0, hy - .02, zf + .014)); dark.add(rbox(.92, .15, .03, .04), M4(0, .4, B.nose + .052), [.02, .022, .026]); for (let i = 0; i < 3; i++) dark.add(rbox(.86, .012, .03, .004), M4(0, .36 + i * .04, B.nose + .06), [.07, .075, .08]); for (const s of [-1, 1]) lampW.add(new THREE.CylinderGeometry(.045, .045, .03, 16), M4(s * .6, .4, B.nose + .02, Math.PI / 2));
    } else { dark.add(rbox(1.42, .15, .03, .02), KX(M4(0, hy - .005, zf)), [.02, .022, .026]); for (let i = 0; i < 4; i++) dark.add(rbox(.6, .012, .03, .004), M4(0, hy - .05 + i * .03, zf + .012), [.07, .075, .08]);
    for (const s of [-1, 1]) { chrome.add(rbox(.34, .13, .03, .025), KX(M4(s * .52, hy - .004, zf + .008))); lampW.add(rbox(.3, .1, .03, .02), KX(M4(s * .52, hy - .004, zf + .018))); amber.add(rbox(.07, .12, .1, .015), KX(M4(s * .73, hy - .004, zf - .035))); lampW.add(rbox(.15, .055, .03, .02), M4(s * .52, .385, B.nose + .052)); } }
    // --- arka yüz
    const zr = B.tail - .004, ry = B.ry || B.trunk[B.trunk.length - 1][1] - (B.mod ? .1 : .13);
    if (B.yz) ; else if (B.mod) { const tl = wrap(-1, .4, .34, ry + .005, .17, .13, .006); for (const s of [-1, 1]) { tl(s, lampR, [1, 1, 1]); const t2 = wrap(-1, .4, .34, ry + .005, .17, .13, .011); t2(s, amber, [1, 1, 1], .28, .5, .62, .84); t2(s, rev, [1, 1, 1], .1, .26, .14, .4); } chrome.add(rbox(.62, .018, .02, .006), M4(0, ry + .055, zr - .004)); dark.add(rbox(.56, .15, .02, .03), M4(0, ry - .055, zr - .002), [.05, .053, .06]); }
    else dark.add(rbox(B.van ? 1.72 : 1.5 * K1, .19, .03, .02), M4(0, ry, zr), [.03, .032, .036]);
    if (!B.mod && !B.yz) for (const s of [-1, 1]) { const M4 = (x, ...a) => W4(x * K1, ...a); lampR.add(rbox(.36, .15, .04, .02), M4(s * .56, ry, zr - .01)); lampR.add(rbox(.05, .15, .12, .015), M4(s * .735, ry, zr + .03)); amber.add(rbox(.355, .045, .045, .01), M4(s * .56, ry + .05, zr - .012)); rev.add(rbox(.1, .055, .045, .01), M4(s * .42, ry - .035, zr - .013)); for (let i = 1; i < 5; i++) dark.add(new THREE.BoxGeometry(.004, .15, .044), M4(s * (.38 + i * .072), ry, zr - .012), [.05, .004, .004]); }
    dark.add(new THREE.BoxGeometry(1.3, .008, .02), M4(0, ry + .105, zr - .004), K);
    const plc = Tex.canvas(256, 64), pl = this.plT = Tex.from(plc, true, false); this.plaka = t => { const g = plc.getContext('2d'), w = 256, h = 64; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1246a8'; g.fillRect(0, 0, 26, h); g.fillStyle = '#fff'; g.font = '700 17px Overpass, Arial'; g.fillText('TR', 2, 56); g.fillStyle = '#111'; g.font = '800 45px Overpass, Arial'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(t || PLAKA[id], 142, 36, 218); g.strokeStyle = '#111'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); pl.needsUpdate = true; }; this.plaka(plaka);
    const pg = new THREE.PlaneGeometry(.5, .12), pm = patch(new THREE.MeshLambertMaterial({ map: pl }), 'plain'), p1 = new THREE.Mesh(pg, pm), p2 = new THREE.Mesh(pg, pm); p1.position.set(0, ry - (B.mod ? .055 : .005), zr - .026); p1.rotation.y = Math.PI; p2.position.set(0, .4 + (B.by || 0), B.nose + .083); if (B.yz) p1.position.y = this.py; this.body.add(p1, p2);
    const bd = Tex.text(256, 48, (g, w, h) => { g.fillStyle = B.yz === 'buz' ? '#1d2830' : '#dfe4ea'; g.font = 'italic 800 40px Overpass, Arial'; g.textBaseline = 'middle'; g.fillText(CARS[id].ad.toUpperCase(), 8, 27); }), bm = new THREE.Mesh(new THREE.PlaneGeometry(.3, .056), patch(new THREE.MeshLambertMaterial({ map: bd, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }), 'plain')); bm.position.set(.44 * K1, ry + (B.mod ? .118 : .135), zr - .003 + (B.mod ? -.006 : .012)); if (B.van || B.pick) bm.position.y = ry + .16, bm.position.z = zr - .004; if (B.yz) bm.position.set(...this.bp); bm.rotation.set(0, Math.PI, 0); this.body.add(bm);
    for (const x of id === 'boran' ? [.5] : [.46, .57]) chrome.add(new THREE.CylinderGeometry(.032, .032, .16, 12, 1, true), M4(x, .245 + (B.cift ? .13 : 0), B.tail + .0, Math.PI / 2)), dark.add(new THREE.CircleGeometry(.03, 12), M4(x, .245 + (B.cift ? .13 : 0), B.tail - .07, 0, Math.PI), [.005, .005, .005]); this.exh = [id === 'boran' ? .5 : .52, .25, B.tail - .1];
    // --- ekler
    if (B.spoiler === 1) { paint.add(gridGeo((u, v) => { const s = u * 2 - 1, a = v * TAU; return [s * .74, 1.075 - Math.abs(s) ** 6 * .05 + Math.sin(a) * .014, B.tail + .16 + Math.cos(a) * .11]; }, 20, 12, false)); for (const s of [-1, 1]) paint.add(rbox(.04, .13, .12, .012), M4(s * .52, 1.01, B.tail + .18)); }
    if (B.spoiler === 2) { paint.add(gridGeo((u, v) => { const s = u * 2 - 1, a = v * TAU; return [s * .56, B.roof - .045 + Math.sin(a) * .02, B.rr - .14 + Math.cos(a) * .17]; }, 16, 12, false)); chrome.add(rbox(1.1, .03, .03, .01), M4(0, .56, B.nose + .1)); for (const x of [-.42, -.15, .15, .42]) { dark.add(new THREE.CylinderGeometry(.095, .08, .09, 18), M4(x, .665, B.nose + .1, Math.PI / 2), [.03, .032, .036]); lampW.add(new THREE.CylinderGeometry(.082, .082, .02, 18), M4(x, .665, B.nose + .146, Math.PI / 2)); } for (const s of [-1, 1]) for (const a of ax) dark.add(rbox(.02, .26, .24, .006), M4(s * .8, .24, a - .42, 0, Math.PI / 2 * 0 + Math.PI / 2), [.45, .03, .03]); }
    if (B.rack) { for (const l of [.0, -.62]) dark.add(rbox(1.2, .025, .04, .008), M4(0, B.roof + .075, l), [.05, .052, .056]); for (const s of [-1, 1]) for (const l of [.0, -.62]) dark.add(rbox(.03, .1, .05, .008), M4(s * .56, B.roof + .02, l), [.05, .052, .056]);
      for (const [x, col] of [[-.3, [.85, .1, .08]], [-.19, [.85, .1, .08]], [.12, [.1, .35, .75]], [.23, [.1, .35, .75]]]) dark.add(gridGeo((u, v) => { const l = lerp(-1.05, .62, v), k = v > .88 ? (v - .88) / .12 : 0, a = u * TAU, sq = q => Math.sign(q) * Math.pow(Math.abs(q), .4); return [x + sq(Math.cos(a)) * .036 * (1 - k * k * .7), B.roof + .103 + k * k * .085 + sq(Math.sin(a)) * .009, l]; }, 10, 26), null, col); }
    if (B.mod && B.yz !== 'ruzgar') paint.add(gridGeo((u, v) => { const s = u * 2 - 1, a = v * TAU; return [s * (B.yz ? .5 : .6), B.trunk[2][1] + .012 + Math.sin(a) * .01, B.tail + .1 + Math.abs(s) ** 3 * .05 + Math.cos(a) * .045]; }, 16, 8, false));
    const board = (t, w, h, bg, fg, em) => { const x = Tex.text(512, Math.round(512 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = `900 ${H * .74 | 0}px Overpass, Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, W / 2, H * .54, W * .92); }), m = patch(new THREE.MeshLambertMaterial({ map: x, emissive: 0xffffff, emissiveMap: x, emissiveIntensity: em }), 'plain'); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); };
    if (B.taxi) { dark.add(rbox(.62, .035, .2, .01), M4(0, B.roof + .025, -.25), [.05, .05, .055]); amber.add(rbox(.6, .16, .13, .03), M4(0, B.roof + .12, -.25)); for (const f of [1, -1]) { const o = board('TAKSİ', .54, .12, '#ffd21f', '#111', .75); o.position.set(0, B.roof + .12, -.25 + f * .068); o.rotation.y = f > 0 ? 0 : Math.PI; this.body.add(o); } }
    if (B.van) { const o = board('KARDÜZÜ - SANAYİ', 1.16, .15, '#0b4ea2', '#fff', .45); o.position.set(0, B.roof + .09, B.rf - .02); this.body.add(o); dark.add(rbox(1.22, .19, .1, .02), M4(0, B.roof + .09, B.rf - .078), [.05, .05, .055]); const q = board('ARKAYI BEŞLEYELİM', 1.05, .13, '#ffffff', '#b3141d', .1); q.position.set(0, B.belt + .1, B.tail - .035); q.rotation.y = Math.PI; q.position.y = 1.075; this.body.add(q); chrome.add(rbox(1.5, .05, .06, .02), M4(0, .33, B.tail - .1)); for (const s of [-1, 1]) dark.add(rbox(.03, .05, 2.9, .01), M4(s * .62, B.roof + .035, -.6), [.4, .42, .45]); }
    if (B.pick) { dark.add(new THREE.BoxGeometry(1.44, .02, 1.72), M4(0, B.belt + .012, -1.56), [.02, .021, .024]); for (const s of [-1, 1]) { chrome.add(new THREE.CylinderGeometry(.028, .028, .62, 10), M4(s * .6, B.belt + .3, -.74, .22)); chrome.add(new THREE.CylinderGeometry(.022, .022, 1.3, 10), M4(s * .6, B.belt + .34, -1.32, Math.PI / 2 - .42)); lampW.add(new THREE.CylinderGeometry(.075, .075, .05, 16), M4(s * .3, B.belt + .66, -.62, Math.PI / 2)); dark.add(new THREE.CylinderGeometry(.09, .07, .08, 16), M4(s * .3, B.belt + .66, -.68, Math.PI / 2), [.03, .032, .036]); } chrome.add(new THREE.CylinderGeometry(.028, .028, 1.24, 10), M4(0, B.belt + .58, -.68, 0, 0, Math.PI / 2)); chrome.add(rbox(1.2, .3, .05, .04), M4(0, .56, B.nose + .1)); dark.add(rbox(1.1, .2, .06, .03), M4(0, .56, B.nose + .105), [.03, .032, .036]);
      dark.add(new THREE.CylinderGeometry(.018, .018, 1.35, 6), M4(.5, B.belt + .3, -1.5, 1.35, 0, .25), [.35, .2, .1]).add(rbox(.34, .42, .03, .03), M4(.36, B.belt + .36, -2.05, 1.2, .1), [.75, .1, .08]); snow.add(gridGeo((u, v) => { const l = lerp(-2.4, -.76, v), s = u * 2 - 1, e = Math.min(u, 1 - u, v, 1 - v) * 2; return [s * .7, B.belt + .0 + smooth(0, .75, e) * (.24 + fbm(s * 2 + 4, l * 2, 3) * .16) + fbm(s * 9, l * 9, 2) * .03, l]; }, 26, 30)); }
    // --- üstte kalan kar
    const sr = (x, z) => fbm(x * 3 + 20, z * 3 + 9, 3); if (!B.rack && !B.taxi) snow.add(gridGeo((u, a) => { const p = rfS(lerp(.07, .93, u), lerp(.05, .9, a), 0), e = Math.min(u, 1 - u, a, 1 - a) * 2; p[1] += -.012 + smooth(0, .28, e + (sr(p[0], p[2]) - .5) * .5) * (.03 + sr(p[2], p[0]) * .035); return p; }, 26, 20));
    else if (B.rack) snow.add(gridGeo((u, a) => { const p = rfS(lerp(.05, .95, u), lerp(.05, .93, a), 0), e = Math.min(u, 1 - u, a, 1 - a) * 2; p[1] += -.012 + smooth(0, .24, e + (sr(p[0], p[2]) - .5) * .4) * (.05 + sr(p[2], p[0]) * .04); return p; }, 26, 20));
    if (!hatch && !B.van && !B.pick && !B.cift && !B.kk) snow.add(gridGeo((u, v) => { const l = lerp(B.tail + (B.mod ? .2 : .07), B.deck - .07, v), s = u * 2 - 1, y = topY(l), e = Math.min(u, 1 - u, v, 1 - v) * 2; return [s * .7, y - .022 - Math.abs(s) ** 3 * .02 + smooth(.02, .4, e + (sr(s, l * 2) - .45) * .9) * (.045 + sr(l, s) * .02), l]; }, 26, 12));
    snow.add(gridGeo((u, v) => { const l = lerp(B.cowl + .0, B.cowl + .3, v), s = u * 2 - 1, y = topY(l), e = Math.min(u, 1 - u, v, 1 - v) * 2; return [s * .66, y - .024 + smooth(.05, .5, e + (sr(s * 2, l * 2) - .5) * .9) * (.05 + sr(l, s) * .02), l]; }, 26, 7));
    // --- malzemeler
    this.mPaint = patch(new THREE.MeshPhysicalMaterial({ color, metalness: .45, roughness: .38, clearcoat: 1, clearcoatRoughness: .08, side: THREE.DoubleSide }), 'paint'); this.mGlass = patch(new THREE.MeshStandardMaterial({ color: 0x05080b, metalness: .2, roughness: .06 }), 'plain'); this.mChrome = patch(new THREE.MeshStandardMaterial({ color: 0xc9d0d8, metalness: 1, roughness: .18, side: THREE.DoubleSide }), 'plain'); this.mDark = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0, side: THREE.DoubleSide }), 'plain');
    this.mSnowC = patch(new THREE.MeshLambertMaterial({ color: 0xf3f7fd }), 'plain'); this.mR = patch(new THREE.MeshStandardMaterial({ color: 0x8a0508, emissive: 0xff0903, emissiveIntensity: .25, roughness: .2, side: THREE.DoubleSide }), 'plain'); this.mW = patch(new THREE.MeshStandardMaterial({ color: 0xdde6ee, emissive: 0xfff0d0, emissiveIntensity: .7, roughness: .12, side: THREE.DoubleSide }), 'plain'); this.mA = patch(new THREE.MeshStandardMaterial({ color: 0xc85a08, emissive: 0xff7a10, emissiveIntensity: .08, roughness: .25, side: THREE.DoubleSide }), 'plain'); this.mRev = patch(new THREE.MeshStandardMaterial({ color: 0xd9dde2, emissive: 0xffffff, emissiveIntensity: 0, roughness: .2, side: THREE.DoubleSide }), 'plain');
    const add = (G, m, sh = true) => { const o = new THREE.Mesh(G.build(), m); o.castShadow = sh; o.receiveShadow = true; this.body.add(o); return o; }; add(paint, this.mPaint); add(glass, this.mGlass, false); add(dark, this.mDark); add(chrome, this.mChrome, false); add(snow, this.mSnowC, false); add(lampR, this.mR, false); add(lampW, this.mW, false); add(amber, this.mA, false); add(rev, this.mRev, false);
    this.buildWheels(id, ax);
    // --- ışık huzmesi ve parıltılar
    const gt = Tex.glow(), sp = (col, s, x, y, z) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: gt, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); o.scale.set(s, s, 1); o.position.set(x, y, z); this.body.add(o); return o; };
    this.gl = [-1, 1].map(s => sp(0xfff0d8, 1.5, s * .54 * K1, hy, zf + .12)); this.tl = [-1, 1].map(s => sp(0xff2010, .9, s * .57 * K1, ry, zr - .12)); this.roof = B.roof; this.cowl = B.cowl; this.belt = B.belt;
    const cone = gridGeo((u, v) => { const a = u * TAU, r = lerp(.12, 3.1, v), z = v * 15; return [Math.cos(a) * r * 1.5, Math.sin(a) * r * .55 - z * .035, z]; }, 28, 12); this.beam = new THREE.Mesh(cone, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying float v; varying vec3 n, e; void main(){ v = uv.y; vec4 m = modelViewMatrix * vec4(position, 1.); n = normalMatrix * normal; e = -m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float v; varying vec3 n, e; uniform float k; void main(){ float f = abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(vec3(1., .92, .78) * k * f * f * pow(1. - v, 1.7) * smoothstep(0., .05, v), 1.); }' })); this.beam.position.set(0, hy, zf); this.body.add(this.beam);
    const flat = (col, w, l, z, blend) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: gt, color: col, transparent: true, depthWrite: false, blending: blend, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, fog: false })); o.position.set(0, .05, z); o.renderOrder = 3; this.g.add(o); return o; };
    this.redGlow = flat(0xff1a08, 3.6, 3.2, B.tail - .45, THREE.AdditiveBlending); this.ao = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 5.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: Tex.text(64, 128, (g, w, h) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const ex = Math.abs(x / 63 - .5) * 2, ey = Math.abs(y / 127 - .5) * 2, i = (y * w + x) * 4; im.data[i] = 16; im.data[i + 1] = 24; im.data[i + 2] = 40; im.data[i + 3] = 255 * .62 * smooth(1, .45, ex) * smooth(1, .72, ey); } g.putImageData(im, 0, 0); }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false })); this.ao.position.set(0, .035, (B.nose + B.tail) / 2); this.ao.scale.z = (B.nose - B.tail) / 4.45; this.ao.renderOrder = 2; this.g.add(this.ao);
    this.p = 0; this.ro = 0; this.vp = 0; this.vr = 0; this.y = 0; if (MODEL.var(id)) MODEL.giydir(this, id);
  }
  // yeni dört arabanın önü ve arkası
  yuz(B, o) {
    const { wrap, zf, hy, zr, ry, dark, chrome, lampW, lampR, amber, rev, paint, snow } = o, one = [1, 1, 1], K = [.02, .022, .026], y0 = B.by || 0, hw = B.hw;
    const cub = (x0, a, x1, b, w, d = .03) => { const g = new THREE.BoxGeometry(Math.hypot(x1 - x0, b - a), w, d); return [g, z => M4((x0 + x1) / 2, (a + b) / 2, z, 0, 0, Math.atan2(b - a, x1 - x0))]; };
    const G2 = (G, x0, a, x1, b, w, z, c, d) => { const [g, m] = cub(x0, a, x1, b, w, d); G.add(g, m(z), c); };
    dark.add(rbox(1.0, .13, .03, .03), M4(0, .4 + y0, B.nose + .052), K); this.py = ry - .06; this.bp = [.44, ry + .1, zr - .006];
    if (B.yz === 'buz') {
      for (const s of [-1, 1]) { wrap(1, 0, .5, hy + .015, .055, .055, .006)(s, dark, [.03, .034, .04]); wrap(1, 0, .44, hy + .015, .024, .024, .013)(s, lampW, one, .03, .97);
        [[.2, .05], [.3, .085], [.4, .12], [.5, .07]].forEach(([x, h]) => { G2(dark, s * x, hy, s * x, hy - h - .012, .036, zf + .006, [.03, .034, .04]); G2(lampW, s * x, hy, s * x, hy - h, .018, zf + .016); }); G2(amber, s * .575, hy - .045, s * .575, hy - .115, .022, zf + .004);
        wrap(-1, 0, .42, ry + .06, .055, .055, .005)(s, dark, [.05, .012, .014]); wrap(-1, 0, .38, ry + .06, .026, .026, .012)(s, lampR, one, .02, .97); [[.34, .06], [.43, .1], [.52, .15]].forEach(([x, h]) => G2(lampR, s * x, ry + .06, s * x, ry + .06 - h, .024, zr - .008)); G2(amber, s * .6, ry + .035, s * .6, ry - .07, .024, zr - .006); G2(rev, s * .38, ry - .115, s * .5, ry - .115, .022, zr - .006); }
      this.py = ry - .075; this.bp = [.44, ry - .18, zr - .006]; dark.add(rbox(.56, .15, .02, .03), M4(0, ry - .075, zr - .002), [.05, .053, .06]);
    }
    if (B.yz === 'ruzgar') {
      dark.add(rbox(1.08, .15, .03, .03), M4(0, hy - .03, zf), K); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) G2(lampW, s * (.2 + i * .12), hy - .085, s * (.29 + i * .12), hy + .025, .026, zf + .014); G2(amber, s * .565, hy - .085, s * .6, hy + .01, .022, zf - .004); wrap(1, .5, .3, hy + .005, .02, .012, .008)(s, lampW, one, .3, .95); }
      G2(paint, -.12, hy - .03, .12, hy - .03, .018, zf + .016);
      dark.add(rbox(1.16, .15, .02, .03), M4(0, ry - .01, zr - .002), [.028, .03, .034]); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) G2(lampR, s * (.29 + i * .1), ry - .065, s * (.21 + i * .1), ry + .045, .03, zr - .014); G2(amber, s * .55, ry - .065, s * .5, ry + .01, .024, zr - .014); G2(rev, s * .12, ry - .055, s * .2, ry - .055, .02, zr - .014); }
      paint.add(gridGeo((u, v) => { const s = u * 2 - 1, a = v * TAU; return [s * .56, B.trunk[2][1] + .012 + Math.sin(a) * .016, B.tail + .06 + Math.abs(s) ** 3 * .07 + Math.cos(a) * .07]; }, 16, 10, false)); this.py = .69; this.bp = [-.08, ry + .02, zr - .016]; dark.add(rbox(1.0, .1, .08, .03), M4(0, .3, B.tail - .02), K); for (const x of [-.3, -.1, .1, .3]) dark.add(new THREE.BoxGeometry(.014, .11, .14), M4(x, .27, B.tail - .02), [.05, .053, .058]);
    }
    if (B.yz === 'kare') {
      dark.add(rbox(1.3, .235, .03, .04), M4(0, hy - .06, zf), K); for (const s of [-1, 1]) { for (const y of [.0, -.115]) { chrome.add(rbox(.115, .1, .03, .02), M4(s * .5, hy + y, zf + .008)); lampW.add(rbox(.09, .076, .03, .016), M4(s * .5, hy + y, zf + .018)); } amber.add(rbox(.045, .19, .03, .012), M4(s * .6, hy - .058, zf + .01)); } for (let i = 0; i < 6; i++) dark.add(rbox(.05, .13, .02, .012), M4(-.3 + i * .12, hy - .06, zf + .012), [.09, .095, .1]);
      dark.add(rbox(1.24, .2, .03, .03), M4(0, ry - .02, zr), [.03, .032, .036]); for (const s of [-1, 1]) { for (const y of [.035, -.075]) lampR.add(rbox(.1, .085, .04, .016), M4(s * .52, ry + y, zr - .012)); amber.add(rbox(.045, .085, .04, .01), M4(s * .435, ry + .035, zr - .012)); rev.add(rbox(.045, .085, .04, .01), M4(s * .435, ry - .075, zr - .012)); } this.py = ry - .02; this.bp = [.36, ry + .13, zr - .004];
    }
    if (B.yz === 'dik') {
      dark.add(rbox(1.24, .3, .03, .04), M4(0, hy - .1, zf), K); for (let i = 0; i < 4; i++) dark.add(rbox(1.1, .026, .04, .01), M4(0, hy + .0 - i * .066, zf + .014), [.13, .137, .145]);
      for (const s of [-1, 1]) { dark.add(rbox(.13, .36, .04, .05), M4(s * .72, hy - .11, zf - .002), K); lampW.add(rbox(.06, .24, .03, .028), M4(s * .73, hy - .08, zf + .02)); amber.add(rbox(.06, .06, .03, .02), M4(s * .73, hy - .25, zf + .02)); chrome.add(new THREE.TorusGeometry(.045, .014, 8, 16), M4(s * .4, .42 + y0 - .02, B.nose + .09)); lampW.add(new THREE.CylinderGeometry(.045, .045, .03, 16), M4(s * .62, .43 + y0, B.nose + .02, Math.PI / 2));
        dark.add(rbox(.12, .34, .04, .04), M4(s * .745, ry + .0, zr + .004), [.03, .032, .036]); lampR.add(rbox(.07, .19, .04, .03), M4(s * .745, ry + .055, zr - .014)); amber.add(rbox(.07, .05, .04, .02), M4(s * .745, ry - .075, zr - .014)); rev.add(rbox(.07, .045, .04, .02), M4(s * .745, ry - .13, zr - .014));
        paint.add(rbox(.075, .17, 1.72, .02), M4(s * .815, B.trunk[1][1] + .06, -1.86)); dark.add(rbox(.09, .03, 1.7, .01), M4(s * .815, B.trunk[1][1] + .155, -1.86), [.03, .032, .036]); }
      const y1 = B.trunk[1][1]; paint.add(rbox(1.66, .17, .07, .02), M4(0, y1 + .06, B.tail + .055)); dark.add(new THREE.BoxGeometry(1.56, .02, 1.66), M4(0, y1 + .012, -1.86), K); dark.add(rbox(1.0, .035, .02, .01), M4(0, ry + .15, zr - .004), [.03, .032, .036]);
      dark.add(rbox(1.16, .1, .12, .03), M4(0, B.roof + .085, B.rf - .12), K); for (let i = 0; i < 6; i++) lampW.add(rbox(.15, .065, .03, .015), M4(-.45 + i * .18, B.roof + .085, B.rf - .055)); for (const s of [-1, 1]) dark.add(rbox(.04, .09, .05, .01), M4(s * .5, B.roof + .03, B.rf - .14), K);
      dark.add(new THREE.CylinderGeometry(.036, .036, .86, 10), M4(-.86, B.belt + .36, 1.0, -.62), [.035, .037, .042]); dark.add(rbox(.1, .13, .12, .03), M4(-.84, B.belt + .76, .73), [.035, .037, .042]);
      dark.add(new THREE.TorusGeometry(.25, .1, 12, 28), M4(-.3, y1 + .36, -1.2, .22), [.035, .037, .042]); chrome.add(new THREE.CylinderGeometry(.17, .17, .05, 20), M4(-.3, y1 + .36, -1.2, Math.PI / 2 + .22)); snow.add(gridGeo((u, v) => { const l = lerp(-2.64, -1.06, v), s = u * 2 - 1, e = Math.min(u, 1 - u, v, 1 - v) * 2; return [s * .74, y1 + .02 + smooth(0, .6, e) * (.07 + fbm(s * 2 + 14, l * 2, 3) * .13) + fbm(s * 9, l * 9, 2) * .03, l]; }, 26, 30));
      dark.add(new THREE.CylinderGeometry(.018, .018, 1.2, 6), M4(.42, y1 + .24, -1.75, 1.42, 0, .1), [.35, .2, .1]).add(rbox(.3, .36, .03, .03), M4(.46, y1 + .17, -2.4, 1.35, .1), [.95, .42, .05]); this.py = ry - .02; this.bp = [.47, ry - .02, zr - .006];
    }
  }
  buildWheels(id, ax) {
    const W = .2, prof = [[.2, -W / 2 + .012], [.262, -W / 2], [.3, -W / 2 + .016], [RW, -W / 2 + .045], [RW + .003, 0], [RW, W / 2 - .045], [.3, W / 2 - .016], [.262, W / 2], [.2, W / 2 - .012]].map(p => new THREE.Vector2(...p));
    const tire = new Geo().add(new THREE.LatheGeometry(prof, 40).rotateZ(Math.PI / 2), null, [.04, .042, .046]); for (let i = 0; i < 40; i++) for (const s of [-1, 1]) tire.add(new THREE.BoxGeometry(.085, .012, .02), new THREE.Matrix4().makeRotationX(i / 40 * TAU).multiply(M4(s * .046, RW + .003, 0, 0, s * .45)), i % 3 ? [.03, .032, .036] : [.5, .53, .57]);
    const rim = new Geo(), n = { boran: 8, tipi: 5, doruk: 7, taksi: 9, dolmus: 10, poyraz: 6, kiragi: 11, lodos: 5, cig: 4, zemheri: 8 }[id] || 6; rim.add(new THREE.LatheGeometry([[.2, -.09], [.212, -.085], [.2, -.06], [.185, .0], [.19, .07], [.205, .092], [.214, .097], [.212, .088]].map(p => new THREE.Vector2(...p)), 36).rotateZ(-Math.PI / 2)); for (let i = 0; i < n; i++) for (const s of id === 'tipi' ? [-.2, .2] : id === 'lodos' ? [-.13, .13] : [0]) rim.add(rbox({ tipi: .032, boran: .05, kiragi: .04, lodos: .042, cig: .13, zemheri: .062 }[id] || .075, .165, .03, .01), new THREE.Matrix4().makeRotationX(i / n * TAU + s).multiply(M4(.07, .115, 0, 0, Math.PI / 2, -.1))); rim.add(new THREE.CylinderGeometry(.052, .06, .05, 18).rotateZ(Math.PI / 2), M4(.075, 0, 0));
    const disc = new Geo().add(new THREE.CylinderGeometry(.196, .196, .02, 24).rotateZ(Math.PI / 2), M4(-.02, 0, 0), [.03, .03, .034]).add(new THREE.CylinderGeometry(.14, .14, .024, 24).rotateZ(Math.PI / 2), M4(.012, 0, 0), [.32, .33, .35]);
    const mt = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide }), 'plain'), mr = patch(new THREE.MeshStandardMaterial({ color: id === 'ayaz' || id === 'cig' ? 0xe9edf2 : id === 'tipi' || id === 'zemheri' ? 0x51575f : id === 'lodos' ? 0x868d96 : 0xb9c0c8, metalness: id === 'ayaz' ? .1 : .85, roughness: .34, side: THREE.DoubleSide }), 'plain'); this.mRim = mr;
    const gt = tire.build(), gr = rim.build(), gd = disc.build(); this.wheels = [];
    for (const [i, a] of ax.entries()) for (const s of [1, -1]) { const st = new THREE.Group(), sp = new THREE.Group(); const ws = BODY[id].ws || 1; st.scale.set(1, ws, ws); st.position.set(s * (.735 + ((BODY[id].hw || .842) - .842) + BODY[id].fl * .7), RW * ws, a); st.rotation.y = s < 0 ? Math.PI : 0; for (const [g, m] of [[gt, mt], [gr, mr], [gd, mt]]) { const o = new THREE.Mesh(g, m); o.castShadow = g === gt; o.receiveShadow = true; sp.add(o); } st.add(sp); this.g.add(st); this.wheels.push({ st, sp, s, front: i === 0, rot: 0, y: 0 }); }
  }
  setEnv(t, k) { for (const m of [this.mPaint, this.mGlass, this.mChrome, this.mR, this.mW, this.mRim, this.mA, this.mDark]) { m.envMap = t; m.envMapIntensity = k * (m === this.mGlass ? 1.1 : m === this.mDark ? .5 : 1); } }
  // zemine oturt, yaylan
  pose(P, ground, dt, lights) {
    const s = Math.sin(P.h), c = Math.cos(P.h), hs = this.wheels.map(w => { const lx = w.st.position.z, ly = w.st.position.x; return ground(P.x + s * lx + c * ly, P.z + c * lx - s * ly); });
    const F = (hs[0] + hs[1]) / 2, R = (hs[2] + hs[3]) / 2, L = (hs[0] + hs[2]) / 2, Q = (hs[1] + hs[3]) / 2, y = (F + R) / 2, pit = -Math.atan2(F - R, 2.6), rol = Math.atan2(L - Q, 1.47);
    this.g.position.set(P.x, y - .015, P.z); this.g.rotation.set(0, 0, 0); this.g.rotateY(P.h); this.g.rotateX(pit); this.g.rotateZ(rol);
    // ivmeyle yatma/dalma yayları
    const yt = P.nrm ? .38 : .7, tp = clamp(-P.ax * .0085, -.07, .07) * (P.nrm ? .6 : .85), tr = clamp(-P.ay * .0125, -.1, .1) * yt, kk = 130, dd = 12; this.vp += ((tp - this.p) * kk - this.vp * dd) * dt; this.p += this.vp * dt; this.vr += ((tr - this.ro) * kk - this.vr * dd) * dt; this.ro += this.vr * dt;
    const rough = Math.min(1, P.speed / 22), t = performance.now() / 1000, jit = (vnoise(P.x * .9 + 5, P.z * .9) - .5) * .022 * rough; this.y = damp(this.y, jit, 22, dt);
    this.body.position.y = this.y + (P.speed < 1 ? Math.sin(t * 62) * .0009 : 0); this.body.rotation.set(this.p, 0, this.ro);
    for (const w of this.wheels) { w.rot += (w.front ? P.wf : P.wr) * dt; w.sp.rotation.x = w.s > 0 ? w.rot : -w.rot; w.st.rotation.y = (w.s < 0 ? Math.PI : 0) + (w.front ? P.d : 0); }
    if (lights?.spot) { const v = this._v || (this._v = new THREE.Vector3()); this.g.updateMatrixWorld(); lights.spot.position.copy(v.set(0, 2.5, 2.3).applyMatrix4(this.g.matrixWorld)); lights.spot.target.position.copy(v.set(0, .3, 26).applyMatrix4(this.g.matrixWorld)); }
    this.y0 = y; if (lights) { const n = lights.night, b = lights.brake; this.mR.emissiveIntensity = lerp(.3, .7, n) + b * 1.1; this.mW.emissiveIntensity = lerp(.8, 3.4, n); this.mRev.emissiveIntensity = lights.rev ? 1.6 : 0; for (const g of this.gl) { g.material.opacity = lerp(.18, .85, n); } for (const g of this.tl) { g.material.opacity = lerp(.08, .4, n) + b * .5; const q = .7 + b * .5; g.scale.set(q, q, 1); } this.beam.material.uniforms.k.value = n * .17; this.redGlow.material.opacity = (lerp(.0, .22, n) + b * lerp(.05, .4, n)); }
  }
}

// ---------- teker izleri, kar püskürmesi, yağan kar ----------
class Tracks {
  constructor(scene, n = 420) {
    this.n = n; this.t = []; const tex = Tex.track(), mat = patch(new THREE.MeshLambertMaterial({ map: tex, transparent: true, depthWrite: false, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 'track');
    for (let k = 0; k < 4; k++) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 4), 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 8).fill(1), 4)); const id = []; for (let i = 0; i < n; i++) { const a = i * 2, b = ((i + 1) % n) * 2; id.push(a, a + 1, b, a + 1, b + 1, b); } g.setIndex(id); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.renderOrder = 1; scene.add(m); this.t.push({ g, m, i: 0, x: 0, z: 0, L: 0, on: false }); }
    this.clear();
  }
  clear() { for (const t of this.t) { const C = t.g.attributes.color; for (let i = 0; i < C.count; i++) C.setW(i, 0); C.needsUpdate = true; t.on = false; t.i = 0; } }
  add(k, x, z, y, wid, a, slide) {
    const t = this.t[k], d = Math.hypot(x - t.x, z - t.z); if (t.on && d < .3) return; const P = t.g.attributes.position, T = t.g.attributes.uv, C = t.g.attributes.color, n = this.n; if (d > 4) t.on = false;
    let dx = (x - t.x) / (d || 1), dz = (z - t.z) / (d || 1); if (!t.on) { dx = 0; dz = 0; } t.L += d; const i = t.i, w = wid / 2, L = -dz, M = dx; // sola dik
    P.setXYZ(i * 2, x - L * w, y(x - L * w, z - M * w) + .012, z - M * w); P.setXYZ(i * 2 + 1, x + L * w, y(x + L * w, z + M * w) + .012, z + M * w); T.setXY(i * 2, 0, t.L * .8); T.setXY(i * 2 + 1, 1, t.L * .8); const al = t.on ? a : 0; for (const q of [0, 1]) { C.setXYZW(i * 2 + q, 1 - slide * .1, 1 - slide * .07, 1, al); }
    for (let q = 1; q <= 2; q++) { const j = (i + q) % n; C.setW(j * 2, 0); C.setW(j * 2 + 1, 0); if (q === 1) for (const e of [0, 1]) P.setXYZ(j * 2 + e, P.getX(i * 2 + e), P.getY(i * 2 + e), P.getZ(i * 2 + e)); }
    for (let q = 3; q < 40; q += 1) { const j = (i + q) % n, f = q / 40; for (const e of [0, 1]) { const v = C.getW(j * 2 + e); if (v > f) C.setW(j * 2 + e, f); } }
    t.i = (i + 1) % n; t.x = x; t.z = z; t.on = true; P.needsUpdate = T.needsUpdate = C.needsUpdate = true;
  }
  lift(k) { this.t[k].on = false; }
}
class Spray {
  constructor(scene, n = 1100) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.d = new Float32Array(n * 4); this.l = new Float32Array(n * 3); // d: boy, saydamlık, dönüş, sıcaklık · l: ömür, toplam, büyüme
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('aD', new THREE.BufferAttribute(this.d, 4)); this.u = { uT: { value: Tex.puff() }, uH: { value: 900 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uS: { value: new THREE.Vector2(.5, .5) }, uR: { value: 0 } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 aD; varying vec4 vD; uniform float uH; void main(){ vD = aD; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(aD.y > .002 ? aD.x * uH / -m.z : 0., 420.); vD.y *= smoothstep(1., 4.4, -m.z); }',
      fragmentShader: 'varying vec4 vD; uniform sampler2D uT; uniform vec3 uA, uB; uniform vec2 uS; uniform float uR; void main(){ vec2 q = gl_PointCoord - .5; float c = cos(vD.z), s = sin(vD.z); vec2 r = mat2(c, -s, s, c) * q; float a = texture2D(uT, r + .5).a * vD.y; if (a < .004) discard; float l = clamp(.62 + dot(q, uS) * 1.6, 0., 1.); vec3 k = mix(uA, uB, l); k = mix(k, vec3(1., .18, .1), vD.w * uR); gl_FragColor = vec4(k, a); }' }));
    this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
  }
  add(x, y, z, vx, vy, vz, size, a, life, grow, red = 0) { const i = this.i, j = i * 3; this.i = (i + 1) % this.n; this.p[j] = x; this.p[j + 1] = y; this.p[j + 2] = z; this.v[j] = vx; this.v[j + 1] = vy; this.v[j + 2] = vz; this.d[i * 4] = size; this.d[i * 4 + 1] = a; this.d[i * 4 + 2] = Math.random() * 6.3; this.d[i * 4 + 3] = red; this.l[j] = life; this.l[j + 1] = life; this.l[j + 2] = grow; (this.a0 || (this.a0 = new Float32Array(this.n)))[i] = a; }
  update(dt, wind) { const { p, v, d, l, a0 } = this; if (a0) for (let i = 0; i < this.n; i++) { const j = i * 3; if (l[j] <= 0) { d[i * 4 + 1] = 0; continue; } l[j] -= dt; const t = Math.max(0, l[j] / l[j + 1]), dr = Math.exp(-dt * (l[j + 2] > .2 ? 2.1 : .5)); v[j] = (v[j] - wind) * dr + wind; v[j + 1] = v[j + 1] * dr - dt * (l[j + 2] > .2 ? 2.2 : 9.8); v[j + 2] *= dr; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; d[i * 4] += l[j + 2] * dt; d[i * 4 + 1] = a0[i] * t * Math.min(1, (1 - t) * 9 + .35); } this.m.geometry.attributes.position.needsUpdate = this.m.geometry.attributes.aD.needsUpdate = true; }
  clear() { this.l.fill(0); }
}
class Snowfall {
  constructor(scene, n = 1700) {
    const p = new Float32Array(n * 3), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 44; p[i * 3 + 1] = Math.random() * 20; p[i * 3 + 2] = Math.random() * 44; a[i * 2] = i / n; a[i * 2 + 1] = Math.random(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 2)); this.u = { uC: { value: new THREE.Vector3() }, uO: { value: new THREE.Vector3() }, uH: { value: 900 }, uN: { value: .2 }, uCol: { value: new THREE.Color(1, 1, 1) }, uTime: U.uTime, uT: { value: Tex.glow() }, uL: { value: new THREE.Vector4() } };
    this.m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, vertexShader: `attribute vec2 aR; uniform vec3 uC, uO; uniform vec4 uL; uniform float uH, uN, uTime; varying float vA, vL; const vec3 B = vec3(44., 20., 44.);
      void main(){ vec3 q = position + uO + vec3(sin(uTime * .9 + aR.y * 40.) * .5, 0., cos(uTime * .7 + aR.y * 60.) * .5); vec3 w = mod(q - uC, B) - B * .5; vec4 m = viewMatrix * vec4(w + uC, 1.); gl_Position = projectionMatrix * m; float d = -m.z;
      vA = aR.x > uN ? 0. : smoothstep(.5, 2., d) * smoothstep(22., 13., length(w)) * (.45 + .55 * aR.y); gl_PointSize = vA > 0. ? clamp((.035 + aR.y * .035) * uH / d, 1.2, 26.) : 0.;
      vec3 f = w + uC - vec3(uL.x, uL.y, uL.z); float al = dot(f.xz, vec2(sin(uL.w), cos(uL.w))); vL = smoothstep(.35, .0, length(f.xz - vec2(sin(uL.w), cos(uL.w)) * al) / max(al, .1)) * smoothstep(24., 2., al) * step(0., al) * smoothstep(3., 0., f.y); }`,
      fragmentShader: 'varying float vA, vL; uniform vec3 uCol; uniform sampler2D uT; uniform vec4 uL; void main(){ float a = smoothstep(.5, .12, length(gl_PointCoord - .5)) * vA; if (a < .01) discard; gl_FragColor = vec4(uCol + vL * .8, a * (.75 + vL * .25)); }' }));
    this.m.frustumCulled = false; this.m.renderOrder = 7; scene.add(this.m);
  }
  update(dt, cam, amt, wx) { const o = this.u.uO.value; o.x = (o.x + dt * wx) % 44; o.y = (o.y - dt * 1.9) % 20; o.z = (o.z - dt * .6) % 44; this.u.uC.value.copy(cam); this.u.uN.value = amt; }
}

// ---------- ses: motor, kar hışırtısı, rüzgâr, çarpma — hepsi hesapla üretilir ----------
class Sound {
  constructor() { this.on = true; this.ready = false; }
  start() {
    if (this.ready) { this.ctx.state !== 'running' && this.ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { const c = this.ctx = new AC(); c.resume(); this.ready = true; const G = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 5; lim.connect(c.destination); this.master = G(this.on ? .9 : 0, lim);
      const nb = this.nb = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const cr = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), e = cr.getChannelData(0); for (let k = 0; k < 900; k++) { const p = Math.random() * (e.length - 900) | 0, a = Math.random() ** 3, L = 60 + Math.random() * 500; for (let i = 0; i < L; i++) e[p + i] += (Math.random() * 2 - 1) * a * Math.exp(-i / L * 5); } // gıcırdayan kar
      const chain = (buf, type, f, q) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = G(0, this.master); s.connect(b); b.connect(g); s.start(0, Math.random()); return { s, b, g: g.gain }; };
      this.hiss = chain(nb, 'bandpass', 1900, .55); this.crun = chain(cr, 'bandpass', 900, .5); this.wind = chain(nb, 'lowpass', 420, .3); this.rum = chain(nb, 'lowpass', 120, .7);
      this.elp = c.createBiquadFilter(); this.elp.type = 'lowpass'; this.elp.Q.value = .8; const sh = c.createWaveShaper(), cv = new Float32Array(513); for (let i = 0; i < 513; i++) cv[i] = Math.tanh((i / 256 - 1) * 2.1); sh.curve = cv; this.eg = G(0, this.master); const hp = c.createBiquadFilter(), pk = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 58; pk.type = 'peaking'; pk.frequency.value = 520; pk.Q.value = .7; pk.gain.value = 7; sh.connect(this.elp); this.elp.connect(hp); hp.connect(pk); pk.connect(this.eg); /* telefon hoparlörü için orta tonlar */ this.ein = sh; this.engine(this.cyl || 4);
    } catch (err) { this.ready = false; }
  }
  engine(cyl) {
    this.cyl = cyl; const dz = this.dz = cyl === 'dizel'; if (dz) cyl = 4; if (!this.ready) return; const c = this.ctx; (this.es || []).forEach(e => { try { e.s.stop(); } catch (x) {} });
    const mk = (base, bright) => { const sr = c.sampleRate, cy = 120 / base, N = 14, n = Math.round(cy * N * sr), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), r = makeRng(cyl * 77 + base), amp = Array.from({ length: cyl }, () => .72 + r() * .5), off = Array.from({ length: cyl }, () => (r() - .5) * .07), vur = Array.from({ length: cyl }, () => .95 + r() * .75);
      for (let q = 0; q < N; q++) for (let k = 0; k < cyl; k++) { const t0 = ((q + (k + off[k] + (r() - .5) * .03) / cyl) * cy * sr) | 0, a = amp[k] * (.9 + r() * .2), L = Math.min(n, sr * .05) | 0; for (let i = 0; i < L; i++) { const t = i / sr; d[(t0 + i + n) % n] += a * (Math.exp(-t * 85) * .6 * Math.sin(TAU * 96 * t) + Math.exp(-t * 95) * .8 * Math.sin(TAU * 235 * t) + Math.exp(-t * 130) * .62 * Math.sin(TAU * 430 * t) + bright * Math.exp(-t * 170) * .6 * Math.sin(TAU * 860 * t) + bright * Math.exp(-t * 330) * .5 * (r() * 2 - 1)
          + (dz ? Math.exp(-t * 48) * .75 * Math.sin(TAU * 74 * t) + vur[k] * (Math.exp(-t * 300) * .75 * Math.sin(TAU * 1450 * t) + Math.exp(-t * 420) * .6 * Math.sin(TAU * 2350 * t) + Math.exp(-t * 800) * .7 * (r() * 2 - 1)) : 0)); } } /* dizel: kalın gövde + enjektör takırtısı */
      let av = 0; for (const v of d) av += v / n; let m = 0; for (let i = 0; i < n; i++) { d[i] -= av; m = Math.max(m, Math.abs(d[i])); } for (let i = 0; i < n; i++) d[i] /= m; const s = c.createBufferSource(); s.buffer = b; s.loop = true; const g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(this.ein); s.start(); return { s, g: g.gain, base }; };
    this.es = dz ? [mk(1000, .1), mk(2100, .2), mk(3700, .35)] : [mk(1500, .5), mk(3300, .9), mk(5600, 1.3)];
    if (this.tb) { this.tb.o.stop(); this.tb = null; } if (dz) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 2400; g.gain.value = 0; o.connect(g); g.connect(this.master); o.start(); this.tb = { o, g }; } /* turbo ıslığı */
  }
  update(o) {
    if (!this.ready || this.ctx.state !== 'running') return; const t = this.ctx.currentTime, S = (p, v, k = .04) => p.setTargetAtTime(v, t, k), dz = this.dz, x = dz ? 820 + Math.max(0, o.rpm - 900) * .58 : o.rpm, W = dz ? [1000, 2000, 2500, 3600] : [1500, 3000, 3800, 5600], w = [smooth(W[1], W[0], x), smooth(W[0], W[1], x) * smooth(W[3], W[2], x), smooth(W[2], W[3], x)];
    this.es.forEach((e, i) => { S(e.s.playbackRate, x / e.base, .02); S(e.g, w[i] * .8); }); S(this.eg.gain, o.eng * (.15 + o.thr * .17 + x / 7000 * .06) * (o.cut ? .35 : 1) * (dz ? 1.35 - o.thr * .3 : 1), .025); S(this.elp.frequency, dz ? 1900 + o.thr * 1500 + x * .25 : 620 + o.thr * 2600 + x * .38); if (this.tb) { S(this.tb.g.gain, o.eng * o.thr * smooth(1300, 3000, x) * .012, .35); S(this.tb.o.frequency, 2100 + x * .95, .3); }
    const sp = o.speed; S(this.hiss.g, Math.min(.34, o.slip * .032) + o.scrape * .22); S(this.hiss.b.frequency, 1100 + sp * 42 + o.slip * 60); S(this.crun.g, Math.min(.5, sp * .022) * (o.slip > 1 ? 1.3 : 1)); S(this.crun.s.playbackRate, .6 + Math.min(1.1, sp / 26)); S(this.wind.g, .02 + o.snow * .09 + sp * sp * .00022, .2); S(this.wind.b.frequency, 260 + sp * 14 + Math.sin(t * .7) * 90 * o.snow, .2); S(this.rum.g, Math.min(.5, sp * .02));
  }
  noise(dur, type, f0, f1, vol) { if (!this.ready) return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(b); b.connect(g); g.connect(this.master); s.start(t, Math.random() * 2, dur); }
  tone(f, dur, vol, at = 0, type = 'sine') { if (!this.ready) return; const c = this.ctx, t = c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur); }
  hit(v) { this.noise(.45, 'lowpass', 900 + v * 80, 90, Math.min(1, .2 + v * .07)); this.tone(62, .22, Math.min(.5, v * .05)); }
  shift() { this.noise(.07, 'bandpass', 900, 400, .1); }
  chime() { [784, 1047, 1568].forEach((f, i) => { this.tone(f, .5, .13, i * .075, 'triangle'); this.tone(f * 2.01, .35, .03, i * .075); }); }
  tick(hi) { this.tone(hi ? 988 : 494, hi ? .5 : .16, .16, 0, 'triangle'); }
  bank() { this.tone(659, .16, .08, 0, 'triangle'); this.tone(988, .3, .09, .07, 'triangle'); }
  mute(m) { this.on = !m; if (this.ready) this.master.gain.setTargetAtTime(m ? 0 : .9, this.ctx.currentTime, .05); }
  duck(k) { if (this.ready) this.master.gain.setTargetAtTime(this.on ? .9 * k : 0, this.ctx.currentTime, .15); }
}

// menüdeki harita resimleri (oyunun içinden çekildi)
const THUMB = {
 "dag": "data:image/jpeg;base64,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",
 "mahalle": "data:image/jpeg;base64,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",
 "gol": "data:image/jpeg;base64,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",
 "peri": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAkGBwgHBgkIBwgKCgkLDRYPDQwMDRsUFRAWIB0iIiAdHx8kKDQsJCYxJx8fLT0tMTU3Ojo6Iys/RD84QzQ5Ojf/2wBDAQoKCg0MDRoPDxo3JR8lNzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzc3Nzf/wAARCACgANADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwC+0zHrUR5NOxRivVVkcTGYpMU/FGKdybDMUmKfijFO4WGYoxTsUYouFhmKMU7FGKdxWG4oxTsUYouFhuKMU7FGKLhYbijFOxRii4WG4oxTsUYouFhMUYp2KMUrhYQA9qkVX7ZoQ7TUoYnoKlspIWPI4/WrSxpt96LeHdyatmFQvC81zzmrm0YlJoVIJNUpEAY9qvXGUBqi2Sea0ptkSQ7FGKkIoxQnZDauwS3ZxkU5rORRnFJO7W8a+WwyRkn054qe2umcEPwRwRWCxCcnFGzw7jHmZSKkHBFJitGSNHHJGapyR7Twc1vGdzBxsQ4oxUm2k21VybEeKMVJtpMU7hYZijFPxRii4WGYoxT8UYouFhmKMU/FGKLhYZijFSbaNtFwsMxRin7acsZPalzDsNVM1bhgORxxSIdnASrUUmR83FZTmzSMUS26qn3uKllmQLhRn3qm7ZPBIH1pAQxwDWPLfVml+gkqCU4/lSiwOM4AFXba0DEGtEW6FcEVMq3Loio0r6s5nFJtqbbSba15jPlK84zGAexGM/WnRDYMYyT1NS7aNpqFCKk5dS3Uk4qL2IzkNmnNsYdMGlING2tLmdiIqKbtqbbSbarmFYi20bal20baOYLEO2jFTbaTbT5hWIsUYqXbRto5gsRYo21LtpdtHMFiLbQFqXbRtpcw7DAuDz0qaMrnAHFN21PBEkjKgBLscCplLTUajqSqyD7201IJYTnGKWXTTjMLgj3FT6dZCLL3KDd2B5xXLKrBR5rnRGnO9rFCVVfletJFE3pWnIqNMwIAXjAHantFCF5NEa6aCVFplOKV4jirQunPXgfWqE+0t+7BqFgw6k1XKpE8zRIEHel8oHoT+VQXOpWMC7/PVkzgspBANWbK6huovNtZFkTpkdjScna47Iabc9qhm2QLumbaucZrQDSOQoXJPaqmt6bcSQoEkCrn5wD19qh1bepcadzn7nxJYxs4jcvtPGEOT+dWtM1iz1GQxRPiXGdrcZ+lYVzoEqudzck/nUml+HLw38Ettg+XIrM2cAc01XTQnROrKYqxa2LTjeTtQHGfWr0Nhu+afj/ZBqySiIFQYA4+lZ1MT0iXCh1kUZNKUKCkvJ7NUK6ZKz7SVA/vZq39pQztDk7xViM54NYrE1EtzV0IdjFuLSWA/OvH94dKh2V0LqrqVflTVD7OLe5Xfyh6H0reGJunfcxlQs9NjN2847ijbS7He6djwR97HTqePp/jU+ytKVbnjdompS5JWK+yjbVjZRsrTnM+Ur7aNlWNlKIySABkmjnDlK4Qk4A5rW06zaKJpWBEjcD1UVYtLeO3UZw0h5J9KsEgLkda5atZyVkdFOly6soGQoXQkEnpzjNE8rCAeWwDcVLOkTkOTsPucGs25DlxtXeueuelZJJml2i4p8xCJBtPYgU/crL5bcqO5qEtmONlwQeGzxg0pYMiyKV9CBSsFytcWzRuNhLA9MVAUYTSRMrbkVWP0OcfyrTddo8xWCr6k4xWTptysmsTywlnWdVAOO69Pw681vGrKxm6cbnM3ugQxXMkRuGLK2Olb3hPQXs45Lhbgskwxsx6Hr/OsjUNQtluN/2mNZHblc8j6+lbWg6p/okiM4ZV+ZMN1ocJW0YKcb6nS26rAm1jlj1Pc0rTAK23k96oxTpcRrJG52kZBzTJJWiRi7grjisXS1uzRVNLI57UrsPPtCj5CRmregXsStJFIcMcFfesK5YtK5JBGevrUtvcxxur7CCvBK966HBNWMeZ3ud5GSPXFQvNGsyRscO5wq1WOqQLsjgYyOy5Bx1xj/Gs+5WSVzLK2e59qzjQvuW6ttjXS1CXTzHqenoPWrBUAgk4HAzVCyUhNu84xnBarRUNhSSQCCKzdG3Uv2tyUugl8ouN+MhSf8+lKhiuE5+ZckfiDiopbVJXjdiQ0bbgR34I5/M1HcwSEf6M4Q+3FCpeYOp5Cx2kPnSqzEt97GMYB6fyNONlGXKpJyuCQecZrPltLqQqZJCzKVPPPQ5FWIpLqKaaR4xmQADnjj/9dU4Tjsxc0HuiSSzZOQdwqHy/arnnkgGTPuAKZ9tgjO45z0wVwaE6nVCah0ZAsLOcKM1ZgtxE+XGT2wKY11G7hlmZQO2MCj+0YwQQyvGc/MM5FN8z0BcqLcxZDlE3g8H1qlcxTf62E8HqDVpMFQ6HJP5flUcdzG0iqpyrKxyRjGCBjn8fyqVoN6mc7Nv/AHnB7+9XIntlbhAAR97Oc/Wqt06tNtWM+pc1YWzO8vuByOlW4olNjZovK3MB+7bhgO3vVaO33MAMljxx3q/BMN5gkdAd2wAdc4Bx+Rq3FDHEMRriko9wb7Gd9muZIZOCmBlMHqf/ANVUYNKukkR1jAwwYbscEH/CujyKwNd1i+snC2lnv5xlzwx7YqlaItWcpcabZyrHMY/mlXec5HXpxSR2yiAxxGeFAcDa23P5E1dupo5Z5GAAOeGz1pm5HZVdtoJxkDpWiSIbYtobj7A6NN5EscoKEfNvFbUxZtOiWeXd8m4kDG6qY06MKP3zEdM9qs6g6qqq3IC8AenpU1FJWKhZ3MCRBuIUYH8qQw46HP4VYkeMyMy803epPH8qd1YVmaOm2ssrRTqRtjypya1zAHVkYnawwcVk6ZffZonGEOW6McH+dXDqpXcdsQJ6fPmtFGclchyitDQt7YRSPICx3IqgHsFz/iamLhe9Yo1aeSYCNIyNpJBJHpz1/wA5qVdTiSMZMbMoxsCN1+pNHspD9pE1DKZEZUbBIIBHY06LzFjTzD82ACT61i2urMuUFumckjBPck8/nUj61LHtWa0TLnA2tu/wqXSkug1OLNksE5ZhycUjleN7gZOB9azINVeYMfssbAH1YfrQ+rxiQQy2L5IyNr9fpS5GPmRpOsalVklwXOFGOvFQyWcLHAZjVdbtb2ZdjrDEO/32z+PSrn2Yqom+1DZGOWK4os4hdMjTTYxyWK08W8EZ+XnHvWeL2eVy6RtJAmdzKh+bjsaUXMTTMhcKQoO1uDzmm0+pKa6F9m54NIMHrUO3HbOOuDUYurcHG9CR1+amlfYbfcthF9qkDBehqp9ojx8oJH+ypP8AKm73b7ttIR6kgD+dHKxXRJe2qTOjBSqx5kG0Yy3/AOvmkttUiNsjXUqRyDh1J7j2oCXL9QqD13k/pxTP7MiLZkWMnv8AJiohTUfiZUpX2Q9tcswcIzMfZTVXXiZ4dozt2gjJ6f54q/FZQxHMcaKfUCpzAjffGcjvRUinblCDa3OP+1kKpeCFs88DmgXMBzutUye4x/hSQ6hE+qX8ZTIiSIKwPXIY05rlS3MSn8MV3Q13icstHow82zP3oG/A09HsznJlX8TT4LC7uPnECxpn78mFH69atw6XZpxPceaw6iMYA/H/APVTbiuokpMz5GtQ3ybm9/8A9YpscfmtiKEnPcD/AAFbnnWNmrCBIUZeh6k/jWfc6zNK2EIC45GOtQtdkU9N2IunRRqWmWWVu6oVUAe5PP6Co5rq3gylrbqD/eZt361Rkmkc/O5PbBNJHG8pwik+p9K0Uf5mQ5dkTPcySn5yPwAFTQW5m7hR61Jb6epXL5J9M4qaS3toRuIcH/ro3+NRKaWiLjBvVle5tkt4jJJNt9ODz+RrPNnsgNzcSSC4f5Y1GePoM9avLp4lm+03LOQv3Iy5+X9etLHo66jcJLNuESn5U3nn361k5vuaKK7Elhp8EdqgMUm48tmQ9fzovNMgljDIrK6HIy5/xrSfT7eGPlSqjjJc/wCNQyWMD74xyw+98xyM0ubzHbyMYwwtEl7GGAB2yL5h+nrWxBa2+FJUOvUZdiP51j6Vaw2t1PaEHaTuGSeRSuy6bdiOMlLdzwCeAf6UXb6hZdjt7a4R4xHhVA4AA4qO40y1m3syDc64YgYyOcfzrAincHIJxWrZ3hwMtuH6is3FrVFpkUumXEbhreTC4I2NyOo/KqslxeQTMs8KlcDBBx69M9a6OJ1kUEUs1vHMpV1BBHNLn7oVuxgLfw71R90TN2cbcf4/nVjc5+64/Ef16UXOhoWzExAHRTyKZHp0kI/dboyeytlfyNVp0YteqJDJIMZ6euMA0eeRnrVZHmglnNxG5Xd8rocZGB2+ue9OFzbM20PGGHVXGw/4fzpa9h6dy0s/FL9qVQoJwzNgD8Cfw6VAEyAQWAPTcM/y5/Ss68knj1PTYowHjllcPs56RsR7ik2nsNeZQsLSF9QvEMRaVBGJFZxH2JGcZJ4NTT3TWzFbT7PERxmJSW/76NUo41TUL25uLmYi4ZM7FwDhcf0olaIOTEGwezYrrpx7nNUfYSWaWVt00ru3qxzSbm7sT9TScAeuf0oOOCK2Mg7UUojkb7qE8dhThb3P3kifPqKLoLMmgs2f5pVIXtz1rRhjjjjGAAcc1lCDUT2l56Zb/wCvTJLfUACCzr/20/8Ar1lJc3U1i7dDWuLyOGPJOPSqlt59zc+Y4JTsCOlc5cW+ozTjyZCWzwfM6VqRx6lBCfNmbgc5kzU8i2TL532NbUJyiYONo6n0qe3uGgtWkRNxRckE44ArlFe91GU+VJuUHG4ueTV69i1C30yZpbgsoHzKGJJHfFZzjFR3NKd5TStuYOs/ECGO9uYBbTS4lPziZQMcDAG329apQePka7VhBcRM7rubzQRjPcYFSnT/AAcsA+1wXjXjclV3qW9cZOP89Khk0zwbKgWBb2KXGQHY8+3ANQnFxWpq4TUnaJ0uoSuZ4b+3ztbsT1Fa/wC7uIdsiq2exrkra4kOnKkTuIkJCBxzj8RSWerXqny2nyFOOg6VtCm2k0zCpJRk4tbG8ty2nTiMsTF2U84rbhlBQSRnAPNcjcSyXK5d2J9c1mxapeWM4iaeQxE8ZY1ToshVUelw3jpgqcH6VqWt6JAAfvHqK89gv7iRQUnPI7tV+G41BuFmUn/fU1EqHmNVfI77eCaR1FcjF/bEjKJLgoo/iDjA/AV1UUimJVDq5A5rnnDl6msZX6DHU5zjj6VnXdna3BYSRqHHccGtYY6DJ47VDJGrkZA/H0ojKw2rnOPYy26MbWdjDjLoxxx/I1U/th7ddNjvrYnzOFdO/wC7J5zW9cacGyYiybhggHg1TntRAumxz+XK9u4WDeduW2FT9eM1VRxkveV9vzFBNP3dDnSxJ+ZifrQDTc1YgtZJTnbhR6nBP0rvvY4rXGKN2cVbtIFJDyYK+hOKmt4PJGDguevHSp2ZmO0cAH8TWUqnRGsafVjwYwv8I5wB7U9pkGNpA9qZvKgxgfl2qpd6lbWql3cYXufWsrXNdi29wkYLO3IrBn1I3crIhKoD9/B5p1vdyau52/LBn5s/xVrQ2sSYwg9zSuuhST3ZRsbWO1/es7M38IIrO8RX2StrFIS7feVc8CtbVrkRW7nsFz8vWsDQrQyzm9uOWJyN3PzGk3yrTdglzM3NBtligUEMCBlgFPWn689tLbeTPM8EbjBlERbHoSBz1rQtRsjVcYPtVe/tIrkKsoyD1wajkTXKXGpKMlOO6POm+yLMHj1gB4wVVjbzDjPbCmop7lC4lbVYZJApUEpPkA9eqV3T+GtOIx5Z4I6GmP4U0pyAFf5u+elT7GNrG31yrzc2l/RHN2GWieMyrLjoyZ29OxNVFjMMxYjjoa7W20Kwtsoivx/tVnarplvGdyhtjHkZ5rrpOMYqK6HFWc6s3UluzNgkVl4NV9RtfNjOOtbNlpFucfO+PUGtD+yIDHyzk/WtHVjsZezkcZpl3JE5im5A6H0rcQ7+V61Ff6LCHLRl1cc4zV7TrKHYpZpNuQOSOKPaJD9m2Pghun4jLc/7WK2NNhvbdg4KE+7c1ClqkT/uywwOpPStCKUKRispzvsXGFjctJ2aNd/Ld8HpVlgrJjBFYkUinocEVfhviBtcZHY561yuJvcnVHHT5gPWobzT4bt4JJc5gk8xdrdDgr/ImrYYEdRyO9O+Xbz1xU3GeZmYKeMGp11CfrkEn1FU9w64phc5r1GkzgTaL/8AaNyDkMo98U3+051GFYfl1qkSe/Wms20e9HJHsPml3J7rVrkRNllHHYVydxe3d1cjcwY54HatW/lxGwzyRWPbrtcEcsTxWU4XdkXGT3Z1Wm6jcQxLEgj98LV+XVrkKN2wY7AdayLJfLQE9e9STMSpNaKnFdCXOT6jLrVZ5XZPk29zjmnWOpTBlQRx+WnbFZM52Hr161Y00n+LrRyR7BzyXU6YaxNuB2Jx0FOOqyucmNfTGTWYpGMmnFsdKPZx7Bzy7mmdVfA3RrnoeeopzayrHJg+nzVkbtzUYzxS9nHsHtJGq2soTkRMCevzVWvL+C4jwI3BqltFG0Dmj2UQ9pIjbUVtMOgfavGCOlaNvr9s4+dWweDgdqxLpQSVI4NVLcgAxnqppOlFlKrI6i5u7WXkSFge5WqMOoRW8+xmyjn06VUgOV2mo7iHII/Kj2SF7VnRRapaOCgnUN2JzzU8d7b/ACnzRnkHFcQZfLfbIMMO/rWnZ3CuuCRml7Jdxuqzq0vIgcecn51aW+g2jMqY7/NXJYBp2PSk6CD2rOzGrxxFSJUdP4gTVHUPEM8pKWwEaeo61zihyRiplSTuP1ojRgnqDqyex//Z"
};

// ---------- telefonu direksiyon gibi çevirme ----------
// Yerçekiminin ekrana göre yönünden dönüş açısı bulunur; telefonun hangi yana yatırıldığı fark etmez.
class Tilt {
  constructor() { this.st = ''; this.raw = 0; this.last = -1e9; this.on = false; this.rot = 90; this.bad = 0; this.onflip = null; }
  live() { return performance.now() - this.last < 700; }
  // Claude sayfasında izin durumu: uygulamanın içinde sensör hiç verilmez
  async probe() {
    if (!('DeviceOrientationEvent' in window)) { this.st = 'yok'; return; }
    try { this.perm = window.claude?.use ? await Promise.race([window.claude.use('permissions'), new Promise(r => setTimeout(() => r(null), 6000))]) : null; const s = await this.perm?.state?.('motion'); if ((s?.state || s) === 'unavailable') this.st = 'yok'; else if (this.st !== 'yok' && !DeviceOrientationEvent.requestPermission) this.listen(); } catch (e) {}
  }
  listen() { if (this.on) return; this.on = true; addEventListener('deviceorientation', e => this.ev(e)); }
  // düğmeye basınca çağrılır; sensör çalışıyorsa true döner
  async start() {
    if (this.live()) { this.st = 'var'; return true; } if (this.st === 'yok') return false; const D = window.DeviceOrientationEvent; if (!D) { this.st = 'yok'; return false; }
    const bek = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise(r => setTimeout(() => r(null), ms))]);
    try { const ios = D.requestPermission || window.DeviceMotionEvent?.requestPermission; let r = null; if (ios) r = await bek(ios.call(D.requestPermission ? D : DeviceMotionEvent), 20000); if (r !== 'granted' && this.perm?.request) { await bek(this.perm.request(['motion']), 30000); if (ios) await bek(ios.call(D.requestPermission ? D : DeviceMotionEvent), 20000); } } catch (e) {}
    this.listen(); const t = performance.now(); while (!this.live() && performance.now() - t < 1100) await new Promise(r => setTimeout(r, 60)); this.st = this.live() ? 'var' : 'yok'; return this.st === 'var';
  }
  ev(e) {
    if (e.beta == null || e.gamma == null) return; const b = e.beta * DEG, g = e.gamma * DEG, u = [-Math.cos(b) * Math.sin(g), Math.sin(b)]; this.last = performance.now(); if (this.st !== 'var') this.st = 'var';
    // ekranın "yukarısı" cihazda nereye bakıyor
    let r; if (EKRAN.rot) r = EKRAN.rot; else { const a = screen.orientation?.angle ?? ((window.orientation || 0) + 360) % 360, yan = innerWidth > innerHeight, tel = Math.min(screen.width, screen.height) < 600; r = a; if (yan && tel) { if (a % 180 === 0) r = this.rot % 180 ? this.rot : 90; } }
    const up = q => u[0] * Math.sin(q * DEG) + u[1] * Math.cos(q * DEG), rt = q => u[0] * Math.cos(q * DEG) - u[1] * Math.sin(q * DEG);
    if (up(r) < -.5) { if (++this.bad > 14) { this.bad = 0; r = (r + 180) % 360; if (EKRAN.rot) { EKRAN.yon = r; this.onflip?.(); } else this.flip = !this.flip; } } else this.bad = 0; if (!EKRAN.rot && this.flip && up(r) < 0) r = (r + 180) % 360; this.rot = r;
    const m = Math.hypot(u[0], u[1]); this.raw = Math.asin(clamp(-rt(r) / Math.max(m, .7), -1, 1)) / DEG;
  }
  steer() { const a = this.raw - (save.off || 0), t = Math.max(0, Math.abs(a) - 1.2) / [40, 28, 18][save.hs ?? 1]; return -Math.sign(a) * Math.pow(Math.min(1, t), 1.12); }
}

// ---------- arkadaşlarla online ----------
// Herkes kendi son durumunu (ad, araba, konum, puan) yayınlar; kurucu ayrıca turu (tohum, harita, başla) yayınlar.
// İki taşıyıcı var: Claude sayfasında "room", normal sitede PeerJS (telefonlar arası doğrudan bağlantı).
const PEERJS = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', TUR = 120, ENCOK = 6;
const sayi = (v, a, b, d = 0) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d;
function temizle(o) { // karşıdan gelen veriye güvenme: türleri ve sınırları denetle
  if (!o || typeof o !== 'object') return null; const r = o.r && typeof o.r === 'object' ? { id: sayi(o.r.id, 0, 1e9) | 0, seed: sayi(o.r.seed, 0, 2e9) | 0, map: HARITA[o.r.map] ? o.r.map : 'dag', go: o.r.go ? 1 : 0, g: Array.isArray(o.r.g) ? o.r.g.slice(0, ENCOK).map(x => String(x).slice(0, 64)) : [] } : null;
  return { n: String(o.n ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, 12) || 'Oyuncu', c: Object.hasOwn(CARS, o.c) ? o.c : 'boran', k: /^#[0-9a-f]{6}$/i.test(o.k) ? o.k : RENK[Object.hasOwn(CARS, o.c) ? o.c : 'boran'][sayi(o.k, 0, 3) | 0], pl: temizPlaka(o.pl), h: o.h ? 1 : 0, st: ['lobi', 'hazir', 'yaris', 'bitti'].includes(o.st) ? o.st : 'lobi', rd: sayi(o.rd, 0, 1e9) | 0, p: sayi(o.p, 0, 1e9), s: Array.isArray(o.s) && o.s.length >= 10 ? o.s.slice(0, 10).map(v => sayi(v, -1e7, 1e7)) : null, r };
}
class OdaClaude { // Claude sayfası
  async open(code, create, cb) {
    const R = await Promise.race([window.claude.use('room'), new Promise(r => setTimeout(() => r(null), 9000))]); if (!R) throw new Error('Burada online açılamadı. Claude hesabıyla giriş yapmış olman gerekiyor.');
    let rm; try { rm = this.rm = await R.join('yanla-' + code); } catch (e) { throw new Error('Odaya bağlanılamadı, birazdan tekrar dene.'); } this.off = rm.onPeers(ch => { for (const p of ch.peers) { if (p.sameTab) this.id = p.peer; else if (p.kind === 'viewer' && p.presence.y) cb.peer(p.peer, p.presence.y); } for (const p of ch.left) cb.left(p.peer); }, () => cb.dead());
    for (let i = 0; i < 40 && !this.id; i++) await new Promise(r => setTimeout(r, 100)); if (!this.id) throw new Error('Odaya bağlanılamadı, birazdan tekrar dene.');
    if (create && rm.peers().some(p => !p.sameTab && p.presence.y)) { this.close(); throw 'dolu'; } return this.id;
  }
  send(o) { this.rm?.presence({ y: o }).catch(() => {}); }
  close() { try { this.off?.(); this.rm?.leave(); } catch (e) {} this.rm = null; }
}
// Yedek hat: iki telefon birbirini doğrudan göremezse (mobil internet, kapalı wifi) mesajlar ücretsiz ortak sunucudan geçer
class Yedek {
  constructor(code, host, gel) { this.k = 'zumergurlen/yanla/oda1/' + code + '/'; this.host = host; this.gel = gel; this.c = new Map(); for (const u of [].concat(globalThis.YEDEK_URL || SkorSunucu)) this.ac(u, 3000); }
  ac(u, bek) { if (this.end || this.tekU && this.tekU !== u) return; const tekrar = () => { this.c.delete(u); if (!this.end) setTimeout(() => this.ac(u, Math.min(30000, bek * 2)), bek); }; try { this.c.set(u, new Mqtt(u, this.k + (this.host ? 'g/' : 'h/'), { open: () => { bek = 3000; }, close: tekrar, msg: (k, s) => { if (s.length > 9000) return; let d; try { d = JSON.parse(s); } catch (e) { return; } if (d && typeof d === 'object') this.gel(u, k, d); } })); } catch (e) {} }
  get var() { return [...this.c.values()].some(m => m.ok); }
  yaz(u, t, d) { const m = this.c.get(u); if (m?.ok && m.w.bufferedAmount < 40000) m.pub(this.k + t, JSON.stringify(d, (k, v) => k === 'sk' ? undefined : v)); }
  hepsi(t, d) { for (const u of this.c.keys()) this.yaz(u, t, d); }
  tek(u) { this.tekU = u; for (const [k, m] of this.c) if (k !== u) { m.close(); this.c.delete(k); } }
  kapat() { this.end = 1; for (const m of this.c.values()) m.close(); this.c.clear(); }
}
class OdaPeer { // normal site: kurucu ortadaki, herkes ona bağlanır
  async open(code, create, cb) {
    this.cb = cb; this.con = new Map(); this.all = {}; this.seen = new Map(); this.lob = new Map(); this.sn = 0; if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.PEER_JS || PEERJS; s.onload = ok; s.onerror = () => no(new Error('Bağlantı dosyası yüklenemedi, interneti kontrol et.')); document.head.append(s); });
    const id = 'yanla-oda-' + code, P = this.p = create ? new Peer(id, window.PEER_CFG) : new Peer(window.PEER_CFG); this.host = create; const BEKLE = 'Kurucu oyunu açık tutsun, kodu kontrol edip tekrar dene.';
    if (create) this.y = new Yedek(code, true, (u, k, d) => this.yedekGel(u, k, d));
    const acik = await new Promise((ok, no) => { const t = setTimeout(() => ok(false), 9000); P.on('open', () => { clearTimeout(t); ok(true); }); P.on('error', e => { if (e.type === 'unavailable-id' && !this.id) { clearTimeout(t); no('dolu'); } else if (!['peer-unavailable', 'unavailable-id'].includes(e.type)) { clearTimeout(t); ok(false); } }); });
    /* kurucu kodu göndermek için başka uygulamaya geçince bağlantı düşer: dönünce aynı kodla yeniden kaydol */
    const yine = () => { clearTimeout(this.yt); this.yt = setTimeout(() => { if (this.p === P && !P.destroyed && P.disconnected && this.id) try { P.reconnect(); } catch (e) {} }, 1500); }; P.on('disconnected', yine); this.gor = () => { if (!document.hidden) yine(); }; document.addEventListener('visibilitychange', this.gor);
    if (create) {
      for (let i = 0; !acik && !this.y.var && i < 30; i++) await new Promise(r => setTimeout(r, 200)); if (!acik && !this.y.var) throw new Error('Bağlanamadı, interneti kontrol edip tekrar dene.'); this.id = id;
      P.on('connection', c => { c.on('open', () => { if (this.con.size >= ENCOK - 1) { c.send({ dolu: 1 }); setTimeout(() => c.close(), 400); return; } this.con.set(c.peer, c); }); c.on('data', d => { if (this.con.has(c.peer)) this.al(c.peer, d); }); const g = () => this.cik(c.peer); c.on('close', g); c.on('error', g); });
    } else {
      const rid = 'r' + Math.random().toString(36).slice(2, 12).padEnd(10, '0'); this.id = P.id;
      await new Promise((ok, no) => {
        let bit = 0, hi, t1, t2, yok = 0; const son = (f, v) => { if (bit) return; bit = 1; clearTimeout(t1); clearTimeout(t2); clearInterval(hi); f(v); }, bitir = () => son(no, new Error((yok ? 'Bu kodda oda yok. ' : 'Kurucuya bağlanılamadı. ') + BEKLE));
        const yedek = () => { clearTimeout(t1); if (bit || this.y) return; this.y = new Yedek(code, false, (u, k, d) => { if (k !== 'all' && k !== rid || this.kanal && u !== this.kanal) return; if (!this.kanal) { if (bit) return; if (d.dolu) { son(no, new Error('Oda dolu.')); return; } if (d.x) return; this.kanal = u; this.id = rid; this.y.tek(u); try { P.destroy(); } catch (e) {} son(ok); } this.rid = rid; if (d.x) { cb.dead('Kurucu çıktı, oda kapandı.'); return; } this.dagit(d); }); hi = setInterval(() => this.y.hepsi('g/' + rid, { j: 1 }), 500); };
        t2 = setTimeout(bitir, 17000); if (!acik) { yedek(); return; } t1 = setTimeout(yedek, 4000);
        P.on('error', e => { if (e.type === 'peer-unavailable' && !yok) { yok = 1; clearTimeout(t2); t2 = setTimeout(bitir, 4500); } yedek(); });
        const c = this.c = P.connect(id, { serialization: 'json', reliable: false }); c.on('open', () => { if (bit) return; if (this.y) { this.y.hepsi('g/' + rid, { x: 1 }); this.y.kapat(); this.y = null; } son(ok); }); c.on('data', d => this.dagit(d)); c.on('close', () => { if (!this.kanal) cb.dead(); });
      });
    }
    this.iv = setInterval(() => { const T = performance.now(); for (const [k, t] of this.seen) if (T - t > (this.lob.get(k) ? 45000 : 7000)) { this.seen.delete(k); this.con.get(k)?.close(); this.con.delete(k); delete this.all[k]; cb.left(k); } }, 1000); return this.id;
  }
  // kurucu: bir oyuncudan gelen durum
  al(id, d) { this.all[id] = temizle(d); if (!this.all[id]) { delete this.all[id]; return; } if (d?.sk && JSON.stringify(d.sk).length < 700) this.all[id].sk = d.sk; this.seen.set(id, performance.now()); this.lob.set(id, this.all[id].st === 'lobi'); this.cb.peer(id, d); }
  cik(id) { this.seen.delete(id); if (this.con.delete(id)) { delete this.all[id]; this.cb.left(id); } }
  yedekGel(u, id, d) { if (!/^r[a-z0-9]{8,14}$/.test(id)) return; if (d.x) { this.cik(id); return; } let c = this.con.get(id); if (!c) { if (this.con.size >= ENCOK - 1) { this.y.yaz(u, 'h/' + id, { dolu: 1 }); return; } this.con.set(id, c = { yedek: u, open: true, close() {} }); this.lob.set(id, false); } c.yedek = u; if (d.j) this.seen.set(id, performance.now()); else this.al(id, d); }
  // oyuncu: kurucudan gelen toplu durum
  dagit(d) { if (d?.dolu) { this.full = 1; this.cb.dead('Oda dolu.'); return; } if (!d || typeof d !== 'object') return; const T = performance.now(); for (const k of Object.keys(d).slice(0, ENCOK)) if (k !== this.id && d[k] && typeof d[k] === 'object') { this.seen.set(k, T); this.lob.set(k, d[k].st === 'lobi'); this.cb.peer(k, d[k]); } }
  send(o) {
    const sira = o.st === 'lobi' || o.st === 'bitti' || ++this.sn & 1; // yedek hatta yarışta saniyede ~8 durum yeter
    if (this.host) { const b = { [this.id]: o, ...this.all }, Y = new Set(); for (const c of this.con.values()) if (c.yedek) Y.add(c.yedek); else if (c.open && (c.dataChannel?.bufferedAmount || 0) < 60000) c.send(b); if (sira) for (const u of Y) this.y?.yaz(u, 'h/all', b); }
    else if (this.kanal) { if (sira) this.y?.yaz(this.kanal, 'g/' + this.id, o); } else if (this.c?.open) this.c.send(o);
  }
  close() { clearInterval(this.iv); clearTimeout(this.yt); document.removeEventListener('visibilitychange', this.gor); if (this.y) { if (this.host) this.y.hepsi('h/all', { x: 1 }); else if (this.kanal) this.y.yaz(this.kanal, 'g/' + this.id, { x: 1 }); this.y.kapat(); this.y = null; } try { this.p?.destroy(); } catch (e) {} this.p = this.c = null; }
}
// karşıdaki oyuncunun arabası: gelen konumlar arası tahminle yumuşatılır
class Rakip {
  constructor(g, d) {
    this.g = g; this.c = d.c; this.k = d.k; this.n = d.n; this.car = new CarModel(d.c, new THREE.Color(d.k), d.pl); this.car.setEnv(g.W.envs[g.envI], ENVK[g.envI]); this.car.g.visible = false; g.W.scene.add(this.car.g); this.acc = [0, 0, 0, 0]; this.pr = {}; this.T = null; this.i = 13;
    this.P = { x: 0, z: 0, h: 0, u: 0, v: 0, r: 0, d: 0, wf: 0, wr: 0, ax: 0, ay: 0, speed: 0, f: { e: 0, i: 13, h: 0 }, c: CARS[d.c] }; this.tr = new Tracks(g.W.scene, 170);
    const t = Tex.text(256, 64, (q, w, h) => { q.font = '800 38px Overpass, Arial'; const m = Math.min(w - 8, q.measureText(d.n).width + 34); q.fillStyle = 'rgba(11,78,162,.9)'; q.beginPath(); q.roundRect ? q.roundRect((w - m) / 2, 5, m, h - 10, 14) : q.rect((w - m) / 2, 5, m, h - 10); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 3; q.stroke(); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(d.n, w / 2, h / 2 + 3, w - 36); }); this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })); this.tag.renderOrder = 9; g.W.scene.add(this.tag); this.tag.visible = false;
    this.ground = (x, z) => { const q = this.pr; g.W.road.project(x, z, this.i, q); return q.y + Math.min(Road.profile(q.e, q.s, q.b), .5); };
  }
  set(s) { const [x, z, h, u, v, r, d, fl, i, wr] = s, yeni = !this.T; this.T = { x, z, h, u, v, r, d, fl, wr, t: performance.now() }; this.i = i | 0; if (yeni || Math.hypot(x - this.P.x, z - this.P.z) > 14) { Object.assign(this.P, { x, z, h }); for (let k = 0; k < 4; k++) this.tr.lift(k); } }
  update(dt) {
    const T = this.T, P = this.P, W = this.g.W; if (!T) return; const a = Math.min(.45, (performance.now() - T.t) / 1000), h = T.h + T.r * a, hm = T.h + T.r * a * .5, s = Math.sin(hm), c = Math.cos(hm), px = T.x + (s * T.u + c * T.v) * a, pz = T.z + (c * T.u - s * T.v) * a, k = 1 - Math.exp(-dt * 9), s2 = Math.sin(P.h), c2 = Math.cos(P.h);
    P.x += (s2 * T.u + c2 * T.v) * dt * (a < .45 ? 1 : 0); P.z += (c2 * T.u - s2 * T.v) * dt * (a < .45 ? 1 : 0); P.h += T.r * dt; P.x += (px - P.x) * k; P.z += (pz - P.z) * k; P.h += wrapPi(h - P.h) * k; P.u = T.u; P.v = T.v; P.r = T.r; P.d = damp(P.d, T.d, 14, dt); P.wr = T.wr; P.wf = T.u / RW; P.speed = Math.hypot(T.u, T.v); P.ay = damp(P.ay, T.r * T.u, 8, dt); P.beta = P.speed < 2 ? 0 : Math.atan2(T.v, Math.abs(T.u));
    const ok = this.i > W.road.base + 3 && this.i < W.road.end - 3; this.car.g.visible = this.tag.visible = ok; if (!ok) return; W.road.project(P.x, P.z, this.i, P.f); this.car.pose(P, this.ground, dt, { night: W.night, brake: T.fl & 1, rev: false });
    const cam = this.g.cam.position, d = Math.hypot(P.x - cam.x, P.z - cam.z), q = clamp(d * .12, 1.9, 7); this.tag.position.set(P.x, this.car.y0 + this.car.roof + .55 + q * .12, P.z); this.tag.scale.set(q, q / 4, 1); this.tag.material.opacity = d > 220 ? .55 : 1;
    if (d < 120) this.g.emitFx(P, this.car, this.acc, this.ground, this.tr, dt, d < 45 ? .6 : .25, T.fl & 1);
  }
  dispose() { const S = this.g.W.scene; S.remove(this.car.g, this.tag); this.tr.t.forEach(t => { t.m.removeFromParent(); t.g.dispose(); }); this.car.g.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose?.(); o.material.dispose(); } }); this.tag.material.map.dispose(); this.tag.material.dispose(); }
}
class Net {
  constructor(g) { this.g = g; this.peers = new Map(); this.on = false; this.cars = new Map(); this.rd = 0; this.st = 'lobi'; this.round = null; }
  async open(code, create) {
    this.close(); const T = this.t = window.claude?.use ? new OdaClaude() : new OdaPeer(); for (let i = 0; ; i++) { const kod = create ? String(1000 + (Math.random() * 9000 | 0)) : code; try { this.id = await T.open(kod, create, { peer: (id, d) => this.peer(id, d), left: id => this.left(id), dead: m => this.dead(m) }); this.code = kod; break; } catch (e) { if (e === 'dolu' && i < 5) continue; T.close(); this.t = null; throw e instanceof Error ? e : new Error('Oda açılamadı, tekrar dene.'); } }
    this.host = create; this.on = true; this.st = 'lobi'; this.rd = 0; this.round = null; this.iv = setInterval(() => this.tick(), 66); this.n = 0;
    if (!create) { for (let i = 0; i < 50 && ![...this.peers.values()].some(p => p.h); i++) await new Promise(r => setTimeout(r, 100)); if (!this.on) throw new Error('Oda dolu.'); if (![...this.peers.values()].some(p => p.h)) { this.close(); throw new Error('Bu kodda oda yok.'); } }
  }
  mine() { const g = this.g, P = g.P, q = (v, k = 100) => Math.round(v * k) / k, yar = this.st === 'yaris' || this.st === 'hazir'; return { n: save.ad || 'Oyuncu', c: save.car, k: renk(save.car), pl: save.plaka, h: this.host ? 1 : 0, st: this.st, rd: this.rd, p: Math.round(this.st === 'bitti' ? g.score : yar ? g.score + g.pot * g.mult : 0), sk: this.st === 'lobi' && save.pay ? { i: save.pid, s: g.benim().s } : undefined, s: this.st !== 'lobi' ? [q(P.x), q(P.z), q(P.h, 1000), q(P.u), q(P.v), q(P.r, 1000), q(P.d, 1000), (g.in.brake > .05 || g.in.hand ? 1 : 0), P.f.i | 0, q(P.wr, 10)] : null, r: this.host ? this.round : null }; }
  tick() { if (!this.t) return; this.n++; if (this.st === 'lobi' && this.n % 6) return; if (this.st === 'bitti' && this.n % 3) return; this.t.send(this.mine()); if (this.host) this.hostTick(); }
  peer(id, raw) {
    const d = temizle(raw); if (!d) return; if (raw.sk && typeof raw.sk.i === 'string') { const j = JSON.stringify(raw.sk.s) || ''; if (j.length < 600 && this.skG?.get(id) !== j) { (this.skG = this.skG || new Map()).set(id, j); this.g.skor?.gel(raw.sk.i, JSON.stringify({ n: d.n, t: Date.now(), s: raw.sk.s })); } } /* sunucuya ulaşılamasa da odadakilerin rekorları listeye girer */ const o = this.peers.get(id); if (!o && this.peers.size >= ENCOK - 1) return; this.peers.set(id, d); if (!o || o.n !== d.n || o.c !== d.c || o.st !== d.st || o.k !== d.k) this.g.netUi(); if (d.h && d.r && !this.host) this.follow(d.r);
    if (d.s && d.rd === this.rd && this.st !== 'lobi') { let c = this.cars.get(id); if (!c && this.st !== 'bitti' && d.st !== 'lobi') { c = new Rakip(this.g, d); this.cars.set(id, c); } c?.set(d.s); }
  }
  left(id) { const p = this.peers.get(id); if (!p) return; this.peers.delete(id); this.drop(id); if (p.h && !this.host) this.dead('Kurucu çıktı, oda kapandı.'); else { this.g.netUi(); if (this.g.state === 'play') this.g.toast(p.n + ' çıktı'); } }
  drop(id) { this.cars.get(id)?.dispose(); this.cars.delete(id); }
  dead(m) { if (!this.on) return; this.close(); this.g.netDead(m || 'Bağlantı koptu.'); }
  close() { clearInterval(this.iv); this.t?.close(); this.t = null; for (const id of [...this.cars.keys()]) this.drop(id); this.peers.clear(); this.on = false; this.host = false; this.st = 'lobi'; this.round = null; this.rd = 0; }
  // --- tur
  start() { if (!this.host) return; this.round = { id: (this.round?.id || 0) + 1, seed: Math.random() * 1e9 | 0, map: save.map, go: 0, g: [this.id, ...this.peers.keys()] }; this.t0 = performance.now(); this.enter(this.round); }
  hostTick() { const r = this.round; if (!r || r.go || this.st !== 'hazir') return; const all = r.g.every(id => id === this.id || !this.peers.has(id) || this.peers.get(id).rd === r.id); if ((all && performance.now() - this.t0 > 600) || performance.now() - this.t0 > 14000) { this.round = { ...r, go: 1 }; this.g.netGo(); } }
  follow(r) { this.last = r; if (r.id !== this.rd) { if (r.g.includes(this.id) && !r.go) this.enter(r); else if (r.go && this.wait !== r.id) { this.wait = r.id; this.g.netUi(); } } else if (r.go && this.st === 'hazir') this.g.netGo(); }
  enter(r) { if (this.busy === r.id) return; this.busy = r.id; for (const id of [...this.cars.keys()]) this.drop(id); this.g.netLoad(r).then(() => { this.rd = r.id; this.st = 'hazir'; }); }
  board() { const L = [{ id: this.id, n: save.ad || 'Sen', p: this.mine().p, me: 1, i: this.g.P.f.i }]; for (const [id, d] of this.peers) if (d.rd === this.rd && d.st !== 'lobi') L.push({ id, n: d.n, p: d.p, i: d.s ? d.s[8] : 0 }); return L.sort((a, b) => b.p - a.p); }
  // --- arabalar arası temas: kendi arabamı iterim, karşı taraf da kendininkini
  update(dt) {
    this.near = 0; const P = this.g.P; for (const c of this.cars.values()) { c.update(dt); if (!c.car.g.visible) continue; const Q = c.P, D = Math.hypot(Q.x - P.x, Q.z - P.z); if (D < 15 && Q.speed > 5) this.near = 1; if (D > 6 || this.g.state !== 'play') continue; const s = Math.sin(P.h), k = Math.cos(P.h), sq = Math.sin(Q.h), kq = Math.cos(Q.h), ml = (P.c.L || 2.12) - .9, ql = (Q.c.L || 2.12) - .9;
      for (const a of [-ml, 0, ml]) for (const b of [-ql, 0, ql]) { let nx = P.x + s * a - Q.x - sq * b, nz = P.z + k * a - Q.z - kq * b; const d = Math.hypot(nx, nz) || .01, pen = 1.84 - d; if (pen <= 0) continue; nx /= d; nz /= d; P.x += nx * pen * .09; P.z += nz * pen * .09;
        const vx = s * P.u + k * P.v + k * P.r * a - (sq * Q.u + kq * Q.v), vz = k * P.u - s * P.v - s * P.r * a - (kq * Q.u - sq * Q.v), vn = vx * nx + vz * nz; if (vn >= 0) continue; const j = -vn * .15, fx = nx * j, fz = nz * j; P.u += s * fx + k * fz; const lat = k * fx - s * fz; P.v += lat; P.r += lat * a * .35; if (-vn > 1.5 && performance.now() - (this.hitT || 0) > 350) { this.hitT = performance.now(); this.g.snd.hit(Math.min(5, -vn)); this.g.shake = Math.min(.7, -vn / 9); } } }
  }
}

// ---------- skorlar: telefondaki liste + arkadaş sıralaması ----------
// Arkadaş sıralaması ücretsiz, herkese açık üç MQTT sunucusunda durur (biri çalışsa yeter).
// Oraya yalnız oyuncunun yazdığı ad ve en iyi skorları gider, o da "Sıralamaya katıl" dedikten sonra.
const SkorSunucu = globalThis.SKOR_URL || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'], SKOR_KONU = globalThis.SKOR_KONU || 'zumergurlen/yanla/skor1/';
const SKOR_YER = { dag: 'Dağ Geçidi', mahalle: 'Karlı Mahalle', gol: 'Donmuş Göl', peri: 'Peri Bacaları' }, SKOR_ARABA = { boran: 'Boran', doruk: 'Doruk', taksi: 'Taksi', tipi: 'Tipi', dolmus: 'Dolmuş', poyraz: 'Poyraz', ayaz: 'Ayaz', kiragi: 'Kırağı', lodos: 'Lodos', cig: 'Çığ', zemheri: 'Zemheri' };
const temizAd = s => String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 12);
class Mqtt { // en küçük MQTT 3.1.1 istemcisi (yalnız abone ol + sakla)
  constructor(url, konu, cb) {
    this.ok = false; this.q = []; this.b = new Uint8Array(0); const w = this.w = new WebSocket(url, 'mqtt'); w.binaryType = 'arraybuffer'; const str = s => { const u = new TextEncoder().encode(s); return [u.length >> 8, u.length & 255, ...u]; }; this.str = str;
    w.onopen = () => this.raw(0x10, [...str('MQTT'), 4, 2, 0, 60, ...str('yanla' + Math.random().toString(36).slice(2, 12))]);
    w.onmessage = e => { const n = new Uint8Array(e.data), m = new Uint8Array(this.b.length + n.length); m.set(this.b); m.set(n, this.b.length); this.b = m; for (;;) { let i = 1, L = 0, k = 1, x; const B = this.b; if (B.length < 2) return; do { if (i >= B.length || i > 4) return; x = B[i++]; L += (x & 127) * k; k *= 128; } while (x & 128); if (L > 65536) { this.close(); return; } if (B.length < i + L) return; const p = B.subarray(i, i + L), t = B[0] >> 4; this.b = B.slice(i + L);
      if (t === 2) { if (p[1] !== 0) { this.close(); return; } this.ok = true; this.raw(0x82, [0, 1, ...str(konu + '+'), 0]); this.q.splice(0).forEach(f => f()); cb.open?.(); this.iv = setInterval(() => this.raw(0xC0, []), 40000); }
      else if (t === 3) { const n = p[0] << 8 | p[1], ad = new TextDecoder().decode(p.subarray(2, 2 + n)), o = 2 + n + ((B[0] >> 1) & 3 ? 2 : 0); cb.msg(ad.slice(konu.length), new TextDecoder().decode(p.subarray(o))); } } };
    w.onclose = w.onerror = () => { clearInterval(this.iv); this.ok = false; if (!this.end) { this.end = 1; cb.close?.(); } };
  }
  raw(h, body) { const L = []; let n = body.length; do { let x = n % 128; n = Math.floor(n / 128); if (n) x |= 128; L.push(x); } while (n); if (this.w.readyState === 1) this.w.send(new Uint8Array([h, ...L, ...body])); }
  put(konu, s) { const f = () => this.raw(0x31, [...this.str(konu), ...new TextEncoder().encode(s)]); this.ok ? f() : this.q.push(f); }
  pub(konu, s) { if (this.ok) this.raw(0x30, [...this.str(konu), ...new TextEncoder().encode(s)]); }
  close() { this.end = 1; clearInterval(this.iv); try { this.w.close(); } catch (e) {} this.ok = false; }
}
class Skor {
  constructor(degisti) { this.cb = degisti || (() => {}); this.L = new Map(); this.c = []; this.durum = ''; try { for (const [k, v] of Object.entries(JSON.parse(localStorage.getItem('yanla-liste')) || {})) { const e = this.temiz(v); if (e) this.L.set(k, e); } } catch (e) {} }
  temiz(o) { if (!o || typeof o !== 'object') return null; const n = temizAd(o.n), s = {}; if (!n) return null; for (const m in SKOR_YER) { const v = o.s?.[m]; if (Array.isArray(v) && Number.isFinite(v[0]) && v[0] > 0) s[m] = [Math.min(5e7, Math.round(v[0])), Number.isFinite(v[1]) ? Math.max(0, Math.min(1e6, Math.round(v[1]))) : 0, Object.hasOwn(SKOR_ARABA, v[2]) ? v[2] : '']; } return Object.keys(s).length ? { n, t: Number.isFinite(o.t) ? o.t : 0, s } : null; }
  // bağlan, listeyi al; ben verilirse kendi kaydını da yaz ({pid, n, s}) — s boşsa kaydı siler
  baglan(ben, sil) {
    if (ben) this.ben = { ...ben, sil }; const yaz = () => { const b = this.ben; if (!b?.pid) return; const v = b.sil ? '' : JSON.stringify({ n: b.n, t: Date.now(), s: b.s }); for (const c of this.c) if (!c.end) c.put(SKOR_KONU + b.pid, v); if (b.sil) { this.L.delete(b.pid); this.sakla(); } };
    clearTimeout(this.kap); this.kap = setTimeout(() => this.kapat(), 90000); if (this.c.some(c => !c.end)) { yaz(); return; } if (typeof WebSocket === 'undefined') { this.durum = 'yok'; return; }
    this.durum = 'bekle'; this.c = []; for (const u of [].concat(SkorSunucu)) try { this.c.push(new Mqtt(u, SKOR_KONU, { open: () => { this.durum = 'var'; this.cb(); }, msg: (k, s) => this.gel(k, s), close: () => { if (this.c.every(c => c.end) && this.durum !== 'kapali') { this.durum = this.durum === 'var' ? 'kapali' : 'yok'; this.cb(); } } })); } catch (e) {}
    if (!this.c.length) this.durum = 'yok'; yaz(); clearTimeout(this.zm); this.zm = setTimeout(() => { if (this.durum === 'bekle') { this.durum = 'yok'; this.cb(); } }, 12000);
  }
  gel(k, s) { if (!/^[a-z0-9]{6,20}$/.test(k)) return; if (!s) { this.L.delete(k); this.sakla(); return; } if (s.length > 1200) return; let o; try { o = this.temiz(JSON.parse(s)); } catch (e) { return; } if (!o) return; const e = this.L.get(k); if (e && e.t > o.t) return; if (!e && this.L.size >= 300) return; this.L.set(k, o); this.sakla(); }
  sakla() { clearTimeout(this.sk); this.sk = setTimeout(() => { try { localStorage.setItem('yanla-liste', JSON.stringify(Object.fromEntries(this.L))); } catch (e) {} this.cb(); }, 120); }
  kapat() { if (this.durum === 'var') this.durum = 'kapali'; for (const c of this.c) c.close(); this.c = []; }
  // aynı adla iki telefon varsa iyisini göster
  sira(m, ben) { const A = new Map(), ek = (n, v, me) => { const k = me ? '#' : n.toLocaleLowerCase('tr'), e = A.get(k); if (!e || v[0] > e.p) A.set(k, { n, p: v[0], d: v[1], c: v[2], me }); }; const bn = ben?.n?.toLocaleLowerCase('tr'); for (const [k, e] of this.L) if (e.s[m] && k !== ben?.pid) ek(e.n, e.s[m], !!bn && e.n.toLocaleLowerCase('tr') === bn); if (ben?.s?.[m]) ek(ben.n || 'Sen', ben.s[m], true); return [...A.values()].sort((a, b) => b.p - a.p).slice(0, 50); }
}

// ---------- oyun ----------
const $ = id => document.getElementById(id), fmt = n => Math.round(n).toLocaleString('tr-TR');
const YERLER = ['Kardüzü', 'Ayazgeçidi', 'Buzlugedik', 'Zemheri', 'Akyamaç', 'Tipibaşı', 'Soğukoluk', 'Kırağı', 'Buzdere', 'Karakış', 'Kurtini', 'Dondurmaz', 'Çatalçam', 'Sisli Bel', 'Poyrazlı', 'Son Durak'];
const RENK = { doruk: ['#838a92', '#f1f3f5', '#1f3b57', '#7a1420'], taksi: ['#f5b700', '#17a398', '#e9ecef', '#20242a'], dolmus: ['#eceff1', '#f2d14b', '#9fd0e8', '#bcd6a0'], poyraz: ['#2f5d4a', '#b5551d', '#d8d2c0', '#2b2f36'], boran: ['#b3121a', '#e9ecef', '#14532d', '#1c2026'], tipi: ['#1c46ba', '#c9ced4', '#5b1a8a', '#101318'], ayaz: ['#f0b400', '#d9480f', '#eef1f4', '#0e7490'], kiragi: ['#8fb3c9', '#f1f3f5', '#5c2434', '#23303d'], lodos: ['#c2410c', '#d5d9de', '#17324d', '#15181c'], cig: ['#0f8a5f', '#e23b2e', '#f2c230', '#2456a6'], zemheri: ['#5b6b3a', '#d9dde1', '#7c1d1d', '#22262b'] };
const CYL = { boran: 4, doruk: 4, taksi: 4, tipi: 6, dolmus: 4, poyraz: 6, ayaz: 5, kiragi: 'dizel', lodos: 4, cig: 3, zemheri: 4 }, ENVK = [1, .95, 1, .75, .85, 1]; MODEL.ekle({ RENK, PLAKA, CYL, SKOR_ARABA });
const KEY = 'yanla1', save = Object.assign({ best: 0, dist: 0, total: 0, car: 'boran', col: { boran: 0, tipi: 0, ayaz: 0 }, snd: 1, assist: 1, cam: 0, seen: 0, ctl: 'tilt', hs: 1, off: 0, yan: 1 }, (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
save.col = Object.assign(Object.fromEntries(Object.keys(CARS).map(k => [k, 0])), save.col); save.rec = save.rec || { dag: { p: save.best || 0, d: save.dist || 0 } }; if (!HARITA[save.map]) save.map = 'dag'; if (!CARS[save.car]) save.car = 'boran'; if (MODEL.eski.includes(save.car)) save.car = 'seher';
const BOYA = ['#b3121a', '#7a1420', '#d9480f', '#f0b400', '#f2d14b', '#1f7a3d', '#2f5d4a', '#17a398', '#1c46ba', '#1f3b57', '#5b1a8a', '#d6457f', '#f1f3f5', '#aab0b7', '#5b636c', '#15181d'];
save.boya = save.boya || {}; save.plaka = save.plaka || ''; save.runs = save.runs || {}; if (!/^[a-z0-9]{10}$/.test(save.pid || '')) save.pid = Array.from({ length: 10 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.random() * 36 | 0]).join('');
const renk = id => /^#[0-9a-f]{6}$/i.test(save.boya[id] || '') ? save.boya[id] : RENK[id][save.col[id]] || RENK[id][0], temizPlaka = s => String(s ?? '').toLocaleUpperCase('tr').replace(/[^0-9A-ZÇĞİÖŞÜ ]/g, '').replace(/ {2,}/g, ' ').trimStart().slice(0, 10);
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

class Game {
  constructor() {
    const R = this.R = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); R.debug.onShaderError = (g, p, v, f) => { console.error('gölgelendirici', g.getProgramInfoLog(p), g.getShaderInfoLog(f)); if (GK_SADE) return; try { localStorage.setItem('gk_sade', GK_SURUM); location.reload(); } catch (e) {} }; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.info.autoReset = true;
    this.cam = new THREE.PerspectiveCamera(60, 1, .12, 1300); this.W = new World(R); this.snd = new Sound(); this.snd.on = !!save.snd; this.state = 'load'; this.in = { steer: 0, gas: 0, brake: 0, hand: 0, assist: !!save.assist }; this.tilt = new Tilt(); this.net = new Net(this); this.dl = false; this.keys = {}; this.q = 0; this.ft = []; this.t = 0; this.pr = {};
    this.ground = (x, z) => { const q = this.pr; this.W.road.project(x, z, this.P.f.i ?? 8, q); return q.y + Math.min(Road.profile(q.e, q.s, q.b), .5); };
  }
  async load() {
    const bar = $('bar'), nf = () => new Promise(r => setTimeout(r, 16)); try { await Promise.race([Promise.all([document.fonts.load('800 40px Overpass'), document.fonts.load('600 20px Overpass')]), new Promise(r => setTimeout(r, 1800))]); } catch (e) {}
    await Promise.race([CEVRE.hazir, new Promise(r => setTimeout(r, 25000))]); for (const p of this.W.build()) { bar.style.transform = `scaleX(${p * (save.map === 'gonen' ? .3 : 1)})`; await nf(); } this.W.bakeEnvs(); bar.style.transform = `scaleX(${save.map === 'gonen' ? .3 : .95})`; await nf();
    this.tracks = new Tracks(this.W.scene); this.spray = new Spray(this.W.scene); this.snow = new Snowfall(this.W.scene); this.cars = {}; this.pick(save.car, true); this.resize(); addEventListener('resize', () => this.resize()); if (save.map === 'gonen' && this.sehirKur) { $('lmsg').textContent = 'Gönen sokakları kuruluyor…'; try { await this.sehirKur(v => { bar.style.transform = `scaleX(${.3 + v * .67})`; }); } catch (h) { console.error(h); save.map = 'dag'; } } this.newWorld(); this.setHava(MAP.hava[0]); this.menuCam(0, true); this.R.compile(this.W.scene, this.cam);
    this.state = 'menu'; document.body.dataset.s = 'menu'; this.ui(); this.last = performance.now(); const loop = n => { requestAnimationFrame(loop); this.frame(n); }; requestAnimationFrame(loop);
  }
  resize() {
    if (document.activeElement?.tagName === 'INPUT') return; // klavye açılınca yerleşim oynamasın
    EKRAN.yan = save.yan !== 0; yerlestir(); const w = EKRAN.W, h = EKRAN.H, Q = (globalThis.TEL ? [[2, 2048, 110], [1.7, 1024, 84], [1.5, 1024, 58], [1.3, 1024, 34]] : [[2, 4096, 110], [1.5, 2048, 90], [1.2, 1024, 60], [.95, 1024, 34]])[this.q]; this.R.setPixelRatio(Math.min(devicePixelRatio || 1, Q[0])); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.port = w < h;
    const s = this.W.sun.shadow; if (s.mapSize.x !== Q[1]) { s.mapSize.set(Q[1], Q[1]); s.map?.dispose(); s.map = null; } this.W.treeCap = Q[2]; this.W.treeR = Q[2] > 80 ? 62 : 44; const ph = h * this.R.getPixelRatio(); this.ph = ph;
  }
  newWorld() {
    const W = this.W, seed = this.seedNext ?? (Math.random() * 1e9 | 0); if (this.mapOn !== save.map) { W.setMap(save.map); this.mapOn = save.map; if (this.envI != null) this.envs(this.envI); } else W.decor.select(save.map); W.reset(seed); this.P = new Physics(CARS[save.car]); const p = W.sampleAt(26); this.P.reset(p.x, p.z, p.h); W.road.project(p.x, p.z, 13, this.P.f); while (W.stream(p.x, p.z, 13, 99)); W.updateFar(p.x, p.z, 13, true); W.place(p.x, p.z, 13, Math.sin(p.h), Math.cos(p.h)); this.tracks.clear(); this.spray.clear(); this.cy = p.y; this.yaw = p.h; this.cp = 0; this.gate = 0;
  }
  haritaSec(m) { if (m === save.map || this.busy) return; this.snd.start(); this.busy = 1; save.map = m; store(); this.ui(); $('white').classList.add('on'); setTimeout(() => { this.newWorld(); this.setHava(MAP.hava[0]); this.menuCam(0); this.busy = 0; $('white').classList.remove('on'); }, 330); }
  setHava(i) { this.hi = i; const h = HAVA[i]; this.hava = { a: i, b: i, t: 1 }; this.W.applyHava(h, h, 0); this.R.toneMappingExposure = this.W.exp; this.envs(i); this.fxLight(); }
  envs(i) { for (const k in this.cars) this.cars[k].setEnv(this.W.envs[i], ENVK[i]); for (const c of this.net.cars.values()) c.car.setEnv(this.W.envs[i], ENVK[i]); const b = this.W.roads.buz; if (b) { const n = !b.envMap; b.envMap = this.W.envs[i]; b.envMapIntensity = .9 * ENVK[i]; if (n) b.needsUpdate = true; } this.envI = i; }
  fxLight() { const W = this.W, u = this.spray.u, n = W.night, h = W.hemi, s = W.sun, f = (o, a, b, g) => o.setRGB(Math.min(1, (h.color.r * h.intensity * a + s.color.r * s.intensity * b) * g), Math.min(1, (h.color.g * h.intensity * a + s.color.g * s.intensity * b) * g), Math.min(1, (h.color.b * h.intensity * a + s.color.b * s.intensity * b) * g)); f(u.uA.value, .42, .1, .95); f(u.uB.value, .5, .32, 1.05); u.uR.value = n * n; this.snow.u.uCol.value.copy(u.uB.value).lerp(new THREE.Color(1, 1, 1), .35 * (1 - n)); }
  pick(id, init) {
    if (!this.cars[id]) { this.cars[id] = new CarModel(id, new THREE.Color(renk(id)), save.plaka); this.W.scene.add(this.cars[id].g); if (this.envI != null) this.cars[id].setEnv(this.W.envs[this.envI], 1); } for (const k in this.cars) this.cars[k].g.visible = k === id; this.car = this.cars[id]; this.show = id; if (this.P) { const o = this.P; this.P = new Physics(CARS[id]); this.P.reset(o.x, o.z, o.h); Object.assign(this.P.f, o.f); } this.snd.engine(CYL[id]);
  }
  open(id) { return !!save.all || save.total >= CARS[id].puan; }
  // ---------- arayüz ----------
  ui() {
    const id = this.show, c = CARS[id], ok = this.open(id); $('cname').textContent = c.ad; $('ctype').textContent = `${c.tip}, ${c.hp} beygir`; $('cols').hidden = !ok; $('bkut').innerHTML = [...new Set([...RENK[id], ...BOYA])].slice(0, 18).map(h => `<button type="button" data-k="${h}" aria-label="Renk ${h}" aria-pressed="${h === renk(id)}" style="--k:${h}"></button>`).join(''); $('bozel').value = renk(id); $('ckut').style.setProperty('--k', renk(id));
    $('lock').hidden = ok; if (!ok) { $('lockt').textContent = `${fmt(c.puan - save.total)} puan daha topla, kilidi açılsın`; $('lockb').style.transform = `scaleX(${clamp(save.total / c.puan, .01, 1)})`; } $('go').disabled = $('free').disabled = !ok; const rc = save.rec[save.map]; $('rec').textContent = rc?.p ? `${HARITA[save.map].ad} rekorun ${fmt(rc.p)}` : 'Gaz, kontra, el freni. Yol bitmez.'; for (const b of $('maps').children) b.setAttribute('aria-pressed', b.dataset.m === save.map); for (const [k, b] of [['snd', 'osnd'], ['assist', 'oass'], ['all', 'oall'], ['yan', 'oyan']]) $(b).setAttribute('aria-checked', !!save[k]);
  }
  // kontrol şekli: telefonu çevirme çalışmıyorsa direksiyona düşer
  ctlUi() {
    const T = this.tilt, w = save.ctl === 'tilt' && T.st !== 'yok'; document.body.dataset.c = w ? 'tilt' : 'wheel'; for (const b of $('oct').children) b.setAttribute('aria-checked', b.dataset.v === save.ctl); for (const b of $('ohs').children) b.setAttribute('aria-checked', +b.dataset.v === save.hs);
    $('tset').hidden = !w; $('octn').textContent = save.ctl !== 'tilt' ? 'Direksiyon solda, gaz ve fren sağda.' : T.st === 'yok' ? (window.claude ? 'Bu ekranda hareket sensörü kapalı, o yüzden direksiyon çıkıyor. Oyunu Safari veya Chrome’da açınca çalışır.' : 'Telefon hareket sensörüne izin vermedi, o yüzden direksiyon çıkıyor.') : 'Ekranın sağı gaz, solu fren. Telefonu direksiyon gibi çevir.';
  }
  go(s) { this.state = s; document.body.dataset.s = s; }
  async begin(free) {
    if (this.starting) return; navigator.wakeLock?.request('screen').catch(() => {}); this.starting = 1; this.snd.start(); this.dl = false; this.hold = 0; this.net.close(); this.free = free; const tl = save.ctl === 'tilt' ? this.tilt.start() : null; $('white').classList.add('on'); const no = tl && !(await tl); this.ctlUi(); setTimeout(() => { this.starting = 0; this.newWorld(); this.setHava(MAP.hava[0]); Object.assign(this, { time: 32 * MAP.ts, score: 0, pot: 0, mult: 1, ct: 0, gap: 0, dT: 0, bestCombo: 0, bestAng: 0, dtot: 0, stuck: 0, cdn: 3.2, cps: 0, sgn: 0, edge: 0, trav: 0, lastHit: 9, ended: 0, hint: save.seen ? 99 : 0, hintT: 0, yc: 0 }); this.nextGate(); document.body.dataset.f = free ? 1 : 0; this.go('play'); this.camInit = 1; $('white').classList.remove('on'); if (no) setTimeout(() => this.toast('Burada sensör kapalı, direksiyonla sür'), 500); }, 330);
  }
  nextGate() { const s = 26 + (this.cps + 1) * 460, nm = YERLER[this.cps % YERLER.length]; this.gs = s; this.gn = nm; this.gbon = Math.max(13, 20.5 - this.cps * .5) * MAP.ts; this.W.setGate(this.cps % 2, s, nm, this.free || this.dl ? `${this.cps + 1}. geçit` : `+${Math.round(this.gbon)} sn`); }
  toast(t, k = '') { const e = $('toast'); e.className = ''; void e.offsetWidth; e.textContent = t; e.className = 'on ' + k; }
  bankPot() { if (this.pot > 60) { const p = this.pot * this.mult; this.score += p; if (p > this.bestCombo) this.bestCombo = p; const s = Math.min(8, this.dT * .42); if (!this.free && !this.dl) this.time += s; const w = p > 15000 ? 'Efsane' : p > 6000 ? 'Usta işi' : p > 2200 ? 'Şahane' : p > 700 ? 'Güzel' : ''; this.toast(`${w ? w + ' ' : ''}+${fmt(p)}` + (this.free || this.dl || s < .5 ? '' : `  +${s.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} sn`), 'g'); if (w) this.snd.bank(); } this.pot = 0; this.mult = 1; this.ct = 0; this.dT = 0; this.sgn = 0; this.gap = 0; }
  logic(dt) {
    if (this.hold) return;
    const P = this.P, b = P.beta / DEG, a = Math.abs(b), v = P.speed * 3.6; const f = P.f;
    if (this.cdn > 0) { const o = Math.ceil(this.cdn); this.cdn = this.dl ? (this.goAt - performance.now()) / 1000 : this.cdn - dt; const n = Math.ceil(this.cdn); if (n !== o) { if (n > 0) { $('cd').textContent = n; this.snd.tick(); } else { $('cd').textContent = 'Yanla!'; this.snd.tick(1); setTimeout(() => $('cd').textContent = '', 700); } } if (this.cdn <= 0 && this.dl) { this.endAt = performance.now() + TUR * 1000; this.net.st = 'yaris'; } return; }
    this.trav = Math.max(this.trav, f.s - 26); this.lastHit += dt;
    // çarpma
    if (P.hit > 1.2 && this.lastHit > .35) { const h = P.hit; this.lastHit = 0; this.snd.hit(h); this.shake = Math.min(1, h / 9); try { navigator.vibrate?.(h > 4 ? 60 : 20); } catch (e) {} if (h > 5.2) { if (this.pot > 100) this.toast('Kombo yandı', 'r'); this.pot = 0; this.mult = 1; this.dT = 0; this.ct = 0; } else if (this.pot > 0 && a > 12) { this.pot += 150; this.toast('Kar duvarını sıyırdın +150'); } }
    // drift puanı
    const dr = a > 11 && v > 20 && Math.abs(wrapPi(P.h - f.h)) < 2;
    if (dr) { this.gap = 0; this.ct += dt; this.dT += dt; this.dtot += dt; const td = this.dl && this.net.near; if (td && !this.tdm) this.toast('Tandem! 2 kat puan', 'g'); this.tdm = td; this.pot += v * Math.min(a, 60) * .058 * dt * (td ? 2 : 1); this.mult = Math.min(8, 1 + Math.floor(this.ct / 2.1)); this.bestAng = Math.max(this.bestAng, Math.min(a, 90)); const s = Math.sign(b); this.sw = (this.sw || 0) - dt; if (a > 20) { if (this.sgn && s !== this.sgn && this.sw <= 0) { this.sw = 2.5; this.pot += 200; this.ct += .8; this.toast('Yön değiştirdin +200'); } this.sgn = s; } const re = Math.abs(f.e - Math.sin(wrapPi(P.h - f.h)) * 2.1); this.edge += re > HALF - .8 && P.hit === 0 && this.lastHit > 1 ? dt : -this.edge; if (this.edge > .55) { this.edge = -1.2; this.pot += 250; this.toast('Sınırda! +250'); } this.yc += a > 52 && v > 32 ? dt : -this.yc; if (this.yc > .7) { this.yc = -3; this.pot += 400; this.toast('Yengeç gibi! +400'); } }
    else if (this.pot > 0 && (this.gap += dt) > 1.25) this.bankPot();
    const tc = this.W.decor.touch(P); if (tc === 1) { this.snd.tone(180, .12, .25, 0, 'square'); this.snd.noise(.12, 'bandpass', 1400, 500, .4); this.toast('Dubayı uçurdun!', 'r'); } else if (tc === 2 && (dr || this.pot > 0)) { this.pot += 250; this.snd.tone(1175, .18, .1, 0, 'triangle'); this.toast('Dubayı sıyırdın +250'); }
    // kontrol noktası
    if (f.s > this.gs) { this.cps++; if (!this.free && !this.dl) this.time += this.gbon; this.score += 500; this.snd.chime(); this.toast(this.free || this.dl ? `${this.gn} geçildi` : `${this.gn}  +${Math.round(this.gbon)} sn`, 'b'); this.nextGate(); if (this.cps % 2 === 0) { const n = MAP.hava[(this.cps / 2) % 4]; this.hava = { a: this.hi, b: n, t: 0 }; this.hi = n; } }
    if (!this.free) { const o = this.time; if (this.dl) this.time = Math.max(0, (this.endAt - performance.now()) / 1000); else this.time -= dt; if (this.time < 6 && Math.ceil(o) !== Math.ceil(this.time) && this.time > 0) this.snd.tick(); if (this.time <= 0) { this.time = 0; this.finish(); } }
    // takılma
    const off = Math.abs(wrapPi(P.h - f.h)) > 1.9; this.stuck = (P.speed < 1.3 && this.in.gas > .5) || (off && P.speed < 5) ? this.stuck + dt : 0; if (this.stuck > 2) this.rescue();
    this.hints(dt, dr);
  }
  rescue() { this.stuck = 0; const P = this.P, p = this.W.sampleAt(P.f.s); $('white').classList.add('on'); setTimeout(() => { P.reset(p.x, p.z, p.h, 4); this.yaw = p.h; for (let i = 0; i < 4; i++) this.tracks.lift(i); $('white').classList.remove('on'); }, 200); }
  hints(dt, dr) {
    if (this.hint > 5) return; this.hintT += dt; const H = $('hint'), tm = document.body.dataset.c === 'tilt', T = [tm ? 'Ekranın sağına bas, basılı tut: gaz' : 'Sağdaki GAZ pedalına bas, basılı tut', tm ? 'Telefonu direksiyon gibi sağa sola çevir' : 'Sol tarafta parmağını kaydır, direksiyon döner', tm ? 'Viraja gelince çevir ve soldaki EL FRENİ’ne dokun, arkası kaysın' : 'Viraja gelince döndür ve EL FRENİ’ne dokun, arkası kaysın', 'Kayarken gazı bırakma, gideceğin yöne doğru çevir', 'Uzun drift süre kazandırır']; const ok = [this.in.gas > .5 && this.P.speed > 3, Math.abs(this.in.steer) > .3 && this.hintT > 1.5, this.in.hand > 0 || dr, dr && this.hintT > 2.5, this.hintT > 3.5][this.hint];
    if (this.hint < 5) H.textContent = T[this.hint]; H.className = 'on'; if (ok || this.hintT > 9) { this.hint++; this.hintT = 0; if (this.hint > 4) { this.hint = 99; H.className = ''; save.seen = 1; store(); } }
  }
  finish() {
    if (this.ended) return; this.bankPot(); this.ended = 1; this.go('end'); this.toast('Süre bitti', 'r'); this.snd.tone(330, .5, .14, 0, 'triangle'); this.snd.tone(220, .8, .14, .18, 'triangle'); if (this.dl) this.net.st = 'bitti'; setTimeout(() => this.results(), this.dl ? 2200 : 1500);
  }
  results() {
    $('again').firstChild.textContent = 'Tekrar yanla '; $('again').disabled = false; $('gar').textContent = 'Garaja dön';
    const rc = save.rec[save.map] || (save.rec[save.map] = { p: 0, d: 0 }), nb = this.score > rc.p && !this.free && !this.dl, was = Object.keys(CARS).filter(k => this.open(k)); save.total += Math.round(this.score); if (!this.free && !this.dl) { if (nb) { rc.p = Math.round(this.score); rc.c = save.car; } rc.d = Math.max(rc.d, this.trav); } $('osira').textContent = ''; if (!this.free && !this.dl && this.score > 0) this.kaydet(); const nw = Object.keys(CARS).filter(k => !MODEL.eski.includes(k) && this.open(k) && !was.includes(k)); store();
    $('oh').textContent = nw.length ? `${CARS[nw[0]].ad} açıldı!` : nb ? 'Yeni rekor!' : this.free ? 'Tur bitti' : 'Süre bitti'; $('osc').textContent = fmt(this.score); $('orows').innerHTML = [['Yol', `${(this.trav / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} km`], ['En iyi drift', fmt(this.bestCombo)], ['En geniş açı', `${Math.round(this.bestAng)}°`], ['Yan gittiğin süre', `${Math.round(this.dtot)} sn`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join(''); if (nw.length) this.nw = nw[0]; if (this.dl) this.netBoard(); document.body.dataset.f = this.dl ? 2 : this.free ? 1 : 0; $('hint').className = ''; this.go('over'); this.snd.duck(.35); this.ui();
  }
  // ---------- sıralama ----------
  benim() { const s = {}; for (const m in HARITA) { const r = save.rec[m]; if (r?.p > 0) s[m] = [Math.round(r.p), Math.round(r.d), r.c || '']; } return { pid: save.pid, n: save.ad || '', s }; }
  sirUi() {
    if (!this.skor) return; const ben = this.benim(), acik = document.body.classList.contains('sr'), cl = !!window.claude, tip = cl ? 'ben' : this.sirT || 'ark', m = this.sirM; if (!acik) return; $('stip').hidden = cl; for (const b of $('smap').children) b.setAttribute('aria-checked', b.dataset.m === m); for (const b of $('stip').children) b.setAttribute('aria-checked', b.dataset.v === tip);
    const sat = (i, n, alt, p, me) => { const li = document.createElement('li'); if (me) li.className = 'me'; for (const [t, x] of [['b', i], ['span', n], ['em', fmt(p)], ['small', alt]]) { const e = document.createElement(t); e.textContent = x; li.append(e); } return li; }, km = d => `${(d / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} km`; let L;
    if (tip === 'ark') L = this.skor.sira(m, ben).map((e, i) => sat(i + 1, e.n + (e.me && save.ad ? ' (sen)' : ''), [SKOR_ARABA[e.c], e.d ? km(e.d) : ''].filter(Boolean).join(', '), e.p, e.me)); else L = (save.runs[m] || []).map((e, i) => sat(i + 1, new Date(e.t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), `${CARS[e.c]?.ad || ''}, ${km(e.d)}`, e.p, i === 0)); if (!L.length && tip === 'ben' && save.rec[m]?.p > 0) L = [sat(1, 'Rekorun', km(save.rec[m].d), save.rec[m].p, true)];
    $('slis').replaceChildren(...L); $('sbos').hidden = !!L.length; $('sbos').textContent = tip === 'ark' ? (this.skor.durum === 'bekle' ? 'Liste geliyor…' : 'Bu haritada henüz skor yok. İlk sen ol.') : 'Bu haritada “Zamana karşı” oyna, skorların burada birikir.'; const pay = !!save.pay; $('spay').hidden = tip !== 'ark' || pay; $('scik').hidden = tip !== 'ark' || !pay; $('sdur').textContent = tip !== 'ark' ? '' : this.skor.durum === 'yok' ? 'Sıralamaya şu an ulaşılamıyor, son bilinen liste görünüyor.' : '';
  }
  kaydet() { // zamana karşı bitince
    const m = save.map, r = save.runs[m] = [...(save.runs[m] || []), { p: Math.round(this.score), d: Math.round(this.trav), c: save.car, t: Date.now() }].sort((a, b) => b.p - a.p).slice(0, 10); $('osira').textContent = ''; store(); if (save.pay && !window.claude) this.skor.baglan(this.benim());
    const L = window.claude ? [] : this.skor.sira(m, this.benim()), i = L.findIndex(e => e.me); if (L.length > 1 && i >= 0) $('osira').textContent = i ? `Sıralamada ${i + 1}. sıradasın. ${L[i - 1].n} ${fmt(L[i - 1].p - L[i].p)} puan önünde.` : 'Sıralamada birincisin!'; else { const y = r.findIndex(e => e.t === Math.max(...r.map(q => q.t))); $('osira').textContent = r.length > 1 && Date.now() - r[y].t < 5000 ? `Bu haritadaki ${y + 1}. en iyi skorun.` : ''; }
  }
  // ---------- online ----------
  runReset(o) { Object.assign(this, { time: 32 * MAP.ts, score: 0, pot: 0, mult: 1, ct: 0, gap: 0, dT: 0, bestCombo: 0, bestAng: 0, dtot: 0, stuck: 0, cdn: 3.2, cps: 0, sgn: 0, edge: 0, trav: 0, lastHit: 9, ended: 0, hint: 99, hintT: 0, yc: 0, tdm: 0 }, o); }
  async netLoad(r) { // tur dünyasını kur, sıradaki yerine geç
    if (save.ctl === 'tilt' && !this.tilt.live()) await this.tilt.start(); this.ctlUi(); $('white').classList.add('on'); await new Promise(q => setTimeout(q, 330)); this.dl = true; this.free = false; save.map = r.map; if (this.show !== save.car) this.pick(save.car); this.seedNext = r.seed; this.newWorld(); this.seedNext = undefined; this.setHava(MAP.hava[0]);
    const i = Math.max(0, r.g.indexOf(this.net.id)), p = this.W.sampleAt(34 - 8 * (i >> 1)), e = (i & 1 ? -1 : 1) * Math.min(2.3, HALF * .42); this.P.reset(p.x + Math.cos(p.h) * e, p.z - Math.sin(p.h) * e, p.h); this.W.road.project(this.P.x, this.P.z, 15, this.P.f); this.yaw = p.h; this.runReset({ time: TUR, cdn: 99, hold: 1 }); this.nextGate(); document.body.dataset.f = 2; document.body.classList.remove('nt', 'st'); this.go('play'); this.last = performance.now(); this.snd.duck(1); $('cd').textContent = ''; $('hint').textContent = 'Diğerleri bekleniyor…'; $('hint').className = 'on'; $('white').classList.remove('on'); this.netHud();
  }
  netGo() { if (!this.hold) return; this.hold = 0; this.cdn = 3.2; this.goAt = performance.now() + 3200; $('hint').className = ''; }
  row(p, i, meIdx) { const li = document.createElement('li'), a = document.createElement('b'), n = document.createElement('span'), q = document.createElement('em'); a.textContent = i + 1; n.textContent = p.n; q.textContent = fmt(p.p); if (p.me) li.className = 'me'; li.append(a, n, q); if (!p.me && meIdx != null) { const g = (p.i - meIdx) * STEP; if (Math.abs(g) > 12) { const s = document.createElement('small'); s.textContent = `${g > 0 ? '+' : '−'}${Math.abs(Math.round(g / 5) * 5)} m`; n.append(' ', s); } } return li; }
  netHud() { const L = this.net.board(); $('lb').replaceChildren(...L.map((p, i) => this.row(p, i, this.P.f.i))); }
  netBoard() { const L = this.net.board(), bit = [...this.net.peers.values()].filter(d => d.rd === this.net.rd && d.st === 'yaris').length; $('nlist').replaceChildren(...L.map((p, i) => this.row(p, i))); $('oh').textContent = bit ? 'Süre bitti' : L[0]?.me ? 'Kazandın!' : `${L[0]?.n ?? ''} kazandı`; $('again').firstChild.textContent = this.net.host ? 'Tekrar yarış ' : 'Kurucu başlatacak '; $('again').disabled = !this.net.host; $('gar').textContent = 'Odaya dön'; }
  netUi() {
    if (!this.net) return; const N = this.net, S = $('net'); S.dataset.n = N.on ? 'oda' : 'giris'; if (!N.on) return; $('okod').textContent = N.code; const L = [{ n: save.ad, c: save.car, h: N.host, me: 1 }, ...[...N.peers.values()]]; $('oyl').replaceChildren(...L.map(p => { const li = document.createElement('li'), a = document.createElement('b'), s = document.createElement('span'); a.textContent = p.n + (p.me ? ' (sen)' : ''); s.textContent = CARS[p.c].ad + (p.h ? ', kurucu' : ''); li.append(a, s); return li; }));
    const hd = N.host ? null : [...N.peers.values()].find(p => p.h), run = !N.host && hd?.r?.go && hd.st !== 'bitti' && hd.st !== 'lobi' && N.rd !== hd.r.id; $('obas').hidden = !N.host; $('obas').disabled = !N.peers.size; $('onot').textContent = N.host ? (N.peers.size ? 'Harita: ' + HARITA[save.map].ad + '. 2 dakikada en çok drift puanı toplayan kazanır.' : 'Arkadaşların kodu girince burada görünür.') : run ? 'Yarış sürüyor, bitince sen de girersin.' : 'Kurucu başlatınca yarış başlar.'; $('olink').hidden = !!window.claude?.use;
  }
  netDead(m) { const oy = this.dl; this.dl = false; this.hold = 0; $('hint').className = ''; if (oy && this.state !== 'menu') this.toMenu(); setTimeout(() => { document.body.classList.add('nt'); this.netUi(); $('nmsg').textContent = m; }, oy ? 420 : 0); }
  async netJoin(create, code) { // düğmeden çağrılır
    if (this.nbusy) return; const ad = $('nad').value.trim().slice(0, 12); if (!ad) { $('nmsg').textContent = 'Önce adını yaz.'; $('nad').focus(); return; } if (!create && !/^\d{4}$/.test(code)) { $('nmsg').textContent = 'Kod 4 rakam olmalı.'; return; } save.ad = ad; store(); if (!this.open(save.car)) { save.car = 'boran'; this.pick('boran'); } this.nbusy = 1; document.activeElement?.blur(); this.snd.start(); if (save.ctl === 'tilt') this.tilt.start().then(() => this.ctlUi()); $('nmsg').textContent = create ? 'Oda açılıyor…' : 'Bağlanıyor…'; for (const b of ['nkur', 'nkat']) $(b).disabled = true;
    try { await this.net.open(code, create); $('nmsg').textContent = ''; } catch (e) { $('nmsg').textContent = e.message; } this.nbusy = 0; for (const b of ['nkur', 'nkat']) $(b).disabled = false; this.netUi();
  }
  toMenu() { $('white').classList.add('on'); setTimeout(() => { this.go('menu'); if (this.nw) { save.car = this.nw; store(); this.pick(this.nw); this.nw = null; } this.newWorld(); this.setHava(MAP.hava[0]); this.ui(); this.menuT = 0; this.menuCam(0, true); this.snd.duck(.5); $('white').classList.remove('on'); }, 330); }
  // ---------- kamera ----------
  menuCam(dt) { this.menuT = (this.menuT || 0) + (calm ? 0 : dt); const P = this.P, cy = save.map === 'mahalle', by = document.body.classList.contains('by'), a = P.h + (by ? .42 : cy ? .5 : .62) + Math.sin(this.menuT * .16) * (by ? .06 : cy ? .22 : .5), L = !this.port, tl = (this.car.roof - 1.4) * 1.3, D = (L ? (by ? 7 : 5.9) : 10.6) + tl, y = this.car.y0 ?? this.cy, c = this.cam; c.fov = L ? 42 : 50; const sx = L ? (by ? -1.75 : -.95) : 0; c.position.set(P.x + Math.sin(a) * D, y + 1.45, P.z + Math.cos(a) * D); const rx = Math.cos(a), rz = -Math.sin(a); c.lookAt(P.x - rx * sx, y + (L ? .62 : .1), P.z + -rz * sx); c.updateProjectionMatrix(); }
  chase(dt) {
    const P = this.P, c = this.cam, v = P.speed, L = !this.port, f = P.f, vd = v > 3 ? Math.atan2(P.v, Math.max(P.u, .5)) : 0, ah = this.W.sampleAt(f.s + 8 + v * .55).h; let ty = P.h + clamp(vd, -1.3, 1.3) * .74; ty += clamp(wrapPi(ah - ty), -.6, .6) * .28; this.yaw += wrapPi(ty - this.yaw) * (1 - Math.exp(-dt * 5)); const y = this.car.y0; this.cy = damp(this.cy, y, 9, dt); this.shake = damp(this.shake || 0, 0, 5, dt);
    const far = save.cam === 1, tl = Math.max(0, this.car.roof - 1.4), D = (L ? 5.7 : 8.3) * (far ? 1.4 : 1) + tl * 1.3, H = (L ? 1.95 : 3.0) * (far ? 1.35 : 1) + tl * .95, t = this.t, ks = calm ? 0 : 1, sh = ks * (this.shake * .28 + Math.min(1, v / 32) * .012), nx = (vnoise(t * 17, 3) - .5) * sh * 2, ny = (vnoise(t * 19, 8) - .5) * sh * 2; this.fk = damp(this.fk || 0, v, 3, dt); c.fov = (L ? 50 : 62) + Math.min(14, this.fk * .42);
    if (save.cam === 2) { const s = Math.sin(P.h), k = Math.cos(P.h); const cz = this.car.cowl + .16; c.position.set(P.x + s * cz + nx, y + this.car.belt + .245 + ny + this.car.y, P.z + k * cz); const a = P.h + clamp(wrapPi(this.yaw - P.h), -.7, .7) * .55; c.fov += 8; c.lookAt(P.x + Math.sin(a) * 12, y + (L ? .8 : .3) + ny, P.z + Math.cos(a) * 12); c.rotateZ(-this.car.ro * .6); }
    else { let x = P.x - Math.sin(this.yaw) * D, z = P.z - Math.cos(this.yaw) * D; const q = this.pr; this.W.road.project(x, z, f.i, q, 20); const ex = Math.abs(q.e) - (HALF + 1.5); if (ex > 0) { const s = Math.sign(q.e) * ex * .85; x -= Math.cos(q.h) * s; z += Math.sin(q.h) * s; } this.up = damp(this.up ?? 0, Math.max(0, q.y + Math.max(0, Road.profile(clamp(q.e, -HALF - 2.3, HALF + 2.3), q.s, q.b)) + 1.15 - (this.cy + H)), 6, dt); c.position.set(x + nx, this.cy + H + ny + this.up, z); c.lookAt(P.x + Math.sin(this.yaw) * (L ? 5 : 3.4), this.cy + (L ? .45 : .35), P.z + Math.cos(this.yaw) * (L ? 5 : 3.4)); }
    c.updateProjectionMatrix();
  }
  // ---------- iz ve kar ----------
  // teker izi + kar püskürmesi (kendi arabam ve arkadaşlarınki)
  emitFx(P, car, acc, G, tracks, dt, mul, brake) {
    const s = Math.sin(P.h), k = Math.cos(P.h), vx = s * P.u + k * P.v, vz = k * P.u - s * P.v, R = Math.random, e = Math.abs(P.f.e);
    car.wheels.forEach((w, i) => { const lx = w.st.position.z, ly = w.st.position.x, wx = P.x + s * lx + k * ly, wz = P.z + k * lx - s * ly, vl = P.u, vt = P.v + P.r * lx, sl = vl - (w.front ? P.wf : P.wr) * RW, sd = w.front ? vt * Math.cos(P.d) - P.u * Math.sin(P.d) : vt, m = Math.hypot(sl, sd), mv = Math.hypot(vl, vt), ang = mv > 1 ? Math.min(1, Math.abs(sd) / mv) : 0;
      if (e < HALF + 1.7 && mv > .4) tracks.add(i, wx, wz, G, .21 + ang * .3, clamp(.42 + m * .07, 0, .95), Math.min(1, m / 6)); else tracks.lift(i);
      const lo = smooth(0, 9, P.speed), rate = clamp(m - 1.1, 0, lerp(3.5, 11, lo)) * (w.front ? 4 : 13) * [1, .8, .55, .35][this.q] * mul + (mv > 9 ? mv * .35 * mul : 0); acc[i] = Math.min(acc[i] + rate * dt, 12); const y = car.g.position.y + .06;
      while (acc[i] > 1) { acc[i]--; const q = .3 + R() * .35, dx = s * sl + k * sd, dz = k * sl - s * sd, up = .5 + R() * (.6 + m * .17), big = R() < .72; this.spray.add(wx - s * .1 + (R() - .5) * .25, y + R() * .12, wz - k * .1 + (R() - .5) * .25, vx * .3 + dx * q * 1.05 + (R() - .5) * 1.4, up * (big ? 1 : 1.9), vz * .3 + dz * q * 1.05 + (R() - .5) * 1.4, big ? .3 + R() * .35 : .03 + R() * .06, big ? clamp(.14 + m * .06, 0, .7) * lerp(.55, 1, lo) : .95, big ? .5 + R() * .85 : .7, big ? 1.2 + m * .15 : 0, !w.front && brake ? .4 : 0); } });
  }
  fx(dt) {
    const P = this.P, s = Math.sin(P.h), k = Math.cos(P.h), W = this.W, vx = s * P.u + k * P.v, vz = k * P.u - s * P.v, R = Math.random; this.acc = this.acc || [0, 0, 0, 0]; this.emitFx(P, this.car, this.acc, this.ground, this.tracks, dt, 1, this.in.brake);
    if (P.scrape > .05 || P.hit > 1) { const n = Math.min(16, P.hit * 3 + (R() < P.scrape * dt * 90 ? 2 : 0)) | 0, sd = P.side; for (let i = 0; i < n; i++) { const l = (R() - .5) * 4, e = sd * 1, lx = Math.cos(P.f.h) * e, lz = -Math.sin(P.f.h) * e; this.spray.add(P.x + s * l + lx * .9, this.car.g.position.y + .4 + R() * .5, P.z + k * l + lz * .9, vx * .45 - lx * R() * 3 + (R() - .5) * 2, 1.2 + R() * 3.4, vz * .45 - lz * R() * 3 + (R() - .5) * 2, R() < .6 ? .4 + R() * .4 : .06 + R() * .07, .55, .6 + R() * .8, R() < .6 ? 2 : 0); } }
    if (!CARS[this.show]?.elk && P.speed < 9 && R() < dt * (9 + P.thr * 14)) { const [ex, ey, ez] = this.car.exh, x = P.x + s * ez + k * ex, z = P.z + k * ez - s * ex; this.spray.add(x, this.car.g.position.y + ey, z, vx - s * (.5 + R()), .22 + R() * .2, vz - k * (.5 + R()), .1, .2, 1.1 + R() * .6, .55); }
    this.spray.u.uH.value = this.snow.u.uH.value = this.ph / Math.tan(this.cam.fov * DEG / 2) / 2; const d = U.uSun.value, cq = this._cq || (this._cq = new THREE.Vector3()); cq.copy(d).transformDirection(this.cam.matrixWorldInverse); this.spray.u.uS.value.set(cq.x, -cq.y).normalize(); this.spray.update(dt, .8 + W.snowAmt * 2); this.snow.update(dt, this.cam.position, W.snowAmt, 1 + W.snowAmt * 5); this.snow.u.uL.value.set(P.x, this.car.g.position.y + .7, P.z, P.h); this.snow.u.uL.value.w = P.h;
  }
  input(dt) {
    const K = this.keys, I = this.in, kx = (K.ArrowLeft || K.a ? 1 : 0) - (K.ArrowRight || K.d ? 1 : 0); const tw = document.body.dataset.c === 'tilt' && this.tilt.live(); if (this.sid != null) I.steer = damp(I.steer, this.st, 22, dt); else if (tw && !kx) I.steer = damp(I.steer, this.tilt.steer(), 16, dt); else I.steer = damp(I.steer, kx, kx ? 7 : 10, dt); const p = this.ped || {};
    I.gas = Math.max(p.gas || 0, K.ArrowUp || K.w ? 1 : 0); I.brake = Math.max(p.brk || 0, K.ArrowDown || K.s ? 1 : 0); I.hand = Math.max(p.hand || 0, K[' '] ? 1 : 0); I.assist = !!save.assist;
  }
  frame(now) {
    const raw = (now - this.last) / 1000; this.last = now; if (this.state === 'pause' && !this.dl) return; if (this.dl && this.state === 'pause' && !this.hold && this.cdn <= 0 && performance.now() > this.endAt) this.resume(); const dt = clamp(raw, .001, .05); this.sim(dt); this.W.sky.position.copy(this.cam.position); this.R.render(this.W.scene, this.cam); this.hud(); this.perf(raw * 1000);
  }
  sim(dt) {
    this.t += dt; const P = this.P, W = this.W, play = this.state === 'play'; this.input(dt); if (this.bot && play) this.bot(this); let I = this.in; if (this.state === 'menu' || this.state === 'over') I = { steer: 0, gas: 0, brake: this.state === 'over' ? .4 : 0, hand: 1, assist: 1, norev: 1 }; else if (this.state === 'pause') I = { steer: 0, gas: 0, brake: .5, hand: 0, assist: 1, norev: 1 }; else if (this.state === 'end') I = { steer: this.in.steer, gas: 0, brake: .25, hand: 0, assist: 1, norev: 1 }; else if (this.cdn > 0) I = { steer: this.in.steer, gas: 0, brake: 0, hand: 1, assist: 1, rev: this.in.gas };
    W.road.ensure((P.f.s || 0) + 640); W.road.project(P.x, P.z, P.f.i ?? 13, P.f); const g0 = P.gear; P.step(dt, play && I.assist && !(this.cdn > 0) ? { ...I, steer: guide(P, W.road, I) } : I); if (I.rev) P.rpm = damp(P.rpm, 1200 + I.rev * 4200 + Math.sin(this.t * 30) * 200, 9, dt); if (P.gear !== g0) this.snd.shift(); if (play) this.logic(dt);
    const h = this.hava; if (h.t < 1) { h.t = Math.min(1, h.t + dt / 13); W.applyHava(HAVA[h.a], HAVA[h.b], smooth(0, 1, h.t)); this.R.toneMappingExposure = W.exp; if (h.t > .5 && this.envI !== h.b) this.envs(h.b); this.fxLight(); }
    this.car.pose(P, this.ground, dt, { night: W.night, brake: I.brake > .05 || (I.hand && this.state !== 'menu') ? 1 : 0, rev: P.rev, spot: W.spot }); if (this.state === 'menu') this.menuCam(dt); else if (this.state === 'over') { this.menuT = (this.menuT || 0) + dt; this.yaw += calm ? 0 : dt * .12; this.chase0(dt); } else this.chase(dt);
    if (this.dl) this.net.update(dt); this.fx(dt); W.update(dt, P.x, this.car.y0, P.z, P.speed > 2 ? this.yaw : P.f.h, P.f.i);
    this.snd.update({ rpm: P.rpm, thr: I.rev || P.thr, cut: P.cut > 0, slip: Math.max(0, P.slipR - .6) + Math.max(0, P.slipF - 1) * .4, speed: P.speed, scrape: P.scrape, snow: W.snowAmt, eng: this.state === 'menu' ? .55 : 1 });
  }
  chase0() { const P = this.P, c = this.cam, D = this.port ? 9 : 6.4, y = this.car.y0; c.position.set(P.x - Math.sin(this.yaw) * D, y + 2.2, P.z - Math.cos(this.yaw) * D); c.lookAt(P.x, y + (this.port ? -.6 : .5), P.z); c.fov = this.port ? 56 : 46; c.updateProjectionMatrix(); }
  hud() {
    if (this.dl && this.state === 'over' && (this.nb = (this.nb || 0) + 1) % 20 === 0) this.netBoard(); if (this.state !== 'play' && this.state !== 'end') return; if (this.dl && (this.nb = (this.nb || 0) + 1) % 8 === 0) this.netHud(); const S = (id, v) => { const e = this['_' + id] || (this['_' + id] = { n: $(id) }); if (e.v !== v) { e.v = v; e.n.textContent = v; } }, P = this.P, v = P.speed * 3.6; S('spd', Math.round(v)); S('gear', P.rev ? 'G' : P.gear + 1); $('rpm').style.transform = `scaleX(${clamp(P.rpm / RED, 0, 1)})`; $('rpm').dataset.r = P.rpm > 6500 ? 1 : 0; S('score', fmt(this.score)); S('nxt', `${this.gn} ${Math.max(0, Math.round((this.gs - P.f.s) / 10) * 10)} m`); if (!this.free) { S('time', this.time < 10 ? this.time.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : Math.ceil(this.time)); $('time').dataset.r = this.time < 8 ? 1 : 0; } else S('time', `${(this.trav / 1000).toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`);
    const on = this.pot > 30; $('combo').className = on ? 'on' : ''; if (on) { S('pot', fmt(this.pot)); S('mul', '×' + this.mult); $('cbar').style.transform = `scaleX(${this.gap > 0 ? clamp(1 - this.gap / 1.25, 0, 1) : 1})`; const a = P.beta / DEG; $('ndl').style.transform = `rotate(${clamp(-a, -70, 70)}deg)`; S('ang', Math.round(Math.min(90, Math.abs(a))) + '°'); }
    $('tbd').style.transform = `translateX(${-this.in.steer * 86}px)`; $('sw').style.transform = `rotate(${-this.in.steer * 115}deg)`;
  }
  // kare süresi uzarsa çözünürlüğü kademeli düşür
  perf(ms) { if (this.pOff || document.hidden || ms > 200) return; this.ft.push(ms); if (this.ft.length < 110) return; const a = [...this.ft].sort((x, y) => x - y)[60]; this.ft = []; if (this.p0 && this.q >= 2 && a > this.p0 * .9) { this.q = 0; this.pOff = 1; this.resize(); return; } if (a > 20.5 && this.q < 3) { if (!this.p0) this.p0 = a; this.q++; this.resize(); } }
  bind() {
    const Z = $('zone'), wrap = $('wheel'), R = $('peds'); this.ped = {}; const st = e => { const d = (ekranX(e) - this.sx) / (this.port ? 66 : 82), q = clamp(d, -1, 1); if (Math.abs(d) > 1.15) this.sx += (Math.abs(d) - 1.15) * Math.sign(d) * (this.port ? 66 : 82); this.st = -Math.sign(q) * Math.pow(Math.abs(q), 1.25); };
    Z.addEventListener('pointerdown', e => { if (this.sid != null) return; e.preventDefault(); this.sid = e.pointerId; this.sx = ekranX(e); this.st = 0; try { Z.setPointerCapture(e.pointerId); } catch (x) {} wrap.classList.add('on'); }); Z.addEventListener('pointermove', e => { if (e.pointerId === this.sid) st(e); }); const up = e => { if (e.pointerId === this.sid) { this.sid = null; this.st = 0; wrap.classList.remove('on'); } }; for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) Z.addEventListener(k, up);
    const ptr = new Map(), at = e => { const tm = document.body.dataset.c === 'tilt'; if (tm && ekranX(e) > EKRAN.W * .5) return 'gas'; let b = null, bd = tm ? 1e4 : 34; for (const p of R.children) { if (tm && p.dataset.p === 'gas') continue; const r = p.getBoundingClientRect(), dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right), dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom), d = Math.hypot(dx, dy); if (d < bd) { bd = d; b = p.dataset.p; } } return b; }, syn = () => { this.ped = {}; for (const v of ptr.values()) if (v) this.ped[v] = 1; for (const p of R.children) p.classList.toggle('on', !!this.ped[p.dataset.p]); };
    R.addEventListener('pointerdown', e => { e.preventDefault(); ptr.set(e.pointerId, at(e)); try { R.setPointerCapture(e.pointerId); } catch (x) {} syn(); this.snd.start(); }); R.addEventListener('pointermove', e => { if (ptr.has(e.pointerId)) { ptr.set(e.pointerId, at(e)); syn(); } }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) R.addEventListener(k, e => { ptr.delete(e.pointerId); syn(); });
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (this.state === 'play' && (k.startsWith('Arrow') || k === ' ')) e.preventDefault(); this.keys[k] = 1; if (k === 'Escape' || k === 'p') this.pause(); if (k === 'c' && this.state === 'play') this.camSw(); if (k === 'r' && this.state === 'play') this.rescue(); }); addEventListener('keyup', e => { delete this.keys[e.key.length === 1 ? e.key.toLowerCase() : e.key]; });
    document.addEventListener('focusout', () => setTimeout(() => this.resize(), 250)); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (this.state === 'play') e.preventDefault(); }, { passive: false }); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state === 'play') this.pause(true); this.snd.ctx?.suspend(); } else this.snd.ctx?.resume(); });
    const C = (id, f) => $(id).addEventListener('click', () => { this.snd.start(); f(); }), ids = Object.keys(CARS).filter(k => !MODEL.eski.includes(k) && !k.startsWith('g_')), sw = d => { const n = ids[(ids.indexOf(this.show) + d + ids.length) % ids.length]; this.pick(n); if (this.open(n)) { save.car = n; store(); } this.ui(); };
    $('maps').innerHTML = Object.entries(HARITA).map(([k, m]) => `<button type="button" data-m="${k}"><img src="${THUMB[k]}" alt=""><span>${m.ad}</span></button>`).join(''); $('maps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.haritaSec(b.dataset.m); });
    // ana ekrana ekleme (yalnız normal sitede, henüz eklenmemişse)
    { const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), ekli = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone, dok = matchMedia('(pointer:coarse)').matches; let ist = null; if (!window.claude && !ekli && dok && document.querySelector('link[rel=manifest]')) { $('ekle').hidden = false; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ist = e; }); addEventListener('appinstalled', () => { $('ekle').hidden = true; document.body.classList.remove('ek'); }); }
      const pay = '<svg class="i" viewBox="0 0 24 24" aria-label="Paylaş"><path d="M12 15V3M8 7l4-4 4 4M6 11H4.500v10h15V11H18"/></svg>'; $('kad').innerHTML = (ios ? [`Safari’de Paylaş simgesine bas ${pay}. Göremiyorsan önce ••• düğmesine bas.`, 'Listeyi kaydırıp “Ana Ekrana Ekle”yi seç, sonra “Ekle”ye bas.', 'Oyunu artık ana ekrandaki Yanla simgesinden aç, tam ekran açılır.'] : ['Tarayıcının sağ üstündeki ⋮ menüsüne bas.', '“Ana ekrana ekle” veya “Uygulamayı yükle”yi seç.', 'Oyunu artık ana ekrandaki Yanla simgesinden aç, tam ekran açılır.']).map(t => `<li><span>${t}</span></li>`).join('');
      C('ekle', async () => { if (ist) { const e = ist; ist = null; e.prompt(); await e.userChoice.catch(() => {}); return; } document.body.classList.add('ek'); }); C('kurx', () => document.body.classList.remove('ek')); }
    // online ekranı
    $('nad').value = save.ad || ''; C('onl', () => { document.body.classList.add('nt'); $('nmsg').textContent = ''; this.netUi(); }); C('nkur', () => this.netJoin(true)); C('nkat', () => this.netJoin(false, $('nkod').value.trim())); for (const x of ['nx', 'ncik']) C(x, () => { this.net.close(); document.body.classList.remove('nt'); this.netUi(); }); C('ngiz', () => document.body.classList.remove('nt')); C('obas', () => this.net.start());
    C('olink', async () => { const u = location.origin + location.pathname + '#oda-' + this.net.code, m = `Gazla Kanka'da oda kurdum, gel: ${u}`; let ok = 0; try { if (navigator.share && matchMedia('(pointer:coarse)').matches) { await navigator.share({ text: m }); ok = 1; } else { await navigator.clipboard.writeText(m); ok = 2; } } catch (e) {} if (ok === 2) { $('olink').textContent = 'Kopyalandı'; setTimeout(() => $('olink').textContent = 'Linki gönder', 1400); } else if (!ok) $('onot').textContent = u; });
    const hk = /^#oda-(\d{4})$/.exec(location.hash); if (hk) { $('nkod').value = hk[1]; document.body.classList.add('nt'); }
    C('oall', () => { save.all = +!save.all; store(); this.ui(); if (this.open(this.show)) { save.car = this.show; store(); } }); C('prev', () => sw(-1)); C('next', () => sw(1)); C('go', () => this.begin(false)); C('free', () => this.begin(true)); C('pbtn', () => this.pause()); C('camb', () => this.camSw()); C('res', () => this.resume()); C('quit', () => { if (this.dl) { this.dl = false; this.hold = 0; this.net.close(); this.score = 0; $('hint').className = ''; } if (this.score > 0) { this.bankPot(); save.total += Math.round(this.score); if (!this.free) { const rc = save.rec[save.map] || (save.rec[save.map] = { p: 0, d: 0 }); if (this.score > rc.p) rc.c = save.car; rc.p = Math.max(rc.p, Math.round(this.score)); rc.d = Math.max(rc.d, this.trav); if (this.score > 0) this.kaydet(); } store(); } this.snd.duck(1); this.last = performance.now(); this.toMenu(); }); C('again', () => { this.snd.duck(1); if (this.dl) { this.nw = null; this.net.start(); return; } if (this.nw) { this.nw = null; } this.begin(this.free); }); C('gar', () => { if (this.dl) { this.dl = false; this.net.st = 'lobi'; for (const id of [...this.net.cars.keys()]) this.net.drop(id); this.toMenu(); setTimeout(() => { document.body.classList.add('nt'); this.netUi(); }, 420); } else this.toMenu(); });
    C('pset', () => { document.body.classList.add('st'); this.ctlUi(); }); C('oyan', () => { save.yan = save.yan ? 0 : 1; store(); this.resize(); this.ui(); });
    $('oct').addEventListener('click', async e => { const b = e.target.closest('button'); if (!b) return; save.ctl = b.dataset.v; store(); this.ctlUi(); if (save.ctl === 'tilt') { this.tilt.st = ''; await this.tilt.start(); this.ctlUi(); } });
    $('ohs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; save.hs = +b.dataset.v; store(); this.ctlUi(); });
    C('ort', () => { save.off = clamp(this.tilt.raw, -40, 40); store(); $('ort').textContent = this.tilt.live() ? 'Ortalandı' : 'Ortala'; setTimeout(() => $('ort').textContent = 'Ortala', 1200); });
    this.tilt.onflip = () => this.resize(); this.tilt.probe().then(() => this.ctlUi()); this.ctlUi(); C('setb', () => document.body.classList.toggle('st')); C('setx', () => document.body.classList.remove('st')); C('osnd', () => { save.snd = +!save.snd; this.snd.mute(!save.snd); store(); this.ui(); }); C('oass', () => { save.assist = +!save.assist; store(); this.ui(); }); const boya = h => { save.boya[this.show] = h; this.car.mPaint.color.set(h); store(); this.ui(); }; $('bkut').addEventListener('click', e => { const b = e.target.closest('button'); if (b) boya(b.dataset.k); }); $('bozel').addEventListener('input', e => boya(e.target.value.toLowerCase()));
    C('cols', () => { $('bpl').value = save.plaka; document.body.classList.add('by'); }); C('byx', () => { document.activeElement?.blur(); document.body.classList.remove('by'); }); $('bpl').addEventListener('input', e => { const v = temizPlaka(e.target.value); if (!e.isComposing && v !== e.target.value) e.target.value = v; save.plaka = v.trimEnd(); for (const k in this.cars) this.cars[k].plaka(save.plaka); store(); }); $('bpl').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
    // sıralama
    this.skor = new Skor(() => this.sirUi()); this.sirM = 'dag'; const ac = () => { this.sirM = save.map; document.body.classList.add('sr'); if (!window.claude) this.skor.baglan(save.pay ? this.benim() : null); this.sirUi(); }; C('sbtn', ac); C('osir', ac); C('srx', () => document.body.classList.remove('sr')); $('smap').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { this.sirM = b.dataset.m; this.sirUi(); } }); $('stip').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { this.sirT = b.dataset.v; this.sirUi(); } });
    C('skat', () => { const ad = temizAd($('sad').value); if (!ad) { $('sad').focus(); return; } save.ad = ad; $('nad').value = ad; save.pay = 1; store(); document.activeElement?.blur(); this.skor.baglan(this.benim()); this.sirUi(); }); C('scik', () => { save.pay = 0; store(); this.skor.baglan(this.benim(), true); this.sirUi(); }); $('sad').value = save.ad || ''; if (save.pay && !window.claude) setTimeout(() => this.skor.baglan(this.benim()), 2500);
  }
  camSw() { save.cam = (save.cam + 1) % 3; store(); this.toast(['Yakın kamera', 'Uzak kamera', 'Kaput kamerası'][save.cam]); }
  pause(auto) { if (this.state === 'play') { this.go('pause'); this.snd.duck(this.dl ? .4 : 0); this.keys = {}; } else if (this.state === 'pause' && !auto && !document.body.classList.contains('st')) this.resume(); }
  resume() { this.go('play'); this.snd.duck(1); this.last = performance.now(); }
}
{
  let g; try { g = window.oyun = new Game(); g.bind(); g.load().catch(e => { console.error(e); $('lmsg').textContent = 'Oyun açılamadı. Sayfayı yenilemeyi dene.'; }); }
  catch (e) { console.error(e); $('lmsg').textContent = 'Bu cihazda 3B grafik (WebGL) açılamadı.'; }
}
