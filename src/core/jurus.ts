import type { FactId } from './types';
import { parseFact } from './facts';

/** Visual satu langkah jurus; digambar oleh komponen JurusPlayer. */
export type Vis =
  | { t: 'eq'; lines: string[] }
  | { t: 'dots'; rows: number; cols: number; splitRows?: number; caption?: string }
  /** Sepuluh jari bernomor. tap: anak mengetuk jari nomor `fold` untuk menekuknya. focus: sorot jari kiri/kanan. */
  | { t: 'fingers'; fold: number; tap?: boolean; focus?: 'left' | 'right'; caption?: string }
  | { t: 'shrink'; stage: number }
  | { t: 'seq'; reveal: boolean }
  /**
   * Dua "kotak sepuluh". Atas berisi `top` bola, bawah `bottom` bola.
   * move: anak mengetuk bola bawah untuk memindahkannya ke kotak atas (sebanyak move).
   * remove: anak mengetuk bola atas untuk mengambilnya (sebanyak remove).
   */
  | { t: 'tf'; top: number; bottom?: number; move?: number; remove?: number; caption?: string }
  /** Jalan angka. from = posisi awal, hops = lompatan (negatif = mundur). tap: anak mengetuk untuk melompat. */
  | { t: 'line'; from: number; hops: number[]; tap?: boolean; caption?: string }
  /** Jari tangan kiri dan kanan yang berdiri. */
  | { t: 'hands'; l: number; r: number; caption?: string }
  /** Segitiga keluarga perkalian: a × b = a·b. hide = bagian yang ditutup "?" */
  | { t: 'fam'; a: number; b: number; hide?: 'a' | 'b' | 'p' }
  /** Pertanyaan kecil: anak mengetik jawabannya sendiri sebelum bisa lanjut. */
  | { t: 'ask'; q: string; ans: string }
  /**
   * Contoh lembar kerja (bersusun, porogapit, pohon faktor) yang terisi bertahap.
   * key + args membangun ulang soalnya; upto = banyak kotak yang sudah terisi;
   * tap = anak mengetik sendiri kotak berikutnya sebelum bisa lanjut.
   */
  | { t: 'work'; key: string; args: number[]; upto: number; tap?: boolean };

/** Langkah ini menunggu anak melakukan sesuatu dulu (geser bola / lompat / mengetik) sebelum bisa lanjut. */
export function isInteractive(v: Vis): boolean {
  return (v.t === 'fingers' && !!v.tap) || (v.t === 'tf' && (!!v.move || !!v.remove)) || (v.t === 'line' && !!v.tap) || v.t === 'ask' || (v.t === 'work' && !!v.tap);
}

export interface JurusStep {
  say: string;
  vis: Vis;
}

export interface Jurus {
  id: string;
  title: string;
  steps: JurusStep[];
}

export const jurusX10X1 = (): Jurus => ({
  id: 'x10x1',
  title: 'Jurus Tempel Nol & Angka Tetap',
  steps: [
    { say: 'Kali 10 itu gampang: tempel nol di belakang angkanya.', vis: { t: 'eq', lines: ['7 × 10 = 7_'] } },
    { say: 'Tempel nol… jadi 70! Berlaku untuk semua angka.', vis: { t: 'eq', lines: ['7 × 10 = 70', '4 × 10 = 40', '9 × 10 = 90'] } },
    { say: 'Kali 1? Angkanya tetap, tidak berubah sama sekali.', vis: { t: 'eq', lines: ['8 × 1 = 8', '1 × 6 = 6'] } },
  ],
});

export const jurusX2 = (n = 7): Jurus => ({
  id: 'x2',
  title: 'Jurus Kembar',
  steps: [
    { say: `Kali 2 artinya kembar: ada dua kelompok yang sama.`, vis: { t: 'dots', rows: 2, cols: n, splitRows: 1 } },
    { say: `Jadi tinggal tambahkan angkanya dengan dirinya sendiri.`, vis: { t: 'eq', lines: [`${n} × 2 = ${n} + ${n}`, `= ${n * 2}`] } },
    { say: 'Coba yang lain: semua kali 2 itu dobel.', vis: { t: 'eq', lines: ['6 × 2 = 6 + 6 = 12', '8 × 2 = 8 + 8 = 16'] } },
  ],
});

export const jurusX5 = (n = 6): Jurus => {
  const m = n;
  return {
    id: 'x5',
    title: 'Jurus Setengah',
    steps: [
      { say: 'Kali 5 itu setengahnya kali 10.', vis: { t: 'eq', lines: [`${m} × 10 = ${m * 10}`] } },
      { say: `Setengah dari ${m * 10} adalah ${m * 5}.`, vis: { t: 'eq', lines: [`${m} × 10 = ${m * 10}`, `${m} × 5 = ${m * 5}`] } },
      { say: 'Hasil kali 5 selalu berakhir 0 atau 5.', vis: { t: 'eq', lines: ['5, 10, 15, 20, 25,', '30, 35, 40, 45, 50'] } },
    ],
  };
};

export const jurusSwap = (): Jurus => ({
  id: 'swap',
  title: 'Jurus Bolak-balik',
  steps: [
    { say: '3 baris isi 7. Hitung semuanya: 21.', vis: { t: 'dots', rows: 3, cols: 7, caption: '3 × 7 = 21' } },
    { say: 'Putar! Sekarang 7 baris isi 3. Jumlahnya tetap 21.', vis: { t: 'dots', rows: 7, cols: 3, caption: '7 × 3 = 21' } },
    { say: 'Dibolak-balik hasilnya sama. Hafal satu, dapat dua!', vis: { t: 'eq', lines: ['7 × 8 = 8 × 7', '4 × 6 = 6 × 4'] } },
    { say: 'Karena itu, setengah tabel perkalian langsung beres.', vis: { t: 'shrink', stage: 5 } },
  ],
});

export const jurusX9 = (n = 4): Jurus => {
  const other = n === 7 ? 3 : 7;
  return {
    id: 'x9',
    title: 'Jurus Jari Sembilan',
    steps: [
      { say: 'Angkat kedua tanganmu, telapak menghadap kamu. Jari paling kiri nomor 1, paling kanan nomor 10.', vis: { t: 'fingers', fold: 0 } },
      { say: `Kita hitung 9 × ${n}. Tekuk jari nomor ${n} di tanganmu, lalu ketuk jari nomor ${n} di layar!`, vis: { t: 'fingers', fold: n, tap: true } },
      { say: `Hitung jari di kiri jari yang ditekuk: ada ${n - 1}. Itu angka puluhan.`, vis: { t: 'fingers', fold: n, focus: 'left', caption: `${n - 1} puluhan` } },
      { say: `Hitung jari di kanannya: ada ${10 - n}. Itu angka satuan.`, vis: { t: 'fingers', fold: n, focus: 'right', caption: `${10 - n} satuan` } },
      { say: `Gabungkan ${n - 1} dan ${10 - n}, jadi ${9 * n}. Jadi 9 × ${n} = ${9 * n}.`, vis: { t: 'eq', lines: [`${n - 1} dan ${10 - n} → ${9 * n}`, `9 × ${n} = ${9 * n}`] } },
      { say: `Coba lagi: 9 × ${other}. Tekuk jari nomor ${other}. Kiri ${other - 1}, kanan ${10 - other}. Jadi ${9 * other}!`, vis: { t: 'fingers', fold: other, caption: `9 × ${other} = ${9 * other}` } },
    ],
  };
};

export const jurusX3 = (b: number): Jurus => ({
  id: 'x3',
  title: 'Jurus Kali 3: Dobel + Satu Lagi',
  steps: [
    { say: `3 × ${b} artinya ada 3 kelompok isi ${b}.`, vis: { t: 'dots', rows: 3, cols: b } },
    { say: `Dua kelompok dulu pakai Jurus Kembar: 2 × ${b} = ${2 * b}.`, vis: { t: 'dots', rows: 3, cols: b, splitRows: 2 } },
    { say: `Lalu tambah satu kelompok lagi.`, vis: { t: 'eq', lines: [`${2 * b} + ${b} = ${3 * b}`, `3 × ${b} = ${3 * b}`] } },
  ],
});

export const jurusX4 = (b: number): Jurus => ({
  id: 'x4',
  title: 'Jurus Kali 4: Dobel-dobel',
  steps: [
    { say: `4 × ${b}: dobelkan ${b}, lalu dobelkan lagi.`, vis: { t: 'dots', rows: 4, cols: b, splitRows: 2 } },
    { say: `Dobel pertama: ${b} + ${b} = ${2 * b}.`, vis: { t: 'eq', lines: [`${b} → ${2 * b}`] } },
    { say: `Dobel kedua: ${2 * b} + ${2 * b} = ${4 * b}.`, vis: { t: 'eq', lines: [`${b} → ${2 * b} → ${4 * b}`, `4 × ${b} = ${4 * b}`] } },
  ],
});

export const jurusX6 = (b: number): Jurus => ({
  id: 'x6',
  title: 'Jurus Kali 6: Kali 5 + Satu Lagi',
  steps: [
    { say: `6 × ${b} artinya ada 6 kelompok isi ${b}.`, vis: { t: 'dots', rows: 6, cols: b } },
    { say: `Lima kelompok dulu pakai Jurus Setengah: 5 × ${b} = ${5 * b}.`, vis: { t: 'dots', rows: 6, cols: b, splitRows: 5 } },
    { say: 'Lalu tambah satu kelompok lagi.', vis: { t: 'eq', lines: [`${5 * b} + ${b} = ${6 * b}`, `6 × ${b} = ${6 * b}`] } },
  ],
});

export const jurusX8 = (): Jurus => ({
  id: 'x8',
  title: 'Jurus Kali 8: Dobel Tiga Kali',
  steps: [
    { say: 'Kali 8 = dobel, dobel, dobel lagi.', vis: { t: 'eq', lines: ['8 → 16'] } },
    { say: 'Dobel kedua: 16 + 16 = 32.', vis: { t: 'eq', lines: ['8 → 16 → 32'] } },
    { say: 'Dobel ketiga: 32 + 32 = 64.', vis: { t: 'eq', lines: ['8 → 16 → 32 → 64', '8 × 8 = 64'] } },
  ],
});

export const jurus5678 = (): Jurus => ({
  id: 'seq5678',
  title: 'Jurus Urutan 5-6-7-8',
  steps: [
    { say: 'Ini makhluk paling bandel: 7 × 8. Tapi ada rahasianya…', vis: { t: 'seq', reveal: false } },
    { say: 'Baca urut: lima, enam, tujuh, delapan!', vis: { t: 'seq', reveal: true } },
    { say: '56 = 7 × 8. Bolak-balik juga sama: 8 × 7 = 56.', vis: { t: 'eq', lines: ['56 = 7 × 8', '8 × 7 = 56'] } },
  ],
});

export const jurus7x7 = (): Jurus => ({
  id: 'x7',
  title: 'Jurus 7 × 7: Pecah Jadi 5 dan 2',
  steps: [
    { say: '7 × 7 adalah fakta inti terakhir. Kita pecah jadi dua bagian.', vis: { t: 'dots', rows: 7, cols: 7, splitRows: 5 } },
    { say: 'Lima baris: 5 × 7 = 35. Dua baris: 2 × 7 = 14.', vis: { t: 'eq', lines: ['5 × 7 = 35', '2 × 7 = 14'] } },
    { say: 'Gabungkan: 35 + 14 = 49.', vis: { t: 'eq', lines: ['35 + 14 = 49', '7 × 7 = 49'] } },
  ],
});

/** Pilih jurus yang paling cocok untuk satu fakta (dipakai lesson fakta inti, fakta bandel, ulangan). */
export function jurusForFact(f: FactId): Jurus {
  const [a, b] = parseFact(f);
  const has = (n: number) => a === n || b === n;
  const other = (n: number) => (a === n ? b : a);
  if (has(1) || has(10)) return jurusX10X1();
  if (has(2)) return jurusX2(other(2));
  if (has(5)) return jurusX5(other(5));
  if (has(9)) return jurusX9(other(9));
  if (has(3)) return jurusX3(other(3));
  if (has(4)) return jurusX4(other(4));
  if (f === '7x8') return jurus5678();
  if (has(6)) return jurusX6(other(6));
  if (f === '8x8') return jurusX8();
  return jurus7x7();
}

/** Satu kalimat pengingat jurus untuk "kartu ingat" (muncul saat anak salah menjawab). */
export function hintForFact(f: FactId): string {
  const [a, b] = parseFact(f);
  const has = (n: number) => a === n || b === n;
  const other = (n: number) => (a === n ? b : a);
  if (has(1)) return 'Kali 1, angkanya tetap.';
  if (has(10)) return 'Kali 10, tempel nol di belakangnya.';
  if (has(2)) return `Dobel: ${other(2)} + ${other(2)} = ${other(2) * 2}.`;
  if (has(5)) return `Setengah dari ${other(5) * 10} adalah ${other(5) * 5}.`;
  if (has(9)) return `Tekuk jari nomor ${other(9)}: kiri ${other(9) - 1}, kanan ${10 - other(9)} → ${9 * other(9)}.`;
  if (has(3)) return `Dobel dulu jadi ${other(3) * 2}, lalu tambah ${other(3)}.`;
  if (has(4)) return `Dobel-dobel: ${other(4)} → ${other(4) * 2} → ${other(4) * 4}.`;
  if (f === '7x8') return 'Urut 5-6-7-8: 56 = 7 × 8.';
  if (has(6)) return `${other(6) * 5} tambah ${other(6)} lagi.`;
  if (f === '8x8') return 'Dobel tiga kali: 16, 32, 64.';
  return '35 + 14 = 49.';
}
