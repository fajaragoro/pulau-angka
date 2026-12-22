import type { Account } from '../core/types';
import { backupFileName, exportBackup } from '../core/backup';
import { downloadBlob } from './canvas';

/** Unduh file cadangan seluruh akun (semua profil & program). Mengembalikan nama filenya. */
export function downloadBackup(account: Account, today: string): string {
  const name = backupFileName(account, today);
  const blob = new Blob([exportBackup(account, new Date().toISOString())], { type: 'application/json' });
  downloadBlob(blob, name);
  return name;
}
