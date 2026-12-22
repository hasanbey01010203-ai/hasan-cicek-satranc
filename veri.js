'use strict';
// Botlar. Zayıf seviyeler: {d: derinlik, T: hata payı (centipiyon), r: rastgele hamle olasılığı}. Güçlüler: Stockfish'in kendi puan ayarı (u).
const BOTLAR = [
  { id: 'yumurta', ad: 'Yumurta', puan: 150, g: 0, tas: 'p', soz: 'Taşların nasıl gittiğini yeni öğrendi. Çoğu hamlesi rastgele.', z: { d: 1, T: 420, r: 0.55 } },
  { id: 'civciv', ad: 'Civciv', puan: 300, g: 0, tas: 'p', soz: 'Bazen taş yer, bazen taşını unutur.', z: { d: 1, T: 330, r: 0.4 } },
  { id: 'cirak', ad: 'Çırak', puan: 450, g: 0, tas: 'p', soz: 'Bedava taşı görür ama tuzağı görmez.', z: { d: 1, T: 260, r: 0.29 } },
  { id: 'teneffus', ad: 'Teneffüsçü', puan: 600, g: 0, tas: 'p', soz: 'Okul bahçesinde hızlı hızlı oynar.', z: { d: 1, T: 205, r: 0.21 } },
  { id: 'mahalle', ad: 'Mahalle abisi', puan: 750, g: 1, tas: 'n', soz: 'Veziri erken çıkarır, çoban matını dener.', z: { d: 1, T: 165, r: 0.15 } },
  { id: 'kahve', ad: 'Kahvehane ustası', puan: 900, g: 1, tas: 'n', soz: 'Yılların tecrübesi, ama arada dalar gider.', z: { d: 2, T: 140, r: 0.105 } },
  { id: 'park', ad: 'Parktaki amca', puan: 1050, g: 1, tas: 'n', soz: 'Basit taktikleri kaçırmaz.', z: { d: 2, T: 118, r: 0.08 } },
  { id: 'okul', ad: 'Okul birincisi', puan: 1200, g: 1, tas: 'n', soz: 'Açılışları ezberlemiş, sağlam oynar.', z: { d: 3, T: 95, r: 0.05 } },
  { id: 'kulup', ad: 'Kulüp oyuncusu', puan: 1350, g: 2, tas: 'b', soz: 'Haftada üç gün kulüpte. Hatanı cezalandırır.', u: 1350 },
  { id: 'ilce', ad: 'İlçe şampiyonu', puan: 1500, g: 2, tas: 'b', soz: 'Planı var ve o plana sadık.', u: 1500 },
  { id: 'il', ad: 'İl şampiyonu', puan: 1650, g: 2, tas: 'b', soz: 'Oyun sonlarında seni sıkıştırır.', u: 1650 },
  { id: 'saldirgan', ad: 'Saldırgan', puan: 1800, g: 2, tas: 'b', soz: 'Şahına doğru koşar, durmaz.', u: 1800 },
  { id: 'aday', ad: 'Usta adayı', puan: 2000, g: 3, tas: 'r', soz: 'Kulüplerin korkulu rüyası.', u: 2000 },
  { id: 'milli', ad: 'Milli takım', puan: 2150, g: 3, tas: 'r', soz: 'Küçük üstünlüğü büyütmeyi bilir.', u: 2150 },
  { id: 'fide', ad: 'FIDE ustası', puan: 2300, g: 3, tas: 'r', soz: 'Tek bir zayıf kare ona yeter.', u: 2300 },
  { id: 'uluslararasi', ad: 'Uluslararası usta', puan: 2450, g: 3, tas: 'r', soz: 'Hesabı derin, sabrı uzun.', u: 2450 },
  { id: 'buyukusta', ad: 'Büyükusta', puan: 2600, g: 4, tas: 'q', soz: 'Satrancın en yüksek unvanı.', u: 2600 },
  { id: 'super', ad: 'Süper büyükusta', puan: 2750, g: 4, tas: 'q', soz: 'Dünyanın ilk 20\'si ayarında.', u: 2750 },
  { id: 'magnus', ad: 'Magnus Carlsen modu', kisa: 'Magnus modu', puan: 2882, g: 5, tas: 'k', soz: 'Carlsen\'in en yüksek puanına ayarlı. Onun oynadığı açılışlarla başlar, eşit oyunu bırakmaz.', u: 2882, ozel: 1 },
  { id: 'canavar', ad: 'Canavar', puan: 3190, g: 5, tas: 'k', soz: 'Hiçbir insan bu seviyeye çıkamadı.', u: 3190 },
  { id: 'stockfish', ad: 'Stockfish tam güç', kisa: 'Stockfish', puan: 3400, g: 5, tas: 'k', soz: 'Motorun bütün gücü, sınırsız. Berabere bile mucize.', tam: 1 },
];
const GRUPLAR = ['Yeni başlayan', 'Kolay', 'Orta', 'Zor', 'Çok zor', 'Efsane'];
const botBul = (id) => BOTLAR.find((b) => b.id === id);

// Motor satırlarından hamle seç: L = [{u: 'e2e4', cp}], en iyisi başta. H = bütün kurallı hamleler.
function botSec(z, L, H, rnd = Math.random) {
  if (rnd() < z.r || !L.length) return H[Math.floor(rnd() * H.length)]; const en = L[0].cp, W = L.map((l) => Math.exp((l.cp - en) / z.T)); let t = rnd() * W.reduce((a, b) => a + b, 0);
  for (let i = 0; i < L.length; i++) if ((t -= W[i]) <= 0) return L[i].u; return L[0].u;
}

// Açılışlar: ad | hamleler. Bot kitabı da buradan. * : Magnus modunun repertuvarı
const ACILISLAR = `
Kral piyonu açılışı|e4
Vezir piyonu açılışı|d4
İngiliz açılışı|c4
Reti açılışı|Nf3
Larsen açılışı|b3
Bird açılışı|f4
Grob saldırısı|g4
Orangutan açılışı|b4
Açık oyun|e4 e5
Şah atı açılışı|e4 e5 Nf3
Şah atı açılışı, normal savunma|e4 e5 Nf3 Nc6
Vezirin erken çıkışı|e4 e5 Qh5
Viyana oyunu|e4 e5 Nc3
Viyana gambiti|e4 e5 Nc3 Nf6 f4
Fil açılışı|e4 e5 Bc4
Şah gambiti|e4 e5 f4
Şah gambiti, kabul|e4 e5 f4 exf4
Şah gambiti, Falkbeer karşı gambiti|e4 e5 f4 d5
Merkez oyunu|e4 e5 d4 exd4 Qxd4
Danimarka gambiti|e4 e5 d4 exd4 c3
Philidor savunması|e4 e5 Nf3 d6
*Petrov savunması|e4 e5 Nf3 Nf6
Petrov savunması, klasik|e4 e5 Nf3 Nf6 Nxe5 d6 Nf3 Nxe4 d4 d5 Bd3
Letonya gambiti|e4 e5 Nf3 f5
İtalyan oyunu|e4 e5 Nf3 Nc6 Bc4
*Giuoco Piano|e4 e5 Nf3 Nc6 Bc4 Bc5
*Giuoco Pianissimo|e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3
Evans gambiti|e4 e5 Nf3 Nc6 Bc4 Bc5 b4
İki at savunması|e4 e5 Nf3 Nc6 Bc4 Nf6
Kızarmış ciğer saldırısı|e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7
İskoç oyunu|e4 e5 Nf3 Nc6 d4 exd4 Nxd4
*İskoç oyunu, Mieses|e4 e5 Nf3 Nc6 d4 exd4 Nxd4 Nf6 Nxc6 bxc6 e5
İskoç gambiti|e4 e5 Nf3 Nc6 d4 exd4 Bc4
Dört at oyunu|e4 e5 Nf3 Nc6 Nc3 Nf6
Ponziani açılışı|e4 e5 Nf3 Nc6 c3
İspanyol açılışı (Ruy Lopez)|e4 e5 Nf3 Nc6 Bb5
*İspanyol, Berlin savunması|e4 e5 Nf3 Nc6 Bb5 Nf6
*İspanyol, Berlin, d3|e4 e5 Nf3 Nc6 Bb5 Nf6 d3 Bc5
İspanyol, Berlin duvarı|e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8
İspanyol, Morphy savunması|e4 e5 Nf3 Nc6 Bb5 a6
İspanyol, değişim varyantı|e4 e5 Nf3 Nc6 Bb5 a6 Bxc6
*İspanyol, kapalı|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7
*İspanyol, Marshall saldırısı|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 O-O c3 d5
İspanyol, açık|e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Nxe4
Sicilya savunması|e4 c5
Sicilya, Alapin|e4 c5 c3
Sicilya, kapalı|e4 c5 Nc3
Sicilya, Smith-Morra gambiti|e4 c5 d4 cxd4 c3
Sicilya, açık|e4 c5 Nf3 d6 d4 cxd4 Nxd4
Sicilya, Najdorf|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6
Sicilya, Najdorf, İngiliz saldırısı|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3 e5 Nb3 Be6 f3
Sicilya, Ejderha|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6
Sicilya, Ejderha, Yugoslav saldırısı|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3
Sicilya, Scheveningen|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 e6
Sicilya, klasik|e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 Nc6
*Sicilya, Sveshnikov|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5
*Sicilya, Sveshnikov, ana yol|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 Nf6 Nc3 e5 Ndb5 d6 Bg5 a6 Na3 b5
*Sicilya, Rossolimo|e4 c5 Nf3 Nc6 Bb5
Sicilya, Moskova|e4 c5 Nf3 d6 Bb5+
Sicilya, hızlandırılmış Ejderha|e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6
Sicilya, Taymanov|e4 c5 Nf3 e6 d4 cxd4 Nxd4 Nc6
Sicilya, Kan|e4 c5 Nf3 e6 d4 cxd4 Nxd4 a6
Fransız savunması|e4 e6
Fransız, ilerleme|e4 e6 d4 d5 e5
Fransız, değişim|e4 e6 d4 d5 exd5 exd5
Fransız, Tarrasch|e4 e6 d4 d5 Nd2
Fransız, Winawer|e4 e6 d4 d5 Nc3 Bb4
Fransız, klasik|e4 e6 d4 d5 Nc3 Nf6
Caro-Kann savunması|e4 c6
Caro-Kann, ilerleme|e4 c6 d4 d5 e5 Bf5
Caro-Kann, klasik|e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5
Caro-Kann, Panov saldırısı|e4 c6 d4 d5 exd5 cxd5 c4
İskandinav savunması|e4 d5
İskandinav, ana yol|e4 d5 exd5 Qxd5 Nc3 Qa5
Alekhine savunması|e4 Nf6
Pirc savunması|e4 d6 d4 Nf6 Nc3 g6
Modern savunma|e4 g6
Vezir gambiti|d4 d5 c4
Vezir gambiti, kabul|d4 d5 c4 dxc4
*Vezir gambiti, ret|d4 d5 c4 e6 Nc3 Nf6
*Vezir gambiti, ret, Bf4|d4 d5 c4 e6 Nc3 Nf6 Nf3 Be7 Bf4 O-O e3
Vezir gambiti, değişim|d4 d5 c4 e6 Nc3 Nf6 cxd5 exd5
Slav savunması|d4 d5 c4 c6
Yarı Slav savunması|d4 d5 c4 c6 Nf3 Nf6 Nc3 e6
Albin karşı gambiti|d4 d5 c4 e5
Tarrasch savunması|d4 d5 c4 e6 Nc3 c5
*Londra sistemi|d4 d5 Bf4 Nf6 e3
Londra sistemi|d4 Nf6 Bf4
Colle sistemi|d4 d5 Nf3 Nf6 e3 e6 Bd3
Trompowsky saldırısı|d4 Nf6 Bg5
Kral Hint savunması|d4 Nf6 c4 g6 Nc3 Bg7
Kral Hint, klasik|d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5
Grünfeld savunması|d4 Nf6 c4 g6 Nc3 d5
Grünfeld, değişim|d4 Nf6 c4 g6 Nc3 d5 cxd5 Nxd5 e4 Nxc3 bxc3 Bg7
*Nimzo-Hint savunması|d4 Nf6 c4 e6 Nc3 Bb4
*Nimzo-Hint, Rubinstein|d4 Nf6 c4 e6 Nc3 Bb4 e3 O-O
Vezir Hint savunması|d4 Nf6 c4 e6 Nf3 b6
Bogo-Hint savunması|d4 Nf6 c4 e6 Nf3 Bb4+
*Katalan açılışı|d4 Nf6 c4 e6 g3 d5 Bg2
*Katalan, açık|d4 Nf6 c4 e6 g3 d5 Bg2 dxc4 Nf3 a6 O-O
*Katalan, kapalı|d4 Nf6 c4 e6 g3 d5 Bg2 Be7 Nf3 O-O O-O
Benoni savunması|d4 Nf6 c4 c5 d5 e6
Volga gambiti|d4 Nf6 c4 c5 d5 b5
Budapeşte gambiti|d4 Nf6 c4 e5
Hollanda savunması|d4 f5
Hollanda, taş duvar|d4 f5 g3 Nf6 Bg2 e6 Nf3 d5
*İngiliz, dört at|c4 e5 Nc3 Nf6 Nf3 Nc6 g3
İngiliz, simetrik|c4 c5
*Reti, Katalan yapısı|Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7
Reti gambiti|Nf3 d5 c4
Kral Hint saldırısı|Nf3 d5 g3 Nf6 Bg2`.trim().split('\n').map((s) => { const [a, h] = s.split('|'); return { ad: a.replace('*', ''), h: h.split(' '), m: a[0] === '*' }; });

const UNLU = [
  { ad: 'Ölümsüz oyun', kim: 'Anderssen – Kieseritzky', yer: 'Londra, 1851', soz: 'Anderssen iki kalesini ve vezirini verip üç küçük taşla mat eder.', s: '1-0', h: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#' },
  { ad: 'Hiç solmayan oyun', kim: 'Anderssen – Dufresne', yer: 'Berlin, 1852', soz: 'Vezir feda edilir, iki fil işi bitirir.', s: '1-0', h: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#' },
  { ad: 'Operadaki oyun', kim: 'Morphy – Brunswick dükü ve Kont Isouard', yer: 'Paris, 1858', soz: 'Opera arasında oynandı. Hızlı gelişmenin en güzel dersi.', s: '1-0', h: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#' },
  { ad: 'Yüzyılın oyunu', kim: 'Donald Byrne – Bobby Fischer', yer: 'New York, 1956', soz: '13 yaşındaki Fischer vezirini feda edip kazanır.', s: '0-1', h: 'Nf3 Nf6 c4 g6 Nc3 Bg7 d4 O-O Bf4 d5 Qb3 dxc4 Qxc4 c6 e4 Nbd7 Rd1 Nb6 Qc5 Bg4 Bg5 Na4 Qa3 Nxc3 bxc3 Nxe4 Bxe7 Qb6 Bc4 Nxc3 Bc5 Rfe8+ Kf1 Be6 Bxb6 Bxc4+ Kg1 Ne2+ Kf1 Nxd4+ Kg1 Ne2+ Kf1 Nc3+ Kg1 axb6 Qb4 Ra4 Qxb6 Nxd1 h3 Rxa2 Kh2 Nxf2 Re1 Rxe1 Qd8+ Bf8 Nxe1 Bd5 Nf3 Ne4 Qb8 b5 h4 h5 Ne5 Kg7 Kg1 Bc5+ Kf1 Ng3+ Ke1 Bb4+ Kd1 Bb3+ Kc1 Ne2+ Kb1 Nc3+ Kc1 Rc2#' },
  { ad: 'Deep Blue, 6. oyun', kim: 'Deep Blue – Garry Kasparov', yer: 'New York, 1997', soz: 'Bir bilgisayar ilk kez dünya şampiyonunu maçta yendi.', s: '1-0', h: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 Ngf6 Bd3 e6 N1f3 h6 Nxe6 Qe7 O-O fxe6 Bg6+ Kd8 Bf4 b5 a4 Bb7 Re1 Nd5 Bg3 Kc8 axb5 cxb5 Qd3 Bc6 Bf5 exf5 Rxe7 Bxe7 c4' },
  { ad: 'Legal matı', kim: 'Legal – Saint Brie', yer: 'Paris, 18. yüzyıl', soz: 'Vezirini bırakan at, iki arkadaşıyla mat eder.', s: '1-0', h: 'e4 e5 Bc4 d6 Nf3 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#' },
].map((o) => Object.assign(o, { h: o.h.split(' ') }));

// oynanan hamlelere göre açılış adı (en uzun eşleşme) ve kitap hamleleri
function acilisBul(san) { let en = null; const S = san.map((s) => s.replace(/[+#]/g, '')); for (const a of ACILISLAR) if (a.h.length <= S.length && (!en || a.h.length > en.h.length) && a.h.every((h, i) => h.replace(/[+#]/g, '') === S[i])) en = a; return en; }
function kitap(san, magnus) { const S = san.map((s) => s.replace(/[+#]/g, '')), C = {}; for (const a of ACILISLAR) if ((!magnus || a.m) && a.h.length > S.length && S.every((h, i) => h === a.h[i].replace(/[+#]/g, ''))) C[a.h[S.length]] = (C[a.h[S.length]] || 0) + (/^(g4|b4|f4|b3|Qh5)$/.test(a.h[S.length]) ? 0.15 : 1); return C; }
if (typeof module !== 'undefined') module.exports = { BOTLAR, GRUPLAR, botBul, botSec, ACILISLAR, UNLU, acilisBul, kitap };
