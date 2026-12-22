'use strict';
// Satranç kuralları. Kare 0 = a8, 63 = h1. Beyaz taş büyük harf, siyah küçük harf, boş ''.
const BASLA = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const kareAd = (i) => 'abcdefgh'[i & 7] + (8 - (i >> 3)), kareNo = (s) => 'abcdefgh'.indexOf(s[0]) + (8 - +s[1]) * 8;
const renk = (p) => (p ? (p < 'a' ? 'w' : 'b') : ''), karsi = (c) => (c === 'w' ? 'b' : 'w');
const YON = { n: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]], b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
YON.q = YON.k = [...YON.b, ...YON.r];

class Satranc {
  constructor(fen) { this.yukle(fen || BASLA); }
  yukle(fen) {
    const [b, t, r, e, h, n] = fen.trim().split(/\s+/); this.b = [];
    for (const c of b.replace(/\//g, '')) if (c > '0' && c < '9') for (let i = 0; i < +c; i++) this.b.push(''); else this.b.push(c);
    this.t = t || 'w'; this.r = (r || '-').replace('-', ''); this.ep = e && e !== '-' ? kareNo(e) : -1; this.h = +h || 0; this.n = +n || 1; this.gec = []; this.ilk = fen; this.tek = [this.anahtar()];
    return this;
  }
  static gecerli(fen) {
    const p = String(fen).trim().split(/\s+/), s = (p[0] || '').split('/'); if (s.length !== 8 || !/^[wb]$/.test(p[1] || '')) return 'FEN yazısı eksik ya da hatalı';
    if (!/^(-|[KQkq]{1,4})$/.test(p[2] || '-') || !/^(-|[a-h][36])$/.test(p[3] || '-')) return 'FEN yazısının rok ya da geçerken alma kısmı hatalı';
    for (const q of s) { let k = 0; for (const c of q) { if (/[1-8]/.test(c)) k += +c; else if (/[pnbrqkPNBRQK]/.test(c)) k++; else return 'Bilinmeyen taş: ' + c; } if (k !== 8) return 'Her sırada 8 kare olmalı'; }
    if ((p[0].match(/K/g) || []).length !== 1 || (p[0].match(/k/g) || []).length !== 1) return 'Her renkten tek şah olmalı'; if (/[pP]/.test(s[0] + s[7])) return 'Piyon ilk ya da son sırada duramaz';
    const o = new Satranc(p.join(' ')); for (const [c, k, e, f] of [['K', 60, 63, 'R'], ['Q', 60, 56, 'R'], ['k', 4, 7, 'r'], ['q', 4, 0, 'r']]) if (o.r.includes(c) && (o.b[k] !== (c < 'a' ? 'K' : 'k') || o.b[e] !== f)) return 'Rok hakkı var ama şah ya da kale yerinde değil';
    if (o.ep >= 0) { const d = o.t === 'w' ? 8 : -8; if ((o.ep >> 3) !== (o.t === 'w' ? 2 : 5) || o.b[o.ep] || o.b[o.ep + d] !== (o.t === 'w' ? 'p' : 'P')) return 'Geçerken alma karesi hatalı'; }
    return o.tehdit(o.sah(karsi(o.t)), o.t) ? 'Sırası gelmeyen taraf şah altında olamaz' : '';
  }
  fen() {
    let s = ''; for (let y = 0; y < 8; y++) { let k = 0; for (let x = 0; x < 8; x++) { const p = this.b[y * 8 + x]; if (p) { if (k) s += k; k = 0; s += p; } else k++; } if (k) s += k; if (y < 7) s += '/'; }
    return `${s} ${this.t} ${this.r || '-'} ${this.ep >= 0 ? kareAd(this.ep) : '-'} ${this.h} ${this.n}`;
  }
  // tekrar sayımı: geçerken alma yalnız gerçekten yapılabiliyorsa konumu değiştirir
  anahtar() { let e = ''; if (this.ep >= 0 && this.hamleler().some((m) => m.ep)) e = this.ep; return this.b.map((p) => p || '.').join('') + this.t + this.r + e; }
  sah(c) { return this.b.indexOf(c === 'w' ? 'K' : 'k'); }
  tehdit(k, c) {   // k karesine c rengi vuruyor mu
    const x = k & 7, y = k >> 3, B = this.b, w = c === 'w', at = (X, Y) => (X < 0 || X > 7 || Y < 0 || Y > 7 ? '' : B[Y * 8 + X]), T = (q) => (w ? q.toUpperCase() : q), dy = w ? 1 : -1;
    if (at(x - 1, y + dy) === T('p') || at(x + 1, y + dy) === T('p')) return true;
    for (const [a, b] of YON.n) if (at(x + a, y + b) === T('n')) return true; for (const [a, b] of YON.k) if (at(x + a, y + b) === T('k')) return true;
    for (const [tur, L] of [['b', YON.b], ['r', YON.r]]) for (const [a, b] of L) { let X = x + a, Y = y + b; while (X >= 0 && X < 8 && Y >= 0 && Y < 8) { const p = B[Y * 8 + X]; if (p) { if (p === T(tur) || p === T('q')) return true; break; } X += a; Y += b; } }
    return false;
  }
  sahta() { return this.tehdit(this.sah(this.t), karsi(this.t)); }
  hamleler(kare) {
    const L = [], B = this.b, c = this.t, w = c === 'w', put = (f, t, o) => L.push(Object.assign({ f, t, p: B[f], x: B[t] }, o));
    for (let f = 0; f < 64; f++) {
      if (renk(B[f]) !== c || (kare != null && f !== kare)) continue; const x = f & 7, y = f >> 3, u = B[f].toLowerCase();
      if (u === 'p') {
        const d = w ? -1 : 1, son = w ? 0 : 7, ek = (t, o) => { if ((t >> 3) === son) for (const q of 'qrbn') put(f, t, Object.assign({ y: q }, o)); else put(f, t, o); };
        if (!B[f + d * 8]) { ek(f + d * 8); if (y === (w ? 6 : 1) && !B[f + d * 16]) put(f, f + d * 16, { iki: 1 }); }
        for (const a of [-1, 1]) if (x + a >= 0 && x + a < 8) { const t = f + d * 8 + a; if (B[t] && renk(B[t]) !== c) ek(t); else if (t === this.ep) put(f, t, { ep: 1, x: w ? 'p' : 'P' }); }
      } else {
        const kay = u === 'b' || u === 'r' || u === 'q';
        for (const [a, b] of YON[u]) { let X = x + a, Y = y + b; while (X >= 0 && X < 8 && Y >= 0 && Y < 8) { const t = Y * 8 + X; if (!B[t]) put(f, t); else { if (renk(B[t]) !== c) put(f, t); break; } if (!kay) break; X += a; Y += b; } }
        if (u === 'k' && f === (w ? 60 : 4) && !this.tehdit(f, karsi(c))) {
          if (this.r.includes(w ? 'K' : 'k') && !B[f + 1] && !B[f + 2] && !this.tehdit(f + 1, karsi(c))) put(f, f + 2, { rok: 1 });
          if (this.r.includes(w ? 'Q' : 'q') && !B[f - 1] && !B[f - 2] && !B[f - 3] && !this.tehdit(f - 1, karsi(c))) put(f, f - 2, { rok: -1 });
        }
      }
    }
    return L.filter((m) => { const g = this.koy(m), k = !this.tehdit(this.sah(c), karsi(c)); this.kaldir(m, g); return k; });
  }
  koy(m) { const B = this.b, w = this.t === 'w'; B[m.t] = m.y ? (w ? m.y.toUpperCase() : m.y) : m.p; B[m.f] = ''; if (m.ep) B[m.t + (w ? 8 : -8)] = ''; if (m.rok) { const a = m.rok > 0 ? m.f + 3 : m.f - 4, b = m.f + m.rok; B[b] = B[a]; B[a] = ''; } }
  kaldir(m) { const B = this.b, w = this.t === 'w'; B[m.f] = m.p; B[m.t] = m.ep ? '' : m.x; if (m.ep) B[m.t + (w ? 8 : -8)] = m.x; if (m.rok) { const a = m.rok > 0 ? m.f + 3 : m.f - 4, b = m.f + m.rok; B[a] = B[b]; B[b] = ''; } }
  oyna(m) {   // m: hamle nesnesi, 'e2e4' ya da SAN
    if (typeof m === 'string') m = this.bul(m); if (!m) return null; const s = this.san(m), g = { m, r: this.r, ep: this.ep, h: this.h, n: this.n };
    this.koy(m); for (const [k, h] of [[60, 'KQ'], [4, 'kq'], [63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.f === k || m.t === k) for (const q of h) this.r = this.r.replace(q, '');
    this.ep = m.iki ? (m.f + m.t) / 2 : -1; this.h = m.x || m.p.toLowerCase() === 'p' ? 0 : this.h + 1; if (this.t === 'b') this.n++; this.t = karsi(this.t);
    const L = this.hamleler(); g.san = s + (this.sahta() ? (L.length ? '+' : '#') : ''); g.uci = kareAd(m.f) + kareAd(m.t) + (m.y || ''); this.gec.push(g); this.tek.push(this.anahtar()); return g;
  }
  geri() { const g = this.gec.pop(); if (!g) return null; this.tek.pop(); this.t = karsi(this.t); this.kaldir(g.m); this.r = g.r; this.ep = g.ep; this.h = g.h; this.n = g.n; return g; }
  bul(s) {
    const L = this.hamleler(); const u = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(s); if (u) return L.find((m) => m.f === kareNo(u[1]) && m.t === kareNo(u[2]) && (m.y || '') === (u[3] || '')) || null;
    const d = s.replace(/[+#!?]+/g, '').replace(/0/g, 'O').replace(/e\.p\.?$/, ''); return L.find((m) => this.san(m, L) === d) || L.find((m) => this.san(m, L).replace(/[x=]/g, '') === d.replace(/[x=]/g, '')) || null;
  }
  san(m, L) {
    if (m.rok) return m.rok > 0 ? 'O-O' : 'O-O-O'; const u = m.p.toUpperCase(); if (u === 'P') return (m.x ? kareAd(m.f)[0] + 'x' : '') + kareAd(m.t) + (m.y ? '=' + m.y.toUpperCase() : '');
    const E = (L || this.hamleler()).filter((q) => q.p === m.p && q.t === m.t && q.f !== m.f); let a = ''; if (E.length) a = !E.some((q) => (q.f & 7) === (m.f & 7)) ? kareAd(m.f)[0] : !E.some((q) => (q.f >> 3) === (m.f >> 3)) ? kareAd(m.f)[1] : kareAd(m.f);
    return u + a + (m.x ? 'x' : '') + kareAd(m.t);
  }
  yetersiz(c) {   // iki tarafın da (c verilirse yalnız c'nin) mat edecek taşı yok mu
    const P = []; this.b.forEach((p, i) => { if (p && p.toLowerCase() !== 'k' && (!c || renk(p) === c)) P.push([p.toLowerCase(), (i + (i >> 3)) & 1]); });
    if (!P.length) return true; if (c) return false; if (P.length === 1) return 'nb'.includes(P[0][0]); return P.every((q) => q[0] === 'b' && q[1] === P[0][1]);
  }
  tekrar() { const k = this.tek[this.tek.length - 1]; return this.tek.filter((q) => q === k).length; }
  durum() {   // null: oyun sürüyor. Yoksa {s:'1-0'|'0-1'|'1/2-1/2', n: sebep}
    if (!this.hamleler().length) return this.sahta() ? { s: this.t === 'w' ? '0-1' : '1-0', n: 'mat' } : { s: '1/2-1/2', n: 'pat' };
    if (this.yetersiz()) return { s: '1/2-1/2', n: 'yetersiz' }; if (this.tekrar() >= 3) return { s: '1/2-1/2', n: 'tekrar' }; if (this.h >= 100) return { s: '1/2-1/2', n: 'elli' }; return null;
  }
  uciler() { return this.gec.map((g) => g.uci); }
  konum() { return 'position ' + (this.ilk === BASLA ? 'startpos' : 'fen ' + this.ilk) + (this.gec.length ? ' moves ' + this.uciler().join(' ') : ''); }
  pgn(et) {
    const T = Object.assign({ Event: 'Hasan Çiçek\'in Satrancı', Site: '?', Date: '????.??.??', Round: '-', White: '?', Black: '?', Result: '*' }, et); if (this.ilk !== BASLA) { T.SetUp = '1'; T.FEN = this.ilk; }
    const f = this.ilk.split(' '); let n = +f[5] || 1, w = f[1] !== 'b', s = ''; this.gec.forEach((g, i) => { s += w ? n + '. ' : i ? '' : n + '... '; s += g.san + ' '; if (!w) n++; w = !w; });
    return Object.entries(T).map(([k, v]) => `[${k} "${String(v).replace(/["\\]/g, '')}"]`).join('\n') + '\n\n' + s + T.Result;
  }
  static pgnOku(t) {
    const F = /\[FEN "([^"]+)"\]/i.exec(t), T = {}; t.replace(/\[(\w+)\s+"([^"]*)"\]/g, (q, k, v) => { T[k] = v; return ''; }); if (F && Satranc.gecerli(F[1])) return { hata: Satranc.gecerli(F[1]) };
    const o = new Satranc(F ? F[1] : BASLA); let g = t.replace(/^\s*\[[^\n]*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').replace(/;[^\n]*/g, ' ').replace(/\$\d+/g, ' '); while (/\([^()]*\)/.test(g)) g = g.replace(/\([^()]*\)/g, ' ');
    for (const s of g.replace(/\d+\.(\.\.)?/g, ' ').split(/\s+/)) { if (!s || /^(1-0|0-1|1\/2-1\/2|\*|\.+)$/.test(s)) continue; if (!o.oyna(s)) return { hata: 'Anlaşılmayan hamle: ' + s.slice(0, 12) }; }
    return { o, T };
  }
}
if (typeof module !== 'undefined') module.exports = { Satranc, BASLA, kareAd, kareNo, renk, karsi };
