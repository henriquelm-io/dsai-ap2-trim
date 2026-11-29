import type { PendingSummary } from '../../hooks/useCommissions';
import shared from '../../pages/AdminShared.module.css';
import { formatPrice } from '../../utils/serviceValidation';

// Pendentes por barbeiro, na ordem da API (maior valor primeiro), com "Ver" para escolher o
// barbeiro (SPEC/2026-11-28-painel-comissoes.md).

type Props = {
  summary: PendingSummary[];
  onSelect: (barberId: string) => void;
};

const PendingSummaryTable = ({ summary, onSelect }: Props) =>
  summary.length === 0 ? (
    <p>Nenhuma comissão pendente.</p>
  ) : (
    <table className={shared.table} aria-label="Pendentes por barbeiro">
      <thead>
        <tr>
          <th>Barbeiro</th>
          <th>Comissões</th>
          <th>Pendente</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
        {summary.map((s) => (
          <tr key={s.barber_id} aria-label={s.barber_name}>
            <td>{s.barber_name}</td>
            <td>{s.pending_count}</td>
            <td>{formatPrice(s.pending_amount)}</td>
            <td>
              <button type="button" className={shared.btnIcon} onClick={() => onSelect(s.barber_id)}>
                Ver
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

export default PendingSummaryTable;
