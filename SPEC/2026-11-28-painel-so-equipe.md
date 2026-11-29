# Painel /admin só para admin e barbeiro (2026-11-28)

> Complementa: SPEC/2026-11-25-admin-usuarios.md (para onde vai quem acabou de entrar)
> Issue: #119

## O quê e por quê
A rota `/admin/*` do frontend abria o painel para qualquer conta logada: o `Dashboard` só
conferia se `GET /auth/me` respondia. As abas de admin conferem o perfil e a API responde 403
ao cliente, mas um cliente ainda via a casca do painel, a visão geral e "Minha conta" em
`/admin/conta`. No login profissional (`/admin/login`), a conta de cliente recebia "Acesso
negado" e ficava parada na tela.

Solução: um guarda de rota reutilizável, `RequireRole`, que carrega o usuário logado com o
`useAccount` e só renderiza o conteúdo para os perfis permitidos. O painel recebe o usuário do
guarda, sem buscar `/auth/me` de novo. O login profissional com conta de cliente leva para a
área do cliente.

## Critérios de aceitação
- [ ] `RequireRole` recebe os perfis permitidos e o caminho de login, e:
  - sem login (401/403 em `/auth/me`), leva para o caminho de login (`/admin/login` no painel);
  - enquanto carrega, mostra só "Carregando...";
  - num erro de rede ou do servidor, mostra a mensagem de erro, sem o conteúdo;
  - com a senha temporária pendente, leva para `/trocar-senha`;
  - com um perfil fora da lista, leva para a área desse perfil (`/conta` para o cliente);
  - com um perfil da lista, renderiza o conteúdo com o usuário carregado.
- [ ] `/admin/*` usa o guarda com `admin` e `barber`: o cliente vai para `/conta` sem que o
  painel seja renderizado nem por um instante.
- [ ] Admin e barbeiro entram no painel e veem as mesmas abas de antes.
- [ ] Em `/admin/login`, a conta de cliente guarda o token e vai para `/conta` (ou para a troca
  de senha, se ela estiver pendente). Admin e barbeiro continuam indo para `/admin`.
- [ ] Testes do Vitest para cada caso acima, que falham com a mudança revertida.

## Fora do escopo
- Backend: as rotas de admin já respondem 403 ao cliente (`get_current_admin` e
  `get_current_barber_or_admin` em `src/backend/modules/auth/dependencies.py`). Nada muda lá.
- Um contexto global de autenticação (React Context): o guarda usa o hook que já existe.
- O login do cliente (`/login`) continua recusando as contas de profissional.

## Rollback
- Código: `git revert -m 1 <sha-do-merge>` numa branch, por PR (nunca `push --force`).
- Migração: nenhuma.
- Deploy: redeploy do commit anterior no Render (Rollback no deploy anterior do serviço).
