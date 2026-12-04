# API Documentation - Promo Design

## Edge Functions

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
- **Audit**: All changes are tracked in `audit_log` table via triggers.
