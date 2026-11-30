# Painel do admin: criar usuário, desativar sem agendamentos órfãos e histórico (2026-11-30)

> Complementa: SPEC/2026-11-25-admin-usuarios.md (que deixou "criar usuários" fora do escopo) e
> SPEC/2026-11-25-auth-admin-usuarios.md
> Issue: #125

## O quê e por quê

A aba **Usuários** (#99/#100) lista, troca o perfil, ativa, desativa e gera a senha temporária.
Faltam três coisas:

1. **Criar usuário.** Hoje, para cadastrar um barbeiro, a pessoa se cadastra como cliente e o admin
   a promove depois.
2. **Desativar sem deixar agendamentos órfãos.** `PUT /api/auth/users/{id}/status` desativa a conta
   de um barbeiro sem conferir os agendamentos futuros. Pela aba Barbeiros
   (`BarberService.update_barber`), a mesma desativação é recusada com 400. As duas portas
   precisam da mesma regra.
3. **Histórico.** Não há registro de quem mudou o perfil, desativou ou gerou a senha de uma conta.

## Decisões

### A) Criar usuário

- **`POST /api/auth/users`** (só admin), com `full_name`, `email` e `role` (`admin`, `barber` ou
  `client`). Nome e perfil seguem as regras do cadastro e da troca de perfil.
- **Senha:** gerada por `generate_temporary_password` (a mesma do #100), devolvida uma vez na
  resposta 201 (`{user, temporary_password, message}`) com `Cache-Control: no-store`. Nenhum log
  recebe a senha. A conta nasce com `must_change_password = true`: o primeiro login obriga a troca,
  como na senha temporária.
- **E-mail não verificado:** o admin não confirmou que a pessoa é dona do e-mail. Ela pode pedir a
  verificação depois (`POST /verify-email/resend`). Nenhum token de verificação é criado aqui.
- **E-mail já usado:** **409** `Já existe um usuário com este e-mail.` A comparação ignora
  maiúsculas e espaços nas pontas (o e-mail é gravado sem os espaços). Duas criações simultâneas
  com o mesmo e-mail também terminam em 409 (a restrição `unique` do banco).
- **Perfil de barbeiro:** criar com `role = barber` só cria a conta. O perfil de barbeiro (comissão,
  serviços e escala) continua sendo criado na aba Barbeiros, como na promoção (#35). A tela avisa
  e leva para lá.

### B) Desativar a conta de um barbeiro

- Ao desativar uma conta ativa (`is_active = false`) que tem perfil de barbeiro, o servidor conta
  os agendamentos futuros dele com `BarberService.count_open_appointments` (pendentes ou
  confirmados que ainda não começaram). Havendo algum, responde **400** com a mesma mensagem da
  aba Barbeiros: `O barbeiro tem N agendamento(s) futuro(s). Cancele ou remaneje antes de
  desativá-lo.` Nada muda (nem a conta nem as sessões).
- A conferência vale com o perfil de barbeiro ativo ou desativado: os agendamentos continuam
  presos à conta.
- A mensagem passa a sair de um método só de `BarberService` (`ensure_can_deactivate`), usado pela
  aba Barbeiros e pela aba Usuários. A regra da aba Barbeiros não muda.

### C) Histórico das ações do admin

- **Tabela nova `user_admin_events`** (migração `0005`, com downgrade): `id`, `user_id` (conta
  alvo), `admin_id` (quem agiu), `action`, `detail` (opcional) e `created_at`.
- **Ações** (`action`): `created`, `role_changed`, `activated`, `deactivated` e
  `temporary_password`. O `detail` traz o perfil na criação (`perfil Barbeiro`) e a troca no
  perfil alterado (`Cliente → Barbeiro`). **A senha nunca é gravada.**
- **Mesma transação:** o evento entra no mesmo `commit` da ação. Ação recusada (400, 404, 409) não
  grava evento. Pedido que não muda nada (o mesmo perfil, ativar uma conta já ativa) também não.
- **`GET /api/auth/users/{id}/history`** (só admin): lista do mais recente para o mais antigo, com
  `admin_name`. Id desconhecido: 404. Conta sem eventos: lista vazia.
- **Tela:** botão "Histórico" em cada linha (inclusive a do próprio admin, que pode ter sido
  alterada por outro admin). A lista mostra data e hora no fuso da barbearia
  (`formatShopDateTime`), a ação, o detalhe e o admin.

### Frontend reaproveitado

- `AdminForm` com `confirm` e `FormField` no formulário "Novo usuário";
- `TemporaryPassword` (#100) para mostrar a senha uma vez com "Copiar";
- `StatusBadge`, `useRowAction`, `LoadState`, `useApiResource` e `AdminShared.module.css`.

## Critérios de aceitação

### Backend
1. [ ] `POST /users` (admin) responde 201 com o usuário (perfil pedido, ativo,
   `must_change_password = true`, e-mail não verificado), a senha e `Cache-Control: no-store`. A
   senha entra no login, e o login exige a troca.
2. [ ] E-mail já usado (inclusive com outras maiúsculas) responde 409; nome curto, e-mail inválido
   ou perfil inválido, 422; nenhum usuário é criado.
3. [ ] `POST /users` sem token responde 403; cliente e barbeiro, 403.
4. [ ] A senha criada não aparece em nenhum registro de log nem na tabela de eventos.
5. [ ] Desativar pela aba Usuários a conta de um barbeiro com agendamento futuro responde 400 com a
   mensagem acima, e a conta continua ativa; com agendamentos passados ou cancelados, desativa.
6. [ ] Criar, mudar o perfil, ativar, desativar e gerar a senha temporária gravam um evento cada,
   com o admin e o detalhe; a ação recusada e a que não muda nada não gravam.
7. [ ] `GET /users/{id}/history` devolve os eventos do mais recente para o mais antigo, com o nome
   do admin; id desconhecido, 404; sem token, cliente e barbeiro, 403.
8. [ ] A migração `0005` cria a tabela e o downgrade a remove; modelos e banco migrado não
   divergem.

### Frontend
9. [ ] "Novo usuário" abre o formulário (nome, e-mail, perfil). Campos inválidos mostram o erro sem
   chamar a API; os válidos pedem confirmação e chamam `POST /auth/users`. O erro da API (409)
   aparece no formulário.
10. [ ] Criado, o formulário fecha, a lista recarrega e a senha aparece uma vez com "Copiar".
11. [ ] Com o perfil Barbeiro, o formulário e o quadro da senha avisam que o perfil de barbeiro é
    criado na aba Barbeiros, com um link para `/admin/barbeiros`.
12. [ ] "Histórico" mostra os eventos da conta com data e hora no fuso da barbearia, o admin e o
    detalhe; "Nenhuma ação registrada." quando vazio; erro com "Tentar de novo".
13. [ ] Testes vitest do hook, dos componentes e da página.

## Fora do escopo

- **Excluir usuário.** A desativação preserva o histórico: agendamentos, comissões, transações do
  caixa, pontos de fidelidade e os próprios eventos desta spec apontam para o usuário. Apagar a
  conta quebraria ou apagaria esses registros.
- Editar nome, e-mail ou telefone de outra conta pelo painel.
- Enviar a senha por e-mail (o envio de e-mail ainda não existe).
- Criar o perfil de barbeiro junto com a conta.
- Paginação do histórico e eventos de ações que não são do admin (login, troca da própria senha).
- Registrar no histórico as ações anteriores a esta spec.

## Rollback

- Código: `git revert -m 1 <sha-do-merge>` numa branch, por PR (nunca `push --force`).
- Migração: `alembic downgrade 0004`, junto com o revert do PR (apaga a tabela de eventos).
- Deploy: redeploy do commit anterior no Render (Rollback no deploy anterior do serviço).
