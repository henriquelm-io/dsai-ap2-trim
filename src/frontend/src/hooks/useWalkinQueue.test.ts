// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import { httpError } from '../testUtils/httpError';
import { makeLiveItem, makeStaffItem } from '../testUtils/walkin';
import { QUEUE_REFRESH_MS, useActiveServices, useLiveQueue, useQueueBarbers, useStaffQueue } from './useWalkinQueue';

// SPEC/2026-11-29-fila-walkin.md: carga, nova carga periódica e ações da fila de espera.

vi.mock('../api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
type Mock = ReturnType<typeof vi.fn>;
const mocked = api as unknown as { get: Mock; post: Mock; put: Mock };

const ANA = makeStaffItem('w1');
const BIA = makeStaffItem('w2', { customer_name: 'Bia Lima', position: 2 });

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  mocked.get.mockReset();
  mocked.post.mockReset();
  mocked.put.mockReset();
});
afterEach(() => vi.useRealTimers());

const tick = () => act(() => vi.advanceTimersByTimeAsync(QUEUE_REFRESH_MS));

async function loadedStaff(list = [ANA, BIA]) {
  mocked.get.mockResolvedValue({ data: list });
  const hook = renderHook(() => useStaffQueue());
  await waitFor(() => expect(hook.result.current.status).toBe('ready'));
  return hook;
}

describe('useWalkinQueue: fila pública', () => {
  it('vem de /queue/live e carrega de novo a cada 10 s, sem voltar a carregando', async () => {
    mocked.get.mockResolvedValueOnce({ data: [makeLiveItem(1)] });
    const { result } = renderHook(() => useLiveQueue());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mocked.get).toHaveBeenCalledWith('/queue/live');
    expect(result.current.data).toEqual([makeLiveItem(1)]);

    mocked.get.mockResolvedValueOnce({ data: [makeLiveItem(1), makeLiveItem(2, 'Bia***')] });
    await tick();

    expect(mocked.get).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe('ready');
    expect(result.current.data).toHaveLength(2);
  });

  it('um erro na nova carga mantém a lista', async () => {
    mocked.get.mockResolvedValueOnce({ data: [makeLiveItem(1)] });
    const { result } = renderHook(() => useLiveQueue());
    await waitFor(() => expect(result.current.status).toBe('ready'));

    mocked.get.mockRejectedValueOnce(httpError(500));
    await tick();

    expect(mocked.get).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe('ready');
    expect(result.current.data).toEqual([makeLiveItem(1)]);
  });

  it('o erro da primeira carga aparece, e não há nova carga até tentar de novo', async () => {
    mocked.get.mockRejectedValueOnce(httpError(503, 'Fora do ar.'));
    const { result } = renderHook(() => useLiveQueue());
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.loadError).toBe('Fora do ar.');

    await tick();
    expect(mocked.get).toHaveBeenCalledTimes(1);
  });

  it('para de carregar quando sai da tela', async () => {
    mocked.get.mockResolvedValue({ data: [] });
    const { result, unmount } = renderHook(() => useLiveQueue());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    unmount();

    await tick();
    expect(mocked.get).toHaveBeenCalledTimes(1);
  });
});

describe('useWalkinQueue: fila da equipe', () => {
  it('vem de /queue e também carrega de novo a cada 10 s', async () => {
    const { result } = await loadedStaff();
    expect(mocked.get).toHaveBeenCalledWith('/queue');
    expect(result.current.data).toEqual([ANA, BIA]);

    mocked.get.mockResolvedValueOnce({ data: [BIA] });
    await tick();
    expect(result.current.data).toEqual([BIA]);
  });

  it('adicionar manda nome, serviço e barbeiro e carrega a fila de novo', async () => {
    const { result } = await loadedStaff([ANA]);
    const input = { customer_name: 'Bia Lima', requested_service_id: 's1', requested_barber_id: 'b1' };
    mocked.post.mockResolvedValue({ data: { id: 'w2', position: 2 } });
    mocked.get.mockResolvedValue({ data: [ANA, BIA] });

    let created: unknown;
    await act(async () => {
      created = await result.current.add(input);
    });

    expect(mocked.post).toHaveBeenCalledWith('/queue', input);
    expect(created).toEqual({ id: 'w2', position: 2 });
    expect(result.current.data).toEqual([ANA, BIA]);
  });

  it('se só a nova carga falhar depois de adicionar, não há erro (o cliente já entrou)', async () => {
    const { result } = await loadedStaff([ANA]);
    mocked.post.mockResolvedValue({ data: { id: 'w2', position: 2 } });
    mocked.get.mockRejectedValue(httpError(500));

    let created: unknown;
    await act(async () => {
      created = await result.current.add({ customer_name: 'Bia', requested_service_id: 's1', requested_barber_id: null });
    });

    expect(created).toEqual({ id: 'w2', position: 2 });
    expect(result.current.data).toEqual([ANA]);
  });

  it('atribuir manda o barbeiro e tira a linha', async () => {
    const { result } = await loadedStaff();
    mocked.put.mockResolvedValue({ data: {} });

    await act(() => result.current.assign('w1', 'b1'));

    expect(mocked.put).toHaveBeenCalledWith('/queue/w1/assign', { barber_id: 'b1' });
    expect(result.current.data).toEqual([BIA]);
  });

  it('cancelar chama /cancel e tira a linha', async () => {
    const { result } = await loadedStaff();
    mocked.put.mockResolvedValue({ data: {} });

    await act(() => result.current.cancel('w2'));

    expect(mocked.put).toHaveBeenCalledWith('/queue/w2/cancel');
    expect(result.current.data).toEqual([ANA]);
  });

  it.each([
    ['assign', (q: ReturnType<typeof useStaffQueue>) => q.assign('w1', 'b1')],
    ['cancel', (q: ReturnType<typeof useStaffQueue>) => q.cancel('w1')],
    ['add', (q: ReturnType<typeof useStaffQueue>) =>
      q.add({ customer_name: 'X', requested_service_id: 's1', requested_barber_id: null })],
  ])('o erro da API no %s sobe e a fila fica como estava', async (_name, action) => {
    const { result } = await loadedStaff();
    const error = httpError(404, 'Registro na fila não encontrado.');
    mocked.put.mockRejectedValue(error);
    mocked.post.mockRejectedValue(error);

    await act(async () => {
      await expect(action(result.current)).rejects.toBe(error);
    });
    expect(result.current.data).toEqual([ANA, BIA]);
  });
});

describe('useWalkinQueue: serviços e barbeiros', () => {
  it('os ativos vêm de /services', async () => {
    mocked.get.mockResolvedValue({ data: [{ id: 's1', name: 'Corte' }] });
    const { result } = renderHook(() => useActiveServices());

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mocked.get).toHaveBeenCalledWith('/services');
    expect(result.current.data).toEqual([{ id: 's1', name: 'Corte' }]);
  });

  it('os barbeiros ativos vêm de /barbers, com o user_id', async () => {
    const barbers = [{ id: 'b1', user_id: 'u1', full_name: 'João Silva' }];
    mocked.get.mockResolvedValue({ data: barbers });
    const { result } = renderHook(() => useQueueBarbers());

    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(mocked.get).toHaveBeenCalledWith('/barbers');
    expect(result.current.data).toEqual(barbers);
  });
});
