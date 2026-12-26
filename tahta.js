'use strict';
// 2D tahta. Kareler 0..63 (a8..h1). ters: siyah altta.
const TAS_AD = { p: 'piyon', n: 'at', b: 'fil', r: 'kale', q: 'vezir', k: 'şah' };
const RENKLER = {
  bordo: ['#f1ddc7', '#a14a58', 'Bordo'], ceviz: ['#ecd2a6', '#9a6237', 'Ceviz'], turnuva: ['#ecedd1', '#6f9452', 'Turnuva'], deniz: ['#dde8ee', '#5687a8', 'Deniz'], gri: ['#d9d9dc', '#7d7f88', 'Granit'], gece: ['#a99fc6', '#584a86', 'Gece'],
  yakut: ['#f7d3cd', '#a3203a', 'Yakut'], altin: ['#f7e6b0', '#b8892b', 'Altın'], zumrut: ['#d9efe0', '#1f7a5a', 'Zümrüt'], // Kryze mağazasından alınır
};
const TAKIMLAR = { klasik: ['Klasik', null, null], fildisi: ['Fildişi', ['#fff4dc', '#5a3a22'], ['#5b1f2c', '#2a0a12', '#f3d9c0']], mavi: ['Buz', ['#ffffff', '#24506e'], ['#21425c', '#0b1c2a', '#cfe6f5']], altintas: ['Altın ve gümüş', ['#f5cf5a', '#5a3b08'], ['#5d6672', '#1b2027', '#eef2f6']], elmas: ['Elmas ve ametist', ['#d6f6ff', '#1c6d92'], ['#6a2fb8', '#25084f', '#e6ccff']] };
const OZEL = ['yakut', 'altin', 'zumrut', 'altintas', 'elmas'], acikMi = (k) => !OZEL.includes(k) || save.ozel.includes(k);
// taşın altındaki yazı (ayarlardan kapanır)
function tasSvg(p, takim) { return tasCiz(p, takim); }
function tasCiz(p, takim) {
  let s = TAS_SVG[p]; const T = TAKIMLAR[takim || save.set.takim] || TAKIMLAR.klasik, w = p < 'a'; if (!T[1]) return s;
  if (w) return s.replace(/#fff\b/g, T[1][0]).replace(/#000\b/g, T[1][1]); return s.replace(/#ececec/g, '@').replace(/fill="#000"/g, `fill="${T[2][0]}"`).replace(/#000\b/g, T[2][1]).replace(/@/g, T[2][2]).replace('viewBox="0 0 45 45">', `viewBox="0 0 45 45" fill="${T[2][0]}">`);
}
const tasImg = (p) => 'url("data:image/svg+xml,' + encodeURIComponent(tasSvg(p)) + '")';

const Tahta = {
  el: null, ters: false, b: [], T: {}, tut: null, kilit: false,
  kur(el) {
    this.el = el; el.innerHTML = '<div class="kareler"></div><div class="isik"></div><div class="taslar"></div><svg class="oklar" viewBox="0 0 8 8"></svg><div class="yazi"></div>';
    this.kt = el.children[0]; this.isik = el.children[1]; this.kat = el.children[2]; this.svg = el.children[3]; this.yazi = el.children[4]; this.boya();
    el.addEventListener('pointerdown', (e) => this.bas(e)); el.addEventListener('pointermove', (e) => this.surukle(e)); el.addEventListener('pointerup', (e) => this.birak(e)); el.addEventListener('pointercancel', () => this.vazgec()); el.addEventListener('contextmenu', (e) => e.preventDefault());
  },
  boya() {
    const [a, b] = RENKLER[save.set.renk] || RENKLER.bordo; this.el.style.setProperty('--acik', a); this.el.style.setProperty('--koyu', b); this.el.classList.toggle('koordsuz', !save.set.koord); this.b = []; this.T = {}; this.kat.innerHTML = '';
    let s = ''; for (let i = 0; i < 8; i++) { const h = 'abcdefgh'[this.ters ? 7 - i : i], n = this.ters ? i + 1 : 8 - i; s += `<i class="${i % 2 ? 'ka' : 'kk'}" style="left:${i * 12.5}%;bottom:0;width:12.5%;text-align:right;padding-right:.25em">${h}</i><i class="${i % 2 ? 'kk' : 'ka'}" style="left:0;top:${i * 12.5}%;padding-left:.25em">${n}</i>`; } this.yazi.innerHTML = s;
  },
  xy(k) { const x = k & 7, y = k >> 3; return this.ters ? [7 - x, 7 - y] : [x, y]; },
  kareBul(e) { const r = this.el.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8); if (x < 0 || y < 0 || x > 7 || y > 7) return -1; return this.ters ? 63 - (y * 8 + x) : y * 8 + x; },
  yer(d, k) { const [x, y] = this.xy(k); d.style.transform = `translate(${x * 100}%,${y * 100}%)`; },
  goster(b, hizli) {
    // aynı kalanlar durur; kaybolan taş, aynı türden yeni belirene kayar
    const ani = hizli || !save.set.anim, T = this.T, Y = {}, bos = [], yeni = []; for (let k = 0; k < 64; k++) if (T[k]) { if (T[k].p === b[k]) Y[k] = T[k]; else bos.push([k, T[k]]); } for (let k = 0; k < 64; k++) if (b[k] && !Y[k]) yeni.push(k);
    this.kat.classList.toggle('ani', !!ani);
    for (const k of yeni) {
      let en = -1, ed = 99; bos.forEach(([q, t], i) => { const d = Math.hypot((q & 7) - (k & 7), (q >> 3) - (k >> 3)) + 0.001; if (t.p === b[k] && d < ed) { ed = d; en = i; } });
      if (en < 0 && bos.length) { const w = renk(b[k]); bos.forEach(([q, t], i) => { if (t.p === (w === 'w' ? 'P' : 'p') && Math.abs((q >> 3) - (k >> 3)) === 1 && Math.abs((q & 7) - (k & 7)) < 2 && [0, 7].includes(k >> 3)) en = i; }); }
      let t; if (en >= 0) { t = bos.splice(en, 1)[0][1]; if (t.p !== b[k]) { t.p = b[k]; t.d.style.backgroundImage = tasImg(b[k]); } this.kat.append(t.d); } else { t = { p: b[k], d: document.createElement('div') }; t.d.style.backgroundImage = tasImg(b[k]); this.kat.append(t.d); }
      this.yer(t.d, k); Y[k] = t;
    }
    for (const [, t] of bos) t.d.remove(); this.T = Y; this.b = b.slice();
  },
  cevir(ters) { if (this.ters === ters) return; this.ters = ters; const b = this.b; this.boya(); this.goster(b, true); },
  // I: {son:[f,t], sah:k, sec:k, hedef:[..], on:[f,t], ip:[k]}
  isaret(I) {
    const B = this.b; let s = ''; const kr = (k, c) => { const [x, y] = this.xy(k); s += `<i class="${c}" style="left:${x * 12.5}%;top:${y * 12.5}%"></i>`; };
    if (I.son) I.son.forEach((k) => kr(k, 'son')); if (I.on) I.on.forEach((k) => kr(k, 'on')); if (I.sah >= 0) kr(I.sah, 'sah'); if (I.sec >= 0) kr(I.sec, 'sec'); for (const k of I.ip || []) kr(k, 'ip'); for (const [k, c] of I.not || []) kr(k, c); if (save.set.nokta) for (const k of I.hedef || []) kr(k, B[k] ? 'al' : 'git'); this.isik.innerHTML = s; this.I = I;
  },
  oklar(L) {   // [[f,t,renk]]
    this.svg.innerHTML = (L || []).map(([f, t, c]) => {
      const [a, b] = this.xy(f), [x, y] = this.xy(t); c = c || '#2fb98a'; if (f === t) return `<circle cx="${a + 0.5}" cy="${b + 0.5}" r=".43" fill="none" stroke="${c}" stroke-width=".08" opacity=".9"/>`;
      const dx = x - a, dy = y - b, u = Math.hypot(dx, dy), ux = dx / u, uy = dy / u, X = x + 0.5 - ux * 0.12, Y = y + 0.5 - uy * 0.12, A = X - ux * 0.36, B = Y - uy * 0.36; return `<g fill="${c}" stroke="${c}" opacity=".85"><line x1="${a + 0.5 + ux * 0.32}" y1="${b + 0.5 + uy * 0.32}" x2="${A}" y2="${B}" stroke-width=".16"/><path stroke="none" d="M${X} ${Y}L${A - uy * 0.23} ${B + ux * 0.23}L${A + uy * 0.23} ${B - ux * 0.23}z"/></g>`;
    }).join('');
  },
  bas(e) {
    const k = this.kareBul(e); if (k < 0) return; if (e.button === 2) { this.sag = k; return; } if (e.button) return; if (this.cizim) { this.cizim = null; this.oklar(UI.okL || []); } e.preventDefault(); try { this.el.setPointerCapture(e.pointerId); } catch (x) { /* yok */ }
    const tutulur = Oyun.basla(k); if (tutulur && this.T[k]) this.tut = { k, d: this.T[k].d, x: e.clientX, y: e.clientY, kay: false };
  },
  surukle(e) {
    const t = this.tut; if (!t) return; if (!t.kay && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 5) return; if (!t.kay) { t.kay = true; t.d.classList.add('tut'); this.kat.append(t.d); }
    const r = this.el.getBoundingClientRect(), q = r.width / 8, X = clamp(e.clientX - r.left, 0, r.width) - q / 2, Y = clamp(e.clientY - r.top, 0, r.height) - q / 2; t.d.style.transform = `translate(${X}px,${Y}px)`; const k = this.kareBul(e); if (k !== t.uz) { t.uz = k; const u = this.isik.querySelector('.uz'); if (u) u.remove(); if (k >= 0) { const [x, y] = this.xy(k), i = document.createElement('i'); i.className = 'uz'; i.style.left = x * 12.5 + '%'; i.style.top = y * 12.5 + '%'; this.isik.append(i); } }
  },
  birak(e) {
    if (e.button === 2 && this.sag != null) { const k = this.kareBul(e), a = [this.sag, k]; this.sag = null; if (k < 0) return; const C = this.cizim || (this.cizim = []), i = C.findIndex((q) => q[0] === a[0] && q[1] === a[1]); if (i >= 0) C.splice(i, 1); else C.push([a[0], a[1], '#e8912d']); this.oklar([...(UI.okL || []), ...C]); return; }
    const t = this.tut; this.tut = null; if (!t) return; const u = this.isik.querySelector('.uz'); if (u) u.remove(); if (!t.kay) return; t.d.classList.remove('tut'); const k = this.kareBul(e); this.kat.classList.add('ani'); if (k < 0 || k === t.k || !Oyun.birak(t.k, k)) { if (this.T[t.k] === t.d || (this.T[t.k] && this.T[t.k].d === t.d)) this.yer(t.d, t.k); }
  },
  vazgec() { const t = this.tut; this.tut = null; if (t && t.kay) { t.d.classList.remove('tut'); this.yer(t.d, t.k); } },
};
