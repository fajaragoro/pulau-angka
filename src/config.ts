import type { AccessConfig } from './core/backup';
import type { ProgramId } from './core/types';

const env = import.meta.env;

const LEGACY_CODE = env.VITE_ACCESS_CODE || '3016';
const BAGI_CODE = env.VITE_CODE_BAGI || '5024';
const PAKET_CODE = env.VITE_CODE_PAKET || '7350';

/**
 * Semua konfigurasi yang mudah diganti ada di sini (nilai berasal dari file .env / environment build).
 * Kode akses per program + paket. Satu browser boleh memasukkan lebih dari satu kode.
 */
export const ACCESS: AccessConfig = {
  code: LEGACY_CODE,
  keepOldUsers: (env.VITE_KEEP_OLD_USERS ?? 'true') !== 'false',
  codes: [
    { code: LEGACY_CODE, programs: ['kali', 'tambah'] },
    { code: BAGI_CODE, programs: ['bagi'] },
    { code: PAKET_CODE, programs: ['kali', 'tambah', 'bagi'] },
  ],
};
export const PAYMENT_URL: string = env.VITE_PAYMENT_URL || 'https://digiprosolusi.biz.id/co-pulau-angka';
export const CF_ANALYTICS_TOKEN: string = env.VITE_CF_ANALYTICS_TOKEN || '';
export const PRICE_LABEL = 'Rp97.500';

/** Penawaran per produk (dipakai demo Pembagian & Area Orang Tua). Harga dan link: PLACEHOLDER, ganti di .env. */
export interface Offer {
  id: 'lama' | 'bagi' | 'paket';
  title: string;
  desc: string;
  programs: ProgramId[];
  price: string;
  url: string;
}

const ALL_OFFERS: Offer[] = [
  {
    id: 'lama',
    title: 'Penjumlahan + Perkalian',
    desc: 'Penjumlahan & pengurangan sampai 20 (kelas 1–2) dan Perkalian 1–10 (kelas 3–6).',
    programs: ['kali', 'tambah'],
    price: PRICE_LABEL,
    url: PAYMENT_URL,
  },
  {
    id: 'bagi',
    title: 'Pembagian & KPK-FPB',
    desc: 'Lancar pembagian & KPK-FPB dalam 30 hari (kelas 5–6, bisa juga kelas 4).',
    programs: ['bagi'],
    price: env.VITE_PRICE_BAGI || 'Rp97.500',
    url: env.VITE_PAYMENT_URL_BAGI || 'https://digiprosolusi.biz.id/co-pulau-angka-pembagian',
  },
  {
    id: 'paket',
    title: 'Paket Hemat: semua program',
    desc: 'Penjumlahan, Perkalian, dan Pembagian & KPK-FPB dalam satu kode.',
    programs: ['kali', 'tambah', 'bagi'],
    price: env.VITE_PRICE_PAKET || 'Rp[HARGA]',
    url: env.VITE_PAYMENT_URL_PAKET || PAYMENT_URL,
  },
];

/** Penawaran yang siap dijual. Penawaran dengan harga placeholder ("[HARGA]") disembunyikan. */
export const OFFERS: Offer[] = ALL_OFFERS.filter((o) => !o.price.includes('[HARGA]'));
