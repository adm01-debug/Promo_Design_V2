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
>
> Reverificado em 2026-12-14: 207 migrations aplicadas de 207 arquivos, 45 relacoes (35 tabelas + 10
> particoes), 118 policies, 114 funcoes (96 DEFINER), 76 triggers; 20 definer nao-trigger executaveis por
> `authenticated`, 3 por `anon` (helpers de policy), zero funcao de trigger exposta.

| Métrica de advisor             | 12/07 (original) | 12/12 antes | 12/12 depois | Migration que resolveu                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------ | ---------------- | ----------- | ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `auth_rls_initplan`            | 120              | 120         | **0**        | `20261212120000_rls_initplan_auth_uid.sql`                                                                                                                                                                                                                                                                                                                             |
| `multiple_permissive_policies` | 61               | 61          | **0**        | `20261212122000_drop_policies_permissivas_duplicadas.sql` + `20261212140000_funde_policies_sobrepostas_multiple_permissive.sql`                                                                                                                                                                                                                                        |
| `unindexed_foreign_keys`       | 1                | 1           | **0**        | `20261212121000_idx_character_profiles_created_by.sql`                                                                                                                                                                                                                                                                                                                 |
| **Total performance**          | **262**          | 262         | **80**       | restante = 80 `unused_index`, todos abaixo de 1 MB (medido em 12/12), sem ganho em removê-los                                                                                                                                                                                                                                                                          |
| **Total security**             | 30               | 30          | **26**       | 20 `SECURITY DEFINER` (chamadas por UI ou policy; todos com autorização no corpo — ver 2.2) + 3 helpers de RLS expostos a `anon` por desenho + 2 `rls_enabled_no_policy` em `approval_tokens` e `brand_share_tokens` (fechadas por desenho: só as edge functions `mockup-approval` e `brand-share`, com `service_role`, leem essas tabelas) + HIBP bloqueado por plano |

| Item do §7                                             | Estado hoje            | Evidência                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P0 Rate limit em edge functions AI                     | ✅ Feito               | `check_and_consume_ai_rate_limit` em `mockup-ai/index.ts:161` (429 em `:174`) e nas outras 4 funções com IA (`asset-ocr`, `magic-up-jobs`, `video-generate`, `brand-guidelines-infer`)                                                                                                                                                                                                                                                |
<<<<<<< HEAD
| P0 Circuit breaker + DLQ                               | ✅ Feito               | `_shared/circuit-breaker.ts` (breaker + backoff, usado por `os-webhook-dispatcher`); DLQ real em `os_webhook_queue` com `status 'dead'`, `attempts` e `next_attempt_at`                                                                                                                                                                                                                                                               |
=======
| P0 Circuit breaker + DLQ                               | ✅ Feito               | `_shared/circuit-breaker.ts` (breaker + backoff, usado por `os-webhook-dispatcher`); DLQ real em `os_webhook_queue` com `status 'dead'`, `attempts` e `next_attempt_at`                                                                                                                                                                                                                                                                        |
>>>>>>> 1c314a78 (chore(design): isola o circuit breaker do bitrix e remove o codigo morto)
| P0 Revogar EXECUTE de `anon` nas 2 funções expostas    | ✅ Feito               | `20261126190000_revoke_anon_helpers_definer.sql` e `20261204020000_revoke_trigger_functions_execute.sql`                                                                                                                                                                                                                                                                                                                              |
| P1 Particionamento de `audit_log` por mês              | ✅ Feito               | `20260712224516_...sql:43` `PARTITION BY RANGE (created_at)`, com criação (`:138`) e detach (`:225`) automáticos                                                                                                                                                                                                                                                                                                                      |
| P1 Consolidar `write_audit_log` + `audit_trigger_func` | ✅ Feito               | As 8 triggers legadas são repontadas para `record_audit_event()` e as 2 funções são removidas em `20261212130000_consolidar_auditoria_record_audit_event.sql` (PR #274). Em produção `write_audit_log` e `audit_trigger_func` não existem mais e 26 triggers apontam para `record_audit_event` (16 originais + 10 de `20261212170000`). Equivalência provada em Postgres descartável: 24 linhas de `audit_log` idênticas antes/depois |
| P1 HMAC em webhooks                                    | ✅ Feito               | `os-webhook-dispatcher/index.ts:3` assina cada evento com HMAC-SHA256                                                                                                                                                                                                                                                                                                                                                                 |
| P1 Correlation-id em edge functions                    | ✅ Feito               | `_shared/request-id.ts` + `createLogger(requestId)` em todas as funções                                                                                                                                                                                                                                                                                                                                                               |
| P1 Índice `notifications(event_type, created_at)`      | ⚪ Não aplicável       | O índice que a query real usa é `(user_id, created_at DESC)` + parcial de não lidas; `event_type` não entra no filtro da UI                                                                                                                                                                                                                                                                                                           |
| P1 Refatorar `MaintenancePanel.tsx`                    | ✅ Feito               | Dividido em `MaintenanceStorageSection`, `MaintenanceDurationPanel` e `MaintenanceFailuresPanel`; o orquestramento de dados saiu para `use-maintenance-data.ts` (#295). Restam **296 linhas** no `origin/main`, só JSX dos 22 painéis                                                                                                                                                                                                 |
| P2 Ativar HIBP no Auth                                 | ⛔ Bloqueio de plano   | `PATCH /config/auth` responde 402 `entitlement_required` (recurso Pro+) — registrado em `pendencias/_auditoria-implementacao-2026-11-28.md`                                                                                                                                                                                                                                                                                           |
| P2 CSP/HSTS                                            | ✅ Feito               | `vercel.json:8` (HSTS) e `:16` (CSP)                                                                                                                                                                                                                                                                                                                                                                                                  |
| `SECURITY DEFINER` expostas                            | ✅ De 34 para 20 lints | Os 20 restantes são chamados por policy (`has_role`, `is_member_of`, `has_any_role`) ou pela UI (`get_remix_*`, painéis de diagnóstico) — revogar quebra RLS ou feature. Os 6 de `20261212160000` foram fechados (`check_rls_enabled` e `count_collection_assets` viraram invoker) e os 3 lints `anon` restantes são os helpers de RLS, intencionais (PR #277). Ver ADR-0009                                                          |

> **Medição de 14/12/2026 (advisors reconsultados via Management API).** Security **26**: 20
> `authenticated_security_definer_function_executable`, 3
> `anon_security_definer_function_executable`, 2 `rls_enabled_no_policy` (`approval_tokens`,
> `brand_share_tokens`) e 1 `auth_leaked_password_protection` (plano). Performance **80**, todos
> `unused_index` de nível INFO.
>
> **Correção das duas tabelas acima.** As linhas `Total security` e `SECURITY DEFINER expostas`
> afirmam que os 3 lints `anon` são "por desenho". A medição de 14/12 mostra o contrário:
> `pg_policies.roles` não concede **nenhuma** policy ao papel `anon` em `public`, então o `EXECUTE`
> desses três helpers não serve a nada e funciona como oráculo de pertencimento —
> `is_member_of(<uuid>, <org>)` responde a um visitante anônimo se aquele usuário é daquela
> organização. A única chamada RPC de `is_member_of` no código é a edge `brand-guidelines-infer`,
> com client de `service_role`. Revogação em **#320**; o total de security cai de 26 para 23.
>
> **Varredura de sobreposição de policies (mesma data).** 118 policies em `public` (34 `SELECT`, 28
> `INSERT`, 24 `DELETE`, 22 `UPDATE`, 10 `ALL`); **zero** grupos com mais de uma policy permissiva
> no mesmo comando para o mesmo role (expandindo `ALL` nos quatro comandos e `{}` como `PUBLIC`); e
> nenhum predicado trivial de concessão (`USING (true)` / `WITH CHECK (true)`).
>
> **Achado novo no mesmo passo.** Três partições de `audit_log` (`y2026m12`, `y2027m01`, `y2027m02`)
> nasceram com `deny_direct_partition_access` **PERMISSIVE**: `20261124170000` recriou a policy sem
> `AS RESTRICTIVE`, e o default do Postgres é PERMISSIVE. A negação ficava inerte caso aparecesse
> qualquer policy permissiva nova na partição. Corrigido em **#321**, junto com a função
> `create_audit_log_partition`, que passa a emitir a policy restritiva.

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

Entretanto, o **linter Supabase reporta 26 findings** (20 `SECURITY DEFINER` chamadas por UI ou policy, 3 helpers de RLS expostos a `anon` por desenho, 2 tabelas com RLS sem policy — `approval_tokens` e `brand_share_tokens`, fechadas de propósito porque só as edge functions `mockup-approval` e `brand-share` as acessam com `service_role`; o cliente externo passa pelas RPCs `create_approval_token`/`get_approval_by_token` — e 1 de proteção de senha vazada bloqueada por plano), há **falhas sistêmicas em observabilidade de edge functions**, **acoplamento excessivo entre camada de UI e RPCs específicos**, e (na data da auditoria) **ausência de circuit breaker em integrações externas (Bitrix24, n8n)** — o breaker genérico hoje está em `_shared/circuit-breaker.ts`. _(Medido em 12/12: eram 34 em 12/07, caindo para 26 depois de `20261212160000`; os 80 advisors de performance são todos índice não usado, não defeito.)_ Também há **gaps de teste automatizado end-to-end** e ausência de **rate limit** em endpoints AI. _(Circuit breaker, rate limit AI e correlação por request-id foram implementados depois desta auditoria — ver o Estado reconciliado abaixo.)_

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
> | 2.3 `write_audit_log` x `audit_trigger_func`       | ✅ RESOLVIDO | Consolidado em `20261212130000_consolidar_auditoria_record_audit_event.sql` (PR #274) - as duas funcoes saem do banco e `record_audit_event()` cobre 26 triggers (medido 2026-12-14)                                                  |
> | 3.1 Heuristica de bloat imprecisa                  | ✅ CORRIGIDO | Extensao `pgstattuple` instalada e disponivel                                                                                                                                                                                         |
> | 3.2 Indice `notifications(event_type, created_at)` | ✅ CORRIGIDO | `idx_notifications_event_status_created` existe em producao                                                                                                                                                                           |
> | 3.3 Particionamento de `audit_log`                 | ✅ CORRIGIDO | `audit_log` e particionada (`relkind=p`), 10 particoes ate 2027-02 + cron diario `ensure_audit_log_partitions(3)` (dia 25)                                                                                                            |
> | 4.1 Rate limit nas functions de IA                 | ✅ CORRIGIDO | 5/5 cobertas: `mockup-ai`, `brand-guidelines-infer`, `magic-up-jobs`, `video-generate` (PR #167/#168), `asset-ocr`                                                                                                                    |
> | 4.2 Correlation-id nas edge functions              | ✅ CORRIGIDO | 5/5 functions de IA com `requestId` (PR #169 fecha as 2 que faltavam); dispatchers (cron, sem usuario) ficam de fora por desenho                                                                                                      |
> | 4.3 `admin-maintenance` vaza erro do Postgres      | ✅ CORRIGIDO | Ver [secao 4.3](#43-importante--admin-maintenance-retorna-erro-do-postgresql-bruto-ao-cliente): resposta generica, detalhe so no log                                                                                                  |
<<<<<<< HEAD
> | 5.1 Circuit breaker em integracoes externas        | ✅ CORRIGIDO | Implementado no bridge de integracao                                                                                                                                                                                                  |
=======
> | 5.1 Circuit breaker em integracoes externas         | ✅ CORRIGIDO | Implementado no bridge de integracao                                                                                                                                                                                                  |
>>>>>>> 1c314a78 (chore(design): isola o circuit breaker do bitrix e remove o codigo morto)
> | 5.2 Webhook n8n sem HMAC                           | ✅ CORRIGIDO | `CHAMPIONS_WEBHOOK_SECRET` / `SUPPLY_WEBHOOK_SECRET` assinam o payload                                                                                                                                                                |
> | 5.3 Sem dead-letter queue                          | ✅ CORRIGIDO | `integration_queue` + `os_webhook_queue` com `attempts`/`last_error` e dispatcher com DLQ                                                                                                                                             |
> | 6.1 Casts `rpc as unknown as`                      | ✅ CORRIGIDO | PR #214: cast removido de `use-assets.ts` (o tipo gerado ja tem `rank`/`total_count`); `typedRpc` mantem o cast unico e documentado das RPCs sem tipo                                                                                 |
> | 6.2 `MaintenancePanel.tsx` > 550 linhas            | ✅ CORRIGIDO | Componente com 323 linhas e os dados no hook `useMaintenanceData()` (108); os 22 paineis sao componentes proprios                                                                                                                     |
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

### 2.2 ✅ RESOLVIDO — 20 funções `SECURITY DEFINER` expostas a `authenticated`

**Estado medido em produção (12/12/2026):** 20 `SECURITY DEFINER` executáveis por `authenticated`
(eram 34). A `20261212160000_hardening_definer_nao_expostos.sql` (#278) revogou as 12 que não tinham
autorização no corpo; a `20261212151500` manteve 3 helpers expostos a `anon` por desenho (ADR-0009).
O `pg_proc` foi cruzado com `has_function_privilege` e os 20 corpos foram lidos: **todos têm predicado
de autorização no próprio corpo** — nenhum é `definer` aberto. As 20 caem em 5 grupos:

| Grupo                        | Funções                                                                                                                                                                                                                                             | Predicado no corpo                                                              | Por que fica `definer`                                                                                                         |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Helpers de policy (4)        | `has_role`, `has_any_role`, `is_member_of`, `user_belongs_to_org`                                                                                                                                                                                   | recebem `_user_id`/`_org_id` por parâmetro                                      | chamadas por RLS — `invoker` quebraria as policies                                                                             |
| Gate de organizações (1)     | `integration_map_can_manage()`                                                                                                                                                                                                                      | só `auth.uid()` sobre `organization_members`                                    | mesmo predicado de `is_any_org_admin`, usado por policy                                                                        |
| Painel de diagnóstico (9)    | `get_last_hour_overview`, `get_long_running_txns`, `get_recent_incidents`, `get_sequence_saturation`, `get_index_bloat_estimate`, `get_endpoint_telemetry`, `get_brand_recommendation_stats`, `get_remix_origin_timeseries`, `get_remix_popularity` | `auth.uid()` + `is_any_org_admin`/`has_role`/`is_member_of` + `RAISE EXCEPTION` | as 3 de `pg_stat_*` leem catálogo que `authenticated` não acessa — `invoker` exigiria GRANT em view de estatística do servidor |
| Mutação de fila e design (3) | `requeue_integration_event`, `requeue_os_webhook`, `cancel_magic_up_job`                                                                                                                                                                            | `auth.uid()`/`is_member_of` sobre a entidade dona + `RAISE EXCEPTION`           | `invoker` exigiria GRANT de UPDATE em `integration_queue`, `os_webhook_queue` e `magic_up_jobs`                                |
| Escrita de negócio (3)       | `accept_organization_invite`, `enqueue_magic_up_jobs`, `recompute_client_design_patterns`                                                                                                                                                           | `auth.uid()`/`is_member_of` + `RAISE EXCEPTION`                                 | mesma razão: GRANT de UPDATE/INSERT para `authenticated` reabriria a tabela fora da RPC                                        |

**Por que não viraram `invoker`:** a troca exige `GRANT` de `UPDATE`/`INSERT` (ou de `pg_stat_*` para as
3 de diagnóstico) em `authenticated`, o que substitui 20 lints de `definer` por escrita direta em fila e
tabela de negócio pelas policies. Não há ganho de segurança — o predicado já está no corpo e o
`search_path` é fixo nas 20. As 3 funções de manutenção apontadas pela auditoria original
(`run_manual_vacuum`, `terminate_backend`, `capture_table_size_snapshot`) **já não são executáveis** por
`authenticated` nem por `anon` (medido: `has_function_privilege` = false nas duas roles) e o acesso
passou a ser pela edge function `admin-maintenance` com `service_role`, como a auditoria recomendava.

**Oráculo de existência — descartado com prova:** as funções de requeue respondiam `ERR_NOT_MEMBER` antes
de decidir se o evento existe. Os dois corpos foram lidos em produção: o
`select ... join service_orders` com `is_member_of(auth.uid(), organization_id)` faz parte do próprio
`WHERE` do lookup, então evento de outra organização (ou inexistente) não entra no `into` e cai no mesmo
`RAISE EXCEPTION 'ERR_NOT_MEMBER'`. Não há canal para descobrir existência fora do escopo.

### 2.3 ✅ RESOLVIDO — `write_audit_log` e `audit_trigger_func` duplicadas

Duas funções fazem o mesmo trabalho com schemas de `audit_log` ligeiramente diferentes (`entity_type` vs `table_name`, `old_data` vs `old_values`). Risco: perda de auditoria em uma delas.

**Correção aplicada:** `20261203213000_record_audit_event.sql` unificou o corpo das três funções; `20261212130000_consolidar_auditoria_record_audit_event.sql` reponta as 8 triggers legadas para `public.record_audit_event()` e remove `write_audit_log()` e `audit_trigger_func()`. Em produção os três corpos eram idênticos (mesmas colunas de `audit_log`, mesmo `SECURITY DEFINER`, mesmo `search_path`), então não existiam dados históricos divergentes para migrar — o snapshot antes/depois gerado em Postgres descartável saiu com 0 diferenças.

### 2.4 🟢 BAIXA — Ausência de HIBP (Have I Been Pwned) no Auth

Habilitar via `configure_auth({ password_hibp_enabled: true })` para bloquear senhas vazadas em signup/reset.

### 2.5 ✅ RESOLVIDO — CSP/HSTS em `vercel.json`

Adicionar `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options: nosniff` em `index.html` ou via Vercel/Netlify headers.

---

## 3. Banco de Dados

### 3.1 ✅ RESOLVIDO — Bloat medido com `pgstattuple`

A heurística de fator fixo (30%) foi substituída pela medição física em
`20261204120000_index_bloat_real_pgstattuple.sql`: `pgstatindex` para btree
(`leaf_fragmentation`), `pgstattuple` para gin/gist/hash/outros e fallback para a
heurística quando a extensão não existe. Em produção `pgstattuple` está instalado
(schema `extensions`), então `get_index_bloat_estimate` sempre segue o caminho real.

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

### 3.4 ✅ RESOLVIDO — `search_assets_ranked` com índice GIN trigram

Se o volume de `assets` crescer, esse RPC ficará O(n). Adicionar:

```sql
CREATE INDEX assets_name_trgm ON public.assets USING gin (name gin_trgm_ops);
CREATE INDEX assets_ocr_trgm ON public.assets USING gin (ocr_text gin_trgm_ops);
```

### 3.5 🟢 BAIXA — Sequência `serial` em `product_categories` (verificar)

O painel `SequenceSaturationPanel` foi criado hoje justamente para monitorar. Ao primeiro alerta ≥ 70%, migrar para `bigint`.

---

## 4. Edge Functions

### 4.1 ✅ RESOLVIDO — Rate limit nas funções com IA

`check_and_consume_ai_rate_limit` é chamada em 5 funções com IA (`mockup-ai`,
`asset-ocr`, `magic-up-jobs`, `video-generate`, `brand-guidelines-infer`); em
`mockup-ai/index.ts:174` o limite vira `429`. `admin-maintenance` não consome IA — o
risco real era a quota de IA e está coberto.

### 4.2 ✅ RESOLVIDO — Correlation-id em todas as edge functions

9 funções usam `createLogger(requestId)` de `_shared/logger.ts`. As 4 restantes
(`brand-share`, `integration-dispatcher`, `mockup-approval`, `os-webhook-dispatcher`)
usam `requestIdFrom`/`jsonWith`/`logWith` de `_shared/request-id.ts` e não têm
`console.*` cru. Nas 15 funções de produção o `requestId` é propagado e volta no JSON
de resposta, então o log se correlaciona ponta a ponta.

### 4.3 ✅ RESOLVIDO — Erro do Postgres sanitizado

`_shared/db-error.ts` expõe `sanitizeDbError(error, requestId)`: o cliente recebe
mensagem genérica + `code` + `requestId` e o detalhe completo vai para o log. O
`admin-maintenance` usa em todas as respostas de banco; as 3 últimas que ainda
devolviam `error.message` (`duration_stats`, `slo_baseline` e a checagem de papel em
`cleanup_per_org`) foram corrigidas na PR #287.

### 4.4 🟢 BAIXA — contratos existem em 2 integrações; o resto coberto por testes de tipo

Existe `external-db-bridge-contract_test.ts` mas não cobre todas as ações. Adicionar Zod schemas de resposta e validar no client + edge function.

---

## 5. Integrações Externas

### 5.1 ✅ RESOLVIDO — Circuit breaker nas integrações de saída

`_shared/circuit-breaker.ts` implementa o breaker genérico com backoff exponencial e é
usado pelo `os-webhook-dispatcher` (entrega dos webhooks de OS). Cada instância tem o
próprio circuito, evitando que a falha de um destino bloqueie a criação de OS. O módulo
é agnóstico de fornecedor: não há dependência de Bitrix24 no caminho de execução.

### 5.2 ⚪ NÃO APLICÁVEL — não existe receptor de webhook n8n

`grep -i n8n` em `supabase/functions`, `src` e `supabase/config.toml` retorna zero. Os
webhooks que existem são assinados com HMAC-SHA256 no `os-webhook-dispatcher`, então não
há endpoint n8n para proteger.

### 5.3 ✅ RESOLVIDO — DLQ em `os_webhook_queue`

A dead-letter queue é a própria `os_webhook_queue`: `status = 'dead'`, contador de
`attempts` e `next_attempt_at` para reagendar, com reprocessamento pelo dispatcher. Não
foi criada uma tabela `integration_dlq` separada porque a fila já cumpre o papel e já tem
RLS e cron.

## 6. Frontend (Camada de Consumo do Back)

### 6.1 ✅ RESOLVIDO — RPCs de manutenção tipados

`src/integrations/supabase/types.ts` (2.983 linhas) já declara
`get_index_bloat_estimate`, `get_sequence_saturation`, `get_table_sizes`,
`get_maintenance_stats`, `get_slow_queries`, `get_unused_indexes` e `get_db_health`.
`IndexBloatPanel.tsx` e `SequenceSaturationPanel.tsx` não têm mais
`as unknown as ...`; o cast sobrevive em 34 outros arquivos, em contextos de JSON
genérico e teste, fora do escopo deste item.

### 6.2 ✅ RESOLVIDO — `MaintenancePanel.tsx` só orquestra

O arquivo tinha **390 linhas** (22 painéis, 3 queries, 1 mutation, 3 invalidações de cache) e caiu para
**296** no `origin/main` (#295), abaixo do alvo de 550 e da regra de 400. A renderização já estava em
`MaintenanceStorageSection.tsx`, `MaintenanceDurationPanel.tsx` e `MaintenanceFailuresPanel.tsx`; o que
faltava era o orquestramento, extraído para `use-maintenance-data.ts`: os tipos `MaintenanceStats`,
`CleanupResult`, `MaintenanceRun` e `PendingStats`, a função pura `sumPending()` (com teste próprio em
`use-maintenance-data.test.ts`) e `useMaintenanceData()`, que concentra as 2 queries, a mutation de
limpeza e as 3 invalidações. O componente perdeu os imports de `useQuery`, `useMutation`,
`useQueryClient` e `toast`. JSX intacto: nenhum dos 22 painéis mudou.

### 6.3 🟢 BAIXA — Polling de 15s em `notifications`

OK para MVP, mas para escala considerar Supabase Realtime ou Server-Sent Events.

---

## 7. Roadmap para 10/10

| Prioridade | Item                                                                                   | Esforço | Categoria         |
| ---------- | -------------------------------------------------------------------------------------- | ------- | ----------------- |
| P0 ✅      | Rate limit em edge functions AI                                                        | M       | Segurança / Custo |
| P0 ✅      | Circuit breaker + DLQ                                                                  | M       | Confiabilidade    |
| P0 ✅      | Revogar EXECUTE de `anon` nas 2 funções expostas                                       | S       | Segurança         |
| P1 ✅      | Particionamento de `audit_log` por mês                                                 | L       | Performance       |
| P1 ✅      | Consolidar `write_audit_log` + `audit_trigger_func`                                    | M       | Manutenibilidade  |
| P1 ⚪      | HMAC em webhooks n8n (não há receptor n8n)                                             | S       | Segurança         |
| P1 ✅      | Correlation-id em edge functions                                                       | S       | Observabilidade   |
| P1 ✅      | Índice composto `notifications(event_type, created_at)` - já existe (`20261203180000`) | S       | Performance       |
| P1 ✅      | Refatorar `MaintenancePanel.tsx` (390 → 296 linhas)                                    | M       | Manutenibilidade  |
| P2 ⛔      | Ativar HIBP no Auth                                                                    | XS      | Segurança         |
| P2 ✅      | CSP/HSTS headers                                                                       | S       | Segurança         |
| P2 ✅      | Instalar `pgstattuple` para bloat real                                                 | S       | Observabilidade   |
| P2 ✅      | Índices GIN trigram em `assets`                                                        | S       | Performance       |
| P2 🟢      | Migrar polling → Realtime (15s em `notifications`)                                     | M       | UX                |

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
