import type { LiveQueueItem, QueueBarber, StaffQueueItem } from '../hooks/useWalkinQueue';

// Itens da fila de espera para os testes (SPEC/2026-11-29-fila-walkin.md).

export function makeLiveItem(position: number, name = 'Ana***'): LiveQueueItem {
  return { customer_name_masked: name, position, joined_at: '2026-11-29T17:05:00Z' };
}

export function makeStaffItem(id: string, overrides: Partial<StaffQueueItem> = {}): StaffQueueItem {
  return {
    id,
    customer_name: 'Ana Souza',
    user_id: null,
    requested_service_id: 's1',
    requested_barber_id: null,
    status: 'waiting',
    position: 1,
    joined_at: '2026-11-29T17:05:00Z',
    finished_at: null,
    service_name: 'Corte',
    requested_barber_name: null,
    ...overrides,
  };
}

export const JOAO: QueueBarber = { id: 'b1', user_id: 'u1', full_name: 'João Silva' };
export const PEDRO: QueueBarber = { id: 'b2', user_id: 'u2', full_name: 'Pedro Lima' };
