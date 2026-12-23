// Blender'da yapılan insanlar, ağaçlar, çeşmeler ve sokak eşyaları (modeller/cevre.glb) Gönen haritasına takılır.
// modeller.js'ten sonra, oyun.js'ten ÖNCE yüklenir. Dosya inmezse oyun eski çizimleriyle devam eder.
const CEVRE = {
  yol: 'modeller/', G: {}, doku: [], tam: false,
  // glb -> { düğüm: { malzeme: { p, n, c, u, i } } }
  oku(buf) {
    const D = new DataView(buf), n = D.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), B0 = 28 + n, S = {};
    const al = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], k = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], [f, b, q] = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] }[a.componentType], st = v.byteStride || k * b, o0 = B0 + (v.byteOffset || 0) + (a.byteOffset || 0), m = a.normalized ? 1 / q : 1, out = new (k === 1 ? Uint32Array : Float32Array)(a.count * k); for (let j = 0; j < a.count; j++) for (let c = 0; c < k; c++) out[j * k + c] = D[f](o0 + j * st + c * b, true) * m; return { d: out, k }; };
    const gez = (i, P) => { const N = J.nodes[i], M = new THREE.Matrix4(); if (N.matrix) M.fromArray(N.matrix); else M.compose(new THREE.Vector3(...(N.translation || [0, 0, 0])), new THREE.Quaternion(...(N.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(N.scale || [1, 1, 1]))); const W = P.clone().multiply(M), R = new THREE.Matrix3().getNormalMatrix(W), v = new THREE.Vector3();
      if (N.mesh != null) for (const p of J.meshes[N.mesh].primitives) { const A = p.attributes, a = al(A.POSITION).d, b = al(A.NORMAL).d, c = A.COLOR_0 != null ? al(A.COLOR_0) : null, m = a.length / 3, C = new Float32Array(m * 3).fill(1); for (let j = 0; j < m; j++) { v.fromArray(a, j * 3).applyMatrix4(W).toArray(a, j * 3); v.fromArray(b, j * 3).applyMatrix3(R).normalize().toArray(b, j * 3); if (c) for (let q = 0; q < 3; q++) C[j * 3 + q] = c.d[j * c.k + q]; } (S[N.name] ||= {})[J.materials[p.material].name] = { p: a, n: b, c: C, u: A.TEXCOORD_0 != null ? al(A.TEXCOORD_0).d : null, i: al(p.indices).d }; }
      for (const c of N.children || []) gez(c, W); }; for (const i of J.scenes[J.scene || 0].nodes) gez(i, new THREE.Matrix4()); return S;
  },
  // grup adı b{kemik}k{renk}: oyunun yaya gölgelendiricisinin beklediği aB ve aK değerleri
  birlestir(S) {
    let nv = 0, ni = 0; for (const m in S) { nv += S[m].p.length / 3; ni += S[m].i.length; } const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), u = new Float32Array(nv * 2), B = new Float32Array(nv), K = new Float32Array(nv), I = new Uint32Array(ni); let v = 0, q = 0, insan = false;
    for (const m in S) { const g = S[m], k = g.p.length / 3, r = /^b(\d)k(\d)/.exec(m); p.set(g.p, v * 3); n.set(g.n, v * 3); c.set(g.c, v * 3); if (g.u) u.set(g.u, v * 2); if (r) { insan = true; B.fill(+r[1], v, v + k); K.fill(+r[2], v, v + k); } for (let j = 0; j < g.i.length; j++) I[q++] = g.i[j] + v; v += k; }
    const g = new THREE.BufferGeometry(), at = (ad, a, k) => g.setAttribute(ad, new THREE.BufferAttribute(a, k)); at('position', p, 3); at('normal', n, 3); at('color', c, 3); at('uv', u, 2); if (insan) { at('aB', B, 1); at('aK', K, 1); } g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  },
  // yeleğin içinden kazak taşmasın: gövdedeki kazak biraz içeri alınır
  icAl(g) { if (!g?.attributes.aB) return; const { position: p, normal: n, aB: b, aK: k } = g.attributes; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (b.getX(i) !== 0 || k.getX(i) !== 1 || y < .8 || y > 1.47) continue; const d = .02 * Math.min(1, (1.47 - y) / .06); p.setXYZ(i, p.getX(i) - n.getX(i) * d, y, p.getZ(i) - n.getZ(i) * d); } },
  yukle() {
    const T = new THREE.TextureLoader(), dok = Promise.all([0, 1, 2, 3].map(i => T.loadAsync(this.yol + 'yaprak' + i + '.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; })));
    return Promise.all([fetch(this.yol + 'cevre.glb').then(r => { if (!r.ok) throw new Error('cevre.glb ' + r.status); return r.arrayBuffer(); }), dok]).then(([b, d]) => { const S = this.oku(b); for (const k in S) this.G[k] = this.birlestir(S[k]); for (const k of ['yaya3', 'az3']) this.icAl(this.G[k]); this.doku = d; this.tam = true; }).catch(e => console.warn('Çevre modelleri inmedi, eski çizimler kalıyor:', e));
  },
  // Sehir sınıfının çizim işlerini Blender modelleriyle değiştirir
  bagla(P) {
    const C = this, sar = (ad, f) => { const e = P[ad]; if (!e) { console.warn('CEVRE: ' + ad + ' yok'); return; } P[ad] = function (...a) { return C.tam ? f.call(this, (...b) => e.apply(this, b.length ? b : a), a) : e.apply(this, a); }; }, yeni = ad => C.G[ad].clone(), degis = (o, ad) => { if (!o) return; o.geometry.dispose(); o.geometry = yeni(ad); };
    let az = 0; const hafif = ad => sar(ad, function (e) { az++; try { return e(); } finally { az--; } }); // kalabalıkta hafif insan, şoför ve yolcuda ayrıntılı insan
    sar('yayaGeo', (e, [tip]) => az && C.G['az' + tip] ? yeni('az' + tip) : C.G['yaya' + tip] ? yeni('yaya' + tip) : e()); hafif('canli'); hafif('insan');
    sar('agac', function (e, [t]) { if (!C.G[`agac${t}_yaprak`]) return e(); const m = patch(new THREE.MeshLambertMaterial({ map: C.doku[t], vertexColors: true, alphaTest: .4, side: THREE.DoubleSide, alphaToCoverage: true }), 'leaf'); m.shadowSide = THREE.DoubleSide; return { near: this.inst(yeni(`agac${t}_yaprak`), m, 70), tr: this.inst(yeni(`agac${t}_govde`), this.W.mVC, 70), far: this.inst(yeni(`agac${t}_uzak`), m, 900, t !== 1) }; });
    sar('motorGeo', () => yeni('motorlu'));
    sar('ufak', function (e) { const r = e(); degis(this.lamba, 'lamba'); degis(this.motor, 'motor'); this.copI = this.inst(yeni('cop'), this.W.mVC, 24, false); return r; });
    sar('kenarKur', function (e) { const r = e(); degis(this.cit, 'cit'); degis(this.direk, 'direk'); return r; });
    // çöp kutuları: her üç lambadan birinin dibinde
    const M = new THREE.Matrix4(), Y = new THREE.Matrix4().makeTranslation(.75, .02, .12); sar('yerlestir', function (e, a) { const r = e(), I = this.copI, L = this.lamba; if (!I) return r; let n = 0; for (let i = 0; i < L.count && n < 24; i++) { L.getMatrixAt(i, M); const x = M.elements[12], z = M.elements[14]; if ((Math.abs(Math.round(x * 3.1) * 7 + Math.round(z * 2.3) * 13)) % 3 || Math.hypot(x - a[0], z - a[1]) > 95) continue; I.setMatrixAt(n++, M.multiply(Y)); } I.count = n; I.instanceMatrix.needsUpdate = true; return r; });
    // hazır yapıların kaba gövdesi yerine model; insanlar, tabelalar, çiniler ve akan su aynı kalır
    const kaba = function (e, ad) { const k0 = this.koyG, i0 = this.insan, V2 = new Geo(); let dolu = 0; this.insan = function (V, ...b) { dolu = 1; return i0.call(this, V2, ...b); }; this.koyG = function (o, V, m, s) { if (m) return k0.call(this, o, V, m, s); const q = new THREE.Mesh(C.G[ad], this.W.mVC); q.castShadow = q.receiveShadow = true; o.add(q); return dolu ? k0.call(this, o, V2) : q; }; try { return e(); } finally { delete this.koyG; delete this.insan; } };
    sar('cesmeKur', function (e) { const L = this.cesmeler; try { for (const c of L) { this.cesmeler = [c]; C.G['cesme_' + (c.t === 'mavi' || c.t === 'koyu' || c.t === 'beyaz' || c.t === 'kiremit' ? c.t : 'mermer')] ? kaba.call(this, e, 'cesme_' + ({ mavi: 1, koyu: 1, beyaz: 1, kiremit: 1 }[c.t] ? c.t : 'mermer')) : e(); } } finally { this.cesmeler = L; } });
    sar('parkKur', function (e) { const L = this.parklar; try { for (const p of L) { this.parklar = [p]; kaba.call(this, e, 'park'); } } finally { this.parklar = L; } });
    sar('durakYap', function (e) { const z0 = this.ozel; let o = null; this.ozel = function (...b) { return o = z0.apply(this, b); }; try { e(); } finally { delete this.ozel; } const m = o?.children[0]; if (m?.isMesh) degis(m, 'durak'); });
  },
};
CEVRE.hazir = CEVRE.yukle();
