// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { makeLiveItem } from '../../testUtils/walkin';
import LiveQueueList from './LiveQueueList';

// SPEC/2026-11-29-fila-walkin.md: a fila pública, com o nome mascarado.

afterEach(cleanup);

describe('LiveQueueList', () => {
  it('mostra posição, nome mascarado e hora de entrada no fuso da barbearia', () => {
    render(<LiveQueueList items={[makeLiveItem(1, 'Ana***'), makeLiveItem(2, 'Bia***')]} />);

    const items = within(screen.getByRole('list', { name: 'Fila de espera' })).getAllByRole('listitem');
    expect(items.map((li) => li.textContent)).toEqual(['Ana***Entrou às 14:051º', 'Bia***Entrou às 14:052º']);
  });

  it('vazia mostra a mensagem', () => {
    render(<LiveQueueList items={[]} />);

    expect(screen.getByText('Ninguém na fila agora.')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });
});
