# Toolsberguna

Bengkel kecil untuk audio, video, gambar, dan dokumen yang berjalan di komputermu sendiri. Semua konversi dikerjakan **ffmpeg** dan **LibreOffice** secara lokal, jadi file tidak pernah dikirim ke mana pun. Ditambah Kalkulator Pintar yang menuliskan langkah penyelesaian, Kalkulator Grafik, kompres foto, dan pembuat QR Code.

![Beranda Toolsberguna](docs/screenshots/beranda.png)

**Kenapa ada ini?** Situs konversi online meminta kamu mengunggah file pribadi ke server orang lain, sering membatasi ukuran file, dan penuh iklan. Toolsberguna menjalankan pekerjaan yang sama di laptopmu sendiri: tanpa batas ukuran, tanpa akun, dan tetap jalan tanpa internet untuk konversinya.

- 28 alat: 4 alat di browser, 7 audio, 10 video, 1 gambar, 6 dokumen
- Taruh atau tempel file di mana saja, alat yang cocok langsung dipilihkan
- Pratinjau file asli dan hasil (player audio dengan waveform, player video, PDF, Word, gambar)
- Progres asli dalam persen, dengan animasi proses 3D yang berbeda untuk tiap alat
- Satu file `server.js` tanpa dependensi npm

## Tool yang tersedia

| Kategori | Tool | Keterangan |
|---|---|---|
| Alat | Kalkulator Pintar | Seperti Photomath: jawaban, langkah penyelesaian, dan grafik. Hitungan biasa, pecahan, persamaan linear & kuadrat (termasuk akar kompleks), polinomial, trigonometri, analisis fungsi (turunan, akar, bentuk faktor) |
| Alat | Kalkulator Grafik | Fungsi `y = …`, persamaan bebas (`x^2 + y^2 = 25`), pertidaksamaan berarsir, grafik kutub `r = …(θ)`, kurva parametrik, titik, dan fungsi buatan sendiri. Huruf tanpa nilai jadi slider (bisa dianimasikan), titik `(a, b)` bisa diseret. Klik kurva untuk akar, maksimum/minimum, dan titik potong. Unduh PNG |
| Alat | Kompres Foto ke Ukuran | Kecilkan foto sampai di bawah 100 KB / 200 KB / 500 KB / 1 MB / 2 MB / kustom untuk formulir upload. Pembanding sebelum–sesudah. Diproses di browser, tanpa upload |
| Alat | Buat QR Code | Teks/link, nomor WhatsApp (0812… otomatis jadi 62812…), atau WiFi. Atur warna dan ketahanan rusak, unduh PNG atau SVG |
| Audio | Konversi Audio | MP3, WAV, FLAC, OGG (Opus), M4A, AAC |
| Audio | Reverse Audio | Membalik audio dari belakang ke depan |
| Audio | Potong Audio | Ambil bagian tertentu; waktu bisa diambil langsung dari posisi player |
| Audio | Kecepatan Audio | 0.5× sampai 2× tanpa mengubah nada |
| Audio | Normalisasi Volume | Keraskan dan ratakan volume (target −19 / −16 / −14 LUFS) |
| Audio | Hapus Noise | Kurangi desis dan dengung (3 tingkat) |
| Audio | Ubah Nada | Geser nada −4 sampai +4 semiton tanpa mengubah tempo |
| Video | Video ke Audio | Ambil audio dari MP4, MOV, MKV, dll |
| Video | Konversi Video | MP4, MOV, MKV, WebM |
| Video | Potong Video | Ambil potongan klip; waktu bisa diambil dari player |
| Video | Kompres Video | 3 tingkat kompresi + pilihan resolusi (asli/1080p/720p/480p) |
| Video | Video ke GIF | Potongan video jadi GIF animasi (atur fps dan lebar) |
| Video | Ubah ke Vertikal | 9:16 (TikTok/Reels/Shorts), 1:1, atau 4:5 dengan latar blur atau potong tengah |
| Video | Putar / Balik Video | Putar 90°/180° atau cermin |
| Video | Kecepatan Video | 0.5× sampai 4× (timelapse), suara ikut menyesuaikan |
| Video | Hapus Suara Video | Buang trek audio tanpa encode ulang |
| Video | Ambil Foto dari Video | Simpan satu adegan sebagai JPG/PNG; posisi bisa diambil dari player |
| Gambar | Konversi Gambar | PNG, JPG, BMP, GIF (WEBP jika ffmpeg punya libwebp) + ubah ukuran. Bisa membaca foto iPhone (HEIC/HEIF) |
| Dokumen | Kompres PDF | Perkecil PDF hasil scan (3 tingkat: 300/150/96 dpi) |
| Dokumen | Gambar ke PDF | Foto JPG/PNG jadi satu halaman PDF A4 |
| Dokumen | PDF ke Word | PDF berbasis teks ke .docx (**tanpa OCR**) |
| Dokumen | Word ke PDF | DOC, DOCX, ODT, RTF, TXT ke PDF |
| Dokumen | PPTX ke PDF | PPTX, PPT, ODP ke PDF |
| Dokumen | Excel ke PDF | XLSX, XLS, ODS, CSV ke PDF |

Format yang tidak didukung oleh build ffmpeg di komputermu otomatis disembunyikan. Kalau ffmpeg atau LibreOffice belum terpasang, alat yang membutuhkannya tetap tampil tapi diberi tanda dan tidak bisa dijalankan.

## Tampilan

| Daftar alat | Cari berdasarkan format |
|---|---|
| ![Daftar alat](docs/screenshots/daftar-alat.png) | ![Cari mp4](docs/screenshots/cari-format.png) |

| Halaman alat | Kalkulator Pintar |
|---|---|
| ![Potong Video](docs/screenshots/alat-potong-video.png) | ![Kalkulator Pintar](docs/screenshots/kalkulator.png) |

| Kalkulator Grafik | Di HP |
|---|---|
| ![Kalkulator Grafik](docs/screenshots/kalkulator-grafik.png) | <img src="docs/screenshots/hp-beranda.png" alt="Beranda di HP" width="260"> <img src="docs/screenshots/hp-daftar-alat.png" alt="Daftar alat di HP" width="260"> |

## Pratinjau file

- **Audio**: player dengan gelombang suara (waveform) yang bisa diklik untuk lompat posisi.
- **Video**: player dengan kontrol sendiri (putar, seek, volume, kecepatan, layar penuh).
- **Gambar, PDF, Word (.docx), TXT/CSV**: ditampilkan langsung.
- PPTX/XLSX belum bisa dipratinjau sebagai input, tapi hasil PDF-nya bisa.
- Hasil menampilkan perbandingan ukuran dengan file asli. Kenaikan ukuran hanya diberi warna peringatan di alat kompres; di alat lain (misal MP3 → WAV) itu wajar.

## Biar cepat dipakai

- **Seret file ke mana saja** di halaman, tempel dengan Ctrl/⌘ + V, atau tekan "Pilih file, kami carikan alatnya": alat yang bisa membacanya langsung dipilihkan.
- **Cari** dengan `/`, ketik nama alat, kata kerja (`potong`, `kompres`), atau format (`mp4`, `pdf`). Kata yang cocok disorot, Enter membuka hasil teratas, Esc mengosongkan.
- **Format masuk → hasil** tertulis di kaki setiap kartu alat, misalnya `MP4, MOV, MKV → MP3, WAV, FLAC`.
- **Lanjutkan / Terakhir dipakai**: tiga alat terakhir muncul di bawah tombol hero, enam alat terakhir di atas daftar alat (disimpan di browser ini saja).
- **Ctrl/⌘ + Enter** menjalankan proses di halaman alat. Tombolnya bertuliskan pekerjaannya (misal "Potong video", "Jadikan PDF").
- **Progres di judul tab**: `↑ 40%` saat mengunggah, `62%` saat diproses, lalu `✓ Selesai` atau `✕ Gagal`, jadi bisa ditinggal ke tab lain.
- **Lanjut olah hasil ini**: setelah selesai, hasilnya bisa langsung dibawa ke alat lain (misal Video ke Audio → Potong Audio) tanpa unduh-unggah ulang.
- Di HP, halaman otomatis turun ke hasil saat proses selesai. Dock kategori menyingkir saat tombol proses, unduh, atau papan kalkulator ada di bawahnya, dan disembunyikan di Kalkulator Grafik.

## Persiapan

Butuh **Node.js 18+** (tanpa `npm install`, tidak ada dependensi) dan dua engine konversi:

| Sistem | ffmpeg | LibreOffice |
|---|---|---|
| macOS (Homebrew) | `brew install ffmpeg` | `brew install --cask libreoffice` |
| Ubuntu / Debian | `sudo apt install ffmpeg` | `sudo apt install libreoffice` |

ffmpeg dipakai untuk audio, video, dan gambar. LibreOffice dipakai untuk semua alat dokumen kecuali Kompres PDF dan Gambar ke PDF. Kalkulator, Kalkulator Grafik, Kompres Foto, dan QR Code berjalan di browser dan tidak butuh keduanya.

## Menjalankan

```bash
git clone https://github.com/Nagamancayy/toolsberguna.git
cd toolsberguna
npm start          # sama dengan: node server.js
```

Lalu buka <http://127.0.0.1:3000>.

### Pengaturan lewat environment

| Variabel | Default | Fungsi |
|---|---|---|
| `PORT` | `3000` | Port server |
| `FFMPEG_BIN` | dicari otomatis | Lokasi ffmpeg (dicoba: `/opt/homebrew/bin`, `/usr/local/bin`, lalu `PATH`) |
| `SOFFICE_BIN` | dicari otomatis | Lokasi `soffice` LibreOffice (dicoba: aplikasi macOS, Homebrew, lalu `PATH`) |

```bash
PORT=8080 SOFFICE_BIN=/path/ke/soffice FFMPEG_BIN=/path/ke/ffmpeg node server.js
```

## Cara kerjanya

```
Browser (public/)                               Server (server.js, Node tanpa dependensi)
─────────────────                               ─────────────────────────────────────────
pilih alat + file ──POST /api/jobs?tool=…──────▶ simpan file ke folder temp
   progres unggah (XHR upload)                     jalankan ffmpeg / soffice
                    ◀──GET /api/jobs/:id/events──  kirim progres (Server-Sent Events)
pratinjau + unduh ──GET /api/jobs/:id/download──▶ kirim hasil (mendukung Range untuk seek)
                                                   hapus otomatis 1 jam setelah terakhir disentuh
```

- **ffmpeg**: durasi dibaca dulu dengan ffprobe, lalu progres asli diambil dari `-progress` (`out_time_us`). Encoder yang tidak ada di build ffmpeg-mu (misal `libwebp`) dideteksi saat start dan formatnya disembunyikan.
- **LibreOffice**: dijalankan headless dengan `--convert-to` dan profil sementara sendiri, jadi tidak bentrok dengan LibreOffice yang sedang kamu buka. LibreOffice tidak melaporkan progres, sehingga persentasenya ditandai "estimasi".
- **Alat di browser** (Kalkulator, Kalkulator Grafik, Kompres Foto, QR Code) tidak mengirim apa pun ke server.

### API

| Method | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/tools` | Daftar alat beserta `accept`, `formats`, `params`, dan status engine |
| `POST` | `/api/jobs?tool=<id>&format=<ext>&<param>=<nilai>` | Body = isi file mentah, header `X-Filename` = nama file (URL-encoded). Balikan `{ id }` |
| `GET` | `/api/jobs/<id>/events` | Server-Sent Events: tahap, persen, lalu `done` atau `error` |
| `GET`/`HEAD` | `/api/jobs/<id>/download` | Hasil konversi. `?inline=1` untuk pratinjau; mendukung header `Range` |

Contoh dari terminal:

```bash
curl -s -X POST "http://127.0.0.1:3000/api/jobs?tool=video-to-audio&format=mp3" \
  -H "X-Filename: klip.mp4" --data-binary @klip.mp4
```

## Struktur proyek

```
toolsberguna/
├── server.js            # server HTTP, daftar alat (TOOLS), job, SSE, unduhan
├── package.json         # tanpa dependensi; npm start
├── public/
│   ├── index.html       # semua halaman (beranda, alat, kalkulator, grafik, foto, QR)
│   ├── app.js           # router hash, kartu & pencarian, alur job, progres, dock
│   ├── bg.js            # latar 3D beranda: tumpukan lembar (three.js)
│   ├── stage.js         # animasi proses 3D yang berbeda untuk tiap alat (three.js)
│   ├── player.js        # pratinjau & player audio/video/gambar/PDF/Word
│   ├── calc.js          # Kalkulator Pintar (math.js + KaTeX)
│   ├── graph.js         # Kalkulator Grafik
│   ├── tools-client.js  # Kompres Foto & QR Code (di browser)
│   └── *.css            # style.css (tema), pages.css, progress.css, client.css, graph.css
├── docs/screenshots/    # gambar untuk README ini
└── .claude/agents/      # agent desain UI & UX untuk Claude Code
```

## Desain

Tema **"Lembar Kerja"**: seperti lembar spesifikasi alat ukur. Kertas hangat, tinta hitam, satu warna sinyal oranye, dan kode warna per kategori (Audio biru, Video hijau, Gambar kuning, Dokumen cokelat, Alat oranye). Garis rambut 1 px menggantikan bayangan. Huruf Archivo untuk judul dan teks, IBM Plex Mono untuk label dan angka.

- Beranda memakai tumpukan lembar 3D (three.js) yang bereaksi ke kursor, kategori yang disorot, dan proses yang sedang berjalan.
- Setiap alat punya animasi proses 3D sendiri (gelombang yang dibalik untuk Reverse Audio, gunting untuk Potong, halaman yang tercetak untuk dokumen, dan seterusnya).
- Latar 3D beranda dan animasi halaman mengikuti `prefers-reduced-motion`; animasi proses per alat belum.

### Agent UI & UX

Folder [`.claude/agents/`](.claude/agents) berisi dua agent untuk [Claude Code](https://claude.com/claude-code):

- **`ui-designer`**: menjaga identitas visual "Lembar Kerja" saat menambah atau mengubah tampilan.
- **`ux-designer`**: membenahi alur pakai (pencarian, progres, pintasan, HP, aksesibilitas) tanpa mengubah tampilan.

## Menambah alat baru

Alat berbasis ffmpeg/LibreOffice cukup ditambahkan sebagai satu objek di array `TOOLS` di `server.js`:

```js
{
  id: 'audio-mono', name: 'Jadikan Mono', desc: 'Gabungkan kanan-kiri jadi satu kanal',
  category: 'Audio', engine: 'ffmpeg',
  accept: AUDIO_EXT, formats: AUDIO_OUT, defaultFormat: 'mp3', suffix: '-mono',
  params: [{ id: 'ch', label: 'Kanal', type: 'select', default: '1', options: [['1', 'Mono']] }],
  build: (p) => ({ output: ['-ac', p.ch] }),
},
```

Lalu, agar tampil rapi di frontend, tambahkan di `public/app.js`: ikon di `ICON_PATHS`, label tombol di `ACTION_LABELS`, empat label tahap di `STEP_LABELS`, dan (opsional) adegan animasi di `TOOL_SCENES` pada `public/stage.js`.

## Privasi & keamanan

- Server hanya mendengarkan di `127.0.0.1`, jadi tidak bisa diakses dari perangkat lain di jaringan.
- File diproses di komputer sendiri dan tidak dikirim ke layanan mana pun.
- File statis dilayani dengan pengecekan path (tidak bisa keluar dari folder `public/`). Nama file dibersihkan sebelum disimpan, dan ekstensi dicek terhadap daftar yang diterima alat.
- Tidak ada batas ukuran file; yang membatasi hanya ruang disk dan RAM. File unggahan dan hasil disimpan di folder temp sistem dan dihapus otomatis 1 jam setelah terakhir diakses.

## Catatan & batasan

- **PDF ke Word** hanya untuk PDF yang punya teks asli, bukan hasil scan (tidak ada OCR).
- Beberapa bagian memuat pustaka dari CDN (jsDelivr) saat pertama dipakai, jadi butuh internet: latar dan animasi 3D (three.js), kalkulator dan kalkulator grafik (math.js, KaTeX), pratinjau Word (docx-preview), QR Code (qrcode-generator), dan font (Google Fonts). Konversi file sendiri tetap berjalan offline.
- Riwayat kalkulator, isi kalkulator grafik, dan daftar "Terakhir dipakai" disimpan di browser ini saja (localStorage).
- Diuji di macOS dengan Chrome. Linux seharusnya jalan selama ffmpeg dan LibreOffice ada di `PATH`, tapi belum diuji. Windows belum didukung: profil sementara LibreOffice memakai path gaya Unix.

## Lisensi

Belum ditentukan. Semua hak cipta dipegang pemilik repo sampai ada file `LICENSE`.
