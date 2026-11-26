/**
 * Generator soal prosedur program Pembagian. Setiap generator membangun `Work` lengkap dengan
 * jawaban per kotak (dihitung, bukan ditulis tangan) dan pengenal jenis kesalahan.
 */
import type { FactId } from '../types';
import type { ErrKind, SkillDef, Slot, Work, WorkCell } from '../work';
import { type Rng } from '../util';

const ri = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1));
const pick = <T>(arr: readonly T[], rng: Rng): T => arr[Math.floor(rng() * arr.length)];
const digitsOf = (n: number) => String(n).split('').map(Number);

export const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
export const lcm = (a: number, b: number): number => (a / gcd(a, b)) * b;
export const isPrime = (n: number): boolean => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};
export const smallestFactor = (n: number): number => {
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return i;
  return n;
};
export function primeFactors(n: number): number[] {
  const out: number[] = [];
  let m = n;
  while (m > 1) {
    const p = smallestFactor(m);
    out.push(p);
    m /= p;
  }
  return out;
}
export function factorsOf(n: number): number[] {
  const out: number[] = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) out.push(i);
  return out;
}

/* ---------- Pembantu tata letak ---------- */

class Grid {
  rows: (Slot | null)[][] = [];
  cells: WorkCell[] = [];
  constructor(public cols: number) {}
  row(): number {
    this.rows.push(Array.from({ length: this.cols }, () => null));
    return this.rows.length - 1;
  }
  put(r: number, c: number, s: Slot): void {
    this.rows[r][c] = { ...(this.rows[r][c] ?? {}), ...s };
  }
  cell(r: number, c: number, cell: WorkCell, extra: Slot = {}): number {
    this.cells.push(cell);
    const i = this.cells.length - 1;
    this.put(r, c, { ...extra, c: i });
    return i;
  }
  /** Garis bawah pada kolom from..to di baris r */
  line(r: number, from: number, to: number): void {
    for (let c = from; c <= to; c++) this.put(r, c, { u: true });
  }
}

const num = (s: string) => (/^\d+$/.test(s) ? Number(s) : NaN);

/* ---------- Pembagian bersisa ---------- */

export function sisaWork(n: number, d: number): Work {
  const q = Math.floor(n / d);
  const r = n - q * d;
  const cells: WorkCell[] = [
    {
      ans: String(q),
      kind: 'fakta',
      say: `${d} × ${q} = ${d * q}, paling dekat ke ${n} tanpa lewat.`,
      check: (v) => {
        const x = num(v);
        if (x * d > n) return 'besar';
        if (n - x * d >= d) return 'kecil';
        return null;
      },
    },
    { ans: String(r), kind: 'kurang', say: `${n} − ${d * q} = ${r}. Sisa selalu lebih kecil dari ${d}.` },
  ];
  return {
    key: '#sisa',
    prompt: `${n} : ${d}`,
    layout: 'line',
    rows: [[{ v: `${n} : ${d} =` }, { c: 0 }, { v: 'sisa' }, { c: 1 }]],
    cells,
    result: `${q} sisa ${r}`,
    done: `${n} : ${d} = ${q} sisa ${r}, karena ${d} × ${q} + ${r} = ${n}.`,
  };
}

/* ---------- Perkalian bersusun ---------- */

interface MulDigit {
  /** angka yang ditulis */
  w: number;
  /** angka yang ditulis jika simpanan dilupakan */
  noCarry: number;
  carryIn: number;
  say: string;
}

/** Kalikan bilangan a dengan satu angka m, per kolom dari kanan. Digit hasil urut dari satuan. */
function mulDigits(a: number, m: number): MulDigit[] {
  const ds = digitsOf(a).reverse();
  const out: MulDigit[] = [];
  let carry = 0;
  ds.forEach((x, i) => {
    const p = x * m;
    const t = p + carry;
    const last = i === ds.length - 1;
    const say =
      carry > 0
        ? `${x} × ${m} = ${p}, tambah simpanan ${carry} jadi ${t}.${last ? ` Tulis ${t}.` : ` Tulis ${t % 10}${t >= 10 ? `, simpan ${Math.floor(t / 10)}` : ''}.`}`
        : `${x} × ${m} = ${p}.${last ? ` Tulis ${p}.` : ` Tulis ${p % 10}${p >= 10 ? `, simpan ${Math.floor(p / 10)}` : ''}.`}`;
    if (last) {
      // digit terakhir: tulis seluruh nilainya (bisa 2 angka)
      const tD = digitsOf(t).reverse();
      const pD = digitsOf(p).reverse();
      tD.forEach((w, k) => out.push({ w, noCarry: pD[k] ?? -1, carryIn: carry, say }));
    } else {
      out.push({ w: t % 10, noCarry: p % 10, carryIn: carry, say });
    }
    carry = last ? 0 : Math.floor(t / 10);
  });
  return out;
}

const carryCheck = (md: MulDigit) => (v: string): ErrKind | null => (md.carryIn > 0 && num(v) === md.noCarry ? 'simpan' : 'fakta');

/** Perkalian bersusun a × m (a 2–3 angka, m 1 angka), dengan kotak angka simpanan. */
export function kali1Work(a: number, m: number, key: FactId = '#k21'): Work {
  const prod = a * m;
  const cols = Math.max(digitsOf(prod).length, digitsOf(a).length) + 1;
  const g = new Grid(cols);
  const rc = g.row(); // simpanan
  const ra = g.row();
  const rb = g.row();
  const rr = g.row();
  digitsOf(a)
    .reverse()
    .forEach((d, i) => g.put(ra, cols - 1 - i, { v: String(d) }));
  g.put(rb, 0, { v: '×', op: true });
  g.put(rb, cols - 1, { v: String(m) });
  g.line(rb, 0, cols - 1);
  const ds = mulDigits(a, m);
  const aD = digitsOf(a).reverse();
  ds.forEach((md, i) => {
    g.cell(rr, cols - 1 - i, { ans: String(md.w), kind: 'fakta', say: md.say, check: carryCheck(md) });
    // Setelah menulis satuan suatu kolom (bukan kolom terakhir), tulis simpanan di atas kolom berikutnya.
    const next = ds[i + 1];
    if (i < aD.length - 1 && next && next.carryIn > 0) {
      const t = aD[i] * m + md.carryIn;
      g.cell(rc, cols - 2 - i, { ans: String(next.carryIn), kind: 'simpan', small: true, say: `${aD[i]} × ${m}${md.carryIn ? ` + ${md.carryIn}` : ''} = ${t}. Puluhannya, ${next.carryIn}, disimpan di atas angka berikutnya.` });
    }
  });
  return { key, prompt: `${a} × ${m}`, layout: 'grid', cols, rows: g.rows, cells: g.cells, result: String(prod), done: `${a} × ${m} = ${prod}.` };
}

/** Perkalian bersusun 2 angka × 2 angka: dua baris hasil kali, lalu dijumlah. */
export function kali2Work(a: number, b: number): Work {
  const [C, D] = digitsOf(b);
  const p1 = a * D;
  const p2 = a * C * 10;
  const sum = a * b;
  const cols = 5;
  const g = new Grid(cols);
  const ra = g.row();
  const rb = g.row();
  const r1 = g.row();
  const r2 = g.row();
  const rs = g.row();
  digitsOf(a)
    .reverse()
    .forEach((d, i) => g.put(ra, cols - 1 - i, { v: String(d) }));
  g.put(rb, 0, { v: '×', op: true });
  g.put(rb, cols - 2, { v: String(C) });
  g.put(rb, cols - 1, { v: String(D) });
  g.line(rb, 0, cols - 1);
  mulDigits(a, D).forEach((md, i) => g.cell(r1, cols - 1 - i, { ans: String(md.w), kind: 'fakta', say: `Baris 1: ${a} × ${D}. ${md.say}`, check: carryCheck(md) }));
  g.put(r2, 0, { v: '+', op: true });
  g.cell(r2, cols - 1, {
    ans: '0',
    kind: 'nilai',
    say: `Baris 2 mengalikan dengan ${C} puluhan (${C * 10}), jadi satuannya diisi 0 dulu.`,
  });
  mulDigits(a, C).forEach((md, i) => g.cell(r2, cols - 2 - i, { ans: String(md.w), kind: 'fakta', say: `Baris 2: ${a} × ${C}. ${md.say}`, check: carryCheck(md) }));
  g.line(r2, 0, cols - 1);
  // Jumlahkan per kolom dari kanan.
  const x = digitsOf(p1).reverse();
  const y = digitsOf(p2).reverse();
  const sD = digitsOf(sum).reverse();
  let carry = 0;
  sD.forEach((w, i) => {
    const colSum = (x[i] ?? 0) + (y[i] ?? 0);
    const t = colSum + carry;
    const cin = carry;
    const parts = [x[i], y[i]].filter((v) => v !== undefined);
    const say =
      parts.length === 0
        ? `Simpanan ${cin} ditulis di depan.`
        : `${parts.join(' + ')}${cin ? ` + simpanan ${cin}` : ''} = ${t}. Tulis ${t % 10}${t >= 10 ? `, simpan ${Math.floor(t / 10)}` : ''}.`;
    g.cell(rs, cols - 1 - i, { ans: String(w), kind: 'jumlah', say, check: (v) => (cin > 0 && num(v) === colSum % 10 ? 'simpan' : 'jumlah') });
    carry = Math.floor(t / 10);
  });
  return { key: '#k22', prompt: `${a} × ${b}`, layout: 'grid', cols, rows: g.rows, cells: g.cells, result: String(sum), done: `${a} × ${b} = ${p1} + ${p2} = ${sum}.` };
}

/* ---------- Pembagian bersusun (porogapit), pembagi 1 angka ---------- */

export function porogapitWork(n: number, d: number, key: FactId = '#p31'): Work {
  const ds = digitsOf(n);
  const L = ds.length;
  const g = new Grid(L + 1);
  const rq = g.row();
  const rn = g.row();
  g.put(rn, 0, { v: String(d) });
  ds.forEach((x, i) => g.put(rn, i + 1, { v: String(x), l: i === 0 }));
  for (let c = 1; c <= L; c++) g.put(rq, c, { v: '', u: true });

  let pos = 0;
  let cur = ds[0];
  while (cur < d && pos < L - 1) {
    pos++;
    cur = cur * 10 + ds[pos];
  }
  let remRow = rn;
  let rem = 0;
  for (;;) {
    const q = Math.floor(cur / d);
    const prod = q * d;
    rem = cur - prod;
    const c0 = cur;
    g.cell(rq, pos + 1, {
      ans: String(q),
      kind: 'fakta',
      say: q === 0 ? `${c0} lebih kecil dari ${d}, jadi hasilnya 0. Tulis 0 di atas.` : `${c0} : ${d} = ${q}${c0 - prod ? ` sisa ${c0 - prod}` : ''}, karena ${d} × ${q} = ${prod}. Tulis ${q} di atas.`,
      check: (v) => {
        const x = num(v);
        if (q === 0) return 'nol';
        if (x * d > c0) return 'besar';
        if (c0 - x * d >= d) return 'kecil';
        return 'fakta';
      },
    });
    if (q > 0) {
      const rp = g.row();
      g.put(rp, 0, { v: '−', op: true });
      const pD = digitsOf(prod);
      pD.forEach((x, k) => g.cell(rp, pos + 1 - (pD.length - 1 - k), { ans: String(x), kind: 'fakta', say: `${d} × ${q} = ${prod}. Tulis ${prod} di bawah ${c0}.` }));
      g.line(rp, pos + 1 - (Math.max(pD.length, String(c0).length) - 1), pos + 1);
      remRow = g.row();
      if (rem > 0 || pos === L - 1) g.cell(remRow, pos + 1, { ans: String(rem), kind: 'kurang', say: `${c0} − ${prod} = ${rem}.` });
    }
    if (pos === L - 1) break;
    pos++;
    const down = ds[pos];
    const before = rem;
    cur = rem * 10 + down;
    g.cell(remRow, pos + 1, {
      ans: String(down),
      kind: 'turun',
      say: `Turunkan angka berikutnya, ${down}${before ? `, ke samping ${before}. Sekarang ${cur}` : `. Sekarang ${cur}`}.`,
    });
  }
  const Q = Math.floor(n / d);
  return {
    key,
    prompt: `${n} : ${d}`,
    layout: 'grid',
    cols: L + 1,
    rows: g.rows,
    cells: g.cells,
    result: rem ? `${Q} sisa ${rem}` : String(Q),
    done: `${n} : ${d} = ${Q}${rem ? ` sisa ${rem}` : ''}.`,
  };
}

/* ---------- Faktor, kelipatan, prima ---------- */

export function faktorWork(n: number): Work {
  const pairs = factorsOf(n).filter((i) => i * i <= n);
  const rows: (Slot | null)[][] = [];
  const cells: WorkCell[] = [];
  for (const i of pairs) {
    cells.push({ ans: String(n / i), kind: 'fakta', say: `${i} × ${n / i} = ${n}, jadi ${i} dan ${n / i} pasangan faktor ${n}.` });
    rows.push([{ v: `${n} = ${i} ×` }, { c: cells.length - 1 }]);
  }
  const all = factorsOf(n);
  cells.push({
    ans: String(all.length),
    kind: 'hitung',
    free: true,
    say: `Faktor ${n}: ${all.join(', ')}. Semuanya ada ${all.length}.`,
  });
  rows.push([{ v: `Banyak faktor ${n} =` }, { c: cells.length - 1 }]);
  return { key: '#faktor', prompt: `Faktor ${n}`, text: `Lengkapi pasangan faktor ${n}.`, layout: 'line', rows, cells, result: all.join(', '), done: `Faktor ${n}: ${all.join(', ')}.` };
}

export function kelipatanWork(m: number, k: number): Work {
  const cells: WorkCell[] = [3, 4, 5].map((i) => ({ ans: String(m * i), kind: 'fakta' as ErrKind, say: `Loncat ${m} lagi: ${m * (i - 1)} + ${m} = ${m * i}.` }));
  cells.push({ ans: String(m * k), kind: 'fakta', say: `Kelipatan ke-${k} dari ${m} = ${k} × ${m} = ${m * k}.` });
  return {
    key: '#kelipatan',
    prompt: `Kelipatan ${m}`,
    text: `Lanjutkan kelipatan ${m}.`,
    layout: 'line',
    rows: [
      [{ v: `${m}, ${m * 2},` }, { c: 0 }, { v: ',' }, { c: 1 }, { v: ',' }, { c: 2 }, { v: ', …' }],
      [{ v: `Kelipatan ke-${k} dari ${m} =` }, { c: 3 }],
    ],
    cells,
    result: String(m * k),
    done: `Kelipatan ${m}: ${m}, ${m * 2}, ${m * 3}, ${m * 4}, ${m * 5}, … dan yang ke-${k} adalah ${m * k}.`,
  };
}

export function primaWork(n: number): Work {
  const p = smallestFactor(n);
  const prime = p === n;
  return {
    key: '#prima',
    prompt: `Faktor terkecil ${n}`,
    text: `Bilangan terkecil (selain 1) yang bisa membagi ${n} habis. Kalau tidak ada selain ${n} sendiri, berarti ${n} bilangan prima.`,
    layout: 'line',
    rows: [[{ v: `Faktor terkecil (selain 1) dari ${n} =` }, { c: 0 }]],
    cells: [
      {
        ans: String(p),
        kind: 'fakta',
        free: true,
        say: prime ? `${n} tidak habis dibagi 2, 3, 5, 7, … jadi faktornya hanya 1 dan ${n}: bilangan prima.` : `${n} : ${p} = ${n / p}. Coba urut 2, 3, 5, 7: yang pertama membagi habis adalah ${p}.`,
        check: (v) => {
          const x = num(v);
          if (x === 1) return 'prima';
          if (x > 1 && n % x === 0) return 'urut';
          return 'fakta';
        },
      },
    ],
    result: String(p),
    done: prime ? `${n} bilangan prima: faktornya hanya 1 dan ${n}.` : `${n} bukan bilangan prima, karena ${n} = ${p} × ${n / p}.`,
  };
}

/** Pohon faktor dengan cara "bagi terus dengan prima terkecil". */
export function pohonWork(n: number): Work {
  const ps = primeFactors(n);
  const rows: (Slot | null)[][] = [];
  const cells: WorkCell[] = [];
  let cur = n;
  for (let i = 0; i < ps.length - 1; i++) {
    const p = ps[i];
    const rest = cur / p;
    const c = cur;
    const start = cells.length;
    cells.push({
      ans: String(p),
      kind: 'fakta',
      say: `${c} habis dibagi ${p}, dan ${p} adalah prima terkecil yang bisa membaginya.`,
      check: (v) => {
        const x = num(v);
        if (!(x > 1) || c % x !== 0) return 'fakta';
        if (!isPrime(x)) return 'prima';
        return 'urut';
      },
    });
    cells.push({ ans: String(rest), kind: 'fakta', say: `${c} : ${p} = ${rest}.` });
    rows.push([{ v: `${c} =`, show: start }, { c: start }, { v: '×' }, { c: start + 1 }]);
    cur = rest;
  }
  const result = ps.join(' × ');
  return {
    key: '#pohon',
    prompt: `Pohon faktor ${n}`,
    text: `Bagi terus dengan bilangan prima terkecil sampai sisanya prima.`,
    layout: 'line',
    rows,
    cells,
    result,
    done: `Faktorisasi prima: ${n} = ${result}.`,
  };
}

/* ---------- FPB, KPK, soal cerita ---------- */

const fpbCheck = (a: number, b: number) => (v: string): ErrKind | null => {
  const x = num(v);
  const g = gcd(a, b);
  if (x === lcm(a, b) && x !== g) return 'tukar';
  if (a % x === 0 && b % x === 0 && x < g) return 'faktor';
  return 'lain';
};
const kpkCheck = (a: number, b: number) => (v: string): ErrKind | null => {
  const x = num(v);
  const l = lcm(a, b);
  if (x === gcd(a, b) && x !== l) return 'tukar';
  if (x % a === 0 && x % b === 0 && x > l) return 'kali';
  return 'lain';
};

const listUpTo = (m: number, upTo: number) => Array.from({ length: Math.floor(upTo / m) }, (_, i) => m * (i + 1));

export function fpbWork(a: number, b: number): Work {
  const g = gcd(a, b);
  const common = factorsOf(a).filter((x) => b % x === 0);
  return {
    key: '#fpb',
    prompt: `FPB ${a} dan ${b}`,
    layout: 'line',
    rows: [[{ v: `FPB dari ${a} dan ${b} =` }, { c: 0 }]],
    cells: [{ ans: String(g), kind: 'lain', free: true, say: `Faktor ${a}: ${factorsOf(a).join(', ')}. Faktor ${b}: ${factorsOf(b).join(', ')}. Yang sama: ${common.join(', ')}. Terbesar: ${g}.`, check: fpbCheck(a, b) }],
    result: String(g),
    done: `FPB ${a} dan ${b} = ${g}.`,
  };
}

export function kpkWork(a: number, b: number): Work {
  const l = lcm(a, b);
  return {
    key: '#kpk',
    prompt: `KPK ${a} dan ${b}`,
    layout: 'line',
    rows: [[{ v: `KPK dari ${a} dan ${b} =` }, { c: 0 }]],
    cells: [{ ans: String(l), kind: 'lain', free: true, say: `Kelipatan ${a}: ${listUpTo(a, l).join(', ')}. Kelipatan ${b}: ${listUpTo(b, l).join(', ')}. Yang sama paling kecil: ${l}.`, check: kpkCheck(a, b) }],
    result: String(l),
    done: `KPK ${a} dan ${b} = ${l}.`,
  };
}

const NAMES = ['Dika', 'Sari', 'Bima', 'Nadia', 'Raka', 'Tia'];

export interface Story {
  text: string;
  type: 'kpk' | 'fpb';
  a: number;
  b: number;
}

export function storyOf(type: 'kpk' | 'fpb', a: number, b: number, t: number, rng: Rng): Story {
  const [n1, n2] = [pick(NAMES, rng), pick(NAMES.slice(3), rng)];
  const KPK = [
    `Lampu merah berkedip setiap ${a} detik dan lampu biru setiap ${b} detik. Sekarang keduanya berkedip bersamaan. Berapa detik lagi keduanya berkedip bersamaan lagi?`,
    `${n1} berenang setiap ${a} hari, ${n2} setiap ${b} hari. Hari ini mereka berenang bersama. Berapa hari lagi mereka berenang bersama lagi?`,
    `Bus Merah berangkat setiap ${a} menit, Bus Hijau setiap ${b} menit. Pukul 07.00 keduanya berangkat bersamaan. Berapa menit kemudian keduanya berangkat bersamaan lagi?`,
  ];
  const FPB = [
    `Ada ${a} pensil dan ${b} buku tulis. Semuanya dibagikan ke beberapa anak sama banyak, tanpa sisa. Paling banyak berapa anak yang bisa menerima?`,
    `Bu Guru punya ${a} kue cokelat dan ${b} kue keju. Kue dimasukkan ke kotak-kotak dengan isi sama, tanpa sisa. Paling banyak berapa kotak yang bisa dibuat?`,
    `Ada ${a} kelereng merah dan ${b} kelereng biru dimasukkan ke kantong-kantong dengan isi sama, tanpa sisa. Paling banyak berapa kantong?`,
  ];
  return { type, a, b, text: (type === 'kpk' ? KPK : FPB)[t % 3] };
}

export function ceritaWork(s: Story): Work {
  const ans = s.type === 'kpk' ? lcm(s.a, s.b) : gcd(s.a, s.b);
  const other = s.type === 'kpk' ? gcd(s.a, s.b) : lcm(s.a, s.b);
  const base = s.type === 'kpk' ? kpkWork(s.a, s.b).cells[0].say : fpbWork(s.a, s.b).cells[0].say;
  const key = s.type === 'kpk' ? 'Kata kunci "bersamaan lagi" → cari KPK.' : 'Kata kunci "sama banyak, paling banyak" → cari FPB.';
  return {
    key: '#cerita',
    prompt: 'Soal cerita',
    text: s.text,
    layout: 'line',
    rows: [[{ v: 'Jawab:' }, { c: 0 }]],
    cells: [
      {
        ans: String(ans),
        kind: 'lain',
        free: true,
        say: `${key} ${base}`,
        check: (v) => {
          const x = num(v);
          if (x === other && other !== ans) return 'tukar';
          if (s.type === 'kpk') return kpkCheck(s.a, s.b)(v);
          return fpbCheck(s.a, s.b)(v);
        },
      },
    ],
    result: String(ans),
    done: `${key} Jawabannya ${ans}.`,
  };
}

/* ---------- Pemilihan angka acak ---------- */

const FAKTOR_N = [12, 16, 18, 20, 24, 28, 30, 32, 36, 40, 42, 45, 48];
const PRIMES = [11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const TRICKY = [21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91, 93];
const POHON_N = [12, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 50, 54, 56, 60, 63, 72, 75, 80, 84, 90, 96, 100];

export function fpbPair(rng: Rng): [number, number] {
  for (;;) {
    const g = ri(rng, 2, 9);
    const x = ri(rng, 1, 6);
    const y = ri(rng, 2, 7);
    if (x !== y && gcd(x, y) === 1 && g * x <= 60 && g * y <= 60) return rng() < 0.5 ? [g * x, g * y] : [g * y, g * x];
  }
}

export function kpkPair(rng: Rng): [number, number] {
  for (;;) {
    const a = ri(rng, 2, 12);
    const b = ri(rng, 2, 15);
    if (a === b || a % b === 0 || b % a === 0) continue;
    const l = lcm(a, b);
    if (l > 72) continue;
    // Sebagian besar soal punya faktor bersama, supaya KPK ≠ hasil kali (kesalahan paling umum).
    if (gcd(a, b) === 1 && rng() < 0.6) continue;
    return [a, b];
  }
}

/** Porogapit: bilangan `len` angka dibagi d (3–9), hasil minimal 2 angka. */
export function porogapitNumbers(len: number, rng: Rng, opts: { remainder?: boolean; zero?: boolean } = {}): [number, number] {
  for (let guard = 0; ; guard++) {
    const d = ri(rng, 3, 9);
    const lo = 10 ** (len - 1);
    const hi = 10 ** len - 1;
    let n = ri(rng, lo, hi);
    if (!opts.remainder) n -= n % d;
    if (n < lo) continue;
    const q = Math.floor(n / d);
    if (q < 10) continue;
    if (len === 2 && Math.floor(n / 10) < d) continue;
    const hasZero = String(q).includes('0');
    if (opts.zero !== undefined && hasZero !== opts.zero && guard < 200) continue;
    return [n, d];
  }
}

export const SKILLS: SkillDef[] = [
  { id: '#sisa', name: 'Pembagian bersisa', fluentMs: 12_000, testMs: 25_000 },
  { id: '#k21', name: 'Perkalian bersusun 2 angka × 1 angka', fluentMs: 30_000, testMs: 60_000 },
  { id: '#k22', name: 'Perkalian bersusun 2 angka × 2 angka', fluentMs: 90_000, testMs: 150_000 },
  { id: '#p21', name: 'Porogapit 2 angka : 1 angka', fluentMs: 40_000, testMs: 75_000 },
  { id: '#p31', name: 'Porogapit 3 angka : 1 angka', fluentMs: 60_000, testMs: 120_000 },
  { id: '#p41', name: 'Porogapit 4 angka : 1 angka', fluentMs: 90_000, testMs: 150_000 },
  { id: '#faktor', name: 'Faktor dan pasangan faktor', fluentMs: 45_000, testMs: 90_000 },
  { id: '#kelipatan', name: 'Kelipatan', fluentMs: 25_000, testMs: 50_000 },
  { id: '#prima', name: 'Bilangan prima', fluentMs: 12_000, testMs: 25_000 },
  { id: '#pohon', name: 'Pohon faktor (faktorisasi prima)', fluentMs: 45_000, testMs: 90_000 },
  { id: '#fpb', name: 'FPB', fluentMs: 25_000, testMs: 50_000 },
  { id: '#kpk', name: 'KPK', fluentMs: 25_000, testMs: 50_000 },
  { id: '#cerita', name: 'Soal cerita KPK & FPB', fluentMs: 40_000, testMs: 80_000 },
];

/** Buat satu soal acak untuk sebuah keterampilan. */
export function makeWork(key: FactId, rng: Rng): Work {
  switch (key) {
    case '#sisa': {
      const d = ri(rng, 3, 9);
      return sisaWork(d * ri(rng, 2, 9) + ri(rng, 1, d - 1), d);
    }
    case '#k21': {
      for (;;) {
        const a = ri(rng, 12, 98);
        const m = ri(rng, 3, 9);
        // Sebagian besar soal memakai simpanan.
        if ((a % 10) * m >= 10 || rng() < 0.15) return kali1Work(a, m);
      }
    }
    case '#k22': {
      let b = ri(rng, 12, 98);
      if (b % 10 === 0) b += ri(rng, 1, 9) - (b === 90 ? 10 : 0);
      return kali2Work(ri(rng, 12, 98), b);
    }
    case '#p21':
      return porogapitWork(...porogapitNumbers(2, rng), '#p21');
    case '#p31':
      return porogapitWork(...porogapitNumbers(3, rng, { remainder: rng() < 0.5, zero: rng() < 0.25 }), '#p31');
    case '#p41':
      return porogapitWork(...porogapitNumbers(4, rng, { remainder: rng() < 0.4, zero: rng() < 0.5 }), '#p41');
    case '#faktor':
      return faktorWork(pick(FAKTOR_N, rng));
    case '#kelipatan':
      return kelipatanWork(ri(rng, 3, 12), ri(rng, 6, 10));
    case '#prima':
      return primaWork(rng() < 0.5 ? pick(PRIMES, rng) : pick(TRICKY, rng));
    case '#pohon':
      return pohonWork(pick(POHON_N, rng));
    case '#fpb':
      return fpbWork(...fpbPair(rng));
    case '#kpk':
      return kpkWork(...kpkPair(rng));
    case '#cerita': {
      const type = rng() < 0.5 ? 'kpk' : 'fpb';
      const [a, b] = type === 'kpk' ? kpkPair(rng) : fpbPair(rng);
      return ceritaWork(storyOf(type, a, b, ri(rng, 0, 2), rng));
    }
    default:
      throw new Error(`Keterampilan tidak dikenal: ${key}`);
  }
}

/** Bangun ulang soal contoh dari data polos (dipakai visual jurus; rencana sesi tidak menyimpan fungsi). */
export function exampleWork(key: FactId, args: number[]): Work {
  const [a, b] = args;
  switch (key) {
    case '#sisa':
      return sisaWork(a, b);
    case '#k21':
      return kali1Work(a, b);
    case '#k22':
      return kali2Work(a, b);
    case '#p21':
    case '#p31':
    case '#p41':
      return porogapitWork(a, b, key);
    case '#faktor':
      return faktorWork(a);
    case '#kelipatan':
      return kelipatanWork(a, b);
    case '#prima':
      return primaWork(a);
    case '#pohon':
      return pohonWork(a);
    case '#fpb':
      return fpbWork(a, b);
    case '#kpk':
      return kpkWork(a, b);
    default:
      throw new Error(`Contoh tidak dikenal: ${key}`);
  }
}
