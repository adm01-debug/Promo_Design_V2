# Contrato e validação das Edge Functions

Fonte: `supabase/functions/_shared/validation.ts` (envelope único) e
`supabase/functions/_shared/contract-version.ts` (versão v1/v2).
Guarda automática: `supabase/functions/contratos_inventario_test.ts` reprova o CI
quando uma function nasce sem validação ou sem teste que o CI execute.

## 1. Formato único de erro

Toda falha de validação de payload devolve **o mesmo corpo**:

```json
{
  "error": "Dados invalidos em: prompt, quantity",
  "code": "VALIDATION_FAILED",
  "message": "Dados invalidos em: prompt, quantity",
  "fields": [
    {
      "field": "prompt",
      "code": "too_small",
      "message": "String must contain at least 5 character(s)"
    },
    { "field": "quantity", "code": "invalid_type", "message": "Expected number, received string" }
  ],
  "requestId": "..."
}
```

- `error` é **string** de propósito: é o único campo que `src/lib/functions-client.ts`
  mostra ao usuário (`typeof body?.error === "string"`). Antes, `magic-up-jobs` e
  `video-generate` devolviam `{ error: parsed.error.flatten() }` — objeto — e o
  usuário via sempre a mensagem genérica em vez do motivo real.
- `code`, `message` e `fields` são o contrato novo. `field` traz o caminho
  completo (`params.id`, `stylePrompts.minimal`, `tags.1`).

### Status

| Situação                                                 | Status      | `code`                              |
| -------------------------------------------------------- | ----------- | ----------------------------------- |
| Payload não bate com o schema                            | **422**     | `VALIDATION_FAILED`                 |
| Campo exigido pela ação escolhida                        | **422**     | `required_for_action` em `fields[]` |
| Versão de contrato desconhecida                          | **422**     | `UNSUPPORTED_CONTRACT_VERSION`      |
| Corpo que nem JSON é (erro de sintaxe)                   | **400**     | `INVALID_JSON`                      |
| Autenticação / permissão / não encontrado / erro interno | inalterados | —                                   |

`external-db-bridge` é a única exceção de **formato** (não de status): mantém o
envelope publicado `{ success: false, error: { code, message, fields? } }`,
porque o consumidor externo valida contra `BridgeResponseSchema`. O trio
código/mensagem/campos é o mesmo, dentro de `error`.

## 2. Versão de contrato (v1/v2)

- **Entrada**: `x-contract-version` no header, senão `contract_version` no corpo,
  senão `v1` — portanto nenhum emissor atual quebra. Versão fora de `v1`/`v2`
  recusa com 422 e `fields[0].field = "contract_version"`.
- **Saída** (`os-webhook-dispatcher`, `integration-dispatcher`): todo POST leva
  `X-Contract-Version: v1`. **O corpo assinado não mudou** — a assinatura HMAC
  cobre o corpo, não os headers, então receptor de v1 recebe exatamente o mesmo
  JSON de antes. Há teste provando mesmo corpo + mesma assinatura.
- **Descontinuação**: `DEPRECATED_VERSIONS` (hoje vazio) emite `Deprecation: true`
  e `Sunset: <data>` na resposta sem recusar a chamada, para o emissor ver o prazo
  antes do corte. O mecanismo está testado; nenhuma versão foi descontinuada ainda.
- `eventos-inbox` já tinha versionamento próprio pelo kit promo-tarefas
  (`PROMO_EVENTOS_ENVELOPE = v1 | v2`) e continua como está.

## 3. Cobertura por endpoint

| Function                 | Entrada validada                                        | Versão          | O que mudou                                                                                                                                                                                                                 |
| ------------------------ | ------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `admin-maintenance`      | `BodySchema` (27 ações)                                 | —               | 422 + `fields`; as 4 checagens manuais por ação (`organization_id`, `analyze_table`, `kill_pid`, `vacuum_table`) passaram a citar o campo                                                                                   |
| `asset-ocr`              | `BodySchema`                                            | —               | envelope único                                                                                                                                                                                                              |
| `brand-guidelines-infer` | `RequestSchema`                                         | —               | envelope único; resposta da IA fora do `ProposalSchema` vira `AI_CONTRACT_MISMATCH`                                                                                                                                         |
| `brand-share`            | `CreateSchema` + token                                  | —               | 422 com `field: "token"` para link malformado                                                                                                                                                                               |
| `cleanup-expired-data`   | `BodySchema` **novo**                                   | —               | antes **não tinha validação**: `Number(body.audit_retention_days ?? 180)` aceitava `"abc"` (vira `NaN`) e negativos, direto no RPC de expurgo. Agora int com faixa; corpo vazio do cron continua funcionando pelos defaults |
| `external-db-bridge`     | `BridgeRequestSchema`                                   | **sim**         | 400 → 422, `error.fields`, negociação de versão                                                                                                                                                                             |
| `integration-dispatcher` | `QueuedEventSchema` (linha do RPC)                      | **sim** (saída) | antes só `as QueuedEvent[]`: linha malformada era entregue ao destino. Agora linha inválida é marcada como falha e o lote segue                                                                                             |
| `magic-up-jobs`          | `BodySchema` (union por `action`)                       | —               | corrige `error` objeto → string legível                                                                                                                                                                                     |
| `mockup-ai`              | `RequestSchema` (union por `action`)                    | —               | envelope único                                                                                                                                                                                                              |
| `mockup-approval`        | `CreateSchema` / `DecideSchema` + token                 | —               | roteia pelo `action` e reprova citando os campos do ramo certo                                                                                                                                                              |
| `os-webhook-dispatcher`  | `QueuedOsEventSchema` (linha do RPC)                    | **sim** (saída) | antes só `as QueuedOsEvent[]`                                                                                                                                                                                               |
| `video-generate`         | `BodySchema` (union por `action`)                       | —               | corrige `error` objeto → string legível                                                                                                                                                                                     |
| `eventos-inbox`          | kit promo-tarefas (`EnvelopeSchema` + modo de contrato) | v1/v2 do kit    | não tocado: cópia travada por hash (`.promo-tarefas.lock`)                                                                                                                                                                  |
| `eventos-despachante`    | não recebe payload (só `x-cron-secret`)                 | —               | não tocado pelo mesmo motivo                                                                                                                                                                                                |

## 4. Casos cobertos pelos testes de contrato

Cada function tem `*_test.ts` (sufixo que o CI executa: `find supabase/functions -name "*_test.ts"`) com:

1. payload válido passa;
2. campo obrigatório ausente → 422 com o campo em `fields`;
3. tipo incorreto → 422, `code: "invalid_type"`, campo certo;
4. valor vazio (`""`, item vazio em array) → 422 `too_small`;
5. corpo não-JSON → 400 `INVALID_JSON`, `field: "body"`;
6. o corpo de erro tem exatamente `error`, `code`, `message`, `fields`, `requestId`,
   com `error === message` e ambos string.

## 5. Limites conhecidos

- Os testes são unitários sobre schema + contrato de erro. `index.ts` chama
  `serve()` no topo, então o laço HTTP não é invocado em teste; a fiação
  `schema → status` é verificada pelo envelope, não por requisição real.
- `deno check supabase/functions/os-webhook-dispatcher/*.ts` tem 2 erros
  `TS2345` **pré-existentes** em `annotateBlocked` (tipagem do client do
  supabase-js), idênticos no `HEAD` anterior. O CI roda `deno test`, não
  `deno check`, então não bloqueia.
