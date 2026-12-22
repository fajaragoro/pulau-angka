import { describe, expect, it } from 'vitest';
import { backupFileName, dailyBackupDue, newAccount } from './backup';
import { newProfile, toStored } from './progress';

const D = '2026-12-22';

function accWith(names: string[], lastSession: string | null) {
  const acc = newAccount('2026-12-01');
  for (const n of names) {
    const p = newProfile(n, 3, '#000', 0, '2026-12-01');
    p.progress.lastSessionDate = lastSession;
    acc.profiles.push(toStored(p));
  }
  return acc;
}

describe('cadangan harian', () => {
  it('nama file berisi nama anak dan tanggal yang mudah dibaca', () => {
    expect(backupFileName(accWith(['Aika'], null), D)).toBe('PulauAngka-Cadangan_Aika_22-Des-2026.json');
    expect(backupFileName(accWith(['Aika', 'Budi Jr.', 'Çinta'], null), '2027-01-05')).toBe('PulauAngka-Cadangan_Aika-BudiJr-Cinta_5-Jan-2027.json');
    expect(backupFileName(newAccount(D), D)).toBe('PulauAngka-Cadangan_Anak_22-Des-2026.json');
  });
  it('pengingat muncul setelah anak selesai hari ini, hilang setelah dicadangkan', () => {
    expect(dailyBackupDue(accWith(['Aika'], null), D)).toBe(false);
    expect(dailyBackupDue(accWith(['Aika'], '2026-12-21'), D)).toBe(false);
    const acc = accWith(['Aika'], D);
    expect(dailyBackupDue(acc, D)).toBe(true);
    acc.lastBackupAt = D;
    expect(dailyBackupDue(acc, D)).toBe(false);
  });
});
