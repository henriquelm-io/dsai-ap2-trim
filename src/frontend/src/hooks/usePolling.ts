import { useEffect } from 'react';

// Nova carga periódica e silenciosa de uma lista que já está na tela, sem voltar a "Carregando..."
// (a fila de espera, SPEC/2026-11-29-fila-walkin.md). Um erro numa dessas cargas mantém os dados
// que já estavam. `load` e `onData` precisam ser estáveis, como no useApiResource.

export function usePolling<T>(load: () => Promise<T>, onData: (data: T) => void, intervalMs: number, enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    const timer = setInterval(() => {
      load()
        .then((data) => {
          if (active) onData(data);
        })
        .catch(() => undefined);
    }, intervalMs);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [load, onData, intervalMs, enabled]);
}
