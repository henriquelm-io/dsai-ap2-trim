import { useState } from 'react';
import { useAdminBarbers } from '../../hooks/useAdminBarbers';
import { useBarberCommissions, usePendingSummary } from '../../hooks/useCommissions';
import shared from '../../pages/AdminShared.module.css';
import { commissionsInPeriod, commissionTotals, pendingOf } from '../../utils/commissions';
import { NO_PERIOD, type Period } from '../../utils/period';
import { formatPrice } from '../../utils/serviceValidation';
import LoadState, { ActionFeedback } from '../LoadState';
import CommissionsView from './CommissionsView';
import PayCommissionsForm from './PayCommissionsForm';
import PendingSummaryTable from './PendingSummaryTable';

// Comissões no Financeiro do admin (SPEC/2026-11-28-painel-comissoes.md): as pendentes por
// barbeiro, as comissões do barbeiro escolhido no período e o pagamento das pendentes do período.

const AdminCommissions = () => {
  const summary = usePendingSummary();
  const { barbers } = useAdminBarbers();
  const [barberId, setBarberId] = useState('');
  const [period, setPeriod] = useState<Period>(NO_PERIOD);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState('');
  const { pay, ...commissions } = useBarberCommissions(barberId);

  const barberName =
    barbers.find((b) => b.id === barberId)?.full_name ??
    summary.data.find((s) => s.barber_id === barberId)?.barber_name ??
    '';
  const pending = pendingOf(commissionsInPeriod(commissions.data, period));

  const select = (id: string) => {
    setBarberId(id);
    setPaying(false);
    setMessage('');
  };

  const changePeriod = (next: Period) => {
    setPeriod(next);
    setPaying(false);
  };

  const payPending = async (ids: string[]) => {
    const paid = await pay(ids);
    setPaying(false);
    setMessage(`Comissões pagas: ${formatPrice(commissionTotals(paid).paid)} a ${barberName}.`);
    summary.reload();
  };

  return (
    <section aria-label="Comissões">
      <div className={shared.sectionHeader}>
        <h3>Comissões</h3>
      </div>

      <h4>Pendentes por barbeiro</h4>
      <LoadState status={summary.status} loadError={summary.loadError} reload={summary.reload} loadingText="Carregando resumo...">
        <PendingSummaryTable summary={summary.data} onSelect={select} />
      </LoadState>

      <div className={shared.filters} style={{ marginTop: '1.5rem' }}>
        <label>
          Barbeiro{' '}
          <select value={barberId} onChange={(e) => select(e.target.value)}>
            <option value="">Escolha um barbeiro</option>
            {barbers.map((b) => (
              <option key={b.id} value={b.id}>{b.full_name}</option>
            ))}
          </select>
        </label>
      </div>

      <ActionFeedback message={message} error="" />

      {barberId ? (
        <CommissionsView
          commissions={commissions.data}
          status={commissions.status}
          loadError={commissions.loadError}
          reload={commissions.reload}
          period={period} onPeriod={changePeriod}>
          {paying ? (
            <PayCommissionsForm
              barberName={barberName}
              period={period}
              pending={pending}
              onPay={payPending}
              onCancel={() => setPaying(false)}
            />
          ) : (
            <p>
              <button type="button" className={shared.btnAction} onClick={() => { setMessage(''); setPaying(true); }}>
                Pagar comissões
              </button>
            </p>
          )}
        </CommissionsView>
      ) : (
        <p>Escolha um barbeiro para ver as comissões.</p>
      )}
    </section>
  );
};

export default AdminCommissions;
