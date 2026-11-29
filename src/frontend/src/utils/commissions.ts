import type { Commission } from '../hooks/useCommissions';
import { inPeriod, periodLabel, type Period } from './period';
import { formatPrice } from './serviceValidation';
import { shopToday } from './shopDate';

// Regras das comissões na tela (SPEC/2026-11-28-painel-comissoes.md): a API não filtra por data,
// então o período é aplicado aqui, pelo dia de `created_at` no fuso da barbearia. Os totais somam
// em centavos, para "0.10" + "0.20" dar 0,30 e não 0,30000000000000004.

/** Dia da comissão no fuso da barbearia ("AAAA-MM-DD"). */
export const commissionDay = (commission: Commission): string => shopToday(new Date(commission.created_at));

export const commissionsInPeriod = (commissions: Commission[], period: Period): Commission[] =>
  commissions.filter((c) => inPeriod(commissionDay(c), period));

const cents = (amount: string) => Math.round(Number(amount) * 100);

export type CommissionTotals = { pending: number; paid: number };

/** Totais pendente e pago, em reais. */
export function commissionTotals(commissions: Commission[]): CommissionTotals {
  let pending = 0;
  let paid = 0;
  for (const c of commissions) {
    if (c.is_paid) paid += cents(c.amount);
    else pending += cents(c.amount);
  }
  return { pending: pending / 100, paid: paid / 100 };
}

export const pendingOf = (commissions: Commission[]): Commission[] => commissions.filter((c) => !c.is_paid);

/** "Pagar R$ 75,00 a João Silva, de 01/11/2026 a 30/11/2026 (3 comissões)?" */
export function payQuestion(barberName: string, period: Period, pending: Commission[]): string {
  const count = pending.length === 1 ? '1 comissão' : `${pending.length} comissões`;
  const total = formatPrice(commissionTotals(pending).pending);
  return `Pagar ${total} a ${barberName}, ${periodLabel(period)} (${count})?`;
}
