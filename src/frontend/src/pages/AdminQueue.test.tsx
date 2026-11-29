// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import type { AccountUser } from '../hooks/useAccount';
import { httpError } from '../testUtils/httpError';
import { JOAO, PEDRO, makeStaffItem } from '../testUtils/walkin';
import type { UserRole } from '../utils/roles';
import AdminQueue from './AdminQueue';

// SPEC/2026-11-29-fila-walkin.md: a fila de espera no painel do admin e do barbeiro.

vi.mock('../api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() } }));
type Mock = ReturnType<typeof vi.fn>;
const mocked = api as unknown as { get: Mock; post: Mock; put: Mock };

const ANA = makeStaffItem('w1');
const BIA = makeStaffItem('w2', { customer_name: 'Bia Lima', position: 2 });

const me = (role: UserRole, id = 'u9'): AccountUser => ({
  id, email: 'eu@teste.com', full_name: 'Eu', role, phone: null, avatar_url: null,
  email_verified: true, must_change_password: false,
});

function serve(queue: unknown[] | (() => Promise<unknown>) = [ANA, BIA]) {
  mocked.get.mockImplementation((url: string) => {
    if (url === '/queue') return typeof queue === 'function' ? queue() : Promise.resolve({ data: queue });
    if (url === '/services') return Promise.resolve({ data: [{ id: 's1', name: 'Corte' }] });
    if (url === '/barbers') return Promise.resolve({ data: [JOAO, PEDRO] });
    return Promise.reject(new Error(`rota inesperada: ${url}`));
  });
}

async function renderAs(user: AccountUser) {
  render(<AdminQueue user={user} />);
  await screen.findByRole('table', { name: 'Fila de espera' });
}

const row = (name: string) => within(screen.getByRole('row', { name }));
const barberSelect = (name: string) => screen.getByRole('combobox', { name: `Barbeiro para ${name}` }) as HTMLSelectElement;
const optionsOf = (select: HTMLSelectElement) => Array.from(select.options).map((o) => o.textContent);

beforeEach(() => {
  mocked.get.mockReset();
  mocked.post.mockReset();
  mocked.put.mockReset();
});
afterEach(cleanup);

describe('AdminQueue: a fila', () => {
  it('mostra a fila da equipe de /queue', async () => {
    serve();
    await renderAs(me('admin'));

    expect(mocked.get).toHaveBeenCalledWith('/queue');
    expect(row('Ana Souza').getByText('Corte')).toBeTruthy();
    expect(row('Bia Lima').getByText('2º')).toBeTruthy();
  });

  it('o erro da carga aparece', async () => {
    serve(() => Promise.reject(httpError(403, 'Acesso restrito para barbeiros ou administradores.')));
    render(<AdminQueue user={me('admin')} />);

    expect((await screen.findByRole('alert')).textContent).toBe('Acesso restrito para barbeiros ou administradores.');
  });
});

describe('AdminQueue: adicionar', () => {
  it('põe na fila, mostra a posição e carrega a fila de novo', async () => {
    serve([ANA]);
    await renderAs(me('barber', 'u1'));
    mocked.post.mockResolvedValue({ data: { ...BIA, id: 'w2' } });
    serve([ANA, BIA]);

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar à fila' }));
    fireEvent.change(screen.getByLabelText('Nome do cliente'), { target: { value: 'Bia Lima' } });
    fireEvent.change(screen.getByLabelText('Serviço'), { target: { value: 's1' } });
    fireEvent.change(screen.getByLabelText('Barbeiro pedido'), { target: { value: 'b2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect((await screen.findByRole('status')).textContent).toBe('Bia Lima entrou na fila (posição 2).');
    expect(mocked.post).toHaveBeenCalledWith('/queue', {
      customer_name: 'Bia Lima', requested_service_id: 's1', requested_barber_id: 'b2',
    });
    expect(screen.getByRole('row', { name: 'Bia Lima' })).toBeTruthy();
    expect(screen.queryByRole('form', { name: 'Adicionar à fila' })).toBeNull();
  });

  it('o erro da API aparece no formulário, que continua aberto', async () => {
    serve([]);
    render(<AdminQueue user={me('admin')} />);
    await screen.findByText('Ninguém na fila agora.');
    mocked.post.mockRejectedValue(httpError(404, 'Serviço não encontrado ou inativo.'));

    fireEvent.click(screen.getByRole('button', { name: 'Adicionar à fila' }));
    fireEvent.change(screen.getByLabelText('Nome do cliente'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('Serviço'), { target: { value: 's1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Serviço não encontrado ou inativo.');
    expect(screen.getByRole('form', { name: 'Adicionar à fila' })).toBeTruthy();
  });
});

describe('AdminQueue: atribuir', () => {
  it('o admin escolhe entre todos os barbeiros, e a linha sai da fila', async () => {
    serve();
    await renderAs(me('admin'));
    mocked.put.mockResolvedValue({ data: {} });
    expect(optionsOf(barberSelect('Ana Souza'))).toEqual(['Escolha', 'João Silva', 'Pedro Lima']);

    fireEvent.change(barberSelect('Ana Souza'), { target: { value: 'b2' } });
    fireEvent.click(row('Ana Souza').getByRole('button', { name: 'Atribuir barbeiro' }));

    expect((await screen.findByRole('status')).textContent).toBe('Ana Souza foi para a cadeira de Pedro Lima.');
    expect(mocked.put).toHaveBeenCalledWith('/queue/w1/assign', { barber_id: 'b2' });
    expect(screen.queryByRole('row', { name: 'Ana Souza' })).toBeNull();
  });

  it('o barbeiro só escolhe a si mesmo', async () => {
    serve();
    await renderAs(me('barber', 'u1'));
    mocked.put.mockResolvedValue({ data: {} });
    expect(optionsOf(barberSelect('Ana Souza'))).toEqual(['Escolha', 'João Silva']);

    fireEvent.click(row('Ana Souza').getByRole('button', { name: 'Atribuir barbeiro' }));

    await waitFor(() => expect(mocked.put).toHaveBeenCalledWith('/queue/w1/assign', { barber_id: 'b1' }));
  });

  it('o barbeiro sem perfil entre os ativos não atribui', async () => {
    serve();
    await renderAs(me('barber', 'sem-perfil'));

    expect(await row('Ana Souza').findByText('Perfil de barbeiro não encontrado.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Atribuir barbeiro' })).toBeNull();
  });

  it('o erro da API aparece e a linha fica', async () => {
    serve();
    await renderAs(me('admin'));
    mocked.put.mockRejectedValue(httpError(400, 'Este registro já está com status attending.'));

    fireEvent.change(barberSelect('Ana Souza'), { target: { value: 'b1' } });
    fireEvent.click(row('Ana Souza').getByRole('button', { name: 'Atribuir barbeiro' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Este registro já está com status attending.');
    expect(screen.getByRole('row', { name: 'Ana Souza' })).toBeTruthy();
  });
});

describe('AdminQueue: cancelar', () => {
  it('pede confirmação; Voltar não chama a API; Confirmar tira da fila', async () => {
    serve();
    await renderAs(me('barber', 'u1'));
    mocked.put.mockResolvedValue({ data: {} });

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar Bia Lima' }));
    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(mocked.put).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar Bia Lima' }));
    expect(screen.getByText('Tirar Bia Lima da fila?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect((await screen.findByRole('status')).textContent).toBe('Bia Lima saiu da fila.');
    expect(mocked.put).toHaveBeenCalledWith('/queue/w2/cancel');
    expect(screen.queryByRole('row', { name: 'Bia Lima' })).toBeNull();
  });

  it('o 404 aparece e a linha fica', async () => {
    serve();
    await renderAs(me('admin'));
    mocked.put.mockRejectedValue(httpError(404, 'Registro na fila não encontrado.'));

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar Ana Souza' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect((await screen.findByRole('alert')).textContent).toBe('Registro na fila não encontrado.');
    expect(screen.getByRole('row', { name: 'Ana Souza' })).toBeTruthy();
  });
});
