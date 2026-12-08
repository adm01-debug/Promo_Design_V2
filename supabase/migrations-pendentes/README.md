# Migrations pendentes de pre-requisito externo

Arquivos aqui **nao** sao lidos pelo Supabase CLI (`supabase db push` so olha
`supabase/migrations/`). Eles existem para nao perder trabalho ja feito e
entram em `migrations/` quando o pre-requisito listado no cabecalho for
cumprido.

## Ativados

### 20261206210500_mapa_tecnicas_fast_especificas.sql

Separa o mapa tecnica-da-OS -> tecnica-do-Fast nas tecnicas especificas
(`fiber-laser`, `laser-co2`, `laser-uv`, `silk-textile`, `silk-vinyl-flat`,
`silk-vinyl-rotative`, `silk-decal`, `decal-oven`, `thermal-press`,
`sublimation-mug`, `dtf-uv-application`).

Pre-requisito cumprido: o Fast Gravacoes cadastrou os 11 ids em `techniques`
(migration `20261206213000` do repo Fast_Gravacoes_V2, PR #588). O lote foi
movido para `supabase/migrations/` e passou a aplicar no deploy.
