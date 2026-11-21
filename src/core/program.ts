import type { FactId, ProgramId } from './types';
import type { Jurus } from './jurus';
import type { KantinQuestion } from './kantin';
import type { Rng } from './util';

export const TOTAL_DAYS = 30;

export type DayKind = 'lesson' | 'review' | 'exam' | 'bandel' | 'final';

export interface DayDef {
  day: number;
  island: number;
  kind: DayKind;
  title: string;
  /** Bagian tes awal (0..2) atau tes akhir (0..1) */
  part?: number;
  /** Perkalian: pengali yang "beres" lewat jurus hari ini */
  family?: number[];
  /** Kunci jurus keluarga yang diajarkan hari ini */
  jurus?: string;
  /** Fakta yang dianggap sudah dipelajari setelah hari ini (lewat jurus) */
  teach?: FactId[];
  /** Fakta yang dilatih hari ini (bawaan: teach) */
  pool?: FactId[];
  /** Fakta inti (makhluk bandel) baru hari ini */
  newFacts?: FactId[];
}

/** Satu langkah layar "Rahasia 100 → N": kotak yang beres pada langkah ini. */
export interface SecretStep {
  n: number;
  text: string;
  gone?: (a: number, b: number) => boolean;
}

export interface MateriDef {
  title: string;
  facts: FactId[];
  /** Hitung hanya fakta yang sudah dipelajari (untuk materi yang besar, mis. pengurangan) */
  learnedOnly?: boolean;
}

/** Semua yang membedakan satu program belajar dari program lain. */
export interface Program {
  id: ProgramId;
  name: string;
  /** Dipakai di kalimat, mis. "hafal perkalian 1–10" */
  subject: string;
  /** Kelas yang menjadi sasaran utama */
  grades: number[];
  /** Sumbu peta 10×10 */
  nums: number[];
  sign: string;
  /** Fakta di peta (55) */
  facts: FactId[];
  /** Fakta inti = makhluk bandel */
  core: FactId[];
  /** Fakta tambahan di luar peta (mis. pengurangan) */
  extra: FactId[];
  fluentMs: number;
  testTimeoutMs: number;
  /** Soal dibacakan suara */
  speak: boolean;
  days: DayDef[];
  islandNames: string[];
  familyJurus: Record<string, () => Jurus>;
  jurusForFact(f: FactId): Jurus;
  hintForFact(f: FactId): string;
  examItems(island: number, rng: Rng): FactId[];
  /** Fakta untuk ulangan khusus bila tidak ada catatan salah */
  examPool(island: number): FactId[];
  baselinePart(part: number): FactId[];
  finalPart(part: number): FactId[];
  cell(a: number, b: number): FactId;
  capaian: string;
  materi: MateriDef[];
  secret: SecretStep[];
  kantin(name: string, learned: FactId[], rng: Rng): KantinQuestion[];
  demo: { samples: FactId[]; creature: FactId; known: FactId[]; jurus: () => Jurus[]; perCore: number };
}

export const dayDef = (P: Program, day: number): DayDef => P.days[Math.min(Math.max(day, 1), TOTAL_DAYS) - 1];

/** Fakta inti yang diperkenalkan sampai (dan termasuk) hari kurikulum tertentu. */
export function coreIntroduced(P: Program, daysCompleted: number): FactId[] {
  return P.days.filter((d) => d.day <= daysCompleted).flatMap((d) => d.newFacts ?? []);
}

/** Fakta yang sudah beres lewat jurus keluarga setelah sekian hari selesai. */
export function taughtFacts(P: Program, daysCompleted: number): FactId[] {
  return P.days.filter((d) => d.day <= daysCompleted).flatMap((d) => d.teach ?? []);
}

/** Semua fakta yang sudah dipelajari (jurus + fakta inti) setelah sekian hari selesai. */
export function learnedFacts(P: Program, daysCompleted: number): FactId[] {
  const set = new Set<FactId>([...taughtFacts(P, daysCompleted), ...coreIntroduced(P, daysCompleted)]);
  return [...P.facts, ...P.extra].filter((f) => set.has(f));
}

export const islandNameOf = (P: Program, i: number): string => P.islandNames[i] ?? '';
