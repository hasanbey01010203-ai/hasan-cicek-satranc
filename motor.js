'use strict';
// Stockfish 19 (tarayıcı işçisi). İstekler sıraya girer; tür verilirse o türdeki eskiler iptal olur.
const Motor = {
  w: null, hazir: null, kip: '', kuyruk: [], is: null, ay: {}, yuzde: 0, dinle: [],
  haber(t) { for (const f of this.dinle) f(t); },
  ac() {
    if (this.hazir) return this.hazir; const dene = (yap, sn) => new Promise((ok, no) => {
      let w; try { w = yap(); } catch (e) { return no(e); } const s = setTimeout(() => { w.terminate(); no(new Error('süre')); }, sn * 1000);
      w.onerror = (e) => { clearTimeout(s); w.terminate(); no(new Error(e.message || 'işçi')); }; w.onmessage = (e) => { if (String(e.data).trim() === 'uciok') { clearTimeout(s); ok(w); } }; w.postMessage('uci');
    });
    const u = (p) => new URL(p, document.baseURI).href;
    this.hazir = (async () => {
      const Y = [['wasm', () => new Worker(u('kaynak/stockfish.js') + '#' + encodeURIComponent(u('kaynak/stockfish.wasm'))), 25],
        ['wasm-blob', null, 25], ['js', () => new Worker(u('kaynak/stockfish-asm.js')), 40]];
      // sayfa wasm çalıştıramıyorsa bekletmeden yedeğe geç
      let wasm = true; try { await WebAssembly.compile(new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0])); } catch (e) { wasm = false; }
      for (const [ad, yap, sn] of Y) {
        if (!wasm && ad !== 'js') continue;
        try {
          let f = yap; if (!f) { const [a, b] = await Promise.all([fetch('kaynak/stockfish.js').then((r) => (r.ok ? r.blob() : Promise.reject(r.status))), fetch('kaynak/stockfish.wasm').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))]); const J = URL.createObjectURL(new Blob([a], { type: 'text/javascript' })), W = URL.createObjectURL(new Blob([b], { type: 'application/wasm' })); f = () => new Worker(J + '#' + encodeURIComponent(W)); }
          this.w = await dene(f, sn); this.kip = ad; break;
        } catch (e) { console.warn('motor', ad, e && e.message || e); }
      }
      if (!this.w) { this.haber('yok'); throw new Error('Motor açılamadı'); }
      this.w.onmessage = (e) => this.satir(String(e.data)); this.w.onerror = () => { const i = this.is; this.is = null; this.w = null; this.hazir = null; this.ay = {}; if (i) i.ok(null); }; this.w.postMessage('setoption name Hash value 32'); this.haber('hazir'); this.sur(); return this;
    })(); this.hazir.catch(() => { this.hazir = null; for (const i of this.kuyruk.splice(0)) i.ok(null); }); return this.hazir;
  },
  satir(l) {
    const i = this.is; if (!i) return;
    if (l.startsWith('bestmove')) { this.is = null; const L = i.L.filter(Boolean); i.ok(i.iptal ? null : { en: l.split(/\s+/)[1], L }); this.sur(); return; }
    const m = / depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+)( upperbound| lowerbound)?.* pv (.+)/.exec(l); if (!m || m[5]) return; const v = +m[4], pv = m[6].trim().split(' ');
    i.L[m[2] - 1] = { u: pv[0], cp: m[3] === 'cp' ? v : v > 0 ? 10000 - v * 10 : -10000 - v * 10, mat: m[3] === 'mate' ? v : null, pv, d: +m[1] }; if (i.bilgi && !i.iptal) i.bilgi(i.L);
  },
  // {konum, git: 'depth 12', ay: {MultiPV: 1}, tur, bilgi}; sonuç {en, L} ya da null (iptal)
  sor(q) { if (q.tur) this.iptal(q.tur); return new Promise((ok) => { const i = Object.assign({ L: [], ok }, q); if (q.acil) this.kuyruk.unshift(i); else this.kuyruk.push(i); this.ac().then(() => this.sur(), () => ok(null)); }); },
  iptal(tur) { this.kuyruk = this.kuyruk.filter((i) => { if (!tur || i.tur === tur) { i.ok(null); return false; } return true; }); if (this.is && (!tur || this.is.tur === tur) && !this.is.iptal) { this.is.iptal = 1; this.w.postMessage('stop'); } },
  sur() { if (this.is || !this.w || !this.kuyruk.length) return; const i = this.is = this.kuyruk.shift(), A = Object.assign({ MultiPV: 1, UCI_LimitStrength: false }, i.ay); for (const k in A) if (this.ay[k] !== A[k]) { this.w.postMessage(`setoption name ${k} value ${A[k]}`); this.ay[k] = A[k]; } this.w.postMessage(i.konum); this.w.postMessage('go ' + i.git); },
  yeni() { if (this.w && !this.is) this.w.postMessage('ucinewgame'); },
};

// Botun hamlesi. o: Satranc, b: bot, kalan: saatte kalan ms (ya da null)
async function botHamle(o, b, kalan) {
  const san = o.gec.map((g) => g.san), bas = performance.now(), hiz = kalan == null ? 1 : Math.min(1, kalan / 60000); let u = null;
  if (o.ilk === BASLA && san.length < (b.puan < 700 ? 2 : b.puan < 1300 ? 6 : 14) && Math.random() < (b.puan < 700 ? 0.5 : 0.94)) { const K = Object.entries(kitap(san, b.ozel)); if (K.length) { let t = Math.random() * K.reduce((a, x) => a + x[1], 0); for (const [k, w] of K) if ((t -= w) <= 0) { u = o.bul(k); break; } if (u) u = kareAd(u.f) + kareAd(u.t) + (u.y || ''); } }
  if (!u) {
    const H = o.hamleler().map((m) => kareAd(m.f) + kareAd(m.t) + (m.y || '')); if (H.length === 1) u = H[0];
    else if (b.z) { const r = await Motor.sor({ konum: o.konum(), git: 'depth ' + b.z.d, ay: { MultiPV: Math.min(H.length, 40) }, tur: 'bot', acil: 1 }); if (!r) return null; u = botSec(b.z, r.L, H); }
    else { const ms = Math.round(Math.max(60, Math.min(b.tam ? 2000 : b.ozel ? 1500 : 900, kalan == null ? 1e9 : kalan / 28))), r = await Motor.sor({ konum: o.konum(), git: 'movetime ' + ms, ay: b.tam ? {} : { UCI_LimitStrength: true, UCI_Elo: b.u }, tur: 'bot', acil: 1 }); if (!r) return null; u = r.en; Motor.sonCp = r.L[0] ? r.L[0].cp : null; }
  }
  const bek = (350 + Math.random() * (san.length < 8 ? 300 : 900)) * hiz - (performance.now() - bas); if (bek > 0) await new Promise((r) => setTimeout(r, bek)); return u;
}
