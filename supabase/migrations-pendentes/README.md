# Migrations pendentes de pre-requisito externo

Arquivos aqui **nao** sao lidos pelo Supabase CLI (`supabase db push` so olha
`supabase/migrations/`). Eles existem para nao perder trabalho ja feito e
entram em `migrations/` quando o pre-requisito listado no cabecalho for
cumprido.

## 20261206210500_mapa_tecnicas_fast_especificas.sql

Separa o mapa tecnica-da-OS -> tecnica-do-Fast nas tecnicas especificas
(`fiber-laser`, `laser-co2`, `laser-uv`, `silk-textile`, `silk-vinyl-flat`,
`silk-vinyl-rotative`, `silk-decal`, `decal-oven`, `thermal-press`,
`sublimation-mug`, `dtf-uv-application`).

**Pre-requisito:** o Fast Gravacoes cadastrar esses 11 ids em `techniques`.
Antes do cadastro o `erp-api` responde 400 e o evento de integracao cai em
`failed`. A parte que nao depende disso ja esta aplicada em
`migrations/20261206210000_mapa_tecnicas_fast_1a1.sql`.

Para ativar: mover o arquivo para `supabase/migrations/` e abrir PR.
