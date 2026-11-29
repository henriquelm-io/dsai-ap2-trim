import { useCallback } from 'react';
import api from '../api';
import { useApiResource } from './useApiResource';

// Comissões dos barbeiros (SPEC/2026-11-28-painel-comissoes.md), sobre as rotas de
// /finance/commissions (SPEC/2026-11-25-financeiro-correcoes.md). O admin vê o resumo das
// pendentes, as comissões de um barbeiro e paga; o barbeiro vê só as dele. As ações lançam o erro
// da API, para quem chamou mostrar a mensagem.

export type Commission = {
  id: string;
  barber_id: string;
  transaction_id: string;
  /** O backend serializa o Decimal como texto, com 2 casas ("25.50"). */
  amount: string;
  is_paid: boolean;
  created_at: string;
  paid_at: string | null;
};

export type PendingSummary = {
  barber_id: string;
  barber_name: string;
  pending_count: number;
  pending_amount: string;
};

const BASE = '/finance/commissions';

const loadSummary = async () => (await api.get<PendingSummary[]>(BASE)).data;
const loadMine = async () => (await api.get<Commission[]>(`${BASE}/me`)).data;
const noBarber = async () => [] as Commission[];

/** Pendentes agrupadas por barbeiro, do maior valor para o menor (admin). */
export const usePendingSummary = () =>
  useApiResource(loadSummary, [] as PendingSummary[], 'Não foi possível carregar o resumo das comissões.');

const LIST_ERROR = 'Não foi possível carregar as comissões.';

/** Comissões do barbeiro logado, pendentes e pagas (barbeiro). */
export const useMyCommissions = () => useApiResource(loadMine, [] as Commission[], LIST_ERROR);

/** Comissões pendentes e pagas de um barbeiro, e o pagamento (admin). Sem barbeiro, a lista é vazia. */
export function useBarberCommissions(barberId: string) {
  const load = useCallback(
    async () =>
      barberId
        ? (await api.get<Commission[]>(`${BASE}/${barberId}`, { params: { only_pending: false } })).data
        : noBarber(),
    [barberId],
  );
  const resource = useApiResource(load, [] as Commission[], LIST_ERROR);
  const { setData } = resource;

  /** Marca as comissões como pagas e troca, na lista, as que o backend devolveu. */
  const pay = useCallback(
    async (ids: string[]) => {
      const { data: paid } = await api.put<Commission[]>(`${BASE}/pay`, { barber_id: barberId, commission_ids: ids });
      const byId = new Map(paid.map((c) => [c.id, c]));
      setData((current) => current.map((c) => byId.get(c.id) ?? c));
      return paid;
    },
    [barberId, setData],
  );

  return { ...resource, pay };
}
