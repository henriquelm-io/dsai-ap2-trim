// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { httpError } from '../../testUtils/httpError';
import { EMAIL_ERROR } from '../../utils/userValidation';
import NewUserForm from './NewUserForm';

// Formulário "Novo usuário" (SPEC/2026-11-30-admin-usuarios-gestao.md).

afterEach(cleanup);

function renderForm(onCreate = vi.fn().mockResolvedValue(undefined)) {
  const onCancel = vi.fn();
  render(
    <MemoryRouter>
      <NewUserForm onCreate={onCreate} onCancel={onCancel} />
    </MemoryRouter>,
  );
  return { onCreate, onCancel };
}

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

function fill(name = ' Bruno Lima ', email = ' bruno@teste.com ', role = 'barber') {
  type('Nome', name);
  type('E-mail', email);
  type('Perfil', role);
}

describe('NewUserForm', () => {
  it('pede confirmação e cria com os campos limpos', async () => {
    const { onCreate } = renderForm();
    fill();

    click('Criar usuário');
    expect(screen.getByText('Criar a conta de Bruno Lima como Barbeiro? Uma senha temporária será gerada.')).toBeTruthy();
    expect(onCreate).not.toHaveBeenCalled();

    click('Confirmar');
    await vi.waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({ full_name: 'Bruno Lima', email: 'bruno@teste.com', role: 'barber' }),
    );
  });

  it.each([
    ['B', 'bruno@teste.com', 'Nome deve ter no mínimo 2 caracteres'],
    ['Bruno', 'bruno@teste', EMAIL_ERROR],
  ])('campos inválidos (%j, %j) mostram o erro sem criar', (name, email, error) => {
    const { onCreate } = renderForm();
    fill(name, email, 'client');

    click('Criar usuário');

    expect(screen.getByRole('alert').textContent).toBe(error);
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('o erro da API (409) aparece no formulário', async () => {
    renderForm(vi.fn().mockRejectedValue(httpError(409, 'Já existe um usuário com este e-mail.')));
    fill();
    click('Criar usuário');
    click('Confirmar');

    expect((await screen.findByRole('alert')).textContent).toBe('Já existe um usuário com este e-mail.');
  });

  it('perfil Barbeiro avisa da aba Barbeiros, com o link', () => {
    renderForm();
    expect(screen.queryByRole('note')).toBeNull();

    type('Perfil', 'barber');

    expect(screen.getByRole('note').textContent).toContain('é criado depois, na aba Barbeiros');
    expect(screen.getByRole('link', { name: 'Barbeiros' }).getAttribute('href')).toBe('/admin/barbeiros');
  });

  it('"Cancelar" chama onCancel', () => {
    const { onCancel } = renderForm();
    click('Cancelar');
    expect(onCancel).toHaveBeenCalled();
  });
});
