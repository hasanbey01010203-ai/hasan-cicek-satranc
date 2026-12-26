'use strict';
// Çevrimiçi oyun. Herkes odada kendi durumunu tam hâliyle duyurur (hamleler, saat, teklif); kaybolan mesaj sorun olmaz.
const SOZLER = ['İyi oyunlar!', 'Güzel hamle!', 'Tebrikler!', 'Eyvah…', 'Acele etme, bekliyorum', 'Teşekkürler!', 'Bir daha oynayalım mı?', 'Şah geliyor!', 'Kolay gelsin'];
const Ag = {
  oda: null, R: null, Tr: null, durum: '',
  k: (() => { try { let k = sessionStorage.getItem('satranc-k'); if (!k) { k = 'p' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('satranc-k', k); } return k; } catch (e) { return 'p' + Math.random().toString(36).slice(2, 10); } })(),
  async bagla() {   // null: bu görünümde çevrimiçi yok
    if (this.oda) return this.oda; const B = window.claude && claude.use ? claude : window.KryzeOnline ? (this.lob = this.lob || KryzeOnline.lobi('satranc')) : null; if (!B) return null; const r = await Promise.race([B.use('room'), new Promise((ok) => setTimeout(() => ok(null), 15000))]).catch(() => null); if (!r) return null;
    this.oda = r; r.onPeers(() => { if (UI.ekran === 's-icerik' && UI.sayfa === 'oda') UI.masalar(); }, () => { this.oda = null; }); return r;
  },
  kod(t) { const H = 'ABCDEFGHJKLMNPRSUVYZ23456789'; let s = t ? 'T' : ''; while (s.length < 5) s += H[Math.floor(Math.random() * H.length)]; return s; },
  masalar() { if (!this.oda) return []; const L = []; for (const p of this.oda.peers()) { const m = p.presence && p.presence.masa; if (p.sameTab || !m || !/^[A-Z2-9]{5}$/.test(m.kod)) continue; L.push({ kod: m.kod, ad: temizAd(m.ad) || 'Oyuncu', puan: +m.puan | 0, dk: +m.dk || 0, ek: +m.ek | 0, t: !!m.t }); } return L; },
  masa(m) { if (this.oda) this.oda.presence({ masa: m }).catch(() => {}); },
  oku(p) { const q = p.presence || {}; if (q.v !== 1 || typeof q.k !== 'string') return null; return { k: q.k.slice(0, 20), ad: temizAd(q.ad) || 'Oyuncu', puan: clamp(+q.puan | 0, 0, 4000), rol: q.rol, rakip: q.rakip, ayar: q.ayar || {}, rk: q.rk === 'b' ? 'b' : 'w', oyun: +q.oyun | 0, m: typeof q.m === 'string' && q.m ? q.m.split(' ').filter((h) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(h)).slice(0, 800) : [], sa: typeof q.sa === 'number' ? q.sa : null, tek: String(q.tek || ''), bit: String(q.bit || ''), soz: Array.isArray(q.soz) ? q.soz : null, T: q.T, so: q.so && typeof q.so === 'object' ? q.so : {} }; },

  // ---- oda: ayar {dk, ek, renk}; bit/don: turnuva maçı için
  async gir(kod, rol, ayar, ek = {}) {
    const r = await this.bagla(); if (!r) return 'yok'; this.cik(); let nr; try { nr = await r.join('satranc.' + kod.toLowerCase()); } catch (e) { return 'hata'; }
    const R = this.R = Object.assign({ kod, rol, nr, basladi: false, rakip: null, goren: 0, sozN: 0, t0: Date.now() }, ek); R.S = { v: 1, k: this.k, ad: save.ad, puan: save.puan, rol, oyun: 0, m: '', sa: null, tek: '', bit: '', soz: null };
    if (rol === 'ev') Object.assign(R.S, { ayar: { dk: ayar.dk || 0, ek: ayar.ek || 0 }, rk: ayar.renk === 'w' || ayar.renk === 'b' ? ayar.renk : Math.random() < 0.5 ? 'w' : 'b', rakip: '' }); if (ek.don2) { Object.assign(R.S, ek.don2); R.donus = 1; }
    R.off = nr.onPeers((c) => { if (this.R === R) this.duy(c.peers); }, () => { if (this.R === R) { UI.bildir('Oda bağlantısı kapandı.'); this.R = null; UI.bilgi(); } }); this.yay(); if (rol === 'ev' && ayar.acik) this.masa({ kod, ad: save.ad, puan: save.puan, dk: ayar.dk, ek: ayar.ek }); return 'tamam';
  },
  yay() { const R = this.R; if (R) R.nr.presence(R.S).catch(() => {}); if (R && !R.tm) { save.oda = { kod: R.kod, S: R.S, t: Date.now() }; Kayit.yaz(); } },
  cik() { const R = this.R; if (!R) return; this.R = null; this.masa(null); clearTimeout(R.kz); try { R.off(); R.nr.leave().catch(() => {}); } catch (e) { /* zaten kapalı */ } save.oda = null; Kayit.yaz(); },
  duy(peers) {
    const R = this.R, S = R.S, L = peers.filter((p) => !p.sameTab && p.kind !== 'agent').map((p) => this.oku(p)).filter(Boolean); let q = null;
    if (R.rol === 'ev') { q = S.rakip ? L.find((x) => x.k === S.rakip) : L.find((x) => x.rol === 'konuk'); if (q && !S.rakip) { S.rakip = q.k; this.masa(null); S.oyun = 1; R.karsi = q; this.basla(q); return; } if (q && !R.basladi) { R.karsi = q; this.basla(q, true); } }
    else {
      const ev = L.find((x) => x.rol === 'ev'); if (R.rol === 'konuk' && ev) { if (ev.rakip === this.k) q = ev; else if (ev.rakip) { R.rol = S.rol = 'izle'; this.yay(); } }
      if (R.rol === 'izle' && ev) { const ko = L.find((x) => x.k === ev.rakip); if (!R.basladi || ev.oyun !== S.oyun) { S.oyun = ev.oyun; R.basladi = true; const E = [ev, ko || { ad: 'Oyuncu', puan: 0 }], w = ev.rk === 'w' ? 0 : 1; Oyun.yeni({ tur: 'net', ben: null, ad: { w: E[w].ad, b: E[1 - w].ad }, puan: { w: E[w].puan, b: E[1 - w].puan }, dk: ev.ayar.dk, ek: ev.ayar.ek }); } for (const x of [ev, ko]) if (x) this.esit(x, x === ev ? ev.rk : karsi(ev.rk)); return; }
      if (q && (q.oyun !== S.oyun || !R.basladi)) { const dn = q.oyun === S.oyun && R.donus; R.karsi = q; if (!dn) { S.oyun = q.oyun; S.m = ''; S.bit = S.tek = ''; } this.basla(q, dn); return; }
    }
    if (!R.basladi) { UI.odaBekle(); return; }
    if (!q) { if (!R.yok) { R.yok = Date.now(); R.kz = setTimeout(() => { if (this.R === R) UI.bilgi(); }, 40500); UI.bilgi(); } return; } if (R.yok) { R.yok = 0; clearTimeout(R.kz); UI.bilgi(); } R.karsi = q; this.esit(q, karsi(Oyun.ben));
    if (R.rol === 'ev' && q.tek === 'rov' && S.tek === 'rov' && Oyun.son) { S.oyun++; S.rk = karsi(S.rk); S.m = ''; S.tek = S.bit = ''; S.sa = null; this.basla(q); }
  },
  basla(q, donus) {
    const R = this.R, S = R.S, ev = R.rol === 'ev', a = ev ? S.ayar : q.ayar, rk = ev ? S.rk : karsi(q.rk), dk = clamp(+a.dk || 0, 0, 180), ek = clamp(+a.ek | 0, 0, 60); R.basladi = true; R.donus = 0; let h = donus && S.m ? S.m.split(' ') : []; if (donus && q.m.length > h.length) h = q.m; const eski = S.sa; UI.kapat();
    Oyun.yeni({ tur: 'net', ben: rk, ad: { [rk]: save.ad, [karsi(rk)]: q.ad }, puan: { [rk]: save.puan, [karsi(rk)]: q.puan }, dk, ek, puanli: true, hamle: h, bit: R.bit, don: R.don, saat: dk && donus ? { [rk]: eski == null ? dk * 60000 : eski, [karsi(rk)]: q.sa == null ? dk * 60000 : q.sa } : null }); this.yolla(); if (!donus) UI.bildir(q.ad + ' geldi. ' + (rk === 'w' ? 'Beyazsın, sen başla.' : 'Siyahsın, o başlıyor.')); this.esit(q, karsi(rk));
  },
  yolla() { const R = this.R; if (!R || !Oyun.o || !Oyun.ben) return; R.S.m = Oyun.o.uciler().join(' '); R.S.sa = Oyun.saat ? Math.round(Oyun.saat[Oyun.ben]) : null; if (R.S.tek.startsWith('ber')) R.S.tek = ''; this.yay(); },
  esit(q, c) {
    const R = this.R, S = R.S, o = Oyun.o; if (!o || q.oyun !== S.oyun || Oyun.tur !== 'net') return; const m = o.uciler(); if (Oyun.saat && q.sa != null && q.m.length >= m.length) Oyun.saat[c] = clamp(q.sa, 0, 180 * 60000);
    if (q.m.length > m.length && m.every((h, i) => h === q.m[i])) { const F = q.m.slice(m.length); if (R.rol === 'izle' || (F.length === 1 && o.t === c)) for (const h of F) if (!Oyun.oyna(h, 'ag')) break; if (Oyun.saat && q.sa != null) Oyun.saat[c] = clamp(q.sa, 0, 180 * 60000); }
    if (q.soz && q.soz[0] !== R['s' + q.k]) { if (R['s' + q.k] != null || q.soz[0] === 1) UI.bildir(q.ad + ': ' + (SOZLER[q.soz[1] | 0] || '')); R['s' + q.k] = q.soz[0]; }
    if (Oyun.son) { if (q.tek === 'rov' && !R.rovG) { R.rovG = 1; UI.bildir(q.ad + ' rövanş istiyor.'); UI.bilgi(); } if (q.tek !== 'rov') R.rovG = 0; return; }
    const kay = c === 'w' ? '0-1' : '1-0', kaz = c === 'w' ? '1-0' : '0-1', n = Oyun.o.gec.length; if (q.m.length < n - 1 && !q.bit) return;
    if (q.bit === 'terk') Oyun.bit(kay, 'terk'); else if (q.bit === 'sure') Oyun.bit(Oyun.o.yetersiz(karsi(c)) ? '1/2-1/2' : kay, Oyun.o.yetersiz(karsi(c)) ? 'sureber' : 'sure'); else if (q.bit === 'ber' && (S.tek === 'ber' || R.rol === 'izle')) Oyun.bit('1/2-1/2', 'ber'); else if (q.bit === 'saat' && (R.rol === 'izle' || (Oyun.saat && Oyun.saat[Oyun.ben] < 8000))) Oyun.bit(kaz, 'sure'); else if (q.bit === 'kopma' && (R.rol === 'izle' || R.donusBit)) Oyun.bit(kaz, 'kopma');
    const t = q.tek === 'ber' ? n : -1; if (t !== R.berG) { R.berG = t; UI.bilgi(); }
  },
  teklif(t) { const R = this.R; if (!R || !R.karsi) return; if (t === 'ber') { if (Oyun.o.gec.length < 2) { UI.bildir('Önce birkaç hamle oynayın.'); return; } if (R.berG > 0) { this.kabul(); return; } R.S.tek = 'ber'; UI.bildir('Berabere teklifin gönderildi.'); } else { R.S.tek = 'rov'; UI.bildir('Rövanş isteğin gönderildi.'); } this.yay(); if (t === 'rov' && this.oda) this.duy(R.nr.peers()); },
  kabul() { const R = this.R; if (!R) return; R.S.bit = 'ber'; Oyun.bit('1/2-1/2', 'ber'); },
  bitir(s, n) { const R = this.R; if (!R || !Oyun.ben) return; const kay = s !== '1/2-1/2' && (s === '1-0') !== (Oyun.ben === 'w'); if (!R.S.bit) R.S.bit = n === 'terk' && kay ? 'terk' : n === 'sure' ? (kay ? 'sure' : 'saat') : n === 'kopma' && !kay ? 'kopma' : ''; if (n === 'sureber' && Oyun.saat && !Oyun.saat[Oyun.ben]) R.S.bit = 'sure'; R.S.m = Oyun.o.uciler().join(' '); this.yay(); },
  soz(i) { const R = this.R; if (!R) return; R.S.soz = [++R.sozN, i]; this.yay(); },

  // ---- çevrimiçi turnuva: ev sahibi tabloyu tutar, oyuncular sonucu bildirir
  async turGir(kod, ev, ayar) {
    const r = await this.bagla(); if (!r) return 'yok'; this.turCik(); let nr; try { nr = await r.join('satranc.' + kod.toLowerCase()); } catch (e) { return 'hata'; } const Tr = this.Tr = { kod, ev, nr, T: null, ayar: ayar || null, L: [], evVar: ev };
    Tr.S = { v: 1, k: this.k, ad: save.ad, puan: save.puan, rol: ev ? 'tev' : 'toy', so: {}, T: ev ? { on: 1, f: ayar.f, dk: ayar.dk, ek: ayar.ek } : null }; try { const e = JSON.parse(sessionStorage.getItem('satranc-tur')); if (e && e.kod === kod) { Tr.S.so = e.so || {}; if (ev && e.T) { Tr.T = e.T; Tr.S.T = e.T; } } } catch (e) { /* yok */ }
    Tr.off = nr.onPeers((c) => { if (this.Tr === Tr) this.turDuy(c.peers); }, () => { if (this.Tr === Tr) { this.Tr = null; UI.bildir('Turnuva bağlantısı kapandı.'); } }); this.turYay(); if (ev && ayar && ayar.acik) this.masa({ kod, ad: save.ad, puan: save.puan, dk: ayar.dk, ek: ayar.ek, t: 1 }); return 'tamam';
  },
  turYay() { const Tr = this.Tr; Tr.nr.presence(Tr.S).catch(() => {}); try { sessionStorage.setItem('satranc-tur', JSON.stringify({ kod: Tr.kod, ev: Tr.ev, ayar: Tr.ayar, so: Tr.S.so, T: Tr.T })); } catch (e) { /* yok */ } },
  turCik() { const Tr = this.Tr; if (!Tr) return; this.Tr = null; this.masa(null); try { Tr.off(); Tr.nr.leave().catch(() => {}); sessionStorage.removeItem('satranc-tur'); } catch (e) { /* zaten kapalı */ } },
  gecerliT(T) { return T && Array.isArray(T.P) && T.P.length > 1 && T.P.length <= 16 && Array.isArray(T.M) && T.M.length < 130 && T.M.every((m) => T.P[m.a] && T.P[m.b] && (m.s === null || /^(1-0|0-1|1\/2-1\/2)$/.test(m.s))) ? { f: T.f === 'lig' ? 'lig' : 'eleme', dk: clamp(+T.dk || 0, 0, 180), ek: clamp(+T.ek | 0, 0, 60), bit: !!T.bit, P: T.P.map((p) => ({ ad: temizAd(p.ad) || 'Oyuncu', t: p.t === 'bot' && botBul(p.bot) ? 'bot' : 'net', bot: p.bot, puan: +p.puan | 0, k: String(p.k || '') })), M: T.M.map((m) => ({ r: m.r | 0, a: m.a | 0, b: m.b | 0, s: m.s, d: m.d | 0 })) } : null; },
  turDuy(peers) {
    const Tr = this.Tr, L = peers.filter((p) => p.kind !== 'agent').map((p) => (p.sameTab ? this.oku({ presence: Tr.S }) : this.oku(p))).filter(Boolean); Tr.L = L.filter((x, i) => (x.rol === 'tev' || x.rol === 'toy') && L.findIndex((y) => y.k === x.k) === i);
    if (Tr.ev) this.turTopla(); else { const e = Tr.L.find((x) => x.rol === 'tev'); Tr.evVar = !!e; if (e && e.T && !e.T.on) { const T = this.gecerliT(e.T); if (T) { const y = JSON.stringify(T); if (y !== Tr.son) { Tr.son = y; const kp = Tr.T && Tr.T.kupa; Tr.T = T; T.kupa = kp; const u = T.bit && !kp; Turnuva.kupa(T); if (u) Kayit.yaz(); } } } else if (e && e.T && e.T.on) Tr.ayar = { f: e.T.f, dk: +e.T.dk || 0, ek: e.T.ek | 0 }; }
    if (UI.sayfa === 'agtur' && UI.ekran === 's-icerik') UI.agTurnuva();
  },
  turTopla() { const Tr = this.Tr, T = Tr.T; if (!T) return; let d = 0; for (const x of Tr.L) for (const a in x.so) { const [i, n] = a.split('.').map(Number), m = T.M[i], s = x.so[a]; if (!m || m.s || m.d !== n || !/^(1-0|0-1|1\/2-1\/2)$/.test(s) || (T.P[m.a].k !== x.k && T.P[m.b].k !== x.k)) continue; Turnuva.yaz(T, i, s); d = 1; } if (d) { Turnuva.kupa(T); Kayit.yaz(); Tr.S.T = T; this.turYay(); } },
  turBasla(botlar) { const Tr = this.Tr, P = Tr.L.slice(0, Tr.ayar.f === 'lig' ? 12 : 16).map((x) => ({ ad: x.ad, t: 'net', puan: x.puan, k: x.k })); for (const b of botlar) if (P.length < (Tr.ayar.f === 'lig' ? 12 : 16)) P.push({ ad: b.kisa || b.ad, t: 'bot', bot: b.id, puan: b.puan }); Tr.T = Turnuva.kur({ f: Tr.ayar.f, P, dk: Tr.ayar.dk, ek: Tr.ayar.ek }); Turnuva.ilerle(Tr.T); Tr.S.T = Tr.T; this.masa(null); this.turYay(); UI.agTurnuva(); },
  async turOyna(i) {
    const Tr = this.Tr, T = Tr.T, m = T.M[i], A = T.P[m.a], B = T.P[m.b], ben = A.k === this.k ? 'w' : 'b', rk = ben === 'w' ? B : A, an = i + '.' + m.d, bit = (s) => { if (this.Tr !== Tr) return; Tr.S.so[an] = s; this.turYay(); if (Tr.ev) this.turTopla(); }, don = () => { this.cik(); UI.agTurnuva(); };
    if (rk.t === 'bot') { Oyun.yeni({ tur: 'bot', ben, bot: { [karsi(ben)]: botBul(rk.bot) }, ad: { [ben]: save.ad, [karsi(ben)]: rk.ad }, dk: T.dk, ek: T.ek, yardim: true, bit, don }); return; }
    const s = await this.gir(Tr.kod + '-' + i + '-' + m.d, ben === 'w' ? 'ev' : 'konuk', { dk: T.dk, ek: T.ek, renk: 'w' }, { tm: 1, bit, don }); if (s !== 'tamam') UI.bildir('Maça bağlanılamadı, tekrar dene.'); else UI.odaBekle(rk.ad);
  },
};
