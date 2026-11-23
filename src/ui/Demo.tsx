import { useEffect, useMemo, useState } from 'react';
import type { FactId } from '../core/types';
import { factLabel, parseFact } from '../core/facts';
import { gradeAnswer } from '../core/mastery';
import { type CellColor, gradeColor } from '../core/progress';
import type { Program } from '../core/program';
import { PROGRAMS, defaultProgram } from '../core/programs';
import { type SessionAnswer, buildDemoPlan } from '../core/session';
import { PAYMENT_URL, PRICE_LABEL } from '../config';
import { Creature, Legend, MapGrid, ParentGate, ShrinkGrid } from './parts';
import { SessionRunner } from './Session';
import { sfx, speak, stopSpeak } from './sound';

export interface DemoKid {
  name: string;
  grade: number;
}

/** Kelas 1–2 mencoba demo Penjumlahan, kelas 3–6 demo Perkalian. */
export const demoProg = (k: DemoKid | null): Program => PROGRAMS[defaultProgram(k?.grade ?? 3)];

/** Teks demo yang berbeda per program. */
const COPY = {
  kali: {
    hook: 'Perkalian 1–10 itu bukan 100 hafalan.',
    hookN: 'Cuma 15.',
    jurus: '×10 dan ×1',
    creatureLine: 'Jurus 5-6-7-8: 56 = 7 × 8. Ulangi 3 hari, ia jadi emas selamanya.',
    easyLabel: 'fakta beres lewat jurus ×1 & ×10',
    easy: (a: number, b: number) => [1, 10].includes(a) || [1, 10].includes(b),
    materi: 'perkalian bilangan cacah sampai 100',
    fase: 'Fase B, kelas 3–4',
    path: [
      ['1', 'Hari 1–7: Pulau Jurus', '×1, ×10, ×2, ×5, ×9, bolak-balik → 75 kotak menyala'],
      ['2', 'Hari 8–14: Pulau Tiga-Empat', '9 fakta inti pertama'],
      ['3', 'Hari 15–21: Pulau Enam-Delapan', '5 fakta inti berikutnya, termasuk 7×8'],
      ['4', 'Hari 22–28: Pulau Bandel', 'fakta inti terakhir + fakta bandel pribadi'],
      ['★', 'Hari 29–30: Tes akhir', 'peta sesudah + sertifikat'],
    ],
  },
  tambah: {
    hook: 'Penjumlahan itu bukan 100 hafalan.',
    hookN: 'Cuma 10.',
    jurus: 'Kotak Sepuluh dan Jembatan Sepuluh',
    creatureLine: 'Jurus Jembatan Sepuluh: 8 + 2 = 10, lalu tambah 3 jadi 13. Ulangi 3 hari, ia jadi emas selamanya.',
    easyLabel: 'fakta beres lewat jurus tambah 0 & tambah 1',
    easy: (a: number, b: number) => Math.min(a, b) <= 1,
    materi: 'penjumlahan dan pengurangan sampai 20',
    fase: 'Fase A, kelas 1–2',
    path: [
      ['1', 'Hari 1–7: Pulau Hitung', 'tambah 0, 1, 2, kotak sepuluh, teman sepuluh'],
      ['2', 'Hari 8–14: Pulau Kembar', 'kembar, kembar tambah satu, tambah 9'],
      ['3', 'Hari 15–21: Pulau Jembatan Sepuluh', '10 fakta inti, termasuk 5+8'],
      ['4', 'Hari 22–28: Pulau Balik', 'pengurangan sampai 18 lewat penjumlahan'],
      ['★', 'Hari 29–30: Tes akhir', 'peta sesudah + sertifikat'],
    ],
  },
};

export function Home({ initial, onStart, onCode, onPrivacy }: { initial: DemoKid | null; onStart: (k: DemoKid) => void; onCode: () => void; onPrivacy: () => void }) {
  const [name, setName] = useState(initial?.name ?? '');
  const [grade, setGrade] = useState<number | null>(initial?.grade ?? null);
  const ready = name.trim().length > 0 && grade !== null;
  const P = demoProg(grade === null ? null : { name, grade });
  const copy = COPY[P.id];
  return (
    <div className="stack">
      <div className="row between">
        <span className="badge sun">Pulau Angka</span>
        <button className="link" onClick={onCode}>
          Sudah punya kode akses?
        </button>
      </div>
      <div className="row" style={{ justifyContent: 'center', gap: 4 }}>
        <Creature fact={P.core[1]} size={70} />
        <Creature fact={P.demo.creature} size={92} className="wiggle" />
        <Creature fact={P.core[10] ?? P.core[6]} size={70} />
      </div>
      <h1 className="center">
        {copy.hook} <span className="hl">{copy.hookN}</span>
      </h1>
      <p className="center">Program 30 hari, maksimal 3 menit sehari, untuk anak SD kelas 1–6: Penjumlahan untuk kelas 1–2, Perkalian untuk kelas 3–6. Coba Hari 1 sekarang, gratis.</p>
      <div className="card stack">
        <div>
          <label className="lbl" htmlFor="nama">
            Nama panggilan anak
          </label>
          <input id="nama" className="input" maxLength={16} value={name} placeholder="mis. Rara" onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </div>
        <div>
          <span className="lbl">Kelas berapa?</span>
          <div className="chips">
            {[1, 2, 3, 4, 5, 6].map((g) => (
              <button key={g} className={'chip' + (grade === g ? ' on' : '')} aria-pressed={grade === g} onClick={() => setGrade(g)}>
                {g}
              </button>
            ))}
          </div>
        </div>
        {grade !== null && (
          <div className="banner good">
            Kelas {grade}: demo <b>{P.name}</b>
            {P.id === 'tambah' ? ' (tambah & kurang sampai 20). Semua soal dibacakan, jadi anak yang belum lancar membaca tetap bisa ikut.' : ' (perkalian 1–10).'}
          </div>
        )}
        <button className="btn" disabled={!ready} onClick={() => onStart({ name: name.trim(), grade: grade! })}>
          Mulai demo gratis
        </button>
        <p className="small muted center">Tanpa daftar, tanpa login. Data anak tidak dikirim ke mana pun.</p>
      </div>
      <button className="link" onClick={onPrivacy}>
        Privasi & data anak
      </button>
    </div>
  );
}

export function Secret({ name, prog, onDone }: { name: string; prog: Program; onDone: () => void }) {
  const [stage, setStage] = useState(0);
  const steps = prog.secret;
  const last = steps.length - 1;
  const s = steps[stage];
  useEffect(() => {
    if (prog.speak) speak(s.text);
    return stopSpeak;
  }, [prog, s]);
  return (
    <div className="stack">
      <h2 className="center">Rahasia 100 → {steps[last].n}</h2>
      {stage === 0 && (
        <div className="banner">
          <b>Ini belum soal.</b> Ini rahasia kenapa {prog.name.toLowerCase()} jadi gampang. Soal dan jurusnya mulai setelah layar ini.
        </div>
      )}
      <div className="card sun center tight">
        <div className="bigstat" key={stage} style={{ animation: 'pop .35s' }}>
          {s.n}
        </div>
        <div className="small">{stage === 0 ? 'soal di tabel ini' : stage < last ? 'soal yang belum beres' : 'soal inti. Hanya ini yang perlu dihafal!'}</div>
      </div>
      <ShrinkGrid stage={stage} prog={prog} labels />
      {stage > 0 && stage < last && (
        <div className="legend" style={{ justifyContent: 'center' }}>
          <span>
            <b style={{ background: 'var(--good)' }} />
            Beres di langkah ini
          </span>
          <span>
            <b style={{ background: 'var(--gray)' }} />
            Belum beres
          </span>
        </div>
      )}
      <p className="center" style={{ minHeight: 48, fontWeight: 500 }}>
        {s.text}
      </p>
      {stage === last && (
        <div className="card tight center">
          <div className="small" style={{ fontWeight: 600, marginBottom: 6 }}>
            {prog.core.length} soal yang perlu dihafal:
          </div>
          <div className="row wrap" style={{ justifyContent: 'center', gap: 6 }}>
            {prog.core.map((f) => (
              <span key={f} className="badge sun">
                {factLabel(f)}
              </span>
            ))}
          </div>
        </div>
      )}
      <button
        className={'btn' + (stage < last ? ' sea' : '')}
        onClick={() => {
          sfx('tap');
          if (stage < last) setStage(stage + 1);
          else onDone();
        }}
      >
        {stage < last ? `Lanjut (${stage + 1}/${last + 1})` : `Ayo ${name}, coba Hari 1!`}
      </button>
    </div>
  );
}

export function DemoSession({ kid, onFinish, onQuit }: { kid: DemoKid; onFinish: (a: SessionAnswer[]) => void; onQuit: () => void }) {
  const P = demoProg(kid);
  const plan = useMemo(() => buildDemoPlan(Math.random, P), [P]);
  const copy = COPY[P.id];
  return (
    <SessionRunner
      plan={plan}
      onFinish={onFinish}
      onQuit={onQuit}
      intro={
        <div className="card stack">
          <h2>Hari 1 untuk {kid.name}</h2>
          <p>Cuma 3 menit. Ada tiga bagian:</p>
          <div className="path">
            <div>
              <span className="num">1</span>
              <span>
                <b>Tes kilat 60 detik.</b> Ketik jawabannya. Tidak tahu? Tekan Lewati, tidak apa-apa.
              </span>
            </div>
            <div>
              <span className="num">2</span>
              <span>
                <b>Jurus baru:</b> {copy.jurus}.
              </span>
            </div>
            <div>
              <span className="num">3</span>
              <span>
                <b>Jinakkan makhluk bandel</b> {factLabel(P.demo.creature)}.
              </span>
            </div>
          </div>
        </div>
      }
    />
  );
}

const BONUS_CARDS = (
  <div className="stack" style={{ gap: 8 }}>
    <div className="card flat tight">
      <b>Bonus 1 — Rapor Guru</b>
      <p className="small">Laporan perkembangan berformat rapor sekolah: peta sebelum vs sesudah, fakta yang sudah hafal, catatan per materi. Bisa dicetak atau dikirim ke guru lewat WhatsApp.</p>
    </div>
    <div className="card flat tight">
      <b>Bonus 2 — Ronde Bonus</b>
      <p className="small">Latihan tambahan 60 detik setelah sesi harian (maks 3 ronde/hari): Tantangan Kilat, Revans Bandel, dan Pulau Acak.</p>
    </div>
  </div>
);

export function DemoResult({ kid, answers, onCode, onReplay }: { kid: DemoKid; answers: SessionAnswer[]; onCode: () => void; onReplay: () => void }) {
  const [gate, setGate] = useState(false);
  const P = demoProg(kid);
  const copy = COPY[P.id];
  const cr = P.demo.creature;
  const { grades, coreFluent, coreTested, next } = useMemo(() => {
    const g: Record<FactId, string> = {};
    for (const a of answers) g[a.f] = gradeAnswer(a.ok, a.ms, P.fluentMs);
    const rank = (x: FactId) => (g[x] === 'wrong' ? 0 : g[x] === 'slow' ? 1 : 2);
    const weak = P.core.filter((f) => f !== cr && g[f] !== 'fluent').sort((x, y) => rank(x) - rank(y));
    return { grades: g, coreFluent: P.core.filter((f) => g[f] === 'fluent').length, coreTested: P.core.filter((f) => g[f]).length, next: weak.slice(0, 3) };
  }, [answers, P, cr]);
  const color = (f: FactId): CellColor => {
    if (grades[f]) return gradeColor(grades[f]);
    const [a, b] = parseFact(f);
    return copy.easy(a, b) ? 'blue' : 'gray';
  };
  const tamed = answers.filter((a) => a.f === cr && a.tag === 'practice' && a.ok).length >= 4;
  const pay = () => {
    setGate(false);
    window.open(PAYMENT_URL, '_blank', 'noopener');
  };
  return (
    <div className="stack">
      <h1 className="center">Hari 1 selesai, {kid.name}!</h1>
      <div className="card stack">
        <div className="row">
          <Creature fact={cr} gold={tamed} size={76} />
          <div>
            <h3>{tamed ? `Makhluk ${factLabel(cr)} jinak hari ini!` : `Makhluk ${factLabel(cr)} mulai melemah`}</h3>
            <p className="small">{copy.creatureLine}</p>
          </div>
        </div>
        <div className="tiles">
          <div className="tile">
            <b>
              {coreFluent}/{P.core.length}
            </b>
            <span>fakta inti lancar</span>
          </div>
          <div className="tile">
            <b>19</b>
            <span>{copy.easyLabel}</span>
          </div>
          <div className="tile">
            <b>{coreTested}</b>
            <span>fakta inti sudah dites</span>
          </div>
        </div>
      </div>
      <div className="card stack">
        <h3>Peta Pulau {kid.name} hari ini</h3>
        <MapGrid prog={P} color={color} />
        <Legend />
        <p className="small">
          Materi sekolah: <b>{copy.materi}</b> ({copy.fase}). Di program lengkap, peta ini dibandingkan lagi di hari ke-30 sebagai bukti kemajuan.
        </p>
      </div>
      {next.length > 0 && (
        <div className="card stack">
          <h3>Calon makhluk bandel berikutnya</h3>
          <div className="row" style={{ justifyContent: 'space-around' }}>
            {next.map((f) => (
              <div key={f} className="center" style={{ fontWeight: 600 }}>
                <Creature fact={f} size={72} />
                <div>{factLabel(f)}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="card stack">
        <h3>Jalur 30 hari</h3>
        <div className="path small">
          {copy.path.map(([n, t, d]) => (
            <div key={n}>
              <span className="num">{n}</span>
              <span>
                <b>{t}</b>
                <br />
                {d}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="card sun stack">
        <span className="badge" style={{ alignSelf: 'flex-start' }}>Harga prelaunch</span>
        <h2>Lanjutkan sampai Hari 30</h2>
        <div className="price">{PRICE_LABEL}</div>
        <ul className="clean small">
          <li>Sekali bayar, akses selamanya, gratis update</li>
          <li>Dua program dalam satu paket: Penjumlahan (kelas 1–2) dan Perkalian (kelas 3–6)</li>
          <li>Sampai 3 profil anak dalam satu perangkat</li>
          <li>Maksimal 3 menit sehari, tanpa iklan</li>
        </ul>
        {BONUS_CARDS}
        <button className="btn" onClick={() => setGate(true)}>
          Beli akses — {PRICE_LABEL}
        </button>
        <p className="small center">Setelah membayar, Anda menerima link aplikasi dan kode akses.</p>
        <button className="btn white" onClick={onCode}>
          Sudah punya kode akses?
        </button>
      </div>
      <button className="link" onClick={onReplay}>
        Ulangi demo
      </button>
      {gate && <ParentGate reason="Pembelian dilakukan oleh orang tua." onPass={pay} onCancel={() => setGate(false)} />}
    </div>
  );
}
