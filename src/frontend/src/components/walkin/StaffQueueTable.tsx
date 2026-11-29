import { useState } from 'react';
import type { QueueBarber, StaffQueueItem } from '../../hooks/useWalkinQueue';
import shared from '../../pages/AdminShared.module.css';
import { formatShopTime } from '../../utils/shopDate';
import ConfirmButton from '../ConfirmButton';
import styles from '../services/Services.module.css';
import { EMPTY_QUEUE } from './LiveQueueList';

// A fila da equipe no painel (SPEC/2026-11-29-fila-walkin.md): cada linha atribui a um barbeiro
// e cancela com confirmação. `barbers` são os que quem está logado pode escolher: todos para o
// admin, só ele mesmo para o barbeiro.

export const CHOOSE_BARBER = 'Escolha um barbeiro.';

type Props = {
  items: StaffQueueItem[];
  barbers: QueueBarber[];
  /** Mensagem no lugar do "Atribuir barbeiro" quando não há barbeiro para escolher. */
  noBarbers: string;
  /** A linha com uma ação em andamento. */
  busyId: string | null;
  onAssign: (item: StaffQueueItem, barber: QueueBarber) => void;
  onCancel: (item: StaffQueueItem) => void;
};

type RowProps = Omit<Props, 'items' | 'busyId'> & { item: StaffQueueItem; busy: boolean };

/** O barbeiro pedido, se ele está entre os que podem ser escolhidos; ou o único que há. */
function initialBarber(item: StaffQueueItem, barbers: QueueBarber[]): string {
  if (barbers.some((b) => b.id === item.requested_barber_id)) return item.requested_barber_id as string;
  return barbers.length === 1 ? barbers[0].id : '';
}

const QueueRow = ({ item, barbers, noBarbers, busy, onAssign, onCancel }: RowProps) => {
  const [barberId, setBarberId] = useState(() => initialBarber(item, barbers));
  const [problem, setProblem] = useState('');

  const assign = () => {
    const barber = barbers.find((b) => b.id === barberId);
    if (!barber) {
      setProblem(CHOOSE_BARBER);
      return;
    }
    setProblem('');
    onAssign(item, barber);
  };

  return (
    <tr aria-label={item.customer_name}>
      <td>{item.position}º</td>
      <td style={{ color: '#fff', fontWeight: 500 }}>{item.customer_name}</td>
      <td>{item.service_name}</td>
      <td>{item.requested_barber_name ?? 'Qualquer um'}</td>
      <td>{formatShopTime(item.joined_at)}</td>
      <td>
        <ConfirmButton
          label="Cancelar"
          ariaLabel={`Cancelar ${item.customer_name}`}
          question={`Tirar ${item.customer_name} da fila?`}
          onConfirm={() => onCancel(item)}
          busy={busy}
        >
          {barbers.length === 0 ? (
            <span className={styles.error}>{noBarbers}</span>
          ) : (
            <>
              <select
                aria-label={`Barbeiro para ${item.customer_name}`}
                value={barberId}
                onChange={(event) => setBarberId(event.target.value)}
                disabled={busy}
              >
                <option value="">Escolha</option>
                {barbers.map((b) => (
                  <option key={b.id} value={b.id}>{b.full_name}</option>
                ))}
              </select>{' '}
              <button type="button" className={shared.btnIcon} onClick={assign} disabled={busy}>
                Atribuir barbeiro
              </button>
            </>
          )}
          {problem && <span className={styles.error} role="alert">{problem}</span>}
        </ConfirmButton>
      </td>
    </tr>
  );
};

const StaffQueueTable = ({ items, busyId, ...row }: Props) =>
  items.length === 0 ? (
    <p>{EMPTY_QUEUE}</p>
  ) : (
    <table className={shared.table} aria-label="Fila de espera">
      <thead>
        <tr>
          <th>Posição</th>
          <th>Cliente</th>
          <th>Serviço</th>
          <th>Barbeiro pedido</th>
          <th>Entrou às</th>
          <th>Ações</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <QueueRow key={item.id} item={item} busy={busyId === item.id} {...row} />
        ))}
      </tbody>
    </table>
  );

export default StaffQueueTable;
