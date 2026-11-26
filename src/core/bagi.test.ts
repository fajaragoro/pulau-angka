import { describe, expect, it } from 'vitest';
import { answerOf, bid, factLabel, isSkill, isValidFact, parseFact } from './facts';
import { BAGI, BAGI_CORE, BAGI_DAYS, BAGI_FACTS, BAGI_JURUS, CORE_FAMILIES, MULT_CHECK, SKILL_IDS, TEST_FACTS, dq } from './programs/bagi';
import {
  SKILLS,
  ceritaWork,
  factorsOf,
  faktorWork,
  fpbPair,
  fpbWork,
  gcd,
  isPrime,
  kali1Work,
  kali2Work,
  kpkPair,
  kpkWork,
  lcm,
  makeWork,
  pohonWork,
  porogapitNumbers,
  porogapitWork,
  primaWork,
  primeFactors,
  sisaWork,
  storyOf,
} from './programs/bagiWork';
import { type Work, classify } from './work';
import { KALI, TAMBAH, defaultProgramFor } from './programs';
import { capOf, dayDef, fluentOf, learnedFacts, testMsOf } from './program';
import { PracticeQueue, type SessionAnswer, type SessionPlan, SESSION_CAP_MS, buildBonusPlan, buildDailyPlan, buildDemoPlan, knownPool } from './session';
import { applySession, newProfile, programAllowed, toStored, toView } from './progress';
import { buildReport, multWeak } from './report';
import { type AccessConfig, accessValid, addAccessCode, codePrograms, entitlements, exportBackup, mergeAccess, newAccount, parseBackup } from './backup';
import { buildKantinBagi } from './kantin';
import { isInteractive } from './jurus';
import { addDays, mulberry32 } from './util';
import type { Profile } from './types';

const D0 = '2026-03-02';
const rng = () => mulberry32(7);

/* ---------- Pembantu membaca lembar kerja ---------- */

/** Isi satu baris (teks tetap + jawaban kotak) sebagai string angka. */
function rowValue(w: Work, r: number): string {
  return w.rows[r].map((s) => (s?.c !== undefined ? w.cells[s.c].ans : s?.v && /^\d$/.test(s.v) ? s.v : '')).join('');
}

/** Setiap kotak: jawabannya sendiri dinilai benar, dan jawaban salah selalu punya jenis kesalahan. */
function checkCells(w: Work) {
  for (const c of w.cells) {
    expect(classify(c, c.ans)).toBeNull();
    expect(c.ans).toMatch(/^\d+$/);
    const wrong = c.ans === '9' ? '8' : String(Number(c.ans) + 1);
    expect(classify(c, wrong)).not.toBeNull();
    expect(c.say.length).toBeGreaterThan(5);
  }
}

describe('Hook: pembagian = perkalian dibalik, 100 soal → 15 keluarga', () => {
  it('100 fakta pembagian unik, semuanya dari keluarga perkalian 1–10', () => {
    expect(BAGI_FACTS).toHaveLength(100);
    expect(new Set(BAGI_FACTS).size).toBe(100);
    for (const f of BAGI_FACTS) {
      const [p, d] = parseFact(f);
      const q = answerOf(f);
      expect(Number.isInteger(q)).toBe(true);
      expect(d * q).toBe(p);
      expect(isValidFact(f)).toBe(true);
    }
  });

  it('keluarga 7 × 8 = 56 memberi 56 : 8 = 7 dan 56 : 7 = 8', () => {
    expect(answerOf('56:8')).toBe(7);
    expect(answerOf('56:7')).toBe(8);
    expect(bid(8, 7)).toBe('56:8');
    expect(bid(7, 8)).toBe('56:7');
  });

  it('fakta inti = 25 soal pembagian dari tepat 15 keluarga', () => {
    expect(BAGI_CORE).toHaveLength(25);
    expect(CORE_FAMILIES).toHaveLength(15);
    const families = new Set(BAGI_CORE.map((f) => dq(f).sort((a, b) => a - b).join('x')));
    expect(families.size).toBe(15);
    expect(BAGI_JURUS).toHaveLength(75);
  });

  it('layar Rahasia: 100 → 64 → 49 → 36 → 25 → 15, dihitung dari tabel', () => {
    const remaining: number[] = [];
    for (let s = 0; s < BAGI.secret.length; s++) {
      let n = 0;
      for (const a of BAGI.nums)
        for (const b of BAGI.nums) {
          const gone = BAGI.secret.slice(1, s + 1).some((st) => st.gone?.(a, b));
          if (!gone) n++;
        }
      remaining.push(n);
    }
    expect(remaining).toEqual(BAGI.secret.map((s) => s.n));
    expect(remaining.at(-1)).toBe(15);
    // Kotak yang tersisa di akhir = satu wakil tiap keluarga inti.
    expect(BAGI.secretList).toHaveLength(15);
  });

  it('kotak peta = bilangan yang dibagi, baris = pembagi, kolom = hasil', () => {
    expect(BAGI.cell(7, 8)).toBe('56:7');
    expect(BAGI.cellText!(7, 8)).toBe('56');
  });
});

describe('Generator soal prosedur: jawaban selalu benar', () => {
  it('perkalian bersusun 2 × 1: baris hasil = a × m (semua pasangan)', () => {
    for (let a = 10; a <= 99; a++)
      for (let m = 2; m <= 9; m++) {
        const w = kali1Work(a, m);
        expect(rowValue(w, 3)).toBe(String(a * m));
        expect(w.result).toBe(String(a * m));
        checkCells(w);
      }
  });

  it('perkalian bersusun 2 × 2: dua baris hasil kali dan jumlahnya benar', () => {
    for (let a = 11; a <= 99; a += 3)
      for (let b = 11; b <= 99; b += 2) {
        if (b % 10 === 0) continue;
        const w = kali2Work(a, b);
        expect(Number(rowValue(w, 2))).toBe(a * (b % 10));
        expect(Number(rowValue(w, 3))).toBe(a * Math.floor(b / 10) * 10);
        expect(Number(rowValue(w, 4))).toBe(a * b);
        checkCells(w);
      }
  });

  it('porogapit: hasil bagi di atas dan sisa di baris terakhir selalu benar', () => {
    for (let d = 2; d <= 9; d++)
      for (let n = 10 * d; n <= 9999; n += n < 1000 ? 1 : 7) {
        const w = porogapitWork(n, d);
        const q = Math.floor(n / d);
        expect(Number(rowValue(w, 0))).toBe(q);
        const last = w.rows.length - 1;
        expect(Number(rowValue(w, last).slice(-1))).toBe(n % d);
        expect(w.result).toBe(n % d ? `${q} sisa ${n % d}` : String(q));
        checkCells(w);
      }
  });

  it('porogapit: setiap baris kali = pembagi × angka hasil, setiap baris kurang benar', () => {
    const w = porogapitWork(745, 3); // 248 sisa 1
    expect(rowValue(w, 0)).toBe('248');
    expect(rowValue(w, 2)).toBe('6');
    expect(rowValue(w, 3)).toBe('14');
    expect(rowValue(w, 4)).toBe('12');
    expect(rowValue(w, 5)).toBe('25');
    expect(rowValue(w, 6)).toBe('24');
    expect(rowValue(w, 7)).toBe('1');
  });

  it('porogapit dengan 0 di hasil: 2418 : 6 = 403', () => {
    const w = porogapitWork(2418, 6);
    expect(rowValue(w, 0)).toBe('403');
    expect(w.result).toBe('403');
  });

  it('pembagian bersisa, faktor, kelipatan, prima, pohon faktor, FPB, KPK', () => {
    const s = sisaWork(23, 5);
    expect(s.cells.map((c) => c.ans)).toEqual(['4', '3']);
    const f = faktorWork(24);
    expect(f.cells.map((c) => c.ans)).toEqual(['24', '12', '8', '6', '8']);
    expect(primaWork(91).cells[0].ans).toBe('7');
    expect(primaWork(97).cells[0].ans).toBe('97');
    const t = pohonWork(36);
    expect(t.cells.map((c) => c.ans)).toEqual(['2', '18', '2', '9', '3', '3']);
    expect(t.result).toBe('2 × 2 × 3 × 3');
    expect(fpbWork(12, 18).cells[0].ans).toBe('6');
    expect(kpkWork(4, 6).cells[0].ans).toBe('12');
  });

  it('semua keterampilan: 300 soal acak per keterampilan selalu konsisten', () => {
    const r = mulberry32(2026);
    for (const s of SKILLS) {
      for (let i = 0; i < 300; i++) {
        const w = makeWork(s.id, r);
        expect(w.key).toBe(s.id);
        expect(w.cells.length).toBeGreaterThan(0);
        checkCells(w);
        for (const row of w.rows) for (const slot of row) if (slot?.c !== undefined) expect(slot.c).toBeLessThan(w.cells.length);
        // Setiap kotak muncul tepat sekali di tata letak.
        const used = w.rows.flat().filter((x) => x?.c !== undefined).map((x) => x!.c);
        expect(new Set(used).size).toBe(w.cells.length);
      }
    }
  });

  it('porogapit acak: hasil minimal 2 angka; opsi nol menghasilkan 0 di hasil', () => {
    const r = mulberry32(5);
    for (let i = 0; i < 200; i++) {
      const [n, d] = porogapitNumbers(4, r, { zero: true });
      expect(Math.floor(n / d)).toBeGreaterThanOrEqual(10);
      expect(String(Math.floor(n / d))).toContain('0');
      const [n2, d2] = porogapitNumbers(3, r, { remainder: false });
      expect(n2 % d2).toBe(0);
    }
  });
});


describe('Deteksi jenis kesalahan', () => {
  it('perkalian bersusun: lupa menambah simpanan → "simpan"', () => {
    const w = kali1Work(47, 6); // 7×6=42 tulis 2 simpan 4; 4×6=24+4=28
    const tens = w.cells.find((c) => c.ans === '8')!;
    expect(classify(tens, '4')).toBe('simpan');
    expect(classify(tens, '5')).toBe('fakta');
    const carry = w.cells.find((c) => c.small)!;
    expect(carry.ans).toBe('4');
    expect(classify(carry, '2')).toBe('simpan');
  });

  it('perkalian 2 × 2: lupa 0 di baris kedua → "nilai"', () => {
    const w = kali2Work(34, 26);
    const zero = w.cells.find((c) => c.kind === 'nilai')!;
    expect(zero.ans).toBe('0');
    expect(classify(zero, '8')).toBe('nilai');
  });

  it('porogapit: hasil terlalu besar, terlalu kecil, lupa nol, salah menurunkan, salah mengurangi', () => {
    const w = porogapitWork(156, 4); // 15:4 = 3 sisa 3, turunkan 6 → 36:4 = 9
    const q1 = w.cells[0];
    expect(q1.ans).toBe('3');
    expect(classify(q1, '4')).toBe('besar');
    expect(classify(q1, '2')).toBe('kecil');
    const down = w.cells.find((c) => c.kind === 'turun')!;
    expect(down.ans).toBe('6');
    expect(classify(down, '5')).toBe('turun');
    const sub = w.cells.find((c) => c.kind === 'kurang')!;
    expect(classify(sub, '4')).toBe('kurang');

    const z = porogapitWork(412, 4); // 103
    const zeroCell = z.cells.find((c) => c.ans === '0' && c.say.includes('lebih kecil'))!;
    expect(classify(zeroCell, '3')).toBe('nol');
  });

  it('pembagian bersisa: sisa ≥ pembagi → "kecil", lewat → "besar"', () => {
    const w = sisaWork(23, 5);
    expect(classify(w.cells[0], '3')).toBe('kecil');
    expect(classify(w.cells[0], '5')).toBe('besar');
  });

  it('KPK/FPB tertukar, KPK dari hasil kali, FPB bukan yang terbesar', () => {
    expect(classify(kpkWork(4, 6).cells[0], '24')).toBe('kali');
    expect(classify(kpkWork(4, 6).cells[0], '2')).toBe('tukar');
    expect(classify(fpbWork(12, 18).cells[0], '36')).toBe('tukar');
    expect(classify(fpbWork(12, 18).cells[0], '3')).toBe('faktor');
    expect(classify(fpbWork(12, 18).cells[0], '5')).toBe('lain');
  });

  it('soal cerita: memakai KPK padahal yang ditanya FPB → "tukar"', () => {
    const w = ceritaWork(storyOf('fpb', 12, 18, 0, mulberry32(1)));
    expect(w.cells[0].ans).toBe('6');
    expect(classify(w.cells[0], '36')).toBe('tukar');
    const k = ceritaWork(storyOf('kpk', 4, 6, 1, mulberry32(1)));
    expect(k.cells[0].ans).toBe('12');
    expect(classify(k.cells[0], '2')).toBe('tukar');
    expect(classify(k.cells[0], '24')).toBe('kali');
  });

  it('pohon faktor: memilih bukan prima → "prima", bukan yang terkecil → "urut"', () => {
    const w = pohonWork(36);
    expect(classify(w.cells[0], '4')).toBe('prima');
    expect(classify(w.cells[0], '3')).toBe('urut');
    expect(classify(w.cells[0], '5')).toBe('fakta');
  });

  it('prima: menjawab 1 → "prima", faktor yang bukan terkecil → "urut"', () => {
    expect(classify(primaWork(21).cells[0], '1')).toBe('prima');
    expect(classify(primaWork(21).cells[0], '7')).toBe('urut');
  });
});

describe('KPK & FPB', () => {
  it('gcd / lcm / faktor / prima', () => {
    expect(gcd(12, 18)).toBe(6);
    expect(gcd(7, 9)).toBe(1);
    expect(lcm(4, 6)).toBe(12);
    expect(lcm(6, 8)).toBe(24);
    expect(lcm(3, 5)).toBe(15);
    expect(factorsOf(24)).toEqual([1, 2, 3, 4, 6, 8, 12, 24]);
    expect(primeFactors(84)).toEqual([2, 2, 3, 7]);
    expect([2, 3, 5, 7, 11, 13, 97].every(isPrime)).toBe(true);
    expect([1, 9, 21, 51, 91].some(isPrime)).toBe(false);
  });

  it('pasangan acak: FPB ≥ 2 dan ≤ 60; KPK ≤ 72 dan tidak saling membagi', () => {
    const r = mulberry32(11);
    for (let i = 0; i < 500; i++) {
      const [a, b] = fpbPair(r);
      expect(gcd(a, b)).toBeGreaterThanOrEqual(2);
      expect(Math.max(a, b)).toBeLessThanOrEqual(60);
      const [x, y] = kpkPair(r);
      expect(lcm(x, y)).toBeLessThanOrEqual(72);
      expect(x % y !== 0 && y % x !== 0).toBe(true);
    }
  });
});

/* ---------- Kurikulum ---------- */

function play(p: Profile, plan: SessionPlan, today: string, ok: (f: string) => boolean = () => true, ms = 1500) {
  const answers: SessionAnswer[] = [];
  for (const ph of plan.phases) {
    if (ph.type === 'quiz') for (const f of ph.items) answers.push({ f, ok: ok(f), ms, tag: ph.tag });
    if (ph.type === 'practice') {
      const q = new PracticeQueue(ph.newFacts, ph.known, rng());
      for (let i = 0; i < 8; i++) {
        const f = q.next();
        answers.push({ f, ok: ok(f), ms, tag: ph.tag });
        q.report(f, ok(f));
      }
    }
  }
  return applySession(p, plan, answers, today);
}

describe('Kurikulum 30 hari Pembagian', () => {
  it('30 hari: ujian di hari 7, 14, 21, 28; tes akhir 29–30', () => {
    expect(BAGI_DAYS).toHaveLength(30);
    BAGI_DAYS.forEach((d, i) => expect(d.day).toBe(i + 1));
    expect(BAGI_DAYS.filter((d) => d.kind === 'exam').map((d) => d.day)).toEqual([7, 14, 21, 28]);
    expect(BAGI_DAYS.filter((d) => d.kind === 'final').map((d) => d.day)).toEqual([29, 30]);
    expect([1, 2, 3].map((d) => dayDef(BAGI, d).part)).toEqual([0, 1, 2]);
  });

  it('25 fakta inti diperkenalkan tepat sekali sampai hari 12', () => {
    const intro = BAGI_DAYS.flatMap((d) => d.newFacts ?? []);
    expect(intro.sort()).toEqual([...BAGI_CORE].sort());
    expect(Math.max(...BAGI_DAYS.filter((d) => d.newFacts).map((d) => d.day))).toBe(12);
  });

  it('13 keterampilan diajarkan sampai hari 27, setelah fakta dasar', () => {
    const taught = BAGI_DAYS.flatMap((d) => (d.teach ?? []).filter(isSkill));
    expect(taught.sort()).toEqual([...SKILL_IDS].sort());
    const first = Math.min(...BAGI_DAYS.filter((d) => (d.teach ?? []).some(isSkill)).map((d) => d.day));
    expect(first).toBe(13);
    expect(learnedFacts(BAGI, 27).filter(isSkill)).toHaveLength(13);
  });

  it('75 fakta jurus beres lewat keluarga 1, 10, 2, 5, 9 setelah hari 3', () => {
    const taught = new Set(BAGI_DAYS.slice(0, 3).flatMap((d) => d.teach ?? []));
    expect(BAGI_JURUS.every((f) => taught.has(f))).toBe(true);
    expect(BAGI_CORE.some((f) => taught.has(f))).toBe(false);
  });

  it('setiap jurus ada, bisa dibangun, dan punya langkah yang dikerjakan anak sendiri', () => {
    for (const d of BAGI_DAYS) if (d.jurus) expect(BAGI.familyJurus[d.jurus]).toBeTypeOf('function');
    for (const [k, fn] of Object.entries(BAGI.familyJurus)) {
      const j = fn();
      expect(j.steps.length, k).toBeGreaterThanOrEqual(3);
      expect(j.steps.some((s) => isInteractive(s.vis)), k).toBe(true);
      // Jurus disimpan bersama rencana sesi di IndexedDB: harus data polos.
      expect(structuredClone(j)).toEqual(j);
    }
    for (const f of [...BAGI_CORE, ...SKILL_IDS, ...MULT_CHECK]) {
      expect(BAGI.jurusForFact(f).steps.length).toBeGreaterThan(0);
      expect(BAGI.hintForFact(f).length).toBeGreaterThan(5);
    }
  });

  it('tes awal (3 bagian) dan tes akhir (2 bagian) berisi soal yang sama persis', () => {
    const base = [0, 1, 2].flatMap((i) => BAGI.baselinePart(i));
    const fin = [0, 1].flatMap((i) => BAGI.finalPart(i));
    expect(new Set(base).size).toBe(base.length);
    expect([...base].sort()).toEqual([...fin].sort());
    expect(base).toHaveLength(TEST_FACTS.length + SKILL_IDS.length + MULT_CHECK.length);
    expect(TEST_FACTS.filter((f) => BAGI_CORE.includes(f))).toHaveLength(25);
  });

  it('ujian pulau: hanya materi yang sudah dipelajari', () => {
    for (const island of [1, 2, 3, 4]) {
      const examDay = island * 7;
      const learned = new Set(learnedFacts(BAGI, examDay - 1));
      const items = BAGI.examItems(island, rng());
      expect(items.length).toBeGreaterThanOrEqual(10);
      for (const f of items) expect(learned.has(f), `${island}:${f}`).toBe(true);
    }
  });

  it('alur penuh 30 hari (semua benar) sampai tamat, sesi 5 menit, rencana bisa disimpan', () => {
    let p = newProfile('Sari', 5, '#0F8F8A', 0, D0, 'bagi');
    let date = D0;
    const kinds: string[] = [];
    for (let i = 0; i < 40 && !p.progress.completedAt; i++) {
      const plan = buildDailyPlan(p, date, rng());
      expect(plan.capMs).toBe(300_000);
      expect(plan.program).toBe('bagi');
      expect(structuredClone(plan)).toEqual(plan);
      for (const ph of plan.phases) {
        const keys = ph.type === 'quiz' ? ph.items : ph.type === 'practice' ? [...ph.newFacts, ...ph.known] : [];
        for (const k of keys) expect(isValidFact(k), k).toBe(true);
        // Selingan latihan selalu fakta cepat, bukan soal prosedur.
        if (ph.type === 'practice') expect(ph.known.some(isSkill)).toBe(false);
      }
      kinds.push(plan.kind);
      p = play(p, plan, date).profile;
      date = addDays(date, 1);
    }
    expect(p.progress.completedAt).not.toBeNull();
    expect(kinds).toHaveLength(30);
    expect(Object.keys(p.progress.baseline)).toHaveLength(TEST_FACTS.length + SKILL_IDS.length + MULT_CHECK.length);
    expect(Object.keys(p.progress.final)).toHaveLength(TEST_FACTS.length + SKILL_IDS.length + MULT_CHECK.length);
  });

  it('gagal ujian pulau 3 → ulangan khusus memakai jurus keterampilan yang salah', () => {
    let p = newProfile('Sari', 5, '#0F8F8A', 0, D0, 'bagi');
    let date = D0;
    while (p.progress.day < 21) {
      p = play(p, buildDailyPlan(p, date, rng()), date).profile;
      date = addDays(date, 1);
    }
    const exam = buildDailyPlan(p, date, rng());
    expect(exam.kind).toBe('exam');
    p = play(p, exam, date, (f) => !isSkill(f)).profile;
    expect(p.progress.pending?.stage).toBe('remedial1');
    expect(p.progress.pending?.failed.every(isSkill)).toBe(true);
    const rem = buildDailyPlan(p, addDays(date, 1), rng());
    expect(rem.kind).toBe('remedial');
    expect(rem.phases[0].type === 'jurus' && rem.phases[0].jurus.length).toBeGreaterThan(0);
  });

  it('batas lancar & waktu tes per jenis soal', () => {
    expect(fluentOf(BAGI, '56:8')).toBe(4000);
    expect(fluentOf(BAGI, '#p31')).toBe(60_000);
    expect(testMsOf(BAGI, '#k22')).toBe(150_000);
    expect(testMsOf(BAGI, '56:8')).toBe(7000);
  });

  it('program lama tidak berubah: tetap 3 menit, tanpa keterampilan', () => {
    expect(capOf(KALI)).toBe(SESSION_CAP_MS);
    expect(capOf(TAMBAH)).toBe(SESSION_CAP_MS);
    const p = newProfile('Budi', 4, '#0F8F8A', 0, D0, 'kali');
    expect(buildDailyPlan(p, D0, rng()).capMs).toBe(180_000);
    expect(buildDemoPlan(rng()).capMs).toBe(180_000);
    expect(fluentOf(KALI, '7x8')).toBe(3000);
  });

  it('demo Pembagian: tes kilat, jurus keluarga, makhluk 56 : 8', () => {
    const plan = buildDemoPlan(rng(), BAGI);
    expect(plan.newFacts).toEqual(['56:8']);
    expect(plan.phases.map((p) => p.type)).toEqual(['quiz', 'jurus', 'practice']);
    expect(structuredClone(plan)).toEqual(plan);
  });
});

describe('Penguasaan, kesalahan, rapor', () => {
  it('soal prosedur: lancar jika benar tanpa salah langkah dalam batas waktunya', () => {
    const p = newProfile('Sari', 5, '#0F8F8A', 0, D0, 'bagi');
    const plan = buildDailyPlan(p, D0, rng());
    const answers: SessionAnswer[] = [
      { f: '#p31', ok: true, ms: 45_000, tag: 'practice' },
      { f: '#k21', ok: false, ms: 50_000, tag: 'practice', err: ['simpan'] },
      { f: '#k21', ok: false, ms: 50_000, tag: 'practice', err: ['simpan', 'fakta'] },
    ];
    const { profile } = applySession(p, plan, answers, D0);
    expect(profile.facts['#p31'].status).toBe('fluent');
    expect(profile.facts['#k21'].status).toBe('wrong');
    expect(profile.errs).toEqual({ simpan: 2, fakta: 1 });
    expect(profile.log.at(-1)!.e).toEqual(['simpan', 'fakta']);
    // Kesalahan ikut tersimpan & terbaca lagi.
    const back = toView(toStored(profile));
    expect(back.errs).toEqual({ simpan: 2, fakta: 1 });
    const r = buildReport(profile, D0);
    expect(r.title).toBe('Pembagian, Bersusun & KPK-FPB');
    expect(r.skills).toHaveLength(13);
    expect(r.errNotes[0]).toMatchObject({ kind: 'simpan', count: 2 });
    expect(r.materi.find((m) => m.title.startsWith('Pembagian bersusun'))!.note).toContain('langkah');
  });

  it('cek perkalian inti di tes awal: lemah → rekomendasi Perkalian', () => {
    let p = newProfile('Sari', 5, '#0F8F8A', 0, D0, 'bagi');
    for (let d = 0; d < 3; d++) p = play(p, buildDailyPlan(p, addDays(D0, d), rng()), addDays(D0, d), (f) => !f.includes('x')).profile;
    expect(multWeak(p)).toBe(true);
    let q = newProfile('Sari', 5, '#0F8F8A', 0, D0, 'bagi');
    for (let d = 0; d < 3; d++) q = play(q, buildDailyPlan(q, addDays(D0, d), rng()), addDays(D0, d)).profile;
    expect(multWeak(q)).toBe(false);
  });

  it('Ronde Bonus Kilat & Revans hanya fakta; Rapor Perkalian tetap seperti dulu', () => {
    let p = newProfile('Sari', 5, '#0F8F8A', 0, D0, 'bagi');
    let date = D0;
    while (p.progress.day < 23) {
      p = play(p, buildDailyPlan(p, date, rng()), date).profile;
      date = addDays(date, 1);
    }
    const kilat = buildBonusPlan(p, 'kilat')!;
    expect(kilat.phases[0].type === 'practice' && kilat.phases[0].known.some(isSkill)).toBe(false);
    expect(knownPool(p, [], rng()).some(isSkill)).toBe(false);
    const k = buildReport(newProfile('Budi', 4, '#0F8F8A', 0, D0, 'kali'), D0);
    expect(k.title).toBe('Perkalian 1–10');
    expect(k.skills).toHaveLength(0);
  });

  it('label keterampilan untuk rapor', () => {
    expect(factLabel('#p31')).toBe('Porogapit 3 angka : 1 angka');
    expect(factLabel('56:8')).toBe('56 : 8');
  });

  it('Kantin Pembagian: 10 soal bertingkat, jawaban bilangan bulat positif; KPK/FPB setelah dipelajari', () => {
    const early = buildKantinBagi('Sari', learnedFacts(BAGI, 5), rng());
    expect(early).toHaveLength(10);
    for (const q of early) expect(Number.isInteger(q.answer) && q.answer > 0).toBe(true);
    expect(early.map((q) => q.level)).toEqual([...early.map((q) => q.level)].sort());
    const late = buildKantinBagi('Sari', learnedFacts(BAGI, 27), rng());
    expect(late.find((q) => q.kind === 'jadwal')!.explain).toContain('KPK');
    expect(late.find((q) => q.kind === 'bungkus')!.explain).toContain('FPB');
    for (let s = 0; s < 200; s++) for (const q of buildKantinBagi('Sari', learnedFacts(BAGI, 27), mulberry32(s))) expect(Number.isInteger(q.answer) && q.answer > 0).toBe(true);
  });
});

/* ---------- Kode akses per program + paket ---------- */

const CFG: AccessConfig = {
  code: '3016',
  keepOldUsers: true,
  codes: [
    { code: '3016', programs: ['kali', 'tambah'] },
    { code: '5024', programs: ['bagi'] },
    { code: '7350', programs: ['kali', 'tambah', 'bagi'] },
  ],
};

describe('Kode akses per program + paket', () => {
  it('kode lama membuka Perkalian + Penjumlahan, 5024 membuka Pembagian, paket membuka semua', () => {
    expect(codePrograms('3016', CFG)).toEqual(['kali', 'tambah']);
    expect(codePrograms(' 5024 ', CFG)).toEqual(['bagi']);
    expect(codePrograms('7350', CFG)).toEqual(['kali', 'tambah', 'bagi']);
    expect(codePrograms('1234', CFG)).toEqual([]);
  });

  it('pembeli lama (data versi lama) tetap punya Perkalian + Penjumlahan, tanpa Pembagian', () => {
    const acc = { ...newAccount(D0), access: { code: '3016', at: '2025-12-01' } };
    expect(entitlements(acc, CFG)).toEqual(['kali', 'tambah']);
    expect(accessValid(acc.access, CFG)).toBe(true);
  });

  it('pembeli lama yang membeli Pembagian: dua kode di satu browser', () => {
    const acc = { ...newAccount(D0), access: { code: '3016', at: '2025-12-01' } };
    const next = addAccessCode(acc, '5024', CFG, D0)!;
    expect(entitlements(next, CFG)).toEqual(['kali', 'tambah', 'bagi']);
    expect(next.access).toEqual(acc.access);
    expect(addAccessCode(acc, '9999', CFG, D0)).toBeNull();
    // Memasukkan kode yang sama dua kali tidak menggandakan data.
    expect(addAccessCode(next, '5024', CFG, D0)!.keys).toHaveLength(1);
  });

  it('pembeli Pembagian saja hanya dapat Pembagian', () => {
    const acc = addAccessCode(newAccount(D0), '5024', CFG, D0)!;
    expect(entitlements(acc, CFG)).toEqual(['bagi']);
    expect(accessValid(acc.access, CFG, acc.keys)).toBe(true);
    expect(entitlements(newAccount(D0), CFG)).toEqual([]);
  });

  it('kode diganti: keepOldUsers=true tetap masuk dengan program lamanya, false harus kode baru', () => {
    const acc = addAccessCode(newAccount(D0), '5024', CFG, D0)!;
    const changed: AccessConfig = { ...CFG, codes: [{ code: '3016', programs: ['kali', 'tambah'] }, { code: '6060', programs: ['bagi'] }] };
    expect(entitlements(acc, changed)).toEqual(['bagi']);
    expect(entitlements(acc, { ...changed, keepOldUsers: false })).toEqual([]);
    const legacy = { ...newAccount(D0), access: { code: '1111', at: '2025-01-01' } };
    expect(entitlements(legacy, changed)).toEqual(['kali', 'tambah']);
    expect(entitlements(legacy, { ...changed, keepOldUsers: false })).toEqual([]);
  });

  it('konfigurasi lama tanpa daftar kode tetap bekerja', () => {
    expect(codePrograms('3016', { code: '3016', keepOldUsers: true })).toEqual(['kali', 'tambah']);
    expect(codePrograms('5024', { code: '3016', keepOldUsers: true })).toEqual([]);
  });

  it('cadangan menyimpan & memulihkan kode per program; pemulihan tidak menghapus akses', () => {
    let acc = addAccessCode({ ...newAccount(D0), access: { code: '3016', at: D0 } }, '5024', CFG, D0)!;
    const sp = toStored(newProfile('Sari', 5, '#0F8F8A', 0, D0, 'bagi'));
    acc = { ...acc, profiles: [sp] };
    const back = parseBackup(exportBackup(acc, `${D0}T00:00:00Z`));
    expect(back.keys).toEqual(acc.keys);
    expect(back.profiles[0].program).toBe('bagi');
    const merged = mergeAccess(acc, { access: null });
    expect(entitlements(merged, CFG)).toEqual(['kali', 'tambah', 'bagi']);
  });

  it('pemilih program: hanya program yang dibuka & sesuai kelas', () => {
    const sp = { grade: 5, tracks: {} };
    expect(programAllowed(sp, 'bagi', ['bagi'])).toBe(true);
    expect(programAllowed(sp, 'kali', ['bagi'])).toBe(false);
    expect(programAllowed({ grade: 3, tracks: {} }, 'bagi', ['bagi'])).toBe(false);
    expect(programAllowed(sp, 'bagi')).toBe(true);
    expect(defaultProgramFor(5, ['bagi'])).toBe('bagi');
    expect(defaultProgramFor(5, ['kali', 'tambah', 'bagi'])).toBe('kali');
    expect(defaultProgramFor(1, ['kali', 'tambah'])).toBe('tambah');
  });
});
