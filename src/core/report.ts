import type { FactId, Grade, Profile } from './types';
import { isSkill } from './facts';
import { ERR_INFO, type ErrKind } from './work';
import { getFact, isFluentPlus, struggleScore } from './mastery';
import { counts, programDone } from './progress';
import { TOTAL_DAYS, learnedFacts } from './program';
import { progOf } from './programs';
import { addDays } from './util';

export type Level = 'Sangat Baik' | 'Baik' | 'Cukup' | 'Perlu Bimbingan' | 'Belum Dinilai';

export interface MateriRow {
  title: string;
  fluent: number;
  total: number;
  level: Level;
  note: string;
}

export interface Report {
  name: string;
  grade: number;
  date: string;
  /** Hari kurikulum yang sudah diselesaikan (0..30) */
  day: number;
  totalDays: number;
  isFinal: boolean;
  mastered: number;
  fluent: number;
  tested: number;
  core: number;
  total: number;
  coreTotal: number;
  /** Nama program, mis. "Perkalian" */
  program: string;
  subject: string;
  /** Batas detik untuk "lancar" */
  fluentSec: number;
  needPractice: FactId[];
  avgMs: number | null;
  baselineFluent: number | null;
  streak: number;
  materi: MateriRow[];
  capaian: string;
  /** Judul materi, mis. "Perkalian 1–10" */
  title: string;
  /** Peta keterampilan (program dengan soal prosedur) */
  skills: SkillRow[];
  /** Pola kesalahan langkah yang paling sering (soal prosedur) */
  errNotes: { kind: string; name: string; count: number }[];
  /** Tes awal menunjukkan perkalian inti belum kuat (program Pembagian) */
  multWeak: boolean;
}

export interface SkillRow {
  id: FactId;
  name: string;
  /** Hasil tes awal / tes akhir */
  before?: Grade;
  after?: Grade;
  status: 'terampil' | 'lancar' | 'belajar' | 'belum';
}

const REPORT_TITLES: Record<string, string> = { kali: 'Perkalian 1–10', tambah: 'Penjumlahan & Pengurangan sampai 20' };

/** Status satu keterampilan untuk peta keterampilan. */
export function skillStatus(p: Profile, f: FactId): SkillRow['status'] {
  const s = getFact(p, f);
  if (s.status === 'mastered') return 'terampil';
  if (s.status === 'fluent') return 'lancar';
  return s.seen > 0 ? 'belajar' : 'belum';
}

/** Perkalian inti di tes awal belum kuat? (kurang dari 2/3 dijawab lancar) */
export function multWeak(p: Profile): boolean {
  const checks = progOf(p).checkFacts ?? [];
  const tested = checks.filter((f) => p.progress.baseline[f]);
  if (tested.length < 2) return false;
  return tested.filter((f) => p.progress.baseline[f] === 'fluent').length / tested.length < 2 / 3;
}

export const CAPAIAN = 'Perkalian bilangan cacah sampai 100 — Fase B (Elemen Bilangan)';

function level(fluent: number, total: number, tested: number): Level {
  if (tested === 0) return 'Belum Dinilai';
  const r = fluent / total;
  return r >= 0.9 ? 'Sangat Baik' : r >= 0.7 ? 'Baik' : r >= 0.4 ? 'Cukup' : 'Perlu Bimbingan';
}

/** Catatan untuk materi prosedur (bersusun, KPK-FPB): bahasa langkah, bukan hafalan. */
function noteProc(name: string, lv: Level, materi: string): string {
  switch (lv) {
    case 'Sangat Baik':
      return `Ananda ${name} sudah mengerjakan ${materi} dengan langkah yang runtut dan tepat.`;
    case 'Baik':
      return `Ananda ${name} sudah memahami langkah ${materi}; sesekali masih keliru pada satu langkah.`;
    case 'Cukup':
      return `Ananda ${name} mulai memahami langkah ${materi}, namun masih sering keliru di tengah langkah.`;
    case 'Perlu Bimbingan':
      return `Ananda ${name} masih memerlukan bimbingan langkah demi langkah pada ${materi}.`;
    default:
      return `Materi ${materi} belum dinilai.`;
  }
}

function note(name: string, lv: Level, materi: string): string {
  switch (lv) {
    case 'Sangat Baik':
      return `Ananda ${name} sudah menjawab ${materi} dengan cepat dan tepat tanpa menghitung ulang.`;
    case 'Baik':
      return `Ananda ${name} sudah menguasai sebagian besar ${materi}; beberapa fakta masih perlu dipercepat.`;
    case 'Cukup':
      return `Ananda ${name} mulai menguasai ${materi}, namun masih sering menghitung satu per satu.`;
    case 'Perlu Bimbingan':
      return `Ananda ${name} masih memerlukan bimbingan dan latihan rutin pada ${materi}.`;
    default:
      return `Materi ${materi} belum dinilai.`;
  }
}

/** Susun data Rapor Guru dari profil. Fungsi murni. */
export function buildReport(p: Profile, today: string): Report {
  const P = progOf(p);
  const c = counts(p);
  const learned = new Set(learnedFacts(P, p.progress.day - 1));
  const materi = P.materi.map(({ title, facts: all, learnedOnly }): MateriRow => {
    const facts = learnedOnly ? all.filter((f) => learned.has(f) || getFact(p, f).seen > 0) : all;
    const fl = facts.filter((f) => isFluentPlus(getFact(p, f))).length;
    const tested = facts.filter((f) => getFact(p, f).seen > 0).length;
    const lv = facts.length ? level(fl, facts.length, tested) : 'Belum Dinilai';
    return { title: title[0].toUpperCase() + title.slice(1), fluent: fl, total: facts.length, level: lv, note: all.every(isSkill) ? noteProc(p.name, lv, title) : note(p.name, lv, title) };
  });

  const needPractice = [...P.facts, ...P.extra].filter((f) => {
    const s = getFact(p, f).status;
    return s === 'wrong' || s === 'slow';
  }).sort((a, b) => struggleScore(getFact(p, b)) - struggleScore(getFact(p, a)));

  const since = addDays(today, -7);
  // Rata-rata waktu hanya untuk fakta (soal prosedur jauh lebih lama).
  let recent = p.log.filter((l) => l.ok && l.ms !== null && l.d >= since && !isSkill(l.f));
  if (recent.length === 0) recent = p.log.filter((l) => l.ok && l.ms !== null && !isSkill(l.f));
  const avgMs = recent.length ? Math.round(recent.reduce((s, l) => s + l.ms!, 0) / recent.length) : null;

  const base = P.facts.filter((f) => p.progress.baseline[f]).map((f) => p.progress.baseline[f]);
  const skills: SkillRow[] = (P.skills ?? []).map((s) => ({ id: s.id, name: s.name, before: p.progress.baseline[s.id], after: p.progress.final[s.id], status: skillStatus(p, s.id) }));
  const errNotes = Object.entries(p.errs ?? {})
    .filter(([k, n]) => n > 0 && k in ERR_INFO)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([kind, count]) => ({ kind, name: ERR_INFO[kind as ErrKind].name, count }));
  return {
    name: p.name,
    grade: p.grade,
    date: today,
    day: Math.min(p.progress.day - 1, TOTAL_DAYS),
    totalDays: TOTAL_DAYS,
    isFinal: programDone(p),
    mastered: c.mastered,
    fluent: c.fluent,
    tested: P.facts.filter((f) => getFact(p, f).seen > 0).length,
    core: c.core,
    total: c.total,
    coreTotal: c.coreTotal,
    program: P.name,
    subject: P.subject,
    fluentSec: P.fluentMs / 1000,
    needPractice,
    avgMs,
    baselineFluent: base.length ? base.filter((g) => g === 'fluent').length : null,
    streak: p.progress.bestStreak,
    materi,
    capaian: P.capaian,
    title: P.reportTitle ?? REPORT_TITLES[P.id] ?? P.name,
    skills,
    errNotes,
    multWeak: multWeak(p),
  };
}

export function reportShareText(r: Report): string {
  return (
    `${r.isFinal ? 'Rapor Akhir' : 'Rapor Guru'} Pulau Angka — ${r.name} (kelas ${r.grade})\n` +
    `Hari ke-${r.day} dari ${r.totalDays}\n` +
    `Lancar: ${r.fluent}/${r.total} fakta ${r.program.toLowerCase()}, hafal: ${r.mastered}/${r.total}\n` +
    `Fakta inti: ${r.core}/${r.coreTotal}` +
    (r.skills.length ? `\nKeterampilan bersusun & KPK-FPB terampil: ${r.skills.filter((s) => s.status === 'terampil').length}/${r.skills.length}` : '') +
    (r.avgMs !== null ? `\nRata-rata waktu menjawab: ${(r.avgMs / 1000).toFixed(1)} detik` : '')
  );
}
