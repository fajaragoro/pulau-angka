import type { FactId, Profile } from './types';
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
}

export const CAPAIAN = 'Perkalian bilangan cacah sampai 100 — Fase B (Elemen Bilangan)';

function level(fluent: number, total: number, tested: number): Level {
  if (tested === 0) return 'Belum Dinilai';
  const r = fluent / total;
  return r >= 0.9 ? 'Sangat Baik' : r >= 0.7 ? 'Baik' : r >= 0.4 ? 'Cukup' : 'Perlu Bimbingan';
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
    return { title: title[0].toUpperCase() + title.slice(1), fluent: fl, total: facts.length, level: lv, note: note(p.name, lv, title) };
  });

  const needPractice = [...P.facts, ...P.extra].filter((f) => {
    const s = getFact(p, f).status;
    return s === 'wrong' || s === 'slow';
  }).sort((a, b) => struggleScore(getFact(p, b)) - struggleScore(getFact(p, a)));

  const since = addDays(today, -7);
  let recent = p.log.filter((l) => l.ok && l.ms !== null && l.d >= since);
  if (recent.length === 0) recent = p.log.filter((l) => l.ok && l.ms !== null);
  const avgMs = recent.length ? Math.round(recent.reduce((s, l) => s + l.ms!, 0) / recent.length) : null;

  const base = Object.values(p.progress.baseline);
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
  };
}

export function reportShareText(r: Report): string {
  return (
    `${r.isFinal ? 'Rapor Akhir' : 'Rapor Guru'} Pulau Angka — ${r.name} (kelas ${r.grade})\n` +
    `Hari ke-${r.day} dari ${r.totalDays}\n` +
    `Lancar: ${r.fluent}/${r.total} fakta ${r.program.toLowerCase()}, hafal: ${r.mastered}/${r.total}\n` +
    `Fakta inti: ${r.core}/${r.coreTotal}` +
    (r.avgMs !== null ? `\nRata-rata waktu menjawab: ${(r.avgMs / 1000).toFixed(1)} detik` : '')
  );
}
