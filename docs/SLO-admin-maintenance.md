# SLO — Funções administrativas síncronas (`admin-maintenance`)

Origem: `docs/senior-backend-audit-2026-07.md`, lacuna 5 ("não há SLO documentado
para funções admin síncronas").

## Escopo

Todas as ações de `supabase/functions/admin-maintenance` invocadas pela tela
**Organização → Manutenção**, autenticadas por JWT e restritas a `owner`/`admin`
da organização (`index.ts` — checagem em `organization_members`).

## Objetivos

| Ação                                                                                                                                              | p95 alvo | p99 alvo | Timeout EF | Observação                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | -------- | ---------- | --------------------------------------------------------------- |
| `stats`, `history`, `table_sizes`, `growth`, `size_history`, `snapshots_list`                                                                     | 800 ms   | 2 s      | 150 s      | Leitura de catálogo do Postgres / RPC `get_maintenance_stats`   |
| `failures_summary`, `duration_stats`, `slo_baseline`                                                                                              | 1,5 s    | 4 s      | 150 s      | Varre `cron.job_run_details` com filtro de data                 |
| `db_health`, `slow_queries`, `unused_indexes`, `bloat_health`, `cache_hit`, `top_writers`, `live_activity`, `replication_status`, `vacuum_health` | 2 s      | 5 s      | 150 s      | Consultas em `pg_stat_*`; heurísticas                           |
| `manual_analyze`                                                                                                                                  | 5 s      | 20 s     | 150 s      | `ANALYZE` não bloqueante para leitura                           |
| `capture_snapshot`                                                                                                                                | 10 s     | 30 s     | 150 s      | Varre `pg_class` / `pg_stat_user_tables`                        |
| `cleanup_per_org`                                                                                                                                 | 20 s     | 60 s     | 150 s      | Deletes em lote por organização                                 |
| **`manual_vacuum` (`mode='full'`)**                                                                                                               | 60 s     | 300 s    | 150 s      | **Bloqueia escritas da tabela** durante a execução (ver abaixo) |
| `kill_backend`                                                                                                                                    | 500 ms   | 1 s      | 150 s      | `pg_terminate_backend`                                          |

## Regra crítica: `manual_vacuum` com `mode='full'`

`VACUUM FULL` reescreve a tabela e retém `ACCESS EXCLUSIVE` do início ao fim.
Consequências operacionais:

1. **Leitura e escrita da tabela ficam bloqueadas** enquanto o vacuum roda.
2. O lock entra na fila e **bloqueia também qualquer query que chegue depois**,
   mesmo de leitura — o enfileiramento é FIFO por tabela.
3. A UI já exibe `AlertDialog` de aviso antes de disparar (`VacuumHealthPanel`).

**Playbook:**

- Só execute fora da janela comercial (após 20h BRT / antes de 7h BRT).
- Prefira `mode='standard'` (não bloqueante) sempre que o objetivo for apenas
  recuperar espaço de forma incremental.
- Antes de `full`, confira `growth` (tamanho real) e `bloat_health`. Tabela acima
  de ~2 GB deve ser tratada com `pg_repack` fora da aplicação, não com `VACUUM FULL`.
- Se ultrapassar o timeout da EF (150 s), a operação **continua no banco** — o
  cliente perde a resposta, não o lock. Monitore com `live_activity`.

## Orçamento de erro

| Janela                        | Disponibilidade alvo | Erros tolerados             |
| ----------------------------- | -------------------- | --------------------------- |
| 30 dias                       | 99,5 %               | ~3,6 h de indisponibilidade |
| 30 dias (por ação de leitura) | 99,9 %               | ~43 min                     |

Erros de autorização (401/403) **não** contam como indisponibilidade.

## Alertas

- `check_slo_regressions(60, 7, 2.0)` roda de hora em hora
  (`check-slo-regressions-hourly`) e compara p95 recente com a baseline de 7 dias.
- Regressão acima de 2× o baseline gera alerta em `slo_alerts`.
- Baseline consultável pela ação `slo_baseline` (tabela na aba **SLO** do painel).

## Medição

- Fonte de verdade: `cron.job_run_details` para os jobs e `elapsed_ms` devolvido
  pelas ações da própria function (logado com `requestId`).
- Toda resposta carrega `x-request-id`; correlacione com o log estruturado
  `[<requestId>] ...` no Supabase.
