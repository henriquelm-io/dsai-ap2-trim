import { useCallback } from 'react';
import api from '../api';
import { useApiResource } from './useApiResource';

// Histórico das ações do admin sobre uma conta, do mais recente para o mais antigo
// (GET /auth/users/{id}/history, SPEC/2026-11-30-admin-usuarios-gestao.md).

export type UserAdminAction = 'created' | 'role_changed' | 'activated' | 'deactivated' | 'temporary_password';

export type UserAdminEvent = {
  id: string;
  action: UserAdminAction;
  /** O que mudou ("Cliente → Barbeiro"), ou null. */
  detail: string | null;
  admin_id: string;
  admin_name: string;
  /** Instante em ISO (UTC); a tela mostra no fuso da barbearia. */
  created_at: string;
};

const EMPTY: UserAdminEvent[] = [];
const LOAD_ERROR = 'Não foi possível carregar o histórico.';

export function useUserHistory(userId: string) {
  const load = useCallback(
    async () => (await api.get<UserAdminEvent[]>(`/auth/users/${userId}/history`)).data,
    [userId],
  );
  const { data, status, loadError, reload } = useApiResource(load, EMPTY, LOAD_ERROR);
  return { events: data, status, loadError, reload };
}
