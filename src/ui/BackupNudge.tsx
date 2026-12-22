import { useState } from 'react';
import { dailyBackupDue } from '../core/backup';
import { todayStr } from '../core/util';
import { ParentGate } from './parts';
import { downloadBackup } from './backupFile';
import { useStore } from './store';

/**
 * Pengingat harian untuk orang tua: setelah anak selesai sesi hari ini, simpan progres ke file.
 * Lewat gerbang orang tua, lalu langsung mengunduh. Hilang setelah hari ini dicadangkan.
 */
export function BackupNudge() {
  const { account, update } = useStore();
  const today = todayStr();
  const [gate, setGate] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);

  if (saved)
    return (
      <div className="banner good">
        <b>Progres hari ini tersimpan.</b> File <b>{saved}</b> ada di folder Unduhan (di iPhone/iPad: aplikasi Files). Simpan juga ke Google Drive atau kirim ke WhatsApp sendiri supaya aman.
      </div>
    );
  if (!dailyBackupDue(account, today)) return null;
  return (
    <div className="banner stack" style={{ gap: 8 }}>
      <span>
        <b>Untuk Ayah/Bunda:</b> simpan progres hari ini. Data belajar hanya ada di perangkat ini dan bisa hilang kalau data browser terhapus atau ganti HP.
      </span>
      <button className="btn sm" style={{ width: '100%' }} onClick={() => setGate(true)}>
        Simpan progres hari ini
      </button>
      {gate && (
        <ParentGate
          reason="Menyimpan cadangan dilakukan oleh orang tua."
          onCancel={() => setGate(false)}
          onPass={() => {
            setGate(false);
            setSaved(downloadBackup(account, today));
            update((a) => ({ ...a, lastBackupAt: today }));
          }}
        />
      )}
    </div>
  );
}
