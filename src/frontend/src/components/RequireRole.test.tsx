// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import api from '../api';
import { httpError, networkError } from '../testUtils/httpError';
import { STAFF_ROLES } from '../utils/roles';
import RequireRole from './RequireRole';

// SPEC/2026-11-28-painel-so-equipe.md: o painel só renderiza para admin e barbeiro; os outros
// casos levam para o login, a troca de senha ou a área do cliente, sem mostrar o conteúdo.

vi.mock('../api', () => ({ default: { get: vi.fn() } }));
const mockedGet = api.get as unknown as ReturnType<typeof vi.fn>;

const me = (role: string, extra = {}) => ({
  id: 'u1', email: 'u1@teste.com', full_name: 'Pessoa', role, must_change_password: false, ...extra,
});

const content = vi.fn((user: { full_name: string; role: string }) => (
  <p>painel de {user.full_name} ({user.role})</p>
));

function renderGuard() {
  render(
    <MemoryRouter initialEntries={['/admin/loja']}>
      <Routes>
        <Route
          path="/admin/*"
          element={<RequireRole roles={STAFF_ROLES} loginPath="/admin/login">{content}</RequireRole>}
        />
        <Route path="/admin/login" element={<p>login profissional</p>} />
        <Route path="/conta" element={<p>área do cliente</p>} />
        <Route path="/trocar-senha" element={<p>troca de senha</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mockedGet.mockReset();
  content.mockClear();
});
afterEach(cleanup);

describe('RequireRole', () => {
  it.each(['admin', 'barber'])('o %s vê o conteúdo com o usuário carregado', async (role) => {
    mockedGet.mockResolvedValue({ data: me(role) });
    renderGuard();

    expect(await screen.findByText(`painel de Pessoa (${role})`)).toBeTruthy();
    expect(mockedGet).toHaveBeenCalledWith('/auth/me');
  });

  it('o cliente vai para a própria conta sem o conteúdo ser renderizado', async () => {
    mockedGet.mockResolvedValue({ data: me('client') });
    renderGuard();

    expect(await screen.findByText('área do cliente')).toBeTruthy();
    expect(content).not.toHaveBeenCalled();
  });

  it('enquanto carrega, mostra só "Carregando..."', () => {
    mockedGet.mockReturnValue(new Promise(() => {}));
    renderGuard();

    expect(screen.getByText('Carregando...')).toBeTruthy();
    expect(content).not.toHaveBeenCalled();
  });

  it.each([401, 403])('sem login (%s), vai para o login do painel', async (code) => {
    mockedGet.mockRejectedValue(httpError(code));
    renderGuard();

    expect(await screen.findByText('login profissional')).toBeTruthy();
    expect(content).not.toHaveBeenCalled();
  });

  it('num erro de rede, mostra a mensagem sem o conteúdo', async () => {
    mockedGet.mockRejectedValue(networkError());
    renderGuard();

    expect((await screen.findByRole('alert')).textContent).toBeTruthy();
    expect(content).not.toHaveBeenCalled();
  });

  it.each(['admin', 'client'])('o %s com a senha temporária pendente vai para a troca', async (role) => {
    mockedGet.mockResolvedValue({ data: me(role, { must_change_password: true }) });
    renderGuard();

    expect(await screen.findByText('troca de senha')).toBeTruthy();
    expect(content).not.toHaveBeenCalled();
  });
});
