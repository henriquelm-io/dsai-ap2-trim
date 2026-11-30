import LoadState from '../components/LoadState';
import LiveQueueList from '../components/walkin/LiveQueueList';
import { useLiveQueue } from '../hooks/useWalkinQueue';
import styles from './AdminShared.module.css';

// Fila de espera pública (SPEC/2026-11-29-fila-walkin.md): a fila de hoje com o nome mascarado e
// a posição, para a TV da recepção e o celular. Carrega de novo a cada 10 s. Quem põe na fila é a
// equipe, pelo painel.

const Queue = () => {
  const { data, status, loadError, reload } = useLiveQueue();

  return (
    <div className={styles.adminContainer}>
      <div className={styles.header}>
        <h2 className={styles.title}>Fila de espera</h2>
      </div>
      <p style={{ color: 'var(--color-text-secondary)', marginBottom: '1.5rem' }}>
        Chegou sem horário? Fale com a recepção para entrar na fila e acompanhe a sua posição aqui.
      </p>
      <LoadState status={status} loadError={loadError} reload={reload} loadingText="Carregando a fila...">
        <LiveQueueList items={data} />
      </LoadState>
    </div>
  );
};

export default Queue;
