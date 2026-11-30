import { useCallback } from 'react';
import api from '../api';
import { useApiResource } from './useApiResource';
import { usePolling } from './usePolling';

// Fila de espera (walk-in), SPEC/2026-11-29-fila-walkin.md. A fila pública (`/queue/live`) traz o
// nome mascarado; a da equipe (`/queue`) traz o id, o serviço e o barbeiro pedido. As duas carregam
// de novo a cada QUEUE_REFRESH_MS. As ações lançam o erro da API, para quem chamou mostrar.

export const QUEUE_REFRESH_MS = 10_000;

export type LiveQueueItem = { customer_name_masked: string; position: number; joined_at: string };

export type StaffQueueItem = {
  id: string;
  customer_name: string;
  user_id: string | null;
  requested_service_id: string;
  requested_barber_id: string | null;
  status: 'waiting' | 'attending' | 'cancelled';
  position: number;
  joined_at: string;
  finished_at: string | null;
  service_name: string;
  requested_barber_name: string | null;
};

/** O que `POST /queue` devolve: o item sem os nomes do serviço e do barbeiro. */
export type QueueEntry = Omit<StaffQueueItem, 'service_name' | 'requested_barber_name'>;

export type QueueInput = { customer_name: string; requested_service_id: string; requested_barber_id: string | null };

/** Serviço ativo, como `GET /services` devolve (só o que o formulário usa). */
export type ServiceOption = { id: string; name: string };

/** Barbeiro ativo, como `GET /barbers` devolve: o `user_id` acha o perfil do barbeiro logado. */
export type QueueBarber = { id: string; user_id: string; full_name: string };

const loadLive = async () => (await api.get<LiveQueueItem[]>('/queue/live')).data;
const loadStaff = async () => (await api.get<StaffQueueItem[]>('/queue')).data;
const loadServices = async () => (await api.get<ServiceOption[]>('/services')).data;
const loadBarbers = async () => (await api.get<QueueBarber[]>('/barbers')).data;

/** Carga com "carregando" e erro, e depois a nova carga periódica enquanto a lista está na tela. */
function usePolledQueue<T>(load: () => Promise<T[]>, fallbackError: string) {
  const resource = useApiResource(load, [] as T[], fallbackError);
  usePolling(load, resource.setData, QUEUE_REFRESH_MS, resource.status === 'ready');
  return resource;
}

/** A fila pública, com os nomes mascarados. */
export const useLiveQueue = () => usePolledQueue(loadLive, 'Não foi possível carregar a fila.');

/** Os serviços ativos, para o formulário "Adicionar à fila". */
export const useActiveServices = () =>
  useApiResource(loadServices, [] as ServiceOption[], 'Não foi possível carregar os serviços.');

/** Os barbeiros ativos, para o barbeiro pedido e a atribuição. */
export const useQueueBarbers = () =>
  useApiResource(loadBarbers, [] as QueueBarber[], 'Não foi possível carregar os barbeiros.');

/** A fila da equipe e as ações: adicionar, atribuir a um barbeiro e cancelar. */
export function useStaffQueue() {
  const resource = usePolledQueue<StaffQueueItem>(loadStaff, 'Não foi possível carregar a fila.');
  const { setData } = resource;

  const without = useCallback(
    (id: string) => setData((current) => current.filter((item) => item.id !== id)),
    [setData],
  );

  /** Põe na fila e carrega a fila de novo (a resposta não traz os nomes). Se só a nova carga
   * falhar, o cliente já entrou: a próxima carga periódica o mostra, e não há erro para repetir. */
  const add = useCallback(
    async (input: QueueInput) => {
      const { data: created } = await api.post<QueueEntry>('/queue', input);
      await loadStaff().then(setData, () => undefined);
      return created;
    },
    [setData],
  );

  /** Puxa para a cadeira do barbeiro; a linha sai da fila. */
  const assign = useCallback(
    async (id: string, barberId: string) => {
      await api.put(`/queue/${id}/assign`, { barber_id: barberId });
      without(id);
    },
    [without],
  );

  /** Tira da fila. */
  const cancel = useCallback(
    async (id: string) => {
      await api.put(`/queue/${id}/cancel`);
      without(id);
    },
    [without],
  );

  return { ...resource, add, assign, cancel };
}
