// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCommission, paid } from '../../testUtils/commissions';
import CommissionsView from './CommissionsView';

// SPEC/2026-11-28-painel-comissoes.md: filtro, totais pendente e pago e a tabela das comissões.

afterEach(cleanup);

const NOV = makeCommission('c1', { amount: '50.00', created_at: '2026-11-10T15:00:00Z' });
const NOV_PAID = paid(makeCommission('c2', { amount: '20.00', created_at: '2026-11-12T15:00:00Z' }), '2026-11-28T18:00:00Z');
const OCT = makeCommission('c3', { amount: '99.00', created_at: '2026-10-05T15:00:00Z' });

function renderView(period = { start: '', end: '' }, extra: Partial<Parameters<typeof CommissionsView>[0]> = {}) {
  return render(
    <CommissionsView
      commissions={[NOV, NOV_PAID, OCT]}
      status="ready"
      loadError=""
      reload={vi.fn()}
      period={period}
      onPeriod={vi.fn()}
      {...extra}
    >
      <button type="button">ação</button>
    </CommissionsView>,
  );
}

const total = (label: string) => screen.getByRole('group', { name: label }).querySelector('strong')?.textContent;

describe('CommissionsView', () => {
  it('sem período, mostra todas e os totais pendente e pago', () => {
    renderView();

    expect(total('Pendente')).toBe('R$ 149,00');
    expect(total('Pago')).toBe('R$ 20,00');
    const rows = within(screen.getByRole('table', { name: 'Comissões' })).getAllByRole('row');
    expect(rows).toHaveLength(4);
    expect(screen.getByText('R$ 99,00')).toBeTruthy();
    expect(within(rows[2]).getByText('Paga')).toBeTruthy();
    expect(within(rows[2]).getByText('28/11/2026')).toBeTruthy();
    expect(within(rows[1]).getByText('Pendente')).toBeTruthy();
    expect(within(rows[1]).getByText('—')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'ação' })).toBeTruthy();
  });

  it('o período filtra a lista e os totais', () => {
    renderView({ start: '2026-11-01', end: '2026-11-30' });

    expect(total('Pendente')).toBe('R$ 50,00');
    expect(screen.queryByText('R$ 99,00')).toBeNull();
  });

  it('sem comissões no período, avisa', () => {
    renderView({ start: '2026-12-01', end: '' });

    expect(screen.getByText('Nenhuma comissão no período.')).toBeTruthy();
    expect(total('Pendente')).toBe('R$ 0,00');
  });

  it('período invertido mostra o erro, sem totais, lista nem ações', () => {
    renderView({ start: '2026-11-30', end: '2026-11-01' });

    expect(screen.getByRole('alert').textContent).toBe('A data inicial não pode ser depois da data final.');
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.queryByRole('button', { name: 'ação' })).toBeNull();
  });

  it('o erro da carga aparece com "Tentar de novo"', () => {
    const reload = vi.fn();
    renderView(undefined, { status: 'error', loadError: 'Perfil de barbeiro não encontrado.', reload });

    expect(screen.getByRole('alert').textContent).toBe('Perfil de barbeiro não encontrado.');
    screen.getByRole('button', { name: 'Tentar de novo' }).click();
    expect(reload).toHaveBeenCalled();
  });
});
