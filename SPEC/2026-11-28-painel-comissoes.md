# Painel: comissões do admin e do barbeiro (2026-11-28)

> Complementa: SPEC/2026-11-25-financeiro-correcoes.md (as rotas de comissões que esta tela usa),
> SPEC/2026-09-29-financeiro.md e SPEC/2026-11-28-painel-so-equipe.md (o guarda do painel)
> Issue: #121

## O quê e por quê

O caixa gera uma comissão para o barbeiro a cada atendimento cobrado, e o backend lista e marca
as comissões como pagas (#59), mas nenhuma tela usa essas rotas. O dono não sabe quanto deve a
cada barbeiro nem registra o acerto, e o barbeiro não vê o que tem a receber.

Esta spec entrega, só no frontend:

| Tela | Quem | Rota |
|---|---|---|
| Resumo das pendentes por barbeiro | admin | `GET /api/finance/commissions` |
| Comissões de um barbeiro (pendentes e pagas) | admin | `GET /api/finance/commissions/{barber_id}?only_pending=false` |
| Pagar as pendentes do período | admin | `PUT /api/finance/commissions/pay` (`{barber_id, commission_ids}`) |
| Minhas comissões | barbeiro | `GET /api/finance/commissions/me` |

O que o backend faz (`FinanceService`): a lista vem da mais recente para a mais antiga; o
pagamento marca `is_paid = true` e `paid_at = agora` só nas comissões **pendentes** do barbeiro
entre os ids enviados, devolve as que marcou, e responde 400
`Nenhuma comissão pendente encontrada com esses IDs.` quando não marca nenhuma. A rota `/me`
responde 404 `Perfil de barbeiro não encontrado.` para quem não tem perfil de barbeiro.

**Período:** nenhuma das rotas recebe datas. O filtro é feito na tela, pelo dia de `created_at`
no fuso da barbearia (`America/Sao_Paulo`), com "De" e "Até" inclusivos; vazio não filtra. O
pagamento manda os ids das pendentes do período escolhido.

Valor: o dono vê quanto deve e registra o acerto; o barbeiro confere o que vai receber.

## Regras da tela

### Componente comum (admin e barbeiro)

- Filtro "De" e "Até" (o mesmo componente do filtro de despesas).
- Totais do período: **Pendente** e **Pago**, em `R$ 1.234,50`, somados em centavos.
- Tabela: data (`26/11/2026`), valor, situação ("Pendente" ou "Paga", com o selo do painel) e
  "Paga em" (data do pagamento, ou "—").
- Período invertido: `A data inicial não pode ser depois da data final.`, sem lista nem totais.
- Sem comissões no período: `Nenhuma comissão no período.`
- Carregando, erro com a mensagem da API e "Tentar de novo".

### Admin: Financeiro (`/admin/financeiro`)

- Abaixo dos cartões do resumo, a seção "Comissões":
  - **Pendentes por barbeiro:** nome, quantidade e valor, na ordem da API, com "Ver" em cada
    linha (escolhe o barbeiro). Vazio: `Nenhuma comissão pendente.`
  - **Barbeiro:** seletor com todos os barbeiros (`GET /barbers/admin`). Até escolher:
    `Escolha um barbeiro para ver as comissões.`
  - Com o barbeiro escolhido: o componente comum e o botão "Pagar comissões".
- **Pagar comissões** abre o formulário do painel (`AdminForm`) com o resumo do que será pago.
  - Sem pendentes no período: `Nenhuma comissão pendente no período.`, sem chamar a API.
  - Com pendentes, pede confirmação antes de gravar:
    `Pagar R$ 75,00 a João Silva, de 01/11/2026 a 30/11/2026 (3 comissões)?` O período sai como
    `de X a Y`, `a partir de X`, `até Y` ou `em todo o período`.
  - Confirmar manda o barbeiro e os ids; as comissões devolvidas passam a "Paga" na lista, sem
    recarregar, e o resumo por barbeiro é carregado de novo. Mensagem:
    `Comissões pagas: R$ 75,00 a João Silva.`
  - O erro da API (400) aparece no formulário.

### Barbeiro: Minhas comissões (`/admin/comissoes`)

- Item "Minhas comissões" no menu, só para o barbeiro. A rota também só existe para ele.
- O componente comum, sem botão de pagar. O 404 sem perfil de barbeiro aparece como erro da carga.
- O admin não vê esse item; o barbeiro não vê as comissões do Financeiro (que já é só do admin).

### Reaproveitamento (jscpd ≤ 5%)

- Carga: `useApiResource`; tela: `LoadState`, `ActionFeedback`, `AdminForm` (com `confirm`),
  `StatusBadge`, `AdminShared.module.css`; valores: `formatPrice`; datas: `shopToday` e
  `formatShopDate`.
- O filtro de período sai de `ExpenseFilters` para um componente `PeriodFilter`, usado pelas
  despesas e pelas comissões.
- Admin e barbeiro usam o mesmo `CommissionsView` (filtro, totais e tabela).

## Critérios de aceitação

Testes vitest (com a API simulada) que falham se a tela for desfeita:

- [ ] Hook: carrega `/finance/commissions/{id}` com `only_pending=false` e `/finance/commissions/me`;
      o pagamento manda `PUT /finance/commissions/pay` e troca as comissões devolvidas na lista;
      erros da API viram o erro da carga ou sobem para quem chamou.
- [ ] Período e totais: o filtro usa o dia no fuso da barbearia (uma comissão às 23:30 de Brasília,
      02:30 UTC do dia seguinte, conta no dia de Brasília) e as pontas são inclusivas; os totais
      pendente e pago somam em centavos.
- [ ] Admin: o resumo por barbeiro aparece; "Ver" ou o seletor carregam as comissões do barbeiro;
      a confirmação mostra barbeiro, período e valor; confirmar manda só as pendentes do período e
      a lista mostra "Paga"; "Voltar" não chama a API; o 400 aparece; sem pendentes, nem chama.
- [ ] Barbeiro: vê "Minhas comissões" no menu e a tela, sem "Pagar comissões"; o admin não vê o
      item; o 404 aparece como erro.
- [ ] Período invertido mostra o erro e esconde o pagamento.
- [ ] O filtro de despesas continua igual (testes do `ExpenseFilters` e do painel de despesas).

## Fora do escopo

- Backend: nenhuma rota nova ou alterada; o período é filtrado na tela.
- Detalhe do atendimento de cada comissão (a resposta só traz a transação).
- Pagar comissões escolhidas uma a uma: o pagamento é sempre o das pendentes do período.
- Desfazer um pagamento.

## Rollback

- Código: `git revert -m 1 <sha-do-merge>` numa branch, por PR (nunca `push --force`).
- Migração: não há.
- Deploy: redeploy do commit anterior do `trim-web` no Render (Rollback no deploy anterior).
