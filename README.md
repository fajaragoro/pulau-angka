# Pulau Angka

Aplikasi web "Pulau Angka": program 30 hari untuk anak SD kelas 1–6. Tiga program dalam satu aplikasi:
**Penjumlahan & Pengurangan sampai 20** (kelas 1–2) dan **Perkalian 1–10** (kelas 3–6) — satu paket, kode lama —
serta **Pembagian & KPK-FPB** (kelas 5–6, bisa kelas 4), dijual terpisah dengan kodenya sendiri.
Aplikasi statis (tanpa backend), semua data anak tersimpan di browser (IndexedDB), bisa dipasang sebagai PWA dan jalan offline.

## Menjalankan

```bash
npm install
npm run dev      # pengembangan
npm test         # unit test logika inti
npm run build    # hasil di folder dist/
```

## Konfigurasi (`.env`)

| Variabel | Fungsi |
| --- | --- |
| `VITE_ACCESS_CODE` | Kode lama: membuka Penjumlahan + Perkalian (default `3016`). |
| `VITE_CODE_BAGI` | Kode program Pembagian & KPK-FPB (default `5024`). |
| `VITE_CODE_PAKET` | Kode paket: membuka semua program (default `7350`). |
| `VITE_PRICE_BAGI`, `VITE_PAYMENT_URL_BAGI` | Harga & link bayar Pembagian (placeholder; link kosong = `VITE_PAYMENT_URL`). |
| `VITE_PRICE_PAKET`, `VITE_PAYMENT_URL_PAKET` | Harga & link bayar paket (placeholder). |
| `VITE_KEEP_OLD_USERS` | `true`: pengguna lama tetap masuk setelah kode diganti. `false`: semua diminta kode baru. |
| `VITE_PAYMENT_URL` | Link halaman pembayaran (Mayar/Lynk/Scalev). |
| `VITE_CF_ANALYTICS_TOKEN` | Token Cloudflare Web Analytics; kosong = analytics mati. |

Nilai di `.env` ikut ter-build ke frontend, jadi bukan rahasia. Di Cloudflare Pages nilainya bisa ditimpa lewat
Settings → Environment variables, lalu deploy ulang.

## Deploy ke Cloudflare Pages

1. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pilih repo ini.
2. Production branch: `main`. Build command: `npm run build`. Build output directory: `dist`.
3. Setiap push ke `main` otomatis ter-deploy.

## Dua program

| | Penjumlahan (kelas 1–2) | Perkalian (kelas 3–6) |
| --- | --- | --- |
| Hook | 100 → 10 fakta inti | 100 → 15 fakta inti |
| Peta | tabel penjumlahan 0–9 | tabel perkalian 1–10 |
| Lancar | ≤ 4 detik | ≤ 3 detik |
| Tes awal/akhir | 45 fakta (tanpa +0) | 55 fakta |
| Pulau 4 | pengurangan sampai 18 lewat penjumlahan | fakta inti terakhir + fakta bandel |
| Khusus | semua soal & layar dibacakan, jurus dengan bola/jalan angka yang diketuk anak, gambar bola sampai lancar 2 hari | — |

- Program bawaan mengikuti kelas. Kelas 3–6 boleh memilih Penjumlahan; kelas 1–2 membuka Perkalian setelah 30 hari
  Penjumlahan selesai. Tiap profil menyimpan progres terpisah per program (`StoredProfile.tracks`).
- Data dari versi lama (tanpa program) otomatis dipindah ke program Perkalian saat aplikasi dibuka.
- Definisi program ada di `src/core/programs/` (`kali.ts`, `tambah.ts`); modul baru cukup menambah satu `Program`.

## Kode akses per program

- Satu browser boleh memasukkan beberapa kode; semuanya tersimpan di `Account.keys`. Data versi lama (`Account.access`)
  tetap dibaca sebagai Penjumlahan + Perkalian, jadi pembeli lama tidak kehilangan akses atau progres.
- Kode tambahan dimasukkan di Area Orang Tua (di balik parent gate). Penawaran program yang belum dibeli juga hanya
  ada di sana; alur anak hanya menampilkan program yang sudah terbuka.
- `VITE_KEEP_OLD_USERS=true`: kode yang sudah diganti tetap berlaku dengan program saat kode itu dimasukkan.

## Program Pembagian & KPK-FPB

- Demo gratis khusus: `/?program=bagi` (pilihan kelas 5–6). Beranda biasa tidak berubah.
- Hook: 100 soal pembagian dasar → **tinggal 15 keluarga** (25 soal inti), dibuktikan di `src/core/bagi.test.ts`.
- Sesi harian maksimal **5 menit** (program lama tetap 3 menit). Lancar fakta ≤ 4 detik.
- Pulau 1–2: pembagian lewat keluarga perkalian + pembagian bersisa. Pulau 3: perkalian bersusun & porogapit.
  Pulau 4: faktor, kelipatan, prima, pohon faktor, FPB, KPK, soal cerita. Hari 29–30: tes akhir (format tes awal).
- Soal prosedur memakai kunci keterampilan (`#p31` dll.) dan lembar kerja (`src/core/work.ts`): anak mengisi kotak per
  langkah; kesalahan dikenali per jenis (lupa simpan, salah turunkan, lupa 0, KPK/FPB tertukar, ...) untuk Kartu Ingat
  dan Rapor Guru. "Hafal" untuk fakta dasar, "terampil" untuk prosedur.
- Mesinnya generik (`Program.skills`, `Program.work`, `capMs`): program baru (mis. Pecahan) cukup menambah satu config.

## Struktur

- `src/core/` — logika murni + unit test: fakta (`facts`), penilaian & Leitner (`mastery`), kurikulum 30 hari
  (`curriculum`), jurus (`jurus`), penyusun sesi & incremental rehearsal & ronde bonus (`session`),
  progres/ujian/streak/peta (`progress`), Rapor Guru (`report`), cadangan & kode akses (`backup`).
- `src/storage/` — IndexedDB.
- `src/ui/` — layar React: demo, kode akses, profil, sesi, bonus, rapor, sertifikat, area orang tua, privasi.
- `src/config.ts` — satu tempat untuk kode akses, link pembayaran, harga.

## Aturan utama yang diterapkan

- Lancar = benar dan tombol angka pertama ditekan ≤ 3 detik. Hafal = lancar di 3 hari berbeda.
- Review Leitner 1, 2, 4, 7 hari; jawaban salah muncul lagi 3 soal kemudian.
- Sesi harian hard cap 180 detik. Satu sesi wajib per hari; akselerasi boleh sampai 3 hari kurikulum per hari kalender. Soal bertipe tes (tes awal,
  ujian pulau, tes akhir) otomatis dilewati setelah 6 detik.
- Ujian pulau lulus di 80%. Gagal → ulangan khusus → ujian ulang → (gagal lagi) ulangan → lanjut; jadwal mundur.
- Bolos tidak melewatkan materi, hanya memutus streak.
- Ronde Bonus: 60 detik, maksimal 3 per hari, setelah sesi harian selesai.
- Jurus dibacakan dengan suara (Web Speech API, bahasa Indonesia, suara bawaan perangkat). Di akhir tiap jurus
  anak memilih "Paham!" atau "Belum paham, ulangi". Waktu jurus yang dihitung ke sesi paling banyak 60 detik.
- Remedial: setelah sesi harian, soal hari itu bisa diulang maksimal 2 kali. Hasilnya masuk data penguasaan,
  tetapi tidak membuka hari baru dan tidak mengubah peta tes awal/akhir. Lulus ujian saat remedial membatalkan
  ulangan khusus.
- Pergi ke Kantin: 10 soal cerita (harga, total, kembalian) memakai perkalian yang sudah dipelajari; tanpa
  batas waktu dan tidak mengubah data penguasaan.
- Kartu Ingat: saat anak salah (di luar tes), waktu berhenti, jawaban + satu kalimat jurus ditampilkan dan
  dibacakan, lalu anak mengetik ulang dari ingatan sebelum lanjut. Tombol "Lihat jurus" juga menghentikan waktu.
- Urutan sesi: jurus dipelajari dulu (tanpa jam), anak menekan "Mulai soal!", baru tes awal/pemanasan dan latihan.
- Peta Perjalanan: 30 pulau (satu per hari) dengan perahu di pulau hari ini; pulau yang sudah dilewati bisa
  diketuk untuk mengulang jurus hari itu.
- Pergi ke Kantin: 10 soal bertingkat (mudah → sedang → sulit) berisi perkalian, pembagian, dan kembalian.
