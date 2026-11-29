import type { Commission } from '../../hooks/useCommissions';
import { commissionTotals, payQuestion } from '../../utils/commissions';
import { periodLabel, type Period } from '../../utils/period';
import { formatPrice } from '../../utils/serviceValidation';
import AdminForm from '../AdminForm';

// Pagamento das comissões pendentes do período (SPEC/2026-11-28-painel-comissoes.md): mostra o que
// será pago e pede confirmação, com barbeiro, período e valor, antes de chamar a API.

type Props = {
  barberName: string;
  period: Period;
  /** As pendentes do período: são todas pagas juntas. */
  pending: Commission[];
  /** Grava o pagamento. O erro da API (400) aparece no formulário. */
  onPay: (ids: string[]) => Promise<unknown>;
  onCancel: () => void;
};

export const NOTHING_PENDING = 'Nenhuma comissão pendente no período.';

const PayCommissionsForm = ({ barberName, period, pending, onPay, onCancel }: Props) => (
  <AdminForm
    title={`Pagar comissões de ${barberName}`}
    submitLabel="Marcar como pagas"
    errorFallback="Não foi possível pagar as comissões."
    validate={() => (pending.length === 0 ? NOTHING_PENDING : null)}
    confirm={() => payQuestion(barberName, period, pending)}
    save={async () => {
      await onPay(pending.map((c) => c.id));
      return true;
    }}
    onCancel={onCancel}
  >
    <p style={{ gridColumn: '1 / -1', margin: 0 }}>
      {pending.length} pendente(s) {periodLabel(period)}: <strong>{formatPrice(commissionTotals(pending).pending)}</strong>
    </p>
  </AdminForm>
);

export default PayCommissionsForm;
