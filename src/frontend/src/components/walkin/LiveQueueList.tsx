import type { LiveQueueItem } from '../../hooks/useWalkinQueue';
import styles from '../../pages/Dashboard.module.css';
import { formatShopTime } from '../../utils/shopDate';

// A fila pública: posição, nome mascarado e hora de entrada (SPEC/2026-11-29-fila-walkin.md).
// Usada na página /fila e no Painel Principal do admin.

export const EMPTY_QUEUE = 'Ninguém na fila agora.';

const LiveQueueList = ({ items }: { items: LiveQueueItem[] }) =>
  items.length === 0 ? (
    <p style={{ color: 'var(--color-text-secondary)' }}>{EMPTY_QUEUE}</p>
  ) : (
    <ol className={styles.queueList} aria-label="Fila de espera" style={{ listStyle: 'none', padding: 0 }}>
      {items.map((item) => (
        <li key={item.position} className={styles.queueItem}>
          <div className={styles.queueInfo}>
            <h4>{item.customer_name_masked}</h4>
            <p>Entrou às {formatShopTime(item.joined_at)}</p>
          </div>
          <strong className={styles.queueAction}>{item.position}º</strong>
        </li>
      ))}
    </ol>
  );

export default LiveQueueList;
