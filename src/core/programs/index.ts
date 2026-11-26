import type { Profile, ProgramId } from '../types';
import type { Program } from '../program';
import { KALI } from './kali';
import { TAMBAH } from './tambah';
import { BAGI } from './bagi';

export const PROGRAMS: Record<ProgramId, Program> = { kali: KALI, tambah: TAMBAH, bagi: BAGI };
export const PROGRAM_IDS: ProgramId[] = ['tambah', 'kali', 'bagi'];

export const progOf = (p: { program?: ProgramId } | null | undefined): Program => PROGRAMS[p?.program ?? 'kali'] ?? KALI;

/** Program bawaan sesuai kelas: kelas 1–2 penjumlahan, kelas 3–6 perkalian. */
export const defaultProgram = (grade: number): ProgramId => (grade <= 2 ? 'tambah' : 'kali');

/**
 * Program bawaan untuk browser dengan kode tertentu (owned = program yang sudah dibuka).
 * Jika program bawaan kelas belum dibuka, pakai Pembagian (kelas 4–6).
 */
export function defaultProgramFor(grade: number, owned: ProgramId[]): ProgramId {
  const base = defaultProgram(grade);
  if (owned.includes(base)) return base;
  if (owned.includes('bagi') && grade >= 4) return 'bagi';
  return owned.includes('tambah') ? 'tambah' : base;
}

export type { Profile };
export { KALI, TAMBAH, BAGI };
