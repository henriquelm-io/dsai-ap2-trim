import { describe, expect, it } from 'vitest';
import { makeCommission, paid } from '../testUtils/commissions';
import { commissionDay, commissionsInPeriod, commissionTotals, payQuestion, pendingOf } from './commissions';

// SPEC/2026-11-28-painel-comissoes.md: período pelo dia no fuso da barbearia e totais em centavos.

describe('commissions', () => {
  it('o dia é o de Brasília: 23:30 de Brasília (02:30 UTC do dia seguinte) conta no dia de Brasília', () => {
    const late = makeCommission('c1', { created_at: '2026-12-01T02:30:00Z' });
    expect(commissionDay(late)).toBe('2026-11-30');
    expect(commissionsInPeriod([late], { start: '2026-11-01', end: '2026-11-30' })).toEqual([late]);
    expect(commissionsInPeriod([late], { start: '2026-12-01', end: '' })).toEqual([]);
  });

  it('separa os totais pendente e pago, somando em centavos', () => {
    const list = [
      makeCommission('c1', { amount: '0.10' }),
      makeCommission('c2', { amount: '0.20' }),
      paid(makeCommission('c3', { amount: '12.35' })),
    ];
    expect(commissionTotals(list)).toEqual({ pending: 0.3, paid: 12.35 });
    expect(commissionTotals([])).toEqual({ pending: 0, paid: 0 });
    expect(pendingOf(list).map((c) => c.id)).toEqual(['c1', 'c2']);
  });

  it('a pergunta do pagamento mostra o valor, o barbeiro, o período e a quantidade', () => {
    const pending = [makeCommission('c1', { amount: '50.00' }), makeCommission('c2', { amount: '25.00' })];
    expect(payQuestion('João Silva', { start: '2026-11-01', end: '2026-11-30' }, pending)).toBe(
      'Pagar R$ 75,00 a João Silva, de 01/11/2026 a 30/11/2026 (2 comissões)?',
    );
    expect(payQuestion('Ana', { start: '', end: '' }, [pending[0]])).toBe(
      'Pagar R$ 50,00 a Ana, em todo o período (1 comissão)?',
    );
  });
});
