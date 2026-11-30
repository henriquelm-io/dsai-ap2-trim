// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import { httpError } from '../testUtils/httpError';
import { makeLiveItem } from '../testUtils/walkin';
import Queue from './Queue';

// SPEC/2026-11-29-fila-walkin.md: a fila pública mostra o nome mascarado e a posição, sem botão de
// entrar (quem põe na fila é a equipe).

vi.mock('../api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
type Mock = ReturnType<typeof vi.fn>;
const mocked = api as unknown as { get: Mock; post: Mock; put: Mock };

beforeEach(() => {
  mocked.get.mockReset();
  mocked.post.mockReset();
});
afterEach(cleanup);

describe('Queue (página pública)', () => {
  it('mostra a fila mascarada de /queue/live, sem botão de entrar', async () => {
    mocked.get.mockResolvedValue({ data: [makeLiveItem(1, 'Ana***'), makeLiveItem(2, 'Bia***')] });
    render(<Queue />);

    const list = await screen.findByRole('list', { name: 'Fila de espera' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByText('Ana***')).toBeTruthy();
    expect(mocked.get).toHaveBeenCalledWith('/queue/live');
    expect(screen.queryByRole('button')).toBeNull();
    expect(mocked.post).not.toHaveBeenCalled();
  });

  it('vazia mostra a mensagem', async () => {
    mocked.get.mockResolvedValue({ data: [] });
    render(<Queue />);

    expect(await screen.findByText('Ninguém na fila agora.')).toBeTruthy();
  });

  it('o erro da carga aparece com "Tentar de novo"', async () => {
    mocked.get.mockRejectedValueOnce(httpError(503, 'Fora do ar.'));
    render(<Queue />);

    expect((await screen.findByRole('alert')).textContent).toBe('Fora do ar.');
    mocked.get.mockResolvedValue({ data: [makeLiveItem(1)] });
    screen.getByRole('button', { name: 'Tentar de novo' }).click();
    expect(await screen.findByRole('list', { name: 'Fila de espera' })).toBeTruthy();
  });
});
