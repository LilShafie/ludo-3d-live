LUDO 3D TIKTOK LIVE - MODULAR PROJECT
=====================================
Struktur Folder (Terpisah Sesuai Fungsi):
1. index.html          -> Kerangka utama layar penonton & layar admin
2. css/style.css       -> Seluruh tampilan & animasi UI (Vertikal 9:16 & Horizontal 16:9)
3. js/config-bridge.js -> Konfigurasi room, sinkronisasi tab, & parser komentar/like TikTok
4. js/sound.js         -> Mesin efek suara Web Audio API
5. js/admin.js         -> Kontrol panel Admin (?mode=admin)
6. js/world3d.js       -> Engine 3D Three.js, papan Ludo 15x15 asli, pusat segitiga+medali, pion, dan dadu
7. js/game-logic.js    -> Logika giliran, join/ikut penonton, backflip saat Like, & animasi konfeti
8. js/main.js          -> Penghubung utama saat halaman dimuat

CATATAN PENTING:
- Jangan simpan index.html lewat "Save Page As" dari browser (isinya jadi salinan halaman yang sedang berjalan dan membuat layar 3D kosong). Edit index.html dari file asli.
