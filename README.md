# DocDesk

Sistema de gestão de pacientes e fichas anestésicas — Vue 3 + Fastify + Prisma + WhatsApp + PDF.

## Stack

- **Frontend:** Vue 3 + Vite + TypeScript + Pinia + TailwindCSS
- **Backend:** Fastify + TypeScript + Prisma + Zod
- **Banco:** PostgreSQL 16
- **Fila:** Redis + BullMQ (geração de PDF assíncrona)
- **Storage:** S3-compatible (MinIO local / Cloudflare R2 prod)
- **WhatsApp:** Evolution API (Baileys) — facilmente trocável por Meta Cloud API
- **PDF:** pdf-lib (templates AcroForm) + Puppeteer (HTML→PDF)

## Estrutura

```
doc_desk/
├── apps/
│   ├── api/        # Backend Fastify (REST)
│   ├── web/        # Frontend Vue 3
│   └── worker/     # Worker BullMQ (PDF)
├── packages/
│   ├── prisma/     # Schema + client compartilhado
│   └── shared/     # Tipos e schemas Zod compartilhados
└── docker/         # Docker Compose + Dockerfiles
```

## Rodar sem Docker (modo local)

Máquina sem Docker (ex: corporativa travada)? Veja **[WINDOWS_LOCAL_SETUP.md](./WINDOWS_LOCAL_SETUP.md)**
— roda tudo só com Node + pnpm usando SQLite, storage em disco e geração de PDF
inline. Resumo:

```powershell
pnpm install
pnpm db:generate
pnpm db:push
pnpm db:seed
pnpm dev
```

## Pré-requisitos (modo com Docker)

- Node.js 20+
- pnpm 9+ (`npm i -g pnpm`)
- Docker + Docker Compose

## Setup local (passo-a-passo)

```bash
# 1. Instalar dependências
pnpm install

# 2. Copiar variáveis de ambiente
cp .env.example .env

# 3. Subir infraestrutura (Postgres, Redis, MinIO, Evolution API)
pnpm docker:up

# 4. Gerar Prisma client + rodar migrations
pnpm db:generate
pnpm db:migrate

# 5. Popular banco com dados de demo
pnpm db:seed

# 6. Rodar tudo em paralelo (API + Worker + Web)
pnpm dev
```

Acesse:
- **Web:** http://localhost:5173
- **API:** http://localhost:3000/health
- **MinIO Console:** http://localhost:9001 (minioadmin / minioadmin)
- **Evolution Manager:** http://localhost:8080/manager

**Login demo:** `admin@docdesk.com` / `admin123`

## Comandos úteis

| Comando | Descrição |
|---|---|
| `pnpm dev` | Roda todos os apps em modo watch |
| `pnpm build` | Build de produção |
| `pnpm typecheck` | Verifica tipos em todos os pacotes |
| `pnpm db:migrate` | Cria nova migration |
| `pnpm db:studio` | Abre Prisma Studio (UI do banco) |
| `pnpm db:seed` | Popula com dados de demo |
| `pnpm docker:up` | Sobe infraestrutura |
| `pnpm docker:down` | Para infraestrutura |
| `pnpm docker:logs` | Logs dos containers |

## APIs principais

```
POST   /api/v1/auth/login              { email, password }
POST   /api/v1/auth/refresh            { refreshToken }
GET    /api/v1/auth/me

GET    /api/v1/patients                ?search&page&limit
POST   /api/v1/patients
GET    /api/v1/patients/:id
PATCH  /api/v1/patients/:id
DELETE /api/v1/patients/:id

GET    /api/v1/records
POST   /api/v1/records
PATCH  /api/v1/records/:id
POST   /api/v1/records/:id/finalize
POST   /api/v1/records/:id/regenerate-pdf
GET    /api/v1/records/:id/pdf         (redirect para signed URL)

GET    /api/v1/dashboard/stats

POST   /api/v1/webhooks/whatsapp       (webhook da Evolution/Meta)
```

## Fluxo WhatsApp

1. Médico cadastra `whatsappNumber` no perfil (via Prisma Studio ou endpoint admin).
2. Evolution API encaminha mensagens recebidas para `/api/v1/webhooks/whatsapp`.
3. `command-parser.ts` interpreta o texto (regex simples).
4. `command-handlers.ts` executa a ação e responde via Evolution.

**Comandos suportados:**
- `criar paciente <nome>`
- `buscar paciente <nome>`
- `nova ficha para <nome>`
- `enviar ficha do <nome>`
- `ajuda`

## Fluxo PDF

1. POST `/records/:id/regenerate-pdf` → enfileira job no Redis (BullMQ).
2. Worker consome o job:
   - Se a ficha tem `template`, usa `pdf-lib` para preencher AcroForm.
   - Caso contrário, renderiza HTML→PDF via Puppeteer.
3. PDF é salvo no S3 como `org/{orgId}/records/{recordId}/v{n}.pdf`.
4. Tabela `PdfVersion` mantém histórico.
5. GET `/records/:id/pdf` redireciona para signed URL (5min).

## Trocar WhatsApp Evolution → Meta Cloud

No `.env`:
```env
WHATSAPP_PROVIDER=meta
META_PHONE_NUMBER_ID=...
META_ACCESS_TOKEN=...
META_VERIFY_TOKEN=...
```

Implemente `MetaCloudClient` em `apps/api/src/infra/whatsapp-client.ts` seguindo a mesma interface `WhatsAppClient`.

## Deploy produção (resumo)

```bash
# Em uma VPS (Hetzner/Hostinger/Contabo)
git clone <repo>
cp .env.example .env  # editar com valores reais
docker compose -f docker/docker-compose.prod.yml up -d --build
docker compose exec api pnpm --filter @doc-desk/prisma migrate:deploy
```

Recomendado colocar Traefik ou Caddy na frente para TLS automático via Let's Encrypt.

## Roadmap

Veja a [especificação completa](./SPEC.md) — sprints, futuras melhorias e melhorias de segurança.

## Licença

Proprietário — uso interno.
