import React, { useState } from 'react';
import AdminForm, { FormField } from '../AdminForm';
import BarberProfileNotice from './BarberProfileNotice';
import type { NewUserInput } from '../../hooks/useAdminUsers';
import { ROLE_LABELS, ROLES, type UserRole } from '../../utils/roles';
import { cleanNewUser, validateNewUser } from '../../utils/userValidation';
import styles from '../services/Services.module.css';

// Formulário "Novo usuário" do painel (SPEC/2026-11-30-admin-usuarios-gestao.md): nome, e-mail e
// perfil. A senha é gerada pelo servidor. Pede confirmação antes de criar.

type Props = {
  /** Cria a conta. Quem chamou fecha o formulário e mostra a senha. */
  onCreate: (input: NewUserInput) => Promise<unknown>;
  onCancel: () => void;
};

const NewUserForm = ({ onCreate, onCancel }: Props) => {
  const [fields, setFields] = useState<NewUserInput>({ full_name: '', email: '', role: 'client' });

  const set = (key: keyof NewUserInput) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields((current) => ({ ...current, [key]: event.target.value }));

  const save = async () => {
    await onCreate(cleanNewUser(fields));
    return true;
  };

  return (
    <AdminForm
      title="Novo usuário"
      submitLabel="Criar usuário"
      errorFallback="Não foi possível criar o usuário."
      validate={() => validateNewUser(fields)}
      save={save}
      onCancel={onCancel}
      confirm={() =>
        `Criar a conta de ${fields.full_name.trim()} como ${ROLE_LABELS[fields.role]}? ` +
        'Uma senha temporária será gerada.'
      }
    >
      <FormField id="usuario-nome" label="Nome">
        <input id="usuario-nome" value={fields.full_name} onChange={set('full_name')} autoComplete="off" />
      </FormField>

      <FormField id="usuario-email" label="E-mail">
        <input id="usuario-email" type="email" value={fields.email} onChange={set('email')} autoComplete="off" />
      </FormField>

      <FormField id="usuario-perfil" label="Perfil">
        <select id="usuario-perfil" value={fields.role} onChange={set('role')}>
          {ROLES.map((role: UserRole) => (
            <option key={role} value={role}>{ROLE_LABELS[role]}</option>
          ))}
        </select>
      </FormField>

      {fields.role === 'barber' && (
        <div className={styles.wide}>
          <BarberProfileNotice />
        </div>
      )}
    </AdminForm>
  );
};

export default NewUserForm;
