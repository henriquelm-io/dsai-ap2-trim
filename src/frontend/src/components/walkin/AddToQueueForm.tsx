import React, { useState } from 'react';
import type { QueueEntry, QueueInput, QueueBarber, ServiceOption } from '../../hooks/useWalkinQueue';
import { fitsTrimmed } from '../../utils/textValidation';
import AdminForm, { FormField } from '../AdminForm';

// "Adicionar à fila" no painel (SPEC/2026-11-29-fila-walkin.md): nome, serviço e, se o cliente
// quiser, um barbeiro. Quem usa mostra o resultado e fecha o formulário.

export const NAME_MAX = 150;
export const NAME_ERROR = `Informe o nome do cliente (até ${NAME_MAX} caracteres).`;
export const SERVICE_ERROR = 'Escolha o serviço.';

type Fields = { name: string; serviceId: string; barberId: string };

type Props = {
  services: ServiceOption[];
  barbers: QueueBarber[];
  onSave: (input: QueueInput) => Promise<QueueEntry>;
  onCancel: () => void;
};

export function validateQueueFields(fields: Fields): string | null {
  if (!fitsTrimmed(fields.name, NAME_MAX)) return NAME_ERROR;
  if (!fields.serviceId) return SERVICE_ERROR;
  return null;
}

const AddToQueueForm = ({ services, barbers, onSave, onCancel }: Props) => {
  const [fields, setFields] = useState<Fields>({ name: '', serviceId: '', barberId: '' });

  const set = (key: keyof Fields) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setFields((current) => ({ ...current, [key]: event.target.value }));

  const save = async () => {
    await onSave({
      customer_name: fields.name.trim(),
      requested_service_id: fields.serviceId,
      requested_barber_id: fields.barberId || null,
    });
    return true;
  };

  return (
    <AdminForm
      title="Adicionar à fila"
      submitLabel="Adicionar"
      errorFallback="Não foi possível adicionar à fila."
      validate={() => validateQueueFields(fields)}
      save={save}
      onCancel={onCancel}
    >
      <FormField id="fila-nome" label="Nome do cliente" wide>
        <input id="fila-nome" value={fields.name} onChange={set('name')} />
      </FormField>

      <FormField id="fila-servico" label="Serviço">
        <select id="fila-servico" value={fields.serviceId} onChange={set('serviceId')}>
          <option value="">Escolha o serviço</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      </FormField>

      <FormField id="fila-barbeiro" label="Barbeiro pedido">
        <select id="fila-barbeiro" value={fields.barberId} onChange={set('barberId')}>
          <option value="">Qualquer um</option>
          {barbers.map((b) => (
            <option key={b.id} value={b.id}>{b.full_name}</option>
          ))}
        </select>
      </FormField>
    </AdminForm>
  );
};

export default AddToQueueForm;
