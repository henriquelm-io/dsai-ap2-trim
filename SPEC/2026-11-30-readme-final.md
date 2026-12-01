# README final da AP2 (2026-11-30)

> Complementa: SPEC/2026-11-28-readme-atualizacao.md
> Issue: #128

## O quê e por quê

O `README.md` foi medido e atualizado pela última vez em 28/11, sobre `44a381f` (merge do #116).
Depois disso entraram a guarda do `/admin` (#120), as comissões (#122), a fila walk-in no painel
(#124), a gestão de usuários com histórico e a migração `0005` (#126), além das sessões (#127).
As métricas, as funcionalidades e a estrutura do README não mostram nada disso, e não há uma lista
das rotas da API.

A atualização é só de documentação, sem código:

1. **Métricas da AP2**, refeitas sobre a `origin/main` do dia, com o comando ao lado de cada número:
   - `cloc` com o comando da seção (com `--not-match-f`), uma tabela por linguagem e a saída
     completa num `<details>`;
   - `jscpd` com o comando do job `duplicacao` da CI: percentual, linhas, clones e por formato;
   - commits e merges desde `95c79b5`, e PRs mergeados (`gh pr list --state merged`);
   - trailers contados de dois jeitos: por texto (`Agent:`/`Spec:` em qualquer parágrafo) e pelo
     parser do git (`%(trailers)`), com a explicação da diferença (16 commits de 16/11 têm as
     linhas fora do último parágrafo);
   - autoria com e sem merges, frequência (dias por semana ISO e mediana de linhas por commit),
     CI, gitleaks e produção (`/health` com o commit da `main`).
2. **Funcionalidades, rotas e como rodar** até o #126: painel completo, fila walk-in, gestão de
   usuários e histórico, comissões, guarda do `/admin` e migrações `0004` e `0005`. Uma seção nova
   lista as rotas da API por módulo, com quem pode chamar cada uma, e as rotas do frontend.
3. **Estrutura do projeto**, no fim do README: árvore gerada a partir do `git ls-files`, sem
   `node_modules`, `dist` e `prompts/sessoes/*.jsonl`, até 3 níveis, com uma linha por pasta
   principal.
4. Os links internos do README (âncoras e arquivos) são conferidos.

## Critérios de aceitação

- [ ] Os blocos "📦 AP1 — dupla original" ficam iguais aos da `main` antes deste PR.
- [ ] Cada número das métricas vem de um comando mostrado ao lado, sobre o commit citado, sem
  arredondar para cima.
- [ ] As duas contagens de trailers aparecem, com a explicação dos 16 commits de 16/11.
- [ ] Todo PR mergeado até a medição aparece uma vez na tabela "O que mudou no fork".
- [ ] A tabela de rotas tem todas as rotas declaradas nos `router.py` e em `main.py`.
- [ ] A árvore da estrutura sai do `git ls-files`, com até 3 níveis.
- [ ] Toda âncora `#...` do README existe, e todo link relativo aponta para um arquivo versionado.
- [ ] `python3 scripts/custos.py --check` passa e a CI fica verde.

## Fora do escopo

- Código, testes, CI, `docs/PASSAGEM.md`, `CUSTOS.md`, `NOTAS.md` e as specs da AP1.
- A sessão deste trabalho, que o Henrique acrescenta ao PR.
- O link `file:///` do bloco da AP1, que está assim no original.

## Rollback

- Código: `git revert -m 1 <sha-do-merge>` numa branch, por PR (nunca `push --force`).
- Migração: nenhuma.
- Deploy: nenhum efeito além do README.
