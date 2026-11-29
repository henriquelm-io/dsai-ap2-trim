// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { QueueBarber, StaffQueueItem } from '../../hooks/useWalkinQueue';
import { JOAO, PEDRO, makeStaffItem } from '../../testUtils/walkin';
import StaffQueueTable, { CHOOSE_BARBER } from './StaffQueueTable';

// SPEC/2026-11-29-fila-walkin.md: a fila da equipe, com "Atribuir barbeiro" e "Cancelar".

const ANA = makeStaffItem('w1');
const BIA = makeStaffItem('w2', {
  customer_name: 'Bia Lima', position: 2, service_name: 'Barba', requested_barber_id: 'b2', requested_barber_name: 'Pedro Lima',
});

afterEach(cleanup);

function renderTable(items: StaffQueueItem[], barbers: QueueBarber[] = [JOAO, PEDRO], busyId: string | null = null) {
  const onAssign = vi.fn();
  const onCancel = vi.fn();
  render(
    <StaffQueueTable items={items} barbers={barbers} noBarbers="Sem barbeiro." busyId={busyId} onAssign={onAssign} onCancel={onCancel} />,
  );
  return { onAssign, onCancel };
}

const row = (name: string) => within(screen.getByRole('row', { name }));
const select = (name: string) => screen.getByRole('combobox', { name: `Barbeiro para ${name}` }) as HTMLSelectElement;

describe('StaffQueueTable', () => {
  it('mostra posição, cliente, serviço, barbeiro pedido e hora', () => {
    renderTable([ANA, BIA]);

    const cells = (name: string) => row(name).getAllByRole('cell').slice(0, 5).map((c) => c.textContent);
    expect(cells('Ana Souza')).toEqual(['1º', 'Ana Souza', 'Corte', 'Qualquer um', '14:05']);
    expect(cells('Bia Lima')).toEqual(['2º', 'Bia Lima', 'Barba', 'Pedro Lima', '14:05']);
  });

  it('vazia mostra a mensagem', () => {
    renderTable([]);
    expect(screen.getByText('Ninguém na fila agora.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('o seletor começa no barbeiro pedido, e atribuir manda o escolhido', () => {
    const { onAssign } = renderTable([ANA, BIA]);
    expect(select('Bia Lima').value).toBe('b2');
    expect(select('Ana Souza').value).toBe('');

    fireEvent.change(select('Ana Souza'), { target: { value: 'b1' } });
    row('Ana Souza').getByRole('button', { name: 'Atribuir barbeiro' }).click();

    expect(onAssign).toHaveBeenCalledWith(ANA, JOAO);
  });

  it('sem barbeiro escolhido, avisa e não atribui', () => {
    const { onAssign } = renderTable([ANA]);
    fireEvent.click(screen.getByRole('button', { name: 'Atribuir barbeiro' }));

    expect(screen.getByRole('alert').textContent).toBe(CHOOSE_BARBER);
    expect(onAssign).not.toHaveBeenCalled();
  });

  it('com um só barbeiro (o barbeiro logado), ele já vem escolhido', () => {
    const { onAssign } = renderTable([BIA], [JOAO]);
    expect(select('Bia Lima').value).toBe('b1');

    fireEvent.click(screen.getByRole('button', { name: 'Atribuir barbeiro' }));
    expect(onAssign).toHaveBeenCalledWith(BIA, JOAO);
  });

  it('sem barbeiros, mostra a mensagem no lugar do botão', () => {
    renderTable([ANA], []);
    expect(screen.getByText('Sem barbeiro.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Atribuir barbeiro' })).toBeNull();
  });

  it('cancelar pede confirmação; Voltar não cancela e Confirmar cancela', () => {
    const { onCancel } = renderTable([ANA, BIA]);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar Ana Souza' }));
    expect(screen.getByText('Tirar Ana Souza da fila?')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }));
    expect(onCancel).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar Ana Souza' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(onCancel).toHaveBeenCalledWith(ANA);
  });

  it('a linha ocupada desabilita os botões dela', () => {
    renderTable([ANA, BIA], [JOAO, PEDRO], 'w1');
    expect((row('Ana Souza').getByRole('button', { name: 'Atribuir barbeiro' }) as HTMLButtonElement).disabled).toBe(true);
    expect((row('Bia Lima').getByRole('button', { name: 'Atribuir barbeiro' }) as HTMLButtonElement).disabled).toBe(false);
  });
});
