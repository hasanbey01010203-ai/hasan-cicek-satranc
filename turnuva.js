'use strict';
// Turnuva: lig (herkes herkesle) ya da eleme. T = {f, P: [{ad, t: 'ben'|'insan'|'bot'|'net', bot, puan, k}], M: [{r, a, b, s, d}], dk, ek}
const Turnuva = {
  lig(n) { const A = [...Array(n).keys()]; if (n % 2) A.push(-1); const M = [], k = A.length; for (let r = 0; r < k - 1; r++) { for (let i = 0; i < k / 2; i++) { let a = A[i], b = A[k - 1 - i]; if (a < 0 || b < 0) continue; if (i ? i % 2 : r % 2) [a, b] = [b, a]; M.push({ r, a, b, s: null, d: 0 }); } A.splice(1, 0, A.pop()); } return M; },
  kur(q) { const P = q.P.slice(); for (let i = P.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; } const T = { id: Date.now(), f: q.f, P, dk: q.dk, ek: q.ek, bit: false }; if (q.f === 'lig') T.M = this.lig(P.length); else { T.M = []; for (let i = 0; i < P.length; i += 2) T.M.push({ r: 0, a: i, b: i + 1, s: null, d: 0 }); } return T; },
  tur(T) { const L = T.M.filter((m) => !m.s); return L.length ? Math.min(...L.map((m) => m.r)) : -1; },
  // sonucu yaz; elemede beraberlik: renkler değişir, yeniden oynanır
  yaz(T, i, s) { const m = T.M[i]; if (!m || m.s || T.bit) return; if (T.f === 'eleme' && s === '1/2-1/2') { const B = (p) => T.P[p].t === 'bot'; if (B(m.a) && B(m.b)) s = Math.random() < beklenen(T.P[m.a].puan, T.P[m.b].puan) ? '1-0' : '0-1'; else { [m.a, m.b] = [m.b, m.a]; m.d++; return; } } m.s = s; this.ilerle(T); },
  sahte(T, m) { const e = beklenen(T.P[m.a].puan + 30, T.P[m.b].puan), ber = Math.min(e, 1 - e) * 0.75, r = Math.random(); return r < e - ber / 2 ? '1-0' : r < e + ber / 2 ? '1/2-1/2' : '0-1'; },
  ilerle(T) {   // insan maçı kalmayan turlardaki bot maçlarını oynatır, yeni tur kurar
    for (let g = 0; g < 99; g++) {
      const r = this.tur(T); if (r < 0) { if (T.f === 'eleme') { const L = T.M.filter((m) => m.r === Math.max(...T.M.map((q) => q.r))); if (L.length > 1) { const K = L.map((m) => (m.s === '1-0' ? m.a : m.b)); for (let i = 0; i < K.length; i += 2) T.M.push({ r: L[0].r + 1, a: i % 4 ? K[i + 1] : K[i], b: i % 4 ? K[i] : K[i + 1], s: null, d: 0 }); continue; } } T.bit = true; return; }
      const L = T.M.filter((m) => m.r === r && !m.s); if (L.some((m) => T.P[m.a].t !== 'bot' || T.P[m.b].t !== 'bot')) return; for (const m of L) { let s = this.sahte(T, m); if (T.f === 'eleme' && s === '1/2-1/2') s = Math.random() < beklenen(T.P[m.a].puan, T.P[m.b].puan) ? '1-0' : '0-1'; m.s = s; }
    }
  },
  tablo(T) { const X = T.P.map((p, i) => ({ i, p, n: 0, o: 0, g: 0, sb: 0 })), S = { '1-0': [1, 0], '0-1': [0, 1], '1/2-1/2': [0.5, 0.5] }; for (const m of T.M) if (m.s) { const [a, b] = S[m.s]; X[m.a].n += a; X[m.b].n += b; X[m.a].o++; X[m.b].o++; if (a === 1) X[m.a].g++; if (b === 1) X[m.b].g++; } for (const m of T.M) if (m.s) { const [a, b] = S[m.s]; X[m.a].sb += a * X[m.b].n; X[m.b].sb += b * X[m.a].n; } return X.sort((a, b) => b.n - a.n || b.sb - a.sb || b.g - a.g || b.p.puan - a.p.puan); },
  sampiyon(T) { if (!T.bit) return -1; if (T.f === 'lig') return this.tablo(T)[0].i; const m = T.M[T.M.length - 1]; return m.s === '1-0' ? m.a : m.b; },
  turAdi(T, r) { if (T.f === 'lig') return r + 1 + '. tur'; const n = T.M.filter((m) => m.r === r).length; return n === 1 ? 'Final' : n === 2 ? 'Yarı final' : n === 4 ? 'Çeyrek final' : 'Son ' + n * 2; },
  // ---- bu cihazdaki turnuva
  basla(q) { save.turnuva = this.kur(q); this.ilerle(save.turnuva); Kayit.yaz(); this.goster(); },
  oyna(i, izle) {
    const T = save.turnuva, m = T.M[i]; if (!m || m.s) return; const A = T.P[m.a], B = T.P[m.b], bot = { w: A.t === 'bot' ? botBul(A.bot) : null, b: B.t === 'bot' ? botBul(B.bot) : null }, ben = bot.w && bot.b ? null : bot.w ? 'b' : bot.b ? 'w' : 'iki';
    Oyun.yeni({ tur: ben === 'iki' ? 'iki' : ben ? 'bot' : 'izle', ben, bot, ad: { w: A.ad, b: B.ad }, dk: T.dk, ek: T.ek, yardim: true, don: () => this.goster(), bit: (s) => { this.yaz(T, i, s); this.kupa(T); Kayit.yaz(); } });
  },
  kupa(T) { if (!T.bit || T.kupa) return; T.kupa = 1; const p = T.P[this.sampiyon(T)]; if (p.t === 'ben' || (p.t === 'net' && p.k === Ag.k)) { save.kupa.unshift({ t: Date.now(), f: T.f, n: T.P.length, r: Math.max(...T.P.filter((q) => q !== p).map((q) => q.puan)) }); save.kupa.length = Math.min(save.kupa.length, 30); } },
  goster() { const T = save.turnuva; if (!T) { UI.turnuvaKur(); return; } UI.turnuva(T, (i) => T.P[i].t === 'ben', { oyna: (i) => this.oyna(i), sil: async () => { if (T.bit || await UI.sor('Turnuva silinsin mi?', 'Bütün sonuçlar gider, yeni turnuva kurarsın.', 'Sil')) { save.turnuva = null; Kayit.yaz(); UI.turnuvaKur(); } } }); },
};
