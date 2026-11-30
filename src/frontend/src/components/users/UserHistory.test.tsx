// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../../api';
import type { UserAdminEvent } from '../../hooks/useUserHistory';
import { httpError } from '../../testUtils/httpError';
import UserHistory from './UserHistory';

// O histórico das ações do admin sobre uma conta (SPEC/2026-11-30-admin-usuarios-gestao.md).

vi.mock('../../api', () => ({ default: { get: vi.fn() } }));
const mocked = api as unknown as { get: ReturnType<typeof vi.fn> };

const event = (id: string, action: UserAdminEvent['action'], created_at: string, detail: string | null = null) => ({
  id,
  action,
  detail,
  admin_id: 'dono',
  admin_name: 'Dono',
  created_at,
});

beforeEach(() => {
  mocked.get.mockReset();
});

afterEach(cleanup);

const renderHistory = (onClose = vi.fn()) => {
  render(<UserHistory user={{ id: 'ana', full_name: 'Ana' }} onClose={onClose} />);
  return onClose;
};

describe('UserHistory', () => {
  it('lista as ações com data e hora no fuso da barbearia, o detalhe e o admin', async () => {
    mocked.get.mockResolvedValue({
      data: [
        event('e2', 'role_changed', '2026-11-30T13:05:00Z', 'Cliente → Barbeiro'),
        // 01:30 UTC de 01/12 ainda é 30/11 em São Paulo.
        event('e1', 'created', '2026-12-01T01:30:00Z', 'perfil Cliente'),
      ],
    });

    renderHistory();

    const rows = await screen.findAllByRole('row');
    expect(mocked.get).toHaveBeenCalledWith('/auth/users/ana/history');
    expect(screen.getByRole('heading').textContent).toBe('Histórico de Ana');
    expect(rows.slice(1).map((row) => row.textContent)).toEqual([
      'seg., 30/11/2026 às 10:05Perfil alterado (Cliente → Barbeiro)Dono',
      'seg., 30/11/2026 às 22:30Conta criada (perfil Cliente)Dono',
    ]);
  });

  it('sem eventos, diz que nada foi registrado', async () => {
    mocked.get.mockResolvedValue({ data: [] });
    renderHistory();
    expect(await screen.findByText('Nenhuma ação registrada.')).toBeTruthy();
  });

  it('erro da carga mostra a mensagem e "Tentar de novo" carrega outra vez', async () => {
    mocked.get.mockRejectedValueOnce(httpError(500)).mockResolvedValue({ data: [event('e1', 'deactivated', '2026-11-30T13:05:00Z')] });
    renderHistory();

    expect((await screen.findByRole('alert')).textContent).toBe('Não foi possível carregar o histórico.');
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    const row = (await screen.findAllByRole('row'))[1];
    expect(within(row).getByText('Conta desativada')).toBeTruthy();
  });

  it('"Fechar" chama onClose', async () => {
    mocked.get.mockResolvedValue({ data: [] });
    const onClose = renderHistory();
    await screen.findByText('Nenhuma ação registrada.');

    fireEvent.click(screen.getByRole('button', { name: 'Fechar' }));

    expect(onClose).toHaveBeenCalled();
  });
});
