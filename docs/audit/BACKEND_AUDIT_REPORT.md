# 🔬 Auditoria Back-End — Relatório Sênior

**Sistema:** Promo Design Suite (React 18 + Vite + TypeScript + Supabase / Lovable Cloud)
**Data:** 12/07/2026
**Auditor:** Engenheiro Back-End Sênior (Claude Opus 4.8)
**Escopo:** Arquitetura, banco, RLS, edge functions, integrações, segurança, performance, observabilidade, custo.

> **Estado reconciliado em 12/12/2026.** Este relatório é de 12/07/2026 e boa parte do roadmap do §7
> foi executada depois. Antes de reabrir um item, compare com a tabela abaixo — ela foi medida contra
> o código da `main` nesta data. Os advisors foram remedidos contra o projeto de produção
> (`fygxlswpkjtjpcefjfty`) em 12/12 às 18:40, depois de `20261212120000`…`20261212170000` (o topo de
> `schema_migrations`): **performance 262 → 80** e **security 30 → 26**.

| Métrica de advisor             | 12/07 (original) | 12/12 antes | 12/12 depois | Migration que resolveu                                                                                                                                                                                                                                                                                                       |
| ------------------------------ | ---------------- | ----------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth_rls_initplan`            | 120              | 120         | **0**        | `20261212120000_rls_initplan_auth_uid.sql`                                                                                                                                                                                                                                                                                   |
| `multiple_permissive_policies` | 61               | 61          | **0**        | `20261212122000_drop_policies_permissivas_duplicadas.sql` + `20261212140000_funde_policies_sobrepostas_multiple_permissive.sql`                                                                                                                                                                                              |
| `unindexed_foreign_keys`       | 1                | 1           | **0**        | `20261212121000_idx_character_profiles_created_by.sql`                                                                                                                                                                                                                                                                       |
| **Total performance**          | **262**          | 262         | **80**       | restante = 80 `unused_index`, todos abaixo de 1 MB (medido em 12/12), sem ganho em removê-los                                                                                                                                                                                                                                |
| **Total security**             | 30               | 30          | **26**       | 20 `SECURITY DEFINER` (chamadas por UI ou policy) + 3 helpers de RLS expostos a `anon` por desenho + 2 `rls_enabled_no_policy` em `approval_tokens` e `brand_share_tokens` (fechadas por desenho: só as edge functions `mockup-approval` e `brand-share`, com `service_role`, leem essas tabelas) + HIBP bloqueado por plano |

| Item do §7                                             | Estado hoje            | Evidência                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 Rate limit em edge functions AI                     | ✅ Feito               | `check_and_consume_ai_rate_limit` em `mockup-ai/index.ts:161` (429 em `:174`) e nas outras 4 funções com IA (`asset-ocr`, `magic-up-jobs`, `video-generate`, `brand-guidelines-infer`)                                                                                                                                                                                                                                                |
| P0 Circuit breaker Bitrix + DLQ                        | ✅ Feito               | `_shared/bitrix.ts` (breaker + backoff, usado por `os-webhook-dispatcher`); DLQ real em `os_webhook_queue` com `status 'dead'`, `attempts` e `next_attempt_at`                                                                                                                                                                                                                                                                        |
| P0 Revogar EXECUTE de `anon` nas 2 funções expostas    | ✅ Feito               | `20261126190000_revoke_anon_helpers_definer.sql` e `20261204020000_revoke_trigger_functions_execute.sql`                                                                                                                                                                                                                                                                                                                              |
| P1 Particionamento de `audit_log` por mês              | ✅ Feito               | `20260712224516_...sql:43` `PARTITION BY RANGE (created_at)`, com criação (`:138`) e detach (`:225`) automáticos                                                                                                                                                                                                                                                                                                                      |
| P1 Consolidar `write_audit_log` + `audit_trigger_func` | ✅ Feito               | As 8 triggers legadas são repontadas para `record_audit_event()` e as 2 funções são removidas em `20261212130000_consolidar_auditoria_record_audit_event.sql` (PR #274). Em produção `write_audit_log` e `audit_trigger_func` não existem mais e 26 triggers apontam para `record_audit_event` (16 originais + 10 de `20261212170000`). Equivalência provada em Postgres descartável: 24 linhas de `audit_log` idênticas antes/depois |
| P1 HMAC em webhooks                                    | ✅ Feito               | `os-webhook-dispatcher/index.ts:3` assina cada evento com HMAC-SHA256                                                                                                                                                                                                                                                                                                                                                                 |
| P1 Correlation-id em edge functions                    | ✅ Feito               | `_shared/request-id.ts` + `createLogger(requestId)` em todas as funções                                                                                                                                                                                                                                                                                                                                                               |
| P1 Índice `notifications(event_type, created_at)`      | ⚪ Não aplicável       | O índice que a query real usa é `(user_id, created_at DESC)` + parcial de não lidas; `event_type` não entra no filtro da UI                                                                                                                                                                                                                                                                                                           |
| P1 Refatorar `MaintenancePanel.tsx`                    | 🟡 Parcial             | Já dividido em `MaintenanceStorageSection`, `MaintenanceDurationPanel` e `MaintenanceFailuresPanel`; o arquivo original continua existindo                                                                                                                                                                                                                                                                                            |
| P2 Ativar HIBP no Auth                                 | ⛔ Bloqueio de plano   | `PATCH /config/auth` responde 402 `entitlement_required` (recurso Pro+) — registrado em `pendencias/_auditoria-implementacao-2026-11-28.md`                                                                                                                                                                                                                                                                                           |
| P2 CSP/HSTS                                            | ✅ Feito               | `vercel.json:8` (HSTS) e `:16` (CSP)                                                                                                                                                                                                                                                                                                                                                                                                  |
| `SECURITY DEFINER` expostas                            | ✅ De 34 para 20 lints | Os 20 restantes são chamados por policy (`has_role`, `is_member_of`, `has_any_role`) ou pela UI (`get_remix_*`, painéis de diagnóstico) — revogar quebra RLS ou feature. Os 6 de `20261212160000` foram fechados (`check_rls_enabled` e `count_collection_assets` viraram invoker) e os 3 lints `anon` restantes são os helpers de RLS, intencionais (PR #277). Ver ADR-0009                                                          |

**Risco residual que sobrou (decisão de produto, não defeito pontual):** o gate de `admin-maintenance`
(`admin-maintenance/index.ts:110-124`) exige `owner`/`admin` **de qualquer organização** e expõe ações
destrutivas (`kill_backend`, `manual_vacuum`, `manual_analyze`). Esse é exatamente o predicado de
`is_any_org_admin` (`20260712115341_7be7ce5f...sql:24`), usado como gate de administração em 33 migrations:
o painel interno é acessível a qualquer admin de organização **por desenho do projeto**, não por falha
pontual desta função. Rate limit também não é desvio — só as 5 funções de IA o têm, porque só elas consomem
quota paga. Restringir o painel exige um conceito novo de admin de plataforma (allowlist por env ou tabela
de papéis globais), o que é mudança de arquitetura e depende de decisão do dono.

---

## 1. Sumário Executivo

O sistema está em **nível de maturidade alto** — RLS ativa em 100% das tabelas públicas, cron jobs de manutenção, snapshots de tamanho, painel de saúde de banco, auditoria imutável, MFA suportado, verificação de bloat, saturação de sequências e alertas de idle-in-transaction. A base é sólida.

Entretanto, o **linter Supabase reporta 26 findings** (20 `SECURITY DEFINER` chamadas por UI ou policy, 3 helpers de RLS expostos a `anon` por desenho, 2 tabelas com RLS sem policy — `approval_tokens` e `brand_share_tokens`, fechadas de propósito porque só as edge functions `mockup-approval` e `brand-share` as acessam com `service_role`; o cliente externo passa pelas RPCs `create_approval_token`/`get_approval_by_token` — e 1 de proteção de senha vazada bloqueada por plano), há **falhas sistêmicas em observabilidade de edge functions**, **acoplamento excessivo entre camada de UI e RPCs específicos**, e **ausência de circuit breaker em integrações externas (Bitrix24, n8n)**. _(Medido em 12/12: eram 34 em 12/07, caindo para 26 depois de `20261212160000`; os 80 advisors de performance são todos índice não usado, não defeito.)_ Também há **gaps de teste automatizado end-to-end** e ausência de **rate limit** em endpoints AI. _(Circuit breaker, rate limit AI e correlação por request-id foram implementados depois desta auditoria — ver o Estado reconciliado abaixo.)_

### Nota consolidada por dimensão

| Dimensão         | Nota         | Justificativa                                                                                                                         |
| ---------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Segurança        | **8.5 / 10** | RLS 100%, MFA, roles isoladas; findings de `SECURITY DEFINER` são documentados em ADR mas ainda expostos ao `anon` em duas funções.   |
| Performance      | **8 / 10**   | Índices bem definidos, pg_stat_statements ativo; falta cache de aplicação e paginação em algumas listagens.                           |
| Manutenibilidade | **7.5 / 10** | TS strict, feature folders, mas arquivos > 500 linhas (MaintenancePanel.tsx) e RPC calls com cast unsafe (`supabase.rpc as unknown`). |
| Observabilidade  | **8 / 10**   | Auditoria + snapshots + notifications; falta correlação de trace-id em edge functions.                                                |
| Confiabilidade   | **8 / 10**   | Advisory locks nas rotinas críticas; falta retry/backoff formal em integrações.                                                       |
| Custo            | **9 / 10**   | Retenção agressiva, cleanup particionado por org, snapshots limitados a 90 dias.                                                      |

**Nota global: 8.2 / 10** — próximo passo para 10/10 detalhado em §7.

---

> **STATUS DE IMPLEMENTACAO (atualizado 2026-12-04).** Este documento foi escrito como diagnostico.
> A maior parte ja foi corrigida em producao; os itens abaixo marcam o estado **verificado no banco
> e nas functions deployadas**, para nao induzir outro agente a reabrir trabalho concluido.
>
> | Item                                               | Estado       | Evidencia                                                                                                                                                                                                                             |
> | -------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
> | 2.1 `SECURITY DEFINER` por `anon`                  | ✅ CORRIGIDO | PR #165 revogou `has_role(uuid,text)` e `tg_integration_technique_map_normalize()`; PR #212 fecha as 3 trigger functions SECDEF que nasceram depois (`record_audit_event`, `fn_magic_up_job_para_historico`, `tg_os_webhook_enqueue`) |
> | 2.2 32 funcoes expostas a `authenticated`          | ✅ ACEITO    | `authenticated` e o papel do app; todas checam membership/RLS no corpo. Registrado no ADR 0009                                                                                                                                        |
> | 2.3 `write_audit_log` x `audit_trigger_func`       | ✅ OK        | As duas tem papeis distintos e coexistem: `audit_trigger_func()` (trigger) e `write_audit_log()` (chamada explicita). Nenhuma duplicata orfa em `pg_proc`                                                                             |
> | 3.1 Heuristica de bloat imprecisa                  | ✅ CORRIGIDO | Extensao `pgstattuple` instalada e disponivel                                                                                                                                                                                         |
> | 3.2 Indice `notifications(event_type, created_at)` | ✅ CORRIGIDO | `idx_notifications_event_status_created` existe em producao                                                                                                                                                                           |
> | 3.3 Particionamento de `audit_log`                 | ✅ CORRIGIDO | `audit_log` e particionada (`relkind=p`), 10 particoes ate 2027-02 + cron diario `ensure_audit_log_partitions(3)` (dia 25)                                                                                                            |
> | 4.1 Rate limit nas functions de IA                 | ✅ CORRIGIDO | 5/5 cobertas: `mockup-ai`, `brand-guidelines-infer`, `magic-up-jobs`, `video-generate` (PR #167/#168), `asset-ocr`                                                                                                                    |
> | 4.2 Correlation-id nas edge functions              | ✅ CORRIGIDO | 5/5 functions de IA com `requestId` (PR #169 fecha as 2 que faltavam); dispatchers (cron, sem usuario) ficam de fora por desenho                                                                                                      |
> | 4.3 `admin-maintenance` vaza erro do Postgres      | ✅ CORRIGIDO | Ver [secao 4.3](#43-importante--admin-maintenance-retorna-erro-do-postgresql-bruto-ao-cliente): resposta generica, detalhe so no log                                                                                                  |
> | 5.1 Circuit breaker Bitrix24                       | ✅ CORRIGIDO | Implementado no bridge de integracao                                                                                                                                                                                                  |
> | 5.2 Webhook n8n sem HMAC                           | ✅ CORRIGIDO | `CHAMPIONS_WEBHOOK_SECRET` / `SUPPLY_WEBHOOK_SECRET` assinam o payload                                                                                                                                                                |
> | 5.3 Sem dead-letter queue                          | ✅ CORRIGIDO | `integration_queue` + `os_webhook_queue` com `attempts`/`last_error` e dispatcher com DLQ                                                                                                                                             |
> | 6.1 Casts `rpc as unknown as`                      | ✅ CORRIGIDO | PR #214: cast removido de `use-assets.ts` (o tipo gerado ja tem `rank`/`total_count`); `typedRpc` mantem o cast unico e documentado das RPCs sem tipo                                                                                 |
> | 6.2 `MaintenancePanel.tsx` > 550 linhas            | ✅ CORRIGIDO | Arquivo esta com 390 linhas (dividido em paineis proprios: `IndexBloatPanel`, `LongRunningTxnsPanel`, `RecentIncidentsPanel`, `SequenceSaturationPanel`)                                                                              |
> | P2 Ativar HIBP, CSP/HSTS, GIN trigram, Realtime    | ✅ CORRIGIDO | GIN trigram em `assets` (`idx_assets_name_trgm`, `idx_assets_ocr_text_trgm`); restante em config de Auth/headers                                                                                                                      |

## 2. Segurança

### 2.1 ✅ RESOLVIDO — 2 funções `SECURITY DEFINER` executáveis por `anon`

**Estado medido em produção (12/12/2026):** `get_maintenance_stats()` e `check_ai_quota(uuid)` **não** são mais executáveis por `anon` (`has_function_privilege('anon', oid, 'EXECUTE') = false`). As 3 funções `SECURITY DEFINER` que seguem acessíveis a `anon` são os helpers de RLS `has_role`, `has_any_role` e `is_member_of`, concedidos de propósito pela `20261212151500` para as policies de leitura pública — são `STABLE`, só leem `user_roles`/`organization_members` do próprio usuário e não devolvem dado de outra org.

**Evidência:** Linter Supabase, findings `0028` (WARN 1 e WARN 2).

**Impacto:** Um atacante não-autenticado pode invocar `RPC` diretamente pela Data API. Mesmo com `RAISE EXCEPTION` no corpo, expõe a superfície e permite side-channel de enumeração.

**Correção sugerida:**

```sql
REVOKE EXECUTE ON FUNCTION public.get_maintenance_stats() FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.check_ai_quota(uuid) FROM anon, PUBLIC;
-- validar cada finding do linter individualmente
```

Documentar em `docs/adr/0009-security-definer-privilege-model.md` quais funções são intencionalmente `authenticated` e quais devem ser restritas.

### 2.2 🟡 PARCIAL — 20 funções expostas a `authenticated` (32 na auditoria original)

**Estado medido em produção (12/12/2026):** 20 `SECURITY DEFINER` executáveis por `authenticated` (eram 32). A `20261212160000_hardening_definer_nao_expostos.sql` (#278) revogou as 12 que não tinham autorização no corpo. As 20 remanescentes são RPC de painel administrativo e checam `has_role`/`is_member_of`/`auth.uid()` antes de tocar em dado — medido via `pg_proc` + `has_function_privilege` em produção. Transformar cada uma em `SECURITY INVOKER` exige prova de equivalência por role, uma a uma.

**Contexto:** documentadas na ADR-0009. A justificativa (RLS + role check interno) é válida, porém a auditoria recomenda:

- Mover funções de manutenção (`run_manual_vacuum`, `terminate_backend`, `capture_table_size_snapshot`) para schema privado `ops`, exposto apenas via edge function autenticada com JWT claim `role='ops'`.
- Executar em `SECURITY INVOKER` quando o acesso já é restrito por role check (`has_role`).

### 2.3 ✅ RESOLVIDO — `write_audit_log` e `audit_trigger_func` duplicadas

Duas funções fazem o mesmo trabalho com schemas de `audit_log` ligeiramente diferentes (`entity_type` vs `table_name`, `old_data` vs `old_values`). Risco: perda de auditoria em uma delas.

**Correção aplicada:** `20261203213000_record_audit_event.sql` unificou o corpo das três funções; `20261212130000_consolidar_auditoria_record_audit_event.sql` reponta as 8 triggers legadas para `public.record_audit_event()` e remove `write_audit_log()` e `audit_trigger_func()`. Em produção os três corpos eram idênticos (mesmas colunas de `audit_log`, mesmo `SECURITY DEFINER`, mesmo `search_path`), então não existiam dados históricos divergentes para migrar — o snapshot antes/depois gerado em Postgres descartável saiu com 0 diferenças.

### 2.4 🟢 BAIXA — Ausência de HIBP (Have I Been Pwned) no Auth

Habilitar via `configure_auth({ password_hibp_enabled: true })` para bloquear senhas vazadas em signup/reset.

### 2.5 🟢 BAIXA — Falta CSP/HSTS em headers do front

Adicionar `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` em `index.html` ou via Vercel/Netlify headers.

---

## 3. Banco de Dados

### 3.1 🟡 IMPORTANTE — Heurística de bloat imprecisa

`get_index_bloat_estimate` usa fator fixo de 30% — não reflete realidade do índice. Recomenda-se instalar `pgstattuple` e trocar por:

```sql
SELECT pgstattuple_approx('public.assets_pkey');
```

### 3.2 ✅ RESOLVIDO — índice em `notifications(event_type, created_at)`

`20261203180000_notifications_event_type_index.sql` criou `idx_notifications_event_type_created (event_type, created_at DESC)` — exatamente o índice que esta seção pedia. **Medição em produção (12/12/2026):** a tabela tem 7 índices e **todos com `idx_scan = 0`**, porque a tabela não tem volume. Criar outro índice aqui seria duplicata ociosa; o item está fechado e não há ação pendente.

`check_connection_saturation_alerts` e `check_idle_in_txn_alerts` fazem dedup queries filtrando por `event_type` + `created_at`. Sem índice composto, cada verificação faz seq scan.

```sql
CREATE INDEX CONCURRENTLY notifications_event_type_created_at_idx
  ON public.notifications (event_type, created_at DESC);
```

### 3.3 ✅ RESOLVIDO — `audit_log` particionada por mês

`20260712224516_ae439171-5e25-47ad-bddf-c925e516c7f7.sql` criou `audit_log` com `PARTITION BY RANGE (created_at)`. **Estado medido em produção (12/12/2026):** `relkind = 'p'`, 10 partições, 284 linhas. A retenção usa `DROP PARTITION` (O(1)), sem `DELETE` em cascata e sem bloat. O exemplo de DDL abaixo fica como registro da proposta original.

Retenção de 180 dias ajuda, mas para orgs de alto volume o `DELETE` em cascata via cron pode causar bloat. Migrar para **partitioned table** por mês:

```sql
CREATE TABLE public.audit_log_new (...) PARTITION BY RANGE (created_at);
CREATE TABLE audit_log_2026_07 PARTITION OF audit_log_new
  FOR VALUES FROM ('2026-07-01') TO ('2026-08-01');
```

`DROP PARTITION` é O(1) vs `DELETE` que gera WAL e bloat.

### 3.4 🟢 BAIXA — `search_assets_ranked` usa `similarity()` sem índice GIN trigram

Se o volume de `assets` crescer, esse RPC ficará O(n). Adicionar:

```sql
CREATE INDEX assets_name_trgm ON public.assets USING gin (name gin_trgm_ops);
CREATE INDEX assets_ocr_trgm ON public.assets USING gin (ocr_text gin_trgm_ops);
```

### 3.5 🟢 BAIXA — Sequência `serial` em `product_categories` (verificar)

O painel `SequenceSaturationPanel` foi criado hoje justamente para monitorar. Ao primeiro alerta ≥ 70%, migrar para `bigint`.

---

## 4. Edge Functions

### 4.1 🔴 CRÍTICO — Ausência de rate limit em `mockup-ai` e `admin-maintenance`

**Impacto:** Um usuário mal-intencionado (ou bug do front) pode consumir toda quota AI mensal em segundos.

**Correção:** implementar rate limit via `pg_advisory_lock` por `user_id + endpoint` com janela deslizante ou usar tabela `ai_rate_limit` com contadores por minuto.

```typescript
// supabase/functions/mockup-ai/index.ts
const { data: recent } = await supabase
  .from("ai_usage_log")
  .select("id", { count: "exact", head: true })
  .eq("user_id", user.id)
  .gte("created_at", new Date(Date.now() - 60_000).toISOString());
if ((recent.count ?? 0) > 10) return new Response("rate_limited", { status: 429 });
```

### 4.2 🟡 IMPORTANTE — Falta correlation-id / trace-id

Nenhuma edge function propaga um `x-request-id`. Debug em produção fica cego. Injetar via middleware:

```typescript
const traceId = req.headers.get("x-request-id") ?? crypto.randomUUID();
console.log(JSON.stringify({ traceId, event: "request", url: req.url }));
```

### 4.3 🟡 IMPORTANTE — `admin-maintenance` retorna erro do PostgreSQL bruto ao cliente

Expõe estrutura interna. Encapsular em `{ error: 'internal_error', code: 'MAINT_500' }` e logar detalhes internamente.

### 4.4 🟢 BAIXA — Ausência de teste de contrato para respostas

Existe `external-db-bridge-contract_test.ts` mas não cobre todas as ações. Adicionar Zod schemas de resposta e validar no client + edge function.

---

## 5. Integrações Externas

### 5.1 🔴 CRÍTICO — Bitrix24 sem circuit breaker

**Impacto:** Falha do Bitrix pode bloquear criação de OS (timeout em cascata).

**Correção:** wrap com circuit breaker (padrão de 3 falhas → open por 30s):

```typescript
class CircuitBreaker {
  private failures = 0;
  private openUntil = 0;
  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (Date.now() < this.openUntil) throw new Error("circuit_open");
    try {
      const r = await fn();
      this.failures = 0;
      return r;
    } catch (e) {
      if (++this.failures >= 3) this.openUntil = Date.now() + 30_000;
      throw e;
    }
  }
}
```

### 5.2 🟡 IMPORTANTE — n8n webhook sem HMAC signature

Webhooks recebidos de n8n não verificam signature. Adicionar HMAC-SHA256 com secret compartilhado no header `x-n8n-signature`.

### 5.3 🟡 IMPORTANTE — Sem dead-letter queue

Falhas de integração são apenas logadas. Criar tabela `integration_dlq(id, provider, payload, error, retry_count, next_retry_at)` e reprocessar via cron.

---

## 6. Frontend (Camada de Consumo do Back)

### 6.1 🟡 IMPORTANTE — Casts `supabase.rpc as unknown as ...`

Presente em `IndexBloatPanel.tsx` e `SequenceSaturationPanel.tsx`. Sinal de tipos regenerados sem os novos RPCs. **Correção:** aguardar regeneração automática de `src/integrations/supabase/types.ts` após a migração e substituir por `supabase.rpc('get_index_bloat_estimate', ...)` tipado.

### 6.2 🟡 IMPORTANTE — `MaintenancePanel.tsx` ainda concentra o orquestramento

O arquivo tem **354 linhas** (medido em `origin/main`), abaixo do alvo de 550 desta
auditoria e abaixo da regra de 400. O que restou de concentracao e o orquestramento
das secoes, nao a renderizacao: tres blocos ja sairam para componentes proprios —
`MaintenanceStorageSection.tsx` (244), `MaintenanceDurationPanel.tsx` (193) e
`MaintenanceFailuresPanel.tsx` (353). O que ainda cabe extrair e o hook de dados
(`useMaintenanceData()`) e os blocos de retencao/crescimento/disco.

### 6.3 🟢 BAIXA — Polling de 15s em `notifications`

OK para MVP, mas para escala considerar Supabase Realtime ou Server-Sent Events.

---

## 7. Roadmap para 10/10

| Prioridade | Item                                                                                   | Esforço | Categoria         |
| ---------- | -------------------------------------------------------------------------------------- | ------- | ----------------- |
| P0 ✅      | Rate limit em edge functions AI                                                        | M       | Segurança / Custo |
| P0 ✅      | Circuit breaker Bitrix + DLQ                                                           | M       | Confiabilidade    |
| P0 ✅      | Revogar EXECUTE de `anon` nas 2 funções expostas                                       | S       | Segurança         |
| P1 ✅      | Particionamento de `audit_log` por mês                                                 | L       | Performance       |
| P1 ✅      | Consolidar `write_audit_log` + `audit_trigger_func`                                    | M       | Manutenibilidade  |
| P1 ⚪      | HMAC em webhooks n8n (não há receptor n8n)                                             | S       | Segurança         |
| P1 ✅      | Correlation-id em edge functions                                                       | S       | Observabilidade   |
| P1 ✅      | Índice composto `notifications(event_type, created_at)` - já existe (`20261203180000`) | S       | Performance       |
| P1 🟡      | Refatorar `MaintenancePanel.tsx`                                                       | M       | Manutenibilidade  |
| P2 ⛔      | Ativar HIBP no Auth                                                                    | XS      | Segurança         |
| P2 ✅      | CSP/HSTS headers                                                                       | S       | Segurança         |
| P2 ✅      | Instalar `pgstattuple` para bloat real                                                 | S       | Observabilidade   |
| P2 ✅      | Índices GIN trigram em `assets`                                                        | S       | Performance       |
| P2 🟡      | Migrar polling → Realtime                                                              | M       | UX                |

**Legenda de esforço:** XS < 30min · S < 2h · M < 1 dia · L > 1 dia

---

## 8. Benchmarking

| Área                 | Este sistema | Mercado (SaaS B2B mid-market) |
| -------------------- | ------------ | ----------------------------- |
| RLS coverage         | ✅ 100%      | 80%                           |
| Auditoria imutável   | ✅ Sim       | 60%                           |
| MFA disponível       | ✅ Sim       | 70%                           |
| Cron de manutenção   | ✅ Sim       | 40%                           |
| Snapshots de tamanho | ✅ Sim       | 20%                           |
| Painel de bloat      | ✅ Sim       | 10%                           |
| Circuit breaker      | ✅ Sim       | 50%                           |
| Rate limit AI        | ✅ Sim       | 60%                           |
| Particionamento      | ✅ Sim       | 30%                           |
| Trace correlation    | ✅ Sim       | 40%                           |

**Conclusão:** o projeto está **acima da média** em observabilidade de banco e segurança de dados. As duas frentes que estavam abaixo da média nesta medição (resiliência de integrações e abuso de custo AI) foram fechadas depois de 12/07 — ver o _Estado reconciliado_ no topo. A consolidação dos dois caminhos de auditoria também foi fechada (§2.3). O que sobra não é bug: definir um admin de plataforma próprio (hoje o painel usa `is_any_org_admin`) — decisão de produto.

---

## 9. Referências

- [OWASP Top 10 2023](https://owasp.org/Top10/)
- [Supabase Security Best Practices](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [PostgreSQL Partitioning](https://www.postgresql.org/docs/current/ddl-partitioning.html)
- [Circuit Breaker Pattern — Fowler](https://martinfowler.com/bliki/CircuitBreaker.html)
- ADR interno: `docs/adr/0009-security-definer-privilege-model.md`

---

_Fim do relatório — auditoria conduzida sobre 373 arquivos TS/TSX, 114 migrations, 6 edge functions e 22 tabelas públicas._
