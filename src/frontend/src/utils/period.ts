import { formatIsoDate } from './shopDate';

// Período "De"/"Até" das listas do painel, em "AAAA-MM-DD" e com as pontas inclusivas. Vazio não
// filtra. Usado pelas despesas (SPEC/2026-11-26-painel-despesas.md) e pelas comissões
// (SPEC/2026-11-28-painel-comissoes.md).

export type Period = { start: string; end: string };

export const NO_PERIOD: Period = { start: '', end: '' };

export const INVERTED_PERIOD = 'A data inicial não pode ser depois da data final.';

/** As duas pontas preenchidas, com o início depois do fim. */
export const isInverted = ({ start, end }: Period): boolean => !!start && !!end && start > end;

/** O dia "AAAA-MM-DD" está dentro do período (pontas inclusivas). */
export const inPeriod = (day: string, { start, end }: Period): boolean =>
  (!start || day >= start) && (!end || day <= end);

/** "de 01/11/2026 a 30/11/2026", "a partir de 01/11/2026", "até 30/11/2026" ou "em todo o período". */
export function periodLabel({ start, end }: Period): string {
  if (start && end) return `de ${formatIsoDate(start)} a ${formatIsoDate(end)}`;
  if (start) return `a partir de ${formatIsoDate(start)}`;
  if (end) return `até ${formatIsoDate(end)}`;
  return 'em todo o período';
}
