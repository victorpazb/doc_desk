# CLAUDE.md — contexto do projeto DocDesk

Orientações para o Claude Code trabalhar neste repositório. Leia antes de agir.

## O que é

Monorepo (pnpm + Turbo) de um sistema de gestão de pacientes e fichas
anestésicas. Stack: **Vue 3 (web) + Fastify (api) + Prisma + pdf-lib**.
Documentação completa do fluxo em [ARCHITECTURE.md](ARCHITECTURE.md); início
rápido em [quick_start.md](quick_start.md).

## ⚠️ Esta máquina roda em "modo local puro" (SEM Docker)

A máquina de desenvolvimento **não tem Docker nem WSL** e **não pode instalar
nada**. Por isso a infraestrutura padrão foi substituída por equivalentes que
rodam só no Node. **Não sugira `docker`, `pnpm docker:up`, Postgres/Redis/MinIO
nativos nem instalar binários.**

| Função | Modo local (ATUAL) | Modo produção (Docker) |
|---|---|---|
| Banco | **SQLite** (`packages/prisma/dev.db`) | PostgreSQL |
| Storage de PDF | **disco** (`storage/`) | MinIO / S3 |
| Fila de PDF | **inline** na API (`infra/queue.ts`) | Redis + BullMQ + app `worker` |
| WhatsApp | **stub** (só loga) | Evolution API |

## Como rodar

```powershell
pnpm install
pnpm db:generate     # gera o Prisma Client
pnpm db:push         # cria/atualiza o SQLite a partir do schema
pnpm db:seed         # dados demo
pnpm dev             # API (3000) + Web (5173). NÃO sobe o worker (proposital)
```
- App: http://localhost:5173 · API: http://localhost:3000/health
- Login demo: `admin@docdesk.com` / `admin123`

## Pontos não óbvios (já resolvidos — não regredir)

1. **`.env` é carregado da raiz** via walk-up em `apps/api/src/config/load-env.ts`
   (cada app roda no próprio subdiretório, então `dotenv/config` puro não acha o
   `.env`). Existem **dois** `.env`: o da raiz (apps) e `packages/prisma/.env`
   (Prisma CLI) — ambos com o **mesmo** `DATABASE_URL` SQLite.
2. **Prisma 6** (não 5): só a partir da v6 o SQLite suporta `Json`.
3. **Sem enums no schema**: o conector SQLite não suporta `enum`; os campos viraram
   `String` com os mesmos valores (`ADMIN`, `GENERAL`, ...). Em queries, **não use
   `mode: 'insensitive'`** (não suportado no SQLite).
4. **`type: "module"`** em `packages/shared` e `packages/prisma` é necessário para
   os named exports funcionarem ao serem importados pela API (ESM + tsx).
5. **PDF inline**: `infra/queue.ts` chama `infra/pdf/generate.ts` direto. Sem
   template usa `default-pdf.ts` (pdf-lib, evita o Chromium do Puppeteer).
6. **Geração de PDF não derruba o `finalize`**: erros são logados, não lançados.

## Comandos úteis

| Comando | O que faz |
|---|---|
| `pnpm dev` | API + Web (modo local) |
| `pnpm dev:all` | inclui o worker (só faz sentido com Redis) |
| `pnpm db:push` | aplica o schema no SQLite (sem migration) |
| `pnpm db:seed` | repopula dados demo |
| `pnpm db:studio` | UI do banco (Prisma Studio) |
| `pnpm typecheck` | checa tipos (ver ressalva abaixo) |

## Estado conhecido / ressalvas

- `pnpm typecheck` e `pnpm build` acusam **erros pré-existentes** de tipagem do
  `fastify-type-provider-zod` (`req.body`/`req.params` como `unknown`) e a opção
  `loggerInstance` em `app.ts`. **Não bloqueiam o `pnpm dev`** (o tsx não checa
  tipos). Só corrija se o pedido for explicitamente "deixar o build/typecheck
  limpo" — é um ajuste isolado nas rotas/type provider.
- O app `apps/worker` continua no repo para o modo produção, mas **não é executado
  no modo local** (depende de Redis).

## Convenções

- Idioma do produto/UX e dos comentários: **português**.
- Estrutura por módulo na API: `modules/<x>/<x>.routes.ts` (roteia) +
  `<x>.service.ts` (regra de negócio). Schemas em `packages/shared`.
- Não commitar nem push sem o usuário pedir. `dev.db`, `storage/` e `.env` são
  ignorados pelo git.
