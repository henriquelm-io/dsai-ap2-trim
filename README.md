# Trim ✂️ — Gestão Completa para Barbearias

#### 🆕 AP2 — fork

> **AP2 — Fork da plataforma web do repositório da AP1 (Desenvolvimento de Software Apoiado por IA, 2026.4 — UFPA)**

> **URL Pública:** [https://trim-web.onrender.com](https://trim-web.onrender.com)

Nesta AP2, estamos inserindo melhorias, novos recursos e correções de erros utilizando agentes de IA.

Repositório original (AP1): [Gusttacosta/dsai-ap1-trim](https://github.com/Gusttacosta/dsai-ap1-trim). As regras de trabalho da AP2 estão em [`AGENTS.md`](AGENTS.md).

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> > **AP1 — Desenvolvimento de Software Apoiado por IA (2026.4 — UFPA)**
> 
> > **URL Pública:** [https://dsai-ap1-trim-frontend-production.up.railway.app](https://dsai-ap1-trim-frontend-production.up.railway.app)
> 
> Plataforma web de gestão para barbearias: agendamento online, controle de time, catálogo de serviços, venda de produtos, assinaturas/planos recorrentes, financeiro e CRM de clientes — tudo em um só lugar.

## 👥 Integrantes da Dupla

#### 🆕 AP2 — fork

- **Integrante 1:** Jordhan Henrique Lima (GitHub: [@henriquelm-io](https://github.com/henriquelm-io))
- **Integrante 2:** Severino Sobrinho (GitHub: [@Severino-Sobrinho](https://github.com/Severino-Sobrinho))

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> - **Integrante 1:** [Nome Completo](https://github.com/Gusttacosta) (GitHub: `@Gusttacosta`)
> - **Integrante 2:** [Nome Completo](https://github.com/usuario2) (GitHub: `@usuario2`)

## 🛠️ Stack Tecnológica

#### 🆕 AP2 — fork

- **Frontend:** React 19 + TypeScript + Vite, com React Router e Axios
- **Estilização:** CSS puro (`index.css` global e CSS Modules por página)
- **Testes do frontend:** Vitest (`npm test`)
- **Backend / API:** Python 3.12 + FastAPI, servido pelo Uvicorn
- **ORM / Migrações:** SQLAlchemy 2 assíncrono (`asyncpg`; `psycopg2` para a URL síncrona) e Alembic, com as migrações em `alembic/versions/` (`0001` a `0005`) aplicadas por `scripts/migrate.py` (#6, PR #94; ver [Migrações](#migrações))
- **Banco de Dados:** PostgreSQL (16 na CI; o Render fornece o de produção)
- **Validação e configuração:** Pydantic 2 + pydantic-settings (variáveis do `.env`)
- **Autenticação:** JWT com PyJWT (no lugar do python-jose desde o PR #43) + passlib/bcrypt, com refresh token e logout que revoga a sessão
- **Fuso horário:** `zoneinfo` + `tzdata`, com o fuso da barbearia em `SHOP_TIMEZONE` ([`SPEC/2026-11-18-agendamento-fuso-horario.md`](SPEC/2026-11-18-agendamento-fuso-horario.md))
- **Testes do backend:** pytest + pytest-asyncio + httpx; os testes de banco usam um PostgreSQL em `TEST_DATABASE_URL`
- **Qualidade:** Ruff
- **CI:** GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), em todo push e PR para a `main`, com seis jobs:
  - `backend`: Python 3.12 e PostgreSQL 16 de serviço. Faz o import da aplicação, roda `scripts/custos.py --check` e o `pytest` com cobertura, e o `diff-cover` exige pelo menos 70% de cobertura do código novo;
  - `frontend`: Node 22. Confere que não há URL do Railway em `src/` e roda `npm ci`, `tsc` e `npm test`. O build sem `VITE_API_URL` precisa falhar, e com ela precisa passar;
  - `gitleaks`: procura segredos no histórico inteiro, com as exceções restritas de [`.gitleaks.toml`](.gitleaks.toml);
  - `trailers`: todo commit do PR precisa ter `Agent:` e `Spec:`;
  - `dependencias`: `npm audit` e `pip-audit`, que falham em alertas high e críticos;
  - `duplicacao`: `jscpd` 5.4.3 em `src/`.
- **Hospedagem / Deploy:** Render, pelo Blueprint [`render.yaml`](render.yaml): PostgreSQL (`trim-db`), API (`trim-api`, Web Service Python) e site estático (`trim-web`), com deploy automático a cada push na `main` ([`SPEC/2026-11-16-deploy-render.md`](SPEC/2026-11-16-deploy-render.md))

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> - **Frontend:** React + TypeScript + Vite
> - **Estilização:** Vanilla CSS (CSS Modules)
> - **Backend / API:** Python + FastAPI
> - **ORM / Migrations:** SQLAlchemy + Alembic
> - **Banco de Dados:** PostgreSQL
> - **Validação:** Pydantic
> - **Autenticação:** JWT (python-jose + passlib)
> - **Hospedagem / Deploy:** Vercel (frontend) + Render / Railway (backend + banco)

## 🤖 Ferramentas e Modelos de IA Utilizados

#### 🆕 AP2 — fork

| Ferramenta | Modelo | Utilização Principal |
| :--- | :--- | :--- |
| VS Code (com Remote-SSH) | — | Editor conectado por SSH à VM de desenvolvimento, onde rodam o código, o banco e o agente |
| Claude Code | `claude-opus-5-5`, `claude-haiku-5-5` | Investigação e issues, specs, código, testes, revisão e documentação |

Os modelos são os que aparecem na coluna "Modelos" de [`prompts/sessoes/CUSTOS.md`](prompts/sessoes/CUSTOS.md), que registra os tokens de cada sessão. O `claude-haiku-5-5` foi usado por um subagente da sessão de 10/11, cujo arquivo não está no repositório, e por isso só aparece na nota dessa sessão em [`prompts/sessoes/NOTAS.md`](prompts/sessoes/NOTAS.md). As transcrições ficam em [`prompts/sessoes/`](prompts/sessoes/).

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> | Ferramenta | Modelo | Utilização Principal |
> | :--- | :--- | :--- |
> | Antigravity IDE | Gemini 2.5 Pro / Gemini 3.8 Flash / Claude Opus 4.6 | Planejamento, specs, geração de código e testes |

## 🚀 Como Rodar o Projeto Localmente

#### 🆕 AP2 — fork

### Ambiente do Henrique: VM Debian 13 acessada por SSH

O projeto roda numa VM **Debian 13** no **VirtualBox**, com uma placa em **rede host-only**. O
host acessa a VM por SSH (pelo VS Code com Remote-SSH) e abre o frontend no navegador pelo IP da
VM. Nos comandos abaixo, troque `<ip-da-vm>` pelo IP da VM na rede host-only (`ip -4 addr`) e as
senhas de exemplo por senhas suas.

#### Pré-requisitos

- Python 3.12 ou mais novo (o Debian 13 traz o 3.13; a CI usa o 3.12) com `python3-venv`
- Node.js 20 ou mais novo (a CI usa o 22)
- PostgreSQL (o do Debian 13 é o 17)
- `cloc`, para medir o código novo (ver [Contagem de Linhas](#-contagem-de-linhas-de-código-cloc))

```bash
sudo apt install python3-venv postgresql cloc git
```

#### 1. Código e ambiente Python

```bash
git clone https://github.com/henriquelm-io/dsai-ap2-trim.git
cd dsai-ap2-trim

python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

#### 2. PostgreSQL local, com usuário e banco próprios

```bash
sudo -u postgres psql -c "CREATE USER trim WITH PASSWORD 'senha-de-exemplo';"
sudo -u postgres psql -c "CREATE DATABASE trim_db OWNER trim;"
# Opcional: banco descartável para os testes que precisam de PostgreSQL
sudo -u postgres psql -c "CREATE DATABASE trim_test OWNER trim;"
```

#### 3. `.env`

```bash
cp .env.example .env
```

No `.env`, ajuste pelo menos:

```dotenv
DATABASE_URL=postgresql+asyncpg://trim:senha-de-exemplo@localhost:5432/trim_db
DATABASE_URL_SYNC=postgresql+psycopg2://trim:senha-de-exemplo@localhost:5432/trim_db
SECRET_KEY=troque-por-um-valor-longo-e-aleatorio
CORS_ORIGINS=http://localhost:5173,http://<ip-da-vm>:5173
```

`CORS_ORIGINS` precisa incluir `http://<ip-da-vm>:5173`, porque é dessa origem que o navegador do
host chama a API. O `.env` está no `.gitignore` e nunca vai para o Git.

Todas as variáveis do [`.env.example`](.env.example), que valem também para a seção do Windows:

| Variável | Padrão no `.env.example` | Para que serve |
| :--- | :--- | :--- |
| `DATABASE_URL` / `DATABASE_URL_SYNC` | `postgres:postgres@localhost:5432/trim_db` | Banco da API (`asyncpg`) e URL síncrona (`psycopg2`), usada pelo Alembic |
| `SECRET_KEY` | valor de exemplo | Assina os JWT. Troque por um valor longo e aleatório |
| `ALGORITHM` | `HS256` | Algoritmo dos JWT |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` | Validade do access token, em minutos |
| `APP_NAME` / `APP_ENV` / `DEBUG` | `Trim` / `development` / `true` | Com `APP_ENV=development`, o backend cria as tabelas que faltarem e publica o `/docs` |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Origens do frontend liberadas, separadas por vírgula |
| `HOST` / `PORT` | `0.0.0.0` / `8000` | Endereço do servidor |
| `SEED_SECRET`, `SEED_ADMIN_PASSWORD`, `SEED_DEMO_PASSWORD` | vazias | Seed de demonstração (ver o passo 6). Vazio = rotas de seed desligadas |
| `SHOP_TIMEZONE` | `America/Sao_Paulo` | Fuso da barbearia: o expediente e as datas da tela seguem esse fuso, e o banco guarda UTC |
| `BOOKING_MIN_LEAD_MINUTES` | `0` | Antecedência mínima de um agendamento, em minutos (0 só proíbe o passado) |
| `BOOKING_MAX_DAYS_AHEAD` | `30` | Até quantos dias à frente se pode agendar |

O frontend tem o próprio [`src/frontend/.env.example`](src/frontend/.env.example), só com a
`VITE_API_URL` (ver o passo 5).

#### 4. Backend

```bash
source venv/bin/activate
uvicorn src.backend.main:app --host 0.0.0.0 --port 8001
```

**Migrações (#6).** O esquema vem das migrações do Alembic em `alembic/versions/`. Rode
`python scripts/migrate.py` antes de subir o backend. Num banco vazio, ele cria tudo. Num banco
antigo, criado pelo `create_all`, ele registra a revisão inicial (`stamp 0001`) e aplica só o que vem
depois. Em desenvolvimento (`APP_ENV=development`), o backend ainda cria as tabelas que faltarem ao
iniciar. Em produção, só as migrações mexem no esquema. Para conferir:
`curl http://<ip-da-vm>:8001/health`.

Uma mudança num modelo precisa de uma migração nova:
`alembic revision --autogenerate -m "o que mudou"`. Depois, revise o arquivo gerado.
O teste `tests/test_migracoes.py` falha se os modelos e as migrações divergirem.

##### Migrações

| Revisão | Arquivo | O que faz |
| :--- | :--- | :--- |
| `0001` | `0001_esquema_inicial.py` | Esquema inicial: as 26 tabelas dos modelos, geradas pelo autogenerate (#6, PR #94) |
| `0002` | `0002_sincroniza_producao.py` | Leva aos bancos criados pelo `create_all` a trava de saldo da fidelidade (`balance >= 0`, #73) (#6, PR #94) |
| `0003` | `0003_plano_ilimitado.py` | Plano ilimitado no Trim Club (#16, PR #94) |
| `0004` | `0004_troca_de_senha_obrigatoria.py` | `must_change_password` na conta: a senha temporária obriga a troca no primeiro login (#99, PR #100) |
| `0005` | `0005_historico_acoes_admin.py` | Tabela do histórico das ações do admin sobre cada conta (#125, PR #126) |

Para ver a revisão aplicada no banco: `alembic current`.

#### 5. Frontend

Em outro terminal:

```bash
cd src/frontend
npm install
VITE_API_URL=http://<ip-da-vm>:8001/api npm run dev -- --host 0.0.0.0
```

No host, abra `http://<ip-da-vm>:5173`. A `VITE_API_URL` termina em `/api`. Sem ela, o `npm run dev`
usa `http://localhost:8000/api`, que não é a porta usada aqui; o `npm run build` falha sem ela.

#### 6. Dados de demonstração (seed)

As rotas de seed só existem com `SEED_SECRET` definida ([`SPEC/2026-11-16-seed-seguro.md`](SPEC/2026-11-16-seed-seguro.md)).
No `.env`, defina `SEED_SECRET`, `SEED_ADMIN_PASSWORD` e `SEED_DEMO_PASSWORD`, reinicie o backend e rode:

```bash
curl -X POST http://localhost:8001/api/dev/seed -H "X-Seed-Secret: $SEED_SECRET"
```

Usuários criados: `admin@trim.com` (admin, senha `SEED_ADMIN_PASSWORD`), `carlos@trim.com`
(barbeiro) e `cliente@trim.com` (cliente), estes dois com a senha `SEED_DEMO_PASSWORD`. Rodar de
novo não duplica dados; `POST /api/dev/update_dates` traz as datas de demonstração para hoje.

Por onde entrar depois do seed (as telas estão em [Rotas do frontend](#rotas-do-frontend)):

- **Admin e barbeiro:** `/admin/login`. O painel `/admin` só abre para esses dois perfis
  (`RequireRole`, #119): um cliente que entra por ali vai para `/conta`.
- **Cliente:** `/login`, com a área do cliente em `/conta`.
- **Contas novas pelo painel:** na aba Usuários, o admin cria a conta com uma senha temporária,
  mostrada uma vez; no primeiro login, a pessoa é levada a `/trocar-senha` (#125).
- **Fila pública:** `/fila`, sem login, atualizada a cada 10 s. Quem põe o cliente na fila é a
  equipe, em `/admin/fila` (#123).

#### 7. Testes

```bash
# Backend (sem TEST_DATABASE_URL, os testes de banco são pulados)
TEST_DATABASE_URL=postgresql+asyncpg://trim:senha-de-exemplo@localhost:5432/trim_test pytest -q

# Frontend
cd src/frontend && npm test
```

### Ambiente do Severino: Windows

O projeto roda direto no **Windows 10** (Home, versão 10.0.19045), com backend, frontend e
PostgreSQL na mesma máquina, acessados por `localhost`. Os comandos abaixo são para o
**PowerShell 5.1**, o padrão do Windows 10. No Git Bash valem os comandos da seção do Henrique,
trocando `source venv/bin/activate` por `source venv/Scripts/activate`. Troque as senhas de
exemplo por senhas suas.

#### Pré-requisitos

Versões usadas neste ambiente:

| Ferramenta | Versão | Observação |
| :--- | :--- | :--- |
| Python | 3.12.10 | a CI usa o 3.12 |
| Node.js / npm | 26.13 / 11.20 | qualquer Node 20 ou mais novo serve; a CI usa o 22 |
| PostgreSQL | 17 (instalador oficial) | roda como o serviço `postgresql-x64-17`, que inicia com o Windows |
| Git | 2.56 (Git for Windows) | traz o Git Bash |

O instalador do PostgreSQL não põe o `psql` no `PATH`. Nos comandos abaixo, ele é chamado pelo
caminho completo. Para conferir se o serviço está no ar: `Get-Service postgresql-x64-17`.

O `cloc` não está instalado neste ambiente. A contagem de linhas está na seção
[Contagem de Linhas](#-contagem-de-linhas-de-código-cloc).

#### 1. Código e ambiente Python

```powershell
git clone https://github.com/henriquelm-io/dsai-ap2-trim.git
cd dsai-ap2-trim

python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Se o PowerShell recusar o `Activate.ps1` por causa da política de execução, libere scripts locais
só para o seu usuário com `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. Outra opção é não
ativar o venv e chamar o Python dele direto: `.\venv\Scripts\python.exe -m pip ...`,
`.\venv\Scripts\python.exe -m uvicorn ...` e `.\venv\Scripts\python.exe -m pytest ...`.

#### 2. PostgreSQL local, com usuário e banco próprios

Os comandos pedem a senha do usuário `postgres`, definida na instalação:

```powershell
$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
& $psql -U postgres -c "CREATE USER trim WITH PASSWORD 'senha-de-exemplo';"
& $psql -U postgres -c "CREATE DATABASE trim_db OWNER trim;"
# Opcional: banco descartável para os testes que precisam de PostgreSQL
& $psql -U postgres -c "CREATE DATABASE trim_test OWNER trim;"
```

#### 3. `.env`

```powershell
Copy-Item .env.example .env
```

No `.env`, ajuste pelo menos:

```dotenv
DATABASE_URL=postgresql+asyncpg://trim:senha-de-exemplo@localhost:5432/trim_db
DATABASE_URL_SYNC=postgresql+psycopg2://trim:senha-de-exemplo@localhost:5432/trim_db
SECRET_KEY=troque-por-um-valor-longo-e-aleatorio
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Como tudo roda na mesma máquina, o CORS só precisa liberar o `localhost:5173` do Vite. O `.env`
está no `.gitignore` e nunca vai para o Git.

#### 4. Backend

```powershell
.\venv\Scripts\Activate.ps1
python -m uvicorn src.backend.main:app --port 8000
```

O backend sobe sem nenhuma variável extra desde a correção da #2 (PR #28). Num commit anterior a
ela, a inicialização falha com `UnicodeEncodeError` (os `print` com emoji não cabem no cp1252 do
console). Nesse caso, rode `$env:PYTHONUTF8=1` antes do `uvicorn`.

Como na seção do Henrique, rode `python scripts/migrate.py` antes do `uvicorn`, para aplicar as
migrações do Alembic (ver #6). Para conferir, use `curl.exe http://localhost:8000/health`. No PowerShell 5.1,
`curl` sem `.exe` é um apelido do `Invoke-WebRequest` e não aceita as mesmas opções.

#### 5. Frontend

Em outro terminal:

```powershell
cd src\frontend
npm install
$env:VITE_API_URL="http://localhost:8000/api"; npm run dev
```

Abra `http://localhost:5173`. No `npm run dev`, sem `VITE_API_URL`, o padrão já é
`http://localhost:8000/api`. Definir a variável deixa claro para qual backend o frontend aponta.
O `npm run build` falha sem ela.

**A porta é fixa (ver #11).** O `vite.config.ts` usa `port: 5173` e `strictPort: true`, então não é
preciso passar `--port` nem `--strictPort`. O motivo: no Windows, se o `npm run dev` for encerrado sem Ctrl+C no
próprio terminal (pelo Gerenciador de Tarefas ou fechando a ferramenta que o iniciou), o processo
`node ...vite.js` continua escutando a porta 5173. Sem a porta fixa, o Vite novo subiria em outra
porta sem avisar, e o navegador em `localhost:5173` continua falando com o Vite antigo, que pode
estar apontando para outro backend. Com ela, aparece o erro de porta em uso. Para
achar e encerrar o processo órfão:

```powershell
netstat -ano | findstr :5173
# Confira se o PID da última coluna é mesmo o Vite antes de encerrá-lo
Get-CimInstance Win32_Process -Filter "ProcessId=<pid>" | Select-Object CommandLine
Stop-Process -Id <pid>
```

Para conferir para qual backend o Vite no ar aponta, abra `http://localhost:5173/src/api.ts`: o
`VITE_API_URL` servido precisa ser `http://localhost:8000/api`.

#### 6. Dados de demonstração (seed)

O mesmo da seção do Henrique: defina `SEED_SECRET`, `SEED_ADMIN_PASSWORD` e `SEED_DEMO_PASSWORD` no
`.env`, reinicie o backend e rode, com o valor de `SEED_SECRET` no cabeçalho:

```powershell
curl.exe -X POST http://localhost:8000/api/dev/seed -H "X-Seed-Secret: <valor-de-SEED_SECRET>"
```

#### 7. Testes

```powershell
# Backend (sem TEST_DATABASE_URL, os testes de banco são pulados)
$env:TEST_DATABASE_URL="postgresql+asyncpg://trim:senha-de-exemplo@localhost:5432/trim_test"
python -m pytest -q

# Frontend
cd src\frontend; npm test
```

A suíte do backend tem 1.264 testes (`pytest --collect-only -q`, em 30/11/2026), e a do frontend,
993 testes em 99 arquivos (`npx vitest run`). Os cerca de 13 mil testes gerados da AP1 foram
trocados por testes de integração por módulo (#3).

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> ### Pré-requisitos
> - Python >= 3.11
> - Node.js >= 20 (para o frontend)
> - PostgreSQL (ou Docker)
> 
> ### Backend
> ```bash
> # Clone o repositório
> git clone https://github.com/Gusttacosta/dsai-ap1-trim.git
> cd dsai-ap1-trim
> 
> # Crie e ative o ambiente virtual
> python -m venv venv
> source venv/bin/activate  # Linux/Mac
> .\venv\Scripts\activate   # Windows
> 
> # Instale as dependências
> pip install -r requirements.txt
> 
> # Configure as variáveis de ambiente
> cp .env.example .env
> # Edite o .env com suas credenciais do PostgreSQL
> 
> # Execute as migrations
> alembic upgrade head
> 
> # Execute o servidor de desenvolvimento
> uvicorn src.backend.main:app --reload
> ```
> 
> ### Frontend
> ```bash
> cd src/frontend
> npm install
> npm run dev
> ```

## ☁️ Deploy

#### 🆕 AP2 — fork

### Deploy no Render

O deploy é descrito no Blueprint [`render.yaml`](render.yaml)
(spec: [`SPEC/2026-11-16-deploy-render.md`](SPEC/2026-11-16-deploy-render.md)). No painel do
Render: **New → Blueprint**, escolha este repositório e preencha as variáveis pedidas.

#### As três peças

| Serviço | Tipo | O que faz |
| :--- | :--- | :--- |
| `trim-db` | PostgreSQL (gratuito) | Banco de produção. O esquema vem das migrações do Alembic, aplicadas a cada deploy da API. |
| `trim-api` | Web Service Python 3.12 | `pip install -r requirements.txt`, depois `python scripts/migrate.py && uvicorn src.backend.main:app --host 0.0.0.0 --port $PORT`. O `migrate.py` aplica as migrações pendentes; num banco antigo, criado pelo `create_all`, ele faz antes o `stamp 0001`. Health check em `/health`. Deploy automático a cada push na `main`. |
| `trim-web` | Static Site | Em `src/frontend`: `npm ci && npm run build`, publica `dist`. Rewrite de `/*` para `/index.html` (rotas do React Router). Deploy automático a cada push na `main`. |

#### URLs reais dos serviços

O Render pode acrescentar um sufixo ao nome do serviço quando o nome já está em uso. O frontend
ficou em `https://trim-web.onrender.com`, mas o backend ficou em
**`https://trim-api-ujwo.onrender.com`**, e não em `https://trim-api.onrender.com`. Por isso,
**confira as URLs reais no painel do Render** antes de preencher `CORS_ORIGINS` (no `trim-api`) e
`VITE_API_URL` (no `trim-web`). A `VITE_API_URL` **precisa terminar em `/api`**, por exemplo
`https://trim-api-ujwo.onrender.com/api`.

#### Variáveis

| Serviço | Variável | Valor |
| :--- | :--- | :--- |
| `trim-api` | `PYTHON_VERSION` | `3.12` (no `render.yaml`) |
| `trim-api` | `DATABASE_URL` | Vem do `trim-db` (`postgresql://...`); o backend converte para `asyncpg` e `psycopg2`. |
| `trim-api` | `SECRET_KEY` | Gerada pelo Render. |
| `trim-api` | `APP_ENV` / `DEBUG` | `production` / `false` (no `render.yaml`) |
| `trim-api` | `CORS_ORIGINS` | **Painel.** URL real do `trim-web`: `https://trim-web.onrender.com`. |
| `trim-api` | `SEED_SECRET` | **Painel.** Só durante o seed (ver abaixo). Vazia = rotas de seed respondem 404. |
| `trim-api` | `SEED_ADMIN_PASSWORD` | **Painel.** Senha do admin de demonstração. Vazia = admin não é criado. |
| `trim-api` | `SEED_DEMO_PASSWORD` | **Painel.** Senha do barbeiro e do cliente de demonstração. Vazia = senha aleatória, sem login. |
| `trim-web` | `VITE_API_URL` | **Painel.** URL real do `trim-api` terminando em `/api`: `https://trim-api-ujwo.onrender.com/api`. Lida no build: depois de mudar, faça um novo deploy do `trim-web`. |

As variáveis marcadas como **Painel** têm `sync: false` no `render.yaml`: não há valor no
repositório, e o Render pede o valor ao criar o Blueprint. Nenhum segredo vai para o Git.

#### Conferir o commit no ar

O `/health` devolve o commit que está rodando, lido de `RENDER_GIT_COMMIT`:

```bash
curl https://trim-api-ujwo.onrender.com/health
# {"status":"healthy","app":"Trim","version":"0.1.0","commit":"<sha>"}

git fetch origin && git rev-parse origin/main   # deve ser o mesmo <sha>
```

Fora do Render, `commit` é `"local"`.

#### Popular o banco (seed)

1. Em `trim-api` → **Environment**, defina `SEED_SECRET` com um valor longo e aleatório
   (por exemplo, `python -c "import secrets; print(secrets.token_urlsafe(32))"`), além de
   `SEED_ADMIN_PASSWORD` e `SEED_DEMO_PASSWORD`. Salve e espere o novo deploy terminar.
2. Rode o seed, enviando o segredo no cabeçalho `X-Seed-Secret` (nunca na URL). No exemplo,
   `$SEED_SECRET` é uma variável do seu terminal com o mesmo valor:

   ```bash
   curl -X POST https://trim-api-ujwo.onrender.com/api/dev/seed \
     -H "X-Seed-Secret: $SEED_SECRET"
   ```

   Rodar de novo não duplica dados. Para atualizar para hoje as datas dos dados de demonstração
   (agendamentos, transações, despesas, fila), use `POST /api/dev/update_dates` com o mesmo cabeçalho.
3. **Remova o `SEED_SECRET`** do `trim-api` em **Environment** e salve. Depois do novo deploy,
   as rotas `/api/dev/*` voltam a responder 404. `SEED_ADMIN_PASSWORD` e `SEED_DEMO_PASSWORD`
   podem ser removidas também: o seed não altera usuários que já existem.

#### Observações

- O plano gratuito do Render hiberna a API sem acesso; a primeira requisição depois disso demora.
- O PostgreSQL gratuito do Render expira depois de um período; é preciso recriá-lo (e rodar o
  seed de novo) ou mudar de plano.

A AP1 não tinha uma seção de deploy. O bloco abaixo reúne, sem alterações, as duas linhas do
README original que tratam da hospedagem (a URL pública e a linha de deploy da stack).

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> > **URL Pública:** [https://dsai-ap1-trim-frontend-production.up.railway.app](https://dsai-ap1-trim-frontend-production.up.railway.app)
> 
> - **Hospedagem / Deploy:** Vercel (frontend) + Render / Railway (backend + banco)

## 📈 Métricas da AP2

Medidas em 30/11/2026 sobre a `origin/main` em `88e3f82` (merge do #127), contra a linha de base
da AP1, `95c79b5`. Cada número vem do comando mostrado ao lado dele, sem arredondar para cima: os
percentuais são truncados na segunda casa. A documentação para quem vai manter o projeto está em
[`docs/PASSAGEM.md`](docs/PASSAGEM.md).

### Linhas novas (`cloc`)

Comando, rodado na raiz do repositório:

```bash
cloc --git --diff 95c79b5 origin/main \
  --exclude-dir=node_modules,dist,build,vendor,prompts \
  --not-match-f='(lock|\.min\.|CUSTOS\.md|NOTAS\.md)'
```

No Windows, o `--git` do `cloc` falha, por causa do `tar` do Git Bash e da falta de `unzip`. Nesse
caso, exporte as duas árvores com `git archive 95c79b5 | tar -x -C ap1` e
`git archive origin/main | tar -x -C main`, e rode `cloc --diff ap1 main` com os mesmos filtros.
A medição abaixo foi feita com o `cloc` 2.04, numa VM Debian 13.

`prompts/` só contém `prompts/sessoes/`, e o único lockfile versionado é
`src/frontend/package-lock.json`.

| Linguagem | Arquivos adicionados | Linhas de código adicionadas | Linhas de código modificadas | Linhas de código removidas |
| :--- | ---: | ---: | ---: | ---: |
| TypeScript | 210 | 14.191 | 189 | 89 |
| Python | 62 | 11.836 | 359 | 195.282 |
| Markdown | 66 | 4.929 | 131 | 54 |
| CSS | 2 | 372 | 0 | 0 |
| YAML | 2 | 259 | 0 | 0 |
| TOML | 1 | 31 | 0 | 0 |
| JSON | 0 | 6 | 3 | 0 |
| Text | 0 | 4 | 6 | 0 |
| INI | 1 | 2 | 0 | 0 |
| **Total** | **344** | **31.630** | **688** | **195.425** |

O Markdown é quase todo specs (`SPEC/`) e documentação. Sem Markdown, JSON, YAML e Text (as
linguagens que o comando de [`AGENTS.md`](AGENTS.md) §10 exclui), as linhas de código adicionadas
são **26.432**. Separadas entre aplicação e testes:

| Parte | Python | TypeScript | CSS | TOML + INI | Total |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Testes | 9.042 | 8.353 | — | — | 17.395 |
| Aplicação | 2.794 | 5.838 | 372 | — | 9.004 |
| Configuração | — | — | — | 33 | 33 |
| **Total** | **11.836** | **14.191** | **372** | **33** | **26.432** |

Os testes são `tests/` (Python) e, no frontend, os `*.test.ts`/`*.test.tsx`,
`src/frontend/src/testUtils/` e `vite.config.test.ts`. A linha "Testes" vem do mesmo `cloc --diff`
sobre as árvores exportadas (`ap1` e `main`, como no Windows), só com esses arquivos:

```bash
cloc --diff ap1 main \
  --exclude-dir=node_modules,dist,build,vendor,prompts \
  --not-match-f='(lock|\.min\.|CUSTOS\.md|NOTAS\.md)' \
  --fullpath --match-f='(^|/)(tests|testUtils)/|\.test\.tsx?$'
```

A aplicação é a diferença entre o total e os testes em cada linguagem. Das 195.282 linhas de Python
removidas, 195.137 são dos 13 `tests/test_<módulo>.py` gerados pela AP1, trocados por testes de
integração (#3; ver [`docs/PASSAGEM.md`](docs/PASSAGEM.md#f-decisões)).

<details>
<summary>Saída completa do <code>cloc</code></summary>

```text
github.com/AlDanial/cloc v 2.04  T=3.82 s (112.6 files/s, 107934.4 lines/s)
-------------------------------------------------------------------------------
Language                     files          blank        comment           code
-------------------------------------------------------------------------------
Python
 same                            0              0            573           3127
 modified                       48              0             76            359
 added                          62           4422           1018          11836
 removed                        17          65071         104143         195282
TypeScript
 same                            0              0              4            715
 modified                       15              0              1            189
 added                         210           2869            872          14191
 removed                         0              1              4             89
Markdown
 same                            0              0              0             59
 modified                        2              0              0            131
 added                          66           1123              0           4929
 removed                         0              0              0             54
CSS
 same                            0              0              0            163
 modified                        2              0              1              0
 added                           2             62              8            372
 removed                         0              0              0              0
YAML
 same                            0              0              0              0
 modified                        0              0              0              0
 added                           2             34             27            259
 removed                         0              0              0              0
Text
 same                            0              0              0             23
 modified                        1              0              0              6
 added                           0              0              0              4
 removed                         0              0              0              0
JSON
 same                            0              0              0             23
 modified                        1              0              0              3
 added                           0              0              0              6
 removed                         0              0              0              0
TOML
 same                            0              0              0              0
 modified                        0              0              0              0
 added                           1              5             11             31
 removed                         0              0              0              0
INI
 same                            0              0              0              0
 modified                        0              0              0              0
 added                           1              0              0              2
 removed                         0              0              0              0
-------------------------------------------------------------------------------
SUM:
 same                            0              0            577           4110
 modified                       69              0             78            688
 added                         344           8515           1936          31630
 removed                        17          65072         104147         195425
-------------------------------------------------------------------------------
```

</details>

### Duplicação (`jscpd`)

Mesmo comando e mesma versão do job `duplicacao` da CI
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), sobre a árvore de `origin/main`
(sem `node_modules`):

```bash
npx --yes jscpd@5.4.3 src \
  --ignore "**/node_modules/**,**/dist/**,**/__pycache__/**,**/package-lock.json" \
  --reporters console,markdown --output jscpd-report --exit-code 0
```

Resultado: **2,21% de linhas duplicadas** (661 de 29.893 linhas, 68 clones em 302 arquivos;
2,23% dos tokens, 4.709 de 211.456). Por formato:

| Formato | Arquivos | Linhas | Clones | Linhas duplicadas | Tokens duplicados |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Python | 59 | 9.003 | 24 | 303 (3,37%) | 1.666 (3,19%) |
| TSX | 147 | 13.361 | 32 | 244 (1,83%) | 2.116 (1,99%) |
| TypeScript | 81 | 5.683 | 10 | 98 (1,72%) | 810 (1,93%) |
| CSS | 11 | 1.748 | 2 | 16 (0,92%) | 117 (1,13%) |
| JSON | 2 | 57 | 0 | 0 (0,00%) | 0 (0,00%) |
| Markup | 2 | 41 | 0 | 0 (0,00%) | 0 (0,00%) |
| **Total** | **302** | **29.893** | **68** | **661 (2,21%)** | **4.709 (2,23%)** |

### Commits e PRs

```bash
git rev-list --count 95c79b5..origin/main              # 447
git rev-list --count --no-merges 95c79b5..origin/main  # 353
git rev-list --count --merges 95c79b5..origin/main     # 94
gh pr list --state merged --limit 500 --json number --jq 'length'   # 73
```

- **447 commits** desde `95c79b5`: 353 sem contar merges e 94 merges.
- **73 PRs mergeados**, do #1 ao #127, todos para a `main`. Nenhum PR aberto no momento da medição.

### Trailers `Agent:` e `Spec:`

São duas contagens, sobre os 353 commits sem merge:

```bash
# Por texto: uma linha "Agent:" e uma "Spec:" em qualquer parágrafo da mensagem
for c in $(git rev-list --no-merges 95c79b5..origin/main); do
  msg=$(git log -1 --format=%B "$c")
  echo "$msg" | grep -q '^Agent:' && echo "$msg" | grep -q '^Spec:' && echo "$c"
done | wc -l                                            # 353

# Pelo parser do git: só o último parágrafo vale como trailer (o critério do job "trailers" da CI)
for c in $(git rev-list --no-merges 95c79b5..origin/main); do
  a=$(git log -1 --format='%(trailers:key=Agent,valueonly)' "$c" | tr -d '[:space:]')
  s=$(git log -1 --format='%(trailers:key=Spec,valueonly)' "$c" | tr -d '[:space:]')
  [ -n "$a" ] && [ -n "$s" ] && echo "$c"
done | wc -l                                            # 337
```

| Contagem | Commits com os dois | Percentual |
| :--- | ---: | ---: |
| Por texto (`Agent:`/`Spec:` em qualquer parágrafo) | 353 de 353 | 100% |
| Pelo parser do git (`%(trailers)`) | 337 de 353 | 95,46% |

A diferença são **16 commits de 16/11/2026**, do `e30f4ab` ao `0e7485a` (seed seguro, CLAUDE.md,
deploy no Render e as sessões do dia). Neles, `Agent:` e `Spec:` ficam num parágrafo e o
`Co-Authored-By:` em outro, depois de uma linha em branco. O git só lê como trailers o último
parágrafo da mensagem, então para ele esses commits têm só o `Co-Authored-By:`. O job `trailers`
da CI, que confere os commits de cada PR pelo parser do git, entrou depois (#41), e o histórico não
é reescrito ([`AGENTS.md`](AGENTS.md) §2). Desde então, os três trailers ficam juntos no último
parágrafo. Dos 353 commits, 10 têm `Agent: none` (feitos à mão) e nenhum tem `Spec: none`.

### Autoria

```bash
git shortlog -sne --no-merges 95c79b5..origin/main
git shortlog -sne --merges 95c79b5..origin/main
```

Os merges pelo botão do GitHub aparecem com o login (`Severino-Sobrinho`, `henriquelm-io`) e outro
e-mail, por isso as linhas do `shortlog` foram somadas por pessoa:

| Membro | Commits sem merge | Merges | Todos os commits |
| :--- | ---: | ---: | ---: |
| Severino Sobrinho | 207 (58,64%) | 56 | 263 (58,83%) |
| Henrique | 146 (41,35%) | 38 | 184 (41,16%) |
| **Total** | **353** | **94** | **447** |

### Frequência

Dias distintos com commit, no fuso `America/Sao_Paulo`, por semana ISO:

```bash
TZ=America/Sao_Paulo git log --format=%ad --date=format-local:'%G-W%V %Y-%m-%d' \
  95c79b5..origin/main | sort -u
```

| Semana ISO | Dias com commit | Dias com commit sem merge | Dias |
| :--- | ---: | ---: | :--- |
| 2026-W46 (09 a 15/11) | 1 | 1 | 10/11 (início da AP2, uma terça) |
| 2026-W47 (16 a 22/11) | 6 | 5 | 16, 17, 18, 19, 21 e 22/11 (17/11 só com merge) |
| 2026-W48 (23 a 29/11) | 7 | 6 | 23 a 29/11 (27/11 só com merge) |
| 2026-W49 (30/11 a 06/12) | 1 | 1 | 30/11 (semana em andamento no dia da medição) |
| **Total** | **15** | **13** | |

As duas semanas completas da AP2 (W47 e W48) têm 6 e 7 dias com commit. A W46 tem só 10/11, o dia
em que a AP2 começou, e a W49 começou no dia da medição.

**Mediana do tamanho dos commits: 122 linhas** (adicionadas + removidas no `git show --numstat`,
sem binários), sobre os 353 commits sem merge. O menor tem 1 linha e o maior, 28.600: são os
commits do #3 que trocaram os testes gerados da AP1 por testes de integração (as linhas removidas
contam). 48 commits passam de 400 linhas.

```bash
for c in $(git rev-list --no-merges 95c79b5..origin/main); do
  git show --numstat --format= "$c" | awk '{ if ($1 != "-") s += $1 + $2 } END { print s + 0 }'
done | sort -n | awk '{ a[NR] = $1 } END { print (NR % 2 ? a[(NR + 1) / 2] : (a[NR / 2] + a[NR / 2 + 1]) / 2) }'
```

### Demais critérios do [`AGENTS.md`](AGENTS.md) §3

| Critério | Medição em `88e3f82` | Mínimo |
| :--- | :--- | :--- |
| CI no último commit da `main` | Verde: o workflow `CI` de `88e3f82` terminou com `success` (`gh run list --branch main --limit 1`) | verde |
| Builds verdes no projeto | 159 de 189 execuções do workflow `CI` com `success` (84,12%); só na `main`, 58 de 73 (79,45%) (`gh run list --workflow CI --limit 1000 --json conclusion`) | 80% |
| Segredos | `gitleaks git . --redact --no-banner --config .gitleaks.toml` (8.30.1, o binário da CI, conferido pelo SHA-256): 442 commits examinados, `no leaks found` | zero |
| Alertas de dependências | O job `dependencias` (`npm audit` e `pip-audit`) passou em `88e3f82` | zero high/críticos |
| Produção | `curl https://trim-api-ujwo.onrender.com/health` devolve `"commit":"88e3f82bf99483437e4d1f3a46b664b549056fe9"`, o mesmo de `git rev-parse origin/main`; `https://trim-web.onrender.com` responde 200 | no ar |
| Testes | Backend: 1.264 testes (`pytest --collect-only -q`). Frontend: 993 testes em 99 arquivos (`npx vitest run`), todos passando | — |
| Cobertura do código novo | O job `backend` da CI falha abaixo de 70% (`diff-cover --fail-under=70`) | 70% |
| Issues abertas | Só a #128, que este README fecha | — |

---

## 📊 Contagem de Linhas de Código (`cloc`)

#### 🆕 AP2 — fork

Medição de 19/11/2026, mantida como registro. A medição atual está em
[Métricas da AP2](#-métricas-da-ap2).

Comando executado em 19/11/2026, comparando a linha de base da AP1 (95c79b5) com o estado atual do fork. Código novo: 734 linhas adicionadas e 94 modificadas.

```github.com/AlDanial/cloc v 2.04  T=0.18 s (96.9 files/s, 11681.6 lines/s)
-------------------------------------------------------------------------------
Language                     files          blank        comment           code
-------------------------------------------------------------------------------
Python
 same                            0              0             94            566
 modified                        6              0             13             67
 added                           5            275             67            635
 removed                         0              0              2             17
TypeScript
 same                            0              0              1            163
 modified                        3              0              0             27
 added                           2             14              8             97
 removed                         0              0              0              1
INI
 same                            0              0              0              0
 modified                        0              0              0              0
 added                           1              0              0              2
 removed                         0              0              0              0
-------------------------------------------------------------------------------
SUM:
 same                            0              0             95            729
 modified                        9              0             13             94
 added                           8            289             75            734
 removed                         0              0              2             18
-------------------------------------------------------------------------------
```

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> > Meta obrigatória: **Mínimo de 100.000 linhas** (excluindo dependências, builds, documentação e dados).
> 
> Comando oficial de medição:
> ```bash
> cloc . --vcs=git \
>   --exclude-dir=node_modules,vendor,dist,build,prompts \
>   --exclude-lang=Markdown,JSON,YAML,CSV,Text,SVG \
>   --not-match-f='(lock|\.min\.)'
> ```
> 
> ### Saída do `cloc`
> ```text
> github.com/AlDanial/cloc v 1.98  T=4.31 s (26.9 files/s, 86411.7 lines/s)
> -------------------------------------------------------------------------------
> Language                     files          blank        comment           code
> -------------------------------------------------------------------------------
> Python                          89          66229         104890         199251
> CSS                              9            173              5           1114
> TypeScript                      15             78              4            721
> INI                              1             10              0             32
> Mako                             1              8              0             18
> HTML                             1              0              1             16
> -------------------------------------------------------------------------------
> SUM:                           116          66498         104900         201152
> -------------------------------------------------------------------------------
> ```
> *Proporção:* Aproximadamente 5% código de aplicação (Backend + Frontend) e 95% código de testes e fixtures gerados, garantindo a meta folgadamente com +200 mil linhas!

## 📁 Estrutura do Repositório

#### 🆕 AP2 — fork

A árvore de pastas, gerada a partir do `git ls-files`, e o papel de cada pasta estão no fim deste
README, em [Estrutura do projeto](#️-estrutura-do-projeto).

#### Fluxo de desenvolvimento da AP2

```text
  ┌──────────┐    ┌──────────────┐    ┌─────────────────────┐
  │  Issue   │───▶│ Spec (SPEC/) │───▶│ Branch              │
  │ evidência│    │ commit antes │    │ feat/ fix/ docs/ ...│
  └──────────┘    │  do código   │    └──────────┬──────────┘
                  └──────────────┘               │
                                                 ▼
  ┌──────────────┐    ┌──────────────┐    ┌─────────────────────┐
  │ CI (GitHub   │◀───│ Pull Request │◀───│ Commits pequenos    │
  │ Actions)     │    │ Closes #N    │    │ + testes            │
  │ verde        │    │              │    │ Agent: / Spec:      │
  └──────┬───────┘    └──────────────┘    └─────────────────────┘
         │
         ▼
  ┌──────────────┐    ┌──────────────┐    ┌─────────────────────┐
  │ Revisão da   │───▶│ Merge na     │───▶│ Deploy automático   │
  │ dupla        │    │ main         │    │ no Render           │
  │ (aprovação)  │    │              │    │ (trim-api, trim-web)│
  └──────────────┘    └──────────────┘    └─────────────────────┘
```

Cada sessão com agente que gera commit é registrada no mesmo dia em `prompts/sessoes/`, com o
custo em `CUSTOS.md`, gerado por `python scripts/custos.py`. Detalhes em [`AGENTS.md`](AGENTS.md).

---

#### 📦 AP1 — dupla original (mantido sem alterações)

> Consulte o arquivo [AGENTS.md](file:///c:/Users/Gusta/Desktop/REPO/dsai-ap1-trim/AGENTS.md) para detalhes completos sobre o fluxo de desenvolvimento SDD, convenções de commits com trailers e registro de prompts.

## 🔀 O que mudou no fork

#### 🆕 AP2 — fork

Os 73 PRs mergeados na `main` desde a linha de base da AP1 (`95c79b5`) até `88e3f82` (30/11/2026),
resumidos por tema. Cada PR aparece uma vez, no tema principal dele. A lista PR a PR, com o que
cada um faz, está em [`docs/PASSAGEM.md`](docs/PASSAGEM.md#a-o-que-mudou).

| Tema | PRs | O que mudou | Issues resolvidas |
| :--- | :--- | :--- | :--- |
| Segurança | #17, #25, #29, #31, #43, #78, #90 | A rota de seed fica protegida por `SEED_SECRET`. O cliente só cancela ou altera o próprio agendamento. Os tokens saem do log em produção. O python-jose foi trocado pelo PyJWT. A galeria ganhou permissões, e as dependências do backend não têm alerta high | #5, #10, #24, #26, #30, #42, #71, #77 |
| Agendamento | #20, #48, #52, #79, #83 | Os horários seguem o fuso da barbearia, sem horário passado, dentro do expediente e fora do almoço. O visitante é validado, a duração fica entre 1 e 1440 minutos, e há um usuário Visitante único | #12, #23, #22, #57, #21, #69 |
| Autenticação e usuários | #45, #46, #91 | Refresh token e logout que revoga a sessão. Perfil (`PUT /me`) e troca de senha. Reenvio da verificação, administração de usuários, limite de login e token de redefinição único | #35 |
| Regras de negócio do backend | #47, #53, #81, #82, #84, #85, #86, #87, #88, #89, #93 | Validações e correção de erros 500 em serviços, barbeiros, despesas, fidelidade, produtos, financeiro, notificações, Trim Club e relatórios. Os pagamentos passam a gerar pontos de fidelidade. Os módulos vazios foram removidos | #37, #39, #9, #65, #73, #61, #59, #75, #64, #67, #13 |
| Banco de dados | #94 | Migrações do Alembic (`scripts/migrate.py`), com stamp do banco de produção, e plano ilimitado no Trim Club | #6, #16 |
| Painel do admin | #51, #100, #103, #105, #107, #109, #111, #113, #120, #122, #124, #126 | Abas de serviços, usuários (com senha temporária), barbeiros, despesas, galeria, Trim Club, fidelidade e estoque, todas ligadas à API. O `/admin` passou a abrir só para admin e barbeiro (`RequireRole`). Comissões: o admin vê e paga, o barbeiro vê as dele. Fila walk-in no painel (pôr na fila, atribuir, cancelar) e fila pública em `/fila`. Na aba Usuários, o admin cria contas, não desativa um barbeiro com agendamento futuro e vê o histórico das ações de cada conta (migração `0005`) | #49, #99, #102, #104, #106, #108, #110, #112, #119, #121, #123, #125 |
| Conta do cliente | #50, #98 | Meus agendamentos, com cancelamento. O formulário de perfil não apaga mais o que foi digitado | #97 |
| CI e testes | #34, #36, #38, #40, #44, #56, #58, #60, #62, #63, #66, #68, #70, #72, #74, #76, #95 | A CI ganhou `gitleaks`, trailers, `npm audit`, `pip-audit`, `jscpd`, `tsc` e `diff-cover`. Os testes gerados da AP1 foram trocados por testes de integração, módulo por módulo, e o gerador foi removido | #33, #41, #7, #8, #3 |
| Deploy e ambiente | #19, #28, #80 | Deploy no Render pelo `render.yaml`. O backend sobe no console do Windows, e o Vite usa porta fixa | #4, #2, #11 |
| Processo e documentação | #1, #18, #27, #32, #55, #92, #96, #101, #115, #116, #118, #127 | `AGENTS.md`, specs da AP1 somente leitura, README da AP2 e `CUSTOS.md`/`NOTAS.md` gerados por script. Também os registros das sessões e a passagem do projeto ao cliente ([`docs/PASSAGEM.md`](docs/PASSAGEM.md)) | #14, #54, #114, #117 |

### Funcionalidades novas da AP2

- **Cliente:**
  - Meus agendamentos, com cancelamento (só de agendamento próprio, ativo e futuro);
  - assinatura do Trim Club na conta;
  - pontos de fidelidade a cada pagamento;
  - fila de espera pública em `/fila`, com o nome mascarado e a posição, atualizada a cada 10 s.
- **Painel (`/admin`):** antes, as telas não estavam ligadas à API. Agora o painel só abre para
  admin e barbeiro (o cliente vai para `/conta`), e cada perfil vê as próprias abas:
  - **Admin:**
    - usuários: criar conta com senha temporária, trocar o perfil, ativar e desativar (um
      barbeiro com agendamento futuro não é desativado), gerar uma senha temporária e ver o
      histórico das ações do admin sobre a conta. A senha temporária obriga a troca no primeiro
      login;
    - barbeiros, com perfil, serviços, ativação e escala;
    - serviços;
    - financeiro, com as comissões pendentes por barbeiro, as de cada um e o pagamento das
      pendentes do período;
    - despesas, com categorias;
    - loja e estoque, com histórico e movimentação;
    - Trim Club, com planos e assinantes;
    - fidelidade, com prêmios, carteiras e resgates;
    - galeria, com moderação e filtro por tag na página pública;
    - notificações.
  - **Barbeiro:** minhas comissões (pendentes e pagas, por período) e envio de fotos à galeria.
  - **Admin e barbeiro:** fila walk-in de hoje: pôr o cliente na fila, atribuí-lo a um barbeiro e
    tirá-lo da fila.
- **Conta:** refresh token, logout que revoga a sessão, perfil, troca de senha, reenvio da
  verificação e limite de tentativas de login.
- **Infraestrutura:**
  - migrações do Alembic, de `0001` a `0005` (ver [Migrações](#migrações));
  - deploy no Render com o commit em `/health`;
  - CI com seis jobs;
  - custo das sessões gerado por `scripts/custos.py`.

O backlog completo está nas [issues](https://github.com/henriquelm-io/dsai-ap2-trim/issues).

## 🧭 Rotas

#### 🆕 AP2 — fork

A AP1 não tinha uma lista de rotas no README. As tabelas abaixo saem do código: as rotas da API
são os decoradores `@router.<método>` de `src/backend/modules/*/router.py` e de
`src/backend/modules/dev_router.py`, com o prefixo de `app.include_router` em
`src/backend/main.py`. As rotas do frontend são as de `src/frontend/src/App.tsx` e
`src/frontend/src/pages/Dashboard.tsx`.

### Rotas da API

113 rotas: 2 do sistema e 111 dos módulos. A coluna "Quem pode chamar" vem da dependência da
rota:

- **Logado:** `get_current_user`;
- **Barbeiro ou admin:** `get_current_barber_or_admin`;
- **Admin:** `get_current_admin`.

Sem token, as rotas protegidas respondem 403; com token inválido ou expirado, 401. Com a senha
temporária pendente, as rotas que pedem login respondem 403, fora `GET /api/auth/me` e
`PUT /api/auth/me/password` (#99).
A coluna "AP2" marca com 🆕 as 26 rotas (método e caminho) que não existiam em `95c79b5`; as
rotas antigas também mudaram de comportamento na AP2 (ver [O que mudou no fork](#-o-que-mudou-no-fork)).
Em desenvolvimento (`APP_ENV=development`), a documentação interativa fica em `/docs`.

| Módulo | Método | Rota | Quem pode chamar | AP2 |
| :--- | :--- | :--- | :--- | :---: |
| Sistema (`main.py`) | GET | `/health` | Público | |
| Sistema (`main.py`) | GET | `/api` | Público | |
| Autenticação e usuários (`auth`) | POST | `/api/auth/register` | Público |  |
| Autenticação e usuários (`auth`) | POST | `/api/auth/login` | Público |  |
| Autenticação e usuários (`auth`) | POST | `/api/auth/refresh` | Cookie de refresh, da origem do `CORS_ORIGINS` | 🆕 |
| Autenticação e usuários (`auth`) | POST | `/api/auth/logout` | Cookie de refresh, da origem do `CORS_ORIGINS` |  |
| Autenticação e usuários (`auth`) | GET | `/api/auth/me` | Logado (também com a troca de senha pendente) |  |
| Autenticação e usuários (`auth`) | PUT | `/api/auth/me` | Logado | 🆕 |
| Autenticação e usuários (`auth`) | PUT | `/api/auth/me/password` | Logado (também com a troca de senha pendente) | 🆕 |
| Autenticação e usuários (`auth`) | POST | `/api/auth/verify-email` | Público |  |
| Autenticação e usuários (`auth`) | POST | `/api/auth/verify-email/resend` | Público | 🆕 |
| Autenticação e usuários (`auth`) | POST | `/api/auth/forgot-password` | Público |  |
| Autenticação e usuários (`auth`) | POST | `/api/auth/reset-password` | Público |  |
| Autenticação e usuários (`auth`) | GET | `/api/auth/users` | Admin | 🆕 |
| Autenticação e usuários (`auth`) | POST | `/api/auth/users` | Admin | 🆕 |
| Autenticação e usuários (`auth`) | GET | `/api/auth/users/{user_id}` | Admin | 🆕 |
| Autenticação e usuários (`auth`) | GET | `/api/auth/users/{user_id}/history` | Admin | 🆕 |
| Autenticação e usuários (`auth`) | PUT | `/api/auth/users/{user_id}/role` | Admin | 🆕 |
| Autenticação e usuários (`auth`) | PUT | `/api/auth/users/{user_id}/status` | Admin | 🆕 |
| Autenticação e usuários (`auth`) | POST | `/api/auth/users/{user_id}/temporary-password` | Admin | 🆕 |
| Barbeiros (`barbers`) | GET | `/api/barbers` | Público |  |
| Barbeiros (`barbers`) | GET | `/api/barbers/admin` | Admin | 🆕 |
| Barbeiros (`barbers`) | GET | `/api/barbers/{barber_id}` | Público |  |
| Barbeiros (`barbers`) | GET | `/api/barbers/{barber_id}/schedule` | Público |  |
| Barbeiros (`barbers`) | POST | `/api/barbers` | Admin |  |
| Barbeiros (`barbers`) | PUT | `/api/barbers/{barber_id}` | Admin | 🆕 |
| Barbeiros (`barbers`) | PUT | `/api/barbers/{barber_id}/schedule` | Admin | 🆕 |
| Barbeiros (`barbers`) | PUT | `/api/barbers/{barber_id}/schedule/{schedule_id}` | Admin |  |
| Barbeiros (`barbers`) | PUT | `/api/barbers/me/bio` | Barbeiro ou admin |  |
| Serviços (`services`) | GET | `/api/services` | Público |  |
| Serviços (`services`) | GET | `/api/services/admin` | Admin | 🆕 |
| Serviços (`services`) | GET | `/api/services/{service_id}` | Público |  |
| Serviços (`services`) | GET | `/api/services/barber/{barber_id}` | Público |  |
| Serviços (`services`) | POST | `/api/services` | Admin |  |
| Serviços (`services`) | PUT | `/api/services/{service_id}` | Admin |  |
| Serviços (`services`) | DELETE | `/api/services/{service_id}` | Admin |  |
| Serviços (`services`) | POST | `/api/services/{service_id}/barbers/{barber_id}` | Admin |  |
| Serviços (`services`) | DELETE | `/api/services/{service_id}/barbers/{barber_id}` | Admin |  |
| Agendamentos (`appointments`) | GET | `/api/appointments/availability` | Público |  |
| Agendamentos (`appointments`) | POST | `/api/appointments` | Logado |  |
| Agendamentos (`appointments`) | POST | `/api/appointments/guest` | Público |  |
| Agendamentos (`appointments`) | GET | `/api/appointments/me` | Logado |  |
| Agendamentos (`appointments`) | PUT | `/api/appointments/{appointment_id}/cancel` | Logado |  |
| Agendamentos (`appointments`) | GET | `/api/appointments/barber/me` | Barbeiro ou admin |  |
| Agendamentos (`appointments`) | PUT | `/api/appointments/{appointment_id}/status` | Barbeiro ou admin |  |
| Produtos e estoque (`products`) | GET | `/api/products` | Público |  |
| Produtos e estoque (`products`) | GET | `/api/products/{product_id}` | Público |  |
| Produtos e estoque (`products`) | GET | `/api/products/admin/all` | Admin |  |
| Produtos e estoque (`products`) | POST | `/api/products` | Admin |  |
| Produtos e estoque (`products`) | PUT | `/api/products/{product_id}` | Admin |  |
| Produtos e estoque (`products`) | DELETE | `/api/products/{product_id}` | Admin |  |
| Produtos e estoque (`products`) | POST | `/api/products/{product_id}/inventory` | Admin |  |
| Produtos e estoque (`products`) | GET | `/api/products/{product_id}/inventory` | Admin |  |
| Trim Club (`subscriptions`) | GET | `/api/subscriptions/plans` | Público |  |
| Trim Club (`subscriptions`) | POST | `/api/subscriptions/plans` | Admin |  |
| Trim Club (`subscriptions`) | PUT | `/api/subscriptions/plans/{plan_id}` | Admin |  |
| Trim Club (`subscriptions`) | DELETE | `/api/subscriptions/plans/{plan_id}` | Admin |  |
| Trim Club (`subscriptions`) | GET | `/api/subscriptions/me` | Logado |  |
| Trim Club (`subscriptions`) | POST | `/api/subscriptions/me/subscribe/{plan_id}` | Logado |  |
| Trim Club (`subscriptions`) | PUT | `/api/subscriptions/me/cancel` | Logado |  |
| Trim Club (`subscriptions`) | GET | `/api/subscriptions/users` | Admin |  |
| Caixa e comissões (`finance`) | POST | `/api/finance/checkout/appointment/{appointment_id}` | Admin |  |
| Caixa e comissões (`finance`) | POST | `/api/finance/checkout/product` | Admin |  |
| Caixa e comissões (`finance`) | GET | `/api/finance/transactions` | Admin |  |
| Caixa e comissões (`finance`) | GET | `/api/finance/commissions` | Admin | 🆕 |
| Caixa e comissões (`finance`) | GET | `/api/finance/commissions/me` | Barbeiro ou admin |  |
| Caixa e comissões (`finance`) | GET | `/api/finance/commissions/{barber_id}` | Admin |  |
| Caixa e comissões (`finance`) | PUT | `/api/finance/commissions/pay` | Admin |  |
| Despesas (`expenses`) | GET | `/api/expenses/categories` | Admin |  |
| Despesas (`expenses`) | POST | `/api/expenses/categories` | Admin |  |
| Despesas (`expenses`) | PUT | `/api/expenses/categories/{category_id}` | Admin | 🆕 |
| Despesas (`expenses`) | DELETE | `/api/expenses/categories/{category_id}` | Admin | 🆕 |
| Despesas (`expenses`) | GET | `/api/expenses` | Admin |  |
| Despesas (`expenses`) | POST | `/api/expenses` | Admin |  |
| Despesas (`expenses`) | PUT | `/api/expenses/{expense_id}` | Admin |  |
| Despesas (`expenses`) | DELETE | `/api/expenses/{expense_id}` | Admin |  |
| Relatórios (`dashboard`) | GET | `/api/reports/financial-summary` | Admin |  |
| Relatórios (`dashboard`) | GET | `/api/reports/daily-overview` | Admin |  |
| Relatórios (`dashboard`) | GET | `/api/reports/barber-ranking` | Admin |  |
| Relatórios (`dashboard`) | GET | `/api/reports/me` | Barbeiro ou admin |  |
| Fila walk-in (`walkin`) | GET | `/api/queue/live` | Público |  |
| Fila walk-in (`walkin`) | GET | `/api/queue` | Barbeiro ou admin | 🆕 |
| Fila walk-in (`walkin`) | POST | `/api/queue` | Barbeiro ou admin |  |
| Fila walk-in (`walkin`) | PUT | `/api/queue/{walkin_id}/assign` | Barbeiro ou admin |  |
| Fila walk-in (`walkin`) | PUT | `/api/queue/{walkin_id}/cancel` | Barbeiro ou admin |  |
| Galeria (`gallery`) | GET | `/api/gallery` | Público |  |
| Galeria (`gallery`) | GET | `/api/gallery/tags` | Público |  |
| Galeria (`gallery`) | POST | `/api/gallery/tags` | Admin |  |
| Galeria (`gallery`) | PUT | `/api/gallery/tags/{tag_id}` | Admin | 🆕 |
| Galeria (`gallery`) | DELETE | `/api/gallery/tags/{tag_id}` | Admin | 🆕 |
| Galeria (`gallery`) | POST | `/api/gallery` | Barbeiro ou admin |  |
| Galeria (`gallery`) | GET | `/api/gallery/pending` | Admin |  |
| Galeria (`gallery`) | PUT | `/api/gallery/{image_id}/approve` | Admin |  |
| Galeria (`gallery`) | PUT | `/api/gallery/{image_id}/unapprove` | Admin | 🆕 |
| Galeria (`gallery`) | PUT | `/api/gallery/{image_id}/reject` | Admin | 🆕 |
| Galeria (`gallery`) | DELETE | `/api/gallery/{image_id}` | Barbeiro ou admin |  |
| Fidelidade (`loyalty`) | GET | `/api/loyalty/me` | Logado |  |
| Fidelidade (`loyalty`) | GET | `/api/loyalty/rewards` | Público |  |
| Fidelidade (`loyalty`) | POST | `/api/loyalty/redeem/{reward_id}` | Logado |  |
| Fidelidade (`loyalty`) | POST | `/api/loyalty/rewards` | Admin |  |
| Fidelidade (`loyalty`) | PUT | `/api/loyalty/rewards/{reward_id}` | Admin |  |
| Fidelidade (`loyalty`) | POST | `/api/loyalty/wallet/{target_user_id}/add` | Admin |  |
| Fidelidade (`loyalty`) | POST | `/api/loyalty/wallet/{target_user_id}/remove` | Admin | 🆕 |
| Fidelidade (`loyalty`) | GET | `/api/loyalty/wallets` | Admin | 🆕 |
| Fidelidade (`loyalty`) | GET | `/api/loyalty/redemptions` | Admin |  |
| Notificações (`notifications`) | GET | `/api/notifications` | Logado |  |
| Notificações (`notifications`) | GET | `/api/notifications/unread-count` | Logado |  |
| Notificações (`notifications`) | PUT | `/api/notifications/read-all` | Logado |  |
| Notificações (`notifications`) | PUT | `/api/notifications/{notification_id}/read` | Logado |  |
| Notificações (`notifications`) | DELETE | `/api/notifications/{notification_id}` | Logado | 🆕 |
| Notificações (`notifications`) | POST | `/api/notifications/broadcast` | Admin |  |
| Seed de demonstração (`dev_router.py`) | POST | `/api/dev/seed` | Cabeçalho `X-Seed-Secret` (só com `SEED_SECRET` definida) |  |
| Seed de demonstração (`dev_router.py`) | POST | `/api/dev/update_dates` | Cabeçalho `X-Seed-Secret` (só com `SEED_SECRET` definida) |  |

### Rotas do frontend

| Rota | Tela | Quem vê |
| :--- | :--- | :--- |
| `/` | Página inicial | Todos |
| `/login` | Login do cliente | Todos |
| `/agenda` | Agendamento (com conta ou como visitante) | Todos |
| `/galeria` | Galeria, com filtro por tag | Todos |
| `/club` | Planos do Trim Club | Todos |
| `/fidelidade` | Prêmios do programa de fidelidade | Todos |
| `/fila` | Fila de espera de hoje, com o nome mascarado (#123) | Todos |
| `/conta` | Minha conta: perfil, senha, meus agendamentos, Trim Club e notificações | Logado |
| `/trocar-senha` | Troca obrigatória da senha temporária (#99) | Quem tem a troca pendente |
| `/admin/login` | Login profissional | Todos |
| `/admin` | Painel principal | Admin e barbeiro (`RequireRole`, #119) |
| `/admin/fila` | Fila walk-in: pôr na fila, atribuir, cancelar (#123) | Admin e barbeiro |
| `/admin/galeria` | Envio de fotos; o admin também modera | Admin e barbeiro |
| `/admin/conta` | Minha conta | Admin e barbeiro |
| `/admin/comissoes` | Minhas comissões (#121) | Barbeiro |
| `/admin/loja` | Loja e estoque | Admin |
| `/admin/servicos` | Serviços | Admin |
| `/admin/barbeiros` | Barbeiros, serviços e escala | Admin |
| `/admin/financeiro` | Caixa, transações e comissões de todos (#121) | Admin |
| `/admin/despesas` | Despesas e categorias | Admin |
| `/admin/notificacoes` | Notificações | Admin |
| `/admin/usuarios` | Usuários: criar, perfil, status, senha temporária e histórico (#125) | Admin |
| `/admin/trim-club` | Planos e assinantes | Admin |
| `/admin/fidelidade` | Prêmios, carteiras e resgates | Admin |

## 🗂️ Estrutura do projeto

#### 🆕 AP2 — fork

Pastas até 3 níveis, geradas a partir do `git ls-files` em 30/11/2026 (o commit que acrescenta esta
seção), sem `node_modules`, `dist` e as transcrições `prompts/sessoes/*.jsonl`. O número entre
parênteses é a quantidade de arquivos versionados dentro da pasta, somando as subpastas. Os
arquivos da raiz aparecem no fim. Para conferir os números:

```bash
git ls-files | grep -vE '(^|/)(node_modules|dist)/|^prompts/sessoes/.*\.jsonl$' \
  | awk -F/ '{ p = ""; for (i = 1; i < NF && i <= 3; i++) { p = p $i "/"; print p } }' \
  | sort | uniq -c
```

```text
.
├── .github/  (1)
│   └── workflows/  (1)
├── SPEC/  (80)
├── alembic/  (8)
│   └── versions/  (6)
├── docs/  (1)
├── prompts/  (54)
│   └── sessoes/  (54)
├── scripts/  (2)
├── src/  (324)
│   ├── backend/  (73)
│   │   └── modules/  (69)
│   └── frontend/  (250)
│       ├── public/  (2)
│       └── src/  (240)
├── tests/  (55)
├── .coveragerc
├── .env.example
├── .gitignore
├── .gitleaks.toml
├── AGENTS.md
├── CLAUDE.md
├── CONTRIBUTING.md
├── Procfile
├── README.md
├── alembic.ini
├── pytest.ini
├── render.yaml
└── requirements.txt
```

#### Pastas principais

- **`.github/workflows/`:** a CI ([`ci.yml`](.github/workflows/ci.yml)), com os jobs `backend`,
  `frontend`, `gitleaks`, `trailers`, `dependencias` e `duplicacao`.
- **`SPEC/`:** specs datadas. As 14 `2026-09-29-*.md` são da AP1, somente leitura; as 66 de
  `2026-11-*` são da AP2, uma por mudança, commitadas antes do código que as cita.
- **`alembic/`:** `env.py` e o modelo das migrações; `alembic/versions/` tem as revisões `0001` a
  `0005` (ver [Migrações](#migrações)).
- **`docs/`:** [`PASSAGEM.md`](docs/PASSAGEM.md), a passagem do projeto para quem vai mantê-lo.
- **`prompts/sessoes/`:** as sessões com agentes (`*.jsonl`, fora da árvore), as notas
  `<sessão>.notas.md` e os gerados [`CUSTOS.md`](prompts/sessoes/CUSTOS.md) e
  [`NOTAS.md`](prompts/sessoes/NOTAS.md).
- **`scripts/`:** [`custos.py`](scripts/custos.py) gera o `CUSTOS.md` e o `NOTAS.md` (`--check` na
  CI); [`migrate.py`](scripts/migrate.py) aplica as migrações (com o `stamp 0001` num banco antigo)
  a cada deploy.
- **`src/backend/`:** a API FastAPI. `main.py` (app, CORS, `/health`, routers), `config.py`
  (`.env` via pydantic-settings) e `database.py` (engine e sessão assíncronas). Em `modules/`, um
  pacote por módulo, com `models.py`, `schemas.py`, `service.py` e `router.py`:
  - `auth`: cadastro, login, refresh, logout, perfil, senha, verificação de e-mail e a gestão de
    usuários do admin, com o histórico (mais `dependencies.py`, `security.py`, `rate_limit.py` e
    `guest.py`, o usuário Visitante);
  - `appointments`: disponibilidade e agendamentos (com conta e de visitante);
  - `barbers`: barbeiros, perfil público e escala;
  - `services`: serviços e quem faz cada um;
  - `products`: vitrine, produtos e estoque;
  - `finance`: caixa (atendimento e produto), transações e comissões;
  - `expenses`: despesas e categorias;
  - `subscriptions`: planos e assinaturas do Trim Club;
  - `loyalty`: pontos, prêmios, carteiras e resgates;
  - `gallery`: fotos, tags e moderação;
  - `notifications`: notificações e avisos para todos;
  - `walkin`: a fila de espera de hoje;
  - `dashboard`: relatórios (resumo financeiro, visão do dia, ranking dos barbeiros), sem
    `models.py`;
  - `dev_router.py`: o seed de demonstração, protegido por `SEED_SECRET`.
- **`src/frontend/`:** React + Vite em TypeScript (`package.json`, `vite.config.ts`,
  `.env.example` com a `VITE_API_URL`). Em `src/frontend/src/`, além de `App.tsx` (rotas) e
  `api.ts` (Axios com o refresh do token):
  - `pages/`: uma página por rota, do site (`Booking`, `Gallery`, `Queue`, `Account`...) e das
    abas do painel (`Dashboard`, `AdminUsers`, `AdminQueue`, `AdminFinance`...);
  - `components/`: componentes reutilizáveis (`RequireRole`, `LoadState`, `Pagination`,
    `PeriodFilter`, `ConfirmButton`...) e uma pasta por assunto: `account`, `barbers`,
    `commissions`, `expenses`, `gallery`, `inventory`, `loyalty`, `names`, `services`, `trimClub`,
    `users` e `walkin`;
  - `hooks/`: a lógica de dados das telas em *custom hooks* (`useAccount`, `useAdminUsers`,
    `useCommissions`, `useWalkinQueue`, `useUserHistory`...);
  - `utils/`: funções puras, quase todas com teste ao lado: validações dos formulários, datas no fuso
    da barbearia (`shopDate.ts`), períodos, perfis e o destino depois do login (`afterLogin.ts`);
  - `testUtils/`: dados e ajudantes compartilhados pelos testes do Vitest.
- **`tests/`:** pytest. Testes de integração por módulo pela API (`test_<módulo>_integracao.py`), as
  correções da AP2 e as migrações (`test_migracoes.py`), com `conftest.py`, `api_helpers.py` e
  `agenda_fixtures.py`. Os testes de banco usam o PostgreSQL de `TEST_DATABASE_URL`.
