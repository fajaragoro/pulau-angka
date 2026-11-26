import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { ERR_INFO, type ErrKind, type Work, classify } from '../core/work';
import { exampleWork } from '../core/programs/bagiWork';
import { Keypad } from './parts';
import { sfx, speak, stopSpeak } from './sound';

type CellState = 'ok' | 'fixed' | 'fixing';

/* ---------- Tampilan lembar kerja (dipakai soal & contoh jurus) ---------- */

interface ViewProps {
  work: Work;
  vals: string[];
  states?: CellState[];
  active: number;
  input: string;
  bad?: boolean;
}

export function WorkView({ work, vals, states = [], active, input, bad }: ViewProps) {
  const done = vals.filter((v) => v !== '').length;
  const cellEl = (i: number, key: string, cls = '') => {
    const c = work.cells[i];
    const isActive = i === active;
    const val = isActive ? input : vals[i];
    const st = states[i];
    const width = c.free ? 3 : Math.max(1, c.ans.length);
    return (
      <span
        key={key}
        className={['ws-cell', cls, c.small ? 'small' : '', isActive ? 'active' : '', isActive && bad ? 'bad' : '', st === 'fixed' ? 'fixed' : '', st === 'fixing' ? 'fixing' : '', !isActive && vals[i] ? 'filled' : ''].join(' ')}
        style={work.layout === 'line' ? { minWidth: `${width * 0.68 + 0.9}em` } : undefined}
        aria-label={isActive ? 'Kotak yang sedang diisi' : undefined}
      >
        {val || ' '}
      </span>
    );
  };
  if (work.layout === 'grid') {
    return (
      <div className="ws-grid" style={{ gridTemplateColumns: `repeat(${work.cols}, var(--ws))` }} role="group" aria-label={`Lembar kerja ${work.prompt}`}>
        {work.rows.flatMap((row, r) =>
          row.map((s, c) => {
            const cls = ['ws-slot', s?.u ? 'u' : '', s?.l ? 'l' : '', s?.op ? 'op' : ''].join(' ');
            if (s?.c !== undefined) return <span key={`${r}-${c}`} className={cls}>{cellEl(s.c, 'c')}</span>;
            const hidden = s?.show !== undefined && done < s.show;
            return (
              <span key={`${r}-${c}`} className={cls}>
                {s?.v && !hidden ? s.v : ''}
              </span>
            );
          }),
        )}
      </div>
    );
  }
  return (
    <div className="ws-lines">
      {work.rows.map((row, r) => (
        <div key={r} className="ws-line">
          {row.map((s, c) => {
            if (s?.c !== undefined) return cellEl(s.c, `${r}-${c}`);
            const hidden = s?.show !== undefined && done < s.show;
            return <span key={`${r}-${c}`}>{s?.v && !hidden ? s.v : ''}</span>;
          })}
        </div>
      ))}
    </div>
  );
}

/* ---------- Satu soal prosedur: isi kotak demi kotak ---------- */

interface SheetProps {
  work: Work;
  /** Soal tes: tanpa koreksi langsung, ada batas waktu, tombol "Belum tahu" */
  test: boolean;
  testMs: number;
  top?: ReactNode;
  onPause?: (paused: boolean) => void;
  onPeek?: () => void;
  onDone: (r: { ok: boolean; ms: number | null; err: ErrKind[] }) => void;
}

type Stage = 'ask' | 'card' | 'retype' | 'end';

/**
 * Lembar kerja bersusun. Latihan: kotak yang salah langsung ditandai, Kartu Ingat memberi petunjuk sesuai
 * jenis kesalahan (lupa simpan, salah turunkan, ...), lalu anak mengisi ulang kotak itu sendiri.
 * Tes/ujian: tanpa koreksi; kotak yang salah diisi jawaban benar dengan warna abu supaya anak bisa lanjut.
 */
export function Worksheet({ work, test, testMs, top, onPause, onPeek, onDone }: SheetProps) {
  const n = work.cells.length;
  const [vals, setVals] = useState<string[]>(() => Array(n).fill(''));
  const [states, setStates] = useState<CellState[]>(() => Array(n).fill(undefined));
  const [active, setActive] = useState(0);
  const [input, setInputState] = useState('');
  const [stage, setStageState] = useState<Stage>('ask');
  const [errKind, setErrKind] = useState<ErrKind | null>(null);
  const [bad, setBad] = useState(false);
  const [okAll, setOkAll] = useState(true);
  const r = useRef({ t0: performance.now(), paused: 0, pauseAt: 0, stage: 'ask' as Stage, input: '', active: 0, ok: true, errs: [] as ErrKind[], cellErr: false, timers: [] as number[], finished: false });
  const cb = useRef({ onDone, onPause });
  cb.current = { onDone, onPause };

  const setStage = (s: Stage) => {
    r.current.stage = s;
    setStageState(s);
  };
  const setInput = (v: string) => {
    r.current.input = v;
    setInputState(v);
  };
  const pause = (on: boolean) => {
    const s = r.current;
    if (on && !s.pauseAt) s.pauseAt = performance.now();
    if (!on && s.pauseAt) {
      s.paused += performance.now() - s.pauseAt;
      s.pauseAt = 0;
    }
    cb.current.onPause?.(on);
  };
  const later = (fn: () => void, ms: number) => r.current.timers.push(window.setTimeout(fn, ms));

  const finish = (skipped: boolean) => {
    const s = r.current;
    if (s.finished) return;
    s.finished = true;
    const ms = skipped ? null : Math.round(performance.now() - s.t0 - s.paused);
    const res = { ok: s.ok && !skipped, ms, err: [...new Set(s.errs)] };
    setStage('end');
    if (test) return later(() => cb.current.onDone(res), skipped ? 250 : 500);
    if (res.ok) {
      sfx('win');
      return later(() => cb.current.onDone(res), 1500);
    }
    // Latihan dengan salah langkah: tampilkan jawaban lengkap, anak menekan Lanjut (waktu berhenti).
    pause(true);
    endRes.current = res;
  };
  const endRes = useRef<{ ok: boolean; ms: number | null; err: ErrKind[] } | null>(null);

  const advance = (i: number) => {
    setInput('');
    setBad(false);
    r.current.cellErr = false;
    if (i + 1 >= n) {
      r.current.active = n;
      setActive(n);
      finish(false);
    } else {
      r.current.active = i + 1;
      setActive(i + 1);
    }
  };

  const showCard = (kind: ErrKind | null) => {
    const c = work.cells[r.current.active];
    setErrKind(kind);
    setStage('card');
    pause(true);
    speak(`${kind ? ERR_INFO[kind].hint + ' ' : ''}${c.say}`);
  };

  const commit = (v: string) => {
    const s = r.current;
    const i = s.active;
    const c = work.cells[i];
    const err = classify(c, v);
    if (err === null) {
      setVals((old) => old.map((x, k) => (k === i ? v : x)));
      if (s.stage === 'retype') {
        setStates((old) => old.map((x, k) => (k === i ? 'fixing' : x)));
        pause(false);
        setStage('ask');
      }
      sfx('tap');
      return advance(i);
    }
    if (!s.cellErr) {
      s.cellErr = true;
      s.ok = false;
      setOkAll(false);
      s.errs.push(err);
    }
    if (test) {
      // Tes: tanpa koreksi. Kotak diisi jawaban benar (abu-abu) supaya langkah berikutnya tetap masuk akal.
      setVals((old) => old.map((x, k) => (k === i ? c.ans : x)));
      setStates((old) => old.map((x, k) => (k === i ? 'fixed' : x)));
      return advance(i);
    }
    sfx('no');
    setBad(true);
    later(() => {
      setInput('');
      setBad(false);
      showCard(err);
    }, 450);
  };

  const digit = (d: string) => {
    const s = r.current;
    if ((s.stage !== 'ask' && s.stage !== 'retype') || s.active >= n || bad) return;
    const c = work.cells[s.active];
    const next = (s.input + d).slice(0, c.free ? 3 : c.ans.length);
    setInput(next);
    if (!c.free && next.length === c.ans.length) commit(next);
  };
  const ok = () => {
    const s = r.current;
    if ((s.stage === 'ask' || s.stage === 'retype') && s.input !== '') commit(s.input);
  };
  const del = () => {
    if (r.current.stage === 'ask' || r.current.stage === 'retype') setInput(r.current.input.slice(0, -1));
  };
  const skip = () => {
    const s = r.current;
    if (test) return finish(true);
    if (s.stage !== 'ask' && s.stage !== 'retype') return;
    if (!s.cellErr) {
      s.cellErr = true;
      s.ok = false;
      setOkAll(false);
    }
    setInput('');
    showCard(null);
  };
  const closeCard = () => {
    stopSpeak();
    sfx('tap');
    setInput('');
    setStage('retype');
  };

  const keys = useRef({ digit, del, ok });
  keys.current = { digit, del, ok };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) keys.current.digit(e.key);
      else if (e.key === 'Backspace') keys.current.del();
      else if (e.key === 'Enter') keys.current.ok();
    };
    window.addEventListener('keydown', onKey);
    const cur = r.current;
    if (test) cur.timers.push(window.setTimeout(() => finishRef.current(true), testMs));
    return () => {
      window.removeEventListener('keydown', onKey);
      cur.timers.forEach(clearTimeout);
      stopSpeak();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const finishRef = useRef(finish);
  finishRef.current = finish;

  const cell = work.cells[Math.min(active, n - 1)];

  if (stage === 'card') {
    return (
      <div className="stack">
        <div className="card sun stack center memcard">
          <span className="badge">Kartu Ingat · waktu berhenti</span>
          {errKind && <h3>{ERR_INFO[errKind].hint}</h3>}
          <div className="eq" style={{ fontSize: '2.4rem' }}>
            Kotak ini: {cell.ans}
          </div>
          <p style={{ fontWeight: 500 }}>{cell.say}</p>
          <p className="small">Pahami langkahnya, lalu isi sendiri kotaknya.</p>
        </div>
        <button className="btn sea" onClick={closeCard}>
          Sudah paham, isi lagi
        </button>
        <button className="btn white" onClick={() => speak(`${errKind ? ERR_INFO[errKind].hint + ' ' : ''}${cell.say}`)}>
          Dengar lagi
        </button>
      </div>
    );
  }

  const ended = stage === 'end';
  return (
    <div>
      {top}
      <div className={'card question ws ' + (ended ? (okAll ? 'ok' : test ? '' : 'done') : '')}>
        {work.text && <p className="ws-text">{work.text}</p>}
        {work.layout === 'grid' && <div className="ws-prompt">{work.prompt}</div>}
        <WorkView work={work} vals={vals} states={states} active={ended ? -1 : active} input={input} bad={bad} />
        <div className="fbline">
          {stage === 'retype' && <span>Sekarang isi kotaknya dari ingatanmu</span>}
          {ended && !test && (okAll ? <span style={{ color: 'var(--good)' }}>Benar semua! {work.done}</span> : <span>{work.done}</span>)}
          {ended && test && <span className="muted">Lanjut…</span>}
        </div>
        {test && !ended && <div className="qtimer" style={{ animationDuration: `${testMs}ms` }} />}
      </div>
      {ended && !test && !okAll ? (
        <button
          className="btn sea"
          style={{ marginTop: 14 }}
          onClick={() => {
            pause(false);
            if (endRes.current) cb.current.onDone(endRes.current);
          }}
        >
          Lanjut
        </button>
      ) : (
        !ended && (
          <>
            {cell.free && (
              <button className="btn sun" style={{ marginTop: 12 }} disabled={input === ''} onClick={ok}>
                OK
              </button>
            )}
            <Keypad onDigit={digit} onDelete={del} onSkip={skip} skipLabel={test ? 'Belum tahu' : stage === 'retype' ? 'Lihat kartu' : 'Lewati'} />
            {onPeek && stage === 'ask' && (
              <div className="center" style={{ marginTop: 10 }}>
                <button className="link" onClick={onPeek}>
                  Lupa caranya? Lihat jurus (waktu berhenti)
                </button>
              </div>
            )}
          </>
        )
      )}
    </div>
  );
}

/* ---------- Visual jurus baru ---------- */

/** Pertanyaan kecil di dalam jurus: anak mengetik jawabannya sendiri. */
export function AskVis({ q, ans, onReady }: { q: string; ans: string; onReady: () => void }) {
  const [input, setInput] = useState('');
  const [state, setState] = useState<'ask' | 'ok' | 'no'>('ask');
  const digit = (d: string) => {
    if (state === 'ok') return;
    const next = (input + d).slice(0, ans.length);
    setInput(next);
    setState('ask');
    if (next.length < ans.length) return;
    if (next === ans) {
      setState('ok');
      sfx('ok');
      onReady();
    } else {
      setState('no');
      sfx('no');
      setTimeout(() => setInput(''), 500);
    }
  };
  return (
    <div className="stack center" style={{ width: '100%' }}>
      <div className={'question ' + (state === 'ok' ? 'ok' : state === 'no' ? 'no' : '')} style={{ padding: 0 }}>
        <div className="expr" style={{ fontSize: '2rem' }}>
          <span>{q}</span>
          <span className="ansbox" style={{ height: 58, minWidth: 70 }}>
            {input || ' '}
          </span>
        </div>
      </div>
      {state !== 'ok' ? <Keypad onDigit={digit} onDelete={() => setInput(input.slice(0, -1))} /> : <div className="banner good">Benar!</div>}
    </div>
  );
}

/** Segitiga keluarga perkalian: hasil kali di puncak, dua faktor di bawah. */
export function FamVis({ a, b, hide }: { a: number; b: number; hide?: 'a' | 'b' | 'p' }) {
  const show = (k: 'a' | 'b' | 'p', v: number) => (hide === k ? '?' : String(v));
  return (
    <svg viewBox="0 0 220 170" width="230" role="img" aria-label={`Keluarga ${a} kali ${b} sama dengan ${a * b}`}>
      <path d="M110 14 L206 156 H14 Z" fill="#FFF3DC" stroke="#1D2A44" strokeWidth="5" strokeLinejoin="round" />
      <path d="M44 112 H176" stroke="#1D2A44" strokeWidth="3" strokeDasharray="6 6" />
      <text x="110" y="92" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize="38" fill={hide === 'p' ? '#FF6B4A' : '#0F8F8A'}>
        {show('p', a * b)}
      </text>
      <text x="62" y="146" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize="32" fill={hide === 'a' ? '#FF6B4A' : '#1D2A44'}>
        {show('a', a)}
      </text>
      <text x="110" y="144" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize="24" fill="#1D2A44">
        ×
      </text>
      <text x="158" y="146" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize="32" fill={hide === 'b' ? '#FF6B4A' : '#1D2A44'}>
        {show('b', b)}
      </text>
    </svg>
  );
}

/** Contoh lembar kerja di jurus: terisi sampai langkah tertentu; tap = anak mengisi kotak berikutnya. */
export function WorkVis({ k, args, upto, tap, onReady }: { k: string; args: number[]; upto: number; tap?: boolean; onReady: () => void }) {
  const work = useMemo(() => exampleWork(k, args), [k, args]);
  const [input, setInput] = useState('');
  const [solved, setSolved] = useState(false);
  const [bad, setBad] = useState(false);
  const shown = upto + (solved ? 1 : 0);
  const vals = work.cells.map((c, i) => (i < shown ? c.ans : ''));
  const target = work.cells[upto];
  const digit = (d: string) => {
    if (!tap || solved || !target) return;
    const next = (input + d).slice(0, target.ans.length);
    setInput(next);
    if (next.length < target.ans.length) return;
    if (next === target.ans) {
      setSolved(true);
      setInput('');
      sfx('ok');
      onReady();
    } else {
      setBad(true);
      sfx('no');
      setTimeout(() => {
        setBad(false);
        setInput('');
      }, 500);
    }
  };
  return (
    <div className="stack center" style={{ width: '100%' }}>
      {work.text && <p className="ws-text small">{work.text}</p>}
      {work.layout === 'grid' && <div className="ws-prompt">{work.prompt}</div>}
      <WorkView work={work} vals={vals} active={tap && !solved ? upto : -1} input={input} bad={bad} />
      {tap && !solved && <Keypad onDigit={digit} onDelete={() => setInput(input.slice(0, -1))} />}
      {tap && solved && <div className="banner good">Benar! Lanjut ke langkah berikutnya.</div>}
    </div>
  );
}
