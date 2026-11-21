import { describe, expect, it } from 'vitest';
import type { Profile } from './types';
import { answerOf, isValidFact, parseFact } from './facts';
import { gradeAnswer } from './mastery';
import { coreIntroduced, learnedFacts } from './program';
import { KALI, PROGRAMS, TAMBAH, defaultProgram } from './programs';
import { KURANG_FACTS, K_FAMILY, K_SMALL, K_TEEN_89, K_TEEN_OTHER, K_TEN, TAMBAH_FACTS, T_CORE, T_DOUBLES, T_NEAR, T_NINE, T_ONE, T_TWO, T_ZERO } from './programs/tambah';
import { PracticeQueue, type SessionAnswer, type SessionPlan, buildDailyPlan, buildDemoPlan, dayJurus } from './session';
import { applySession, canPlayToday, counts, mapColor, newProfile, programAllowed, toStored, toView } from './progress';
import { buildReport } from './report';
import { exportBackup, migrateAccount, newAccount, parseBackup } from './backup';
import { buildKantinTambah } from './kantin';
import { addDays, mulberry32 } from './util';

const D0 = '2026-01-01';
const rng = () => mulberry32(7);

function play(p: Profile, plan: SessionPlan, today: string, ok: (f: string) => boolean = () => true, ms = 2000) {
  const answers: SessionAnswer[] = [];
  for (const ph of plan.phases) {
    if (ph.type === 'quiz') for (const f of ph.items) answers.push({ f, ok: ok(f), ms, tag: ph.tag });
    if (ph.type === 'practice') {
      const q = new PracticeQueue(ph.newFacts, ph.known, rng());
      for (let i = 0; i < 10; i++) {
        const f = q.next();
        answers.push({ f, ok: ok(f), ms, tag: ph.tag });
        q.report(f, ok(f));
      }
    }
  }
  return applySession(p, plan, answers, today);
}

function playDays(n: number, ok: (f: string) => boolean = () => true) {
  let p = newProfile('Rara', 1, '#0F8F8A', 0, D0);
  let date = D0;
  const kinds: string[] = [];
  for (let i = 0; i < n; i++) {
    const plan = buildDailyPlan(p, date, rng());
    kinds.push(plan.kind);
    p = play(p, plan, date, ok).profile;
    date = addDays(date, 1);
  }
  return { p, date, kinds };
}

describe('fakta penjumlahan & pengurangan', () => {
  it('55 fakta penjumlahan terbagi habis ke kelompok jurus, 10 fakta inti', () => {
    expect(TAMBAH_FACTS).toHaveLength(55);
    const groups = [T_ZERO, T_ONE, T_TWO, T_NINE, T_DOUBLES, T_NEAR, T_CORE];
    expect(groups.map((g) => g.length)).toEqual([10, 9, 8, 7, 6, 5, 10]);
    expect(new Set(groups.flat()).size).toBe(55);
    expect(T_CORE).toEqual(['3+5', '3+6', '3+7', '3+8', '4+6', '4+7', '4+8', '5+7', '5+8', '6+8']);
  });
  it('100 fakta pengurangan (hasil 0–9) terbagi habis ke kelompok jurus', () => {
    expect(KURANG_FACTS).toHaveLength(100);
    expect(new Set([...K_SMALL, ...K_TEN, ...K_FAMILY, ...K_TEEN_89, ...K_TEEN_OTHER]).size).toBe(100);
    expect(answerOf('13-8')).toBe(5);
    expect(parseFact('13-8')).toEqual([13, 8]);
  });
  it('validasi kunci fakta', () => {
    for (const f of ['0+0', '3+5', '9+9', '13-8', '18-9', '0-0', '7x8', '1x10']) expect(isValidFact(f)).toBe(true);
    for (const f of ['5+3', '10+1', '20-1', '13-2', '8x7', 'abc']) expect(isValidFact(f)).toBe(false);
  });
  it('rahasia 100 → 10 dan 100 → 15: sisa kotak tiap langkah sesuai angka yang ditampilkan', () => {
    for (const P of [KALI, TAMBAH]) {
      for (let stage = 0; stage < P.secret.length; stage++) {
        let left = 0;
        for (const a of P.nums) for (const b of P.nums) if (!P.secret.slice(1, stage + 1).some((s) => s.gone?.(a, b))) left++;
        expect(left).toBe(P.secret[stage].n);
      }
    }
    expect(TAMBAH.secret.at(-1)!.n).toBe(10);
  });
  it('lancar penjumlahan memakai batas 4 detik', () => {
    expect(TAMBAH.fluentMs).toBe(4000);
    expect(gradeAnswer(true, 3500, TAMBAH.fluentMs)).toBe('fluent');
    expect(gradeAnswer(true, 3500, KALI.fluentMs)).toBe('slow');
  });
});

describe('jurus penjumlahan', () => {
  it('setiap fakta punya jurus & kalimat kartu ingat, dan langkah interaktifnya bisa diselesaikan', () => {
    for (const f of [...TAMBAH_FACTS, ...KURANG_FACTS]) {
      const j = TAMBAH.jurusForFact(f);
      expect(j.steps.length).toBeGreaterThan(1);
      expect(TAMBAH.hintForFact(f).length).toBeGreaterThan(5);
      for (const st of j.steps) {
        if (st.vis.t === 'tf') {
          const { top, bottom = 0, move = 0, remove = 0 } = st.vis;
          expect(top + move).toBeLessThanOrEqual(10);
          expect(move).toBeLessThanOrEqual(bottom);
          expect(remove).toBeLessThanOrEqual(top);
          expect(Math.max(top, bottom)).toBeLessThanOrEqual(10);
        }
        if (st.vis.t === 'line') {
          let pos = st.vis.from;
          for (const h of st.vis.hops) pos += h;
          expect(pos).toBeGreaterThanOrEqual(0);
        }
        expect(Number.isInteger(Number(st.say.length))).toBe(true);
        expect(st.say).not.toMatch(/NaN|undefined|\.5/);
      }
    }
  });
  it('jurus yang tepat untuk fakta inti', () => {
    expect(TAMBAH.jurusForFact('5+8').id).toBe('t-jembatan');
    expect(TAMBAH.jurusForFact('3+7').id).toBe('t-teman10');
    expect(TAMBAH.jurusForFact('3+5').id).toBe('t-tengah');
    expect(TAMBAH.jurusForFact('13-8').id).toBe('t-kurang-belasan');
    expect(TAMBAH.jurusForFact('10-4').id).toBe('t-kurang10');
    expect(TAMBAH.hintForFact('5+8')).toBe('8 + 2 = 10, lalu tambah 3.');
  });
});

describe('kurikulum penjumlahan 30 hari', () => {
  it('struktur sama dengan perkalian: ujian H7/14/21/28, tes akhir H29–30', () => {
    const D = TAMBAH.days;
    expect(D.map((d) => d.day)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
    expect(D.filter((d) => d.kind === 'exam').map((d) => d.day)).toEqual([7, 14, 21, 28]);
    expect(D.filter((d) => d.kind === 'final').map((d) => d.day)).toEqual([29, 30]);
  });
  it('10 fakta inti diperkenalkan tepat sekali, maks 2 per hari, lengkap di H18', () => {
    const all = TAMBAH.days.flatMap((d) => d.newFacts ?? []);
    expect(all.slice().sort()).toEqual(T_CORE.slice().sort());
    expect(coreIntroduced(TAMBAH, 18)).toHaveLength(10);
    expect(Math.max(...TAMBAH.days.map((d) => d.newFacts?.length ?? 0))).toBe(2);
  });
  it('setelah H21 semua 55 fakta penjumlahan dipelajari; pengurangan menyusul di Pulau 4', () => {
    const l21 = learnedFacts(TAMBAH, 21);
    expect(TAMBAH_FACTS.every((f) => l21.includes(f))).toBe(true);
    expect(l21.some((f) => f.includes('-'))).toBe(false);
    expect(learnedFacts(TAMBAH, 26).filter((f) => f.includes('-'))).toHaveLength(100);
  });
  it('tes awal 15/15/15 dan tes akhir 23/22 tanpa +0, muat dalam batas waktu tes', () => {
    const b = [0, 1, 2].map(TAMBAH.baselinePart);
    expect(b.map((x) => x.length)).toEqual([15, 15, 15]);
    expect(new Set(b.flat()).size).toBe(45);
    const f = [0, 1].map(TAMBAH.finalPart);
    expect(f.map((x) => x.length)).toEqual([23, 22]);
    expect(23 * (TAMBAH.testTimeoutMs + 400)).toBeLessThanOrEqual(180_000);
  });
  it('H1: jurus dulu, lalu tes awal, lalu latihan; soal latihan pakai gambar', () => {
    const p = newProfile('Rara', 1, '#000', 0, D0);
    expect(p.program).toBe('tambah');
    const plan = buildDailyPlan(p, D0, rng());
    expect(plan.program).toBe('tambah');
    expect(plan.phases.map((x) => x.type)).toEqual(['jurus', 'quiz', 'practice']);
    const j = plan.phases[0];
    expect(j.type === 'jurus' && j.jurus[0].id).toBe('t-nol-satu');
    expect(plan.pictures?.length).toBeGreaterThan(0);
    expect(dayJurus(15, [], TAMBAH).map((x) => x.id)).toEqual(['t-jembatan', 't-jembatan']);
    expect(dayJurus(25, [], TAMBAH)[0].id).toBe('t-kurang-belasan');
  });
  it('anak yang selalu benar tamat 30 sesi; peta hijau dan pengurangan ikut tercatat', () => {
    const { p, kinds } = playDays(30);
    expect(p.progress.completedAt).not.toBeNull();
    expect(kinds.filter((k) => k === 'exam')).toHaveLength(4);
    expect(Object.keys(p.progress.baseline)).toHaveLength(45);
    expect(Object.keys(p.progress.final)).toHaveLength(45);
    const c = counts(p);
    expect(c.total).toBe(55);
    expect(c.coreTotal).toBe(10);
    expect(c.core).toBe(10);
    expect(c.fluent).toBeGreaterThanOrEqual(45);
    expect(c.extraSeen).toBeGreaterThan(10);
    const r = buildReport(p, addDays(D0, 30));
    expect(r.capaian).toMatch(/Fase A/);
    expect(r.materi).toHaveLength(4);
    expect(r.materi[3].total).toBeGreaterThan(0);
  });
  it('gagal ujian → ulangan → ujian ulang, sama seperti perkalian', () => {
    const { p, kinds } = playDays(9, (f) => !['3+7', '4+6', '1+7', '2+5', '2+6'].includes(f) && !f.startsWith('2+'));
    expect(kinds.slice(6)).toEqual(['exam', 'remedial', 'reexam']);
    expect(p.progress.exams[1].attempts).toBe(2);
  });
  it('peta: biru untuk fakta jurus yang sudah diajarkan tapi belum dites', () => {
    let p = newProfile('Rara', 2, '#000', 0, D0);
    p = { ...p, progress: { ...p.progress, day: 2 } };
    expect(mapColor(p, '0+5')).toBe('blue');
    expect(mapColor(p, '1+8')).toBe('blue');
    expect(mapColor(p, '2+5')).toBe('gray');
  });
});

describe('dua program dalam satu profil', () => {
  it('program bawaan mengikuti kelas', () => {
    expect([1, 2, 3, 6].map(defaultProgram)).toEqual(['tambah', 'tambah', 'kali', 'kali']);
    expect(PROGRAMS.tambah.name).toBe('Penjumlahan');
  });
  it('perkalian terbuka untuk kelas 1–2 hanya setelah penjumlahan tamat; kelas 3 boleh penjumlahan', () => {
    const kid = toStored(newProfile('Rara', 2, '#000', 0, D0));
    expect(programAllowed(kid, 'tambah')).toBe(true);
    expect(programAllowed(kid, 'kali')).toBe(false);
    const done = toStored(playDays(30).p);
    expect(programAllowed(done, 'kali')).toBe(true);
    const k3 = toStored(newProfile('Budi', 3, '#000', 0, D0));
    expect(k3.program).toBe('kali');
    expect(programAllowed(k3, 'tambah')).toBe(true);
  });
  it('ganti program menyimpan progres masing-masing', () => {
    const { p } = playDays(5);
    let sp = toStored(p);
    sp = { ...sp, program: 'kali', grade: 3 };
    const kali = toView(sp);
    expect(kali.progress.day).toBe(1);
    expect(Object.keys(kali.facts)).toHaveLength(0);
    const kali2 = play(kali, buildDailyPlan(kali, D0, rng()), D0).profile;
    sp = toStored(kali2, sp);
    expect(toView(sp, 'tambah').progress.day).toBe(6);
    expect(toView(sp, 'kali').progress.day).toBe(2);
    expect(canPlayToday(toView(sp, 'tambah'), addDays(D0, 10))).toBe(true);
  });
  it('data dari versi lama (tanpa program) pindah ke program Perkalian tanpa hilang', () => {
    const p = playDays(2).p;
    const { program: _, ...legacy } = { ...p, program: 'kali' as const };
    const old = { v: 1, access: { code: '3016', at: D0 }, profiles: [legacy], settings: { sound: true }, lastBackupAt: null, createdAt: D0 };
    const acc = migrateAccount(old, D0);
    expect(acc.v).toBe(2);
    expect(acc.access?.code).toBe('3016');
    expect(acc.profiles[0].program).toBe('kali');
    expect(acc.profiles[0].tracks.kali?.progress.day).toBe(3);
    const fromFile = parseBackup(JSON.stringify({ app: 'pulau-angka', v: 1, account: old }));
    expect(fromFile.profiles[0].tracks.kali?.log.length).toBe(p.log.length);
  });
  it('cadangan v2 dengan dua program kembali utuh', () => {
    const acc = newAccount(D0);
    let sp = toStored(playDays(3).p);
    sp = toStored(play(toView({ ...sp, program: 'kali', grade: 3 }), buildDailyPlan(toView({ ...sp, program: 'kali', grade: 3 }), D0, rng()), D0).profile, { ...sp, grade: 3 });
    acc.profiles.push(sp);
    const back = parseBackup(exportBackup(acc, '2026-01-06T00:00:00Z'));
    expect(back).toEqual(acc);
    expect(Object.keys(back.profiles[0].tracks).sort()).toEqual(['kali', 'tambah']);
  });
});

describe('kantin & demo kelas 1–2', () => {
  it('10 soal cerita bertingkat, uang ribuan sampai Rp20.000, jawaban masuk akal', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const qs = buildKantinTambah('Rara', learnedFacts(TAMBAH, seed % 22), mulberry32(seed));
      expect(qs).toHaveLength(10);
      expect(qs.map((q) => q.level)).toEqual([1, 1, 1, 2, 2, 2, 2, 3, 3, 3]);
      for (const q of qs) {
        expect(q.answer % 1000).toBe(0);
        expect(q.answer).toBeGreaterThan(0);
        expect(q.answer).toBeLessThanOrEqual(20000);
        expect(q.text).toContain('Rara');
        expect(q.text).not.toMatch(/×|:/);
      }
      expect(qs.some((q) => q.explain.includes('−'))).toBe(true);
    }
  });
  it('demo: 15 soal tes kilat berisi 10 fakta inti, lalu jurus, lalu makhluk 5+8', () => {
    const plan = buildDemoPlan(rng(), TAMBAH);
    expect(plan.program).toBe('tambah');
    const q = plan.phases[0];
    if (q.type !== 'quiz') throw new Error();
    expect(q.items).toHaveLength(15);
    expect(T_CORE.every((f) => q.items.includes(f))).toBe(true);
    const pr = plan.phases[2];
    expect(pr.type === 'practice' && pr.newFacts).toEqual(['5+8']);
  });
});
