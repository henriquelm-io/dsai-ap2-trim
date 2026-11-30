// Validação da conta nova criada pelo admin (SPEC/2026-11-30-admin-usuarios-gestao.md), com as
// regras do backend (UserCreateRequest em src/backend/modules/auth/schemas.py). Cada função
// devolve a mensagem de erro, ou null quando o valor serve.

import type { NewUserInput } from '../hooks/useAdminUsers';
import { validateFullName } from './profileValidation';

export const EMAIL_ERROR = 'Informe um e-mail válido, como nome@exemplo.com';

/** Algo antes e depois do "@", com um ponto no domínio e sem espaços no meio. */
export function validateEmail(email: string): string | null {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? null : EMAIL_ERROR;
}

/** O primeiro problema da conta nova, na ordem do formulário, ou null. */
export function validateNewUser(input: NewUserInput): string | null {
  return validateFullName(input.full_name) ?? validateEmail(input.email);
}

/** A conta como a API recebe: nome e e-mail sem os espaços das pontas. */
export function cleanNewUser(input: NewUserInput): NewUserInput {
  return { full_name: input.full_name.trim(), email: input.email.trim(), role: input.role };
}
