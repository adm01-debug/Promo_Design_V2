# Painel Mestre de Pendencias - Promo Design V2

> Documento autoritativo do estado do projeto em 2026-12-12. Substitui a leitura isolada de
> `_ordem.md` e `_linha-de-base.md`, que sao registros historicos e ja contem afirmacoes
> superadas. Toda linha abaixo foi medida nesta data.

## Estado do main

- Head verificado: `e2600b5b` (PR #283), com `Quality Gate & CI` success e `Deploy Supabase`
  success no mesmo head.
- 206 migrations aplicadas em producao (`schema_migrations`), topo `20261212201000`.
- Auditoria de backend (`docs/audit/BACKEND_AUDIT_REPORT.md`): **13 secoes OK, 0 vermelhas,
  2 amarelas**.

## Amarelas do relatorio de auditoria

| Item | O que falta                                                                                                                                                                     | Onde                                                        |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 2.2  | 20 funcoes `SECURITY DEFINER` com `EXECUTE` para `authenticated`; todas checam `is_member_of`/`has_role`/`auth.uid()` no corpo, mas a reavaliacao uma a uma ainda nao foi feita | `supabase/migrations`                                       |
| 6.2  | `MaintenancePanel.tsx` tem 354 linhas e orquestra retencao, crescimento, disco e falhas; extracao para `useMaintenanceData()` pendente                                          | `src/features/organization/components/MaintenancePanel.tsx` |

## PRs abertas

| PR   | Tipo                                                                             | Estado                              |
| ---- | -------------------------------------------------------------------------------- | ----------------------------------- |
| #284 | DDL - `WITH CHECK` em 3 policies de UPDATE                                       | CI verde, aguarda aprovacao do dono |
| #285 | docs - inventario de branches e veredito das PRs fechadas                        | CI verde                            |
| #286 | docs - estado medido do relatorio de auditoria                                   | CI verde                            |
| #287 | fix - sanitiza erro do Postgres nas 3 respostas restantes do `admin-maintenance` | CI verde                            |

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
