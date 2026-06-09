# Arquitetura do DocDesk — como tudo funciona

Este documento explica o projeto do jeito "siga o dado": **quem começa, o que
chama o quê, e em que ordem** — como num script Python onde o `main` é a entrada
e vai chamando os módulos.

> As imagens abaixo são SVG: abrem direto no navegador ou no preview do VSCode.

---

## 1. Visão de alto nível

![Arquitetura de alto nível](docs/diagrams/arquitetura-alto-nivel.svg)

São **três camadas**:

1. **Navegador (Frontend)** — uma SPA em Vue 3 servida pelo Vite em
   `http://localhost:5173`. Toda interação vira chamada HTTP para a API.
2. **API (Backend)** — um servidor Fastify em `http://localhost:3000`. É o cérebro:
   recebe requisições, valida, autentica, aplica regras e fala com o banco.
3. **Dados** — no modo local: **SQLite** (banco em 1 arquivo), **disco**
   (`storage/` para PDFs) e **geração de PDF inline** (na própria API).

O **frontend nunca fala com o banco direto** — sempre passa pela API.

---

## 2. Fluxo detalhado da API

![Fluxo detalhado da API](docs/diagrams/arquitetura-api-detalhada.svg)

### 2.1. Inicialização (o que `pnpm dev` dispara)

`pnpm dev` chama o **Turbo**, que roda o script `dev` de cada app. Para a API o
script é `tsx watch src/server.ts`. O **tsx** executa TypeScript direto (sem
precisar compilar). A partir daí:

| Passo | Arquivo | O que faz |
|---|---|---|
| 1 | — | `tsx` carrega [server.ts](apps/api/src/server.ts) |
| 2 | **server.ts** `bootstrap()` | **Ponto de entrada (o "main")**. Só faz duas coisas: chama `buildApp()` e depois `app.listen()` |
| 3 | [config/env.ts](apps/api/src/config/env.ts) + [load-env.ts](apps/api/src/config/load-env.ts) | Carrega o `.env` da **raiz** (subindo a árvore de pastas), valida com Zod e converte o caminho do SQLite para absoluto |
| 4 | [app.ts](apps/api/src/app.ts) `buildApp()` | Cria a instância do Fastify e **monta tudo nela** |
| 5 | app.ts → plugins | Registra, **nesta ordem**: `helmet`, `cors`, `rate-limit`, `multipart`, `sensible`, `error-handler`, `auth` (que registra o `@fastify/jwt`) |
| 6 | app.ts → rotas | Registra o grupo `/api/v1` com os módulos: `auth`, `patients`, `records`, `dashboard`, `templates`, `whatsapp`, `files` (+ `GET /health`) |
| 7 | server.ts | `app.listen({ port: 3000 })` → imprime "🚀 API rodando" |

Depois disso a API fica **parada, esperando requisições**.

### 2.2. O que acontece em CADA requisição

Exemplo: o frontend faz `POST /api/v1/records`.

1. **Chega a requisição** na porta 3000.
2. **Hook `onRequest` → `authenticate()`** ([plugins/auth.ts](apps/api/src/plugins/auth.ts)):
   chama `req.jwtVerify()` para conferir o token JWT. Cada módulo de rota ativa esse
   hook no seu escopo. Rotas **públicas** (sem token): `/health`, `/auth/login`,
   `/auth/refresh` e `/files/:token`.
3. **Zod valida** o `body`/`params`/`querystring` usando os schemas de
   [@doc-desk/shared](packages/shared/src/schemas). Se inválido, devolve 400.
4. **Handler da rota** (ex: [records.routes.ts](apps/api/src/modules/records/records.routes.ts)):
   só "amarra" a rota ao service.
5. **Service** (ex: [records.service.ts](apps/api/src/modules/records/records.service.ts)):
   **é aqui que as regras de negócio acontecem**.
6. **Prisma Client** (`import { prisma } from '@doc-desk/prisma'`): traduz as
   chamadas em SQL.
7. **SQLite** (`packages/prisma/dev.db`): lê/escreve os dados.
8. **Resposta JSON** volta pelo mesmo caminho até o navegador.

> Mnemônico: **rota → service → prisma → banco**, e volta. A rota é "burra"
> (só roteia); o service é o "miolo".

### 2.3. Fluxo especial: finalizar ficha → gerar PDF → baixar

Quando uma ficha é finalizada (`POST /records/:id/finalize`):

1. `finalize()` no service marca a ficha como `FINALIZED` no banco.
2. Chama `pdfQueue.add()` ([infra/queue.ts](apps/api/src/infra/queue.ts)). **No modo
   local isso roda INLINE** (sem Redis) — chama direto a geração.
3. [generate.ts](apps/api/src/infra/pdf/generate.ts) monta os dados da ficha e gera o PDF com **pdf-lib**:
   - **Com template** → [engine.ts](apps/api/src/infra/pdf/engine.ts) (preenche AcroForm ou desenha por cima — Overlay).
   - **Sem template** → [default-pdf.ts](apps/api/src/infra/pdf/default-pdf.ts) (layout simples, sem Chromium).
4. `storage.putObject()` grava o arquivo em `storage/org/.../records/.../vN.pdf`.
5. Cria um registro `PdfVersion` no banco (histórico de versões).

**Para baixar** (`GET /records/:id/pdf`): o service gera uma URL
(`signedDownloadUrl()`) que aponta para `/files/:token`, responde com **302
redirect**, e o navegador segue para [files.routes.ts](apps/api/src/modules/files/files.routes.ts),
que faz o **stream do PDF** do disco.

---

## 3. As tecnologias (e por que cada uma existe)

### Frontend
| Tech | Papel |
|---|---|
| **Vue 3** | Framework de UI (componentes, reatividade) |
| **Vite** | Servidor de dev + bundler (rápido) |
| **Pinia** | Estado global (ex: usuário logado) |
| **Vue Router** | Navegação entre páginas |
| **Tailwind** | Estilos via classes utilitárias |
| **Axios** | Cliente HTTP que chama a API |

### Backend
| Tech | Papel |
|---|---|
| **Node.js** | Runtime que executa o JavaScript/TS no servidor |
| **TypeScript** | JS com tipos (pega erros antes de rodar) |
| **tsx** | Roda `.ts` direto no dev, sem build |
| **Fastify** | Framework do servidor HTTP (rotas, plugins, hooks) |
| **Zod** | Valida e tipa os dados de entrada/saída |
| **@fastify/jwt** | Autenticação via token JWT |
| **Prisma** | ORM: schema do banco + cliente tipado (vira SQL) |
| **pdf-lib** | Cria/edita PDF em JS puro (sem navegador) |
| **Pino** | Logs estruturados |
| **Turbo** | Orquestra os scripts do monorepo (roda vários apps juntos) |
| **pnpm** | Gerenciador de pacotes (workspaces do monorepo) |

### Camada de dados — local vs. produção
| Função | Local (sem Docker) | Produção (com Docker) |
|---|---|---|
| Banco | **SQLite** (arquivo) | **PostgreSQL** (container) |
| Storage de PDF | **disco** (`storage/`) | **MinIO/S3** (container) |
| Fila de PDF | **inline** na API | **Redis + BullMQ** + app `worker` |
| WhatsApp | **stub** (desligado) | **Evolution API** (container) |

---

## 4. O papel do Docker

Ponto que costuma confundir: **o Docker não roda o código da aplicação no
desenvolvimento.** A API, o worker e o frontend rodam no Node, na sua máquina.

O que o Docker faz no setup "oficial" é subir, em containers isolados, a
**infraestrutura de apoio**: PostgreSQL, Redis, MinIO e a Evolution API. É como
ter 4 "servidores" prontos sem instalar nada no Windows.

Como esta máquina **não tem Docker**, trocamos cada peça de infra por um
equivalente que roda dentro do próprio Node:

- Postgres → **SQLite** (arquivo)
- Redis/fila → **execução inline** do PDF
- MinIO → **disco local**
- Evolution → **stub** (logs em vez de enviar)

Por isso o modo local dispensa o Docker por completo. Para voltar ao modo de
produção, veja [WINDOWS_LOCAL_SETUP.md](WINDOWS_LOCAL_SETUP.md) (seção "Voltar
para o modo com Docker").

---

## 5. Mapa de pastas

```
doc_desk/
├── apps/
│   ├── api/          # Backend Fastify  ← começa em src/server.ts
│   │   └── src/
│   │       ├── server.ts          # ★ ponto de entrada (bootstrap)
│   │       ├── app.ts             # buildApp(): monta plugins + rotas
│   │       ├── config/            # env + carregador do .env
│   │       ├── plugins/           # auth (JWT) e tratamento de erros
│   │       ├── infra/             # storage, fila/PDF, logger, whatsapp
│   │       │   └── pdf/           # engine, default-pdf, generate (modo local)
│   │       └── modules/           # auth, patients, records, dashboard,
│   │                              #   templates, whatsapp, files
│   │                              #   cada um: *.routes.ts + *.service.ts
│   ├── web/          # Frontend Vue 3 (Vite)
│   └── worker/       # Worker de PDF (só usado no modo Docker/produção)
├── packages/
│   ├── prisma/       # schema.prisma + client + seed + dev.db (SQLite)
│   └── shared/       # schemas Zod e tipos compartilhados (API + Web)
└── docker/           # compose + Dockerfiles (modo produção)
```

### Regra mental para se localizar
- "Onde entra a requisição X?" → `apps/api/src/modules/<X>/<X>.routes.ts`
- "Onde está a regra de negócio?" → `...<X>.service.ts`
- "Qual o formato dos dados?" → `packages/shared/src/schemas/`
- "Como é o banco?" → `packages/prisma/schema.prisma`
