import type { ReactNode } from 'react';
import shared from '../pages/AdminShared.module.css';
import type { Period } from '../utils/period';

// Filtro "De" e "Até" das listas do painel, com outros filtros ao lado (`children`). Usado pelas
// despesas (SPEC/2026-11-26-painel-despesas.md) e pelas comissões (SPEC/2026-11-28-painel-comissoes.md).

type Props = {
  period: Period;
  onPeriod: (period: Period) => void;
  children?: ReactNode;
};

const PeriodFilter = ({ period, onPeriod, children }: Props) => (
  <div className={shared.filters}>
    <label>
      De{' '}
      <input type="date" value={period.start} onChange={(e) => onPeriod({ ...period, start: e.target.value })} />
    </label>
    <label>
      Até{' '}
      <input type="date" value={period.end} onChange={(e) => onPeriod({ ...period, end: e.target.value })} />
    </label>
    {children}
  </div>
);

export default PeriodFilter;
