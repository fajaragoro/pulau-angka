import { useState } from 'react';
import type { ProgramId, StoredProfile } from '../core/types';
import { MAX_PROFILES } from '../core/types';
import { addAccessCode, entitlements } from '../core/backup';
import { AVATAR_COLORS, growthStage, newProfile, programAllowed, programDone, toStored, toView } from '../core/progress';
import { PROGRAMS, PROGRAM_IDS, defaultProgramFor } from '../core/programs';
import { todayStr } from '../core/util';
import { ACCESS } from '../config';
import { requestPersist } from '../storage/db';
import { Avatar, Header, Keypad, ParentGate } from './parts';
import { useStore } from './store';
import { sfx } from './sound';
import type { DemoKid } from './Demo';

/** Nama program untuk pesan, mis. "Penjumlahan, Perkalian, dan Pembagian". */
export function programNames(ids: ProgramId[]): string {
  const names = PROGRAM_IDS.filter((id) => ids.includes(id)).map((id) => PROGRAMS[id].name);
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} dan ${names.at(-1)}`;
}

export function CodeEntry({ onOk, onBack, title = 'Masukkan kode akses', embedded }: { onOk: (programs: ProgramId[]) => void; onBack: () => void; title?: string; embedded?: boolean }) {
  const { account, update } = useStore();
  const [code, setCode] = useState('');
  const [err, setErr] = useState(false);
  const digit = (d: string) => {
    if (code.length >= 4) return;
    const next = code + d;
    setErr(false);
    setCode(next);
    if (next.length === 4) {
      const acc = addAccessCode(account, next, ACCESS, todayStr());
      if (acc) {
        sfx('win');
        const before = entitlements(account, ACCESS);
        update((a) => addAccessCode(a, next, ACCESS, todayStr()) ?? a);
        requestPersist();
        onOk(entitlements(acc, ACCESS).filter((p) => !before.includes(p)));
      } else {
        sfx('no');
        setErr(true);
        setTimeout(() => setCode(''), 500);
      }
    }
  };
  return (
    <div className="stack">
      {embedded ? <h3>{title}</h3> : <Header title={title} onBack={onBack} />}
      <p>Ketik 4 angka kode akses yang Anda terima setelah pembelian. Cukup sekali; setelah itu tersimpan di perangkat ini. Punya lebih dari satu kode? Masukkan satu per satu.</p>
      <div className={'codeboxes' + (err ? ' err' : '')} aria-label="Kode akses">
        {[0, 1, 2, 3].map((i) => (
          <span key={i}>{code[i] ?? ''}</span>
        ))}
      </div>
      <div style={{ minHeight: 48 }}>{err && <div className="banner bad">Kode belum tepat. Cek lagi pesan yang Anda terima setelah membayar.</div>}</div>
      <Keypad onDigit={digit} onDelete={() => setCode(code.slice(0, -1))} />
      {embedded && (
        <button className="link" onClick={onBack}>
          Batal
        </button>
      )}
    </div>
  );
}

type FormValues = { name: string; grade: number; color: string; shape: number; program: ProgramId };

const BLURB: Record<string, string> = { tambah: 'tambah & kurang sampai 20 (kelas 1–2)', kali: 'perkalian 1–10 (kelas 3–6)' };

function ProfileForm({ profile, hint, onSave, onCancel, onDelete }: { profile: StoredProfile | null; hint: DemoKid | null; onSave: (v: FormValues) => void; onCancel: () => void; onDelete?: () => void }) {
  const { account } = useStore();
  const owned = entitlements(account, ACCESS);
  const [name, setName] = useState(profile?.name ?? hint?.name ?? '');
  const [grade, setGrade] = useState<number | null>(profile?.grade ?? hint?.grade ?? null);
  const [color, setColor] = useState(profile?.color ?? AVATAR_COLORS[0]);
  const [shape, setShape] = useState(profile?.shape ?? 0);
  const [program, setProgram] = useState<ProgramId | null>(profile?.program ?? hint?.program ?? null);
  const [confirm, setConfirm] = useState<'no' | 'gate' | 'ask'>('no');
  const tracks = profile?.tracks ?? {};
  // Program mengikuti kelas sampai orang tua memilih sendiri.
  const fallback = grade === null ? null : defaultProgramFor(grade, owned);
  const prog: ProgramId | null =
    grade === null ? null : program && programAllowed({ grade, tracks }, program, owned) ? program : fallback && programAllowed({ grade, tracks }, fallback, owned) ? fallback : null;
  const ready = name.trim().length > 0 && grade !== null && prog !== null;
  return (
    <div className="stack">
      <Header title={profile ? 'Ubah profil' : 'Profil baru'} onBack={onCancel} />
      <div className="card stack">
        <div className="row" style={{ justifyContent: 'center' }}>
          <Avatar shape={shape} color={color} size={96} />
        </div>
        <div>
          <label className="lbl" htmlFor="pnama">
            Nama panggilan
          </label>
          <input id="pnama" className="input" maxLength={16} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        </div>
        <div>
          <span className="lbl">Kelas</span>
          <div className="chips">
            {[1, 2, 3, 4, 5, 6].map((g) => (
              <button key={g} className={'chip' + (grade === g ? ' on' : '')} aria-pressed={grade === g} onClick={() => setGrade(g)}>
                {g}
              </button>
            ))}
          </div>
        </div>
        {grade !== null && (
          <div>
            <span className="lbl">Program</span>
            <div className="stack" style={{ gap: 8 }}>
              {PROGRAM_IDS.filter((id) => owned.includes(id)).map((id) => {
                const ok = programAllowed({ grade, tracks }, id, owned);
                const P = PROGRAMS[id];
                return (
                  <button key={id} className={'chip' + (prog === id ? ' on' : '')} style={{ justifyContent: 'flex-start', padding: '8px 12px', textAlign: 'left', fontSize: '1rem' }} disabled={!ok} aria-pressed={prog === id} onClick={() => setProgram(id)}>
                    <span>
                      {P.name} <span className="small" style={{ fontFamily: 'var(--body)' }}>· {P.blurb ?? BLURB[id]}</span>
                    </span>
                  </button>
                );
              })}
              {/* Program yang belum dibuka: tampil abu-abu, tanpa harga/tombol beli, supaya orang tua tahu cara membukanya. */}
              {PROGRAM_IDS.filter((id) => !owned.includes(id) && programAllowed({ grade, tracks }, id)).map((id) => {
                const P = PROGRAMS[id];
                return (
                  <button key={id} className="chip locked" style={{ justifyContent: 'flex-start', padding: '8px 12px', textAlign: 'left', fontSize: '1rem' }} disabled aria-disabled="true">
                    <span>
                      {P.name} <span className="small" style={{ fontFamily: 'var(--body)' }}>· masukkan kode di Area Orang Tua</span>
                    </span>
                  </button>
                );
              })}
            </div>
            {grade <= 2 && owned.includes('kali') && <p className="small muted" style={{ marginTop: 6 }}>Perkalian terbuka setelah 30 hari Penjumlahan selesai.</p>}
            {grade <= 3 && owned.includes('bagi') && <p className="small muted" style={{ marginTop: 6 }}>Pembagian & KPK-FPB untuk kelas 4–6.</p>}
            {prog === null && <div className="banner">Belum ada program untuk kelas {grade} dengan kode yang sudah dimasukkan.</div>}
          </div>
        )}
        <div>
          <span className="lbl">Warna</span>
          <div className="chips">
            {AVATAR_COLORS.map((c) => (
              <button key={c} className={'chip' + (color === c ? ' on' : '')} aria-label={`Warna ${c}`} aria-pressed={color === c} onClick={() => setColor(c)}>
                <span style={{ width: 26, height: 26, borderRadius: 13, background: c, border: '2.5px solid var(--ink)' }} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="lbl">Makhluk</span>
          <div className="chips">
            {[0, 1, 2, 3, 4, 5].map((s) => (
              <button key={s} className={'chip' + (shape === s ? ' on' : '')} aria-label={`Makhluk ${s + 1}`} aria-pressed={shape === s} onClick={() => setShape(s)}>
                <Avatar shape={s} color={color} size={38} />
              </button>
            ))}
          </div>
        </div>
        <button className="btn" disabled={!ready} onClick={() => onSave({ name: name.trim(), grade: grade!, color, shape, program: prog! })}>
          Simpan
        </button>
      </div>
      {onDelete && confirm === 'no' && (
        <button className="link" onClick={() => setConfirm('gate')}>
          Hapus profil ini
        </button>
      )}
      {confirm === 'gate' && <ParentGate reason="Menghapus profil hanya boleh dilakukan orang tua." onPass={() => setConfirm('ask')} onCancel={() => setConfirm('no')} />}
      {confirm === 'ask' && (
        <div className="card stack">
          <h3>Hapus profil {profile?.name}?</h3>
          <p className="small">Semua histori latihan dan peta profil ini akan hilang dan tidak bisa dikembalikan.</p>
          <button className="btn" style={{ background: 'var(--bad)' }} onClick={onDelete}>
            Ya, hapus selamanya
          </button>
          <button className="btn white" onClick={() => setConfirm('no')}>
            Batal
          </button>
        </div>
      )}
    </div>
  );
}

export function Profiles({ hint, onPick, onParent }: { hint: DemoKid | null; onPick: (id: string) => void; onParent: () => void }) {
  const { account, update } = useStore();
  const [edit, setEdit] = useState<null | 'new' | string>(null);
  const profiles = account.profiles;

  if (edit !== null) {
    const p = edit === 'new' ? null : (profiles.find((x) => x.id === edit) ?? null);
    return (
      <ProfileForm
        profile={p}
        hint={profiles.length === 0 ? hint : null}
        onCancel={() => setEdit(null)}
        onSave={(v) => {
          update((a) =>
            p
              ? { ...a, profiles: a.profiles.map((x) => (x.id === p.id ? { ...x, ...v } : x)) }
              : a.profiles.length >= MAX_PROFILES
                ? a
                : { ...a, profiles: [...a.profiles, toStored(newProfile(v.name, v.grade, v.color, v.shape, todayStr(), v.program))] },
          );
          setEdit(null);
        }}
        onDelete={
          p
            ? () => {
                update((a) => ({ ...a, profiles: a.profiles.filter((x) => x.id !== p.id) }));
                setEdit(null);
              }
            : undefined
        }
      />
    );
  }

  return (
    <div className="stack">
      <h1 className="center">Siapa yang main?</h1>
      {profiles.length === 0 && <p className="center">Kode akses diterima. Buat profil anak pertama (maksimal {MAX_PROFILES} profil).</p>}
      {profiles.map((sp) => {
        const owned = entitlements(account, ACCESS);
        const prog = owned.includes(sp.program) ? sp.program : PROGRAM_IDS.find((id) => programAllowed(sp, id, owned));
        return { p: toView(sp, prog ?? sp.program), ok: !!prog };
      }).map(({ p, ok }) => (
        <div key={p.id} className="card tight row">
          <button className="profile-card" style={{ background: 'none', border: 'none', padding: 0 }} onClick={() => (ok ? onPick(p.id) : setEdit(p.id))}>
            <Avatar shape={p.shape} color={p.color} stage={growthStage(p)} size={64} />
            <span>
              <span style={{ fontFamily: 'var(--display)', fontSize: '1.4rem', display: 'block' }}>{p.name}</span>
              <span className="small">
                Kelas {p.grade} · {ok ? `${PROGRAMS[p.program].name} · ${programDone(p) ? 'selesai' : `Hari ke-${Math.min(p.progress.day, 30)}`}` : 'belum ada program untuk kelas ini'}
              </span>
            </span>
          </button>
          <button className="btn white sm" onClick={() => setEdit(p.id)} aria-label={`Ubah profil ${p.name}`}>
            Ubah
          </button>
        </div>
      ))}
      {profiles.length < MAX_PROFILES && (
        <button className="btn sea" onClick={() => setEdit('new')}>
          + Tambah profil anak
        </button>
      )}
      <button className="link" onClick={onParent}>
        Area orang tua
      </button>
    </div>
  );
}
