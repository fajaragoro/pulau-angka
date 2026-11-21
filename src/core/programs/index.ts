import type { Profile, ProgramId } from '../types';
import type { Program } from '../program';
import { KALI } from './kali';
import { TAMBAH } from './tambah';

export const PROGRAMS: Record<ProgramId, Program> = { kali: KALI, tambah: TAMBAH };
export const PROGRAM_IDS: ProgramId[] = ['tambah', 'kali'];

export const progOf = (p: { program?: ProgramId } | null | undefined): Program => PROGRAMS[p?.program ?? 'kali'] ?? KALI;

/** Program bawaan sesuai kelas: kelas 1–2 penjumlahan, kelas 3–6 perkalian. */
export const defaultProgram = (grade: number): ProgramId => (grade <= 2 ? 'tambah' : 'kali');

export type { Profile };
export { KALI, TAMBAH };
