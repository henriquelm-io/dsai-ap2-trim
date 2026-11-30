import { describe, expect, it } from 'vitest';
import { cleanNewUser, EMAIL_ERROR, validateEmail, validateNewUser } from './userValidation';

// SPEC/2026-11-30-admin-usuarios-gestao.md: a conta nova criada pelo admin.

const VALID = { full_name: 'Bruno Lima', email: 'bruno@teste.com', role: 'barber' as const };

describe('validateEmail', () => {
  it.each(['bruno@teste.com', '  bruno.lima@barbearia.com.br '])('aceita %j', (email) => {
    expect(validateEmail(email)).toBeNull();
  });

  it.each(['', 'bruno', 'bruno@teste', '@teste.com', 'bru no@teste.com'])('recusa %j', (email) => {
    expect(validateEmail(email)).toBe(EMAIL_ERROR);
  });
});

describe('validateNewUser', () => {
  it('conta válida não tem problema', () => {
    expect(validateNewUser(VALID)).toBeNull();
  });

  it('confere o nome antes do e-mail', () => {
    expect(validateNewUser({ ...VALID, full_name: ' B ', email: 'x' })).toBe('Nome deve ter no mínimo 2 caracteres');
    expect(validateNewUser({ ...VALID, email: 'x' })).toBe(EMAIL_ERROR);
  });
});

describe('cleanNewUser', () => {
  it('tira os espaços das pontas do nome e do e-mail', () => {
    expect(cleanNewUser({ full_name: '  Bruno ', email: ' bruno@teste.com ', role: 'client' })).toEqual({
      full_name: 'Bruno',
      email: 'bruno@teste.com',
      role: 'client',
    });
  });
});
