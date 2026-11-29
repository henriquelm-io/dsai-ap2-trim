import { describe, expect, it } from 'vitest';
import { inPeriod, isInverted, NO_PERIOD, periodLabel } from './period';

// SPEC/2026-11-28-painel-comissoes.md: período com as pontas inclusivas; vazio não filtra.

describe('period', () => {
  it('as pontas são inclusivas, e vazio não filtra', () => {
    const nov = { start: '2026-11-01', end: '2026-11-30' };
    expect(inPeriod('2026-11-01', nov)).toBe(true);
    expect(inPeriod('2026-11-30', nov)).toBe(true);
    expect(inPeriod('2026-10-31', nov)).toBe(false);
    expect(inPeriod('2026-12-01', nov)).toBe(false);
    expect(inPeriod('1999-01-01', NO_PERIOD)).toBe(true);
    expect(inPeriod('2026-10-31', { start: '', end: '2026-10-31' })).toBe(true);
  });

  it('invertido só com as duas pontas, e o início depois do fim', () => {
    expect(isInverted({ start: '2026-11-30', end: '2026-11-01' })).toBe(true);
    expect(isInverted({ start: '2026-11-01', end: '2026-11-01' })).toBe(false);
    expect(isInverted({ start: '2026-11-30', end: '' })).toBe(false);
  });

  it.each([
    [{ start: '2026-11-01', end: '2026-11-30' }, 'de 01/11/2026 a 30/11/2026'],
    [{ start: '2026-11-01', end: '' }, 'a partir de 01/11/2026'],
    [{ start: '', end: '2026-11-30' }, 'até 30/11/2026'],
    [NO_PERIOD, 'em todo o período'],
  ])('rótulo de %j', (period, label) => {
    expect(periodLabel(period)).toBe(label);
  });
});
