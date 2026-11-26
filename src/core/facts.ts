import type { FactId } from './types';

export const fid = (a: number, b: number): FactId => (a <= b ? `${a}x${b}` : `${b}x${a}`);
/** Kunci fakta penjumlahan (a ≤ b). */
export const pid = (a: number, b: number): FactId => (a <= b ? `${a}+${b}` : `${b}+${a}`);
/** Kunci fakta pengurangan c − b. */
export const mid = (c: number, b: number): FactId => `${c}-${b}`;
/** Kunci fakta pembagian (a × b) : a = b, mis. bid(8, 7) = "56:8". */
export const bid = (divisor: number, quotient: number): FactId => `${divisor * quotient}:${divisor}`;

/**
 * Kunci keterampilan (soal prosedur, mis. "#p31" = porogapit 3 angka : 1 angka).
 * Satu kunci keterampilan menghasilkan soal acak lewat generator; penguasaannya dicatat per kunci.
 */
export const isSkill = (f: FactId): boolean => f.startsWith('#');

/** Nama keterampilan untuk tampilan (diisi oleh program yang memakainya). */
export const SKILL_NAMES: Record<string, string> = {};

export type Op = 'x' | '+' | '-' | ':';

export function opOf(f: FactId): Op {
  return f.includes('+') ? '+' : f.includes('-') ? '-' : f.includes(':') ? ':' : 'x';
}

export function parseFact(f: FactId): [number, number] {
  const [a, b] = f.split(/[x+:-]/).map(Number);
  return [a, b];
}

export function answerOf(f: FactId): number {
  const [a, b] = parseFact(f);
  const op = opOf(f);
  return op === '+' ? a + b : op === '-' ? a - b : op === ':' ? a / b : a * b;
}

export const OP_SIGN: Record<Op, string> = { x: '×', '+': '+', '-': '−', ':': ':' };
export const OP_WORD: Record<Op, string> = { x: 'kali', '+': 'tambah', '-': 'kurang', ':': 'bagi' };
/** Urutan a dan b boleh dibalik saat ditampilkan? (tidak untuk pengurangan & pembagian) */
export const canFlip = (f: FactId): boolean => !isSkill(f) && (opOf(f) === 'x' || opOf(f) === '+');

/** 55 fakta unik (a ≤ b, 1..10). */
export const ALL_FACTS: FactId[] = (() => {
  const out: FactId[] = [];
  for (let a = 1; a <= 10; a++) for (let b = a; b <= 10; b++) out.push(fid(a, b));
  return out;
})();

export const CORE_NUMS = [3, 4, 6, 7, 8];

/** 15 fakta inti = semua kombinasi {3,4,6,7,8}. */
export const CORE_FACTS: FactId[] = ALL_FACTS.filter((f) => {
  const [a, b] = parseFact(f);
  return CORE_NUMS.includes(a) && CORE_NUMS.includes(b);
});

const CORE_SET = new Set(CORE_FACTS);
export const isCore = (f: FactId): boolean => CORE_SET.has(f);

/** 40 fakta yang beres lewat jurus (×1, ×10, ×2, ×5, ×9). */
export const JURUS_FACTS: FactId[] = ALL_FACTS.filter((f) => !isCore(f));

/** Semua fakta yang memuat salah satu pengali. */
export function familyFacts(mults: number[]): FactId[] {
  return ALL_FACTS.filter((f) => {
    const [a, b] = parseFact(f);
    return mults.includes(a) || mults.includes(b);
  });
}

export function isValidFact(f: unknown): f is FactId {
  if (typeof f !== 'string') return false;
  if (/^#[a-z0-9]{1,16}$/.test(f)) return true;
  const m = /^(\d{1,3})([x+:-])(\d{1,2})$/.exec(f);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[3]);
  if (m[2] === 'x') return a >= 1 && a <= b && b <= 10;
  if (m[2] === '+') return a >= 0 && a <= b && b <= 9;
  if (m[2] === ':') return b >= 1 && b <= 10 && a % b === 0 && a / b >= 1 && a / b <= 10;
  return b >= 0 && b <= 9 && a - b >= 0 && a - b <= 9;
}

export const factLabel = (f: FactId): string => {
  if (isSkill(f)) return SKILL_NAMES[f] ?? f;
  const [a, b] = parseFact(f);
  return `${a} ${OP_SIGN[opOf(f)]} ${b}`;
};
