import shared from '../../pages/AdminShared.module.css';
import LoadState from '../LoadState';
import { useUserHistory, type UserAdminAction } from '../../hooks/useUserHistory';
import { formatShopDateTime } from '../../utils/shopDate';
import styles from '../account/Account.module.css';

// Histórico das ações do admin sobre uma conta, do mais recente para o mais antigo, com a data e a
// hora no fuso da barbearia (SPEC/2026-11-30-admin-usuarios-gestao.md).

export const ACTION_LABELS: Record<UserAdminAction, string> = {
  created: 'Conta criada',
  role_changed: 'Perfil alterado',
  activated: 'Conta ativada',
  deactivated: 'Conta desativada',
  temporary_password: 'Senha temporária gerada',
};

type Props = {
  user: { id: string; full_name: string };
  onClose: () => void;
};

const UserHistory = ({ user, onClose }: Props) => {
  const { events, status, loadError, reload } = useUserHistory(user.id);

  return (
    <section className={styles.card} aria-labelledby="historico-titulo">
      <h2 id="historico-titulo">Histórico de {user.full_name}</h2>
      <LoadState status={status} loadError={loadError} reload={reload} loadingText="Carregando histórico...">
        {events.length === 0 ? (
          <p>Nenhuma ação registrada.</p>
        ) : (
          <table className={shared.table}>
            <thead>
              <tr>
                <th>Data e hora</th>
                <th>Ação</th>
                <th>Admin</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{formatShopDateTime(event.created_at)}</td>
                  <td>
                    {ACTION_LABELS[event.action] ?? event.action}
                    {event.detail && <span className={styles.hint}> ({event.detail})</span>}
                  </td>
                  <td>{event.admin_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </LoadState>
      <div className={styles.actions}>
        <button type="button" className={styles.submit} onClick={onClose}>Fechar</button>
      </div>
    </section>
  );
};

export default UserHistory;
