// Blender'da yapılan arabalar: modeller/*.glb dosyalarını okur, oyunun CarModel sınıfına giydirir.
// oyun.js'ten ÖNCE yüklenir. Hiçbir kütüphane istemez, THREE (three.min.js) yeter.
const MODEL = {
  yol: 'modeller/', // glb klasörü
  olcu: {"meltem": {"burun": 2.2, "kuyruk": -2.29, "hw": 0.865, "a": 1.27, "b": 1.36, "iz": 0.737, "far": [0.665, 0.665, 2.097], "stop": [0.666, 0.868, -2.185], "tavan": 1.482, "kaput": 1.13, "kemer": 0.975, "plaka_on": [0.0, 0.44, 2.2156], "plaka_arka": [0.0, 0.765, -2.2643]}, "karayel": {"burun": 2.13, "kuyruk": -1.97, "hw": 0.89, "a": 1.3, "b": 1.32, "iz": 0.762, "far": [0.633, 0.639, 2.026], "stop": [0.666, 0.881, -1.918], "tavan": 1.427, "kaput": 1.12, "kemer": 0.967, "plaka_on": [0.0, 0.34, 2.1426], "plaka_arka": [0.0, 0.68, -1.9446]}, "esinti": {"burun": 2.08, "kuyruk": -1.98, "hw": 0.875, "a": 1.24, "b": 1.36, "iz": 0.747, "far": [0.648, 0.67, 2.003], "stop": [0.709, 0.897, -1.908], "tavan": 1.522, "kaput": 1.2, "kemer": 0.991, "plaka_on": [0.0, 0.41, 2.0958], "plaka_arka": [0.0, 0.735, -1.9655]}, "firtina": {"burun": 2.25, "kuyruk": -2.29, "hw": 0.885, "a": 1.3, "b": 1.36, "iz": 0.757, "far": [0.676, 0.687, 2.17], "stop": [0.678, 0.904, -2.231], "tavan": 1.445, "kaput": 1.12, "kemer": 0.975, "plaka_on": [0.0, 0.32, 2.2568], "plaka_arka": [0.0, 0.735, -2.2603]}},
  arabalar: {
    meltem: { ad: 'Meltem', tip: 'Yuvarlak hatlı aile sedanı', m: 1235, Iz: 1760, a: 1.27, b: 1.36, h: .51, T: 275, awd: 1, mu: .78, mr: .85, hp: 105, puan: 0 },
    karayel: { ad: 'Karayel', tip: 'Alçak, sportif beş kapı', m: 1280, Iz: 1740, a: 1.3, b: 1.32, h: .48, T: 370, awd: .3, mu: .8, mr: .95, hp: 220, puan: 0, L: 2.12, W: .9 },
    esinti: { ad: 'Esinti', tip: 'Ferah beş kapı', m: 1220, Iz: 1640, a: 1.24, b: 1.36, h: .53, T: 290, awd: 1, mu: .78, mr: .85, hp: 115, puan: 0, L: 2.08, W: .89 },
    firtina: { ad: 'Fırtına', tip: 'Keskin çizgili sedan', m: 1300, Iz: 1830, a: 1.3, b: 1.36, h: .49, T: 330, awd: 0, mu: .77, hp: 170, puan: 0, L: 2.26, W: .9 },
  },
  renk: { meltem: ['#aab0b7', '#f1f3f5', '#1f3b57', '#7a1420'], karayel: ['#1c46ba', '#d9480f', '#e9ecef', '#15181d'], esinti: ['#f1f3f5', '#17a398', '#8f979f', '#b3121a'], firtina: ['#b3121a', '#e9ecef', '#23303d', '#15181d'] },
  plaka: { meltem: '10 MLT 10', karayel: '10 KRY 22', esinti: '10 ESN 35', firtina: '10 FRT 16' },
  silindir: { meltem: 4, karayel: 5, esinti: 3, firtina: 4 },
  var(id) { return Object.hasOwn(this.olcu, id); },
  // yedek gövde: model inene kadar (ya da inemezse) görünen kaba araba
  govdeler(BODY) { for (const id in this.olcu) { const o = this.olcu[id], d = o.burun - 2.17, hb = id === 'karayel' || id === 'esinti', B = { ...BODY.doruk, nose: o.burun, tail: o.kuyruk, hw: o.hw, hood: BODY.doruk.hood.map(([l, y]) => [l > 1.03 ? l + d * (l - 1.02) / 1.15 : l, y]) }; B.hood[0][0] = o.burun; const n = B.tail + 2.27; B.trunk = BODY.doruk.trunk.map(([l, y]) => [l + n, y]); B.deck += n; if (hb) { B.hb = 1; B.rr = -1.3; } BODY[id] = B; } },
  ekle(t) { for (const id in this.olcu) { t.RENK[id] = this.renk[id]; t.PLAKA[id] = this.plaka[id]; t.CYL[id] = this.silindir[id]; t.SKOR_ARABA[id] = this.arabalar[id].ad; } },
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
  al(id) { id = id.replace(/^g_/, ''); this._s ||= {}; return this._s[id] ||= fetch(this.yol + id + '.glb').then(r => { if (!r.ok) throw new Error(id + ' modeli inmedi: ' + r.status); return r.arrayBuffer(); }).then(b => this.hazirla(this.oku(b))).catch(e => { delete this._s[id]; throw e; }); },
  // aynı malzemeyi kullanacak parçaları tek geometride birleştir (az çizim çağrısı)
  hazirla(S) {
    const KOYU = { koyu: [.018, .019, .021], ic: [.04, .041, .046], koltuk: [.085, .087, .094], lastik: [.035, .036, .04], disk: [.3, .31, .33], kirmizi: [.55, .02, .02] }, R = {};
    const topla = (d, ad) => { const p = [], n = [], c = [], i = []; for (const m of ad) { const g = S[d]?.[m]; if (!g) continue; const b = p.length / 3, P = g.attributes.position.array, k = KOYU[m] || [1, 1, 1]; for (const v of P) p.push(v); for (const v of g.attributes.normal.array) n.push(v); for (let j = 0; j < P.length; j += 3) c.push(...k); for (const v of g.index.array) i.push(v + b); } if (!i.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(i); g.computeBoundingSphere(); return g; }, dk = Object.keys(KOYU);
    R.govde = { mPaint: topla('govde', ['boya']), cam: topla('govde', ['cam']), mGlass: topla('govde', ['parlak']), mDark: topla('govde', dk), mChrome: topla('govde', ['krom', 'ayna']), mW: topla('govde', ['far']), mR: topla('govde', ['stop']), stopcam: topla('govde', ['stopcam']), mA: topla('govde', ['sinyal']), mRev: topla('govde', ['geri']), farcam: topla('govde', ['farcam']), mSnowC: topla('kar', ['kar']) };
    R.don = { mDark: topla('don_on_sol', dk), mRim: topla('don_on_sol', ['jant']), mGlass: topla('don_on_sol', ['parlak']) }; R.kaliper = { mDark: topla('kaliper_on_sol', dk), mRim: topla('kaliper_on_sol', ['jant']) }; return R;
  },
  // hazır CarModel'in kaba parçalarını gizle, Blender modelini aynı malzemelerle tak (renk, plaka, fren lambası, kir, kar aynen çalışır)
  giydir(car, id) {
    const o = this.olcu[id]; this.al(id).then(R => {
      const X = car.mX = { cam: patch(new THREE.MeshStandardMaterial({ color: 0x070a0e, metalness: .1, roughness: .05, transparent: true, opacity: .8 }), 'plain'), farcam: patch(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: .04, transparent: true, opacity: .1, depthWrite: false }), 'plain'), stopcam: patch(new THREE.MeshStandardMaterial({ color: 0x4a0408, roughness: .1 }), 'plain') };
      const plk = []; for (const m of car.body.children) { if (!m.isMesh || m === car.beam) continue; if (m.material.map && m.geometry.parameters?.width === .5) { plk.push(m); continue; } m.visible = false; }
      const tak = (P, S, don) => { for (const k in S) if (S[k]) { const m = new THREE.Mesh(S[k], X[k] || car[k]); m.castShadow = k === 'mPaint' || (don && k === 'mDark'); m.receiveShadow = !X[k]; if (k === 'cam') m.renderOrder = 1; if (k === 'farcam') m.renderOrder = 2; m.userData.model = 1; P.add(m); } }; tak(car.body, R.govde);
      for (const p of plk) { const q = p.rotation.y ? o.plaka_arka : o.plaka_on; p.position.set(q[0], q[1], q[2] + (p.rotation.y ? -.003 : .003)); p.scale.set(1.03, .95, 1); }
      for (const w of car.wheels) { for (const m of w.sp.children) m.visible = false; w.st.scale.set(1, 1, 1); w.st.position.x = w.s * o.iz; tak(w.sp, R.don, 1); tak(w.st, R.kaliper); }
      car.gl.forEach((g, i) => g.position.set((i ? 1 : -1) * o.far[0], o.far[1], o.far[2] + .1)); car.tl.forEach((g, i) => g.position.set((i ? 1 : -1) * o.stop[0], o.stop[1], o.stop[2] - .12)); car.beam.position.set(0, o.far[1], o.far[2]); Object.assign(car, { roof: o.tavan, cowl: o.kaput, belt: o.kemer });
      const e = car.setEnv; car.setEnv = function (t, k) { e.call(this, t, k); for (const n in X) { X[n].envMap = t; X[n].envMapIntensity = k * (n === 'farcam' ? .9 : 1.1); X[n].needsUpdate = true; } }; if (car.mPaint.envMap) car.setEnv(car.mPaint.envMap, car.mPaint.envMapIntensity); car.modelli = 1; car.mR3 = R; car.modelHazir?.();
    }).catch(h => console.warn('Araba modeli takılamadı, kaba gövde kalıyor:', h));
  },
};
addEventListener('load', () => setTimeout(async () => { for (const id of ['meltem', 'karayel', 'esinti', 'firtina']) await MODEL.al(id).catch(() => {}); }, 2500)); // oyun açıldıktan sonra arkada indir
