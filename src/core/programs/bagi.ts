import type { FactId } from '../types';
import type { DayDef, Program } from '../program';
import { SKILL_NAMES, bid, parseFact } from '../facts';
import { hintBagi, jurusBagi9, jurusBagi25, jurusBagiFor, jurusCerita, jurusFaktor, jurusFpb, jurusK21, jurusK22, jurusKel110, jurusKelipatan, jurusKeluarga, jurusKpk, jurusP21, jurusP31, jurusP41, jurusPrima, jurusSisa } from '../jurusBagi';
import { buildKantinBagi } from '../kantin';
import { type Rng, shuffle } from '../util';
import { SKILLS, makeWork } from './bagiWork';

for (const s of SKILLS) SKILL_NAMES[s.id] = s.name;

/* ---------- Fakta pembagian: (pembagi × hasil) : pembagi, pembagi & hasil 1–10 = 100 fakta ---------- */

export const BAGI_NUMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** 100 fakta pembagian, baris = pembagi, kolom = hasil bagi. */
export const BAGI_FACTS: FactId[] = BAGI_NUMS.flatMap((d) => BAGI_NUMS.map((q) => bid(d, q)));

/** [pembagi, hasil] */
export const dq = (f: FactId): [number, number] => {
  const [p, d] = parseFact(f);
  return [d, p / d];
};

const where = (fn: (d: number, q: number) => boolean) => BAGI_FACTS.filter((f) => fn(...dq(f)));
const fam = (nums: number[]) => where((d, q) => nums.includes(d) || nums.includes(q));

export const CORE_NUMS_BAGI = [3, 4, 6, 7, 8];
/** 25 fakta inti = 15 keluarga perkalian inti, masing-masing 1 atau 2 soal pembagian. */
export const BAGI_CORE: FactId[] = where((d, q) => CORE_NUMS_BAGI.includes(d) && CORE_NUMS_BAGI.includes(q));
/** 75 fakta yang beres lewat jurus :1, :10, :2, :5, :9 dan keluarganya. */
export const BAGI_JURUS: FactId[] = BAGI_FACTS.filter((f) => !BAGI_CORE.includes(f));

/** Keluarga inti (a ≤ b): 15 keluarga. */
export const CORE_FAMILIES: [number, number][] = CORE_NUMS_BAGI.flatMap((a) => CORE_NUMS_BAGI.filter((b) => b >= a).map((b): [number, number] => [a, b]));

/** Fakta perkalian inti yang ikut dicek di tes awal/akhir (apakah fondasi perkalian sudah kuat). */
export const MULT_CHECK: FactId[] = ['6x7', '7x8', '6x8', '4x7', '3x8', '7x7'];

const P3_SKILLS = ['#k21', '#k22', '#p21', '#p31', '#p41'];
const P4_SKILLS = ['#faktor', '#kelipatan', '#prima', '#pohon', '#fpb', '#kpk', '#cerita'];
export const SKILL_IDS = SKILLS.map((s) => s.id);

/* ---------- Kurikulum 30 hari ---------- */

const L = (day: number, island: number, title: string, extra: Partial<DayDef> = {}): DayDef => ({ day, island, kind: 'lesson', title, ...extra });
const S = (day: number, island: number, title: string, jurus: string, skills: string[]): DayDef => L(day, island, title, { jurus, teach: skills, pool: skills });
const E = (day: number, island: number): DayDef => ({ day, island, kind: 'exam', title: `Ujian Pulau ${island}` });

export const BAGI_DAYS: DayDef[] = [
  L(1, 1, 'Tes awal 1 + Jurus Keluarga: bagi 1 & bagi 10', { part: 0, jurus: 'kel110', teach: fam([1, 10]) }),
  L(2, 1, 'Tes awal 2 + Jurus bagi 2 & bagi 5', { part: 1, jurus: 'bagi25', teach: fam([2, 5]) }),
  L(3, 1, 'Tes awal 3 + Jurus bagi 9', { part: 2, jurus: 'bagi9', teach: fam([9]) }),
  L(4, 1, 'Satu keluarga, tiga soal: 56', { jurus: 'keluarga', newFacts: ['56:8', '56:7'] }),
  L(5, 1, 'Keluarga 3 × 3 dan 3 × 4', { newFacts: ['9:3', '12:3', '12:4'] }),
  { day: 6, island: 1, kind: 'review', title: 'Review campur' },
  E(7, 1),
  L(8, 2, 'Keluarga 3 × 6 dan 3 × 7', { newFacts: ['18:3', '18:6', '21:3', '21:7'] }),
  L(9, 2, 'Angka 24 punya dua keluarga', { newFacts: ['24:3', '24:8', '24:4', '24:6'] }),
  L(10, 2, 'Keluarga kembar', { newFacts: ['16:4', '36:6', '49:7', '64:8'] }),
  L(11, 2, 'Keluarga 4 × 7 dan 4 × 8', { newFacts: ['28:4', '28:7', '32:4', '32:8'] }),
  L(12, 2, 'Keluarga 6 × 7 dan 6 × 8', { newFacts: ['42:6', '42:7', '48:6', '48:8'] }),
  S(13, 2, 'Pembagian bersisa', 'sisa', ['#sisa']),
  E(14, 2),
  S(15, 3, 'Perkalian bersusun pendek', 'k21', ['#k21']),
  S(16, 3, 'Perkalian bersusun panjang', 'k22', ['#k22']),
  S(17, 3, 'Porogapit', 'p21', ['#p21']),
  S(18, 3, 'Porogapit 3 angka', 'p31', ['#p31']),
  S(19, 3, 'Porogapit 4 angka & angka nol', 'p41', ['#p41']),
  { day: 20, island: 3, kind: 'review', title: 'Review Pulau 3' },
  E(21, 3),
  S(22, 4, 'Faktor', 'faktor', ['#faktor']),
  S(23, 4, 'Kelipatan', 'kelipatan', ['#kelipatan']),
  S(24, 4, 'Bilangan prima & pohon faktor', 'prima', ['#prima', '#pohon']),
  S(25, 4, 'FPB', 'fpb', ['#fpb']),
  S(26, 4, 'KPK', 'kpk', ['#kpk']),
  S(27, 4, 'Soal cerita: KPK atau FPB?', 'cerita', ['#cerita']),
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

const P1_CORE = ['56:8', '56:7', '9:3', '12:3', '12:4'];
const P2_CORE = BAGI_CORE.filter((f) => !P1_CORE.includes(f));

/** Tes awal/akhir: 40 fakta (25 inti + 15 jurus yang mewakili tiap keluarga), 13 keterampilan, 6 cek perkalian. */
export const TEST_FACTS: FactId[] = [...BAGI_CORE, ...['7:1', '40:10', '60:6', '16:2', '18:9', '35:5', '35:7', '45:5', '12:2', '16:8', '63:9', '36:4', '81:9', '25:5', '30:3']];
const split = (arr: FactId[], n: number, part: number) => arr.filter((_, i) => i % n === part);

const has = (...n: number[]) => (a: number, b: number) => n.includes(a) || n.includes(b);

/** Program Pembagian & KPK-FPB (kelas 4–6, prioritas 5–6). */
export const BAGI: Program = {
  id: 'bagi',
  name: 'Pembagian',
  subject: 'pembagian, bersusun, dan KPK-FPB',
  grades: [4, 5, 6],
  nums: BAGI_NUMS,
  sign: ':',
  facts: BAGI_FACTS,
  core: BAGI_CORE,
  extra: SKILL_IDS,
  fluentMs: 4000,
  testTimeoutMs: 7000,
  speak: false,
  days: BAGI_DAYS,
  islandNames: ['', 'Pulau Keluarga', 'Pulau Inti', 'Pulau Bersusun', 'Pulau KPK-FPB', 'Puncak Angka'],
  familyJurus: {
    kel110: jurusKel110,
    bagi25: jurusBagi25,
    bagi9: jurusBagi9,
    keluarga: jurusKeluarga,
    sisa: jurusSisa,
    k21: jurusK21,
    k22: jurusK22,
    p21: jurusP21,
    p31: jurusP31,
    p41: jurusP41,
    faktor: jurusFaktor,
    kelipatan: jurusKelipatan,
    prima: jurusPrima,
    fpb: jurusFpb,
    kpk: jurusKpk,
    cerita: jurusCerita,
  },
  jurusForFact: jurusBagiFor,
  hintForFact: hintBagi,
  examItems(island, rng) {
    if (island === 1) return shuffle([...shuffle(BAGI_JURUS, rng).slice(0, 18), ...P1_CORE], rng);
    if (island === 2) return noAdjacentDup([...P2_CORE, ...shuffle(P1_CORE, rng).slice(0, 2), '#sisa', '#sisa'], rng);
    if (island === 3) return noAdjacentDup([...P3_SKILLS, ...shuffle(BAGI_CORE, rng).slice(0, 5)], rng);
    return noAdjacentDup([...P4_SKILLS, '#fpb', '#kpk', '#prima'], rng);
  },
  examPool: (island) => (island === 1 ? BAGI_JURUS : island === 2 ? [...P2_CORE, '#sisa'] : island === 3 ? P3_SKILLS : P4_SKILLS),
  baselinePart: (part) => [...split(TEST_FACTS, 3, part), ...split(MULT_CHECK, 3, part), ...split(SKILL_IDS, 3, part)],
  finalPart: (part) => [...split(TEST_FACTS, 2, part), ...split(MULT_CHECK, 2, part), ...split(SKILL_IDS, 2, part)],
  cell: bid,
  cellText: (a, b) => String(a * b),
  capaian:
    'Fase B–C, Elemen Bilangan: perkalian dan pembagian bilangan cacah (termasuk cara bersusun), faktor dan kelipatan, bilangan prima, serta KPK dan FPB untuk menyelesaikan masalah sehari-hari',
  materi: [
    { title: 'pembagian dengan 1, 10, 2, 5, dan 9', facts: BAGI_JURUS },
    { title: 'pembagian fakta inti (keluarga 3, 4, 6, 7, 8)', facts: BAGI_CORE },
    { title: 'pembagian bersisa', facts: ['#sisa'] },
    { title: 'perkalian bersusun', facts: ['#k21', '#k22'] },
    { title: 'pembagian bersusun (porogapit)', facts: ['#p21', '#p31', '#p41'] },
    { title: 'faktor, kelipatan, dan bilangan prima', facts: ['#faktor', '#kelipatan', '#prima', '#pohon'] },
    { title: 'KPK dan FPB, termasuk soal cerita', facts: ['#fpb', '#kpk', '#cerita'] },
  ],
  secret: [
    { n: 100, text: 'Ini tabel pembagian. Baris = pembagi, kolom = hasil. Contoh: baris 7, kolom 8 → 56 : 7 = 8. Semuanya ada 100 soal. Kelihatannya banyak sekali…' },
    { n: 64, text: 'Keluarga 1 dan 10: 9 : 1 = 9, 70 : 10 = 7, 70 : 7 = 10. Bagi 1 tetap, bagi 10 copot nol. Beres!', gone: has(1, 10), jurus: jurusKel110 },
    { n: 49, text: 'Keluarga 2: 14 : 2 = 7 dan 14 : 7 = 2, karena 7 + 7 = 14. Beres!', gone: has(2), jurus: jurusBagi25 },
    { n: 36, text: 'Keluarga 5: bagi 5 → kali 2, copot nol. 35 : 5 → 70 → 7. Beres!', gone: has(5), jurus: jurusBagi25 },
    { n: 25, text: 'Keluarga 9: puluhannya tambah 1. 63 : 9 = 6 + 1 = 7. Beres!', gone: has(9), jurus: jurusBagi9 },
    { n: 15, text: '56 : 7 = 8 dan 56 : 8 = 7 satu keluarga dengan 7 × 8 = 56. Jadi tinggal 15 keluarga yang perlu diingat!', gone: (a, b) => a > b, jurus: jurusKeluarga },
  ],
  secretUnit: 'keluarga',
  secretList: CORE_FAMILIES.map(([a, b]) => `${a} × ${b} = ${a * b}`),
  kantin: buildKantinBagi,
  demo: {
    samples: ['14:2', '35:5', '63:9', '40:10', '45:5'],
    creature: '56:8',
    known: ['20:2', '30:10', '45:5', '8:1', '18:2', '50:5'],
    jurus: () => [jurusKeluarga(), jurusBagiFor('56:8')],
    perCore: 2,
  },
  reportTitle: 'Pembagian, Bersusun & KPK-FPB',
  blurb: 'pembagian, bersusun, KPK & FPB (kelas 4–6)',
  capMs: 300_000,
  skills: SKILLS,
  work: makeWork,
  checkFacts: MULT_CHECK,
};
