# Integração de Bot (WhatsApp / Telegram) — estado atual e avaliação para o MVP

Documento para **decidir** se vale investir em WhatsApp agora ou começar por
Telegram. Cobre: o que já existe no código, o que falta para um teste de verdade,
a complexidade de cada canal e como validar a lógica do bot **hoje, sem Docker**.

---

## 1. O que já existe (inventário do código)

A integração de **WhatsApp já está parcialmente implementada**. Não há nada de
Telegram.

| Peça | Arquivo | Estado |
|---|---|---|
| Rota de webhook | [webhook.routes.ts](apps/api/src/modules/whatsapp/webhook.routes.ts) | ✅ `POST /api/v1/webhooks/whatsapp` (formato Evolution) |
| Parser de comandos (regex) | [command-parser.ts](apps/api/src/modules/whatsapp/command-parser.ts) | ✅ pronto e **agnóstico de canal** |
| Handlers (executam a ação) | [command-handlers.ts](apps/api/src/modules/whatsapp/command-handlers.ts) | ✅ pronto e **agnóstico de canal** |
| Cliente de envio | [whatsapp-client.ts](apps/api/src/infra/whatsapp-client.ts) | ⚠️ só Evolution; cai em *stub* se não configurado |
| Campo do usuário | `User.whatsappNumber` no [schema.prisma](packages/prisma/schema.prisma) | ✅ existe (único) |
| Cliente Meta Cloud | — | ❌ **não implementado** (é um TODO no README) |

**Comandos suportados:** `criar paciente <nome>`, `buscar paciente <nome>`,
`nova ficha para <nome>`, `enviar ficha do <nome>`, `ajuda`.

**Fato importante:** o miolo (`parseCommand` → `handleCommand`) **não depende do
WhatsApp**. Ele recebe um texto + um contexto (usuário/telefone) e devolve uma
ação. Trocar/adicionar um canal = escrever só um **adaptador** (receber mensagem
do canal → chamar esse miolo → enviar a resposta pelo canal). Isso vale tanto
para Meta Cloud quanto para Telegram.

### Como o fluxo funciona hoje (WhatsApp via Evolution)

```
WhatsApp do paciente
   │  (mensagem)
   ▼
Evolution API  ──webhook POST──▶  /api/v1/webhooks/whatsapp
                                     │ identifica o usuário pelo whatsappNumber
                                     │ parseCommand(texto) → handleCommand(...)
                                     ▼
                              resposta enviada de volta via Evolution
```

> O webhook identifica o usuário por `remoteJid.split('@')[0]` (o telefone) e só
> responde se existir um `User` com aquele `whatsappNumber`. O usuário demo do
> seed **não tem** `whatsappNumber` — precisa ser preenchido para o bot responder.

---

## 2. O que falta para um teste REAL

Independente do canal, o desafio comum é: **o provedor precisa conseguir chamar o
seu servidor** (webhook). Em `localhost` isso exige um **túnel público** (ex:
ngrok, cloudflared) — exceto no Telegram em modo *long polling* (ver abaixo).

### 2A. WhatsApp via Evolution API (não-oficial, Baileys)
O que é preciso:
1. **Docker** para subir o container da Evolution (não roda nesta máquina).
2. Um **número de WhatsApp real** dedicado para escanear o QR Code (o número fica
   "logado" na Evolution, como no WhatsApp Web).
3. **Túnel público** apontando para a API local (webhook).
4. Preencher `whatsappNumber` nos usuários.

Prós: rápido de prototipar, sem aprovação da Meta, grátis.
Contras: **viola os Termos de Uso do WhatsApp** → risco de **banir o número** a
qualquer momento. Não recomendado para produção/cliente real.

### 2B. WhatsApp via Meta Cloud API (oficial)
O que é preciso:
1. **Conta Meta Business** + app no Meta for Developers.
2. **Número de telefone dedicado** (não pode estar em uso no app normal do WhatsApp).
3. **Verificação do negócio** (documentos da empresa) para sair do modo de teste.
4. **Templates de mensagem aprovados** pela Meta para mensagens iniciadas pelo
   negócio (fora da janela de 24h após o cliente escrever).
5. **Webhook HTTPS público** + `verify token` (handshake de verificação).
6. Implementar o `MetaCloudClient` no código (hoje só existe a interface).

Prós: oficial, escalável, sem risco de ban.
Contras: **burocracia** (verificação + templates + revisão do app), e cobrança
por conversa acima da cota gratuita (~1k conversas/mês).

### 2C. Telegram (Bot API)
O que é preciso:
1. Falar com o **@BotFather** no Telegram e criar o bot → recebe um **token**
   (2 minutos, grátis, sem verificação).
2. Escolher o modo:
   - **Long polling** (`getUpdates`): o bot **busca** as mensagens. **Não precisa
     de URL pública nem túnel** — funciona em `localhost`/atrás de NAT. Ideal p/ dev.
   - **Webhook**: precisa de HTTPS público (como o WhatsApp).
3. Escrever um adaptador Telegram (cliente de envio + loop de polling) que reusa
   o `parseCommand`/`handleCommand` já existentes.

Prós: **setup trivial**, sem Docker, sem túnel, sem aprovação. Envio de PDF é
nativo. Roda 100% no seu modo local atual.
Contras: é Telegram — depende de o público (médicos/pacientes) **usar** Telegram.

---

## 3. Comparativo de complexidade

| Critério | Evolution (não-oficial) | Meta Cloud (oficial) | **Telegram** |
|---|---|---|---|
| Tempo até "primeiro hello" | Horas | Dias (verificação) | **~15 min** |
| Precisa de Docker | **Sim** | Não | **Não** |
| Precisa de túnel público (local) | Sim | Sim | **Não (long polling)** |
| Aprovação / verificação | Não | **Sim (negócio + templates)** | Não |
| Custo | Grátis | Cota grátis + pago | **Grátis** |
| Risco | **Ban do número** | Baixo | Baixo |
| Já implementado aqui | Parcial (cliente pronto) | Não (só interface) | Não |
| Esforço p/ rodar local | Alto | Alto | **Baixo** |
| Público no Brasil (clínicas) | **Alto (WhatsApp)** | **Alto (WhatsApp)** | Baixo/Médio |

**Resumo honesto:** tecnicamente, **Telegram é de longe o mais simples** e roda no
seu ambiente atual sem nada extra. Mas o **público-alvo está no WhatsApp** — então
a pergunta do MVP é menos "qual é mais fácil" e mais "o canal serve para
demonstrar valor a quem vai decidir".

---

## 4. Recomendação para o MVP

Depende do objetivo do MVP:

- **MVP para validar a LÓGICA do bot / demo interna rápida** → comece por
  **Telegram** (ou pelo simulador de webhook da seção 5). Você prova o fluxo
  "manda comando → cria/busca ficha → recebe PDF" em um dia, sem infra. Como o
  miolo é agnóstico, migrar para WhatsApp depois é incremental.

- **MVP para mostrar a CLIENTE/médico real** → o canal precisa ser **WhatsApp**.
  Nesse caso:
  - Para um **piloto/demo controlado**: Evolution API num servidor/VM com Docker
    (ciente do risco de ban — use número descartável).
  - Para **produção**: Meta Cloud API (encare a verificação + templates desde já).
  - Em ambos, será preciso um host com Docker/HTTPS — **não nesta máquina local**.

> Caminho de menor risco e maior aprendizado: **(1)** validar tudo com o simulador
> local (seção 5), **(2)** opcionalmente Telegram para uma demo viva, **(3)**
> decidir entre Evolution (piloto) e Meta Cloud (produção) já com a lógica provada.

---

## 5. Testar a lógica do bot HOJE, sem Docker (simulador de webhook)

Como o webhook é só um `POST` HTTP, dá para exercitar `parseCommand` +
`handleCommand` sem WhatsApp nenhum. Pré-requisitos e passos:

**Passo 1 — dar um `whatsappNumber` ao usuário demo** (via Prisma Studio
`pnpm db:studio`, ou um script). Ex.: `5511999999999`.

**Passo 2 — (importante) fazer o envio cair no _stub_.** Hoje o `.env` tem
`EVOLUTION_URL`/`EVOLUTION_KEY` preenchidos, então o cliente tentaria conectar na
Evolution (que não existe) e a resposta do bot falharia. Para testar offline,
deixe `EVOLUTION_URL` e `EVOLUTION_KEY` **vazios/removidos** no `.env` — aí o
`whatsapp-client` usa o `StubClient`, que só **escreve a resposta no log** em vez
de enviar. (Ver [whatsapp-client.ts](apps/api/src/infra/whatsapp-client.ts).)

**Passo 3 — simular a mensagem chegando** (com a API rodando):

```bash
curl -X POST http://localhost:3000/api/v1/webhooks/whatsapp \
  -H "Content-Type: application/json" \
  -d '{
    "event": "messages.upsert",
    "data": {
      "key": { "remoteJid": "5511999999999@s.whatsapp.net", "fromMe": false },
      "message": { "conversation": "ajuda" }
    }
  }'
```

Troque `"conversation"` por outros comandos: `"buscar paciente João"`,
`"nova ficha para João Silva"`, etc. A **resposta do bot** aparece no **log da
API** (modo stub). Assim você valida todo o fluxo de comandos sem depender de
WhatsApp, Evolution, Docker ou túnel.

> Observação: este simulador testa o **recebimento e o processamento**. O **envio
> real** (texto/PDF de volta ao celular) só acontece com a Evolution/Meta de fato
> conectadas.
