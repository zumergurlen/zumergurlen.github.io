// ---------- skorlar: telefondaki liste + arkadaş sıralaması ----------
// Arkadaş sıralaması ücretsiz, herkese açık üç MQTT sunucusunda durur (biri çalışsa yeter).
// Oraya yalnız oyuncunun yazdığı ad ve en iyi skorları gider, o da "Sıralamaya katıl" dedikten sonra.
const SkorSunucu = globalThis.SKOR_URL || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'], SKOR_KONU = globalThis.SKOR_KONU || 'zumergurlen/yanla/skor1/';
const SKOR_YER = { dag: 'Dağ Geçidi', mahalle: 'Karlı Mahalle', gol: 'Donmuş Göl', peri: 'Peri Bacaları' }, SKOR_ARABA = { boran: 'Boran', doruk: 'Doruk', taksi: 'Taksi', tipi: 'Tipi', dolmus: 'Dolmuş', poyraz: 'Poyraz', ayaz: 'Ayaz', kiragi: 'Kırağı', lodos: 'Lodos', cig: 'Çığ', zemheri: 'Zemheri', meltem: 'Meltem', karayel: 'Karayel', esinti: 'Esinti', firtina: 'Fırtına', tayfun: 'Tayfun', seher: 'Seher', akyel: 'Akyel', alize: 'Alize', cakir: 'Çakır', panter: 'Panter', pasa: 'Paşa', simsek: 'Şimşek', kasif: 'Kâşif', boga: 'Boğa', kirlangic: 'Kırlangıç', fistik: 'Fıstık', ejder: 'Ejder' };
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
