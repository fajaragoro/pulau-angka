import type { SessionPlan } from './session';

/**
 * Kunci fakta unik. Perkalian: "7x8" (a ≤ b, a×b dan b×a berbagi status).
 * Penjumlahan: "3+5" (a ≤ b). Pengurangan: "13-8" (selalu urut seperti ditanyakan).
 */
export type FactId = string;

/** Program belajar: perkalian (kelas 3–6), penjumlahan & pengurangan (kelas 1–2), pembagian & KPK-FPB (kelas 4–6). */
export type ProgramId = 'kali' | 'tambah' | 'bagi';

export type Status = 'untested' | 'wrong' | 'slow' | 'fluent' | 'mastered';
/** Nilai satu jawaban tunggal (dipakai untuk peta tes awal/akhir). */
export type Grade = 'fluent' | 'slow' | 'wrong';
export type Source = 'harian' | 'bonus' | 'ujian';

export interface FactState {
  status: Status;
  /** Kotak Leitner 0..4 */
  box: number;
  /** Tanggal jatuh tempo review (YYYY-MM-DD) */
  due: string | null;
  /** Tanggal-tanggal berbeda ketika fakta dijawab lancar (maks 3 terakhir) */
  fluentDays: string[];
  seen: number;
  correct: number;
  wrong: number;
  /** Jumlah & banyaknya latensi jawaban benar, untuk rata-rata */
  sumMs: number;
  nMs: number;
  lastDate: string | null;
}

export interface AnswerLog {
  f: FactId;
  ok: boolean;
  /** latensi sampai tombol angka pertama; null = dilewati/kehabisan waktu */
  ms: number | null;
  d: string;
  src: Source;
  /** Jenis kesalahan langkah (soal prosedur) */
  e?: string[];
}

export interface Pending {
  island: number;
  stage: 'remedial1' | 'reexam' | 'remedial2';
  failed: FactId[];
}

export interface ExamRecord {
  passed: boolean;
  attempts: number;
  best: number;
}

export interface Progress {
  /** Hari kurikulum berikutnya yang akan dimainkan (1..31; 31 = program selesai) */
  day: number;
  pending: Pending | null;
  lastSessionDate: string | null;
  sessionsDone: number;
  streak: number;
  bestStreak: number;
  jurusTaught: string[];
  exams: Record<string, ExamRecord>;
  baseline: Record<FactId, Grade>;
  final: Record<FactId, Grade>;
  startedAt: string | null;
  completedAt: string | null;
  /** Banyaknya sesi kurikulum yang dimainkan pada satu tanggal (untuk batas akselerasi) */
  todayCount?: { date: string; count: number };
}

export interface HistoryEntry {
  date: string;
  day: number;
  label: string;
  correct: number;
  total: number;
  /** Fakta baru/bandel hari itu (untuk mengulang jurusnya dari peta perjalanan) */
  facts?: FactId[];
}

/** Semua data latihan satu profil untuk satu program. */
export interface Track {
  facts: Record<FactId, FactState>;
  log: AnswerLog[];
  progress: Progress;
  bonus: { date: string | null; count: number; bestKilat: number };
  history: HistoryEntry[];
  /** Sesi harian terakhir, supaya bisa diulang (remedial) di hari yang sama */
  lastPlan?: { date: string; plan: SessionPlan };
  remedial?: { date: string; count: number };
  /** Hitungan jenis kesalahan langkah (soal prosedur), untuk Kartu Ingat & Rapor Guru */
  errs?: Record<string, number>;
}

export interface ProfileMeta {
  id: string;
  name: string;
  grade: number;
  color: string;
  shape: number;
  createdAt: string;
}

/** Profil seperti yang disimpan: satu anak bisa punya progres di beberapa program. */
export interface StoredProfile extends ProfileMeta {
  /** Program yang sedang aktif */
  program: ProgramId;
  tracks: Partial<Record<ProgramId, Track>>;
}

/** Tampilan profil untuk program yang aktif (dipakai semua logika & layar). */
export interface Profile extends ProfileMeta, Track {
  program: ProgramId;
}

/** Satu kode akses yang pernah dimasukkan di browser ini, beserta program yang dibukanya saat itu. */
export interface AccessKey {
  code: string;
  programs: ProgramId[];
  at: string;
}

export interface Account {
  v: 2;
  /** Kode akses versi lama (sebelum ada kode per program). Membuka Perkalian + Penjumlahan. */
  access: { code: string; at: string } | null;
  /** Kode akses per program / paket (versi baru) */
  keys?: AccessKey[];
  profiles: StoredProfile[];
  settings: { sound: boolean };
  lastBackupAt: string | null;
  createdAt: string;
}

export const MAX_PROFILES = 3;
