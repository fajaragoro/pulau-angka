import { describe, expect, it } from 'vitest';
import { PROGRAMS } from './programs';
import { hintForFact, isInteractive, jurusX9 } from './jurus';

describe('layar Rahasia 100 → N', () => {
  it('setiap langkah (kecuali tabel awal) punya jurus "Lihat caranya"', () => {
    for (const P of Object.values(PROGRAMS)) {
      P.secret.slice(1).forEach((st, i) => {
        expect(st.jurus, `${P.id} langkah ${i + 1}`).toBeTypeOf('function');
        expect(st.jurus!().steps.length).toBeGreaterThan(1);
      });
    }
  });
});

describe('jurus jari ×9', () => {
  it('menjelaskan langkah demi langkah dengan jari bernomor dan anak ikut menekuk jarinya', () => {
    for (let n = 1; n <= 10; n++) {
      const j = jurusX9(n);
      expect(j.steps.length).toBeGreaterThanOrEqual(5);
      const tapStep = j.steps.find((s) => s.vis.t === 'fingers' && s.vis.tap);
      expect(tapStep && isInteractive(tapStep.vis)).toBe(true);
      for (const s of j.steps) if (s.vis.t === 'fingers') expect(s.vis.fold).toBeGreaterThanOrEqual(0), expect(s.vis.fold).toBeLessThanOrEqual(10);
      expect(j.steps.map((s) => s.say).join(' ')).toContain(`9 × ${n} = ${9 * n}`);
    }
    expect(jurusX9(4).steps[2].say).toContain('ada 3');
    expect(jurusX9(4).steps[3].say).toContain('ada 6');
    expect(hintForFact('4x9')).toBe('Tekuk jari nomor 4: kiri 3, kanan 6 → 36.');
  });
});
