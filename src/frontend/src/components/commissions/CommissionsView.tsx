import type { ReactNode } from 'react';
import type { LoadStatus } from '../../hooks/useApiResource';
import type { Commission } from '../../hooks/useCommissions';
import shared from '../../pages/AdminShared.module.css';
import { commissionsInPeriod, commissionTotals } from '../../utils/commissions';
import { INVERTED_PERIOD, isInverted, type Period } from '../../utils/period';
import { formatPrice } from '../../utils/serviceValidation';
import { formatShopDate } from '../../utils/shopDate';
import { StatusBadge } from '../AdminForm';
import LoadState from '../LoadState';
import PeriodFilter from '../PeriodFilter';
import styles from '../services/Services.module.css';

// Comissões de um barbeiro no período, com os totais pendente e pago (SPEC/2026-11-28-painel-comissoes.md).
// Comum ao Financeiro do admin e a "Minhas comissões" do barbeiro; as ações (o pagamento, só do
// admin) vêm em `children`, abaixo dos totais, e somem com o período invertido.

type Props = {
  commissions: Commission[];
  status: LoadStatus;
  loadError: string;
  reload: () => void;
  period: Period;
  onPeriod: (period: Period) => void;
  children?: ReactNode;
};

export const CommissionRow = ({ commission }: { commission: Commission }) => (
  <tr>
    <td>{formatShopDate(commission.created_at)}</td>
    <td>{formatPrice(commission.amount)}</td>
    <td>
      <StatusBadge active={commission.is_paid} label={commission.is_paid ? 'Paga' : 'Pendente'} />
    </td>
    <td>{commission.paid_at ? formatShopDate(commission.paid_at) : '—'}</td>
  </tr>
);

const CommissionsView = ({ commissions, status, loadError, reload, period, onPeriod, children }: Props) => {
  const visible = commissionsInPeriod(commissions, period);
  const totals = commissionTotals(visible);

  const content = isInverted(period) ? (
    <p className={styles.error} role="alert">{INVERTED_PERIOD}</p>
  ) : (
    <LoadState status={status} loadError={loadError} reload={reload} loadingText="Carregando comissões...">
      <div className={shared.totals}>
        <div className={shared.totalCard} role="group" aria-label="Pendente">
          Pendente <strong>{formatPrice(totals.pending)}</strong>
        </div>
        <div className={shared.totalCard} role="group" aria-label="Pago">
          Pago <strong>{formatPrice(totals.paid)}</strong>
        </div>
      </div>
      {children}
      {visible.length === 0 ? (
        <p>Nenhuma comissão no período.</p>
      ) : (
        <table className={shared.table} aria-label="Comissões">
          <thead>
            <tr>
              <th>Data</th>
              <th>Valor</th>
              <th>Situação</th>
              <th>Paga em</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <CommissionRow key={c.id} commission={c} />
            ))}
          </tbody>
        </table>
      )}
    </LoadState>
  );

  return (
    <>
      <PeriodFilter period={period} onPeriod={onPeriod} />
      {content}
    </>
  );
};

export default CommissionsView;
