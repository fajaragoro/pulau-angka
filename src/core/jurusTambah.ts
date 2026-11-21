import type { FactId } from './types';
import { answerOf, opOf, parseFact } from './facts';
import type { Jurus } from './jurus';

/*
 * Jurus penjumlahan & pengurangan untuk kelas 1–2.
 * Gaya guru TK: satu kalimat pendek per layar, semuanya dibacakan, dan anak ikut
 * melakukan langkahnya (menggeser bola, melompat di jalan angka) sebelum bisa lanjut.
 */

export const jurusNolSatu = (n = 6): Jurus => ({
  id: 't-nol-satu',
  title: 'Jurus Tetap & Maju Satu',
  steps: [
    { say: `Ini ${n} bola.`, vis: { t: 'tf', top: n } },
    { say: `Tambah nol artinya tidak ditambah apa-apa. Tetap ${n}.`, vis: { t: 'eq', lines: [`${n} + 0 = ${n}`] } },
    { say: `Tambah satu artinya maju satu langkah. Ketuk tombol lompat!`, vis: { t: 'line', from: n, hops: [1], tap: true } },
    { say: `Dari ${n}, maju satu, jadi ${n + 1}.`, vis: { t: 'eq', lines: [`${n} + 1 = ${n + 1}`, `1 + ${n} = ${n + 1}`] } },
  ],
});

export const jurusDua = (n = 5): Jurus => ({
  id: 't-dua',
  title: 'Jurus Lompat Dua',
  steps: [
    { say: `Tambah dua artinya lompat dua kali. Kita mulai dari ${n}.`, vis: { t: 'line', from: n, hops: [] } },
    { say: 'Ketuk tombol lompat dua kali!', vis: { t: 'line', from: n, hops: [1, 1], tap: true } },
    { say: `${n}, lalu ${n + 1}, lalu ${n + 2}. Jadi ${n} tambah 2 sama dengan ${n + 2}.`, vis: { t: 'eq', lines: [`${n} + 2 = ${n + 2}`] } },
  ],
});

export const jurusBalik = (a = 2, b = 8): Jurus => ({
  id: 't-balik',
  title: 'Jurus Mulai dari yang Besar',
  steps: [
    { say: `${a} tambah ${b}. Mana yang lebih besar? ${b}!`, vis: { t: 'eq', lines: [`${a} + ${b}`] } },
    { say: `Mulai dari yang besar, ${b}. Lalu lompat ${a} kali.`, vis: { t: 'line', from: b, hops: Array(a).fill(1), tap: true } },
    { say: `Dibalik pun hasilnya sama. ${a} tambah ${b} sama dengan ${b} tambah ${a}.`, vis: { t: 'eq', lines: [`${a} + ${b} = ${b} + ${a}`, `= ${a + b}`] } },
  ],
});

export const jurusKotak10 = (n = 7): Jurus => ({
  id: 't-kotak10',
  title: 'Jurus Kotak Sepuluh',
  steps: [
    { say: 'Ini kotak sepuluh. Ada sepuluh rumah untuk bola.', vis: { t: 'tf', top: 0 } },
    { say: `Ada ${n} bola. Lihat, ${10 - n} rumah masih kosong.`, vis: { t: 'tf', top: n } },
    { say: `Isi rumah yang kosong! Ketuk bola biru di bawah.`, vis: { t: 'tf', top: n, bottom: 10 - n, move: 10 - n } },
    { say: 'Kotak penuh artinya sepuluh. Tidak perlu dihitung satu-satu lagi!', vis: { t: 'tf', top: 10, caption: 'Penuh = 10' } },
  ],
});

export const jurusTeman10 = (a = 3, b = 7): Jurus => ({
  id: 't-teman10',
  title: 'Jurus Teman Sepuluh',
  steps: [
    { say: `Kotak berisi ${a} bola. Isi sampai penuh! Ketuk bola biru.`, vis: { t: 'tf', top: a, bottom: b, move: b } },
    { say: `${a} dan ${b} adalah teman sepuluh. Kalau digabung jadi 10.`, vis: { t: 'eq', lines: [`${a} + ${b} = 10`, `${b} + ${a} = 10`] } },
    { say: 'Ini semua teman sepuluh. Hafalkan ya!', vis: { t: 'eq', lines: ['1 + 9   2 + 8', '3 + 7   4 + 6', '5 + 5'] } },
  ],
});

export const jurusDobel = (n = 4): Jurus => ({
  id: 't-dobel',
  title: 'Jurus Kembar',
  steps: [
    n <= 5
      ? { say: `Angkat ${n} jari di tangan kiri, dan ${n} jari di tangan kanan. Sama banyak. Kembar!`, vis: { t: 'hands', l: n, r: n } }
      : { say: `${n} bola di atas, ${n} bola di bawah. Sama banyak. Kembar!`, vis: { t: 'tf', top: n, bottom: n } },
    { say: `Kembar ${n} dan ${n} jadi ${n * 2}.`, vis: { t: 'eq', lines: [`${n} + ${n} = ${n * 2}`] } },
    { say: 'Ini kembar yang lain. Ucapkan bersama!', vis: { t: 'eq', lines: n <= 5 ? ['1 + 1 = 2   2 + 2 = 4', '3 + 3 = 6   4 + 4 = 8', '5 + 5 = 10'] : ['6 + 6 = 12', '7 + 7 = 14', '8 + 8 = 16', '9 + 9 = 18'] } },
  ],
});

export const jurusDobelPlus = (a = 4): Jurus => ({
  id: 't-dobel1',
  title: 'Jurus Kembar Tambah Satu',
  steps: [
    { say: `${a} tambah ${a + 1}. Angkanya hampir kembar!`, vis: { t: 'tf', top: a, bottom: a + 1 } },
    { say: `Kembar ${a} dulu: ${a} tambah ${a} sama dengan ${a * 2}.`, vis: { t: 'eq', lines: [`${a} + ${a} = ${a * 2}`] } },
    { say: `Lalu tambah satu lagi. Jadi ${a * 2 + 1}.`, vis: { t: 'eq', lines: [`${a} + ${a} = ${a * 2}`, `${a * 2} + 1 = ${a * 2 + 1}`, `${a} + ${a + 1} = ${a * 2 + 1}`] } },
  ],
});

export const jurusSembilan = (b = 5): Jurus => ({
  id: 't-sembilan',
  title: 'Jurus Sembilan Pinjam Satu',
  steps: [
    { say: `9 tambah ${b}. Sembilan itu kurang satu untuk jadi sepuluh.`, vis: { t: 'tf', top: 9, bottom: b } },
    { say: 'Pinjam satu bola dari bawah. Ketuk satu bola biru!', vis: { t: 'tf', top: 9, bottom: b, move: 1 } },
    { say: `Sekarang ada 10 dan ${b - 1}. Jadi 1${b - 1}.`, vis: { t: 'eq', lines: [`10 + ${b - 1} = ${10 + b - 1}`, `9 + ${b} = ${9 + b}`] } },
  ],
});

/** Jembatan sepuluh: genapkan angka besar ke 10, sisanya ditempel. */
export const jurusJembatan = (big = 8, small = 5): Jurus => {
  const need = 10 - big;
  const rest = small - need;
  return {
    id: 't-jembatan',
    title: 'Jurus Jembatan Sepuluh',
    steps: [
      { say: `${big} tambah ${small}. Kotak atas berisi ${big}. Masih kurang ${need} supaya penuh.`, vis: { t: 'tf', top: big, bottom: small } },
      { say: `Pindahkan ${need} bola biru ke atas. Ketuk bolanya!`, vis: { t: 'tf', top: big, bottom: small, move: need } },
      { say: `Atas penuh jadi 10. Di bawah sisa ${rest}.`, vis: { t: 'tf', top: 10, bottom: rest } },
      { say: `10 tambah ${rest} sama dengan 1${rest}. Jadi ${big} tambah ${small} sama dengan ${big + small}.`, vis: { t: 'eq', lines: [`${big} + ${need} = 10`, `10 + ${rest} = ${10 + rest}`, `${big} + ${small} = ${big + small}`] } },
    ],
  };
};

export const jurusDobelTengah = (a = 3, b = 5): Jurus => {
  const m = (a + b) / 2;
  return {
    id: 't-tengah',
    title: 'Jurus Bagi Rata',
    steps: [
      { say: `${a} tambah ${b}. Ambil satu bola dari ${b}, berikan ke ${a}.`, vis: { t: 'tf', top: a, bottom: b } },
      { say: `Sekarang jadi ${m} dan ${m}. Kembar!`, vis: { t: 'tf', top: m, bottom: m } },
      { say: `Kembar ${m} sama dengan ${m * 2}. Jadi ${a} tambah ${b} sama dengan ${a + b}.`, vis: { t: 'eq', lines: [`${a} + ${b} = ${m} + ${m}`, `= ${a + b}`] } },
    ],
  };
};

export const jurusKurangKecil = (c = 7, b = 2): Jurus => ({
  id: 't-kurang-kecil',
  title: 'Jurus Mundur',
  steps: [
    { say: b === 0 ? `Kurang nol artinya tidak diambil apa-apa. Tetap ${c}.` : `Kurang artinya mundur. Kita di ${c}. Ketuk tombol lompat untuk mundur ${b} kali.`, vis: b === 0 ? { t: 'eq', lines: [`${c} − 0 = ${c}`] } : { t: 'line', from: c, hops: Array(b).fill(-1), tap: true } },
    { say: `Jadi ${c} kurang ${b} sama dengan ${c - b}.`, vis: { t: 'eq', lines: [`${c} − ${b} = ${c - b}`] } },
  ],
});

export const jurusKurang10 = (b = 3): Jurus => ({
  id: 't-kurang10',
  title: 'Jurus Teman Sepuluh Mundur',
  steps: [
    { say: `Ada 10 bola. Ambil ${b} bola. Ketuk bola merah!`, vis: { t: 'tf', top: 10, remove: b } },
    { say: `Sisa ${10 - b}. Ingat, ${b} dan ${10 - b} itu teman sepuluh!`, vis: { t: 'eq', lines: [`${b} + ${10 - b} = 10`, `10 − ${b} = ${10 - b}`] } },
  ],
});

export const jurusKeluarga = (c = 8, b = 5): Jurus => {
  const a = c - b;
  return {
    id: 't-keluarga',
    title: 'Jurus Keluarga Angka',
    steps: [
      { say: `${a}, ${b}, dan ${c} adalah satu keluarga.`, vis: { t: 'tf', top: a, bottom: b, caption: `${a} dan ${b} jadi ${c}` } },
      { say: `${a} tambah ${b} sama dengan ${c}.`, vis: { t: 'eq', lines: [`${a} + ${b} = ${c}`] } },
      { say: `Jadi kalau ${c} kurang ${b}, sisanya ${a}. Ambil ${b} bola biru!`, vis: { t: 'tf', top: c, remove: b } },
      { say: `Pengurangan itu penjumlahan yang dibalik.`, vis: { t: 'eq', lines: [`${a} + ${b} = ${c}`, `${c} − ${b} = ${a}`] } },
    ],
  };
};

/** Pengurangan belasan lewat penjumlahan: c − b → "b + berapa = c?" */
export const jurusKurangBelasan = (c = 13, b = 8): Jurus => {
  const toTen = 10 - b;
  const after = c - 10;
  return {
    id: 't-kurang-belasan',
    title: 'Jurus Naik Tangga',
    steps: [
      { say: `${c} kurang ${b}. Jangan mundur! Kita naik dari ${b} ke ${c}.`, vis: { t: 'eq', lines: [`${b} + ? = ${c}`] } },
      { say: `Dari ${b} lompat ke 10. Ketuk tombol lompat!`, vis: { t: 'line', from: b, hops: [toTen], tap: true } },
      { say: `Itu ${toTen} langkah. Sekarang dari 10 lompat ke ${c}.`, vis: { t: 'line', from: 10, hops: [after], tap: true } },
      { say: `${toTen} tambah ${after} sama dengan ${toTen + after}. Jadi ${c} kurang ${b} sama dengan ${c - b}.`, vis: { t: 'eq', lines: [`${toTen} + ${after} = ${toTen + after}`, `${c} − ${b} = ${c - b}`] } },
    ],
  };
};

/** Pilih jurus yang paling cocok untuk satu fakta penjumlahan/pengurangan. */
export function jurusTambahFor(f: FactId): Jurus {
  const [a, b] = parseFact(f);
  if (opOf(f) === '-') {
    if (b <= 2) return jurusKurangKecil(a, b);
    if (a === 10) return jurusKurang10(b);
    if (a > 10) return jurusKurangBelasan(a, b);
    return jurusKeluarga(a, b);
  }
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  if (lo === 0 || lo === 1) return jurusNolSatu(hi === 0 ? 4 : hi);
  if (lo === 2) return hi > 2 ? jurusBalik(2, hi) : jurusDobel(2);
  if (hi === 9) return jurusSembilan(lo);
  if (a + b === 10) return jurusTeman10(lo, hi);
  if (lo === hi) return jurusDobel(lo);
  if (hi - lo === 1) return jurusDobelPlus(lo);
  if (lo + hi < 10) return (lo + hi) % 2 === 0 ? jurusDobelTengah(lo, hi) : jurusBalik(lo, hi);
  return jurusJembatan(hi, lo);
}

/** Satu kalimat pengingat untuk "kartu ingat". */
export function hintTambah(f: FactId): string {
  const [a, b] = parseFact(f);
  const ans = answerOf(f);
  if (opOf(f) === '-') {
    if (b === 0) return 'Kurang nol, tetap.';
    if (b <= 2) return `Mundur ${b} langkah dari ${a}.`;
    if (a === 10) return `${b} dan ${10 - b} teman sepuluh.`;
    if (a > 10) return `Dari ${b} ke 10 ada ${10 - b}, dari 10 ke ${a} ada ${a - 10}.`;
    return `${ans} + ${b} = ${a}.`;
  }
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  if (lo === 0) return 'Tambah nol, angkanya tetap.';
  if (lo === 1) return `Maju satu langkah dari ${hi}.`;
  if (lo === 2) return `Mulai dari ${hi}, lompat dua.`;
  if (hi === 9) return `Pinjam satu: 10 + ${lo - 1}.`;
  if (a + b === 10) return `${lo} dan ${hi} teman sepuluh.`;
  if (lo === hi) return `Kembar ${lo}.`;
  if (hi - lo === 1) return `Kembar ${lo} = ${lo * 2}, tambah 1.`;
  if (lo + hi < 10) return (lo + hi) % 2 === 0 ? `Bagi rata: ${(lo + hi) / 2} + ${(lo + hi) / 2}.` : `Mulai dari ${hi}, lompat ${lo}.`;
  return `${hi} + ${10 - hi} = 10, lalu tambah ${lo - (10 - hi)}.`;
}
