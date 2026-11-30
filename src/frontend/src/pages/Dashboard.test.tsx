// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import type { AccountUser } from '../hooks/useAccount';
import type { UserRole } from '../utils/roles';
import Dashboard from './Dashboard';

// SPEC/2026-11-25-admin-usuarios.md: a aba "Usuários" existe só para o admin. Quem não é da
// equipe, ou tem a senha temporária pendente, nem chega ao painel: o guarda da rota barra antes
// (SPEC/2026-11-28-painel-so-equipe.md, testado em App.test.tsx e RequireRole.test.tsx).

vi.mock('../api', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn() }, logout: vi.fn() }));
const mockedGet = api.get as unknown as ReturnType<typeof vi.fn>;

const me = (role: UserRole): AccountUser => ({
  id: 'u1', email: 'u1@teste.com', full_name: 'Pessoa', role, phone: null, avatar_url: null,
  email_verified: true, must_change_password: false,
});

function renderAt(path: string, user: AccountUser) {
  mockedGet.mockImplementation((url: string) => {
    if (url === '/auth/users') {
      return Promise.resolve({ data: { users: [], total: 0, page: 1, per_page: 20, total_pages: 0 } });
    }
    return Promise.resolve({ data: [] });
  });
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/*" element={<Dashboard user={user} />} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => mockedGet.mockReset());
afterEach(cleanup);

const requested = (url: string) => mockedGet.mock.calls.some(([called]) => called === url);

// SPEC/2026-11-26-painel-barbeiros.md, SPEC/2026-11-26-painel-despesas.md,
// SPEC/2026-11-26-painel-trim-club.md, SPEC/2026-11-26-painel-fidelidade.md e
// SPEC/2026-11-26-painel-estoque.md: as abas "Barbeiros", "Despesas", "Trim Club", "Fidelidade"
// e "Loja & Estoque" seguem a mesma regra.
describe.each([
  ['Usuários', '👥 Usuários', '/admin/usuarios', '/auth/users'],
  ['Barbeiros', '💈 Barbeiros', '/admin/barbeiros', '/barbers/admin'],
  ['Despesas', '💸 Despesas', '/admin/despesas', '/expenses'],
  ['Trim Club', '👑 Trim Club', '/admin/trim-club', '/subscriptions/users'],
  ['Fidelidade', '🎁 Fidelidade', '/admin/fidelidade', '/loyalty/wallets'],
  ['Loja & Estoque', '📦 Loja & Estoque', '/admin/loja', '/products/admin/all'],
])('Dashboard: aba %s', (link, heading, path, apiUrl) => {
  it(`o admin vê o item no menu e a tela em ${path}`, async () => {
    renderAt(path, me('admin'));

    expect(await screen.findByRole('link', { name: link })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: heading })).toBeTruthy();
    expect(requested(apiUrl)).toBe(true);
  });

  it.each(['barber', 'client'] as const)('o perfil %s não vê o item nem a tela', async (role) => {
    renderAt(path, me(role));

    expect(await screen.findByRole('link', { name: 'Minha conta' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: link })).toBeNull();
    expect(screen.queryByRole('heading', { name: heading })).toBeNull();
    expect(requested(apiUrl)).toBe(false);
  });
});

// SPEC/2026-11-26-painel-galeria.md: a aba "Galeria" é do admin e do barbeiro, que enviam fotos;
// a moderação (/gallery/pending) é só do admin.
describe('Dashboard: aba Galeria', () => {
  it.each([
    ['admin', true],
    ['barber', false],
  ] as const)('o %s vê o item no menu e a tela em /admin/galeria', async (role, moderates) => {
    renderAt('/admin/galeria', me(role));

    expect(await screen.findByRole('link', { name: 'Galeria' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: '📸 Galeria' })).toBeTruthy();
    expect(requested('/gallery/pending')).toBe(moderates);
  });

  it('o cliente não vê o item nem a tela', async () => {
    renderAt('/admin/galeria', me('client'));

    expect(await screen.findByRole('link', { name: 'Minha conta' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Galeria' })).toBeNull();
    expect(screen.queryByRole('heading', { name: '📸 Galeria' })).toBeNull();
    expect(requested('/gallery/tags')).toBe(false);
  });
});

// SPEC/2026-11-28-painel-comissoes.md: "Minhas comissões" é só do barbeiro; o admin vê as de todos
// no Financeiro.
describe('Dashboard: aba Minhas comissões', () => {
  it('o barbeiro vê o item no menu e a tela em /admin/comissoes', async () => {
    renderAt('/admin/comissoes', me('barber'));

    expect(await screen.findByRole('link', { name: 'Minhas comissões' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: '💰 Minhas comissões' })).toBeTruthy();
    expect(requested('/finance/commissions/me')).toBe(true);
  });

  it('o admin vê as comissões no Financeiro', async () => {
    renderAt('/admin/financeiro', me('admin'));

    expect(await screen.findByRole('region', { name: 'Comissões' })).toBeTruthy();
    expect(requested('/finance/commissions')).toBe(true);
  });

  it('o admin não vê o item nem a tela', async () => {
    renderAt('/admin/comissoes', me('admin'));

    expect(await screen.findByRole('link', { name: 'Financeiro' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Minhas comissões' })).toBeNull();
    expect(screen.queryByRole('heading', { name: '💰 Minhas comissões' })).toBeNull();
    expect(requested('/finance/commissions/me')).toBe(false);
  });

  it('o barbeiro não vê as comissões do Financeiro', async () => {
    renderAt('/admin/financeiro', me('barber'));

    expect(await screen.findByRole('link', { name: 'Minhas comissões' })).toBeTruthy();
    expect(screen.queryByRole('region', { name: 'Comissões' })).toBeNull();
    expect(requested('/finance/commissions')).toBe(false);
  });
});

// SPEC/2026-11-29-fila-walkin.md: "Fila de espera" é do admin e do barbeiro; o Painel Principal do
// admin mostra a fila pública.
describe('Dashboard: aba Fila de espera', () => {
  it.each(['admin', 'barber'] as const)('o %s vê o item no menu e a tela em /admin/fila', async (role) => {
    renderAt('/admin/fila', me(role));

    expect(await screen.findByRole('link', { name: 'Fila de espera' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: '⏳ Fila de espera' })).toBeTruthy();
    expect(requested('/queue')).toBe(true);
  });

  it('o cliente não vê o item nem a tela', async () => {
    renderAt('/admin/fila', me('client'));

    expect(await screen.findByRole('link', { name: 'Minha conta' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Fila de espera' })).toBeNull();
    expect(screen.queryByRole('heading', { name: '⏳ Fila de espera' })).toBeNull();
    expect(requested('/queue')).toBe(false);
  });

  it('o Painel Principal do admin mostra a fila pública', async () => {
    renderAt('/admin', me('admin'));

    expect(await screen.findByText('Ninguém na fila agora.')).toBeTruthy();
    expect(requested('/queue/live')).toBe(true);
  });
});
