// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpError } from '../../testUtils/httpError';
import { JOAO, PEDRO } from '../../testUtils/walkin';
import AddToQueueForm, { NAME_ERROR, SERVICE_ERROR } from './AddToQueueForm';

// SPEC/2026-11-29-fila-walkin.md: "Adicionar à fila" no painel.

const SERVICES = [{ id: 's1', name: 'Corte' }, { id: 's2', name: 'Barba' }];

afterEach(cleanup);

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));

function renderForm(onSave = vi.fn().mockResolvedValue({ id: 'w1', position: 1 })) {
  const onCancel = vi.fn();
  render(<AddToQueueForm services={SERVICES} barbers={[JOAO, PEDRO]} onSave={onSave} onCancel={onCancel} />);
  return { onSave, onCancel };
}

describe('AddToQueueForm', () => {
  it('manda o nome aparado, o serviço e o barbeiro pedido', async () => {
    const { onSave } = renderForm();
    type('Nome do cliente', '  Ana Souza ');
    type('Serviço', 's2');
    type('Barbeiro pedido', 'b2');
    submit();

    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave).toHaveBeenCalledWith({ customer_name: 'Ana Souza', requested_service_id: 's2', requested_barber_id: 'b2' });
  });

  it('"Qualquer um" manda o barbeiro nulo', async () => {
    const { onSave } = renderForm();
    type('Nome do cliente', 'Ana');
    type('Serviço', 's1');
    submit();

    await waitFor(() => expect(onSave).toHaveBeenCalledWith(
      { customer_name: 'Ana', requested_service_id: 's1', requested_barber_id: null },
    ));
  });

  it.each([
    ['sem nome', '   ', 's1', NAME_ERROR],
    ['com nome longo', 'x'.repeat(151), 's1', NAME_ERROR],
    ['sem serviço', 'Ana', '', SERVICE_ERROR],
  ])('%s, mostra o erro e não salva', (_case, name, service, message) => {
    const { onSave } = renderForm();
    type('Nome do cliente', name);
    type('Serviço', service);
    submit();

    expect(screen.getByRole('alert').textContent).toBe(message);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('o erro da API aparece no formulário', async () => {
    renderForm(vi.fn().mockRejectedValue(httpError(404, 'Serviço não encontrado ou inativo.')));
    type('Nome do cliente', 'Ana');
    type('Serviço', 's1');
    submit();

    expect((await screen.findByRole('alert')).textContent).toBe('Serviço não encontrado ou inativo.');
  });

  it('Cancelar fecha sem salvar', () => {
    const { onSave, onCancel } = renderForm();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onCancel).toHaveBeenCalled();
    expect(onSave).not.toHaveBeenCalled();
  });
});
