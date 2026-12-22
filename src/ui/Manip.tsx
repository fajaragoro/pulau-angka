import { useEffect, useState } from 'react';
import { sfx } from './sound';

/*
 * Benda yang bisa disentuh anak (gaya guru TK): kotak sepuluh, jalan angka, dan jari.
 * Langkah interaktif memanggil onReady setelah anak selesai melakukannya.
 */

function Frame({ cells, label }: { cells: { kind: 'empty' | 'a' | 'b' | 'gone'; tap?: () => void }[]; label?: string }) {
  return (
    <div className="tframe" role="group" aria-label={label}>
      {cells.map((c, i) =>
        c.tap ? (
          <button key={i} className={'tcell ' + c.kind + ' tap'} onClick={c.tap} aria-label="Ketuk bola" />
        ) : (
          <span key={i} className={'tcell ' + c.kind} />
        ),
      )}
    </div>
  );
}

/**
 * Dua kotak sepuluh. Atas: `top` bola merah. Bawah: `bottom` bola biru.
 * move → ketuk bola biru untuk memindahkannya ke atas. remove → ketuk bola atas untuk mengambilnya.
 * crossed → bola atas/bawah terakhir dicoret (gambar soal pengurangan).
 */
export function TenFrames({ top, bottom = 0, move = 0, remove = 0, crossed = 0, caption, onReady, small }: { top: number; bottom?: number; move?: number; remove?: number; crossed?: number; caption?: string; onReady?: () => void; small?: boolean }) {
  const [moved, setMoved] = useState(0);
  const [removed, setRemoved] = useState(0);
  const done = (move > 0 && moved >= move) || (remove > 0 && removed >= remove);
  useEffect(() => {
    if (done) onReady?.();
  }, [done, onReady]);

  const doMove = () => {
    if (moved < move) {
      sfx('tap');
      setMoved(moved + 1);
    }
  };
  const doRemove = () => {
    if (removed < remove) {
      sfx('tap');
      setRemoved(removed + 1);
    }
  };

  const topCount = top + moved;
  const total = topCount + (bottom - moved);
  // Coret bola terakhir (dari total), untuk gambar pengurangan.
  const crossFrom = total - crossed;
  const topCells = Array.from({ length: 10 }, (_, i) => {
    if (i >= topCount) return { kind: 'empty' as const };
    const kind: 'a' | 'b' | 'gone' = i >= top ? 'b' : remove > 0 && i >= top - removed ? 'gone' : 'a';
    const crossedHere = i >= crossFrom;
    const canTap = remove > 0 && removed < remove && kind === 'a' && i === top - removed - 1;
    return { kind: crossedHere ? ('gone' as const) : kind, tap: canTap ? doRemove : undefined };
  });
  const showBottom = bottom > 0 || move > 0;
  const left = bottom - moved;
  const bottomCells = Array.from({ length: 10 }, (_, i) => {
    if (i >= left) return { kind: 'empty' as const };
    const crossedHere = topCount + i >= crossFrom;
    const canTap = move > 0 && moved < move && i === left - 1;
    return { kind: crossedHere ? ('gone' as const) : ('b' as const), tap: canTap ? doMove : undefined };
  });
  return (
    <div className={'stack center tframes' + (small ? ' small' : '')} style={{ gap: small ? 6 : 10 }}>
      <Frame cells={topCells} label={`Kotak atas berisi ${topCount} bola`} />
      {showBottom && <Frame cells={bottomCells} label={`Kotak bawah berisi ${left} bola`} />}
      {caption && <div className="eq" style={{ fontSize: '1.4rem' }}>{caption}</div>}
      {(move > 0 || remove > 0) && <div className="small" style={{ fontWeight: 600 }}>{done ? 'Bagus!' : move > 0 ? `Pindahkan ${move - moved} bola lagi` : `Ambil ${remove - removed} bola lagi`}</div>}
    </div>
  );
}

/** Jalan angka dengan lompatan. tap: anak mengetuk tombol untuk melompat satu per satu. */
export function NumberLine({ from, hops, tap, caption, onReady }: { from: number; hops: number[]; tap?: boolean; caption?: string; onReady?: () => void }) {
  const [step, setStep] = useState(tap ? 0 : hops.length);
  const done = step >= hops.length;
  useEffect(() => {
    if (tap && done) onReady?.();
  }, [tap, done, onReady]);

  const pos = [from];
  for (const h of hops) pos.push(pos[pos.length - 1] + h);
  const lo = Math.max(0, Math.min(...pos) - 1);
  const hi = Math.max(lo + 6, Math.max(...pos) + 1);
  const W = 340;
  const n = hi - lo;
  const x = (v: number) => 14 + ((v - lo) / n) * (W - 28);
  const cur = pos[step];
  const back = hops[step] < 0;
  return (
    <div className="stack center" style={{ gap: 8, width: '100%' }}>
      <svg viewBox={`0 0 ${W} 96`} width="100%" role="img" aria-label={`Jalan angka, sekarang di ${cur}`}>
        <line x1="8" y1="66" x2={W - 8} y2="66" stroke="#1D2A44" strokeWidth="4" strokeLinecap="round" />
        {Array.from({ length: n + 1 }, (_, i) => lo + i).map((v) => (
          <g key={v}>
            <line x1={x(v)} y1="58" x2={x(v)} y2="74" stroke="#1D2A44" strokeWidth="3" />
            <text x={x(v)} y="92" textAnchor="middle" fontFamily="Lilita One, sans-serif" fontSize={v === cur ? 18 : 14} fill={v === cur ? '#FF6B4A' : '#1D2A44'}>
              {v}
            </text>
          </g>
        ))}
        {pos.slice(1, step + 1).map((p, i) => {
          const a = x(pos[i]);
          const b = x(p);
          const h = Math.min(44, 16 + Math.abs(b - a) / 3);
          return <path key={i} d={`M${a} 62 Q${(a + b) / 2} ${62 - h * 2} ${b} 62`} fill="none" stroke={hops[i] < 0 ? '#E0464B' : '#0F8F8A'} strokeWidth="4" strokeLinecap="round" />;
        })}
        <circle cx={x(cur)} cy="66" r="11" fill="#FFC93C" stroke="#1D2A44" strokeWidth="3" className={tap && !done ? 'pulse-soft' : ''} />
      </svg>
      {caption && <div className="eq" style={{ fontSize: '1.4rem' }}>{caption}</div>}
      {tap &&
        (done ? (
          <div className="small" style={{ fontWeight: 600 }}>
            Bagus! Sampai di {cur}.
          </div>
        ) : (
          <button
            className="btn sun sm"
            onClick={() => {
              sfx('tap');
              setStep(step + 1);
            }}
          >
            {back ? 'Mundur!' : 'Lompat!'} {hops.length > 1 ? `(${step + 1}/${hops.length})` : ''}
          </button>
        ))}
    </div>
  );
}

/** Dua tangan: l jari kiri dan r jari kanan berdiri. */
export function Hands({ l, r, caption }: { l: number; r: number; caption?: string }) {
  return (
    <div className="stack center">
      <div className="fingers" aria-label={`${l} jari kiri dan ${r} jari kanan`}>
        {Array.from({ length: 10 }, (_, i) => {
          const up = i < 5 ? 4 - i < l : i - 5 < r;
          return <b key={i} className={up ? (i < 5 ? '' : 'r') : 'fold'} style={{ marginRight: i === 4 ? 18 : 0 }} />;
        })}
      </div>
      {caption && <div className="eq" style={{ fontSize: '1.4rem' }}>{caption}</div>}
    </div>
  );
}

/**
 * Sepuluh jari bernomor 1–10 (jurus jari ×9).
 * tap: anak mengetuk jari nomor `fold` untuk menekuknya. focus: sorot jari di kiri/kanan jari yang ditekuk.
 */
export function Fingers({ fold, tap, focus, caption, onReady }: { fold: number; tap?: boolean; focus?: 'left' | 'right'; caption?: string; onReady?: () => void }) {
  const [folded, setFolded] = useState(!tap);
  useEffect(() => {
    if (tap && folded) onReady?.();
  }, [tap, folded, onReady]);
  const bent = folded ? fold : 0;
  return (
    <div className="stack center" style={{ gap: 6 }}>
      <div className="fingers numbered" role="group" aria-label={bent ? `Jari nomor ${bent} ditekuk` : 'Sepuluh jari terbuka'}>
        {Array.from({ length: 10 }, (_, i) => {
          const n = i + 1;
          const side = bent === 0 ? '' : n < bent ? 'left' : n > bent ? 'right' : 'fold';
          const dim = focus && side !== focus && side !== 'fold' ? ' dim' : '';
          const target = tap && !folded && n === fold;
          const cls = 'finger ' + side + dim + (target ? ' tap' : '');
          return (
            <span key={n} className="fcol" style={{ marginRight: i === 4 ? 14 : 0 }}>
              {target ? (
                <button
                  className={cls}
                  aria-label={`Tekuk jari nomor ${n}`}
                  onClick={() => {
                    sfx('tap');
                    setFolded(true);
                  }}
                />
              ) : (
                <b className={cls} />
              )}
              <small>{n}</small>
            </span>
          );
        })}
      </div>
      {tap && !folded && <div className="small" style={{ fontWeight: 600 }}>☝ Ketuk jari nomor {fold} di layar</div>}
      {caption && <div className="eq" style={{ fontSize: '1.5rem' }}>{caption}</div>}
    </div>
  );
}
