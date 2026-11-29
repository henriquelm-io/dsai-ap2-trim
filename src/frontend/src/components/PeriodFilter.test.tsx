// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import PeriodFilter from './PeriodFilter';

// SPEC/2026-11-28-painel-comissoes.md: o filtro de período comum às despesas e às comissões.

afterEach(cleanup);

describe('PeriodFilter', () => {
  it('muda só a ponta editada e mostra os outros filtros ao lado', () => {
    const onPeriod = vi.fn();
    render(
      <PeriodFilter period={{ start: '2026-11-01', end: '' }} onPeriod={onPeriod}>
        <span>outro filtro</span>
      </PeriodFilter>,
    );

    fireEvent.change(screen.getByLabelText('Até'), { target: { value: '2026-11-30' } });
    expect(onPeriod).toHaveBeenLastCalledWith({ start: '2026-11-01', end: '2026-11-30' });
    fireEvent.change(screen.getByLabelText('De'), { target: { value: '' } });
    expect(onPeriod).toHaveBeenLastCalledWith({ start: '', end: '' });
    expect(screen.getByText('outro filtro')).toBeTruthy();
  });
});
