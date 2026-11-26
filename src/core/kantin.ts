import type { FactId } from './types';
import { answerOf, parseFact } from './facts';
import { type Rng, shuffle } from './util';

/** Maksimal soal cerita per kunjungan ke kantin. */
export const KANTIN_MAX = 10;

export type KantinIcon = 'donat' | 'minum' | 'roti' | 'nasi';
export type KantinKind =
  | 'kembalian' // pengurangan
  | 'total' // perkalian
  | 'hargaSatuan' // pembagian
  | 'bisaBeli' // pembagian
  | 'duaJenis' // perkalian + penjumlahan
  | 'totalKembalian' // perkalian + pengurangan
  | 'patungan' // pembagian
  | 'duaKali' // dua perkalian + penjumlahan
  | 'tigaLangkah' // dua perkalian + penjumlahan + pengurangan
  // --- penjumlahan & pengurangan (kelas 1–2)
  | 'jumlah'
  | 'kembalian10'
  | 'sisa'
  | 'tigaItem'
  | 'kurangBerapa'
  | 'tabung'
  | 'kembalian20'
  | 'tigaKembalian'
  | 'selisih'
  // --- pembagian & KPK-FPB (kelas 4–6)
  | 'bagiRata'
  | 'bisaBeliSisa'
  | 'sisaUang'
  | 'totalBesar'
  | 'iuran'
  | 'jadwal'
  | 'bungkus'
  | 'patunganKembalian';

export interface KantinQuestion {
  kind: KantinKind;
  /** 1 = mudah (satu langkah), 2 = sedang, 3 = sulit (banyak langkah) */
  level: 1 | 2 | 3;
  icon: KantinIcon;
  text: string;
  answer: number;
  /** 'rp' = jawaban dalam rupiah, 'buah' = jawaban berupa banyaknya barang */
  unit: 'rp' | 'buah';
  /** Cara menghitung, ditampilkan setelah menjawab */
  explain: string;
}

const ITEMS: { name: string; icon: KantinIcon }[] = [
  { name: 'donat', icon: 'donat' },
  { name: 'es teh', icon: 'minum' },
  { name: 'susu kotak', icon: 'minum' },
  { name: 'roti cokelat', icon: 'roti' },
  { name: 'pisang goreng', icon: 'roti' },
  { name: 'bakwan', icon: 'roti' },
  { name: 'nasi kuning', icon: 'nasi' },
  { name: 'mi goreng', icon: 'nasi' },
];

export const rupiah = (n: number): string => 'Rp' + n.toLocaleString('id-ID');
export const LEVEL_NAMES = ['', 'Mudah', 'Sedang', 'Sulit'];

const pick = <T>(arr: readonly T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];
const rb = (n: number) => n * 1000;

/** Uang pecahan terkecil yang cukup untuk membayar. */
function payWith(total: number, rng: Rng): number {
  const notes = [5000, 10000, 20000, 50000, 100000].filter((n) => n > total);
  if (notes.length === 0) return Math.ceil((total + 1) / 50000) * 50000;
  return notes.length > 1 && rng() < 0.3 ? notes[1] : notes[0];
}

/** Soal 1–10 makin sulit: satu langkah → pembagian → dua langkah → tiga langkah. */
const ORDER: [KantinKind, 1 | 2 | 3][] = [
  ['kembalian', 1],
  ['total', 1],
  ['total', 1],
  ['hargaSatuan', 2],
  ['bisaBeli', 2],
  ['duaJenis', 2],
  ['totalKembalian', 2],
  ['patungan', 3],
  ['duaKali', 3],
  ['tigaLangkah', 3],
];

function make(kind: KantinKind, level: 1 | 2 | 3, name: string, fact: FactId, rng: Rng): KantinQuestion {
  const item = pick(ITEMS, rng);
  const other = pick(
    ITEMS.filter((i) => i.name !== item.name),
    rng,
  );
  const [x, y] = parseFact(fact);
  // harga = a ribu, banyaknya = b (diacak urutannya; banyaknya minimal 2)
  let [a, b] = rng() < 0.5 ? [x, y] : [y, x];
  if (b < 2) [a, b] = [b, a];
  if (b < 2) b = 2;
  const price = rb(a);
  const total = price * b;
  const q = (text: string, answer: number, explain: string, unit: 'rp' | 'buah' = 'rp'): KantinQuestion => ({ kind, level, icon: item.icon, text, answer, unit, explain });
  switch (kind) {
    case 'kembalian': {
      const p = rb(1 + Math.floor(rng() * 9));
      const pay = payWith(p, rng);
      return q(`${name} membeli satu ${item.name} seharga ${rupiah(p)}. ${name} membayar dengan uang ${rupiah(pay)}. Berapa rupiah kembalian yang harus diterima ${name}?`, pay - p, `${rupiah(pay)} − ${rupiah(p)} = ${rupiah(pay - p)}`);
    }
    case 'total':
      return q(`Harga satu ${item.name} ${rupiah(price)}. ${name} membeli ${b} ${item.name}. Berapa rupiah yang harus dibayar ${name}?`, total, `${b} × ${rupiah(price)} = ${rupiah(total)}`);
    case 'hargaSatuan':
      return q(`${name} membayar ${rupiah(total)} untuk ${b} ${item.name}. Harga tiap ${item.name} sama. Berapa rupiah harga satu ${item.name}?`, price, `${rupiah(total)} : ${b} = ${rupiah(price)}, karena ${b} × ${rupiah(price)} = ${rupiah(total)}`);
    case 'bisaBeli':
      return q(`${name} punya uang ${rupiah(total)}. Harga satu ${item.name} ${rupiah(price)}. Berapa ${item.name} yang bisa dibeli ${name} sampai uangnya habis?`, b, `${rupiah(total)} : ${rupiah(price)} = ${b}, karena ${b} × ${rupiah(price)} = ${rupiah(total)}`, 'buah');
    case 'duaJenis': {
      const p2 = rb(1 + Math.floor(rng() * 5));
      return q(`${name} membeli ${b} ${item.name} seharga ${rupiah(price)} per buah, dan satu ${other.name} seharga ${rupiah(p2)}. Berapa rupiah semuanya?`, total + p2, `${b} × ${rupiah(price)} = ${rupiah(total)}, lalu ${rupiah(total)} + ${rupiah(p2)} = ${rupiah(total + p2)}`);
    }
    case 'totalKembalian': {
      const pay = payWith(total, rng);
      return q(`${name} membeli ${b} ${item.name}. Harga satu ${item.name} ${rupiah(price)}. ${name} membayar dengan uang ${rupiah(pay)}. Berapa rupiah kembaliannya?`, pay - total, `${b} × ${rupiah(price)} = ${rupiah(total)}, lalu ${rupiah(pay)} − ${rupiah(total)} = ${rupiah(pay - total)}`);
    }
    case 'patungan':
      return q(`${name} dan teman-temannya, semuanya ${b} anak, patungan membeli ${item.name} untuk dimakan bersama. Harga semuanya ${rupiah(total)} dan dibagi rata. Berapa rupiah yang dibayar tiap anak?`, price, `${rupiah(total)} : ${b} = ${rupiah(price)}, karena ${b} × ${rupiah(price)} = ${rupiah(total)}`);
    case 'duaKali':
    case 'tigaLangkah': {
      const c = 2 + Math.floor(rng() * 2);
      const p2 = rb(1 + Math.floor(rng() * 4));
      const sum = total + c * p2;
      const steps = `${b} × ${rupiah(price)} = ${rupiah(total)}, ${c} × ${rupiah(p2)} = ${rupiah(c * p2)}, lalu ${rupiah(total)} + ${rupiah(c * p2)} = ${rupiah(sum)}`;
      const buy = `${name} membeli ${b} ${item.name} seharga ${rupiah(price)} per buah dan ${c} ${other.name} seharga ${rupiah(p2)} per buah.`;
      if (kind === 'duaKali') return q(`${buy} Berapa rupiah semuanya?`, sum, steps);
      const pay = payWith(sum, rng);
      return q(`${buy} ${name} membayar dengan uang ${rupiah(pay)}. Berapa rupiah kembaliannya?`, pay - sum, `${steps}. Kembalian: ${rupiah(pay)} − ${rupiah(sum)} = ${rupiah(pay - sum)}`);
    }
    default:
      throw new Error(`Jenis soal kantin tidak dikenal: ${kind}`);
  }
}

/**
 * Susun soal cerita kantin (maks 10), makin ke belakang makin sulit. Perkalian dan pembagiannya
 * diambil dari fakta yang sudah dipelajari anak, supaya hafalan dipakai di situasi nyata.
 */
export function buildKantin(name: string, learned: FactId[], rng: Rng = Math.random): KantinQuestion[] {
  const usable = learned.filter((f) => {
    const [a, b] = parseFact(f);
    // Tanpa ×1 murni, dan total belanja tetap di bawah Rp100.000.
    return a > 1 && b > 1 && a * b <= 81;
  });
  const pool = usable.length >= 4 ? usable : [...usable, '2x2', '2x3', '2x5', '3x10'];
  let facts = shuffle(pool, rng);
  while (facts.length < KANTIN_MAX) facts = [...facts, ...shuffle(pool, rng)];
  // Fakta dengan hasil kecil dipakai di soal awal, hasil besar di soal akhir.
  const sorted = facts.slice(0, KANTIN_MAX).sort((p, q) => answerOf(p) - answerOf(q));
  return ORDER.map(([kind, level], i) => make(kind, level, name, sorted[i], rng));
}

/* ---------- Kantin kelas 1–2: penjumlahan & pengurangan dengan uang ribuan ---------- */

const ORDER_TAMBAH: [KantinKind, 1 | 2 | 3][] = [
  ['jumlah', 1],
  ['kembalian10', 1],
  ['jumlah', 1],
  ['sisa', 2],
  ['tabung', 2],
  ['kurangBerapa', 2],
  ['tigaItem', 2],
  ['kembalian20', 3],
  ['tigaKembalian', 3],
  ['selisih', 3],
];

function makeTambah(kind: KantinKind, level: 1 | 2 | 3, name: string, f: FactId, rng: Rng): KantinQuestion {
  const item = pick(ITEMS, rng);
  const other = pick(
    ITEMS.filter((i) => i.name !== item.name),
    rng,
  );
  const [x, y] = parseFact(f);
  const [a, b] = rng() < 0.5 ? [x, y] : [y, x];
  const sum = a + b;
  const q = (text: string, answer: number, explain: string): KantinQuestion => ({ kind, level, icon: item.icon, text, answer, unit: 'rp', explain });
  const R = (n: number) => rupiah(rb(n));
  switch (kind) {
    case 'jumlah':
      return q(`${name} membeli ${item.name} seharga ${R(a)} dan ${other.name} seharga ${R(b)}. Berapa rupiah semuanya?`, rb(sum), `${R(a)} + ${R(b)} = ${R(sum)}`);
    case 'kembalian10': {
      const p = Math.min(Math.max(b, 1), 9);
      return q(`${name} membeli ${item.name} seharga ${R(p)}. ${name} membayar dengan uang ${R(10)}. Berapa kembaliannya?`, rb(10 - p), `${R(10)} − ${R(p)} = ${R(10 - p)}`);
    }
    case 'sisa':
      return q(`${name} punya uang ${R(sum)}. ${name} membeli ${item.name} seharga ${R(b)}. Berapa sisa uang ${name}?`, rb(a), `${R(sum)} − ${R(b)} = ${R(a)}`);
    case 'tabung':
      return q(`${name} punya uang ${R(a)}. Ibu memberi lagi ${R(b)}. Berapa uang ${name} sekarang?`, rb(sum), `${R(a)} + ${R(b)} = ${R(sum)}`);
    case 'kurangBerapa': {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      const price = lo + hi;
      return q(`Harga ${item.name} ${R(price)}. ${name} baru punya ${R(hi)}. Kurang berapa rupiah lagi?`, rb(lo), `${R(hi)} + ${R(lo)} = ${R(price)}, jadi kurang ${R(lo)}`);
    }
    case 'tigaItem': {
      const c = Math.max(1, Math.min(3, 19 - sum));
      return q(`${name} membeli ${item.name} ${R(a)}, ${other.name} ${R(b)}, dan permen ${R(c)}. Berapa rupiah semuanya?`, rb(sum + c), `${R(a)} + ${R(b)} = ${R(sum)}, lalu ${R(sum)} + ${R(c)} = ${R(sum + c)}`);
    }
    case 'kembalian20':
      return q(`${name} membeli ${item.name} seharga ${R(a)} dan ${other.name} seharga ${R(b)}. ${name} membayar dengan uang ${R(20)}. Berapa kembaliannya?`, rb(20 - sum), `${R(a)} + ${R(b)} = ${R(sum)}, lalu ${R(20)} − ${R(sum)} = ${R(20 - sum)}`);
    case 'tigaKembalian': {
      const c = Math.max(1, Math.min(2, 19 - sum));
      return q(`${name} membeli ${item.name} ${R(a)}, ${other.name} ${R(b)}, dan permen ${R(c)}. ${name} membayar ${R(20)}. Berapa kembaliannya?`, rb(20 - sum - c), `${R(a)} + ${R(b)} + ${R(c)} = ${R(sum + c)}, lalu ${R(20)} − ${R(sum + c)} = ${R(20 - sum - c)}`);
    }
    default: {
      const [lo, hi] = a <= b ? [a, b] : [b, a];
      const big = hi + lo;
      return q(`${name} melihat harga ${item.name} ${R(big)} dan harga ${other.name} ${R(hi)}. Berapa rupiah lebih mahal ${item.name}?`, rb(lo), `${R(big)} − ${R(hi)} = ${R(lo)}`);
    }
  }
}

/**
 * Soal cerita kantin kelas 1–2 (maks 10), makin ke belakang makin sulit: penjumlahan,
 * kembalian, dan "kurang berapa" dengan uang ribuan sampai Rp20.000.
 */
export function buildKantinTambah(name: string, learned: FactId[], rng: Rng = Math.random): KantinQuestion[] {
  const usable = learned.filter((f) => {
    if (!f.includes('+')) return false;
    const [a, b] = parseFact(f);
    return a >= 1 && b >= 1;
  });
  const pool = usable.length >= 4 ? usable : [...usable, '1+2', '2+3', '1+4', '2+2'];
  let facts = shuffle(pool, rng);
  while (facts.length < KANTIN_MAX) facts = [...facts, ...shuffle(pool, rng)];
  const sorted = facts.slice(0, KANTIN_MAX).sort((p, q) => answerOf(p) - answerOf(q));
  // Soal 3 item butuh total kecil supaya tetap di bawah Rp20.000.
  const small = sorted.filter((f) => answerOf(f) <= 15);
  return ORDER_TAMBAH.map(([kind, level], i) => makeTambah(kind, level, name, (kind === 'tigaItem' || kind === 'tigaKembalian') && small.length ? small[i % small.length] : sorted[i], rng));
}

/* ---------- Kantin kelas 4–6: pembagian, bersisa, bersusun, KPK-FPB ---------- */

const gcd2 = (a: number, b: number): number => (b === 0 ? a : gcd2(b, a % b));
const lcm2 = (a: number, b: number) => (a / gcd2(a, b)) * b;
const ri = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));

/**
 * Soal cerita kantin program Pembagian (maks 10), makin ke belakang makin sulit. Soal bersusun dan
 * KPK/FPB baru muncul setelah keterampilannya dipelajari; sebelumnya diganti soal pembagian biasa.
 */
export function buildKantinBagi(name: string, learned: FactId[], rng: Rng = Math.random): KantinQuestion[] {
  const has = (k: string) => learned.includes(k);
  const divs = learned.filter((f) => f.includes(':')).filter((f) => {
    const [p, d] = parseFact(f);
    return d >= 2 && p / d >= 2;
  });
  const pool = divs.length >= 4 ? divs : ['12:2', '20:5', '30:10', '18:2', '35:5'];
  const fact = () => {
    const [p, d] = parseFact(pick(pool, rng));
    return [p, d, p / d] as const;
  };
  const R = (n: number) => rupiah(n);
  const out: KantinQuestion[] = [];
  const add = (kind: KantinKind, level: 1 | 2 | 3, icon: KantinIcon, text: string, answer: number, explain: string, unit: 'rp' | 'buah' = 'rp') =>
    out.push({ kind, level, icon, text, answer, explain, unit });
  const item = () => pick(ITEMS, rng);

  {
    const [p, d, q] = fact();
    const it = item();
    add('hargaSatuan', 1, it.icon, `${name} membayar ${R(rb(p))} untuk ${d} ${it.name}. Harga tiap ${it.name} sama. Berapa harga satu ${it.name}?`, rb(q), `${R(rb(p))} : ${d} = ${R(rb(q))}, karena ${d} × ${q} = ${p}.`);
  }
  {
    const [p, d, q] = fact();
    const it = item();
    add('patungan', 1, it.icon, `${d} anak patungan membeli ${it.name} seharga ${R(rb(p))} dan dibagi rata. Berapa rupiah yang dibayar tiap anak?`, rb(q), `${R(rb(p))} : ${d} = ${R(rb(q))}.`);
  }
  {
    const [p, d, q] = fact();
    const it = item();
    add('bisaBeli', 1, it.icon, `${name} punya ${R(rb(p))}. Harga satu ${it.name} ${R(rb(d))}. Berapa ${it.name} yang bisa dibeli sampai uangnya habis?`, q, `${p} : ${d} = ${q}, karena ${d} × ${q} = ${p}.`, 'buah');
  }
  {
    const d = ri(rng, 3, 9);
    const q = ri(rng, 2, 9);
    const r = ri(rng, 1, d - 1);
    const it = item();
    const n = d * q + r;
    add('bisaBeliSisa', 2, it.icon, `${name} punya ${R(rb(n))}. Harga satu ${it.name} ${R(rb(d))}. Paling banyak berapa ${it.name} yang bisa dibeli?`, q, `${n} : ${d} = ${q} sisa ${r}. Uang sisanya tidak cukup untuk satu lagi, jadi ${q}.`, 'buah');
  }
  {
    const d = ri(rng, 3, 9);
    const q = ri(rng, 2, 9);
    const r = ri(rng, 1, d - 1);
    const it = item();
    const n = d * q + r;
    add('sisaUang', 2, it.icon, `${name} punya ${R(rb(n))} dan membeli ${it.name} seharga ${R(rb(d))} sebanyak-banyaknya. Berapa sisa uangnya?`, rb(r), `${n} : ${d} = ${q} sisa ${r}, jadi sisa uangnya ${R(rb(r))}.`);
  }
  {
    const it = pick(ITEMS.filter((x) => x.icon === 'nasi'), rng);
    if (has('#k21')) {
      const price = ri(rng, 11, 25) * 500;
      const k = ri(rng, 3, 6);
      add('totalBesar', 2, it.icon, `Harga satu porsi ${it.name} ${R(price)}. ${name} membeli ${k} porsi untuk keluarga. Berapa rupiah semuanya?`, price * k, `${k} × ${R(price)} = ${R(price * k)} (pakai perkalian bersusun).`);
    } else {
      const [p, d, q] = fact();
      add('totalBesar', 2, it.icon, `Harga ${d} porsi ${it.name} ${R(rb(p))}. Berapa harga satu porsi?`, rb(q), `${R(rb(p))} : ${d} = ${R(rb(q))}.`);
    }
  }
  {
    const it = item();
    if (has('#p21') || has('#p31')) {
      const d = ri(rng, 3, 9);
      const q = ri(rng, 11, Math.floor(99 / d));
      add('iuran', 2, it.icon, `Kelas ${name} membeli ${it.name} untuk acara seharga ${R(rb(d * q))}. Biayanya dibagi rata ke ${d} kelompok. Berapa rupiah tiap kelompok?`, rb(q), `${d * q} : ${d} = ${q} (pakai porogapit), jadi ${R(rb(q))}.`);
    } else {
      const [p, d, q] = fact();
      add('iuran', 2, it.icon, `${d} kelompok iuran untuk membeli ${it.name} seharga ${R(rb(p))}, dibagi rata. Berapa rupiah tiap kelompok?`, rb(q), `${p} : ${d} = ${q}.`);
    }
  }
  {
    if (has('#kpk')) {
      const pairs: [number, number][] = [[2, 3], [3, 4], [4, 6], [3, 5], [6, 8], [4, 10], [6, 9]];
      const [a, b] = pick(pairs, rng);
      add('jadwal', 3, 'roti', `Kantin menjual martabak setiap ${a} hari dan es buah setiap ${b} hari. Hari ini keduanya dijual. Berapa hari lagi keduanya dijual bersamaan lagi?`, lcm2(a, b), `"Bersamaan lagi" → KPK ${a} dan ${b} = ${lcm2(a, b)}.`, 'buah');
    } else {
      const [p, d, q] = fact();
      add('jadwal', 3, 'roti', `${name} menabung ${R(rb(d))} setiap hari untuk membeli martabak seharga ${R(rb(p))}. Berapa hari ${name} harus menabung?`, q, `${p} : ${d} = ${q}.`, 'buah');
    }
  }
  {
    if (has('#fpb')) {
      const g = ri(rng, 3, 8);
      const [x, y] = pick([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]] as [number, number][], rng);
      add('bungkus', 3, 'donat', `Ibu kantin punya ${g * x} donat dan ${g * y} roti. Semuanya dibungkus ke kantong-kantong dengan isi sama, tanpa sisa. Paling banyak berapa kantong?`, g, `"Sama banyak, paling banyak" → FPB ${g * x} dan ${g * y} = ${g}.`, 'buah');
    } else {
      const [p, d, q] = fact();
      add('bungkus', 3, 'donat', `Ada ${p} donat dibungkus ${d} donat per kantong. Berapa kantong yang dibutuhkan?`, q, `${p} : ${d} = ${q}.`, 'buah');
    }
  }
  {
    const k = ri(rng, 3, 5);
    const price = ri(rng, 2, 6) * 1000 * k;
    const n = ri(rng, 2, 3);
    const total = price * n;
    const each = total / k;
    add('patunganKembalian', 3, 'nasi', `${k} anak patungan membeli ${n} kotak pizza seharga ${R(price)} per kotak. Biayanya dibagi rata. Berapa rupiah yang dibayar tiap anak?`, each, `${n} × ${R(price)} = ${R(total)}, lalu ${R(total)} : ${k} = ${R(each)}.`);
  }
  return out.slice(0, KANTIN_MAX);
}
