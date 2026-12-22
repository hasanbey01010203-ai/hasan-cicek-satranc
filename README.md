# Hasan Çiçek'in Satrancı

Tarayıcıda çalışan Türkçe satranç oyunu.

- 21 bot seviyesi (150 puandan Stockfish tam güce), Magnus Carlsen modu (2882 puana ayarlı bir bot, gerçek kişi değil)
- Aynı cihazda iki kişi, lig ve eleme turnuvası
- 2D ve 3D tahta, saat, ipucu, maç analizi, bulmacalar, ünlü oyunlar

## Çalıştırma

```
python3 -m http.server 8000
```

Sonra tarayıcıda `http://localhost:8000` aç. Dosyaya çift tıklayarak açınca bot motoru çalışmaz.

Oda koduyla çevrimiçi oyun yalnızca oyunun Claude'daki sayfasında çalışır.

## Lisans

GPL-3 (`LICENSE`). Kullanılanlar: [Stockfish](https://stockfishchess.org) ve [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPL-3), Colin M.L. Burnett'in taş çizimleri (GPLv2+), [three.js](https://threejs.org) (MIT).
