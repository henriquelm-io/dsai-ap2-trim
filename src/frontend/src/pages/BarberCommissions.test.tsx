// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import { makeCommission, paid } from '../testUtils/commissions';
import { httpError } from '../testUtils/httpError';
import BarberCommissions from './BarberCommissions';

// SPEC/2026-11-28-painel-comissoes.md: o barbeiro vê as comissões dele, só leitura.

vi.mock('../api', () => ({ default: { get: vi.fn(), put: vi.fn() } }));
type Mock = ReturnType<typeof vi.fn>;
const mocked = api as unknown as { get: Mock; put: Mock };

beforeEach(() => {
  mocked.get.mockReset();
  mocked.put.mockReset();
});
afterEach(cleanup);

const total = (label: string) => screen.getByRole('group', { name: label }).querySelector('strong')?.textContent;

describe('BarberCommissions', () => {
  it('mostra as minhas comissões com os totais, sem pagar', async () => {
    mocked.get.mockResolvedValue({
      data: [makeCommission('c1', { amount: '30.00' }), paid(makeCommission('c2', { amount: '12.50' }))],
    });
    render(<BarberCommissions />);

    expect(await screen.findByRole('table', { name: 'Comissões' })).toBeTruthy();
    expect(mocked.get).toHaveBeenCalledWith('/finance/commissions/me');
    expect(total('Pendente')).toBe('R$ 30,00');
    expect(total('Pago')).toBe('R$ 12,50');
    expect(screen.queryByRole('button', { name: 'Pagar comissões' })).toBeNull();
    expect(mocked.put).not.toHaveBeenCalled();
  });

  it('o 404 sem perfil de barbeiro aparece como erro', async () => {
    mocked.get.mockRejectedValue(httpError(404, 'Perfil de barbeiro não encontrado.'));
    render(<BarberCommissions />);

    expect((await screen.findByRole('alert')).textContent).toBe('Perfil de barbeiro não encontrado.');
  });
});
