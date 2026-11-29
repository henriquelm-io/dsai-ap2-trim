// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../../api';
import { makeCommission, paid } from '../../testUtils/commissions';
import { httpError } from '../../testUtils/httpError';
import AdminCommissions from './AdminCommissions';

// SPEC/2026-11-28-painel-comissoes.md: o admin vê as pendentes por barbeiro, as comissões do
// barbeiro no período e paga as pendentes do período com confirmação.

vi.mock('../../api', () => ({ default: { get: vi.fn(), put: vi.fn() } }));
type Mock = ReturnType<typeof vi.fn>;
const mocked = api as unknown as { get: Mock; put: Mock };

const NOV_A = makeCommission('c1', { amount: '50.00', created_at: '2026-11-10T15:00:00Z' });
const NOV_B = makeCommission('c2', { amount: '25.00', created_at: '2026-11-20T15:00:00Z' });
const NOV_PAID = paid(makeCommission('c3', { amount: '10.00', created_at: '2026-11-05T15:00:00Z' }));
const OCT = makeCommission('c4', { amount: '99.00', created_at: '2026-10-05T15:00:00Z' });

const SUMMARY = [{ barber_id: 'b1', barber_name: 'João Silva', pending_count: 3, pending_amount: '174.00' }];
const BARBERS = [
  { id: 'b1', full_name: 'João Silva' },
  { id: 'b2', full_name: 'Ana Lima' },
];

beforeEach(() => {
  mocked.get.mockReset();
  mocked.put.mockReset();
  mocked.get.mockImplementation((url: string) => {
    if (url === '/finance/commissions') return Promise.resolve({ data: SUMMARY });
    if (url === '/barbers/admin') return Promise.resolve({ data: BARBERS });
    if (url === '/finance/commissions/b1') return Promise.resolve({ data: [NOV_B, NOV_A, NOV_PAID, OCT] });
    return Promise.resolve({ data: [] });
  });
});
afterEach(cleanup);

async function openJoao() {
  render(<AdminCommissions />);
  const row = await screen.findByRole('row', { name: 'João Silva' });
  fireEvent.click(within(row).getByRole('button', { name: 'Ver' }));
  await screen.findByRole('table', { name: 'Comissões' });
}

const setPeriod = (start: string, end: string) => {
  fireEvent.change(screen.getByLabelText('De'), { target: { value: start } });
  fireEvent.change(screen.getByLabelText('Até'), { target: { value: end } });
};

const total = (label: string) => screen.getByRole('group', { name: label }).querySelector('strong')?.textContent;
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('AdminCommissions', () => {
  it('mostra as pendentes por barbeiro e, até escolher, pede o barbeiro', async () => {
    render(<AdminCommissions />);

    expect(await screen.findByRole('row', { name: 'João Silva' })).toBeTruthy();
    expect(screen.getByText('Escolha um barbeiro para ver as comissões.')).toBeTruthy();
    expect(mocked.get).not.toHaveBeenCalledWith('/finance/commissions/b1', expect.anything());
  });

  it('"Ver" carrega pendentes e pagas do barbeiro, com os totais', async () => {
    await openJoao();

    expect(mocked.get).toHaveBeenCalledWith('/finance/commissions/b1', { params: { only_pending: false } });
    expect(total('Pendente')).toBe('R$ 174,00');
    expect(total('Pago')).toBe('R$ 10,00');
  });

  it('o seletor também escolhe o barbeiro', async () => {
    render(<AdminCommissions />);
    await screen.findByRole('option', { name: 'Ana Lima' });

    fireEvent.change(screen.getByLabelText('Barbeiro'), { target: { value: 'b2' } });

    await waitFor(() =>
      expect(mocked.get).toHaveBeenCalledWith('/finance/commissions/b2', { params: { only_pending: false } }),
    );
    expect(await screen.findByText('Nenhuma comissão no período.')).toBeTruthy();
  });

  it('paga só as pendentes do período, depois de confirmar barbeiro, período e valor', async () => {
    await openJoao();
    setPeriod('2026-11-01', '2026-11-30');
    expect(total('Pendente')).toBe('R$ 75,00');
    mocked.put.mockResolvedValue({ data: [paid(NOV_B), paid(NOV_A)] });

    click('Pagar comissões');
    click('Marcar como pagas');
    expect(screen.getByRole('status').textContent).toBe(
      'Pagar R$ 75,00 a João Silva, de 01/11/2026 a 30/11/2026 (2 comissões)?',
    );
    expect(mocked.put).not.toHaveBeenCalled();
    click('Confirmar');

    expect((await screen.findByRole('status')).textContent).toBe('Comissões pagas: R$ 75,00 a João Silva.');
    expect(mocked.put).toHaveBeenCalledWith('/finance/commissions/pay', { barber_id: 'b1', commission_ids: ['c2', 'c1'] });
    expect(total('Pendente')).toBe('R$ 0,00');
    expect(total('Pago')).toBe('R$ 85,00');
    expect(within(screen.getByRole('table', { name: 'Comissões' })).queryAllByText('Pendente')).toHaveLength(0);
    // O resumo por barbeiro é carregado de novo.
    expect(mocked.get.mock.calls.filter(([url]) => url === '/finance/commissions')).toHaveLength(2);
  });

  it('"Voltar" na confirmação não paga', async () => {
    await openJoao();

    click('Pagar comissões');
    click('Marcar como pagas');
    click('Voltar');

    expect(screen.queryByRole('status')).toBeNull();
    expect(mocked.put).not.toHaveBeenCalled();
  });

  it('o 400 da API aparece no formulário, e as comissões continuam pendentes', async () => {
    await openJoao();
    mocked.put.mockRejectedValue(httpError(400, 'Nenhuma comissão pendente encontrada com esses IDs.'));

    click('Pagar comissões');
    click('Marcar como pagas');
    click('Confirmar');

    expect((await screen.findByRole('alert')).textContent).toBe('Nenhuma comissão pendente encontrada com esses IDs.');
    expect(total('Pendente')).toBe('R$ 174,00');
  });

  it('sem pendentes no período, avisa sem chamar a API', async () => {
    await openJoao();
    setPeriod('2026-12-01', '');

    click('Pagar comissões');
    click('Marcar como pagas');

    expect(screen.getByRole('alert').textContent).toBe('Nenhuma comissão pendente no período.');
    expect(mocked.put).not.toHaveBeenCalled();
  });

  it('período invertido esconde o pagamento', async () => {
    await openJoao();
    setPeriod('2026-11-30', '2026-11-01');

    expect(screen.getByRole('alert').textContent).toBe('A data inicial não pode ser depois da data final.');
    expect(screen.queryByRole('button', { name: 'Pagar comissões' })).toBeNull();
  });

  it('falha no resumo mostra a mensagem da API e "Tentar de novo"', async () => {
    mocked.get.mockImplementation((url: string) =>
      url === '/finance/commissions' ? Promise.reject(httpError(403, 'Acesso negado.')) : Promise.resolve({ data: [] }),
    );
    render(<AdminCommissions />);

    expect((await screen.findByRole('alert')).textContent).toBe('Acesso negado.');
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy();
  });
});
