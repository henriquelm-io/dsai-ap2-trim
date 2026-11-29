import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAccount, type AccountUser } from '../hooks/useAccount';
import { areaFor, CHANGE_PASSWORD_PATH } from '../utils/afterLogin';
import type { UserRole } from '../utils/roles';
import { accountFallback } from './account/accountFallback';

// Guarda de rota por perfil (SPEC/2026-11-28-painel-so-equipe.md). Carrega o usuário logado e só
// renderiza o conteúdo para os perfis permitidos: até saber o perfil, mostra "Carregando...";
// quem não está logado vai para o login, quem tem a senha temporária pendente vai para a troca,
// e um perfil de fora vai para a sua própria área.

type Props = {
  /** Perfis que podem ver o conteúdo. */
  roles: readonly UserRole[];
  /** Para onde mandar quem não está logado. */
  loginPath: string;
  /** O conteúdo, com o usuário já carregado. */
  children: (user: AccountUser) => ReactNode;
};

const RequireRole = ({ roles, loginPath, children }: Props) => {
  const account = useAccount();
  const { user } = account;

  const fallback = accountFallback(account, loginPath);
  if (fallback || !user) return fallback;
  if (user.must_change_password) return <Navigate to={CHANGE_PASSWORD_PATH} replace />;
  if (!roles.includes(user.role)) return <Navigate to={areaFor(user.role)} replace />;

  return <>{children(user)}</>;
};

export default RequireRole;
