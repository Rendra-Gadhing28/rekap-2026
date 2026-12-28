# Prompt Bertahap: Rekap 2026

## Cara pakai

1. Simpan **Konteks Induk** sebagai `AGENTS.md` atau `CLAUDE.md` di folder proyek, atau tempel di awal sesi baru.
2. Kirim **satu prompt per phase**, berurutan.
3. Uji sendiri hasilnya. Kalau sudah cocok, baru lanjut ke phase berikutnya.
4. Lampirkan gambar referensi pada Page 1 Phase 1.

Pola tiap halaman: **Phase 1 bentuk awal → Phase 2 implementasi → Phase 3 finishing.**

---

## Konteks Induk

```text
Kamu web designer dan front-end developer senior. Kita membuat website rekap foto kenangan tahun 2026.

Stack: Next.js 16 (App Router, JavaScript), React 19, GSAP + ScrollTrigger, Lenis, CSS biasa.
Proyek "rekap-2026" mungkin sudah ada. Baca dulu kodenya dan PANDUAN.md, lalu lanjutkan. Jangan tulis ulang dari nol. Kalau folder kosong, buat dari awal.

Struktur halaman: 12 halaman untuk 12 bulan. Page 1 (roda) adalah Januari di rute "/". Februari sampai Desember di /bulan/2 sampai /bulan/12.

Desain:
- Hangat, seperti bercerita ke teman dekat. Bahasa Indonesia santai.
- Warna: Paper #F4F4F5, Mist #D9DADD, Slate #545456, Ink #1F2023. Warna utama datang dari foto.
- Font: Oswald (judul), Nunito Sans (isi).
- Padding, margin, gap selalu kelipatan 4.
- Judul tiap halaman pakai typewriter.
- Saat foto aktif, hanya gambar yang zoom. Bingkainya tidak bergeser.
- Gantungan "20" dan "26" menetap di kanan atas, tidak ikut scroll.
- Navbar pil melayang seperti dock macOS.

Gerak: terasa dibuat manusia. Tiap gerak punya alasan, durasi dan jeda bervariasi, bounce hanya untuk gantungan. Jangan memberi fade-up seragam ke semua elemen.

Aturan kerja:
- Kerjakan hanya halaman dan phase yang diminta.
- Jangan membuka atau mengendalikan browser. Pengujian visual aku yang lakukan.
- Verifikasi cukup dengan npm run build.
- Hormati prefers-reduced-motion dan akses keyboard.
- Di akhir, laporkan: file yang berubah, hal yang harus aku uji, dan yang belum selesai. Lalu berhenti dan tunggu.
```

---

## Phase 0: Fondasi

```text
Periksa fondasi proyek, lengkapi yang belum ada: token warna dan spasi di globals.css, font, navbar, gantungan, komponen typewriter, Lenis yang tersambung ke ticker GSAP, dan transisi halaman "undian kartu" (dikocok, satu ditarik, dibalik menampilkan nama bulan, membesar, halaman terbuka).

Sesuaikan rute: "/" adalah Januari, navbar berisi 12 bulan (tanpa tombol "Awal"), /bulan/1 dialihkan ke "/".

Selesai jika: build lolos dan semua bulan bisa dibuka dari navbar.
```

---

## Page 1: Januari, Roda Cerita

### Phase 1: Bentuk awal

```text
Page 1, Phase 1. Fokus komposisi diam, ikuti gambar referensi terlampir.

- Roda besar berpusat di sudut kiri bawah, hanya sekitar 1/4 yang terlihat.
- 12 bingkai sektor cincin: sisi dalam pendek, sisi luar panjang, dipisah garis putih.
- Judul "Cerita kita" dan paragraf pembuka berada DI DALAM lengkung dalam, kiri bawah, tidak menimpa foto.
- Teks melengkung kecil mengikuti busur dalam (SVG textPath), misalnya "-kamera belakang 0.5-".
- Latar gradasi Paper ke Mist. Foto hitam putih.
- Gantungan 20 lebih tinggi, 26 lebih rendah.

Animasi yang sudah ada jangan dihapus.
Selesai jika: komposisi pas di 1440x780, 1366x650, 390x750, dan 360x700 (hitung dari CSS, jangan buka browser).
```

### Phase 2: Implementasi

```text
Page 1, Phase 2. Hidupkan komposisinya.

Saat masuk:
1. Judul fade sambil turun, lalu roda.
2. Setelah keduanya selesai, gantungan jatuh dengan bounce, bergantian, lalu berayun pelan.

Saat scroll (jarak 1200px, stage sticky, scrub halus):
1. Teks pembuka memudar.
2. Masking lingkaran Slate membuka, roda pindah ke tengah dan mengecil.
3. Nama bulan dan cerita muncul di tengah roda.
4. Roda berputar 360 derajat. Bingkai di posisi atas jadi aktif: berwarna dan zoom.

Klik atau Enter pada bingkai membuka bulannya lewat transisi kartu. Januari cukup kembali ke atas.
Selesai jika: scroll balik memutar mundur dengan mulus dan ukuran dihitung ulang saat layar berubah.
```

### Phase 3: Finishing

```text
Page 1, Phase 3. Rapikan tanpa menambah fitur.

- Angka dan tali gantungan berubah putih saat latar gelap.
- HP landscape: tata letak dua kolom agar teks dan roda tidak bertumpuk.
- Target sentuh navbar minimal 44px di HP.
- Reduced motion: judul langsung tampil tanpa typewriter.
- Tiap foto punya deskripsi alternatif di lib/months.js.
- Siapkan foto WebP sekitar 800px, di bawah 150KB.

Selesai jika: build lolos. Beri aku daftar uji singkat untuk laptop dan HP.
```

---

## Page 2: Februari, Putar Lalu Jalan

### Phase 1: Bentuk awal

```text
Page 2, Phase 1. Buat susunan diam di /bulan/2.

- Judul "Jalan-jalan yang nggak ada di jadwal", latar #E8E4DC.
- Satu roda di layar pertama.
- Di bawahnya 3 baris, masing-masing 6 photostrip (3 bingkai per strip), disusun zigzag.
- HP: strip sekitar 96px, baris boleh melebar di dalam wadah yang terpotong. Halaman tidak boleh bisa digeser ke samping.

Data foto taruh di lib, pakai gambar pengganti.
Selesai jika: 18 strip tampil rapi dan build lolos.
```

### Phase 2: Implementasi

```text
Page 2, Phase 2.

- Roda di-pin. Selama pin, scroll hanya memutar roda 0 sampai 360 derajat.
- Setelah genap 360, pin dilepas dan halaman baru bergerak.
- Photostrip memakai parallax translateY(scroll * 0.3), arah berselang-seling.
- Batasi pergeseran agar strip tidak bertabrakan antar baris.
- Gantungan tetap diam.

Selesai jika: halaman tidak bisa turun sebelum putaran penuh dan scroll balik memutar mundur.
```

### Phase 3: Finishing

```text
Page 2, Phase 3.

- Lazy load untuk foto di bawah layar pertama.
- Zoom gambar saat hover, fokus, atau tap.
- Tambah 1 kalimat hangat di tiap baris.
- Reduced motion: tanpa pin dan parallax, semua foto tetap terlihat.
- Bersihkan ScrollTrigger saat pindah halaman.

Selesai jika: build lolos dan ada daftar uji.
```

---

## Page 3: Maret, Tumpukan Cerita

### Phase 1: Bentuk awal

```text
Page 3, Phase 1. Di /bulan/3, latar #DDE4E8, judul "Disimpan satu-satu".
Susun 6 kartu berurutan ke bawah, tiap kartu satu foto dan satu kutipan pendek buatan sendiri yang hangat.
Desktop: foto dan kutipan berdampingan. HP: foto di atas, kutipan di bawah.
Selesai jika: semua kartu terbaca tanpa animasi.
```

### Phase 2: Implementasi

```text
Page 3, Phase 2.
Kartu memakai position sticky dengan jarak atas 96px + urutan x 16px. Kartu lama mengecil 0.04 tiap tertimpa kartu baru (ScrollTrigger scrub).
Kutipan muncul saat kartunya sampai di atas.
Selesai jika: tumpukan mulus dua arah dan kartu terakhir tidak terpotong.
```

### Phase 3: Finishing

```text
Page 3, Phase 3.
Beri kemiringan acak kecil yang tetap (maksimal 2 derajat) dan bayangan tipis. Pastikan kutipan muat di layar 360x700. Reduced motion: kartu jadi daftar biasa.
Selesai jika: build lolos dan ada daftar uji.
```

---

## Page 4: April, Meja Kenangan (usulan)

### Phase 1: Bentuk awal

```text
Page 4, Phase 1. Di /bulan/4, latar #E9DFE0, judul "Berantakan, tapi sayang dibuang".
Susun 8 polaroid seperti berserakan di meja, posisi tetap (bukan acak tiap muat). HP: satu tumpukan di tengah.
Selesai jika: semua foto terjangkau dan tidak keluar layar.
```

### Phase 2: Implementasi

```text
Page 4, Phase 2.
Desktop: polaroid bisa digeser (GSAP Draggable) dan diklik untuk dibalik, menampilkan catatan di belakangnya.
HP: geser kartu teratas ke samping untuk melihat berikutnya, scroll halaman tidak terganggu.
Selesai jika: bisa juga dipakai dengan keyboard.
```

### Phase 3: Finishing

```text
Page 4, Phase 3.
Tambah tombol "rapikan lagi", bayangan yang berubah saat kartu diangkat, dan cek catatan panjang tidak meluber.
Selesai jika: build lolos dan ada daftar uji.
```

---

## Page 5: Mei, Rol Film (usulan)

### Phase 1: Bentuk awal

```text
Page 5, Phase 1. Di /bulan/5, latar #DFE6DC, judul "Hari-hari biasa".
Buat rol film horizontal berisi 10 bingkai, dengan lubang film dari CSS dan tanggal di tepinya.
Selesai jika: rol tampil utuh di dalam wadah tanpa membuat halaman melebar.
```

### Phase 2: Implementasi

```text
Page 5, Phase 2.
Pin halaman, scroll ke bawah menggeser rol ke samping. Bingkai yang di tengah berwarna dan zoom. HP: satu bingkai per layar.
Selesai jika: pin lepas tepat di bingkai terakhir.
```

### Phase 3: Finishing

```text
Page 5, Phase 3.
Tambah cerita pendek di bawah bingkai aktif. Fokus keyboard menggeser rol ke bingkai itu. Reduced motion: daftar vertikal.
Selesai jika: build lolos dan ada daftar uji.
```

---

## Page 6: Juni, Setengah Jalan (usulan)

### Phase 1: Bentuk awal

```text
Page 6, Phase 1. Di /bulan/6, latar #E5E0EC, judul "Eh, sudah separuh".
Susun mozaik foto Januari sampai Juni: 6 kolom di desktop, 4 kolom di HP. Tentukan satu foto sebagai titik fokus.
Selesai jika: mozaik rapi tanpa celah aneh.
```

### Phase 2: Implementasi

```text
Page 6, Phase 2.
Awalnya foto fokus memenuhi layar. Scroll membuat tampilan mundur sampai seluruh mozaik terlihat, lalu muncul pesan tengah tahun.
Selesai jika: foto fokus tetap tajam saat besar dan gerak bisa mundur.
```

### Phase 3: Finishing

```text
Page 6, Phase 3.
Muat versi foto kecil untuk keping dan versi besar hanya untuk foto fokus. Reduced motion: langsung tampil mozaik.
Selesai jika: build lolos dan ada daftar uji.
```

---

## Page 7–12: Template

Kerjakan setelah Page 1–6 lolos uji.

### Phase 1: Bentuk awal

```text
Page 7-12, Phase 1.
Ubah Page 1-6 menjadi 6 komponen template yang menerima data: foto, judul, cerita, latar, arah. Tampilan Page 1-6 tidak boleh berubah.
Selesai jika: build lolos dan Page 1-6 berjalan seperti sebelumnya.
```

### Phase 2: Implementasi

```text
Page 7-12, Phase 2. Pasang template dengan variasi:
- Juli: roda, di kanan, putaran terbalik, latar #EDE6DA
- Agustus: parallax, 2 baris, strip lebih besar, #D8E2E2
- September: tumpukan, kartu masuk miring, #EADCD3
- Oktober: meja, tekstur kain dari CSS, #D9E1EC
- November: rol film, arah kanan ke kiri, #E6E9DA
- Desember: mozaik setahun penuh dan pesan penutup, #DEDCE3
Tulis judul dan cerita hangat yang berbeda tiap bulan.
Selesai jika: 12 bulan bisa dibuka dan tidak ada kode yang disalin.
```

### Phase 3: Finishing

```text
Finishing seluruh situs.
Periksa konsistensi spasi kelipatan 4, kontras, reduced motion, keyboard, pembersihan ScrollTrigger saat pindah halaman, dan ukuran foto. Perbarui PANDUAN.md. Siapkan untuk deploy, ingatkan aku soal privasi foto.
Selesai jika: build lolos dan ada daftar uji lengkap untuk Chrome, Edge, Firefox, Safari, dan HP.
```
