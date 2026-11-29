# Fila walk-in: a equipe põe na fila, atribui e cancela pelo painel (2026-11-29)

> Complementa: SPEC/2026-09-29-walkin.md (a fila da AP1, somente leitura),
> SPEC/2026-11-25-cliente-sem-conta.md (a fila sem erros 500, #69) e
> SPEC/2026-11-28-painel-so-equipe.md (o guarda do painel)
> Issue: #123

## O quê e por quê

O backend da fila de espera está pronto e testado (#69, PR #83), mas nenhuma tela o usa. Só o
Painel Principal do admin lê `GET /api/queue/live` e mostra os nomes mascarados, sem ações. A
recepção não consegue pôr o cliente na fila, puxá-lo para a cadeira nem tirá-lo dela, e o cliente
não vê a própria posição.

Além disso, o `/live` não devolve o `id` (`WalkInLiveResponse`), e nenhuma outra rota lista a fila,
então o painel não teria como chamar `assign` e `cancel`.

Como diz a spec da AP1, **só a equipe põe o cliente na fila**: o `POST /api/queue` continua
restrito a barbeiro e admin. O cliente vê a fila pública, com o nome mascarado e a posição.

Valor: a recepção organiza quem chega sem horário, e quem espera acompanha a fila na TV ou no
celular.

## Backend

### Nova rota: `GET /api/queue` (barbeiro ou admin)

- A fila **de hoje** (no fuso da barbearia, como o `/live`) com status `waiting`, em ordem de
  posição.
- Cada item tem os campos do `WalkInResponse` (`id`, `customer_name`, `user_id`,
  `requested_service_id`, `requested_barber_id`, `status`, `position`, `joined_at`,
  `finished_at`) e mais:
  - `service_name`: o nome do serviço pedido;
  - `requested_barber_name`: o nome do barbeiro pedido, ou `null` ("Qualquer um").
- Permissões, com a dependência `get_current_barber_or_admin` das outras rotas da equipe:
  - sem token: **403** `Not authenticated` (a convenção da API desde o #77: sem token é 403);
  - token inválido ou expirado: **401**;
  - cliente: **403**;
  - barbeiro e admin: **200**.

### Correção: 404 para um `id` desconhecido

`PUT /api/queue/{id}/assign` e `PUT /api/queue/{id}/cancel` com um `id` que não existe respondiam
**400** `Registro na fila não encontrado.`, porque o service lançava `ValueError`. Passam a
responder **404** com a mesma mensagem (o service lança `NotFound`, como já faz para serviço e
barbeiro desconhecidos). Os outros 400 (registro que não está esperando) continuam iguais.

### Divergência registrada, não alterada

A spec da AP1 diz que o `assign` cria o agendamento com status `IN_PROGRESS`. O backend cria com
`CONFIRMED` (`WalkInService.assign_to_barber`), que é o status que o caixa e o "Finalizar" do
barbeiro já aceitam. Esta spec **não** muda isso: a divergência fica registrada aqui e em
`docs/PASSAGEM.md` (problemas conhecidos), para uma decisão futura.

## Frontend

### Fila pública (`/fila`)

- Item "Fila" no menu do site.
- Lista de `GET /queue/live`: a posição, o nome mascarado e a hora de entrada (`Entrou às 14:05`,
  no fuso da barbearia).
- Vazia: `Ninguém na fila agora.`
- Carrega de novo sozinha a cada **10 s**, sem piscar "Carregando...". Um erro nessa nova carga
  mantém a última lista. O erro da primeira carga aparece com "Tentar de novo".
- Sem botão de entrar: quem põe na fila é a recepção.

### Painel: Fila de espera (`/admin/fila`, admin e barbeiro)

- Item "Fila de espera" no menu, para admin e barbeiro.
- **Adicionar à fila** (`AdminForm` e `FormField`): nome (obrigatório, até 150 caracteres),
  serviço (os ativos de `GET /services`, obrigatório) e barbeiro pedido (os ativos de
  `GET /barbers`, ou "Qualquer um"). Envia `POST /queue`. Sucesso:
  `Ana Souza entrou na fila (posição 3).` O erro da API (404, 422) aparece no formulário.
- **A fila** (`GET /queue`): posição, nome, serviço, barbeiro pedido ("Qualquer um" quando não há)
  e hora de entrada. Vazia: `Ninguém na fila agora.` Carrega de novo a cada **10 s**, como a
  pública.
- **Atribuir barbeiro**, em cada linha:
  - admin: escolhe o barbeiro num seletor, que começa no barbeiro pedido (ou vazio);
  - barbeiro: o seletor só tem ele mesmo (o backend só deixa puxar para a própria cadeira). Sem
    perfil de barbeiro entre os ativos, a linha mostra `Perfil de barbeiro não encontrado.` e não
    tem o botão.
  - Sem barbeiro escolhido: `Escolha um barbeiro.`, sem chamar a API.
  - Sucesso: a linha sai da fila e aparece `Ana Souza foi para a cadeira de João Silva.`
- **Cancelar**, com confirmação no lugar (`ConfirmButton`): `Tirar Ana Souza da fila?`.
  "Confirmar" envia `PUT /queue/{id}/cancel`, a linha sai e aparece `Ana Souza saiu da fila.`
  "Voltar" não chama a API.
- O erro da API numa ação (400, 403, 404) aparece no topo da tela, e a linha continua na fila.

### Painel Principal

- A lista "Fila de Espera (Ao Vivo)" do admin passa a usar o mesmo componente e o mesmo hook da
  fila pública (com a nova carga a cada 10 s).

### Reaproveitamento (jscpd ≤ 5%)

- Carga: `useApiResource`; a nova carga periódica num hook genérico (`usePolling`), usado pela
  fila pública e pela da equipe.
- Tela: `AdminForm` e `FormField`, `ConfirmButton`, `LoadState` e `ActionFeedback`,
  `useRowAction`, `AdminShared.module.css`; barbeiros ativos de `useBarberNames`.
- A lista mascarada é um componente só, usado na página pública e no Painel Principal.

## Critérios de aceitação

pytest (backend) e vitest (frontend, com a API simulada) que falham se a mudança for desfeita:

- [ ] `GET /api/queue`: 200 para barbeiro e admin, com `id`, `service_name` e
      `requested_barber_name`; só quem espera hoje, por posição; 403 sem token e para o cliente;
      401 com token inválido.
- [ ] `assign` e `cancel` de um `id` desconhecido respondem 404 `Registro na fila não encontrado.`
- [ ] Hook: carrega `/queue/live` e `/queue`; carrega de novo a cada 10 s sem voltar a
      "carregando"; adicionar, atribuir e cancelar chamam as rotas certas, atualizam a lista e
      sobem o erro da API.
- [ ] `/fila`: mostra posição, nome mascarado e hora; vazia mostra a mensagem; o erro da carga
      aparece; não há botão de entrar.
- [ ] Painel: admin e barbeiro veem o item e a tela; o cliente não chega ao painel. Adicionar
      envia nome, serviço e barbeiro; a validação não chama a API; o erro da API aparece.
      Atribuir manda o barbeiro escolhido (o barbeiro só a si mesmo) e tira a linha; "Cancelar"
      pede confirmação, "Voltar" não chama a API; o erro da API aparece e a linha fica.
- [ ] `docs/PASSAGEM.md`: a Fila walk-in sai dos próximos passos, citando o PR, e a divergência
      `CONFIRMED` x `IN_PROGRESS` entra nos problemas conhecidos.

## Fora do escopo

- O cliente entrar na fila sozinho (o `POST` continua só da equipe).
- Mudar o status do agendamento criado pelo `assign` (`CONFIRMED`).
- Estimativa de tempo de espera e notificação "sua vez chegou".
- Atualização em tempo real por WebSocket: a tela consulta a API a cada 10 s.
- Uma tela de TV em tela cheia: a `/fila` serve para a TV e para o celular.

## Rollback

- Código: `git revert -m 1 <sha-do-merge>` numa branch, por PR (nunca `push --force`).
- Migração: não há.
- Deploy: redeploy do commit anterior do `trim-api` e do `trim-web` no Render (Rollback no deploy
  anterior).
