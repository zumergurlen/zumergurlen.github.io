// Blender'da yapılan çarşı: Özenç, First Crack, Cheetah, Vegas, Komagene, Moonlight (yolun altında), Ömer Seyfettin Meydanı, Çarşı Camii, çöp takımı.
// index.html'de cevre.js'ten SONRA, gonen.js'ten ÖNCE yüklenir. Dosyalar inmezse oyun eski çizimleriyle devam eder.
const CARSI = {
  yol: 'modeller/carsi/', G: {}, tam: false,
  DOSYA: ['anit', 'meydan', 'carsi_camii', 'komagene', 'ozenc', 'first_crack', 'cheetah', 'vegas', 'moonlight', 'cop', 'trafik'],
  // haritadaki dükkân adı -> model
  DUK: { 'Özenç Yöresel Şarküteri': 'ozenc', 'First Crack Coffee House': 'first_crack', 'Cheetah Lounge': 'cheetah', 'Vegas Cafe': 'vegas', 'Arkadaş Emlak': 'komagene', 'Moonlight Cafe': 'moonlight' },
  // oturma yerleri: [x, y, z, yön, masa x, masa z] (modelin kendi ekseninde)
  OTUR: {"moonlight":[[-6.89,-2.9,-4.28,3.3,-7.0,-5.0],[-6.29,-2.9,-5.15,4.92,-7.0,-5.0],[-7.09,-2.9,-5.77,6.4,-7.0,-5.0],[-7.73,-2.9,-4.86,8.04,-7.0,-5.0],[-6.39,-2.9,-7.86,3.9,-6.9,-8.4],[-6.29,-2.9,-8.83,5.33,-6.9,-8.4],[-7.35,-2.9,-8.95,6.97,-6.9,-8.4],[-7.43,-2.9,-7.92,8.59,-6.9,-8.4],[1.46,-2.9,-4.92,4.32,0.8,-5.2],[1.04,-2.9,-5.89,5.94,0.8,-5.2],[0.07,-2.9,-5.43,7.55,0.8,-5.2],[0.54,-2.9,-4.5,9.06,0.8,-5.2],[5.04,-2.9,-5.53,4.88,4.3,-5.4],[4.26,-2.9,-6.15,6.33,4.3,-5.4],[3.59,-2.9,-5.35,7.92,4.3,-5.4],[4.39,-2.9,-4.68,9.55,4.3,-5.4],[8.0,-2.9,-7.01,5.31,7.4,-6.6],[6.96,-2.9,-7.2,6.91,7.4,-6.6],[6.86,-2.9,-6.14,8.56,7.4,-6.6],[7.88,-2.9,-6.02,10.12,7.4,-6.6],[-2.66,-2.9,-10.21,5.77,-3.0,-9.6],[-3.62,-2.9,-9.91,7.39,-3.0,-9.6],[-3.26,-2.9,-8.88,9.08,-3.0,-9.6],[-2.33,-2.9,-9.24,10.5,-3.0,-9.6],[-0.24,-2.9,-9.91,6.34,-0.2,-9.2],[-0.96,-2.9,-9.12,7.96,-0.2,-9.2],[-0.14,-2.9,-8.49,9.51,-0.2,-9.2],[0.54,-2.9,-9.2,10.99,-0.2,-9.2],[3.22,0.0,0.92,4.77,2.6,0.95],[2.0,0.0,0.93,7.82,2.6,0.95]],"first_crack":[[-3.14,0.0,1.98,3.67,-3.45,1.45],[-3.05,0.0,0.92,5.64,-3.45,1.45],[-4.1,0.0,1.45,7.85,-3.45,1.45],[-1.24,0.0,1.56,4.54,-1.9,1.45],[-2.17,0.0,0.89,6.73,-1.9,1.45],[-2.27,0.0,1.96,8.8,-1.9,1.45],[2.38,0.0,1.06,5.39,1.9,1.45],[1.31,0.0,1.2,7.45,1.9,1.45],[1.99,0.0,2.04,9.57,1.9,1.45],[3.46,0.0,0.83,6.26,3.45,1.45],[2.95,0.0,1.79,8.45,3.45,1.45],[3.99,0.0,1.73,10.53,3.45,1.45]],"cheetah":[[-3.36,0.0,2.03,3.46,-3.55,1.45],[-3.19,0.0,0.96,5.65,-3.55,1.45],[-4.15,0.0,1.37,7.73,-3.55,1.45],[-1.11,0.0,1.44,4.73,-1.75,1.45],[-1.98,0.0,0.85,6.65,-1.75,1.45],[-2.06,0.0,1.98,8.89,-1.75,1.45],[0.35,0.0,0.86,5.8,0.05,1.45],[-0.55,0.0,1.41,7.79,0.05,1.45],[0.33,0.0,1.98,9.91,0.05,1.45],[1.52,0.0,0.92,6.85,1.85,1.45],[1.52,0.0,2.04,8.91,1.85,1.45],[2.47,0.0,1.41,11.06,1.85,1.45],[2.89,0.0,1.52,7.97,3.55,1.45],[4.17,0.0,1.43,11.03,3.55,1.45]],"vegas":[[-2.98,0.12,0.74,4.72,-3.5,0.75],[-4.06,0.12,0.72,7.8,-3.5,0.75],[-1.53,0.12,0.75,4.71,-2.1,0.75],[-2.62,0.12,0.77,7.9,-2.1,0.75],[2.62,0.12,0.76,4.69,2.1,0.75],[1.56,0.12,0.73,7.81,2.1,0.75],[4.01,0.12,0.77,4.67,3.5,0.75],[3.0,0.12,0.75,7.86,3.5,0.75],[-2.55,0.0,2.31,4.76,-3.05,2.33],[-3.58,0.0,2.35,7.89,-3.05,2.33],[3.54,0.0,2.3,4.77,3.05,2.33],[2.53,0.0,2.31,7.81,3.05,2.33]]},
  CAMI_ON: 3.5, // cami arkasındaki binaya değmesin diye öne alınır
  MOON: { u: 4.55, w: 9, d: 20.6 }, // Moonlight arsası: dükkânın sağına kayma, yarı genişlik, derinlik
  // önce sıkıştırılmış dosya (.glb.gz, yarısından küçük), o yoksa ya da telefon açamıyorsa düz .glb
  indir(d) {
    const duz = () => fetch(this.yol + d + '.glb').then(r => { if (!r.ok) throw new Error(d + ' ' + r.status); return r.arrayBuffer(); }); if (typeof DecompressionStream === 'undefined') return duz();
    return fetch(this.yol + d + '.glb.gz').then(r => { if (!r.ok) throw 0; return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }).then(b => { if (new DataView(b).getUint32(0, true) !== 0x46546c67) throw 0; return b; }).catch(duz);
  },
  yukle() {
    return Promise.all(this.DOSYA.map(d => this.indir(d)))
      .then(L => { L.forEach((b, i2) => { const d2 = this.DOSYA[i2], S = CEVRE.oku(b); for (const k in S) { const g = this.G[k] = {}, al = (ad, m) => { const P = {}; for (const q of m) if (S[k][q]) P[q] = S[k][q]; if (Object.keys(P).length) (g[ad] = CEVRE.birlestir(P)).deleteAttribute('uv'); }; if (/_uzak$/.test(k)) al('d', ['d', 'isik']); else if (/^tr_/.test(k)) { al('p', ['boya']); al('d', ['d']); } else { al('d', ['d']); al('m', ['metal']); al('i', ['ic', 'isik']); al('c', ['cam']); if (d2 === 'cop') al('t', ['d', 'metal', 'isik']); } } }); this.tam = true; })
      .catch(e => console.warn('Çarşı modelleri inmedi, eski çizimler kalıyor:', e));
  },
  mal(S) { // malzemeler: mat, parlak metal, içi aydınlık, cam
    return S._cm || (S._cm = { d: S.W.mVC, g: patch(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), 'plain'), m: patch(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 46, specular: 0x5a4a30 }), 'plain'), i: patch(new THREE.MeshBasicMaterial({ vertexColors: true }), 'plain'), c: patch(new THREE.MeshPhongMaterial({ color: 0x9fb8c4, transparent: true, opacity: .2, shininess: 90, specular: 0xffffff, depthWrite: false }), 'plain') });
  },
  koy(S, ad, x, z, r, y = 0) { // yakın ve uzak hâliyle bir model yerleştir
    const o = S.ozel(x, z, r), M = this.mal(S), g = this.G[ad], u = this.G[ad + '_uzak'], yk = new THREE.Group(); o.position.y += y;
    for (const k in g) { if (!M[k]) continue; const m = new THREE.Mesh(g[k], M[k]); m.castShadow = k === 'd' || k === 'm'; m.receiveShadow = k !== 'i'; if (k === 'c') m.renderOrder = 26; yk.add(m); } o.add(yk); let uz = null;
    if (u) { uz = new THREE.Mesh(u.d, M.d); uz.receiveShadow = uz.castShadow = true; uz.visible = false; o.add(uz); if ((window.oyun?.q || 0) > 0) { for (const m of yk.children) m.castShadow = false; const g2 = new THREE.Mesh(u.d, M.g); g2.castShadow = true; yk.add(g2); } (S.crs ||= []).push({ yk, uz, x, z, R: ad === 'camii' ? 60 : ad === 'moonlight' ? 34 : 18 }); } return o;
  },
  bagla(P) {
    if (typeof MODEL !== 'undefined' && MODEL.olcu.kumru && typeof BODY !== 'undefined' && BODY.kumru) BODY.kumru.hb = 1; // beş kapı: spoyler tavan sonuna oturur
    const C = this, sar = (ad, f) => { const e = P[ad]; if (!e) { console.warn('CARSI: ' + ad + ' yok'); return; } P[ad] = function (...a) { return (this._crsTam ??= C.tam) ? f.call(this, () => e.apply(this, a), a) : e.apply(this, a); }; };
    const yer = (t, u, d) => [t.x + Math.sin(t.r) * d + Math.cos(t.r) * u, t.z + Math.cos(t.r) * d - Math.sin(t.r) * u];
    // eski dükkânların tabelası, vitrini ve binası çizilmez; yerine model konur
    sar('tabelaKur', function (e) {
      const L = this.tab, D = t => t.b && C.G[C.DUK[t.ad]] ? C.DUK[t.ad] : null; L.forEach = function (f) { Array.prototype.forEach.call(this, (t, i) => { if (!D(t)) f(t, i); }); }; try { e(); } finally { delete L.forEach; }
      this.kapali ||= []; const oturan = [];
      for (const t of L) { const ad = D(t); if (!ad) continue; t.b.v = -1; let x = t.x, z = t.z; if (ad === 'moonlight') { const m = C.MOON; [x, z] = yer(t, m.u, 0); const [bx, bz] = yer({ x, z, r: t.r }, 0, -m.d / 2); Object.assign(t.b, { x: bx, z: bz, w: m.w * 2, d: m.d }); C.cukur = { x, z, r: t.r, w: m.w, d: m.d }; this.kapali.push([bx, bz, t.r, m.w + .6, m.d / 2 + .6, 2.6]); }
        C.koy(this, ad, x, z, t.r); const T = { x, z, r: t.r }; if (C.OTUR[ad]) { t.otur = []; C.OTUR[ad].forEach((q, i) => { const [X, Z] = yer(T, q[0], q[2]), o = { x: X, z: Z, h: t.r + q[3], mx: yer(T, q[4], q[5]) }; if (q[1] < -.5) { o.dy = q[1]; if (i % 5 < 2) oturan.push(o); } else if (ad !== 'moonlight' && i % 3 === 0) oturan.push(o); else t.otur.push(o); }); } }
      this.oturan = [...oturan, ...(this.oturan || [])];
    });
    // trafikteki arabalar: yakındaki gövde yeni, uzaktaki sade hâl oyunun kendisinin
    sar('aracYap', (e, [id]) => { const r = e(), g = C.G['tr_' + id]; if (g) { r.P.dispose?.(); r.R.dispose?.(); r.P = g.p; r.R = g.d; } return r; });
    // çöp takımı: trafikteki kamyon çöp kamyonu olur, bazı lambaların yanına dört tekerlekli konteyner konur
    sar('buyukArac', (e, [tip]) => { const r = e(); if (tip === 'kam' && C.G.kamyon) r.G = C.G.kamyon.t; return r; });
    sar('ufak', function (e) { const r = e(); if (C.G.konteyner) this.konI = this.inst(C.G.konteyner.t, this.W.mVC, 8); return r; });
    // aşağıdaki bahçede oturanlar aşağıda dursun
    sar('canli', function (e) { const r = e(), I = this.yy[4], M = new THREE.Matrix4(); for (const o of this.oturan || []) if (o.dy) for (let i = 0; i < I.count; i++) { I.getMatrixAt(i, M); const q = M.elements; if (Math.abs(q[12] - o.x) < .01 && Math.abs(q[14] - o.z) < .01) { q[13] += o.dy; I.setMatrixAt(i, M); } } I.instanceMatrix.needsUpdate = true;
      const k = this.tr.findIndex(t => t.t === 6); if (C.G.kamyon && k > 3) this.tr.splice(3, 0, this.tr.splice(k, 1)[0]); return r; }); // çöp kamyonu sıranın başına: her görüntü ayarında trafiğe çıksın
    // Moonlight çukuru: zemin arsanın içinde çizilmez
    sar('zeminKur', function (e) { const r = e(), m = this.mZ, e0 = m.onBeforeCompile; m.onBeforeCompile = s => { e0(s); const k = C.cukur; if (!k) return; s.uniforms.uCuA = { value: new THREE.Vector4(k.x, k.z, Math.cos(k.r), Math.sin(k.r)) }; s.uniforms.uCuB = { value: new THREE.Vector3(k.w, -k.d, -.12) }; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uCuA; uniform vec3 uCuB;\nvoid main() { { vec2 q = vWP.xz - uCuA.xy, l = vec2(q.x * uCuA.z - q.y * uCuA.w, q.x * uCuA.w + q.y * uCuA.z); if (abs(l.x) < uCuB.x && l.y > uCuB.y && l.y < uCuB.z) discard; }'); }; return r; });
    // Çarşı Camii ve saat kulesi
    const cami = S => S.cami.find(b => b.cad === 'Çarşı Camii');
    sar('camiKur', function (e) { const r = e(), b = C.G.camii && cami(this); if (!b) return r; const R = Math.atan2(b.M.elements[8], b.M.elements[0]), s = Math.sin(R), c = Math.cos(R), W = (x, z) => [b.x + c * x + s * z, b.z - s * x + c * z]; const [cx, cz] = W(0, C.CAMI_ON); C.koy(this, 'camii', cx, cz, R, -.04); C.koy(this, 'bahce', cx, cz, R, -.04);
      this.kapali ||= []; this.kapali.push([...W(0, C.CAMI_ON - 1.2), R, 14.8, 14]); Object.assign(b, { r: R, w: 18.6, d: 21.5 }); const k = Math.floor(b.x / 64) * 4096 + Math.floor(b.z / 64), iz = this.iz.get(k) || []; for (const [x, z, w, d] of [[-8.5, 12.3, 12.2, .5], [8.5, 12.3, 12.2, .5], [-14.4, -1.2, .5, 27], [14.4, -.9, .5, 26.4], [-9.98, 1.2, 2.8, 2.8], [9.98, 1.2, 2.8, 2.8]]) { const [X, Z] = W(x, z + C.CAMI_ON); iz.push({ x: X, z: Z, r: R, w, d, v: -1, zor: 1, k: [] }); } C.W = W; return r; });
    sar('camiYer', function (e) { if (!C.G.camii) return e(); const L = this.cami; this.cami = L.filter(b => b.cad !== 'Çarşı Camii'); try { return e(); } finally { this.cami = L; } });
    // Ömer Seyfettin Meydanı: eski tarh, palmiye, heykel ve ekran yerine modeller
    sar('carsiKur', function (e) { if (!C.G.anit) return e(); const o0 = this.ozel, L = []; this.ozel = function (x, z, ...a) { const o = o0.call(this, x, z, ...a); if (x === 88 && z === 645 || x === 74 && z === 643) L.push(o); return o; }; try { e(); } finally { delete this.ozel; } for (const o of L) { this.ozl = this.ozl.filter(q => q.o !== o); this.g.remove(o); }
      for (const [ad, x, z, r] of C.MEYDAN) C.koy(this, ad, x, z, r); this.kapali ||= []; for (const [ad, x, z, r] of C.MEYDAN) if (ad === 'cay_bahcesi') { this.kapali.push([x, z, r, 6, 5]); } else if (ad === 'anit') this.kapali.push([x, z, 0, 2.8, 2.8]); else if (ad === 'tarh') this.kapali.push([x, z, r, 3.2, 7]);
      const ek = (x, z, r, w, d) => { const k = Math.floor(x / 64) * 4096 + Math.floor(z / 64); let L2 = this.iz.get(k); if (!L2) this.iz.set(k, L2 = []); L2.push({ x, z, r, w, d, v: -1, zor: 1, k: [] }); }; for (const [ad, x, z, r] of C.MEYDAN) { if (ad === 'anit') ek(x, z, r, 4, 4); if (ad === 'cay_bahcesi') ek(x, z, r, 11.4, 9.4); if (ad === 'meydan_tasi') ek(x, z, r, 4.8, .8); } });
    // modellerin içine düşen ağaç, park etmiş araba gibi eşyalar kaldırılır
    sar('haritaCiz', function (e) { if (this.kule && C.G.saat_kulesi) { this.kule.visible = false; const k = this.kule.position; C.koy(this, 'saat_kulesi', k.x, k.z, .4, -.14); } const r = e(), ic = (o, on) => (this.kapali || []).some(([x, z, a, w, d, E = 0]) => { const X = o.x - x, Z = o.z - z, s = Math.sin(a), c = Math.cos(a), v = X * s + Z * c; return Math.abs(X * c - Z * s) < w && v > -d && v < d + (on ? E : 0); }); for (const c of this.cz.values()) for (const k in c) if (Array.isArray(c[k])) c[k] = c[k].filter(o => !ic(o, k === 'a' || k === 'm')); this.cl = (this.cl || []).filter(o => !ic(o, 1)); return r; });
    // yakında ayrıntılı, uzakta hafif model
    sar('yerlestir', function (e, a) { const r = e(), N = [80, 68, 54, 42][window.oyun?.q || 0]; for (const q of this.crs || []) { const y = Math.hypot(q.x - a[0], q.z - a[1]) < N + q.R; if (q.yk.visible !== y) { q.yk.visible = y; q.uz.visible = !y; } }
      const I = this.konI, L = this.lamba; if (I && L) { const M = C._m || (C._m = new THREE.Matrix4()), Y = C._y || (C._y = new THREE.Matrix4().makeTranslation(2.1, .02, -.35)); let n = 0; for (let i = 0; i < L.count && n < 8; i++) { L.getMatrixAt(i, M); const x = M.elements[12], z = M.elements[14]; if (Math.abs(Math.round(x * 1.7) * 5 + Math.round(z * 2.9) * 11) % 6 !== 3 || Math.hypot(x - a[0], z - a[1]) > 75) continue; I.setMatrixAt(n++, M.multiply(Y)); } I.count = n; I.instanceMatrix.needsUpdate = true; } return r; });
  },
  // meydan yerleşimi: [model, x, z, yön]
  MEYDAN: [['anit', 84, 645, Math.PI / 2], ['tarh', 89.9, 634, 0], ['tarh', 89.9, 656.4, 0], ['palmiye', 90, 631.5, 0], ['palmiye2', 89.6, 652.5, 1], ['palmiye', 90.4, 660.5, 2], ['ekran', 74, 643, Math.PI / 2], ['meydan_tasi', 91, 624.4, 1.4], ['cok_kollu_lamba', 80.5, 640.2, 0], ['cok_kollu_lamba', 80.5, 649.8, 0], ['bank', 80, 636.6, Math.PI / 2], ['bank', 80, 653.4, Math.PI / 2], ['cay_bahcesi', 74, 628, -.35], ['cim_yuva', 81.6, 661.5, Math.PI / 2], ['donusum', 81.4, 623.4, 1.2]],
};
CARSI.hazir = CARSI.yukle(); CEVRE.hazir = Promise.all([CEVRE.hazir, CARSI.hazir]);
{ const b0 = CEVRE.bagla; CEVRE.bagla = function (P) { const r = b0.call(this, P); queueMicrotask(() => CARSI.bagla(P)); return r; }; } // gonen.js bitince sar
