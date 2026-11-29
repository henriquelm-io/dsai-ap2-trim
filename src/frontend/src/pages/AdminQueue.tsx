import { useState } from 'react';
import LoadState, { ActionFeedback } from '../components/LoadState';
import AddToQueueForm from '../components/walkin/AddToQueueForm';
import StaffQueueTable from '../components/walkin/StaffQueueTable';
import type { AccountUser } from '../hooks/useAccount';
import { useRowAction } from '../hooks/useRowAction';
import {
  useActiveServices,
  useQueueBarbers,
  useStaffQueue,
  type QueueBarber,
  type QueueInput,
  type StaffQueueItem,
} from '../hooks/useWalkinQueue';
import styles from './AdminShared.module.css';

// "Fila de espera" no painel do admin e do barbeiro (SPEC/2026-11-29-fila-walkin.md): adicionar à
// fila, atribuir a um barbeiro e cancelar. O backend só deixa o barbeiro puxar para a própria
// cadeira, então o barbeiro só escolhe a si mesmo.

const AdminQueue = ({ user }: { user: AccountUser }) => {
  const queue = useStaffQueue();
  const services = useActiveServices();
  const barbers = useQueueBarbers();
  const { busyId, message, actionError, run, clear, setMessage } = useRowAction();
  const [adding, setAdding] = useState(false);

  const isAdmin = user.role === 'admin';
  const choices = isAdmin ? barbers.data : barbers.data.filter((b) => b.user_id === user.id);
  const noBarbers = isAdmin ? 'Nenhum barbeiro ativo.' : 'Perfil de barbeiro não encontrado.';

  const add = async (input: QueueInput) => {
    const created = await queue.add(input);
    clear();
    setMessage(`${created.customer_name} entrou na fila (posição ${created.position}).`);
    setAdding(false);
    return created;
  };

  const assign = (item: StaffQueueItem, barber: QueueBarber) =>
    run(item.id, () => queue.assign(item.id, barber.id), `${item.customer_name} foi para a cadeira de ${barber.full_name}.`);

  const cancel = (item: StaffQueueItem) =>
    run(item.id, () => queue.cancel(item.id), `${item.customer_name} saiu da fila.`);

  return (
    <div className={styles.adminContainer}>
      <div className={styles.header}>
        <h2 className={styles.title}>⏳ Fila de espera</h2>
        {!adding && (
          <button type="button" className={styles.btnAction} onClick={() => { clear(); setAdding(true); }}>
            Adicionar à fila
          </button>
        )}
      </div>

      <ActionFeedback message={message} error={actionError} />

      {adding && (
        <AddToQueueForm services={services.data} barbers={barbers.data} onSave={add} onCancel={() => setAdding(false)} />
      )}

      <LoadState status={queue.status} loadError={queue.loadError} reload={queue.reload} loadingText="Carregando a fila...">
        <StaffQueueTable
          items={queue.data}
          barbers={choices}
          noBarbers={barbers.status === 'ready' ? noBarbers : ''}
          busyId={busyId}
          onAssign={assign}
          onCancel={cancel}
        />
      </LoadState>
    </div>
  );
};

export default AdminQueue;
