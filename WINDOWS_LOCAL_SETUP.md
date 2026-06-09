# Rodar o DocDesk localmente no Windows — SEM Docker

Este guia descreve o **modo local puro**: tudo roda só com Node + pnpm, sem
Docker, sem Postgres, sem Redis e sem MinIO. Ideal para máquinas corporativas
travadas onde não dá para instalar nada.

## O que muda em relação ao setup "oficial"

| Camada | Setup com Docker (produção/padrão) | Modo local puro (este guia) |
|---|---|---|
| Banco | PostgreSQL 16 (container) | **SQLite** — arquivo `packages/prisma/dev.db` |
| Storage de PDF | MinIO / S3 (container) | **Disco local** — pasta `storage/` |
| Fila de PDF | Redis + BullMQ + app `worker` | **Geração inline** na própria API |
| WhatsApp | Evolution API (container) | Desativado (stub) — não é necessário |

Nenhuma dessas trocas exige instalação: o código detecta as configurações do
`.env` e usa as implementações locais.

## Pré-requisitos

- **Node.js 20+** (testado no 24) — já instalado
- **pnpm 9+** — já instalado (`pnpm -v`)

## Passo a passo

```powershell
# 1. Instalar dependências
pnpm install

# 2. Gerar o Prisma Client
pnpm db:generate

# 3. Criar o banco SQLite a partir do schema
pnpm db:push

# 4. Popular com dados de demonstração
pnpm db:seed

# 5. Rodar API + Frontend (sem worker, que não é usado no modo local)
pnpm dev
```

Acesse:

- **App (Frontend):** http://localhost:5173
- **API (health):** http://localhost:3000/health
- **Login demo:** `admin@docdesk.com` / `admin123`

## Como funciona o `.env`

Há **dois** arquivos `.env`, ambos com SQLite:

- **Raiz (`.env`)** — lido pelos apps (API, Frontend, seed). O carregador sobe
  a árvore de diretórios até a raiz do monorepo, então funciona mesmo cada app
  rodando na sua própria pasta.
- **`packages/prisma/.env`** — lido pelo **Prisma CLI** (`db:push`, `db:seed`,
  `db:studio`). Deve apontar para o mesmo arquivo `dev.db`.

Os campos `STORAGE_DIR` e `PUBLIC_API_URL` no `.env` da raiz controlam o storage
local e os links de download de PDF.

## Comandos úteis

```powershell
pnpm dev          # API + Frontend (modo local)
pnpm db:push      # aplica mudanças do schema no SQLite (sem migration)
pnpm db:seed      # repopula os dados demo
pnpm db:studio    # abre o Prisma Studio (UI do banco)
```

## Reset total (apaga banco e PDFs)

```powershell
Remove-Item packages/prisma/dev.db* -Force -ErrorAction SilentlyContinue
Remove-Item storage -Recurse -Force -ErrorAction SilentlyContinue
pnpm db:push
pnpm db:seed
```

## Voltar para o modo com Docker (produção)

1. No `.env` da raiz e em `packages/prisma/.env`, troque o `DATABASE_URL` para o
   Postgres: `postgresql://docdesk:docdesk@localhost:5432/docdesk`.
2. Em `packages/prisma/schema.prisma`, troque o `provider` de volta para
   `postgresql`.
3. Suba a infra (`pnpm docker:up`) e use `pnpm db:migrate`, `pnpm dev:all`.

> Observação: o modo local usa `String` no lugar dos `enum` do schema, porque o
> conector SQLite do Prisma não suporta enums. Os valores são exatamente os
> mesmos (`ADMIN`, `DOCTOR`, `GENERAL`, etc.), então a lógica não muda.

## Notas

- O PDF gerado no modo local (quando a ficha **não** tem template) usa um layout
  simples feito com `pdf-lib`, evitando o download do Chromium (Puppeteer). Fichas
  com template PDF (ACROFORM/OVERLAY) são preenchidas normalmente.
- `pnpm typecheck` / `pnpm build` ainda acusam erros **pré-existentes** de tipagem
  do `fastify-type-provider-zod` (req.body/params como `unknown`). Eles não
  impedem o `pnpm dev` (o `tsx` não faz checagem de tipos). Podem ser corrigidos
  à parte se você quiser build de produção limpo.
