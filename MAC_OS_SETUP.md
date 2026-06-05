# Setup no macOS — DocDesk

Guia passo-a-passo pra rodar o projeto localmente em um Mac (Apple Silicon ou Intel).

---

## 1. Pré-requisitos

### 1.1. Homebrew (gerenciador de pacotes)

Se ainda não tem:

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

Depois de instalar, o terminal vai pedir pra rodar 2 linhas pra adicionar o `brew` ao PATH. **Rode essas linhas** (são copiáveis no próprio output do instalador). Em Apple Silicon (M1/M2/M3) ficam tipo:

```bash
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"
```

Confirme:
```bash
brew --version
```

### 1.2. Node.js + pnpm

```bash
brew install node@20
brew link --overwrite node@20

corepack enable
corepack prepare pnpm@9 --activate
```

Verifique:
```bash
node --version    # esperado v20.x.x
pnpm --version    # esperado 9.x.x
```

### 1.3. Docker

Escolha **uma** das opções abaixo. Recomendo **OrbStack** se o Mac for corporativo (Accenture), pois Docker Desktop tem restrição de licença para empresas com mais de 250 funcionários.

#### Opção A — OrbStack (recomendado pra corporativo)
Gratuito pra uso pessoal/dev, mais rápido e leve que Docker Desktop.
```bash
brew install --cask orbstack
open -a OrbStack
```
Abra o app, clique "Continue", aceite os termos.

#### Opção B — Docker Desktop
```bash
brew install --cask docker
open -a Docker
```
Aceite os termos. Aguarde aparecer o ícone verde do Docker na barra superior.

#### Opção C — Colima (sem GUI, 100% open source)
```bash
brew install colima docker docker-compose
colima start --cpu 4 --memory 4
```

Verifique:
```bash
docker --version
docker compose version
docker ps                 # deve retornar lista vazia, sem erro
```

---

## 2. Obter o projeto

### Opção A — Clonar do GitHub (se já estiver versionado)
```bash
git clone git@github.com:SEU_USER/doc-desk.git
cd doc-desk
```

### Opção B — Transferir do Windows via zip
No Windows, antes de zipar, **exclua os `node_modules`** (binários são específicos por OS):
```powershell
cd C:\Users\victor.braga\Desktop\doc_desk
Get-ChildItem -Recurse -Directory -Filter node_modules | Remove-Item -Recurse -Force
Compress-Archive -Path . -DestinationPath ..\doc_desk.zip
```
Mande o zip pelo OneDrive/Google Drive/AirDrop pro Mac. No Mac:
```bash
cd ~/Desktop
unzip doc_desk.zip -d doc_desk
cd doc_desk
```

### Opção C — Pen drive
Mesmo procedimento: limpe `node_modules` antes, copie a pasta inteira.

---

## 3. Configurar o ambiente

```bash
cp .env.example .env
```

Por padrão o `.env` já vem configurado pra rodar local. **Não precisa editar** pra começar.

(Em produção você vai trocar `JWT_SECRET`, credenciais do S3, etc.)

---

## 4. Instalar dependências

```bash
pnpm install
```

Vai baixar ~610 pacotes (1–2 minutos). Inclui binários nativos: `bcrypt`, `puppeteer` (Chromium), `prisma`.

> Se aparecer **"Cannot find module '@doc-desk/prisma'"** depois, rode `pnpm db:generate`.

---

## 5. Subir infraestrutura (Docker)

```bash
pnpm docker:up
```

Isso sobe 5 containers:

| Container | Porta | O que faz |
|---|---|---|
| `docdesk-postgres` | 5432 | Banco de dados |
| `docdesk-redis` | 6379 | Fila de jobs (geração de PDF) |
| `docdesk-minio` | 9000 / 9001 | Storage de PDFs (compatível S3) |
| `docdesk-minio-init` | — | Cria o bucket `doc-desk` automaticamente |
| `docdesk-evolution` | 8080 | API do WhatsApp (Baileys) |

Aguarde ~30s na primeira vez (Docker baixa as imagens). Verifique:
```bash
docker ps
```

Deve listar 4 containers `Up`. O `minio-init` aparece como `Exited (0)` — é normal, ele só cria o bucket e morre.

---

## 6. Migrar e popular o banco

```bash
pnpm db:generate    # gera o Prisma Client
pnpm db:migrate     # cria as tabelas (vai pedir nome da migration: "init" tá ok)
pnpm db:seed        # popula com Dr. Bruno + paciente demo
```

O seed faz upload automático do PDF `ficha_anestesica.pdf` pro MinIO e cria o template **"Ficha de Anestesia — Bruno Maciel"** em modo OVERLAY (pronto pra você mapear visualmente).

---

## 7. Rodar o app

```bash
pnpm dev
```

Esse comando sobe 3 processos em paralelo via Turbo:
- **API Fastify** → http://localhost:3000
- **Worker BullMQ** → consome jobs do Redis
- **Frontend Vue** → http://localhost:5173

Acesse:
- **App:** http://localhost:5173
- **MinIO Console:** http://localhost:9001 (`minioadmin` / `minioadmin`)
- **Evolution Manager (WhatsApp):** http://localhost:8080/manager

**Login demo:** `admin@docdesk.com` / `admin123`

---

## 8. Testar o editor de template PDF

1. Logue no app
2. Menu lateral → **Templates PDF**
3. Clique em **"Ficha de Anestesia — Bruno Maciel"** → abre o editor de Overlay
4. **Clique em qualquer ponto do PDF** pra posicionar um campo
5. No painel direito, escolha o dado (ex: `Paciente — Nome`)
6. Ajuste X/Y/fontSize se precisar
7. Repita pra cada campo do template
8. **Salvar mapeamento**
9. Pra testar de verdade: crie uma ficha vinculada a esse template, finalize, e o PDF é gerado com os valores nas coordenadas.

---

## 9. Comandos úteis do dia-a-dia

```bash
pnpm dev                  # roda tudo (API + Worker + Web)
pnpm docker:up            # sobe infra
pnpm docker:down          # para infra (mantém dados)
pnpm docker:logs          # logs dos containers
pnpm db:studio            # UI visual do banco (http://localhost:5555)
pnpm typecheck            # verifica tipos em todos os pacotes
pnpm build                # build de produção
```

---

## 10. Troubleshooting

### "EADDRINUSE: address already in use :::3000"
Outro processo está usando a porta. Mate e retente:
```bash
lsof -ti:3000 | xargs kill -9
```

### "Cannot connect to the Docker daemon"
O Docker (OrbStack/Desktop/Colima) não está rodando. Abra o app ou rode `colima start`.

### "P1001: Can't reach database server"
Postgres não subiu. Verifique:
```bash
docker ps                                          # postgres está Up?
docker logs docdesk-postgres                       # algum erro?
pnpm docker:down && pnpm docker:up                 # reset
```

### "Cannot find module '@doc-desk/prisma'" ou `@prisma/client did not initialize`
```bash
pnpm db:generate
```

### Reset total (apaga banco e PDFs)
```bash
docker compose -f docker/docker-compose.yml down -v
pnpm docker:up
pnpm db:migrate
pnpm db:seed
```

### Puppeteer falha com erro de Chromium
Apple Silicon precisa do Chromium ARM. Reinstale:
```bash
pnpm rebuild puppeteer
```

### Permissão negada no `corepack enable`
Em alguns Macs corporativos o link simbólico do `node` é protegido. Alternativa:
```bash
npm install -g pnpm@9
```

---

## 11. Próximos passos sugeridos

Quando tudo estiver rodando:

1. **Mapear os ~50 campos do template do Dr. Bruno** no editor visual (clique → escolhe dado → salva)
2. **Criar uma ficha de teste vinculada ao template** e finalizar pra ver o PDF preenchido
3. **Configurar WhatsApp** via Evolution Manager (http://localhost:8080/manager → criar instância, escanear QR code)
4. **Versionar no GitHub** se ainda não fez

---

## 12. Estrutura do projeto (referência rápida)

```
doc_desk/
├── apps/
│   ├── api/        Backend Fastify (REST + auth + módulos)
│   ├── web/        Frontend Vue 3 (Pinia + Tailwind)
│   └── worker/     Worker BullMQ (gera PDFs)
├── packages/
│   ├── prisma/     Schema do banco + Prisma Client
│   └── shared/     Schemas Zod e tipos compartilhados
├── docker/
│   ├── docker-compose.yml          (dev)
│   ├── docker-compose.prod.yml     (produção)
│   └── *.Dockerfile
├── .env.example
├── README.md
└── MAC_OS_SETUP.md  ← este arquivo
```

Bom desenvolvimento! 🚀
