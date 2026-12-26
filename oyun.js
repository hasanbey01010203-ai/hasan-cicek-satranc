'use strict';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = (s) => document.querySelector(s), esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const temizAd = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);

// ---------- kayıt: bu cihazda durur; Claude hesabı varsa kişiye özel buluta da yazılır
const AYAR0 = { renk: 'bordo', takim: 'klasik', ucb: false, ses: true, anim: true, nokta: true, koord: true, cubuk: false, vezir: false, harf: 'tr', otoCevir: true };
const save = { v: 1, t: 0, ad: '', kimlik: '', giris: 0, puan: 800, enPuan: 800, mac: 0, g: 0, b: 0, m: 0, seri: 0, enSeri: 0, kayip: 0, bot: {}, bul: { puan: 800, coz: 0, seri: 0, enSeri: 0, i: {} }, gecmis: [], kupa: [], ozel: [], set: Object.assign({}, AYAR0), acik: null, turnuva: null, oda: null };
const Kayit = {
  K: 'cicek-satranc-1', ref: null,
  al(d) { if (!d || typeof d !== 'object' || d.v !== 1) return; for (const k in save) if (d[k] !== undefined && (typeof d[k] === typeof save[k] || save[k] === null || d[k] === null)) save[k] = d[k]; save.set = Object.assign({}, AYAR0, d.set); save.bul = Object.assign({ puan: 800, coz: 0, seri: 0, enSeri: 0, i: {} }, d.bul); save.ad = temizAd(save.ad); if (!acikMi(save.set.renk)) save.set.renk = AYAR0.renk; if (!acikMi(save.set.takim)) save.set.takim = AYAR0.takim; },
  yukle() { try { this.al(JSON.parse(localStorage.getItem(this.K))); } catch (e) { /* kayıt yok */ } if (!save.kimlik) save.kimlik = 'k' + Math.random().toString(36).slice(2, 10); if (window.KRYZE_C && KRYZE_C.ad) save.ad = temizAd(KRYZE_C.ad) || save.ad; if (!save.ad) save.ad = 'Oyuncu ' + (100 + Math.floor(Math.random() * 900)); },
  yaz() { save.t = Date.now(); try { localStorage.setItem(this.K, JSON.stringify(save)); } catch (e) { /* dolu ya da kapalı */ } if (this.ref) { clearTimeout(this.z); this.z = setTimeout(() => this.bulut(), 1500); } },
  async bulut() { if (this.mesgul) { this.z = setTimeout(() => this.bulut(), 800); return; } this.mesgul = 1; try { const d = JSON.parse(JSON.stringify(save)); d.oda = null; d.acik = null; await this.ref.set(d); } catch (e) { /* bu cihazda duruyor */ } this.mesgul = 0; },
  async bagla() {
    if (!window.claude || !claude.use) return; try { const [db, us] = await Promise.all([claude.use('db'), claude.use('user')]); const id = us && await us.id(); if (!db || !id) return; const r = db.doc('data/users/' + id + '/satranc'), s = await r.get(); if (s.exists) { const d = s.data(); if ((d.t || 0) > save.t && !Oyun.o) { const yer = [save.kimlik, save.oda, save.acik]; this.al(JSON.parse(JSON.stringify(d))); [save.kimlik, save.oda, save.acik] = yer; if (UI.ekran === 's-ana') UI.ana(); } } else if (s.metadata && s.metadata.fromCache) return; this.ref = r; if (save.giris) this.yaz(); } catch (e) { /* bulut yok */ }
  },
};

// ---------- sesler: tahtaya konan ağaç taş
const Ses = {
  c: null, ac() { if (!this.c) try { this.c = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } if (this.c.state === 'suspended') this.c.resume(); },
  tik(f, g, s, ne = 0) { const c = this.c, t = c.currentTime + ne, n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate * 0.06, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 9); n.buffer = b; const k = c.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = f; k.Q.value = 1.3; const v = c.createGain(); v.gain.value = g; n.connect(k).connect(v).connect(c.destination); n.start(t); const o = c.createOscillator(), w = c.createGain(); o.frequency.setValueAtTime(s, t); o.frequency.exponentialRampToValueAtTime(s * 0.6, t + 0.07); w.gain.setValueAtTime(g * 0.5, t); w.gain.exponentialRampToValueAtTime(0.001, t + 0.09); o.connect(w).connect(c.destination); o.start(t); o.stop(t + 0.1); },
  nota(f, ne, s, g = 0.12) { const c = this.c, t = c.currentTime + ne, o = c.createOscillator(), v = c.createGain(); o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.015); v.gain.exponentialRampToValueAtTime(0.001, t + s); o.connect(v).connect(c.destination); o.start(t); o.stop(t + s); },
  cal(n) { if (!save.set.ses || !this.c || this.c.state !== 'running') return; try { ({ hamle: () => this.tik(1500, 0.8, 190), al: () => { this.tik(2300, 0.9, 260); this.tik(1100, 0.8, 150, 0.045); }, rok: () => { this.tik(1500, 0.7, 190); this.tik(1400, 0.7, 170, 0.11); }, sah: () => { this.tik(1500, 0.8, 190); this.nota(740, 0.03, 0.2); this.nota(988, 0.1, 0.24); }, kazan: () => [523, 659, 784, 1047].forEach((f, i) => this.nota(f, i * 0.11, 0.42)), kaybet: () => [440, 370, 294].forEach((f, i) => this.nota(f, i * 0.16, 0.45)), berabere: () => [440, 440].forEach((f, i) => this.nota(f, i * 0.17, 0.3)), hata: () => this.nota(190, 0, 0.18), dogru: () => [660, 880].forEach((f, i) => this.nota(f, i * 0.08, 0.22)), az: () => this.nota(880, 0, 0.09), basla: () => [392, 523].forEach((f, i) => this.nota(f, i * 0.1, 0.25)) })[n](); } catch (e) { /* ses yok */ } },
};

const NEDEN = { mat: 'Şah mat', pat: 'Pat: oynayacak hamle kalmadı', yetersiz: 'Mat edecek taş kalmadı', tekrar: 'Aynı konum üç kez tekrarlandı', elli: '50 hamle kuralı', sure: 'Süre bitti', sureber: 'Süre bitti ama rakibin mat edecek taşı yok', terk: 'Terk edildi', ber: 'Anlaşmayla berabere', kopma: 'Rakibin bağlantısı koptu', son: 'Oyun bitti' };
const DEGER = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
function harf(s) { const h = save.set.harf; if (h === 'en') return s; const M = h === 'sim' ? { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞' } : { K: 'Ş', Q: 'V', R: 'K', B: 'F', N: 'A' }; return s.replace(/[KQRBN]/g, (c) => M[c]); }
const beklenen = (a, b) => 1 / (1 + 10 ** ((b - a) / 400));

const Oyun = {
  o: null, no: 0, son: null, sec: -1, hedef: [], on: null, bak: 0, P: [],
  // q: {tur, ben: 'w'|'b'|'iki'|null, bot: {w,b}, ad: {w,b}, puan: {w,b}, dk, ek, fen, puanli, bit, hamle: [uci], saat}
  yeni(q) {
    this.dur(); this.q = q; this.tur = q.tur; this.ben = q.ben; this.bot = q.bot || {}; this.o = new Satranc(q.fen); this.P = [{ b: this.o.b.slice(), m: null }]; this.son = null; this.sec = -1; this.hedef = []; this.on = null; this.yardim = !!q.yardim; this.kotu = 0; this.not = null; this.teklifte = 0; this.berSon = -99;
    this.saat = q.dk ? { w: q.dk * 60000, b: q.dk * 60000 } : null; if (this.saat && q.saat) Object.assign(this.saat, q.saat); this.ek = (q.ek || 0) * 1000;
    for (const h of q.hamle || []) { if (!this.o.oyna(h)) break; this.it(); } this.bak = this.P.length - 1; this.donuk = !!q.donuk; UI.ters = q.ters != null ? q.ters : this.ben === 'b'; UI.okL = [];
    this.t0 = performance.now(); this.z = setInterval(() => this.tik(), 100); UI.oyunAc(); if (!this.uc3 && window.KRYZE_C && KRYZE_C.cihaz === 'pc' && KRYZE_C.guc) { this.uc3 = 1; if (!Tahta3.acik) UI.I.uc(); } if (!(q.hamle || []).length) Ses.cal('basla'); const d = this.o.durum(); if (d && !q.incele) this.bit(d.s, d.n); else this.sira();
  },
  dur() { this.no++; clearInterval(this.z); clearInterval(this.oynat); this.oynat = 0; Motor.iptal(); this.dusun = false; },
  kapat() { this.dur(); this.o = null; this.tur = ''; },
  it() { const g = this.o.gec[this.o.gec.length - 1]; this.P.push({ b: this.o.b.slice(), m: g.m, sah: /[+#]/.test(g.san) ? this.o.sah(this.o.t) : -1 }); },
  sonda() { return this.bak === this.P.length - 1; },
  oynar() { return this.o && !this.son && !this.donuk && (this.ben === 'iki' || this.ben === this.o.t); },
  // ---- dokunma
  basla(k) {
    if (!this.o || this.son && this.tur !== 'incele') return false; if (!this.sonda()) { this.git(this.P.length - 1); return false; } const p = this.o.b[k];
    if (this.sec >= 0 && this.sec !== k && this.hedef.includes(k)) { this.hamle(this.sec, k); return false; }
    if (this.oynar()) { if (p && renk(p) === this.o.t) { if (this.sec === k) { this.birakSec = 1; } this.sec = k; this.hedef = this.o.hamleler(k).map((m) => m.t); UI.isaret(); return true; } this.temizle(); return false; }
    // sıra rakipteyken ön hamle
    if (this.ben && this.ben !== 'iki' && !this.donuk && (this.tur === 'bot' || this.tur === 'net')) { if (this.sec >= 0 && k !== this.sec && this.o.b[this.sec]) { this.on = [this.sec, k]; this.sec = -1; UI.isaret(); return false; } this.on = null; if (p && renk(p) === this.ben) { this.sec = k; this.hedef = []; UI.isaret(); return true; } this.sec = -1; UI.isaret(); }
    return false;
  },
  birak(f, t) { if (!this.o || this.son) return false; if (this.oynar()) { if (this.o.hamleler(f).some((m) => m.t === t)) { UI.surukledi = 1; const r = this.hamle(f, t); UI.surukledi = 0; return r; } return false; } if (this.ben && this.ben !== 'iki' && renk(this.o.b[f]) === this.ben) { this.on = [f, t]; this.sec = -1; UI.isaret(); } return false; },
  temizle() { this.sec = -1; this.hedef = []; this.on = null; UI.isaret(); },
  hamle(f, t) {
    const L = this.o.hamleler(f).filter((m) => m.t === t); if (!L.length) return false; if (L.length > 1 && !save.set.vezir) { const no = this.no, n = this.o.gec.length; UI.terfi(this.o.t).then((y) => { if (y && no === this.no && n === this.o.gec.length && !this.son) this.oyna(L.find((m) => m.y === y)); else UI.tazele(); }); return false; }
    this.oyna(L[0]); return true;
  },
  oyna(m, kimden) {
    if (this.tur === 'bulmaca' && !kimden && !Bulmaca.bak(m)) return; const s = this.o.t, g = this.o.oyna(m); if (!g) return null; this.it(); const tak = this.sonda() || this.bak === this.P.length - 2; if (tak) this.bak = this.P.length - 1; this.sec = -1; this.hedef = []; if (this.tur !== 'net') this.teklifte = 0; UI.okL = [];
    if (this.saat && this.tur !== 'net' && this.o.gec.length > 1) this.saat[s] += this.ek; if (this.saat && this.tur === 'net' && !kimden && this.o.gec.length > 1) this.saat[s] += this.ek; this.t0 = performance.now();
    Ses.cal(/[+#]/.test(g.san) ? 'sah' : g.m.rok ? 'rok' : g.m.x ? 'al' : 'hamle'); if (this.ben === 'iki' && this.tur === 'iki' && save.set.otoCevir && !Tahta3.acik) setTimeout(() => { if (this.o && this.tur === 'iki' && !this.son) UI.cevir(this.o.t === 'b'); }, 330);
    UI.tazele(); UI.canli((s === 'w' ? 'Beyaz ' : 'Siyah ') + harf(g.san)); if (this.tur === 'net' && !kimden) Ag.yolla(); const d = this.tur === 'incele' ? null : this.o.durum(); if (d && this.tur !== 'bulmaca') this.bit(d.s, d.n); else this.sira(); if (this.tur !== 'net' || !kimden) this.sakla(); return g;
  },
  sira() {
    if (!this.o || this.son) return; const b = this.bot[this.o.t]; if (this.tur === 'bulmaca') { Bulmaca.sira(); return; } if (b && !this.donuk) { this.botOyna(b); return; }
    if (this.on && this.oynar()) { const [f, t] = this.on; this.on = null; const m = this.o.hamleler(f).find((q) => q.t === t && (!q.y || q.y === 'q')); if (m) { setTimeout(() => { if (this.oynar()) this.oyna(m); }, 60); return; } UI.isaret(); } UI.degerlendir();
  },
  async botOyna(b) {
    const no = this.no, n = this.o.gec.length, c = this.o.t; Motor.iptal('cubuk'); Motor.sonCp = null; this.dusun = true; UI.cubuklar(); let u = null; try { u = await botHamle(this.o, b, this.saat ? this.saat[c] : null); } catch (e) { console.warn(e); }
    if (no !== this.no || !this.o || n !== this.o.gec.length || this.son) return; this.dusun = false; if (!u) { UI.bildir('Satranç motoru açılamadı. Sayfayı yenileyip tekrar dene.'); return; }
    const cp = Motor.sonCp; if (cp != null && b.puan >= 1500 && !b.ozel && cp < -1200) this.kotu++; else this.kotu = 0; if (this.kotu >= 4 && this.tur !== 'izle') { this.bit(c === 'w' ? '0-1' : '1-0', 'terk'); return; } this.oyna(u, 'bot');
  },
  tik() {
    const n = performance.now(), d = n - this.t0; this.t0 = n; if (!this.o || this.son || !this.saat || this.donuk || (this.o.gec.length < 1)) return; const t = this.o.t, e = this.saat[t]; this.saat[t] = Math.max(0, e - d); if (e > 10000 && this.saat[t] <= 10000 && (this.ben === 'iki' || this.ben === t)) Ses.cal('az'); UI.saatler();
    if (this.saat[t] <= 0) { if (this.tur === 'net' && this.ben !== t) { this.gec0 = this.gec0 || n; if (!this.ben || n - this.gec0 < 5000) return; } this.gec0 = 0; const k = karsi(t); if (this.o.yetersiz(k)) this.bit('1/2-1/2', 'sureber'); else this.bit(t === 'w' ? '0-1' : '1-0', 'sure'); } else this.gec0 = 0;
  },
  geriAl() {
    if (!this.o || this.son || this.tur === 'net' || !this.o.gec.length) return; this.no++; Motor.iptal(); this.dusun = false; let n = 1; if (this.tur === 'bot') { n = this.o.t === this.ben ? 2 : 1; if (this.o.gec.length < n) return; this.yardim = true; } while (n--) { this.o.geri(); this.P.pop(); } this.bak = this.P.length - 1; this.sec = -1; this.hedef = []; this.on = null; UI.okL = []; UI.tazele(); this.sakla(); this.sira(); if (this.tur === 'iki' && save.set.otoCevir && !Tahta3.acik) UI.cevir(this.o.t === 'b');
  },
  async ipucu() {
    if (!this.oynar()) return; if (this.tur === 'bulmaca') { Bulmaca.ipucu(); return; } const n = this.o.gec.length, no = this.no; this.yardim = true; Motor.iptal('cubuk'); UI.bildir('Düşünüyorum…'); const r = await Motor.sor({ konum: this.o.konum(), git: 'movetime 700', tur: 'ipucu', acil: 1 }); if (!r || !this.o || no !== this.no || n !== this.o.gec.length) return; const u = r.en, g = new Satranc(this.o.fen()).oyna(u); UI.okL = [[kareNo(u.slice(0, 2)), kareNo(u.slice(2, 4))]]; UI.isaret(); UI.bildir('İpucu: ' + harf(g ? g.san : u)); UI.degerlendir();
  },
  async berabere() {
    if (this.son || !this.o) return; if (this.tur === 'net') { Ag.teklif('ber'); return; } if (this.tur === 'iki') { if (await UI.sor('Berabere bitirilsin mi?', 'İki oyuncu da kabul ediyorsa oyunu berabere bitir.', 'Berabere bitir')) this.bit('1/2-1/2', 'ber'); return; }
    if (!this.oynar()) { UI.bildir('Sıra sana gelince teklif edebilirsin.'); return; } if (this.o.gec.length - this.berSon < 10) { UI.bildir('Az önce reddetti. Birkaç hamle sonra tekrar dene.'); return; } this.berSon = this.o.gec.length; const no = this.no, b = this.bot[karsi(this.ben)], r = await Motor.sor({ konum: this.o.konum(), git: 'depth 13', tur: 'ipucu', acil: 1 }); if (!r || no !== this.no || this.son) return; const cp = r.L[0] ? r.L[0].cp : 0; if (cp > (b.ozel ? 120 : 40) || (Math.abs(cp) <= 25 && this.o.gec.length >= (b.ozel ? 120 : 60))) this.bit('1/2-1/2', 'ber'); else UI.bildir(b.ozel ? 'Magnus modu eşit oyunu bırakmaz. Devam!' : 'Bot beraberliği kabul etmedi.');
  },
  async terk() { if (this.son || !this.o) return; if (!await UI.sor('Oyunu bırakıyor musun?', 'Bu oyunu kaybetmiş sayılırsın.', 'Terk et') || this.son || !this.o) return; const c = this.ben === 'iki' ? this.o.t : this.ben; this.bit(c === 'w' ? '0-1' : '1-0', 'terk'); },
  bit(s, n) {
    if (this.son || !this.o) return; this.son = { s, n }; this.no++; this.dusun = false; Motor.iptal(); this.on = null; this.sec = -1; this.hedef = []; const q = this.q, bnm = this.ben === 'w' || this.ben === 'b' ? (s === '1/2-1/2' ? 0.5 : (s === '1-0') === (this.ben === 'w') ? 1 : 0) : null; let fark = 0;
    Ses.cal(bnm === 1 ? 'kazan' : bnm === 0 ? 'kaybet' : s === '1/2-1/2' ? 'berabere' : 'kazan'); if (this.tur === 'net') Ag.bitir(s, n);
    if ((this.tur === 'bot' || this.tur === 'net') && bnm != null) {
      const b = this.bot[karsi(this.ben)], rp = b ? b.puan : (q.puan && q.puan[karsi(this.ben)]) || 800; save.mac++; save[bnm === 1 ? 'g' : bnm ? 'b' : 'm']++; save.seri = bnm === 1 ? save.seri + 1 : 0; save.enSeri = Math.max(save.enSeri, save.seri);
      if (q.puanli && !this.yardim && this.o.gec.length > 1) { const k = save.mac <= 15 ? 48 : 28; fark = Math.round(k * (bnm - beklenen(save.puan, rp))); save.puan = Math.max(100, save.puan + fark); save.enPuan = Math.max(save.enPuan, save.puan); }
      if (b) { save.kayip = bnm === 0 ? save.kayip + 1 : 0; const B = save.bot[b.id] || (save.bot[b.id] = { g: 0, b: 0, m: 0 }); if (!this.yardim && !q.avans) B[bnm === 1 ? 'g' : bnm ? 'b' : 'm']++; }
    }
    if (['bot', 'net', 'iki', 'turnuva'].includes(this.tur) && this.o.gec.length > 1) { save.gecmis.unshift({ t: Date.now(), w: q.ad.w, b: q.ad.b, s, n, ben: this.ben, fen: this.o.ilk === BASLA ? '' : this.o.ilk, h: this.o.uciler().join(' '), f: fark }); save.gecmis.length = Math.min(save.gecmis.length, 25); }
    save.acik = null; Kayit.yaz(); UI.tazele(); if (this.tur !== 'bulmaca') { const no = this.no; setTimeout(() => { if (no === this.no && this.o) UI.bitti(this.son, bnm, fark); }, 650); } if (q.bit) q.bit(s, n);
  },
  sakla() { if (!this.o || this.son || (this.tur !== 'bot' && this.tur !== 'iki') || this.q.bit) return; const q = this.q; save.acik = { tur: this.tur, ben: this.ben, bw: this.bot.w && this.bot.w.id, bb: this.bot.b && this.bot.b.id, ad: q.ad, dk: q.dk, ek: q.ek, fen: q.fen || '', puanli: q.puanli, avans: q.avans, yardim: this.yardim, h: this.o.uciler(), saat: this.saat && Object.assign({}, this.saat) }; if (this.o.gec.length) Kayit.yaz(); },
  devam() { const a = save.acik; if (!a) return; this.yeni({ tur: a.tur, ben: a.ben, bot: { w: botBul(a.bw), b: botBul(a.bb) }, ad: a.ad, dk: a.dk, ek: a.ek, fen: a.fen || undefined, puanli: a.puanli, avans: a.avans, yardim: a.yardim, hamle: a.h, saat: a.saat }); },
  git(i) { if (!this.o) return; this.bak = clamp(i, 0, this.P.length - 1); this.sec = -1; this.hedef = []; UI.tazele(); },
};

// ---------- bulmacalar
const TURLER = { m1: '1 hamlede mat', m2: '2 hamlede mat', m3: '3 hamlede mat', m4: '4 hamlede mat', t: 'Taş kazan' };
const Bulmaca = {
  ac(tur) { this.t = tur; const L = BULMACALAR.map((b, i) => [b, i]).filter(([b]) => b.k === tur), i = (save.bul.i[tur] || 0) % L.length; this.b = L[i][0]; this.kac = [i + 1, L.length]; this.cz = this.b.h.split(' '); this.i = 0; this.yanlis = 0; this.bitik = false; const c = this.b.f.split(' ')[1]; Oyun.yeni({ tur: 'bulmaca', ben: c, fen: this.b.f, ad: { w: '', b: '' } }); },
  bak(m) {   // oyuncunun hamlesi doğru mu; başka bir mat da kabul
    if (this.bitik) return false; const u = kareAd(m.f) + kareAd(m.t) + (m.y || ''), o = new Satranc(Oyun.o.fen()), g = o.oyna(u); if (u === this.cz[this.i] || g.san.endsWith('#')) { this.i++; if (g.san.endsWith('#')) this.i = this.cz.length; Ses.cal('dogru'); return true; }
    Ses.cal('hata'); if (!this.yanlis) { save.bul.seri = 0; if (!this.sayildi) save.bul.puan = Math.max(100, save.bul.puan - 8); Kayit.yaz(); } this.yanlis++; Oyun.sec = -1; Oyun.hedef = []; UI.isaret([[m.t, 'yanlis']]); UI.bildir('Bu değil, bir daha dene.'); UI.bilgi(); setTimeout(() => { if (Oyun.tur === 'bulmaca') UI.isaret(); }, 700); return false;
  },
  sira() {
    if (this.i >= this.cz.length) { if (!this.bitik) { this.bitik = true; Oyun.donuk = true; if (!this.gosterdi) { save.bul.coz++; if (!this.yanlis) { save.bul.seri++; save.bul.enSeri = Math.max(save.bul.enSeri, save.bul.seri); save.bul.puan += 12; } } save.bul.i[this.t] = this.kac[0] % this.kac[1]; Kayit.yaz(); Ses.cal('kazan'); } UI.tazele(); return; }
    if (this.i % 2) { const no = Oyun.no; Oyun.donuk = true; setTimeout(() => { if (no !== Oyun.no) return; Oyun.donuk = false; const u = this.cz[this.i++]; Oyun.oyna(u, 'cozum'); }, 480); } else if (this.gosterdi && this.oto) { const no = Oyun.no; setTimeout(() => { if (no === Oyun.no) Oyun.oyna(this.cz[this.i++], 'cozum'); }, 700); }
  },
  ipucu() { const u = this.cz[this.i]; if (!u) return; this.yanlis++; save.bul.seri = 0; UI.isaret([[kareNo(u.slice(0, 2)), 'ip']]); UI.bildir('Bu taşla oyna.'); },
  goster() { if (this.bitik) return; this.gosterdi = this.oto = 1; save.bul.seri = 0; if (this.i % 2 === 0) Oyun.oyna(this.cz[this.i++], 'cozum'); },
  sonraki() { this.gosterdi = this.oto = 0; if (!this.bitik) { save.bul.i[this.t] = this.kac[0] % this.kac[1]; Kayit.yaz(); } this.ac(this.t); },
};
