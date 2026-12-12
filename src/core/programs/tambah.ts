import type { FactId } from '../types';
import type { DayDef, Program } from '../program';
import { mid, parseFact, pid } from '../facts';
import {
  hintTambah,
  jurusBalik,
  jurusDobel,
  jurusDobelPlus,
  jurusDua,
  jurusJembatan,
  jurusKeluarga,
  jurusKotak10,
  jurusKurang10,
  jurusKurangBelasan,
  jurusKurangKecil,
  jurusNolSatu,
  jurusSembilan,
  jurusTambahFor,
} from '../jurusTambah';
import { buildKantinTambah } from '../kantin';
import { type Rng, shuffle } from '../util';

/* ---------- Fakta penjumlahan 0–9 (55 unik, a ≤ b) ---------- */

export const TAMBAH_FACTS: FactId[] = (() => {
  const out: FactId[] = [];
  for (let a = 0; a <= 9; a++) for (let b = a; b <= 9; b++) out.push(pid(a, b));
  return out;
})();

const where = (fn: (lo: number, hi: number) => boolean) =>
  TAMBAH_FACTS.filter((f) => {
    const [a, b] = parseFact(f);
    return fn(a, b);
  });

export const T_ZERO = where((lo) => lo === 0);
export const T_ONE = where((lo) => lo === 1);
export const T_TWO = where((lo) => lo === 2);
export const T_NINE = where((lo, hi) => lo >= 3 && hi === 9);
export const T_DOUBLES = where((lo, hi) => lo >= 3 && hi <= 8 && lo === hi);
export const T_NEAR = where((lo, hi) => lo >= 3 && hi <= 8 && hi - lo === 1);
/** 10 fakta inti = makhluk bandel penjumlahan. */
export const T_CORE = where((lo, hi) => lo >= 3 && hi <= 8 && hi - lo >= 2);
/** Fakta tes awal/akhir: tanpa +0 (45 fakta). */
const T_TEST = TAMBAH_FACTS.filter((f) => !T_ZERO.includes(f));

/* ---------- Fakta pengurangan c − b (hasil 0–9, c ≤ 18): 100 fakta ---------- */

export const KURANG_FACTS: FactId[] = (() => {
  const out: FactId[] = [];
  for (let c = 0; c <= 18; c++) for (let b = 0; b <= 9; b++) if (c - b >= 0 && c - b <= 9) out.push(mid(c, b));
  return out;
})();

const whereSub = (fn: (c: number, b: number) => boolean) =>
  KURANG_FACTS.filter((f) => {
    const [c, b] = parseFact(f);
    return fn(c, b);
  });

export const K_SMALL = whereSub((_, b) => b <= 2);
export const K_TEN = whereSub((c, b) => c === 10 && b >= 3);
export const K_FAMILY = whereSub((c, b) => c <= 9 && b >= 3);
export const K_TEEN_89 = whereSub((c, b) => c >= 11 && b >= 8);
export const K_TEEN_OTHER = whereSub((c, b) => c >= 11 && b >= 3 && b <= 7);

/* ---------- Kurikulum 30 hari ---------- */

const L = (day: number, island: number, title: string, extra: Partial<DayDef> = {}): DayDef => ({ day, island, kind: 'lesson', title, ...extra });
const R = (day: number, island: number, title = 'Review campur'): DayDef => ({ day, island, kind: 'review', title });
const E = (day: number, island: number): DayDef => ({ day, island, kind: 'exam', title: `Ujian Pulau ${island}` });
const nonDouble = (fs: FactId[]) =>
  fs.filter((f) => {
    const [a, b] = parseFact(f);
    return a !== b;
  });

export const TAMBAH_DAYS: DayDef[] = [
  L(1, 1, 'Tes awal 1 + Jurus Tetap & Maju Satu', { part: 0, jurus: 'nolSatu', teach: [...T_ZERO, ...T_ONE] }),
  L(2, 1, 'Tes awal 2 + Jurus Lompat Dua', { part: 1, jurus: 'dua', teach: T_TWO }),
  L(3, 1, 'Tes awal 3 + Jurus Mulai dari yang Besar', { part: 2, jurus: 'balik', pool: nonDouble([...T_ONE, ...T_TWO]) }),
  L(4, 1, 'Jurus Kotak Sepuluh', { jurus: 'kotak10', pool: [...T_ONE, ...T_TWO] }),
  L(5, 1, 'Jurus Teman Sepuluh', { newFacts: ['3+7', '4+6'] }),
  R(6, 1),
  E(7, 1),
  L(8, 2, 'Jurus Kembar (kecil)', { jurus: 'dobelKecil', teach: ['3+3', '4+4', '5+5'] }),
  L(9, 2, 'Jurus Kembar (besar)', { jurus: 'dobelBesar', teach: ['6+6', '7+7', '8+8'] }),
  L(10, 2, 'Jurus Kembar Tambah Satu', { jurus: 'dobel1', teach: ['3+4', '4+5'] }),
  L(11, 2, 'Kembar Tambah Satu (lanjutan)', { jurus: 'dobel1b', teach: ['5+6', '6+7', '7+8'] }),
  L(12, 2, 'Jurus Sembilan Pinjam Satu', { jurus: 'sembilan', teach: T_NINE }),
  R(13, 2, 'Review Pulau 2'),
  E(14, 2),
  L(15, 3, 'Jurus Jembatan Sepuluh', { newFacts: ['3+8', '4+8'] }),
  L(16, 3, 'Jembatan: 5+8 dan 6+8', { newFacts: ['5+8', '6+8'] }),
  L(17, 3, 'Jembatan: 4+7 dan 5+7', { newFacts: ['4+7', '5+7'] }),
  L(18, 3, 'Jurus Bagi Rata: 3+5 dan 3+6', { newFacts: ['3+5', '3+6'] }),
  L(19, 3, 'Jembatan campur', { jurus: 'jembatan', pool: T_CORE }),
  R(20, 3, 'Review Pulau 3'),
  E(21, 3),
  L(22, 4, 'Jurus Mundur: kurang 0, 1, 2', { jurus: 'kurangKecil', teach: K_SMALL }),
  L(23, 4, 'Sepuluh dikurangi', { jurus: 'kurang10', teach: K_TEN }),
  L(24, 4, 'Jurus Keluarga Angka', { jurus: 'keluarga', teach: K_FAMILY }),
  L(25, 4, 'Jurus Naik Tangga: kurang 9 dan 8', { jurus: 'tangga', teach: K_TEEN_89 }),
  L(26, 4, 'Naik Tangga: belasan lainnya', { jurus: 'tangga2', teach: K_TEEN_OTHER }),
  { day: 27, island: 4, kind: 'bandel', title: 'Fakta bandel pribadi' },
  E(28, 4),
  { day: 29, island: 5, kind: 'final', title: 'Tes akhir bagian 1', part: 0 },
  { day: 30, island: 5, kind: 'final', title: 'Tes akhir bagian 2', part: 1 },
];

function noAdjacentDup(items: FactId[], rng: Rng): FactId[] {
  let best = items;
  for (let i = 0; i < 30; i++) {
    best = shuffle(items, rng);
    if (best.every((f, j) => j === 0 || f !== best[j - 1])) break;
  }
  return best;
}

const ISLAND1 = [...T_ONE, ...T_TWO, '3+7', '4+6'];
const ISLAND2 = [...T_DOUBLES, ...T_NEAR, ...T_NINE];
const SUB_ALL = [...K_SMALL, ...K_TEN, ...K_FAMILY, ...K_TEEN_89, ...K_TEEN_OTHER];

const lo = (a: number, b: number) => Math.min(a, b);
const hi = (a: number, b: number) => Math.max(a, b);

/** Program Penjumlahan & Pengurangan sampai 20 (kelas 1–2). */
export const TAMBAH: Program = {
  id: 'tambah',
  name: 'Penjumlahan',
  subject: 'penjumlahan dan pengurangan sampai 20',
  grades: [1, 2],
  nums: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  sign: '+',
  facts: TAMBAH_FACTS,
  core: T_CORE,
  extra: KURANG_FACTS,
  fluentMs: 4000,
  testTimeoutMs: 7000,
  speak: true,
  days: TAMBAH_DAYS,
  islandNames: ['', 'Pulau Hitung', 'Pulau Kembar', 'Pulau Jembatan Sepuluh', 'Pulau Balik', 'Puncak Angka'],
  familyJurus: {
    nolSatu: () => jurusNolSatu(6),
    dua: () => jurusDua(5),
    balik: () => jurusBalik(2, 8),
    kotak10: () => jurusKotak10(7),
    dobelKecil: () => jurusDobel(4),
    dobelBesar: () => jurusDobel(7),
    dobel1: () => jurusDobelPlus(4),
    dobel1b: () => jurusDobelPlus(6),
    sembilan: () => jurusSembilan(5),
    jembatan: () => jurusJembatan(8, 6),
    kurangKecil: () => jurusKurangKecil(7, 2),
    kurang10: () => jurusKurang10(3),
    keluarga: () => jurusKeluarga(8, 5),
    tangga: () => jurusKurangBelasan(13, 8),
    tangga2: () => jurusKurangBelasan(12, 5),
  },
  jurusForFact: jurusTambahFor,
  hintForFact: hintTambah,
  examItems(island, rng) {
    if (island === 1) return shuffle([...shuffle(nonDouble([...T_ONE, ...T_TWO]), rng).slice(0, 14), '3+7', '4+6', '3+7', '4+6', '2+2', '1+1'], rng);
    if (island === 2) return noAdjacentDup([...ISLAND2, ...shuffle(ISLAND1, rng).slice(0, 2)], rng);
    if (island === 3) return noAdjacentDup([...T_CORE, ...T_CORE], rng);
    return shuffle([...shuffle(SUB_ALL, rng).slice(0, 12), ...shuffle(T_CORE, rng).slice(0, 8)], rng);
  },
  examPool: (island) => (island === 1 ? ISLAND1 : island === 2 ? ISLAND2 : island === 3 ? T_CORE : [...K_TEEN_89, ...K_TEEN_OTHER]),
  baselinePart: (part) => T_TEST.filter((_, i) => i % 3 === part),
  finalPart: (part) => T_TEST.filter((_, i) => i % 2 === part),
  cell: pid,
  capaian: 'Penjumlahan dan pengurangan bilangan cacah sampai 20 — Fase A (Elemen Bilangan)',
  materi: [
    { title: 'penjumlahan dengan 0, 1, dan 2', facts: [...T_ZERO, ...T_ONE, ...T_TWO] },
    { title: 'penjumlahan kembar, hampir kembar, dan tambah 9', facts: ISLAND2 },
    { title: 'penjumlahan jembatan sepuluh (fakta inti)', facts: T_CORE },
    { title: 'pengurangan sampai 18', facts: KURANG_FACTS, learnedOnly: true },
  ],
  secret: [
    { n: 100, text: 'Ini tabel penjumlahan 0 sampai 9. Setiap kotak adalah satu soal. Contoh: baris 3 dan kolom 4 → 3 + 4 = 7. Semuanya ada 100 soal. Banyak sekali…' },
    { n: 81, text: 'Tambah 0? Angkanya tetap: 5 + 0 = 5. Kotak hijau ini langsung beres!', gone: (a, b) => lo(a, b) === 0, jurus: () => jurusNolSatu(5) },
    { n: 64, text: 'Tambah 1? Maju satu langkah: 6 + 1 = 7. Beres!', gone: (a, b) => lo(a, b) === 1, jurus: () => jurusNolSatu(6) },
    { n: 49, text: 'Tambah 2? Lompat dua kali: 6 + 2 = 8. Beres!', gone: (a, b) => lo(a, b) === 2, jurus: () => jurusDua(6) },
    { n: 36, text: 'Tambah 9? Pinjam satu supaya jadi 10: 9 + 5 = 10 + 4 = 14. Beres!', gone: (a, b) => hi(a, b) === 9, jurus: () => jurusSembilan(5) },
    { n: 30, text: 'Kembar seperti 4 + 4 = 8 mudah diingat. Beres!', gone: (a, b) => a === b, jurus: () => jurusDobel(4) },
    { n: 20, text: 'Hampir kembar seperti 4 + 5: kembar 4 + 4 = 8, tambah 1 jadi 9. Beres!', gone: (a, b) => Math.abs(a - b) === 1, jurus: () => jurusDobelPlus(4) },
    { n: 10, text: '3 + 8 sama dengan 8 + 3, jadi cukup dihafal sekali. Tinggal 10 soal saja yang perlu dihafal!', gone: (a, b) => a > b, jurus: () => jurusBalik(3, 8) },
  ],
  kantin: buildKantinTambah,
  demo: {
    samples: ['1+6', '2+7', '4+4', '5+6', '3+9'],
    creature: '5+8',
    known: ['1+4', '2+6', '5+5', '1+8', '2+3', '4+4'],
    jurus: () => [jurusKotak10(8), jurusJembatan(8, 5)],
    perCore: 2,
  },
};
