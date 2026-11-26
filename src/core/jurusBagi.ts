/** Jurus program Pembagian (kelas 4–6). Setiap jurus punya langkah interaktif (anak mengetik sendiri). */
import type { FactId } from './types';
import type { Jurus, JurusStep } from './jurus';
import { hintForFact as hintKali, jurusForFact as jurusKali } from './jurus';
import { fid, isSkill, opOf, parseFact } from './facts';
import { exampleWork } from './programs/bagiWork';

const eq = (say: string, ...lines: string[]): JurusStep => ({ say, vis: { t: 'eq', lines } });
const ask = (say: string, q: string, ans: number | string): JurusStep => ({ say, vis: { t: 'ask', q, ans: String(ans) } });

export const jurusKel110 = (): Jurus => ({
  id: 'kel110',
  title: 'Jurus Keluarga Perkalian',
  steps: [
    { say: 'Pembagian itu perkalian yang dibalik. Ini satu keluarga: 7, 8, dan 56.', vis: { t: 'fam', a: 7, b: 8 } },
    eq('Kalau tahu 7 × 8 = 56, kamu langsung tahu dua pembagian sekaligus.', '7 × 8 = 56', '56 : 8 = 7', '56 : 7 = 8'),
    eq('Bagi 1, angkanya tetap. Bagi 10, copot satu nol di belakang.', '9 : 1 = 9', '70 : 10 = 7'),
    ask('Sekarang kamu. Ketik jawabannya.', '40 : 10 =', 4),
  ],
});

export const jurusBagi25 = (): Jurus => ({
  id: 'bagi25',
  title: 'Jurus Setengah & Jurus Lima',
  steps: [
    { say: 'Bagi 2 artinya dibagi jadi dua kelompok sama besar. 14 jadi 7 dan 7.', vis: { t: 'dots', rows: 2, cols: 7, splitRows: 1, caption: '14 : 2 = 7' } },
    ask('Coba: berapa setengah dari 18?', '18 : 2 =', 9),
    eq('Bagi 5? Kali 2 dulu, lalu copot nol di belakang.', '35 : 5', '35 × 2 = 70', '70 → 7'),
    ask('Coba sendiri: 45 kali 2 berapa, lalu copot nol.', '45 : 5 =', 9),
  ],
});

export const jurusBagi9 = (): Jurus => ({
  id: 'bagi9',
  title: 'Jurus Puluhan Tambah Satu',
  steps: [
    eq('Bagi 9: lihat angka puluhannya, lalu tambah 1.', '63 : 9', 'puluhannya 6', '6 + 1 = 7'),
    eq('Cek dengan keluarganya: 9 × 7 = 63. Benar!', '9 × 7 = 63', '63 : 9 = 7'),
    ask('Coba: puluhan dari 54, tambah 1.', '54 : 9 =', 6),
  ],
});

export const jurusKeluarga = (): Jurus => ({
  id: 'keluarga',
  title: 'Satu Keluarga, Tiga Soal',
  steps: [
    { say: 'Keluarga 56: 7 dan 8. Tutup salah satu, kamu tetap tahu jawabannya.', vis: { t: 'fam', a: 7, b: 8, hide: 'b' } },
    eq('56 : 7 artinya: 7 kali berapa sama dengan 56? Jawabannya 8.', '7 × ? = 56', '56 : 7 = 8'),
    ask('Sekarang tutup yang lain.', '56 : 8 =', 7),
  ],
});

/** Jurus untuk satu fakta pembagian: ingat keluarga perkaliannya. */
function jurusFakta(f: FactId): Jurus {
  const [p, d] = parseFact(f);
  const q = p / d;
  return {
    id: `fam${fid(d, q)}`,
    title: `Keluarga ${Math.min(d, q)} × ${Math.max(d, q)}`,
    steps: [
      { say: `${p} : ${d} artinya: ${d} kali berapa sama dengan ${p}?`, vis: { t: 'fam', a: d, b: q, hide: 'b' } },
      eq(`Ingat jurus perkaliannya. ${hintKali(fid(d, q))}`, `${d} × ${q} = ${p}`),
      ask(`Jadi ${p} dibagi ${d}?`, `${p} : ${d} =`, q),
    ],
  };
}

/** Jurus contoh lembar kerja: langkah demi langkah, dengan satu langkah diketik anak. */
function workJurus(id: string, title: string, intro: string, key: string, args: number[], tapKind: string): Jurus {
  const w = exampleWork(key, args);
  const groups: { say: string; upto: number; kinds: string[] }[] = [];
  w.cells.forEach((c, i) => {
    const last = groups[groups.length - 1];
    if (last && last.say === c.say) {
      last.upto = i + 1;
      last.kinds.push(c.kind);
    } else groups.push({ say: c.say, upto: i + 1, kinds: [c.kind] });
  });
  let tapIdx = groups.findIndex((g) => g.kinds.includes(tapKind as never));
  if (tapIdx < 0) tapIdx = groups.length - 1;
  const steps: JurusStep[] = [{ say: intro, vis: { t: 'work', key, args, upto: 0 } }];
  groups.forEach((g, i) => {
    const prev = i === 0 ? 0 : groups[i - 1].upto;
    if (i === tapIdx) {
      // Anak mengisi sendiri kotak pertama di langkah ini.
      steps.push({ say: `Giliranmu: ${g.say}`, vis: { t: 'work', key, args, upto: prev, tap: true } });
      if (g.upto > prev + 1) steps.push({ say: g.say, vis: { t: 'work', key, args, upto: g.upto } });
    } else steps.push({ say: g.say, vis: { t: 'work', key, args, upto: g.upto } });
  });
  steps.push({ say: w.done, vis: { t: 'work', key, args, upto: w.cells.length } });
  return { id, title, steps };
}

export const jurusSisa = (): Jurus => ({
  id: 'sisa',
  title: 'Jurus Sisa',
  steps: [
    { say: '23 kelereng dibagi ke 5 anak. Tiap anak dapat 4, masih ada yang tersisa.', vis: { t: 'dots', rows: 5, cols: 4, caption: '5 × 4 = 20' } },
    eq('Cari perkalian 5 yang paling dekat dengan 23 tanpa lewat: 5 × 4 = 20. Sisanya 23 − 20 = 3.', '23 : 5 = 4 sisa 3', 'cek: 5 × 4 + 3 = 23'),
    eq('Sisa selalu lebih kecil dari pembagi. Kalau sisanya 5 atau lebih, hasilnya masih bisa ditambah.', 'sisa < 5'),
    ask('Coba: 17 dibagi 5. 5 × 3 = 15. Sisanya?', '17 : 5 = 3 sisa', 2),
  ],
});

export const jurusK21 = () => workJurus('k21', 'Perkalian Bersusun Pendek', 'Kalikan mulai dari satuan, ke kiri. Puluhan dari hasilnya disimpan di atas.', '#k21', [47, 6], 'simpan');
export const jurusK22 = () => workJurus('k22', 'Perkalian Bersusun Panjang', 'Dua baris: kalikan dengan satuan dulu, lalu dengan puluhan, lalu jumlahkan.', '#k22', [34, 26], 'nilai');
export const jurusP21 = () => workJurus('p21', 'Jurus Porogapit', 'Porogapit: bagi, kali, kurang, turunkan. Ulangi sampai angka habis.', '#p21', [72, 4], 'turun');
export const jurusP31 = () => workJurus('p31', 'Porogapit 3 Angka', 'Sama seperti tadi: bagi, kali, kurang, turunkan. Kalau angka di depan lebih kecil dari pembagi, ambil dua angka.', '#p31', [745, 3], 'turun');
export const jurusP41 = () => workJurus('p41', 'Porogapit dengan Nol', 'Hati-hati: kalau setelah diturunkan angkanya lebih kecil dari pembagi, tulis 0 di hasil.', '#p41', [2418, 6], 'nol');

export const jurusFaktor = (): Jurus => ({
  id: 'faktor',
  title: 'Jurus Pasangan Faktor',
  steps: [
    eq('Faktor 24 adalah bilangan yang membagi 24 habis. Cari berpasangan, seperti keluarga perkalian.', '1 × 24', '2 × 12', '3 × 8', '4 × 6'),
    ask('Lengkapi pasangannya.', '24 = 3 ×', 8),
    eq('Tulis semuanya urut. Faktor 24 ada 8.', '1, 2, 3, 4, 6, 8, 12, 24'),
  ],
});

export const jurusKelipatan = (): Jurus => ({
  id: 'kelipatan',
  title: 'Jurus Loncat',
  steps: [
    eq('Kelipatan 6 = hasil loncat 6 terus, mulai dari 6.', '6, 12, 18, 24, 30, …'),
    eq('Kelipatan ke-7 dari 6? Tidak perlu loncat satu per satu: 7 × 6 = 42.', 'kelipatan ke-7 = 7 × 6 = 42'),
    ask('Coba: kelipatan ke-8 dari 5.', 'kelipatan ke-8 dari 5 =', 40),
  ],
});

export const jurusPrima = (): Jurus => {
  const tree = workJurus('pohon', 'Pohon Faktor', 'Pohon faktor: bagi terus dengan bilangan prima terkecil, sampai sisanya prima.', '#pohon', [36], 'fakta');
  return {
    id: 'prima',
    title: 'Bilangan Prima & Pohon Faktor',
    steps: [
      eq('Bilangan prima hanya punya dua faktor: 1 dan dirinya sendiri.', '2, 3, 5, 7, 11, 13, 17, 19, …'),
      eq('21 bukan prima karena 21 = 3 × 7. Angka 1 juga bukan prima.', '21 = 3 × 7'),
      ask('Cari faktor terkecil (selain 1) dari 15.', 'faktor terkecil 15 =', 3),
      ...tree.steps,
    ],
  };
};

export const jurusFpb = (): Jurus => ({
  id: 'fpb',
  title: 'Jurus FPB',
  steps: [
    eq('FPB = Faktor Persekutuan terBesar. Tulis faktor kedua bilangan.', 'Faktor 12: 1, 2, 3, 4, 6, 12', 'Faktor 18: 1, 2, 3, 6, 9, 18'),
    eq('Cari yang sama: 1, 2, 3, 6. Ambil yang paling besar: 6.', 'FPB 12 dan 18 = 6'),
    eq('Cek: FPB tidak pernah lebih besar dari bilangan terkecil.', '6 ≤ 12'),
    ask('Coba: faktor 8 dan 12 yang sama paling besar.', 'FPB 8 dan 12 =', 4),
  ],
});

export const jurusKpk = (): Jurus => ({
  id: 'kpk',
  title: 'Jurus KPK',
  steps: [
    eq('KPK = Kelipatan Persekutuan terKecil. Loncat dengan kedua bilangan.', 'Kelipatan 4: 4, 8, 12, 16, 20, 24', 'Kelipatan 6: 6, 12, 18, 24'),
    eq('Yang pertama sama adalah 12. Itu KPK-nya.', 'KPK 4 dan 6 = 12'),
    eq('Hati-hati: 4 × 6 = 24 juga kelipatan bersama, tapi bukan yang terkecil.', '24 ✗   12 ✓'),
    ask('Coba: loncat 6 dan loncat 9.', 'KPK 6 dan 9 =', 18),
  ],
});

export const jurusCerita = (): Jurus => ({
  id: 'cerita',
  title: 'KPK atau FPB?',
  steps: [
    eq('"Bersamaan lagi", "serentak lagi" → mencari waktu yang sama berikutnya → KPK.', 'bersamaan lagi → KPK'),
    eq('"Dibagi sama banyak", "paling banyak berapa kelompok" → membagi habis → FPB.', 'sama banyak, paling banyak → FPB'),
    ask('Lampu A berkedip tiap 4 detik, lampu B tiap 6 detik. Bersamaan lagi setelah berapa detik?', 'detik ke-', 12),
  ],
});

const SKILL_JURUS: Record<string, () => Jurus> = {
  '#sisa': jurusSisa,
  '#k21': jurusK21,
  '#k22': jurusK22,
  '#p21': jurusP21,
  '#p31': jurusP31,
  '#p41': jurusP41,
  '#faktor': jurusFaktor,
  '#kelipatan': jurusKelipatan,
  '#prima': jurusPrima,
  '#pohon': jurusPrima,
  '#fpb': jurusFpb,
  '#kpk': jurusKpk,
  '#cerita': jurusCerita,
};

const SKILL_HINT: Record<string, string> = {
  '#sisa': 'Cari perkalian terdekat tanpa lewat; sisanya harus lebih kecil dari pembagi.',
  '#k21': 'Kalikan dari satuan. Puluhan hasilnya disimpan di atas, lalu ditambahkan.',
  '#k22': 'Baris 1 kali satuan, baris 2 kali puluhan (mulai dengan 0), lalu jumlahkan.',
  '#p21': 'Bagi, kali, kurang, turunkan.',
  '#p31': 'Bagi, kali, kurang, turunkan. Ulangi sampai angka habis.',
  '#p41': 'Kalau angkanya lebih kecil dari pembagi, tulis 0 di hasil lalu turunkan lagi.',
  '#faktor': 'Cari pasangan perkalian yang hasilnya bilangan itu.',
  '#kelipatan': 'Kelipatan = loncat terus. Kelipatan ke-n = n × bilangannya.',
  '#prima': 'Coba bagi dengan 2, 3, 5, 7. Kalau tidak ada yang habis, berarti prima.',
  '#pohon': 'Bagi terus dengan prima terkecil: 2, 3, 5, 7.',
  '#fpb': 'FPB: faktor yang sama, ambil yang terbesar.',
  '#kpk': 'KPK: kelipatan yang sama, ambil yang terkecil.',
  '#cerita': '"Bersamaan lagi" → KPK. "Sama banyak, paling banyak" → FPB.',
};

export function jurusBagiFor(f: FactId): Jurus {
  if (isSkill(f)) return (SKILL_JURUS[f] ?? jurusKel110)();
  if (opOf(f) === 'x') return jurusKali(f);
  return jurusFakta(f);
}

export function hintBagi(f: FactId): string {
  if (isSkill(f)) return SKILL_HINT[f] ?? '';
  if (opOf(f) === 'x') return hintKali(f);
  const [p, d] = parseFact(f);
  const q = p / d;
  if (d === 1) return 'Bagi 1, angkanya tetap.';
  if (d === 10) return 'Bagi 10, copot satu nol.';
  if (d === p) return 'Bilangan dibagi dirinya sendiri hasilnya 1.';
  if (d === 2) return `Setengah dari ${p}: ${q} + ${q} = ${p}.`;
  if (d === 5) return `${p} × 2 = ${p * 2}, copot nol → ${q}.`;
  if (d === 9) return `Puluhannya ${Math.floor(p / 10)}, tambah 1 → ${q}.`;
  return `Keluarga ${d} × ${q} = ${p}, jadi ${p} : ${d} = ${q}.`;
}
