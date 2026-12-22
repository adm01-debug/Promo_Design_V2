# API Documentation - Promo Design

## Edge Functions

Todas em `supabase/functions/`. Contagem e `verify_jwt` conferidos em `supabase/config.toml` e
`GET /v1/projects/fygxlswpkjtjpcefjfty/functions` em 2026-12-14 (12 funcoes ACTIVE).

| Funcao                   | Proposito                                                                 | Acesso                                 |
| :----------------------- | :------------------------------------------------------------------------ | :------------------------------------- |
| `mockup-ai`              | Remove fundo da arte e sugere posicionamento da gravacao.                 | JWT do usuario                         |
| `asset-ocr`              | Extrai texto de imagens para o catalogo de assets.                        | JWT do usuario                         |
| `video-generate`         | Gera o video de reveal do produto (Video Studio).                         | JWT do usuario                         |
| `brand-guidelines-infer` | Infere o manual de marca do cliente a partir dos arquivos enviados.       | JWT do usuario                         |
| `magic-up-jobs`          | Fila assincrona de geracao de imagens Magic Up (`magic_up_jobs`).         | JWT do usuario                         |
| `admin-maintenance`      | Rotinas de manutencao e paineis de saude do banco.                        | JWT do usuario                         |
| `external-db-bridge`     | Leitura/escrita tipada em banco externo, sob o contrato de `contract.ts`. | JWT do usuario (RLS aplica)            |
| `mockup-approval`        | Aprovacao/rejeicao do mockup pelo cliente.                                | Token do link (`verify_jwt = false`)   |
| `brand-share`            | Compartilhamento do manual de marca por link.                             | Token do link (`verify_jwt = false`)   |
| `integration-dispatcher` | Drena a `integration_queue` para os destinos do ecossistema.              | `x-cron-secret` (`verify_jwt = false`) |
| `os-webhook-dispatcher`  | Entrega os webhooks de OS da fila `os_webhook_queue`.                     | `x-cron-secret` (`verify_jwt = false`) |
| `cleanup-expired-data`   | Expurgo diario de dados vencidos (`cleanup-expired-data-daily`).          | service role / `pg_cron`               |

`mockup-approval` e `brand-share` usam o token da URL como credencial; por isso o gateway precisa
deixar passar sem JWT. `integration-dispatcher` e `os-webhook-dispatcher` sao chamados pelo `pg_cron`
via `pg_net` (que nao manda JWT) e validam `CRON_SECRET` dentro do codigo.

`migrate-helper` e `migrate-push` foram removidas da producao (HTTP 404) e do repositorio; migrations
sobem pelo `.github/workflows/deploy-supabase.yml`. `OPENROUTER_API_KEY` e `DEEPSEEK_API_KEY` existem no projeto
desde 21/12 (remedido em 22/12; issue #233 fechada); sem chave o caminho continua sendo
**503 `AI_NOT_CONFIGURED`** com mensagem em PT-BR.

### `asset-ocr`

Extracts text from images using AI.

- **Method**: POST
- **Auth**: Supabase JWT (Bearer)
- **Body**:
  ```json
  {
    "assetId": "uuid",
    "filePath": "string",
    "mimeType": "string"
  }
  ```
- **Response**:
  ```json
  {
    "ok": true,
    "hasText": true,
    "length": 123
  }
  ```

### `mockup-ai`

Remove o fundo de uma arte ou sugere o posicionamento da gravação sobre o mockup.

- **Method**: POST
- **Auth**: Supabase JWT (Bearer)
- **Rate limit**: 10 req/min para `remove-bg`, 30 req/min para `suggest-placement`
- **Body** (discriminado por `action`):
  ```json
  { "action": "remove-bg", "imageBase64": "data:image/png;base64,..." }
  ```
  ```json
  {
    "action": "suggest-placement",
    "productName": "Caneca cerâmica",
    "templateId": "caneca-11oz",
    "areaWidth": 20,
    "areaHeight": 8
  }
  ```
  `imageBase64` aceita de 10 a 10.000.000 caracteres. Em `suggest-placement` todos os campos além de `action` são opcionais.
- **Resposta**: `{ "ok": true, ... }`; erros voltam com `"error"` e status HTTP correspondente.

## Database Schema

Most interactions happen directly via Supabase Client (PostgREST).

- **Multi-tenancy**: Strictly enforced via `organization_id` column and RLS.
- **Optimistic Locking**: Use `lock_version` column for updates.
- **Audit**: `audit_log` (mensal, particionada por `created_at`) recebe as mutacoes de 26 tabelas via
  `record_audit_event`. Mudancas de status de OS vao para `status_audit_log`.
