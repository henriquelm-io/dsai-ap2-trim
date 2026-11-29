// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import { makeCommission, paid } from '../testUtils/commissions';
import { httpError } from '../testUtils/httpError';
import { useBarberCommissions, useMyCommissions, usePendingSummary } from './useCommissions';

// SPEC/2026-11-28-painel-comissoes.md: carga e pagamento das comissões.

vi.mock('../api', () => ({ default: { get: vi.fn(), put: vi.fn() } }));
type Mock = ReturnType<typeof vi.fn>;
const mocked = api as unknown as { get: Mock; put: Mock };

const C1 = makeCommission('c1');
const C2 = makeCommission('c2', { amount: '10.00' });

beforeEach(() => {
  mocked.get.mockReset();
  mocked.put.mockReset();
});

async function loadedBarber(list = [C1, C2]) {
  mocked.get.mockResolvedValue({ data: list });
  const hook = renderHook((id: string) => useBarberCommissions(id), { initialProps: 'b1' });
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return hook;
}

describe('useCommissions: carga', () => {
  it('o resumo vem de /finance/commissions', async () => {
    const summary = [{ barber_id: 'b1', barber_name: 'João', pending_count: 2, pending_amount: '35.00' }];
    mocked.get.mockResolvedValue({ data: summary });
    const { result } = renderHook(() => usePendingSummary());

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mocked.get).toHaveBeenCalledWith('/finance/commissions');
    expect(result.current.data).toEqual(summary);
  });

  it('as do barbeiro pedem pendentes e pagas, e carregam de novo quando o barbeiro muda', async () => {
    const { result, rerender } = await loadedBarber();
    expect(mocked.get).toHaveBeenCalledWith('/finance/commissions/b1', { params: { only_pending: false } });
    expect(result.current.data).toEqual([C1, C2]);

    rerender('b2');
    await waitFor(() =>
      expect(mocked.get).toHaveBeenLastCalledWith('/finance/commissions/b2', { params: { only_pending: false } }),
    );
  });

  it('sem barbeiro, não chama a API', async () => {
    const { result } = renderHook(() => useBarberCommissions(''));

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(result.current.data).toEqual([]);
    expect(mocked.get).not.toHaveBeenCalled();
  });

  it('as minhas vêm de /finance/commissions/me, e o 404 vira o erro da carga', async () => {
    mocked.get.mockRejectedValue(httpError(404, 'Perfil de barbeiro não encontrado.'));
    const { result } = renderHook(() => useMyCommissions());

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(mocked.get).toHaveBeenCalledWith('/finance/commissions/me');
    expect(result.current.loadError).toBe('Perfil de barbeiro não encontrado.');
  });

  it('falha sem mensagem usa o texto padrão', async () => {
    mocked.get.mockRejectedValue(httpError(500));
    const { result } = renderHook(() => useBarberCommissions('b1'));

    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.loadError).toBe('Não foi possível carregar as comissões.');
  });
});

describe('useCommissions: pagamento', () => {
  it('manda o barbeiro e os ids, e troca na lista as que o backend marcou', async () => {
    const { result } = await loadedBarber();
    mocked.put.mockResolvedValue({ data: [paid(C1)] });

    await act(async () => {
      await result.current.pay(['c1']);
    });

    expect(mocked.put).toHaveBeenCalledWith('/finance/commissions/pay', { barber_id: 'b1', commission_ids: ['c1'] });
    expect(result.current.data).toEqual([paid(C1), C2]);
  });

  it('o 400 sobe para quem chamou, e a lista não muda', async () => {
    const { result } = await loadedBarber();
    mocked.put.mockRejectedValue(httpError(400, 'Nenhuma comissão pendente encontrada com esses IDs.'));

    await expect(act(() => result.current.pay(['c1']))).rejects.toMatchObject({ response: { status: 400 } });
    expect(result.current.data).toEqual([C1, C2]);
  });
});
