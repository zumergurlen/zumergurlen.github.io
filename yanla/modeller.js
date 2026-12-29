// Blender'da yapılan arabalar: modeller/*.glb dosyalarını okur, oyunun CarModel sınıfına giydirir.
// oyun.js'ten ÖNCE yüklenir. Hiçbir kütüphane istemez, THREE (three.min.js) yeter.
const MODEL = {
  yol: 'modeller/', // glb klasörü
  olcu: {"meltem": {"burun": 2.26, "kuyruk": -2.3, "hw": 0.885, "a": 1.32, "b": 1.36, "iz": 0.798, "far": [0.6142, 0.67, 2.1026], "stop": [0.6073, 0.785, -2.2218], "tavan": 1.44, "kaput": 1.02, "kemer": 0.902, "plaka_on": [0.0, 0.375, 2.2616], "plaka_arka": [0.0, 0.6, -2.3008], "ws": 1.0476}, "karayel": {"burun": 2.06, "kuyruk": -1.93, "hw": 0.895, "a": 1.27, "b": 1.3, "iz": 0.808, "far": [0.6341, 0.65, 1.9013], "stop": [0.6874, 0.8, -1.8496], "tavan": 1.432, "kaput": 0.98, "kemer": 0.906, "plaka_on": [0.0, 0.33, 2.0619], "plaka_arka": [0.0, 0.56, -1.933], "ws": 1.0794}, "esinti": {"burun": 1.96, "kuyruk": -1.88, "hw": 0.862, "a": 1.24, "b": 1.27, "iz": 0.775, "far": [0.6311, 0.655, 1.8124], "stop": [0.6831, 0.8, -1.7872], "tavan": 1.592, "kaput": 1.14, "kemer": 0.965, "plaka_on": [0.0, 0.365, 1.959], "plaka_arka": [0.0, 0.59, -1.8827], "ws": 1.0317}, "firtina": {"burun": 2.25, "kuyruk": -2.27, "hw": 0.895, "a": 1.35, "b": 1.38, "iz": 0.808, "far": [0.673, 0.655, 2.1233], "stop": [0.7099, 0.85, -2.1948], "tavan": 1.39, "kaput": 1.02, "kemer": 0.894, "plaka_on": [0.0, 0.44, 2.2468], "plaka_arka": [0.0, 0.61, -2.2649], "ws": 1.0952}},
  arabalar: {
    meltem: { ad: 'Meltem', tip: 'Yuvarlak hatlı aile sedanı', m: 1235, Iz: 1760, a: 1.32, b: 1.36, h: .51, T: 275, awd: 1, mu: .78, mr: .85, hp: 105, puan: 0, L: 2.28, W: 0.9 },
    karayel: { ad: 'Karayel', tip: 'Alçak, sportif beş kapı', m: 1280, Iz: 1740, a: 1.27, b: 1.3, h: .48, T: 370, awd: .3, mu: .8, mr: .95, hp: 220, puan: 0, L: 2.0, W: 0.91 },
    esinti: { ad: 'Esinti', tip: 'Ferah beş kapı', m: 1220, Iz: 1640, a: 1.24, b: 1.27, h: .53, T: 290, awd: 1, mu: .78, mr: .85, hp: 115, puan: 0, L: 1.92, W: 0.877 },
    firtina: { ad: 'Fırtına', tip: 'Tavanı kuyruğa akan spor sedan', m: 1300, Iz: 1830, a: 1.35, b: 1.38, h: .49, T: 330, awd: 0, mu: .77, hp: 170, puan: 0, L: 2.26, W: 0.91 },
  },
  renk: { meltem: ['#aab0b7', '#f1f3f5', '#1f3b57', '#7a1420'], karayel: ['#1c46ba', '#d9480f', '#e9ecef', '#15181d'], esinti: ['#f1f3f5', '#17a398', '#8f979f', '#b3121a'], firtina: ['#b3121a', '#e9ecef', '#23303d', '#15181d'] },
  plaka: { meltem: '10 MLT 10', karayel: '10 KRY 22', esinti: '10 ESN 35', firtina: '10 FRT 16' },
  silindir: { meltem: 4, karayel: 5, esinti: 3, firtina: 4 },
  var(id) { return Object.hasOwn(this.olcu, id); },
  // yedek gövde: model inene kadar (ya da inemezse) görünen kaba araba
  govdeler(BODY) { for (const id in this.arabalar) { const o = this.olcu[id], d = o.burun - 2.17, hb = ['clio','golf','polo','focus','a3','rs6','kodiaq'].includes(id) || id === 'karayel' || id === 'esinti' || id === 'yildirim' || id === 'imbat' || id === 'kivilcim' || id === 'akyel' || id === 'fiesta' || id === 'palio' || id === 'cakir' || id === 'kasif' || id === 'fistik', B = { ...BODY.doruk, nose: o.burun, tail: o.kuyruk, hw: o.hw, hood: BODY.doruk.hood.map(([l, y]) => [l > 1.03 ? l + d * (l - 1.02) / 1.15 : l, y]) }; B.hood[0][0] = o.burun; const n = B.tail + 2.27; B.trunk = BODY.doruk.trunk.map(([l, y]) => [l + n, y]); B.deck += n; if (hb) { B.hb = 1; B.rr = -1.3; } if (o.ws) { B.ws = o.ws; B.lift = .06; } BODY[id] = B; } },
  ekle(t) { for (const id in this.arabalar) { t.RENK[id] = this.renk[id]; t.PLAKA[id] = this.plaka[id]; t.CYL[id] = this.silindir[id]; t.SKOR_ARABA[id] = this.arabalar[id].ad; } },
  // --- glb okuyucu: her düğümün parçalarını { düğüm: { malzeme: geometri } } olarak verir
  oku(buf) {
    const D = new DataView(buf), n = D.getUint32(12, true), J = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 20, n))), B0 = 28 + n;
    const TP = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }, BL = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }, SZ = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const al = i => { const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = TP[a.componentType], k = SZ[a.type], b = T.BYTES_PER_ELEMENT, st = (v.byteStride || k * b), of = B0 + (v.byteOffset || 0) + (a.byteOffset || 0), idx = a.type === 'SCALAR', out = idx ? new Uint32Array(a.count) : new Float32Array(a.count * k), g = { 1: { 5120: 'getInt8', 5121: 'getUint8' }, 2: { 5122: 'getInt16', 5123: 'getUint16' }, 4: { 5125: 'getUint32', 5126: 'getFloat32' } }[b][a.componentType], q = a.normalized ? 1 / BL[a.componentType] : 1; for (let j = 0; j < a.count; j++) for (let c = 0; c < k; c++) { const w = D[g](of + j * st + c * b, true); out[j * k + c] = idx ? w : Math.max(-1, w * q) * 1 || 0; if (!a.normalized && !idx) out[j * k + c] = w; } return out; };
    const S = {}, gez = (i, P) => { const N = J.nodes[i], M = new THREE.Matrix4(); if (N.matrix) M.fromArray(N.matrix); else M.compose(new THREE.Vector3(...(N.translation || [0, 0, 0])), new THREE.Quaternion(...(N.rotation || [0, 0, 0, 1])), new THREE.Vector3(...(N.scale || [1, 1, 1])));
      const te = /^teker_/.test(N.name || ''), W = te ? new THREE.Matrix4() : P.clone().multiply(M); // teker parçaları kendi merkezine göre kalır
      if (N.mesh != null) for (const p of J.meshes[N.mesh].primitives) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(al(p.attributes.POSITION), 3)); g.setAttribute('normal', new THREE.BufferAttribute(al(p.attributes.NORMAL), 3)); g.setIndex(new THREE.BufferAttribute(al(p.indices), 1)); g.applyMatrix4(W); (S[N.name] ||= {})[J.materials[p.material].name] = g; }
      for (const c of N.children || []) gez(c, W); };
    for (const i of J.scenes[J.scene || 0].nodes) gez(i, new THREE.Matrix4()); return S;
  },
  al(id) { id = id.replace(/^g_/, ''); this._s ||= {}; return this._s[id] ||= fetch(this.yol + id + '.glb' + (this.surum?.[id] ? '?v='+this.surum[id] : '')).then(r => { if (!r.ok) throw new Error(id + ' modeli inmedi: ' + r.status); return r.arrayBuffer(); }).then(b => this.hazirla(this.oku(b))).catch(e => { delete this._s[id]; throw e; }); },
  // aynı malzemeyi kullanacak parçaları tek geometride birleştir (az çizim çağrısı)
  hazirla(S) {
    const KOYU = { koyu: [.018, .019, .021], ic: [.04, .041, .046], koltuk: [.085, .087, .094], lastik: [.035, .036, .04], disk: [.3, .31, .33], kirmizi: [.55, .02, .02], deri: [.36, .155, .055], krem: [.62, .52, .38], bez: [.03, .032, .04], ten: [.55, .33, .22], sac: [.03, .02, .015], gomlek: [.75, .77, .8] }, R = {};
    const topla = (d, ad) => { const p = [], n = [], c = [], i = []; for (const m of ad) { const g = S[d]?.[m]; if (!g) continue; const b = p.length / 3, P = g.attributes.position.array, k = KOYU[m] || [1, 1, 1]; for (const v of P) p.push(v); for (const v of g.attributes.normal.array) n.push(v); for (let j = 0; j < P.length; j += 3) c.push(...k); for (const v of g.index.array) i.push(v + b); } if (!i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i); g.computeBoundingSphere(); return g; }, dk = Object.keys(KOYU); for (const d in S) for (const m in S[d]) if (m[0] === '#' && !KOYU[m]) { KOYU[m] = [1, 3, 5].map(i => Math.pow(parseInt(m.slice(i, i + 2), 16) / 255, 2.2)); dk.push(m); }
    R.govde = { mPaint: topla('govde', ['boya']), cam: topla('govde', ['cam']), mGlass: topla('govde', ['parlak']), mDark: topla('govde', dk), mChrome: topla('govde', ['krom', 'ayna']), mW: topla('govde', ['far']), mR: topla('govde', ['stop']), stopcam: topla('govde', ['stopcam']), mA: topla('govde', ['sinyal']), mRev: topla('govde', ['geri']), farcam: topla('govde', ['farcam']), mSnowC: topla('kar', ['kar']), mRim: topla('govde', ['jant']) };
    R.don = { mDark: topla('don_on_sol', dk), mRim: topla('don_on_sol', ['jant']), mGlass: topla('don_on_sol', ['parlak']) }; R.kaliper = { mDark: topla('kaliper_on_sol', dk), mRim: topla('kaliper_on_sol', ['jant']) }; return R;
  },
  // hazır CarModel'in kaba parçalarını gizle, Blender modelini aynı malzemelerle tak (renk, plaka, fren lambası, kir, kar aynen çalışır)
  giydir(car, id) {
    const o = this.olcu[id]; this.al(id).then(R => {
      const X = car.mX = { cam: patch(new THREE.MeshStandardMaterial({ color: 0x070a0e, metalness: .1, roughness: .05, transparent: true, opacity: .8 }), 'plain'), farcam: patch(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: .04, transparent: true, opacity: .1, depthWrite: false }), 'plain'), stopcam: patch(new THREE.MeshStandardMaterial({ color: 0x4a0408, roughness: .1 }), 'plain') };
      const plk = []; for (const m of car.body.children) { if (!m.isMesh || m === car.beam) continue; if (m.material.map && m.geometry.parameters?.width === .5) { plk.push(m); continue; } m.visible = false; }
      const tak = (P, S, don) => { for (const k in S) if (S[k]) { const m = new THREE.Mesh(S[k], X[k] || car[k]); m.castShadow = k === 'mPaint' || (don && k === 'mDark'); m.receiveShadow = !X[k]; if (k === 'cam') m.renderOrder = 1; if (k === 'farcam') m.renderOrder = 2; m.userData.model = 1; P.add(m); } }; tak(car.body, R.govde);
      // panel aralıkları ve gövde kıvrımları: açık renkte (beyaz) çizgiler kaybolmasın
      if (R.govde.mPaint && !o.czy && !o.ic && !globalThis.GK_SADE) { R.cz ||= new THREE.EdgesGeometry(R.govde.mPaint, 34); const l = new THREE.LineSegments(R.cz, MODEL.czM ||= new THREE.LineBasicMaterial({ color: 0x23282e, transparent: true, opacity: .5, depthWrite: false })); l.userData.model = 1; l.renderOrder = 1; car.body.add(l); car.czg = l; }
      for (const p of plk) { const q = p.rotation.y ? o.plaka_arka : o.plaka_on; p.position.set(q[0], q[1], q[2] + (p.rotation.y ? -.003 : .003)); p.scale.set(1.03, .95, 1); }
      for (const w of car.wheels) { for (const m of w.sp.children) m.visible = false; w.st.scale.set(1, 1, 1); w.st.position.x = w.s * o.iz; tak(w.sp, R.don, 1); tak(w.st, R.kaliper); }
      if (o.egzoz) car.exh = [...o.egzoz]; if (o.spoiler) car.aY = { ...o.spoiler };
      car.gl.forEach((g, i) => g.position.set((i ? 1 : -1) * o.far[0], o.far[1], o.far[2] + .1)); car.tl.forEach((g, i) => g.position.set((i ? 1 : -1) * o.stop[0], o.stop[1], o.stop[2] - .12)); car.beam.position.set(0, o.far[1], o.far[2]); Object.assign(car, { roof: o.tavan, cowl: o.kaput, belt: o.kemer });
      const e = car.setEnv; car.setEnv = function (t, k) { e.call(this, t, k); for (const n in X) { X[n].envMap = t; X[n].envMapIntensity = k * (n === 'farcam' ? .9 : 1.1); X[n].needsUpdate = true; } }; if (car.mPaint.envMap) car.setEnv(car.mPaint.envMap, car.mPaint.envMapIntensity); car.modelli = 1; car.mR3 = R; car.modelHazir?.();
    }).catch(h => console.warn('Araba modeli takılamadı, kaba gövde kalıyor:', h));
  },
};
// Blender'da yapılan diğer arabalar (kendi tasarımımız); yakamoz üstü açık
Object.assign(MODEL.olcu, {"yakamoz": {"burun": 2.05, "kuyruk": -2.13, "hw": 0.875, "a": 1.26, "b": 1.3, "iz": 0.788, "far": [0.6304, 0.592, 1.9269], "stop": [0.6413, 0.72, -2.044], "tavan": 1.27, "kaput": 0.9, "kemer": 0.9, "plaka_on": [0.0, 0.352, 2.051], "plaka_arka": [0.0, 0.47, -2.1318], "ws": 1.0794}, "imbat": {"burun": 2.17, "kuyruk": -2.36, "hw": 0.872, "a": 1.3, "b": 1.35, "iz": 0.785, "far": [0.6331, 0.66, 2.011], "stop": [0.7618, 0.8, -2.2175], "tavan": 1.474, "kaput": 1.02, "kemer": 0.91, "plaka_on": [0.0, 0.37, 2.1715], "plaka_arka": [0.0, 0.6, -2.3621], "ws": 1.0317}, "atmaca": {"burun": 2.47, "kuyruk": -2.53, "hw": 0.912, "a": 1.47, "b": 1.55, "iz": 0.825, "far": [0.6047, 0.69, 2.3784], "stop": [0.7673, 0.78, -2.3987], "tavan": 1.48, "kaput": 1.12, "kemer": 0.937, "plaka_on": [0.0, 0.44, 2.474], "plaka_arka": [0.0, 0.625, -2.5304], "ws": 1.1175}, "samyeli": {"burun": 2.2, "kuyruk": -2.18, "hw": 0.892, "a": 1.34, "b": 1.32, "iz": 0.805, "far": [0.6153, 0.59, 2.0638], "stop": [0.6379, 0.745, -2.1024], "tavan": 1.34, "kaput": 0.93, "kemer": 0.877, "plaka_on": [0.0, 0.385, 2.2019], "plaka_arka": [0.0, 0.47, -2.1821], "ws": 1.0952}, "gundogdu": {"burun": 2.03, "kuyruk": -2.1, "hw": 0.812, "a": 1.22, "b": 1.24, "iz": 0.725, "far": [0.5994, 0.676, 2.0138], "stop": [0.6194, 0.69, -2.0827], "tavan": 1.408, "kaput": 0.98, "kemer": 0.902, "plaka_on": [0.0, 0.44, 2.142], "plaka_arka": [0.0, 0.66, -2.1049], "ws": 0.9683}, "kasirga": {"burun": 2.18, "kuyruk": -2.2, "hw": 0.89, "a": 1.33, "b": 1.35, "iz": 0.803, "far": [0.6481, 0.655, 2.0105], "stop": [0.6549, 0.82, -2.1472], "tavan": 1.392, "kaput": 1.0, "kemer": 0.89, "plaka_on": [0.0, 0.35, 2.1816], "plaka_arka": [0.0, 0.64, -2.1963], "ws": 1.1048}, "yildirim": {"burun": 2.2, "kuyruk": -2.12, "hw": 0.915, "a": 1.34, "b": 1.37, "iz": 0.828, "far": [0.7244, 0.665, 2.0644], "stop": [0.854, 0.94, -1.9091], "tavan": 1.66, "kaput": 1.06, "kemer": 1.06, "plaka_on": [0.0, 0.56, 2.2029], "plaka_arka": [0.0, 0.735, -2.1203], "ws": 1.181}, "kumru": {"burun": 2.02, "kuyruk": -1.9, "hw": 0.858, "a": 1.22, "b": 1.24, "iz": 0.771, "far": [0.64, 0.665, 1.8308], "stop": [0.7122, 0.8, -1.7909], "tavan": 1.496, "kaput": 1.04, "kemer": 0.926, "plaka_on": [0.0, 0.33, 2.0187], "plaka_arka": [0.0, 0.56, -1.9032], "ws": 1.0095}});
Object.assign(MODEL.arabalar, {
    imbat: { ad: 'İmbat', tip: 'Uzun tavanlı aile arabası', m: 1190, Iz: 1700, a: 1.3, b: 1.35, h: .51, T: 270, awd: 1, mu: .78, mr: .85, hp: 95, puan: 0, L: 2.26, W: 0.887 },
    atmaca: { ad: 'Atmaca', tip: 'Uzun, ağırbaşlı makam sedanı', m: 1480, Iz: 2250, a: 1.47, b: 1.55, h: .5, T: 380, awd: 1, mu: .79, mr: .88, hp: 190, puan: 0, L: 2.5, W: 0.927 },
    samyeli: { ad: 'Samyeli', tip: 'İki kapılı, akan tavanlı kupe', m: 1350, Iz: 1950, a: 1.34, b: 1.32, h: .5, T: 320, awd: 1, mu: .78, mr: .86, hp: 140, puan: 0, L: 2.19, W: 0.907 },
    gundogdu: { ad: 'Gündoğdu', tip: 'Emektar aile sedanı, bagajı tavanda', m: 1160, Iz: 1620, a: 1.22, b: 1.24, h: .54, T: 245, awd: 1, mu: .77, mr: .84, hp: 90, puan: 0, L: 2.06, W: 0.827 },
    kasirga: { ad: 'Kasırga', tip: 'Geniş gövdeli, kanatlı spor sedan', m: 1290, Iz: 1850, a: 1.33, b: 1.35, h: .49, T: 340, awd: 1, mu: .79, mr: .88, hp: 160, puan: 0, L: 2.19, W: 0.905 },
    yildirim: { ad: 'Yıldırım', elk: 1, tip: 'Elektrikli SUV', m: 1900, Iz: 2800, a: 1.34, b: 1.37, h: .58, T: 520, awd: .3, mu: .8, mr: .95, hp: 218, puan: 0, L: 2.16, W: 0.93 },
    yakamoz: { ad: 'Yakamoz', tip: 'Üstü açık, deri koltuklu cabrio', m: 1240, Iz: 1700, a: 1.26, b: 1.3, h: .47, T: 330, awd: 0, mu: .79, mr: .9, hp: 175, puan: 0, L: 2.09, W: 0.89 },
});
Object.assign(MODEL.renk, { imbat: ['#f1f3f5', '#aab0b7', '#1f3b57', '#7a1420'], atmaca: ['#5b5e63', '#15181d', '#e9ecef', '#23303d'], samyeli: ['#5a4334', '#15181d', '#aab0b7', '#f1f3f5'], gundogdu: ['#f4f5f6', '#8f979f', '#1f3a66', '#8a1519'], kasirga: ['#eef1f4', '#1c46ba', '#b3121a', '#23303d'], yildirim: ['#c4141f', '#f1f3f5', '#17a398', '#23303d'], yakamoz: ['#b3121a', '#f1f3f5', '#7fc4b6', '#1f3b57'] });
Object.assign(MODEL.plaka, { imbat: '10 İMB 10', atmaca: '10 ATM 34', samyeli: '10 SMY 41', gundogdu: '10 GND 06', kasirga: '10 KSR 35', yildirim: '10 YLD 24', yakamoz: '10 YKZ 10' });
Object.assign(MODEL.silindir, { imbat: 4, atmaca: 4, samyeli: 4, gundogdu: 4, kasirga: 4, yildirim: 'elk', yakamoz: 4 });
// elektrikli küçük araba (kendi tasarımımız); elk: 1 olan araba benzin değil şarj ister, silindiri 'elk'
MODEL.olcu.kivilcim = {"burun": 1.97, "kuyruk": -1.89, "hw": 0.881, "a": 1.26, "b": 1.27, "iz": 0.754, "far": [0.6267, 0.6759, 1.888], "stop": [0.6593, 0.9244, -1.843], "tavan": 1.527, "kaput": 1.12, "kemer": 0.967, "plaka_on": [0.0, 0.34, 1.9826], "plaka_arka": [0.0, 0.68, -1.8659]};
MODEL.arabalar.kivilcim = { ad: 'Kıvılcım', elk: 1, tip: 'Küçük, sessiz elektrikli', m: 1420, Iz: 1700, a: 1.26, b: 1.27, h: .47, T: 400, awd: 1, mu: .8, mr: .9, hp: 156, puan: 0, L: 1.98, W: .89 };
MODEL.renk.kivilcim = ['#f0561d', '#f1f3f5', '#1fb5a8', '#23303d']; MODEL.plaka.kivilcim = '10 KVL 26'; MODEL.silindir.kivilcim = 'elk';
addEventListener('load', () => setTimeout(async () => { for (const id of ['seher', 'cakir']) await MODEL.al(id).catch(() => {}); }, 2500)); // oyun açıldıktan sonra arkada indir
// Zümer'in çizdiği dört çeker pikap (29 Aralık 2026); amblemi yok, yeni araba hep listenin sonuna eklenir
MODEL.olcu.tayfun = { burun: 2.626, kuyruk: -2.626, hw: .977, a: 1.728, b: 1.361, iz: .8285, ws: .380 / .315, far: [.662, .921, 2.435], stop: [.82, .957, -2.517], tavan: 1.801, kaput: 1.405, kemer: 1.178, plaka_on: [0, .633, 2.63], plaka_arka: [0, .576, -2.626], egzoz: [-.57, .32, -2.6], spoiler: { roof: 1.249, rr: -2.42 } };
MODEL.arabalar.tayfun = { ad: 'Tayfun', tip: 'Dört çeker dizel pikap', m: 1970, Iz: 3410, a: 1.728, b: 1.361, h: .69, T: 435, awd: .4, mu: .84, mr: .96, hp: 163, puan: 0, L: 2.63, W: .99 };
MODEL.renk.tayfun = ['#64798d', '#e1e4e7', '#202328', '#ae321a']; MODEL.plaka.tayfun = '10 AJT 309'; MODEL.silindir.tayfun = 'dizel';
// Zümer'in çizdiği sedan ve beş kapı (29 Aralık 2026); amblem ve marka yazısı yok
MODEL.olcu.seher = { czy: 1, burun: 2.25, kuyruk: -2.31, hw: .893, a: 1.31, b: 1.326, iz: .774, far: [.667, .688, 2.13], stop: [.749, .809, -2.13], tavan: 1.494, kaput: .985, kemer: .978, plaka_on: [0, .412, 2.248], plaka_arka: [0, .746, -2.258], ws: 1 };
MODEL.arabalar.seher = { ...MODEL.arabalar.meltem, ad: 'Seher', tip: 'Yeni kasa aile sedanı', a: 1.31, b: 1.326, L: 2.31, W: .893 };
MODEL.renk.seher = ['#f4f5f7', '#181b22', '#a9aeb5', '#89222d']; MODEL.plaka.seher = '10 AVT 463'; MODEL.silindir.seher = 4;
MODEL.olcu.akyel = { burun: 2.19, kuyruk: -2.204, hw: .92, a: 1.305, b: 1.38, iz: .784, ws: .325 / .315, far: [.68, .76, 1.88], stop: [.77, .885, -1.97], tavan: 1.52, kaput: 1.03, kemer: .99, plaka_on: [0, .478, 2.2], plaka_arka: [0, .45, -2.2] };
MODEL.arabalar.akyel = { ...MODEL.arabalar.meltem, ad: 'Astra J Hatchback', tip: 'Opel • 10 ZG 963', m: 1373, Iz: 1900, a: 1.305, b: 1.38, T: 320, hp: 140, L: 2.2, W: .92 };
MODEL.renk.akyel = ['#f1f3f5', '#15181d', '#8f979f', '#1f3b57']; MODEL.plaka.akyel = '10 ZG 963'; MODEL.silindir.akyel = 4;
// Zümer'in çizdiği dizel sedan (29 Aralık 2026); amblem ve kabartma plaka yok
MODEL.olcu.alize = { burun: 2.287, kuyruk: -2.287, hw: .905, a: 1.364, b: 1.255, iz: .783, ws: .317 / .315, far: [.65, .76, 2.113], stop: [.678, .878, -2.17], tavan: 1.51, kaput: 1.275, kemer: .944, plaka_on: [0, .485, 2.289], plaka_arka: [.013, .809, -2.242], egzoz: [.438, .249, -2.249], spoiler: { roof: 1.091, rr: -2.09 } };
MODEL.arabalar.alize = { ad: 'Alize', tip: 'Az yakan dizel sedan', m: 1220, Iz: 1720, a: 1.364, b: 1.255, h: .51, T: 247, awd: 1, mu: .78, mr: .84, hp: 95, puan: 0, L: 2.29, W: .91 };
MODEL.renk.alize = ['#f1f3f5', '#9ca8b0', '#7f1922', '#212b39']; MODEL.plaka.alize = '10 CFL 56'; MODEL.silindir.alize = 'dizel';
// ---------- vinish.dev arabaları (CC BY 4.0, sadeleştirildi; arabalar/vinish_cevir.py); içleri var, ic: 1 camı şeffaf yapar ----------
// https://vinish.dev/free-3d-models/ : Hot Hatchback, Sport Sedan, Executive Sedan, Electric Fastback, Boxy Off-Roader, Muscle Coupe, Rear-Engine Sports Coupe, Retro City Car, Mid-Engine Supercar
MODEL.olcu.cakir = {"ic": 1, "burun": 2.126, "kuyruk": -2.097, "hw": 0.932, "a": 1.32, "b": 1.28, "iz": 0.775, "ws": 1.0317, "far": [0.65, 0.652, 1.872], "stop": [0.752, 0.863, -1.884], "tavan": 1.502, "kaput": 1.006, "kemer": 0.976, "plaka_on": [0.0, 0.4, 2.125], "plaka_arka": [0, 0.775, -2.112], "egzoz": [0.306, 0.224, -2.047]};
MODEL.arabalar.cakir = {"ad": "Çakır", "tip": "Spor beş kapı", "m": 1290, "Iz": 1832, "a": 1.32, "b": 1.28, "h": 0.5, "T": 370, "awd": 1, "mu": 0.8, "mr": 0.9, "hp": 200, "puan": 0, "L": 2.11, "W": 0.942};
MODEL.renk.cakir = ["#c4141f", "#f1f3f5", "#15181d", "#1c46ba"]; MODEL.plaka.cakir = '10 ÇKR 10'; MODEL.silindir.cakir = 4;
MODEL.olcu.panter = {"ic": 1, "burun": 2.331, "kuyruk": -2.479, "hw": 0.961, "a": 1.43, "b": 1.43, "iz": 0.8, "ws": 1.0952, "far": [0.675, 0.64, 2.071], "stop": [0.701, 0.879, -2.279], "tavan": 1.416, "kaput": 0.949, "kemer": 0.92, "plaka_on": [0.0, 0.384, 2.33], "plaka_arka": [0, 0.75, -2.498], "egzoz": [0.291, 0.187, -2.429], "jk": "#17191c"};
MODEL.arabalar.panter = {"ad": "Panter", "tip": "Hızlı spor sedan", "m": 1650, "Iz": 2343, "a": 1.43, "b": 1.43, "h": 0.5, "T": 600, "awd": 0.35, "mu": 0.84, "mr": 0.98, "hp": 510, "puan": 0, "L": 2.41, "W": 0.971};
MODEL.renk.panter = ["#6f757b", "#15181d", "#b3121a", "#f1f3f5"]; MODEL.plaka.panter = '10 PNT 10'; MODEL.silindir.panter = 6;
MODEL.olcu.pasa = {"ic": 1, "burun": 2.376, "kuyruk": -2.633, "hw": 0.97, "a": 1.49, "b": 1.49, "iz": 0.8, "ws": 1.0952, "far": [0.649, 0.657, 2.172], "stop": [0.699, 0.896, -2.419], "tavan": 1.498, "kaput": 1.004, "kemer": 0.974, "plaka_on": [0.0, 0.404, 2.374], "plaka_arka": [0, 0.765, -2.652], "egzoz": [0.291, 0.203, -2.583]};
MODEL.arabalar.pasa = {"ad": "Paşa", "tip": "Makam sedanı", "m": 1850, "Iz": 2627, "a": 1.49, "b": 1.49, "h": 0.52, "T": 520, "awd": 0.4, "mu": 0.81, "mr": 0.93, "hp": 340, "puan": 0, "L": 2.5, "W": 0.98};
MODEL.renk.pasa = ["#1f3b7a", "#15181d", "#f1f3f5", "#5b5e63"]; MODEL.plaka.pasa = '10 PŞA 10'; MODEL.silindir.pasa = 6;
MODEL.olcu.simsek = {"ic": 1, "burun": 2.231, "kuyruk": -2.368, "hw": 0.97, "a": 1.46, "b": 1.46, "iz": 0.8, "ws": 1.0952, "far": [0.539, 0.663, 1.967], "stop": [0.734, 0.872, -2.204], "tavan": 1.399, "kaput": 0.937, "kemer": 0.909, "plaka_on": [0.0, 0.42, 2.231], "plaka_arka": [0.0, 0.618, -2.367], "jk": "#17191c"};
MODEL.arabalar.simsek = {"ad": "Şimşek", "elk": 1, "tip": "Elektrikli, alçak tavanlı", "m": 1900, "Iz": 2698, "a": 1.46, "b": 1.46, "h": 0.46, "T": 600, "awd": 0.35, "mu": 0.82, "mr": 0.96, "hp": 350, "puan": 0, "L": 2.3, "W": 0.98};
MODEL.renk.simsek = ["#0f6a70", "#f1f3f5", "#15181d", "#aab0b7"]; MODEL.plaka.simsek = '10 ŞMŞ 10'; MODEL.silindir.simsek = "elk";
MODEL.olcu.kasif = {"ic": 1, "burun": 2.394, "kuyruk": -2.463, "hw": 0.952, "a": 1.44, "b": 1.42, "iz": 0.79, "ws": 1.2857, "far": [0.62, 0.95, 2.2], "stop": [0.854, 0.997, -2.118], "tavan": 1.95, "kaput": 1.306, "kemer": 1.268, "plaka_on": [0.0, 0.725, 2.165], "plaka_arka": [0.28, 0.58, -2.346], "egzoz": [0.291, 0.404, -2.413], "jk": "#17191c"};
MODEL.arabalar.kasif = {"ad": "Kâşif", "tip": "Tavan bagajlı dört çeker", "m": 2250, "Iz": 3195, "a": 1.44, "b": 1.42, "h": 0.78, "T": 560, "awd": 0.45, "mu": 0.84, "mr": 0.97, "hp": 250, "puan": 0, "L": 2.43, "W": 0.962};
MODEL.renk.kasif = ["#c8b48a", "#2f5d4a", "#f1f3f5", "#23303d"]; MODEL.plaka.kasif = '10 KŞF 10'; MODEL.silindir.kasif = "dizel";
MODEL.olcu.boga = {"ic": 1, "burun": 2.41, "kuyruk": -2.46, "hw": 0.97, "a": 1.45, "b": 1.34, "iz": 0.795, "ws": 1.1111, "far": [0.623, 0.708, 2.332], "stop": [0.574, 0.828, -2.403], "tavan": 1.368, "kaput": 0.917, "kemer": 0.889, "plaka_on": [0, 0.42, 2.4000000000000004], "plaka_arka": [0.0, 0.629, -2.451], "egzoz": [0.291, 0.208, -2.41], "jk": "#17191c"};
MODEL.arabalar.boga = {"ad": "Boğa", "tip": "Güçlü V8 kupe", "m": 1720, "Iz": 2442, "a": 1.45, "b": 1.34, "h": 0.5, "T": 640, "awd": 0, "mu": 0.8, "mr": 0.94, "hp": 460, "puan": 0, "L": 2.44, "W": 0.98};
MODEL.renk.boga = ["#e0561d", "#f0b400", "#15181d", "#1c46ba"]; MODEL.plaka.boga = '10 BĞA 10'; MODEL.silindir.boga = 8;
MODEL.olcu.kirlangic = {"ic": 1, "burun": 2.145, "kuyruk": -2.19, "hw": 0.97, "a": 1.24, "b": 1.22, "iz": 0.772, "ws": 1.0635, "far": [0.645, 0.641, 1.789], "stop": [0.73, 0.749, -2.001], "tavan": 1.26, "kaput": 0.844, "kemer": 0.819, "plaka_on": [0, 0.335, 2.185], "plaka_arka": [0.0, 0.579, -2.192], "egzoz": [0.251, 0.204, -2.14]};
MODEL.arabalar.kirlangic = {"ad": "Kırlangıç", "tip": "Motoru arkada spor kupe", "m": 1480, "Iz": 2102, "a": 1.24, "b": 1.22, "h": 0.46, "T": 540, "awd": 0, "mu": 0.86, "mr": 1.0, "hp": 420, "puan": 0, "L": 2.17, "W": 0.98};
MODEL.renk.kirlangic = ["#14452f", "#b3121a", "#f1f3f5", "#aab0b7"]; MODEL.plaka.kirlangic = '10 KRL 10'; MODEL.silindir.kirlangic = 6;
MODEL.olcu.fistik = {"ic": 1, "burun": 1.792, "kuyruk": -1.8, "hw": 0.828, "a": 1.14, "b": 1.15, "iz": 0.71, "ws": 0.9206, "far": [0.498, 0.573, 1.605], "stop": [0.616, 0.798, -1.659], "tavan": 1.434, "kaput": 0.961, "kemer": 0.932, "plaka_on": [0.0, 0.418, 1.793], "plaka_arka": [0.0, 0.803, -1.795], "egzoz": [0.025, 0.21, -1.75], "jk": "#efe6cf"};
MODEL.arabalar.fistik = {"ad": "Fıstık", "tip": "Minik, retro üç kapı", "m": 940, "Iz": 1335, "a": 1.14, "b": 1.15, "h": 0.54, "T": 190, "awd": 1, "mu": 0.77, "mr": 0.83, "hp": 85, "puan": 0, "L": 1.8, "W": 0.838};
MODEL.renk.fistik = ["#86d6bd", "#f1f3f5", "#d6457f", "#f2d14b"]; MODEL.plaka.fistik = '10 FST 10'; MODEL.silindir.fistik = 3;
MODEL.olcu.ejder = {"ic": 1, "burun": 2.221, "kuyruk": -2.235, "hw": 0.97, "a": 1.3, "b": 1.34, "iz": 0.83, "ws": 1.0476, "far": [0.694, 0.578, 1.703], "stop": [0.608, 0.71, -2.144], "tavan": 1.094, "kaput": 0.733, "kemer": 0.711, "plaka_on": [0, 0.335, 2.262], "plaka_arka": [0.0, 0.674, -2.222], "egzoz": [0.257, 0.186, -2.185], "jk": "#17191c"};
MODEL.arabalar.ejder = {"ad": "Ejder", "tip": "Kanatlı süper spor", "m": 1420, "Iz": 2016, "a": 1.3, "b": 1.34, "h": 0.42, "T": 700, "awd": 0.3, "mu": 0.9, "mr": 1.04, "hp": 620, "puan": 0, "L": 2.23, "W": 0.98};
MODEL.renk.ejder = ["#f0b400", "#b3121a", "#17a398", "#15181d"]; MODEL.plaka.ejder = '10 EJD 10'; MODEL.silindir.ejder = 8;
// oyundan kalkan eski arabalar: kayıtlardaki sıra bozulmasın diye adları listede durur, seçilemezler
MODEL.eski = ['meltem', 'karayel', 'esinti', 'firtina', 'imbat', 'atmaca', 'samyeli', 'gundogdu', 'kasirga', 'yildirim', 'yakamoz', 'kivilcim', 'kumru', 'boran', 'tipi', 'ayaz', 'doruk', 'taksi', 'dolmus', 'poyraz', 'kiragi', 'lodos', 'cig', 'zemheri'];

// Gazla Kanka • araç ölçüleri ve oyun dengesi için yaklaşık değerler
{
  function kaydet(id,ad,tip,plaka,renk,temel,hp,m,burun,kuyruk,hw,a,b,iz,r,tavan,kaput,kemer,far,stop,on,arka) {
    MODEL.olcu[id]={czy:1,burun,kuyruk,hw,a,b,iz,ws:r/.315,tavan,kaput,kemer,far,stop,plaka_on:on,plaka_arka:arka};
    MODEL.arabalar[id]={...MODEL.arabalar[temel],ad,tip,hp,m,a,b,L:Math.max(burun,-kuyruk),W:hw,puan:0};
    MODEL.renk[id]=[renk,'#f1f3f5','#23272e','#952b32'];
    MODEL.plaka[id]=plaka;
    MODEL.silindir[id]=id==='fiesta'?4:'dizel';
  }
  kaydet('palio','Palio','Hasarlı hatchback','10 PL 200','#e0aa34','alize',70,1030,1.96,-1.882,.85,1.23,1.23,.742,.312,1.456,.95,.89,[.59,.62,1.87],[.67,.86,-1.76],[0,.39,1.965],[0,.72,-1.886]);
  kaydet('talisman','Talisman','Dizel sedan','10 TL 160','#374c64','alize',160,1510,2.30,-2.402,.937,1.36,1.36,.79,.328,1.43,.91,.94,[.69,.7,2.12],[.71,.855,-2.19],[0,.31,2.305],[0,.51,-2.405]);
  kaydet('fiesta','Fiesta','Zetec S • 2009','10 FS 209','#1761b1','seher',120,1080,2.061,-1.932,.86,1.25,1.25,.745,.291,1.445,.93,.9,[.62,.61,1.92],[.7,.97,-1.78],[0,.36,2.065],[0,.65,-1.936]);

  MODEL.eski.push('palio');
  kaydet("seher","Fiat Egea","Sedan • AVT 463","10 AVT 463","#f4f5f7","meltem",105,1235,2.25,-2.31,.893,1.31,1.326,.774,.315,1.494,.985,.978,[.667,.688,2.13],[.749,.809,-2.13],[0,.412,2.248],[0,.746,-2.258]);
  MODEL.renk.seher=['#f4f5f7','#181b22','#a9aeb5','#89222d'];
  Object.assign(MODEL.arabalar.seher,{T:275,awd:1,Iz:1984,h:0.52}); MODEL.silindir.seher=4;
  kaydet("passat", "Passat B8", "Volkswagen", "10 PS 808", "#8c98a2", "meltem", 150, 1490, 2.385, -2.385, 0.864, 1.517, 1.282, 0.74, 0.359, 1.4, 0.91, 0.896, [0.677, 0.641, 2.117], [0.602, 0.866, -2.207], [0, 0.48, 2.39], [0, 0.71, -2.339]);
  Object.assign(MODEL.arabalar.passat,{T:350,awd:1,Iz:2620,h:0.49}); MODEL.silindir.passat='dizel';
  kaydet("m5", "BMW M5", "E60 • 2009", "10 BM 505", "#29539a", "meltem", 507, 1830, 2.43, -2.43, 0.909, 1.578, 1.33, 0.785, 0.344, 1.47, 0.956, 0.941, [0.748, 0.672, 2.105], [0.67, 0.849, -2.156], [0, 0.48, 2.437], [0, 0.67, -2.436]);
  Object.assign(MODEL.arabalar.m5,{T:610,awd:0,Iz:3340,h:0.51}); MODEL.silindir.m5=10;
  kaydet("rs6", "Audi RS6", "Avant • 2020", "10 RS 606", "#676f7d", "meltem", 600, 2075, 2.495, -2.495, 0.947, 1.538, 1.389, 0.823, 0.366, 1.48, 0.962, 0.947, [0.708, 0.675, 2.122], [0.638, 0.854, -2.287], [0, 0.42, 2.485], [0, 0.75, -2.408]);
  Object.assign(MODEL.arabalar.rs6,{T:750,awd:.4,Iz:3992,h:0.52}); MODEL.silindir.rs6=8;
  kaydet("kodiaq", "Škoda Kodiaq", "330 TSI • 2022", "10 SK 330", "#345d4e", "meltem", 186, 1680, 2.35, -2.35, 0.916, 1.442, 1.36, 0.792, 0.399, 1.69, 1.099, 1.082, [0.719, 0.886, 1.918], [0.803, 1.032, -1.912], [0, 0.46, 2.346], [0, 0.81, -2.32]);
  Object.assign(MODEL.arabalar.kodiaq,{T:368,awd:1,Iz:2868,h:0.59}); MODEL.silindir.kodiaq=4;
  kaydet("clio", "Renault Clio", "Moschino", "10 CL 410", "#b32737", "meltem", 90, 1120, 2.03, -2.03, 0.889, 1.185, 1.408, 0.765, 0.307, 1.45, 0.943, 0.928, [0.675, 0.707, 1.653], [0.699, 0.89, -1.798], [0, 0.35, 2.018], [0, 0.63, -2.029]);
  Object.assign(MODEL.arabalar.clio,{T:240,awd:1,Iz:1427,h:0.51}); MODEL.silindir.clio=3;
  kaydet("insignia", "Insignia", "Vauxhall • 2011", "10 IN 211", "#555d68", "meltem", 160, 1580, 2.425, -2.425, 0.926, 1.403, 1.316, 0.802, 0.343, 1.5, 0.975, 0.96, [0.648, 0.718, 2.058], [0.628, 0.919, -2.139], [0, 0.38, 2.423], [0, 0.69, -2.422]);
  Object.assign(MODEL.arabalar.insignia,{T:360,awd:1,Iz:2872,h:0.52}); MODEL.silindir.insignia='dizel';
  kaydet("focus", "Focus RS", "Ford • 2016", "10 FR 350", "#208bd2", "meltem", 350, 1520, 2.195, -2.195, 0.885, 1.294, 1.374, 0.761, 0.324, 1.5, 0.975, 0.96, [0.656, 0.699, 1.835], [0.693, 0.962, -1.86], [0, 0.45, 2.188], [0, 0.72, -2.075]);
  Object.assign(MODEL.arabalar.focus,{T:525,awd:.45,Iz:2264,h:0.52}); MODEL.silindir.focus=4;
  kaydet("a3", "Audi A3", "2.0T • 2009", "10 AU 309", "#762936", "meltem", 200, 1410, 2.145, -2.145, 0.932, 1.262, 1.382, 0.808, 0.324, 1.5, 0.975, 0.96, [0.696, 0.682, 1.793], [0.687, 0.937, -1.908], [0, 0.44, 2.152], [0, 0.77, -2.114]);
  Object.assign(MODEL.arabalar.a3,{T:380,awd:1,Iz:2005,h:0.52}); MODEL.silindir.a3=4;
  kaydet("jetta", "Jetta A6", "Volkswagen", "10 JT 606", "#b7bec8", "meltem", 122, 1330, 2.32, -2.32, 0.85, 1.432, 1.214, 0.726, 0.31, 1.37, 0.891, 0.877, [0.578, 0.588, 1.996], [0.576, 0.833, -2.122], [0, 0.4, 2.326], [0, 0.75, -2.217]);
  Object.assign(MODEL.arabalar.jetta,{T:300,awd:1,Iz:2213,h:0.48}); MODEL.silindir.jetta=4;
  kaydet("polo", "Polo GTI", "Volkswagen • 2011", "10 PO 111", "#ce3029", "meltem", 180, 1270, 1.99, -1.99, 0.828, 1.141, 1.355, 0.704, 0.298, 1.48, 0.962, 0.947, [0.536, 0.653, 1.673], [0.655, 0.82, -1.75], [0, 0.42, 1.983], [0, 0.69, -1.981]);
  Object.assign(MODEL.arabalar.polo,{T:345,awd:1,Iz:1554,h:0.52}); MODEL.silindir.polo=4;
  kaydet("golf", "Golf GTI", "Clubsport Mk7 • 2016", "10 GT 716", "#88898d", "meltem", 265, 1375, 2.135, -2.135, 0.888, 1.268, 1.375, 0.764, 0.32, 1.46, 0.949, 0.934, [0.62, 0.655, 1.744], [0.607, 0.871, -1.932], [0, 0.44, 2.138], [0, 0.71, -2.067]);
  Object.assign(MODEL.arabalar.golf,{T:445,awd:1,Iz:1937,h:0.51}); MODEL.silindir.golf=4;
  kaydet("astrasedan","Astra J Sedan","Opel • Sedan","10 AJ 013","#acb4be","alize",110,1420,2.328,-2.328,.902,1.405,1.258,.779,.324,1.494,.982,.957,[.681,.71,2.052],[.672,.88,-2.07],[0,.474,2.337],[0,.538,-2.335]);
  MODEL.olcu.astrasedan.spoiler={roof:1.06,rr:-2.13};
  MODEL.olcu.egeahasar={a:1.37,b:1.259,iz:0.757,ws:0.301/.315};
}
MODEL.surum={"astrasedan":"40c76901","polo": "674b582f", "clio": "ec2b16ac", "m5": "918ee67f", "rs6": "67296ada", "golf": "6da728c5", "passat": "79abf08b", "insignia": "17147158", "focus": "faea8b61", "egeahasar": "7c30af6d", "a3": "b7276a00", "seher": "bd3b24a6", "kodiaq": "84e8bcfb", "jetta": "cf2657a8"};
