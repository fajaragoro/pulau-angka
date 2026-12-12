import type { FactId } from '../types';
import type { Program } from '../program';
import { ALL_FACTS, CORE_FACTS, JURUS_FACTS, familyFacts, fid, parseFact } from '../facts';
import { DAYS, EXAM_CORE, ISLAND_NAMES, baselinePart, finalPart } from '../curriculum';
import { hintForFact, jurus5678, jurusForFact, jurusSwap, jurusX10X1, jurusX2, jurusX5, jurusX9 } from '../jurus';
import { buildKantin } from '../kantin';
import { type Rng, shuffle } from '../util';

function noAdjacentDup(items: FactId[], rng: Rng): FactId[] {
  let best = items;
  for (let i = 0; i < 30; i++) {
    best = shuffle(items, rng);
    if (best.every((f, j) => j === 0 || f !== best[j - 1])) break;
  }
  return best;
}

const has = (...n: number[]) => (a: number, b: number) => n.includes(a) || n.includes(b);

/** Program Perkalian 1–10 (kelas 3–6). */
export const KALI: Program = {
  id: 'kali',
  name: 'Perkalian',
  subject: 'perkalian 1–10',
  grades: [3, 4, 5, 6],
  nums: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
  sign: '×',
  facts: ALL_FACTS,
  core: CORE_FACTS,
  extra: [],
  fluentMs: 3000,
  testTimeoutMs: 6000,
  speak: false,
  days: DAYS,
  islandNames: ISLAND_NAMES,
  familyJurus: { x10x1: jurusX10X1, x2: () => jurusX2(), x5: () => jurusX5(), swap: jurusSwap, x9: () => jurusX9() },
  jurusForFact,
  hintForFact,
  examItems(island, rng) {
    if (island === 1) return shuffle(JURUS_FACTS, rng).slice(0, 24);
    if (island === 2) return noAdjacentDup([...EXAM_CORE[2], ...EXAM_CORE[2]], rng);
    if (island === 3) return noAdjacentDup([...EXAM_CORE[3], ...EXAM_CORE[3], ...EXAM_CORE[2]], rng);
    return shuffle([...CORE_FACTS, ...shuffle(JURUS_FACTS, rng).slice(0, 10)], rng);
  },
  examPool: (island) => (island === 1 ? JURUS_FACTS : EXAM_CORE[island] ?? CORE_FACTS),
  baselinePart,
  finalPart,
  cell: fid,
  capaian: 'Perkalian bilangan cacah sampai 100 — Fase B (Elemen Bilangan)',
  materi: [
    { title: 'perkalian dengan 1 dan 10', facts: familyFacts([1, 10]) },
    { title: 'perkalian dengan 2 dan 5', facts: familyFacts([2, 5]).filter((f) => !familyFacts([1, 10]).includes(f)) },
    { title: 'perkalian dengan 9', facts: familyFacts([9]).filter((f) => !familyFacts([1, 10, 2, 5]).includes(f)) },
    { title: 'perkalian 3, 4, 6, 7, dan 8 (fakta inti)', facts: CORE_FACTS },
  ],
  secret: [
    { n: 100, text: 'Ini tabel perkalian 1–10. Setiap kotak adalah satu soal. Contoh: baris 3 dan kolom 4 → 3 × 4 = 12. Semuanya ada 100 soal. Kelihatannya banyak sekali…' },
    { n: 64, text: '×1 angkanya tetap: 1 × 7 = 7. ×10 tinggal tempel nol: 10 × 7 = 70. Kotak hijau ini langsung beres!', gone: has(1, 10), jurus: jurusX10X1 },
    { n: 49, text: '×2 cukup didobel: 2 × 7 = 7 + 7 = 14. Kotak hijau ini beres juga!', gone: has(2), jurus: () => jurusX2(7) },
    { n: 36, text: '×5 itu setengahnya ×10: 5 × 6 → 60 dibagi dua = 30. Beres!', gone: has(5), jurus: () => jurusX5(6) },
    { n: 25, text: '×9 pakai jurus jari: buka 10 jari, tekuk jari nomor 4. Kiri ada 3 jari, kanan ada 6 jari → 9 × 4 = 36. Beres!', gone: has(9), jurus: () => jurusX9(4) },
    { n: 15, text: '7 × 8 sama dengan 8 × 7, jadi cukup dihafal sekali. Tinggal 15 soal saja yang perlu dihafal!', gone: (a, b) => a > b, jurus: jurusSwap },
  ],
  kantin: buildKantin,
  demo: {
    samples: ['2x7', '5x6', '4x9', '5x8', '7x9'],
    creature: '7x8',
    known: ['3x10', '1x6', '7x10', '1x9', '4x10', '1x8'],
    jurus: () => [jurusX10X1(), jurus5678()],
    perCore: 3,
  },
};

export const kaliFamilyOf = (f: FactId): boolean => {
  const [a, b] = parseFact(f);
  return [1, 10, 2, 5, 9].some((n) => n === a || n === b);
};
