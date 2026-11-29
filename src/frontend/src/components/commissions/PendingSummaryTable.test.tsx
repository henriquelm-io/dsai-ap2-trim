// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PendingSummaryTable from './PendingSummaryTable';

// SPEC/2026-11-28-painel-comissoes.md: pendentes por barbeiro, com "Ver".

afterEach(cleanup);

describe('PendingSummaryTable', () => {
  it('mostra cada barbeiro e "Ver" escolhe o barbeiro', () => {
    const onSelect = vi.fn();
    render(
      <PendingSummaryTable
        summary={[{ barber_id: 'b1', barber_name: 'João Silva', pending_count: 3, pending_amount: '75.00' }]}
        onSelect={onSelect}
      />,
    );

    const row = screen.getByRole('row', { name: 'João Silva' });
    expect(within(row).getByText('3')).toBeTruthy();
    expect(within(row).getByText('R$ 75,00')).toBeTruthy();
    fireEvent.click(within(row).getByRole('button', { name: 'Ver' }));
    expect(onSelect).toHaveBeenCalledWith('b1');
  });

  it('sem pendentes, avisa', () => {
    render(<PendingSummaryTable summary={[]} onSelect={vi.fn()} />);
    expect(screen.getByText('Nenhuma comissão pendente.')).toBeTruthy();
  });
});
