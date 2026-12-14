# Linha de Base - Promo Design V2

> Baseline registrado em 2026-11-21 com o proposito do GOAL: zero regressao e zero perda de trabalho de agentes de IA. Qualquer mudanca futura deve ser validada contra esta foto.

## Sistema

- Repo: adm01-debug/Promo_Design_V2 - SPA React 18 + Vite + Shadcn UI + TanStack Query + Supabase (PostgreSQL + RLS + Auth MFA + Edge Functions Deno) + Vercel.
- Head do main neste baseline: `fa7e0f42` (CI 11/11 green, run 44948436765). Baseline anterior: `246e410c` (run 44901004005).
- Project ref Supabase: fygxlswpkjtjpcefjfty.

## Inventario de rotas (src/App.tsx)

/auth, /reset-password, / (Dashboard), /mockup/new|drafts|history|editor|templates|compare|service-order|service-orders|service-dashboard, /catalog, /clients, /clients/:clientId/brand, /clients/:clientId/brand/history, /magicup/generate|prompts|history|favorites|jobs|styles, /video/new|moodboard|photodump|gallery|cinema|inspiration|characters|history, /settings, /templates, /organization, /dam, /dam/collections, /dam/preview, /dam/trash, /dashboard/analytics, /dashboard/widgets, /audit, /audit/event/:eventId, /docs, /brand/public/:token, /mockup/approve/:token; fallback NotFound.

## Inventario de Edge Functions (supabase/functions)

12 funcoes: mockup-ai, asset-ocr, video-generate, cleanup-expired-data, admin-maintenance, brand-guidelines-infer, migrate-helper, migrate-push, mockup-approval, brand-share, magic-up-jobs, os-webhook-dispatcher (+ _shared/). **Deployadas em producao:** mockup-ai, asset-ocr, video-generate, cleanup-expired-data, admin-maintenance, brand-guidelines-infer, migrate-helper (todas HTTP 401 sem JWT = protegidas). **Deployadas depois do baseline:** as 4 que respondiam HTTP 404 aqui (mockup-approval, brand-share, magic-up-jobs, os-webhook-dispatcher) estao ACTIVE em producao desde 2026-12-14 - `GET /v1/projects/fygxlswpkjtjpcefjfty/functions` devolve 12 funcoes ativas.

## Inventario do banco (supabase/migrations, 148 arquivos)

25+1 tabelas publicas: ai_usage_log, assets, audit_alert_rules, audit_log (+ _default particao), audit_saved_views, brand_guidelines, brand_guidelines_infer_history, catalog_products, client_contacts, client_design_patterns, clients, dam_saved_searches, magicup_history, maintenance_runs, mockup_drafts, notifications, organization_invites, organization_members, organizations, product_categories, service_orders, status_audit_log, table_size_snapshots, videos. RLS 100%, auditoria imutavel via triggers, optimistic locking em assets (ADR-0004).

**Migrations no repo ainda nao aplicadas em producao** (7): `20261121095000_os_erp_webhooks` (fila `os_webhook_queue`), `20261121110000_approval_tokens`, `20261121114500_brand_guidelines_history`, `20261121115000_brand_share_tokens`, `20261121120000_dam_collections`, `20261121123500_magic_up_styles`, `20261121200000_magic_up_jobs`. Verificado 2026-11-22 via PostgREST: as 8 tabelas retornam `PGRST205`. Validacao das 6 novas em Postgres 17 limpo: `ALL_MIGRATIONS_OK` (7 tabelas com RLS, 16 policies `TO authenticated`, RPCs `cancel_magic_up_job` e `count_collection_assets` com `SECURITY DEFINER`).

## Qualidade no baseline (head `fa7e0f42`)

| Verificacao                        | Resultado      | Evidencia                                                                                                                                                   |
| ---------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| typecheck                          | pass           | tsc -b exit 0                                                                                                                                               |
| lint ESLint                        | pass           | eslint . --quiet exit 0                                                                                                                                     |
| prettier check (src + docs + raiz) | pass           | CI job Format (Prettier) success                                                                                                                            |
| vitest                             | pass           | vitest run: 47 files, 752/752 tests pass (2026-11-22)                                                                                                       |
| Deno (edge functions)              | pass           | 70/70 testes (inclui 13 nos dois endpoints publicos)                                                                                                        |
| CI no main                         | pass           | run 44948436765 head fa7e0f42: 11/11 jobs success (Install, Edge, Format, Lint, Tests, Build, Typecheck, Quality Gate, Generate audit PDF, E2E, Load tests) |
| Producao                           | deploy success | smoke HTTP 200 em /, /dam/collections, /magicup/jobs, /magicup/styles, /brand/public/:token, /mockup/approve/:token (https://promo-design-v2.vercel.app)    |

## Regressoes conhecidas (baseline) - todas encerradas em 2026-12-14

Os 4 itens registrados no baseline de 2026-11-21 foram remedidos e nao representam mais o estado do
sistema. Evidencia medida em 2026-12-14: `GET /v1/projects/fygxlswpkjtjpcefjfty/functions` devolve **12**
funcoes ativas e nenhuma de migracao; sonda direta em producao da `migrate-helper` e da `migrate-push`
responde **HTTP 404**; `supabase_migrations.schema_migrations` tem **207** versoes contra **207** arquivos
em `supabase/migrations` (deriva zero nos dois sentidos); Dependabot com **0** alertas abertos.

1. ~~migrate-helper ainda deployada em producao~~ - resolvido: as duas funcoes de migracao foram removidas
   da producao (HTTP 404) e do repositorio (PRs #119 e #124).
2. ~~Itens BLOQUEADOS em prod-readiness #12 e #19~~ - resolvido: #12 tem deriva zero de migrations e
   nenhum advisor `ERROR`; #19 tem Dependabot zerado, `npm audit` sem vulnerabilidade e secret scanning
   com push protection habilitados.
3. ~~`verify_jwt = false` sem efeito ate o deploy~~ - resolvido: `mockup-approval` e `brand-share` estao
   **ACTIVE** em producao com `verify_jwt = false` por desenho (links publicos por token).
4. ~~7 migrations nao aplicadas em producao~~ - resolvido: todas as migrations do repositorio estao
   aplicadas e as features backend (aprovacao cliente, colecoes DAM, brand history, brand share, Magic Up
   jobs/styles, webhooks ERP) estao em producao.

## Inventario de branches (22/11)

Todas as branches `claude/*` verificadas byte-a-byte e encerradas. As 6 branches do backlog (#69-#74) foram incorporadas em `main` via #78 (squash `fa7e0f42`); verificacao: todos os 67 arquivos existem em `main` e nao ha linha de feature perdida. PRs fechadas sem merge para evitar duplicacao de commit. Nenhum trabalho de agente pendente ou perdido.

## Inventario de branches locais (12/12/2026) - veredito byte-a-byte

19 branches `claude/*` e `copilot/*` sobreviveram no disco depois dos merges do dia. Nenhuma foi
excluida: todas estao arquivadas como tag `arquivo/2026-12-12/<nome-da-branch>` no remoto (22 tags,
cobrindo tambem as branches de DDL perf e a de catalogo Vision360, ja apagadas). Metodo de
comparacao: `merge-base` com `origin/main`, diff restrito aos arquivos que a branch alterou desde a
base e, quando o diff nao era vazio, comparacao do conteudo final da branch contra o conteudo final
da `main` (migration reescrita por PR posterior), chave por chave nas tabelas de mapa.

| Branch                                                | PR   | Situacao               | Verificacao                                                                                                                                                                                                                                                       |
| ----------------------------------------------------- | ---- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| claude/fix-mapa-tecnicas-fast-261206-2053             | #261 | Superada por #265/#266 | 44 chaves de `integration_technique_map`: 0 ausentes e 0 com destino diferente no mapa final da `main` (68 chaves); ids especificos (`fiber-laser`, `silk-*`, `thermal-press`, `sublimation-mug`) foram para `20261206210500_mapa_tecnicas_fast_especificas.sql`. |
| copilot/feat-banco-prompts-crud-2612070200            | #260 | Superada por #265      | `20261204180000_magic_up_prompts.sql` sem divergencia contra a `main`.                                                                                                                                                                                            |
| copilot/feat-lote-tecnicas-especificas-261208-1130    | #266 | Integrada              | So `technique-map.test.ts`; asserts contidos nos da `main`.                                                                                                                                                                                                       |
| copilot/fix-tecnicas-sem-destino-261208-1737          | #268 | Integrada              | So `technique-map.test.ts`; asserts contidos nos da `main`.                                                                                                                                                                                                       |
| copilot/docs-numeros-auditoria-261212-1140            | #275 | Superada por #281/#283 | `docs/audit/BACKEND_AUDIT_REPORT.md` reescrito depois com os numeros medidos.                                                                                                                                                                                     |
| copilot/chore-consolidar-auditoria-261212-1105        | #274 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/feat-auditoria-cobertura-261212-1300          | #279 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/feat-hardening-definer-261212-1600            | #278 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/fix-anon-helpers-rls-261212-1515              | #277 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/chore-funde-policies-sobrepostas-261212-1435  | #276 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/chore-docs-estado-verificado-261212-1330      | #280 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/fix-catalogo-produtos-placeholder-2612072300  | #257 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/fix-cleanup-source-2612072330                 | #258 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/feat-upload-fase-progresso-2612081100         | #263 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/fix-dashboard-skeletons-2612080723            | #262 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/infra-cancela-runs-parados-261208-1310        | #267 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/fix-os-productpicker-catalogo-real-2612061728 | #259 | Integrada              | diff vazio contra `origin/main`.                                                                                                                                                                                                                                  |
| copilot/docs-findings-intencionais-121212-2115        | #283 | Integrada              | mergeada hoje; branch local ainda existe (removida junto com o worktree).                                                                                                                                                                                         |
| copilot/fix-policy-tenant-121212-2150                 | #284 | Integrada              | Mergeada em 2026-12-12; `20261212220000_with_check_explicito_em_update.sql` esta na `main`.                                                                                                                                                                       |

## PRs fechadas sem merge (veredito em 12/12/2026)

Varredura de todas as PRs fechadas da `main` (`gh pr list --state closed`): 200 entradas,
11 fechadas **sem** merge. Nenhuma delas perdeu trabalho — o conteudo foi absorvido por
outra via ou foi superado por uma versao mais nova:

| PR   | Branch                                                    | Situacao  | Verificacao                                                                                                                                             |
| ---- | --------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #112 | `claude/infra-supabase-deploy-261123-0940`                | Absorvida | `.github/workflows/deploy-supabase.yml` existe na `main` com 156 linhas (a PR tinha 161); `.gitignore` tambem foi incorporado.                          |
| #116 | `claude/fix-log-generic-change-261123-1400`               | Integrada | As duas migrations estao na `main`: `20261123100000_fix_log_generic_change.sql` e `20261123100500_fix_service_orders_lock_version.sql`.                 |
| #170 | `claude/chore-alinhar-docs-auditoria-261128-1600`         | Integrada | `deploy-supabase.yml:80` e `:127` fixam o CLI em `3.4.0`, exatamente o pin que a PR propunha.                                                           |
| #242 | `copilot/chore-adr0008-non-null-warn-261204-1930`         | Integrada | `eslint.config.js:45` esta `"@typescript-eslint/no-non-null-assertion": "warn"` e as 15 correcoes de non-null assertion estao na `main`.                |
| #243 | `copilot/docs-audit-sync-261204-1950`                     | Integrada | Os 3 ajustes de `_auditoria-implementacao-2026-11-28.md` estao na `main`: linha 2.10 ✅ (PR #239), ADR-0008 🟡 (PR #242) e PND-10 "✅ nao e pendencia". |
| #88  | `dependabot/npm_and_yarn/sentry/react-11.14.0`            | Superada  | `@sentry/react` esta em `^11.16.0` — versao mais nova que a proposta.                                                                                   |
| #89  | `dependabot/npm_and_yarn/sentry/browser-11.14.0`          | Superada  | `@sentry/browser` esta em `^11.16.0`.                                                                                                                   |
| #90  | `dependabot/npm_and_yarn/eslint-plugin-react-hooks-7.1.1` | Superada  | `eslint-plugin-react-hooks` esta em `^7.1.1` (mesma versao), atualizada por outra via.                                                                  |
| #176 | `dependabot/npm_and_yarn/multi-75c0a8599d`                | Superada  | `react-dom ^18.3.1` e `@types/react-dom ^18.3.7` ja estao no `package.json`.                                                                            |
| #178 | `dependabot/npm_and_yarn/react-day-picker-10.0.2`         | Superada  | `react-day-picker` esta em `^10.0.2`.                                                                                                                   |
| #250 | `dependabot/npm_and_yarn/react-resizable-panels-4.27.0`   | Superada  | `react-resizable-panels` esta em `^4.27.0`.                                                                                                             |

Conclusao: nenhuma branch carrega codigo, teste, migration ou documento que nao exista na `main`.
As 19 branches ja mergeadas podem ser apagadas do disco sem perda (cada uma tem tag `arquivo/`
apontando para o commit). Nenhuma pendente de decisao nesta frente: a #284 foi mergeada em
2026-12-12.
