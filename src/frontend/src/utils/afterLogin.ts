import type { UserRole } from './roles';

// Para onde vai quem acabou de entrar (SPEC/2026-11-25-admin-usuarios.md): quem está com uma
// senha temporária troca a senha antes de tudo; os outros vão para a área do seu perfil.

export const CHANGE_PASSWORD_PATH = '/trocar-senha';
export const CLIENT_AREA_PATH = '/conta';

/** Área inicial do perfil: o cliente no site, o admin e o barbeiro no painel. */
export function homeFor(role: UserRole): string {
  return role === 'client' ? '/' : '/admin';
}

/**
 * Área do perfil para quem entra pelo painel ou tenta abrir uma tela de outro perfil: o cliente
 * na própria conta, o admin e o barbeiro no painel (SPEC/2026-11-28-painel-so-equipe.md).
 */
export function areaFor(role: UserRole): string {
  return role === 'client' ? CLIENT_AREA_PATH : '/admin';
}

export function pathAfterLogin(
  user: { role: UserRole; must_change_password?: boolean },
  home: (role: UserRole) => string = homeFor,
): string {
  return user.must_change_password ? CHANGE_PASSWORD_PATH : home(user.role);
}
