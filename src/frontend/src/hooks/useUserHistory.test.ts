// @vitest-environment jsdom
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import { httpError } from '../testUtils/httpError';
import { useUserHistory, type UserAdminEvent } from './useUserHistory';

// SPEC/2026-11-30-admin-usuarios-gestao.md: o histórico das ações do admin sobre uma conta.

vi.mock('../api', () => ({ default: { get: vi.fn() } }));
const mocked = api as unknown as { get: ReturnType<typeof vi.fn> };

const EVENT: UserAdminEvent = {
  id: 'e1',
  action: 'role_changed',
  detail: 'Cliente → Barbeiro',
  admin_id: 'dono',
  admin_name: 'Dono',
  created_at: '2026-11-30T13:05:00Z',
};

beforeEach(() => {
  mocked.get.mockReset();
});

describe('useUserHistory', () => {
  it('carrega o histórico da conta', async () => {
    mocked.get.mockResolvedValue({ data: [EVENT] });

    const { result } = renderHook(() => useUserHistory('ana'));

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mocked.get).toHaveBeenCalledWith('/auth/users/ana/history');
    expect(result.current.events).toEqual([EVENT]);
  });

  it('outra conta carrega o histórico dela', async () => {
    mocked.get.mockResolvedValue({ data: [] });
    const { rerender } = renderHook(({ id }) => useUserHistory(id), { initialProps: { id: 'ana' } });
    await waitFor(() => expect(mocked.get).toHaveBeenCalledTimes(1));

    rerender({ id: 'bruno' });

    await waitFor(() => expect(mocked.get).toHaveBeenLastCalledWith('/auth/users/bruno/history'));
  });

  it('erro da API vira a mensagem do backend', async () => {
    mocked.get.mockRejectedValue(httpError(404, 'Usuário não encontrado.'));

    const { result } = renderHook(() => useUserHistory('x'));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.loadError).toBe('Usuário não encontrado.');
  });
});
