# Quick Start — DocDesk (modo local, sem Docker)

Guia de 2 minutos para subir o projeto no Windows usando só Node + pnpm.
Detalhes da arquitetura em [ARCHITECTURE.md](ARCHITECTURE.md).

## Pré-requisitos

- **Node.js 20+** — confira: `node -v`
- **pnpm 9+** — confira: `pnpm -v`

(Não precisa de Docker, Postgres, Redis nem MinIO.)

## Subir do zero

Rode na raiz do projeto, em ordem:

```powershell
pnpm install        # 1. instala dependências
pnpm db:generate    # 2. gera o Prisma Client
pnpm db:push        # 3. cria o banco SQLite (packages/prisma/dev.db)
pnpm db:seed        # 4. popula com dados demo
pnpm dev            # 5. sobe API + Frontend
```

Pronto. Acesse:

| O quê | URL |
|---|---|
| App (frontend) | http://localhost:5173 |
| API (health check) | http://localhost:3000/health |

**Login demo:** `admin@docdesk.com` / `admin123`

O seed cria: a clínica demo, o usuário admin, um paciente (João Silva), uma ficha
em rascunho e um template de PDF.

## Dia a dia

```powershell
pnpm dev            # roda API + Web (o que você usa no dia a dia)
pnpm db:studio      # abre uma UI visual do banco
pnpm db:seed        # repopula os dados demo
```

## Testar o fluxo principal

1. Faça login no app.
2. Veja a lista de pacientes / fichas.
3. Abra a ficha do João Silva e clique em **finalizar** → a API gera o PDF na hora.
4. Baixe o PDF pela própria ficha.

## Derrubar a aplicação (parar tudo)

Se subiu com `pnpm dev` num terminal, o mais simples é **`Ctrl + C`** nesse
terminal. Para garantir que nada ficou rodando, use os comandos abaixo.

### Opção A — pelas portas (cirúrgico, recomendado)
Mata só o que ocupa a API (3000) e o frontend (5173):

**Windows (PowerShell):**
```powershell
Get-NetTCPConnection -LocalPort 3000,5173 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
```

**Linux / macOS:**
```bash
lsof -ti :3000,:5173 | xargs -r kill -9
```

### Opção B — matar todo o Node (martelo)
Use só se **nenhum outro app Node** importante estiver aberto — mata todos:

**Windows (PowerShell):**
```powershell
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
# ou no CMD:  taskkill /IM node.exe /F
```

**Linux / macOS:**
```bash
killall node          # encerramento "educado" (SIGTERM)
killall -9 node       # forçado, se não morrer
```

### Conferir se ficou limpo
```powershell
# Windows
Get-NetTCPConnection -LocalPort 3000,5173 -State Listen -ErrorAction SilentlyContinue
```
```bash
# Linux / macOS
lsof -i :3000 -i :5173
```
Se não retornar nada, está tudo derrubado. Isso **não apaga dados** — para subir
de novo, é só `pnpm dev`.

## Resetar tudo (apaga banco e PDFs)

**Windows (PowerShell):**
```powershell
Remove-Item packages/prisma/dev.db* -Force -ErrorAction SilentlyContinue
Remove-Item storage -Recurse -Force -ErrorAction SilentlyContinue
pnpm db:push
pnpm db:seed
```

**Linux / macOS:**
```bash
rm -f packages/prisma/dev.db*
rm -rf storage
pnpm db:push
pnpm db:seed
```

## Problemas comuns

| Sintoma | Solução |
|---|---|
| `EADDRINUSE :3000` ou `:5173` | Porta ocupada. Feche o processo antigo ou reinicie o terminal. |
| `Cannot find module '@doc-desk/prisma'` ou erro do Prisma Client | Rode `pnpm db:generate`. |
| Login falha / banco vazio | Rode `pnpm db:push` e depois `pnpm db:seed`. |
| Mudou o `schema.prisma` | Rode `pnpm db:push` (e `pnpm db:generate` se mudou modelos). |

> Para o setup completo (e como voltar ao modo com Docker), veja
> [WINDOWS_LOCAL_SETUP.md](WINDOWS_LOCAL_SETUP.md).
