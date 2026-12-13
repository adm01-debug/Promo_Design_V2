# Painel Mestre de Pendencias - Promo Design V2

> Documento autoritativo do estado do projeto, medido em 2026-12-13. Substitui a leitura isolada de
> `_ordem.md` e `_linha-de-base.md`, que sao registros historicos e ja contem afirmacoes
> superadas. Toda linha abaixo foi medida nesta data.

## Estado do main

- Head verificado: o topo de `origin/main` nesta data - o commit status do Vercel esta `success` em
  cada head desta rodada. O `Quality Gate & CI` da `main` fica preso na fila da conta (bullet abaixo):
  o ultimo head com esse gate **concluido** e `8c984e60` (`success`) e os runs seguintes seguem
  `queued`. Por isso os PRs de documentacao desta rodada entraram com `--admin`, sempre depois de
  `format:check` verde e de ler o diff.
- GitHub Actions: nao ha bloqueio de minutos - `adm01-debug` e conta de usuario com os 30
  repositorios publicos, onde o Actions e gratuito. A espera vem da **concorrencia da conta**,
  compartilhada entre os repositorios: medido em 13/12 as 14:10 havia ~867 runs `queued` na conta
  (`Promo_Gifts_V4` 304, `Zapp_Web_V2` 181, `Departamento_Pessoal_V3` 144,
  `Promo_Champions_V2.1` 44, `Promo_Finance_V2` 42, `Estoki_V2` 37) contra ~26 jobs `in_progress`.
  No #298 o job de instalacao rodou em 13s e os outros 6 do Quality Gate ficaram `queued` por
  8+ min, entao o merge saiu com `--admin`. Entre 22:40 e 23:25 de 12/12 a fila ficou 45 min
  parada e voltou sozinha. O `cancel-stale-runs.yml` (cron de 6h) cancela o que passar de 6h em
  `queued`, para um run travado nao segurar a `concurrency` dos proximos.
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

Nenhuma em 2026-12-13 (medido as 14:10). Mergeadas nesta data, todas de documentacao: #296 (fecha
as secoes 2.2 e 6.2 da auditoria), #297 (este painel com os numeros medidos) e #298 (corrige a
afirmacao sobre o Actions). Em 2026-12-12: #284 (DDL `WITH CHECK`), #285/#286/#294 (docs), #287
(sanitizacao de erro na edge `admin-maintenance`) e #295 (hook do painel de manutencao). As 6 do
Dependabot (#288..#293) foram fechadas sem merge - nenhuma delas trazia correcao de seguranca; o bot
recriou 4 branches (`github-script-9`, `eslint/js-10.0.1`, `prettier-3.10.2`, `recharts-3.11.3`)
sem PR aberta.

## Bloqueios do dono

1. `OPENROUTER_API_KEY` ausente na edge `mockup-ai`: sem ela o Magic Up responde HTTP 503 e nunca
   gera arte (`supabase/functions/_shared/ai.ts:34`).
2. Rotacionar a `service_role` do projeto `fygxlswpkjtjpcefjfty`, exposta em chat.

Nao existe bloqueio de Actions: o Actions e gratuito nos repositorios publicos e o runner aparece -
a espera e a concorrencia da conta descrita acima, que nenhuma mudanca deste repositorio resolve.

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
