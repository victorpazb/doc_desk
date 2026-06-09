# Adequação à LGPD — avaliação para a Fase 2

Avaliação prática do que o DocDesk precisa para se adequar à **LGPD (Lei
13.709/2018)**. O sistema processa **dados pessoais sensíveis** (dados de saúde —
fichas anestésicas, histórico clínico) e identificadores como CPF, logo se
enquadra no **regime mais rígido** da lei (art. 11).

> Este documento é uma base técnica e de processo para planejamento. **Não é
> parecer jurídico** — a adequação final deve ser validada com um advogado/DPO.

---

## 1. Por que a LGPD pesa aqui

- **Dado sensível (art. 5º, II e art. 11):** dados de saúde têm tratamento
  restrito. Não basta "consentimento genérico"; há bases legais específicas
  (ex.: tutela da saúde por profissionais/serviços de saúde, cumprimento de
  obrigação legal/regulatória).
- **Setor de saúde:** soma-se à LGPD a regulação do **prontuário** (CFM) — ex.:
  guarda do prontuário por **20 anos** (Res. CFM 1.821/2007), e boas práticas de
  prontuário eletrônico (SBIS/CFM, níveis NGS1/NGS2). Isso **interage** com o
  "direito à eliminação" (não se apaga prontuário só porque o titular pediu).

### Papéis (definir formalmente)
- **Controlador:** quem decide o tratamento — normalmente a **clínica/médico**.
- **Operador:** quem processa em nome do controlador — provavelmente **vocês**
  (fornecedor do software) e os subcontratados (hospedagem, WhatsApp, etc.).
- Isso muda obrigações e exige **contrato** (cláusulas de proteção de dados / DPA)
  entre as partes e com cada subprocessador.

---

## 2. O que o sistema JÁ tem a favor

| Item | Onde | Observação |
|---|---|---|
| Senhas com hash forte | bcrypt (cost 12) | ✅ adequado |
| Sessão com refresh + revogação | `RefreshToken` (hash, expiração, `revokedAt`) | ✅ bom |
| Multi-tenant por organização | `organizationId` em todas as queries | ✅ isolamento lógico |
| RBAC (papéis) | `User.role` (ADMIN/DOCTOR/ASSISTANT) | ⚠️ existe, pouco aplicado |
| Soft delete de paciente | `Patient.deletedAt` | ⚠️ não é eliminação real |
| Redação parcial de logs | [logger.ts](apps/api/src/infra/logger.ts) | ⚠️ cobre pouco (ver lacunas) |
| Hardening HTTP | `helmet`, `cors`, `rate-limit` | ✅ base ok |
| Modelo de auditoria | `AuditLog` no [schema.prisma](packages/prisma/schema.prisma) | ❌ **existe mas nunca é gravado** |

---

## 3. Lacunas (gap analysis) × LGPD

| # | Requisito LGPD | Estado atual | Ação na Fase 2 | Prioridade |
|---|---|---|---|---|
| 1 | **Trilha de auditoria** (quem acessou/alterou dado de saúde) — art. 37/46 | `AuditLog` definido mas **sem nenhum `create`** no código | Gravar auditoria em acesso/alteração/exclusão/exportação de paciente e ficha (usuário, ação, entidade, IP, timestamp) | 🔴 Alta |
| 2 | **Logs não podem vazar PII** — art. 6º, 46 | Redação só de `authorization/password/cpf/passwordHash`; `medicalNotes`, `clinicalHistory`, `address`, `email`, `phone` **não** redigidos; `LOG_LEVEL=debug` loga corpo | Ampliar `redact`; nunca logar corpo de saúde; reduzir nível em prod; política de retenção/rotação de logs | 🔴 Alta |
| 3 | **Criptografia em trânsito** — art. 46/47 | API sobe em HTTP; TLS dependeria de proxy | Forçar **HTTPS/TLS** (Traefik/Caddy), **HSTS** no helmet, redirect 80→443 | 🔴 Alta |
| 4 | **Criptografia em repouso** — art. 46 | Banco e PDFs em texto claro (SQLite local; Postgres sem cripto de campo) | Disco/volume criptografado; **criptografia de campos sensíveis** (ex.: `clinicalHistory`, `medicalNotes`); backups criptografados | 🟠 Média/Alta |
| 5 | **Base legal documentada** — art. 7/11 | Não há registro de base legal nem consentimento | Definir a base por finalidade (tutela da saúde, obrigação legal); registrar **consentimento** para usos secundários (ex.: enviar ficha por WhatsApp) | 🔴 Alta |
| 6 | **Direitos do titular** — art. 18 | Correção: ✅ (update). Acesso/portabilidade: ❌. Eliminação: só soft delete | Endpoint/processo de **exportação** (dados do titular em formato legível) e de **eliminação/anonimização** respeitando a guarda legal do prontuário | 🟠 Média |
| 7 | **Retenção e descarte** — art. 15/16 | Sem política; soft delete fica "para sempre" | Definir prazos (prontuário 20 anos), rotina de descarte/anonimização ao fim do prazo | 🟠 Média |
| 8 | **WhatsApp = transferência a operador** — art. 39 | Envio de ficha (PDF com dado de saúde) por WhatsApp | Avaliar risco, base legal e **DPA** com o provedor (Meta/Evolution); ver [BOT_INTEGRATION.md](BOT_INTEGRATION.md). Evitar enviar dado sensível por canal não-oficial | 🟠 Média |
| 9 | **Gestão de acesso / mínimo privilégio** — art. 46/50 | `requireRole` existe mas raramente aplicado | Aplicar RBAC por rota; revisar quem vê o quê; **MFA** para ADMIN; expiração/revisão de acessos | 🟠 Média |
| 10 | **Segredos e credenciais** — art. 46 | `JWT_SECRET` default fraco no `.env`; segredos em arquivo | Segredos fortes por ambiente; **secret manager**/variáveis seguras; rotação | 🔴 Alta |
| 11 | **Dados reais fora de produção** — art. 46 | `seed` cria dados fictícios (bom), mas não há regra contra usar dados reais em dev | Proibir dados reais em dev/homolog; **anonimização** para ambientes não-produtivos | 🟢 Baixa |
| 12 | **Backups e continuidade** — art. 46 | Não há estratégia documentada | Backup criptografado, testes de restauração, plano de DR | 🟠 Média |

---

## 4. Lacunas organizacionais (não são código, mas obrigatórias)

- **Encarregado (DPO) — art. 41:** indicar e publicar o contato.
- **Registro das Operações de Tratamento (ROPA) — art. 37:** inventário de quais
  dados, finalidades, bases legais, com quem são compartilhados, prazos.
- **Relatório de Impacto (RIPD/DPIA) — art. 38:** recomendado/esperado por se
  tratar de **dados sensíveis em escala** (alto risco).
- **Política de Privacidade + Aviso aos titulares:** clara, específica para saúde.
- **Contratos com operadores/subprocessadores:** hospedagem, WhatsApp, e-mail,
  qualquer terceiro que toque nos dados.
- **Plano de resposta a incidentes — art. 48:** processo para detectar, conter e
  **notificar a ANPD e os titulares** em prazo razoável.
- **Treinamento e termos de confidencialidade** da equipe.

---

## 5. Roadmap sugerido para a Fase 2

**Onda 1 — fundamentos técnicos (maior risco, menor esforço):**
1. Ativar a **trilha de auditoria** (lacuna #1) — o modelo já existe.
2. Endurecer **logs/redação** e baixar verbosidade em prod (#2).
3. **TLS/HTTPS + HSTS** e segredos fortes/rotacionáveis (#3, #10).

**Onda 2 — direitos e ciclo de vida do dado:**
4. **Base legal + consentimento** por finalidade (#5).
5. **Exportação** e **eliminação/anonimização** respeitando a guarda do prontuário (#6, #7).
6. **RBAC efetivo + MFA para ADMIN** (#9).

**Onda 3 — proteção avançada e processos:**
7. **Criptografia de campos sensíveis** e backups criptografados (#4, #12).
8. Revisar o canal **WhatsApp** com base legal + DPA (#8).
9. Entregáveis organizacionais: **DPO, ROPA, RIPD, política de privacidade,
   plano de incidentes, contratos** (seção 4).

---

## 6. Checklist rápido (para acompanhamento)

- [ ] Auditoria gravando acesso/alteração/exclusão/exportação
- [ ] Redação de logs cobrindo TODO dado sensível + retenção de logs
- [ ] HTTPS/TLS obrigatório + HSTS
- [ ] `JWT_SECRET` forte por ambiente + gestão de segredos
- [ ] Base legal definida por finalidade + registro de consentimento
- [ ] Exportação de dados do titular
- [ ] Processo de eliminação/anonimização (respeitando 20 anos do prontuário)
- [ ] Política de retenção e descarte
- [ ] RBAC por rota + MFA para ADMIN
- [ ] Criptografia de campos sensíveis + backups criptografados
- [ ] DPA com hospedagem e com o provedor de WhatsApp
- [ ] Encarregado (DPO) indicado
- [ ] ROPA + RIPD elaborados
- [ ] Política de privacidade publicada
- [ ] Plano de resposta a incidentes (notificação ANPD/titulares)

---

> **Nota sobre o modo local atual:** o SQLite em arquivo e o storage em disco
> são para **desenvolvimento**. Nada disso atende LGPD por si só — a adequação
> mira o ambiente de **produção** (Postgres, storage gerenciado, TLS, backups).
> Ver [WINDOWS_LOCAL_SETUP.md](WINDOWS_LOCAL_SETUP.md) e [ARCHITECTURE.md](ARCHITECTURE.md).
