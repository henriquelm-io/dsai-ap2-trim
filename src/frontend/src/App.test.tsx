// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from './api';
import App from './App';
import { httpError } from './testUtils/httpError';

// SPEC/2026-11-28-painel-so-equipe.md: a rota /admin/* do App passa pelo guarda de perfil. O
// cliente vai para a própria conta sem ver o painel; admin e barbeiro entram.

vi.mock('./api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() }, logout: vi.fn() }));
const mockedGet = api.get as unknown as ReturnType<typeof vi.fn>;

const me = (role: string, extra = {}) => ({
  id: 'u1', email: 'u1@teste.com', full_name: 'Pessoa', role, phone: null, avatar_url: null,
  email_verified: true, must_change_password: false, ...extra,
});

function openAt(path: string, meResponse: () => Promise<unknown>) {
  mockedGet.mockImplementation((url: string) => (url === '/auth/me' ? meResponse() : Promise.resolve({ data: [] })));
  window.history.pushState({}, '', path);
  render(<App />);
}

beforeEach(() => mockedGet.mockReset());
afterEach(cleanup);

describe('App: rota /admin', () => {
  it.each(['/admin', '/admin/conta', '/admin/loja'])('o cliente em %s vai para /conta sem ver o painel', async (path) => {
    openAt(path, () => Promise.resolve({ data: me('client') }));

    await waitFor(() => expect(window.location.pathname).toBe('/conta'));
    expect(screen.queryByText('Trim Admin')).toBeNull();
    expect(screen.queryByText('Painel Principal')).toBeNull();
  });

  it.each(['admin', 'barber'])('o %s entra no painel', async (role) => {
    openAt('/admin', () => Promise.resolve({ data: me(role) }));

    expect(await screen.findByText('Trim Admin')).toBeTruthy();
    expect(window.location.pathname).toBe('/admin');
  });

  it('sem login, vai para o login do painel', async () => {
    openAt('/admin', () => Promise.reject(httpError(401)));

    expect(await screen.findByText('Acesso Profissional')).toBeTruthy();
    expect(window.location.pathname).toBe('/admin/login');
    expect(screen.queryByText('Trim Admin')).toBeNull();
  });

  it('com a senha temporária pendente, vai para a troca de senha', async () => {
    openAt('/admin', () => Promise.resolve({ data: me('barber', { must_change_password: true }) }));

    await waitFor(() => expect(window.location.pathname).toBe('/trocar-senha'));
    expect(screen.queryByText('Trim Admin')).toBeNull();
  });
});

// SPEC/2026-11-29-fila-walkin.md: a fila pública fica em /fila, com o item "Fila" no menu do site.
describe('App: rota /fila', () => {
  it('mostra a fila pública sem login', async () => {
    openAt('/fila', () => Promise.reject(httpError(401)));

    expect(await screen.findByRole('heading', { name: 'Fila de espera' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Fila' })).toBeTruthy();
    await waitFor(() => expect(mockedGet).toHaveBeenCalledWith('/queue/live'));
  });
});
