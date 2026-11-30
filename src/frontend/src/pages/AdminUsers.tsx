import { useState } from 'react';
import styles from './AdminShared.module.css';
import LoadState, { ActionFeedback } from '../components/LoadState';
import Pagination from '../components/Pagination';
import BarberProfileNotice from '../components/users/BarberProfileNotice';
import NewUserForm from '../components/users/NewUserForm';
import TemporaryPassword from '../components/users/TemporaryPassword';
import UserHistory from '../components/users/UserHistory';
import UserFilters from '../components/users/UserFilters';
import UserRow from '../components/users/UserRow';
import { useAdminUsers, type AdminUser, type NewUserInput, type UserFilters as Filters } from '../hooks/useAdminUsers';
import { useRowAction } from '../hooks/useRowAction';
import { ROLE_LABELS, type UserRole } from '../utils/roles';

// Usuários no painel do admin: lista, busca, perfil, ativar e desativar, e a senha temporária
// (SPEC/2026-11-25-admin-usuarios.md); criar usuário e o histórico das ações do admin
// (SPEC/2026-11-30-admin-usuarios-gestao.md).

type Props = {
  /** Id do admin logado: a linha dele não tem ações. */
  currentUserId: string;
};

const AdminUsers = ({ currentUserId }: Props) => {
  const [filters, setFilters] = useState<Filters>({ q: '', role: '', page: 1 });
  const { users, total, page, total_pages, status, loadError, reload, changeRole, setActive, generateTemporaryPassword, createUser } =
    useAdminUsers(filters);
  const { busyId, message, actionError, run, clear, setMessage } = useRowAction();
  // A senha só existe aqui, até o admin fechar o quadro ou sair da tela.
  const [generated, setGenerated] = useState<{ name: string; password: string; isBarber?: boolean } | null>(null);
  const [creating, setCreating] = useState(false);
  const [historyOf, setHistoryOf] = useState<AdminUser | null>(null);

  /** Busca ou filtro novo volta para a primeira página. */
  const filter = (changes: Partial<Filters>) => setFilters((current) => ({ ...current, ...changes, page: 1 }));

  const onChangeRole = (user: AdminUser, role: UserRole) =>
    run(user.id, () => changeRole(user.id, role), `${user.full_name} agora é ${ROLE_LABELS[role]}.`);

  const onSetActive = (user: AdminUser, isActive: boolean) =>
    run(user.id, () => setActive(user.id, isActive), isActive ? 'Conta ativada.' : 'Conta desativada.');

  /** Cria a conta; o erro fica no formulário (AdminForm), que continua aberto. */
  const onCreate = async (input: NewUserInput) => {
    const created = await createUser(input);
    setCreating(false);
    setGenerated({ name: created.user.full_name, password: created.temporary_password, isBarber: input.role === 'barber' });
    setMessage('Usuário criado.');
  };

  const openForm = () => {
    clear();
    setGenerated(null);
    setCreating(true);
  };

  const onGeneratePassword = async (user: AdminUser) => {
    setGenerated(null);
    const password = await run(user.id, () => generateTemporaryPassword(user.id), 'Senha temporária gerada.');
    if (password) setGenerated({ name: user.full_name, password });
  };

  return (
    <div className={styles.adminContainer}>
      <div className={styles.header}>
        <h2 className={styles.title}>👥 Usuários</h2>
        {status === 'ready' && <span>{total} {total === 1 ? 'usuário' : 'usuários'}</span>}
        <button className={styles.btnAction} onClick={openForm} disabled={creating}>
          + Novo usuário
        </button>
      </div>

      {creating && <NewUserForm onCreate={onCreate} onCancel={() => setCreating(false)} />}

      {generated && (
        <TemporaryPassword userName={generated.name} password={generated.password} onClose={() => setGenerated(null)}>
          {generated.isBarber && <BarberProfileNotice />}
        </TemporaryPassword>
      )}

      {historyOf && <UserHistory key={historyOf.id} user={historyOf} onClose={() => setHistoryOf(null)} />}

      <ActionFeedback message={message} error={actionError} />

      <UserFilters role={filters.role} onSearch={(q) => filter({ q })} onRoleChange={(role) => filter({ role })} />

      <LoadState status={status} loadError={loadError} reload={reload} loadingText="Carregando usuários...">
        {users.length === 0 ? (
          <p>Nenhum usuário encontrado.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Usuário</th>
                <th>Perfil</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentUserId}
                  busy={busyId === user.id}
                  onChangeRole={onChangeRole}
                  onSetActive={onSetActive}
                  onGeneratePassword={onGeneratePassword}
                  onShowHistory={setHistoryOf}
                />
              ))}
            </tbody>
          </table>
        )}
        <Pagination page={page} totalPages={total_pages} onChange={(p) => setFilters((f) => ({ ...f, page: p }))} />
      </LoadState>
    </div>
  );
};

export default AdminUsers;
