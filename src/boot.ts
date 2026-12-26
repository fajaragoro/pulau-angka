type BootWindow = Window & { __boot?: (p: number, text?: string) => void; __bootDone?: () => void };
const w = window as BootWindow;

/** Naikkan persen di layar loading (lihat index.html). */
export const bootProgress = (p: number, text?: string): void => w.__boot?.(p, text);

let dataReady: () => void = () => {};
const dataLoaded = new Promise<void>((r) => (dataReady = r));
/** Dipanggil setelah data akun (progres anak) selesai dimuat dari perangkat. */
export const markDataLoaded = (): void => dataReady();

/**
 * Cek versi terbaru setiap aplikasi dibuka. Versi baru memasang dirinya otomatis di latar belakang.
 * Kalau pemasangan selesai selagi layar loading masih tampil, halaman langsung dimuat ulang ke versi baru.
 * Kalau baru selesai setelah anak mulai bermain, tidak ada muat ulang: versi baru tampil saat aplikasi
 * dibuka berikutnya. Hasil: true jika halaman akan dimuat ulang.
 */
function checkForUpdate(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) return Promise.resolve(false);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (reloading: boolean) => {
      if (settled) return;
      settled = true;
      resolve(reloading);
    };
    const hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        // Kunjungan pertama: belum ada versi lama, tidak ada yang perlu diperbarui.
        if (!hadController) return finish(false);
        // Versi baru mengambil alih → muat ulang, tapi hanya selama layar loading.
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (settled) return;
          bootProgress(92, 'Memasang versi terbaru…');
          finish(true);
          window.location.reload();
        });
        if (reg.waiting) return reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        if (!navigator.onLine) return finish(false);
        bootProgress(60, 'Cek versi terbaru…');
        reg
          .update()
          .then(() => {
            // Tidak ada versi baru yang sedang dipasang → langsung lanjut tanpa menunggu.
            if (!reg.installing && !reg.waiting) finish(false);
          })
          .catch(() => finish(false));
      })
      .catch(() => finish(false));
    // Batas tunggu: versi baru yang lambat diunduh tampil saat aplikasi dibuka berikutnya.
    setTimeout(() => finish(false), 6000);
  });
}

/** Jalankan urutan loading: aplikasi → progres anak + cek versi terbaru → tutup layar loading. */
export function startBoot(): void {
  bootProgress(40, 'Memuat aplikasi…');
  const update = checkForUpdate();
  const data = dataLoaded.then(() => bootProgress(80, 'Memuat progres anak…'));
  void Promise.all([update, data]).then(([reloading]) => {
    if (!reloading) w.__bootDone?.();
  });
}
