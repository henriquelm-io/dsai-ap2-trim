import type { Commission } from '../hooks/useCommissions';

// Comissões como a API as devolve, para os testes das comissões (SPEC/2026-11-28-painel-comissoes.md).

export function makeCommission(id: string, extra: Partial<Commission> = {}): Commission {
  return {
    id,
    barber_id: 'b1',
    transaction_id: `t-${id}`,
    amount: '25.00',
    is_paid: false,
    created_at: '2026-11-20T15:00:00Z',
    paid_at: null,
    ...extra,
  };
}

export const paid = (commission: Commission, paid_at = '2026-11-28T18:00:00Z'): Commission => ({
  ...commission,
  is_paid: true,
  paid_at,
});
