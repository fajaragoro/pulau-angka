/**
 * Lembar kerja untuk soal prosedur (bersusun, porogapit, KPK/FPB, ...).
 *
 * Satu soal prosedur = satu `Work`: kumpulan kotak (`cells`) yang diisi anak berurutan, ditata di
 * baris-baris (`rows`). Setiap kotak tahu jawabannya, penjelasan langkahnya, dan cara mengenali
 * jenis kesalahan anak. Generik: dipakai program Pembagian, dan bisa dipakai program lain (mis. Pecahan).
 */
import type { FactId } from './types';

/** Jenis kesalahan yang dikenali. Dipakai Kartu Ingat (petunjuk) dan Rapor Guru (pola kesalahan). */
export type ErrKind =
  | 'fakta'
  | 'simpan'
  | 'turun'
  | 'kurang'
  | 'jumlah'
  | 'besar'
  | 'kecil'
  | 'nol'
  | 'nilai'
  | 'tukar'
  | 'kali'
  | 'faktor'
  | 'prima'
  | 'urut'
  | 'hitung'
  | 'lain';

export const ERR_INFO: Record<ErrKind, { name: string; hint: string }> = {
  fakta: { name: 'salah fakta perkalian/pembagian dasar', hint: 'Cek lagi fakta dasarnya.' },
  simpan: { name: 'lupa menambah angka simpanan', hint: 'Jangan lupa angka simpanan!' },
  turun: { name: 'salah menurunkan angka', hint: 'Turunkan angka berikutnya dari bilangan yang dibagi, satu per satu, urut dari kiri.' },
  kurang: { name: 'salah mengurangi', hint: 'Kurangi pelan-pelan.' },
  jumlah: { name: 'salah menjumlahkan', hint: 'Jumlahkan per kolom dari kanan.' },
  besar: { name: 'hasil bagi terlalu besar', hint: 'Terlalu besar: hasil kalinya jadi lebih dari angka yang dibagi.' },
  kecil: { name: 'hasil bagi terlalu kecil', hint: 'Masih bisa lebih besar: sisanya tidak boleh sama dengan atau lebih dari pembagi.' },
  nol: { name: 'lupa menulis 0 di hasil bagi', hint: 'Kalau angkanya lebih kecil dari pembagi, tulis 0 di hasil, lalu turunkan angka berikutnya.' },
  nilai: { name: 'lupa nilai tempat (0 di baris kedua)', hint: 'Baris kedua mengalikan puluhan, jadi isi satuannya dengan 0 dulu.' },
  tukar: { name: 'KPK dan FPB tertukar', hint: 'KPK = kelipatan bersama yang paling kecil. FPB = faktor bersama yang paling besar.' },
  kali: { name: 'KPK diambil dari hasil kali, bukan yang terkecil', hint: 'Hasil kali kedua bilangan memang kelipatan bersama, tapi belum tentu yang terkecil.' },
  faktor: { name: 'bukan faktor bersama yang terbesar', hint: 'Itu faktor bersama, tapi masih ada yang lebih besar.' },
  prima: { name: 'memilih bilangan yang bukan prima', hint: 'Pilih bilangan prima: 2, 3, 5, 7, 11, ...' },
  urut: { name: 'tidak mulai dari faktor terkecil', hint: 'Mulai dari bilangan prima terkecil yang bisa membagi.' },
  hitung: { name: 'salah menghitung banyaknya faktor', hint: 'Hitung semua angka di kedua sisi pasangan faktor. Angka kembar dihitung sekali.' },
  lain: { name: 'langkah lainnya', hint: 'Cek lagi langkahnya.' },
};

export const ERR_KINDS = Object.keys(ERR_INFO) as ErrKind[];

export interface WorkCell {
  /** Jawaban kotak (boleh lebih dari satu angka) */
  ans: string;
  /** Penjelasan langkah ini, mis. "7 × 6 = 42. Tulis 2, simpan 4." */
  say: string;
  /** Jenis kesalahan bawaan jika jawaban salah */
  kind: ErrKind;
  /** Pengklasifikasi khusus: jenis kesalahan untuk jawaban salah tertentu */
  check?: (input: string) => ErrKind | null;
  /** Kotak bebas: anak menekan OK sendiri (panjang jawaban tidak dibocorkan) */
  free?: boolean;
  /** Kotak kecil (angka simpanan) */
  small?: boolean;
}

/**
 * Satu slot di baris lembar kerja.
 * v: teks tetap; c: indeks kotak isian; show: teks baru tampil setelah `show` kotak pertama selesai;
 * u: garis bawah; l: garis kiri (kurung porogapit); op: tanda operasi (warna lembut).
 */
export interface Slot {
  v?: string;
  c?: number;
  show?: number;
  u?: boolean;
  l?: boolean;
  op?: boolean;
}

export interface Work {
  key: FactId;
  /** Soal singkat, mis. "156 : 4" */
  prompt: string;
  /** Kalimat pengantar (soal cerita / perintah) */
  text?: string;
  /** 'grid' = kolom angka rata (bersusun), 'line' = baris kalimat */
  layout: 'grid' | 'line';
  /** Banyak kolom (layout grid) */
  cols?: number;
  rows: (Slot | null)[][];
  cells: WorkCell[];
  /** Jawaban akhir untuk ditampilkan, mis. "39 sisa 0" */
  result: string;
  /** Kalimat penutup setelah semua kotak terisi */
  done: string;
}

/** Nilai kesalahan satu isian kotak: null = benar. */
export function classify(cell: WorkCell, input: string): ErrKind | null {
  if (input === cell.ans) return null;
  return cell.check?.(input) ?? cell.kind;
}

/** Selesaikan lembar kerja dengan jawaban benar (dipakai tes untuk memastikan generator konsisten). */
export function solve(w: Work): string[] {
  return w.cells.map((c) => c.ans);
}

/** Definisi satu keterampilan prosedur. */
export interface SkillDef {
  id: FactId;
  name: string;
  /** Batas "lancar/terampil": benar tanpa salah langkah dan selesai dalam waktu ini */
  fluentMs: number;
  /** Batas waktu satu soal di tes/ujian */
  testMs: number;
}
