# Rekap 2026: Panduan Desain dan Pengembangan

| | |
|---|---|
| Versi dokumen | 2.0 |
| Tanggal | 28 Desember 2026 |
| Status | Page 1 sudah dibuat dan lolos build, **belum diuji di browser** |
| Penguji | Pemilik proyek (uji manual di perangkat asli) |

## Daftar isi

1. [Ringkasan proyek](#1-ringkasan-proyek)
2. [Memulai](#2-memulai)
3. [Alur pengguna](#3-alur-pengguna)
4. [Sistem desain](#4-sistem-desain)
5. [Spesifikasi Page 1–3](#5-spesifikasi-page-13)
6. [Rekomendasi Page 4–12](#6-rekomendasi-page-412)
7. [Analisis perangkat dan browser](#7-analisis-perangkat-dan-browser)
8. [Temuan dan risiko](#8-temuan-dan-risiko)
9. [Rencana uji](#9-rencana-uji)
10. [Publikasi](#10-publikasi)
11. [Tahapan berikutnya](#11-tahapan-berikutnya)
12. [Referensi](#12-referensi)

---

## 1. Ringkasan proyek

Situs rekap akhir tahun 2026 berisi foto kenangan dalam 12 halaman, satu untuk tiap bulan. Rasanya harus seperti bercerita ke teman dekat: hangat, santai, dan tidak seperti galeri biasa.

**Prinsip desain**

- **Foto adalah pemeran utama.** Antarmukanya netral, sehingga warna datang dari foto.
- **Satu gerak khas per halaman.** Page 1 roda, Page 2 parallax, Page 3 tumpukan kartu.
- **Gerak punya alasan.** Setiap animasi menjawab tindakan pengunjung atau menuntun mata.
- **Bingkai tenang, isi hidup.** Saat foto aktif, hanya gambarnya yang membesar.

### 1.1 Teknologi

| Komponen | Versi saat build | Peran |
|---|---|---|
| Next.js (App Router) | 16.5.3 | Rute dan rendering |
| React | 19.3.1 | Antarmuka |
| GSAP + ScrollTrigger | 3.15.1 | Animasi dan scroll. Gratis, termasuk untuk komersial |
| Lenis | 1.3.32 | Smooth scroll |
| CSS biasa, SVG | | Tata letak dan bingkai roda |

### 1.2 Status kebutuhan

| # | Kebutuhan | Status | Catatan |
|---|---|---|---|
| 1 | Roda 1/4 layar, masking lingkaran, pindah ke tengah, berputar, fade masuk, gantungan | Dibuat | Perlu uji; lihat T-04 |
| 2 | Transisi halaman kocok dan balik kartu | Dibuat | Tombol back/forward browser tidak beranimasi |
| 3 | 12 halaman untuk 12 bulan | Sebagian | Rute ada, isinya masih sementara |
| 4 | Zoom hanya pada gambar, bingkai diam | Dibuat | Skala 1.16 |
| 5 | Latar berbeda tiap halaman | Sebagian | Page 1 jadi, warna lain sudah ditentukan (4.1) |
| 6 | Teks hangat | Sebagian | Page 1 dan cerita bulanan sudah ada |
| 7 | Typewriter di judul, gantungan memantul dan tetap | Dibuat | |
| 8 | Navbar melayang membulat | Dibuat | Radius 999px; 50% akan membuatnya lonjong |
| 9 | Lenis | Dibuat | Sentuhan di HP tetap memakai scroll bawaan |

---

## 2. Memulai

**Prasyarat:** Node.js 20.9 atau lebih baru, dan internet (font diambil dari Google Fonts saat build).

```bash
npm install
npm run dev      # mode pengembangan, http://localhost:3000
npm run build    # build produksi
npm start        # menjalankan hasil build
```

### 2.1 Struktur folder

```
app/
  layout.jsx          font dan kerangka
  page.jsx            Page 1 (roda)
  bulan/[id]/page.jsx halaman bulan
  globals.css         token desain dan gaya
components/
  Shell.jsx           navbar, gantungan, transisi kartu, Lenis
  Type.jsx            judul typewriter
lib/months.js         nama bulan, cerita, lokasi foto
public/photos/        foto (saat ini gambar pengganti)
```

### 2.2 Mengganti foto dan cerita

1. Taruh foto di `public/photos`, misalnya `1.webp` sampai `12.webp`.
2. Di `lib/months.js`, ubah `.svg` menjadi `.webp` dan sesuaikan cerita.

**Panduan foto:** rasio sekitar 6:5, lebar ±800px, di bawah 150KB, wajah di tengah dengan ruang di sekelilingnya karena sudut bingkai terpotong. Foto ikut miring mengikuti roda dan tegak saat berada di posisi atas.

---

## 3. Alur pengguna

```mermaid
flowchart TD
  A["Buka situs"] --> B["Judul, roda, lalu gantungan muncul"]
  B --> C["Scroll: lingkaran membuka, roda ke tengah"]
  C --> D["Scroll lanjut: roda berputar 360 derajat"]
  D --> E{"Pilih bulan"}
  B --> E
  E -->|"klik foto atau navbar"| F["Kartu dikocok, dibalik, membesar"]
  F --> G["Halaman bulan"]
  G -->|"navbar"| E
```

### 3.1 Urutan saat pertama masuk (berdasarkan waktu)

| Mulai | Selesai | Elemen | Gerak |
|---|---|---|---|
| 0 dtk | 0,9 dtk | Teks pembuka | Muncul dan turun 40px |
| 0,25 dtk | 1,35 dtk | Roda | Muncul dan turun 60px |
| 0,9 dtk | ±2,1 dtk | Judul "Cerita kita" | Typewriter, jeda tiap huruf acak 70–150 md |
| 1,75 dtk | ±3,3 dtk | Gantungan 20 dan 26 | Jatuh memantul, bergantian |

### 3.2 Koreografi scroll Page 1

Jarak animasi 1200px di luar satu layar.

| Jarak scroll | Kejadian |
|---|---|
| 0–180px | Teks pembuka memudar ke atas |
| 0–420px | Lingkaran gelap membuka, roda pindah ke tengah dan mengecil |
| 360–480px | Nama bulan dan cerita muncul di tengah roda |
| 420–1200px | Roda berputar 360°, sekitar 65px per bingkai |

Scrub 0,6 detik membuat roda mengejar jari atau mouse dengan sedikit kelembaman.

### 3.3 Peta halaman

| Rute | Isi |
|---|---|
| `/` | Page 1: roda 12 foto (tombol "Awal") |
| `/bulan/1` … `/bulan/12` | Halaman tiap bulan |

> **Perlu diputuskan.** Saat ini ada 13 tujuan: Awal ditambah 12 bulan. Permintaan awal adalah 12 halaman. **Saran:** jadikan roda sebagai halaman Januari (`/`), hapus `/bulan/1`, dan ganti tombol "Awal" menjadi "Jan". Pilihan lain: pertahankan roda sebagai sampul di luar 12 bulan.

---

## 4. Sistem desain

### 4.1 Warna

| Token | Hex | Pemakaian | Kontras |
|---|---|---|---|
| Paper | `#F4F4F5` | Latar terang, muka kartu | Ink di atasnya 14,8:1 |
| Mist | `#D9DADD` | Ujung gradasi latar | Ink 11,7:1 |
| Slate | `#545456` | Latar setelah masking, punggung kartu | Putih 7,6:1 |
| Ink | `#1F2023` | Teks dan tombol aktif | |
| White | `#FFFFFF` | Bingkai roda, teks di atas Slate | |

**Saturasi:** foto roda hitam putih secara default. Foto aktif, di-hover, atau difokus menjadi berwarna dalam 0,6 detik.

**Latar per halaman**

| Bulan | Latar | Bulan | Latar |
|---|---|---|---|
| Januari | Paper ke Mist | Juli | `#EDE6DA` |
| Februari | `#E8E4DC` | Agustus | `#D8E2E2` |
| Maret | `#DDE4E8` | September | `#EADCD3` |
| April | `#E9DFE0` | Oktober | `#D9E1EC` |
| Mei | `#DFE6DC` | November | `#E6E9DA` |
| Juni | `#E5E0EC` | Desember | `#DEDCE3` |

Semua latar cukup terang untuk teks Ink (kontras di atas 11:1).

### 4.2 Tipografi

| Peran | Font | Ukuran | Tinggi baris |
|---|---|---|---|
| Judul halaman | Oswald | 48–112px, mengikuti lebar layar | 1,05 |
| Angka gantungan | Oswald | 40–80px | 1,05 |
| Judul tengah roda | Oswald | 24–48px | 1,05 |
| Teks isi | Nunito Sans | 16px (12–16px di tengah roda) | 1,6 |
| Navbar | Nunito Sans 600 | 12px | |

### 4.3 Spasi dan padding (kelipatan 4)

| Token | Nilai | Contoh pemakaian |
|---|---|---|
| `--s1` | 4px | Jarak antar tombol navbar |
| `--s2` | 8px | Padding navbar, padding vertikal tombol |
| `--s3` | 12px | Jarak navbar dari atas, padding samping tombol |
| `--s4` | 16px | Jarak antar elemen yang berkaitan |
| `--s6` | 24px | Padding samping halaman |
| `--s8` | 32px | Jarak gantungan dari tepi kanan |
| `--s12` | 48px | Jarak antar blok |
| `--s16` | 64px | Jarak antar bagian |
| (besar) | 96px, 192px | Ruang di bawah navbar (desktop, HP) |

Aturan:

1. Semua padding, margin, dan gap memakai kelipatan 4.
2. Ruang di dalam satu kelompok lebih kecil daripada ruang antar kelompok.
3. Pengecualian hanya untuk garis 1–2px, radius pil 999px, dan satuan internal SVG.

### 4.4 Bentuk

- **Bingkai roda:** 12 sektor cincin, masing-masing 30°. Sisi dalam pendek dan sisi luar panjang, dipisah garis putih.
- **Radius:** pil untuk navbar, 16px untuk kartu transisi.
- **Kedalaman:** blur hanya pada navbar, sehingga navbar terasa satu-satunya yang melayang.

### 4.5 Gerak

| Gerak | Durasi | Easing | Alasan |
|---|---|---|---|
| Elemen masuk | 0,9–1,1 dtk | `power2.out` | Cepat di awal, pelan saat berhenti |
| Gantungan jatuh | 1,4 dtk | `bounce.out` | Meniru benda bertali; hanya dipakai di sini |
| Ayunan gantungan | 4 dtk | `ease-in-out` | Keduanya beda fase agar tidak seragam |
| Zoom foto | 0,8 dtk | `cubic-bezier(.22,.61,.36,1)` | Lembut |
| Kocok kartu | ±1,6 dtk | `power3.out`, `back.out(1.2)` | Seperti mengambil kartu |
| Buka halaman | ±0,7 dtk | `power2.in` | Kartu mendekat lalu hilang |

---

## 5. Spesifikasi Page 1–3

### 5.1 Page 1: Roda cerita (sudah dibuat)

```
Awal (desktop)                  Setelah scroll 420px
+---------------------------+   +---------------------------+
|     ( navbar )      20 26 |   |     ( navbar )      20 26 |
| Cerita kita               |   |         .-'''-.           |
| teks pembuka              |   |       /  foto   \         |
|--.                        |   |      |   Bulan   |        |
|foto`.                     |   |       \  cerita /         |
|--.   \                    |   |         '-...-'           |
|   \ foto|                 |   |                           |
+---------------------------+   +---------------------------+
```

| Keadaan | Perilaku |
|---|---|
| Foto di posisi atas | Berwarna dan membesar 1.16× |
| Hover atau fokus keyboard | Sama seperti aktif |
| Klik atau Enter | Transisi kartu ke bulan tersebut |
| Reduced motion | Roda diam, tanpa masking dan teks tengah |

### 5.2 Page 2: Putar dulu, baru jalan (berikutnya)

**Tahapan**

1. Halaman ditahan (pin). Scroll hanya memutar roda dari 0° sampai 360°.
2. Setelah 360°, pin dilepas dan halaman mulai bergerak.
3. Muncul 3 baris berisi masing-masing 6 photostrip, disusun zigzag.
4. Parallax `translateY(scroll * 0.3)`, arah berselang-seling antar strip.
5. Gantungan tetap diam di layar.

**Keputusan teknis**

- Tiap strip 3 bingkai, jadi butuh 54 foto. Muat bertahap (lazy load).
- Batasi parallax dalam tinggi baris agar strip tidak bertabrakan.
- Di HP, strip selebar ±96px dan tiap baris bergeser ke samping. Enam strip tidak muat sekaligus di layar 390px.

**Selesai jika:** halaman tidak bisa turun sebelum putaran penuh, scroll balik memutar mundur, dan tidak ada scroll horizontal pada halaman.

**Contoh judul:** "Jalan-jalan yang nggak ada di jadwal"

### 5.3 Page 3: Tumpukan cerita

- 6 kartu dengan `position: sticky`, jarak atas `96px + urutan × 16px`.
- Kartu di bawah mengecil 0,04 tiap ada kartu baru menimpanya (ScrollTrigger scrub).
- Tiap kartu berisi satu foto dan satu kutipan.

| Kartu | Kutipan |
|---|---|
| 1 | "Ternyata yang paling diingat bukan tempatnya, tapi siapa yang diajak." |
| 2 | "Capeknya hari itu sudah lupa. Ketawanya masih ingat." |
| 3 | "Fotonya agak blur. Nggak apa-apa, senangnya jelas." |
| 4 | "Rencananya cuma sebentar. Pulangnya malam juga." |
| 5 | "Kalau bisa diulang, aku mau pesan menu yang sama." |
| 6 | "Makasih ya, sudah mau masuk di frame ini." |

---

## 6. Rekomendasi Page 4–12

### 6.1 Page 4: Meja kenangan

Polaroid berserakan seperti di atas meja. Foto bisa digeser, lalu diketuk untuk membalik dan membaca catatan di belakangnya.

- **Teknik:** GSAP Draggable dan `rotateY`.
- **HP:** tumpukan yang digeser satu per satu, agar tidak mengganggu scroll.
- **Judul:** "Berantakan, tapi sayang dibuang" · **Kerumitan:** sedang

### 6.2 Page 5: Rol film

Scroll ke bawah menggeser rol film ke samping. Tanggal tercetak di tepi film.

- **Teknik:** ScrollTrigger pin dengan `translateX`.
- **HP:** tetap sama, satu bingkai per layar.
- **Judul:** "Hari-hari biasa" · **Kerumitan:** rendah

### 6.3 Page 6: Setengah jalan

Satu foto memenuhi layar, lalu mundur dan ternyata hanya satu keping dari mozaik paruh pertama tahun.

- **Teknik:** skala dari titik keping terpilih, dengan scrub.
- **HP:** mozaik 4 kolom.
- **Judul:** "Eh, sudah separuh" · **Kerumitan:** sedang

### 6.4 Page 7–12: memakai ulang template

| Halaman | Template | Pembeda |
|---|---|---|
| 7 Juli | Page 1 (roda) | Roda berputar berlawanan arah, roda ditempatkan di kanan |
| 8 Agustus | Page 2 (parallax) | 2 baris, strip lebih besar |
| 9 September | Page 3 (tumpukan) | Kartu masuk sedikit miring |
| 10 Oktober | Page 4 (meja) | Latar bertekstur kain |
| 11 November | Page 5 (rol film) | Bergeser dari kanan ke kiri |
| 12 Desember | Page 6 (mozaik) | Mozaik seluruh tahun dan pesan penutup |

Setiap template sebaiknya menerima data (`foto`, `judul`, `cerita`, `latar`, `arah`) agar tidak ada kode yang disalin.

---

## 7. Analisis perangkat dan browser

### 7.1 Metode dan batasan

Analisis berasal dari pembacaan kode, build produksi, perhitungan geometri, dan dokumentasi resmi. **Belum ada pengujian di browser atau perangkat.** Build diuji dengan font pengganti karena lingkungan build tidak bisa mengakses Google Fonts.

### 7.2 Dukungan browser

| Browser | Versi minimum | Perkiraan | Yang diperhatikan |
|---|---|---|---|
| Chrome | 111 | Didukung | Blur navbar di perangkat lemah |
| Edge | 111 | Didukung | Sama dengan Chrome |
| Firefox | 111 | Didukung | Kehalusan filter saturasi pada SVG |
| Safari macOS | 16.4 | Didukung | Lenis dibatasi 60fps; elemen fixed bisa tertinggal di Mac lama |
| Safari iOS | 16.4 | Didukung | Address bar, flip kartu, ketajaman SVG; 30fps pada mode hemat daya |
| Browser dalam aplikasi (mis. Instagram) | Mengikuti OS | Berisiko | Wajib diuji langsung |
| Internet Explorer, browser sangat lama | | Tidak didukung | |

### 7.3 Ukuran layar (hasil hitungan, px)

| Viewport | Contoh | Roda (tengah) | Lebar bingkai | Tepi atas roda di awal |
|---|---|---|---|---|
| 1920×960 | Monitor | 720 | 179 | 204 |
| 1440×780 | Laptop | 593 | 147 | 166 |
| 1366×650 | Laptop kecil | 494 | 123 | 138 |
| 820×1100 | Tablet | 720 | 179 | 329 |
| 390×750 | HP | 359 | 89 | 383 |
| 360×700 | HP kecil | 331 | 82 | 361 |
| 844×340 | HP landscape | 258 | 64 | 72 |

"Tepi atas roda" diukur dari atas layar. Angka kecil berarti sedikit ruang untuk judul.

**Laptop.** Hover memperkaya pengalaman dan ruang lapang. Namun teks pembuka berakhir di sekitar 290px, sehingga menimpa roda (T-04).

**HP.** Judul dan roda terpisah pada posisi potret, meski sempit di layar 360px. Bingkai cukup besar untuk diketuk. Hover tidak ada, jadi foto aktif ditentukan oleh posisi roda. Teks tengah 12px perlu dicek keterbacaannya. Landscape bertumpuk (T-06).

### 7.4 Performa

| Area | Risiko | Mitigasi |
|---|---|---|
| Foto besar | Muat lambat, scroll tersendat | WebP, ±800px, di bawah 150KB |
| Filter saturasi di SVG | Repaint saat berganti bingkai | Jika patah-patah, tumpuk dua versi foto dan animasikan opacity |
| Animasi `clip-path` | Berat di HP lama | Ganti dengan lingkaran yang diskalakan |
| Blur navbar | Beban GPU | Latar solid sebagai cadangan |

**Target:** LCP di bawah 2,5 detik, INP di bawah 200 md, CLS di bawah 0,1.

### 7.5 Aksesibilitas

- Bingkai roda dan navbar bisa dipakai dengan keyboard.
- Reduced motion mematikan animasi scroll, Lenis, ayunan, dan transisi kartu. Typewriter masih berjalan (T-08).
- Judul typewriter tetap dibaca utuh oleh pembaca layar.
- Label alternatif foto saat ini hanya nama bulan; perlu deskripsi per foto.

---

## 8. Temuan dan risiko

| ID | Tingkat | Temuan | Status / saran |
|---|---|---|---|
| T-01 | Tinggi | Ukuran awal roda tidak terhitung karena SVG tidak punya `offsetWidth` | **Diperbaiki** di versi ini |
| T-02 | Sedang | Navbar menyusut menjadi paling lebar setengah layar | **Diperbaiki** |
| T-03 | Sedang | Next.js 15 mendekati akhir dukungan (31 Januari 2027) | **Dinaikkan ke 16**, build lolos |
| T-04 | Sedang | Teks pembuka menimpa roda di laptop | Terbuka. Pindahkan judul ke dalam lengkung roda di kiri bawah, seperti referensi |
| T-05 | Rendah | Angka gelap gantungan di atas Slate hanya 2,2:1 | Terbuka. Ubah ke putih saat latar gelap |
| T-06 | Sedang | HP landscape: judul dan roda bertumpuk | Terbuka. Buat tata letak dua kolom |
| T-07 | Rendah | Tombol navbar ±35px, di bawah anjuran 44px | Terbuka. Tambah padding vertikal di HP |
| T-08 | Rendah | Typewriter aktif saat reduced motion | Terbuka. Tampilkan teks langsung |
| T-09 | Keputusan | 13 tujuan navbar, permintaan 12 halaman | Lihat 3.3 |

---

## 9. Rencana uji

| No | Langkah | Hasil yang diharapkan | Laptop | HP |
|---|---|---|---|---|
| 1 | Muat ulang halaman | Judul dan roda muncul, lalu gantungan memantul | ☐ | ☐ |
| 2 | Lihat posisi awal | Roda terlihat sekitar 1/4 di kiri bawah | ☐ | ☐ |
| 3 | Scroll pelan | Lingkaran membuka, roda ke tengah | ☐ | ☐ |
| 4 | Scroll sampai habis | Roda berputar penuh, gantungan diam | ☐ | ☐ |
| 5 | Scroll balik ke atas | Semua mundur, teks pembuka kembali | ☐ | ☐ |
| 6 | Hover atau amati foto aktif | Hanya gambar yang membesar | ☐ | ☐ |
| 7 | Klik foto dan navbar | Kartu dikocok, dibalik, halaman terbuka | ☐ | ☐ |
| 8 | Geser navbar | Semua bulan bisa dicapai | ☐ | ☐ |
| 9 | Ubah ukuran atau putar layar | Roda menyesuaikan posisi | ☐ | ☐ |
| 10 | Aktifkan reduced motion | Situs tetap terbaca dan bisa dipakai | ☐ | ☐ |

**Format laporan masalah:** nomor uji, perangkat, browser dan versi, apa yang terlihat, tangkapan layar atau rekaman.

---

## 10. Publikasi

1. Unggah proyek ke repositori GitHub (sebaiknya privat).
2. Impor di Vercel atau hosting lain yang mendukung Next.js.
3. Uji lagi di tautan hasil deploy dengan HP asli.

**Privasi:** situs yang sudah online bisa dilihat siapa pun yang punya tautannya. Minta izin orang yang ada di foto, hapus data lokasi pada foto, dan pakai proteksi kata sandi bila hanya untuk kalangan dekat.

---

## 11. Tahapan berikutnya

| Tahap | Pekerjaan | Syarat lanjut |
|---|---|---|
| 1 | Uji Page 1, putuskan T-04 dan T-09 | Uji 1–10 lolos |
| 2 | Foto asli dan optimasi | Target performa tercapai |
| 3 | Page 2 | Putaran 360° dan parallax lolos uji |
| 4 | Page 3 | Tumpukan lancar di HP |
| 5 | Page 4–6 | Konsep disetujui |
| 6 | Template Page 7–12 | Semua halaman terisi |
| 7 | Publikasi | Uji lintas browser selesai |

---

## 12. Referensi

- [Next.js: browser yang didukung](https://nextjs.org/docs/architecture/supported-browsers)
- [Next.js: kebijakan dukungan](https://nextjs.org/support-policy)
- [Next.js: upgrade ke versi 16](https://nextjs.org/docs/app/guides/upgrading/version-16)
- [Lenis: dokumentasi dan keterbatasan](https://github.com/darkroomengineering/lenis)
- [GSAP: lisensi standar](https://gsap.com/standard-license)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
