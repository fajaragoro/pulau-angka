import { type ReactNode, createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Account, Profile } from '../core/types';
import { migrateAccount } from '../core/backup';
import { toStored, toView } from '../core/progress';
import { todayStr } from '../core/util';
import { loadAccount, saveAccount } from '../storage/db';
import { setSound } from './sound';
import { markDataLoaded } from '../boot';

interface Store {
  account: Account;
  update: (fn: (a: Account) => Account) => void;
  updateProfile: (id: string, fn: (p: Profile) => Profile) => void;
}

const Ctx = createContext<Store | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account | null>(null);
  const ref = useRef<Account | null>(null);

  useEffect(() => {
    void loadAccount().then((a) => {
      // Data dari versi lama aplikasi otomatis dipindah ke format per program.
      const acc = migrateAccount(a, todayStr());
      ref.current = acc;
      setSound(acc.settings.sound);
      setAccount(acc);
      markDataLoaded();
    });
  }, []);

  const update = useCallback((fn: (a: Account) => Account) => {
    if (!ref.current) return;
    const next = fn(ref.current);
    ref.current = next;
    setSound(next.settings.sound);
    setAccount(next);
    void saveAccount(next);
  }, []);

  /** Ubah profil lewat tampilan program aktifnya; progres program lain tetap utuh. */
  const updateProfile = useCallback(
    (id: string, fn: (p: Profile) => Profile) => update((a) => ({ ...a, profiles: a.profiles.map((sp) => (sp.id === id ? toStored(fn(toView(sp)), sp) : sp)) })),
    [update],
  );

  // Selama data dimuat, layar loading (index.html) masih menutupi aplikasi.
  if (!account) return null;
  return <Ctx.Provider value={{ account, update, updateProfile }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('AccountProvider belum terpasang');
  return s;
}

/* Flag kecil di localStorage (bukan data anak yang penting). */
export const flags = {
  get(key: string): string | null {
    try {
      return localStorage.getItem('pa_' + key);
    } catch {
      return null;
    }
  },
  set(key: string, val: string): void {
    try {
      localStorage.setItem('pa_' + key, val);
    } catch {
      /* abaikan */
    }
  },
};
