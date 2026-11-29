import { describe, expect, it } from 'vitest';
import { areaFor, CHANGE_PASSWORD_PATH, CLIENT_AREA_PATH, homeFor, pathAfterLogin } from './afterLogin';

// SPEC/2026-11-25-admin-usuarios.md: a troca obrigatória vem antes de entrar.

describe('pathAfterLogin', () => {
  it.each([
    ['client', '/'],
    ['barber', '/admin'],
    ['admin', '/admin'],
  ] as const)('%s sem troca pendente vai para %s', (role, path) => {
    expect(homeFor(role)).toBe(path);
    expect(pathAfterLogin({ role, must_change_password: false })).toBe(path);
  });

  it.each(['client', 'barber', 'admin'] as const)('%s com a troca pendente vai para a troca de senha', (role) => {
    expect(pathAfterLogin({ role, must_change_password: true })).toBe(CHANGE_PASSWORD_PATH);
  });
});

// SPEC/2026-11-28-painel-so-equipe.md: pelo painel, o cliente vai para a própria conta.
describe('areaFor', () => {
  it.each([
    ['client', CLIENT_AREA_PATH],
    ['barber', '/admin'],
    ['admin', '/admin'],
  ] as const)('%s vai para %s', (role, path) => {
    expect(areaFor(role)).toBe(path);
    expect(pathAfterLogin({ role, must_change_password: false }, areaFor)).toBe(path);
  });

  it('a troca pendente vem antes da área do perfil', () => {
    expect(pathAfterLogin({ role: 'client', must_change_password: true }, areaFor)).toBe(CHANGE_PASSWORD_PATH);
  });
});
