// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCommission } from '../../testUtils/commissions';
import { httpError } from '../../testUtils/httpError';
import PayCommissionsForm from './PayCommissionsForm';

// SPEC/2026-11-28-painel-comissoes.md: o pagamento pede confirmação com barbeiro, período e valor.

afterEach(cleanup);

const PENDING = [makeCommission('c1', { amount: '50.00' }), makeCommission('c2', { amount: '25.00' })];
const NOV = { start: '2026-11-01', end: '2026-11-30' };

function renderForm(onPay = vi.fn().mockResolvedValue([]), pending = PENDING) {
  render(<PayCommissionsForm barberName="João Silva" period={NOV} pending={pending} onPay={onPay} onCancel={vi.fn()} />);
  return onPay;
}

const submit = () => fireEvent.click(screen.getByRole('button', { name: /Marcar como pagas|Confirmar/ }));

describe('PayCommissionsForm', () => {
  it('confirma com barbeiro, período e valor, e só então paga os ids', async () => {
    const onPay = renderForm();

    submit();
    expect(screen.getByRole('status').textContent).toBe(
      'Pagar R$ 75,00 a João Silva, de 01/11/2026 a 30/11/2026 (2 comissões)?',
    );
    expect(onPay).not.toHaveBeenCalled();

    submit();
    await waitFor(() => expect(onPay).toHaveBeenCalledWith(['c1', 'c2']));
  });

  it('"Voltar" desiste sem pagar', () => {
    const onPay = renderForm();

    submit();
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(screen.queryByRole('status')).toBeNull();
    expect(onPay).not.toHaveBeenCalled();
  });

  it('sem pendentes no período, avisa e não chama a API', () => {
    const onPay = renderForm(vi.fn(), []);

    submit();
    expect(screen.getByRole('alert').textContent).toBe('Nenhuma comissão pendente no período.');
    expect(onPay).not.toHaveBeenCalled();
  });

  it('o 400 da API aparece no formulário', async () => {
    renderForm(vi.fn().mockRejectedValue(httpError(400, 'Nenhuma comissão pendente encontrada com esses IDs.')));

    submit();
    submit();
    expect((await screen.findByRole('alert')).textContent).toBe('Nenhuma comissão pendente encontrada com esses IDs.');
  });
});
