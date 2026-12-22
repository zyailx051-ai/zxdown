# ZxDown

Web downloader serba bisa: TikTok tanpa watermark + HD + MP3, downloader umum platform lain, bypass link pendek (sfl.gl dan subdomainnya, safelinku, exe.io, ouo.io, adf.ly, linkvertise, shrinkme, gplinks, bit.ly, s.id, dan lain-lain), dan kompres video buat TikTok langsung di browser.

Catatan jujur:
- TikTok jalan lewat mesin pihak ketiga; kalau mesinnya lagi down, download TikTok ikut gagal sementara.
- Platform selain TikTok lewat mesin umum (cobalt) yang instance publiknya pakai proteksi bot, jadi kadang menolak. Web akan bilang apa adanya, bukan link palsu.
- Bypass link yang pakai captcha/timer/tugas wajib dari servernya tidak bisa dilewati otomatis.
- Kompres video jalan di browser HP (video diputar sekali sambil direkam ulang), jadi lama prosesnya sama dengan durasi video. TikTok tetap kompres ulang saat posting; preset ini bikin hasil akhirnya paling bersih, bukan 100% tanpa kompres, dan video burik tidak jadi HD asli.

## Deploy ke Vercel (dari HP)
1. Ekstrak ZIP, isinya folder `downloader-web`.
2. Buka github.com, bikin repository baru (mis. `zxdown`, public).
3. Upload SEMUA isi folder `downloader-web`: `index.html`, `package.json`, `README.md`, dan folder `api` (isinya `download.js` + `bypass.js`).
   Penting: `download.js` dan `bypass.js` harus tetap di dalam folder `api`, jangan dicampur di luar, dan `package.json` jangan ketinggalan (itu yang bikin fungsi API-nya jalan).
   Kalau upload dari HP foldernya kepecah rata: di repo pilih Add file > Create new file, ketik nama `api/download.js` (tanda / bikin foldernya otomatis), tempel isi file-nya, commit. Ulangi buat `api/bypass.js`.
4. Buka vercel.com, login pakai GitHub, Add New > Project, pilih repo `zxdown`.
5. Framework Preset: Other. Build Command dan Output Directory kosongkan. Deploy.
6. Vercel kasih alamat web-nya (mis. `zxdown.vercel.app`). Tes download TikTok, bypass sfl.gl, dan kompres dari HP.

Tidak perlu env apa pun.
