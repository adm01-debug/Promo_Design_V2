# Painel Mestre de Pendencias - Promo Design V2

> Documento autoritativo do estado do projeto, medido em 2026-12-13. Substitui a leitura isolada de
> `_ordem.md` e `_linha-de-base.md`, que sao registros historicos e ja contem afirmacoes
> superadas. Toda linha abaixo foi medida nesta data.

## Estado do main

- Head verificado: `8c984e60` (PR #297), que e a `main` publicada em producao: o deploy do Vercel
  (`8503958884`) esta `success` e o `Quality Gate & CI` desse head tambem.
- GitHub Actions: a fila travou entre 22:40 e 23:25 de 12/12 (17 runs presos em `queued`, nenhum
  `in_progress`), o que forcou os merges #284..#295 com `--admin`. **O runner voltou as 23:25**: os
  runs seguintes concluiram (`Quality Gate & CI` da `main` em `8c984e60` = success e o
  `Deploy Supabase` de `c2090bfc` = success). Medido em 13/12 as 10:58: **0 runs `queued` e 0
  `in_progress`**. Nao ha bloqueio de minutos: o repositorio e publico, onde o Actions e gratuito.
  O `cancel-stale-runs.yml` (cron de 6h) cancela o que passar de 6h em `queued`, para um run travado
  nao segurar a `concurrency` dos proximos.
- 207 migrations aplicadas em producao (`schema_migrations`), topo `20261212220000` (`with_check_explicito_em_update`, #284).
- Zero drift: os 207 arquivos de `supabase/migrations` batem 1:1 com `schema_migrations`, sem versao
  sobrando de um lado nem do outro.
- Advisors remedidos depois do #284: **performance 80** (todos `unused_index`) e **security 26**
  (20 `definer` explicados na 2.2, 3 helpers de `anon` por desenho, 2 RLS sem policy e HIBP).
- Auditoria de backend (`docs/audit/BACKEND_AUDIT_REPORT.md`): **15 ✅, 4 🟢, 1 ⚪,
  0 vermelhas e 0 amarelas**.

## Amarelas do relatorio de auditoria

Nenhuma. As 2 que restavam foram fechadas em 2026-12-12:

- **2.2** - as 20 `SECURITY DEFINER` tiveram o corpo lido em producao: todas tem predicado de
  autorizacao (`has_role`/`is_member_of`/`is_any_org_admin`/`auth.uid()`) e `search_path` fixo. As 4
  helpers de policy e `integration_map_can_manage()` ficam `definer` por desenho; as outras 15 exigem
  GRANT de escrita ou de `pg_stat_*` para virar `invoker`, o que troca lint por superficie aberta. O
  oraculo de existencia das 2 funcoes de requeue foi descartado com o corpo na mao (a autorizacao esta
  no `WHERE` do lookup). As 3 de manutencao (`run_manual_vacuum`, `terminate_backend`,
  `capture_table_size_snapshot`) ja nao sao executaveis por `authenticated` nem `anon`.
- **6.2** - `MaintenancePanel.tsx` caiu de 390 para 296 linhas: o orquestramento saiu para
  `use-maintenance-data.ts` (queries, mutation, invalidacoes e `sumPending()` com teste). JSX dos 22
  paineis intacto.

## PRs abertas

Nenhuma em 2026-12-12. Foram mergeadas nesta data: #284 (DDL `WITH CHECK`), #285/#286/#294 (docs),
#287 (sanitizacao de erro na edge `admin-maintenance`) e #295 (hook do painel de manutencao). As 6 do
Dependabot (#288..#293) foram fechadas sem merge - nenhuma delas trazia correcao de seguranca.

## Bloqueios do dono

1. `OPENROUTER_API_KEY` ausente na edge `mockup-ai`: sem ela o Magic Up responde HTTP 503 e nunca
   gera arte (`supabase/functions/_shared/ai.ts:34`).
2. Rotacionar a `service_role` do projeto `fygxlswpkjtjpcefjfty`, exposta em chat.
3. Minutos do GitHub Actions da org `adm01-debug`: a fila acumula runs `queued`. As 6 PRs do
   Dependabot foram fechadas em 2026-12-12 para aliviar a fila; o bot recria no proximo ciclo.

## Veredito das 11 PRs fechadas sem merge

Conteudo conferido contra `origin/main` em 2026-12-12. Nenhum trabalho perdido: `deploy-supabase.yml`
(#112, #170), as duas migrations de log (#116), `eslint.config.js` (#242), as 3 linhas de doc (#243)
e as 6 do Dependabot estao em `main` em versao igual ou superior. Detalhe em `_linha-de-base.md`.

## Branches locais

As 18 branches ja mergeadas foram apagadas em 2026-12-12 depois de confirmar que cada tag
`arquivo/2026-12-12/<branch>` aponta para o mesmo commit da ponta da branch (22 tags conferidas no
remoto). Nenhuma branch sem tag foi removida.

## Fora do escopo deste repositorio

- Fast Gravacoes (`uoujzvpecohinketylud`): Postgres `UNHEALTHY` na Management API. Sem banco nao ha
  como aplicar as migrations paradas daquele projeto; exige ticket Supabase ou troca de compute.
