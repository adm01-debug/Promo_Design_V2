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
- **Saída** (`os-webhook-dispatcher`, `integration-dispatcher`): a versão
  entregue é escolhida por variável de ambiente —
  `OS_WEBHOOK_CONTRACT_VERSION` e `INTEGRATION_CONTRACT_VERSION` —, e valor
  ausente, vazio ou desconhecido cai em **v1**. Nada muda em produção enquanto
  ninguém ligar a chave.
  - **v1 (padrão)**: `X-Contract-Version: v1` e **corpo assinado byte a byte o
    de sempre**. Os testes que fixam o payload de cada destino (FG, Champions,
    Supply, ERP da OS) continuam passando sem alteração — é essa a prova.
  - **v2 (opt-in)**: mesmo payload, mais `contract_version: "v2"` declarado **em
    banda**, dentro da assinatura HMAC, para o receptor que não quer depender do
    header (proxy que descarta header não impede a leitura da versão). **Nenhum
    campo de negócio muda entre v1 e v2**: receptor que ignora chave
    desconhecida lê o mesmo payload. Testes provam, por destino, que o corpo v2
    menos `contract_version` é igual ao v1 e que a assinatura cobre o campo novo.
  - Ligar v2 em um destino não afeta os outros: a versão entra pelo contexto do
    adapter (`AdapterContext.contractVersion`), não por estado global.
- **Descontinuação**: `DEPRECATED_VERSIONS` (hoje vazio) emite `Deprecation: true`
  e `Sunset: <data>` na resposta sem recusar a chamada, para o emissor ver o prazo
  antes do corte. O mecanismo está testado; nenhuma versão foi descontinuada ainda.
  Na saída não há header de descontinuação: `Deprecation`/`Sunset` são headers de
  resposta (RFC 8594) e não fazem sentido em um POST nosso — quem avisa o
  receptor de que o v1 vai sair é o canal de integração, não o payload.
- **`eventos-inbox`** (kit 0.22.0): `PROMO_EVENTOS_ENVELOPE = v1` (padrão) `| v2 |
transicao`. O modo `transicao` é a descontinuação com compatibilidade
  retroativa: o emissor que ainda manda o envelope v1 **continua aceito com
  200**, e recebe o aviso `x-promo-descontinuado: envelope@1; substituto=2;
remover_apos=<data>` mais `Sunset` quando
  `PROMO_EVENTOS_ENVELOPE_SUNSET=AAAA-MM-DD` está configurada. Quem já migrou
  para o v2 não recebe aviso nenhum. Trocar para `v2` é o corte: aí o v1 vira
  422 `correlacao_ausente`. Os quatro cenários estão testados.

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
| `eventos-inbox`          | kit promo-tarefas (`EnvelopeSchema` + modo de contrato) | v1/v2 do kit    | não tocado: a pasta inteira é destino vendorizado (`.promo-tarefas.lock`). O teste de contrato mora na raiz, em `eventos-inbox-contrato_test.ts`                                                                            |
| `eventos-despachante`    | não recebe payload (só `x-cron-secret`)                 | —               | nada a validar: o corpo é ignorado, e `eventos-despachante-contrato_test.ts` (na raiz) fixa isso                                                                                                                            |

### `eventos-inbox`: 422 no formato único do kit

O webhook público da malha responde **422** com o formato único do próprio kit
`promo-tarefas` (0.22.0):

```json
{
  "erro": "tipo_invalido",
  "codigo": "tipo_invalido",
  "mensagem": "tipo ausente ou fora do formato dominio.fato",
  "campos": [{ "campo": "tipo", "motivo": "vazio", "mensagem": "valor vazio" }]
}
```

É o mesmo contrato desta página com as chaves em PT-BR
(`erro`/`codigo`/`mensagem`/`campos` no lugar de
`error`/`code`/`message`/`fields`), e `erro` foi preservado para quem já lia
`corpo.erro` — por isso emissor antigo não quebra. `motivo` vem de lista fechada
(`obrigatorio`, `tipo_invalido`, `vazio`, `formato_invalido`, `valor_invalido`,
`nao_previsto`, `menor_que_minimo`, `regra_de_negocio`), então o emissor pode
ramificar nela. Igual às outras 13 functions, **400 ficou só para corpo que nem
JSON é**.

Isso chegou pelo `vendor-sync` do kit 0.20.1 → **0.22.0** (commit `dc293975`),
caminho obrigatório do AGENTS.md: a cópia é travada por hash e não se edita
aqui. O 0.22.0 traz também o modo `PROMO_EVENTOS_ENVELOPE=transicao`, que é a
descontinuação com compatibilidade retroativa do lado de entrada — ver a seção 2. Tudo fixado em `eventos-inbox-contrato_test.ts` (19 testes, na raiz de
`supabase/functions/` porque a pasta da function é destino vendorizado).

### Um leitor para as tres grafias

O projeto tem tres GRAFIAS de corpo, mas um unico FORMATO: codigo, mensagem e
lista de campos.

| Grafia             | Onde                 | Corpo                                                                   |
| ------------------ | -------------------- | ----------------------------------------------------------------------- |
| ingles plano       | 12 functions         | `{ error, code, message, fields, requestId }`                           |
| envelope do bridge | `external-db-bridge` | `{ success:false, error:{code,message,fields}, code, message, fields }` |
| PT-BR              | `eventos-inbox`      | `{ erro, codigo, mensagem, campos }`                                    |

Duas decisoes sustentam isso:

- o `external-db-bridge` repete o trio no TOPO do corpo, ao lado do envelope
  `{ success, error }` que ja esta publicado. E acrescimo: quem integra hoje
  segue lendo `error.code`, e o teste fixa que os dois caminhos trazem o mesmo
  valor;
- o `eventos-inbox` usa as mesmas chaves em PT-BR porque quem valida la e o kit
  travado por hash — nao se edita aqui, e trocar os nomes exigiria release do
  kit e mexeria nos cinco sistemas que o usam.

`readContractError(body)` em `_shared/validation.ts` le as tres e devolve
`{ code, message, fields }`. O guarda 6 de `contratos_inventario_test.ts` prova
isso com corpos reais dos proprios construtores de cada endpoint (deteccao
comprovada quebrando o leitor de proposito).

## 4. Casos cobertos pelos testes de contrato

Cada function tem `*_test.ts` (sufixo que o CI executa: `find supabase/functions -name "*_test.ts"`) com:

1. payload válido passa;
2. campo obrigatório ausente → 422 com o campo em `fields`;
3. tipo incorreto → 422, `code: "invalid_type"`, campo certo;
4. valor vazio (`""`, item vazio em array) → 422 `too_small`;
5. corpo não-JSON → 400 `INVALID_JSON`, `field: "body"`;
6. o corpo de erro tem exatamente `error`, `code`, `message`, `fields`, `requestId`,
   com `error === message` e ambos string.

Isso não depende de revisão manual: o teste
`inventario: todo endpoint cobre campo ausente, tipo incorreto e valor vazio`
(em `contratos_inventario_test.ts`) varre os `*_test.ts` de cada pasta e reprova
a que não exercitar as três classes. Única exceção aceita,
`eventos-despachante`, porque não tem payload — e ela precisa estar também em
`VALIDACAO_EXTERNA`, com motivo escrito. Para as pastas vendorizadas o guarda
também lê os testes da raiz (`<pasta>-contrato_test.ts`).

### Descontinuação de versão (compatibilidade retroativa)

O interruptor é um só: `DEPRECATED_VERSIONS` em `_shared/contract-version.ts`
(hoje `{}`). Toda resposta do `external-db-bridge` passa por
`contractVersionHeaders`, então marcar `{ v1: "<data ISO>" }` ali faz o endpoint
responder com `Deprecation: true` e `Sunset: <data>` (RFC 8594) **sem mudar
status nem corpo**. Fixado em `external-db-bridge/contract_version_test.ts`:
emissor v1 continua aceito com os avisos no cabeçalho; o corpo é idêntico ao de
antes; quem já migrou para v2 não recebe aviso; emissor sem header continua
caindo no v1 em vez de ser empurrado para o v2; e data de sunset já vencida
ainda é atendida (avisa, não bloqueia).

## 5. Limites conhecidos

- O `vendor-sync` para 0.22.0 também atualizou os **modelos** de SQL em
  `supabase/promo-tarefas/` (grants mais estreitos em `eventos_receber`,
  resolução do tratador, checagem de idempotência). São arquivos de
  **referência**, não migrations aplicadas: o banco de produção segue com o que
  a migration da época do 0.20.1 criou. As edges não dependem disso — os três
  RPCs chamados (`eventos_receber`, `eventos_reservar_lote`,
  `eventos_finalizar`) têm os mesmos nomes e parâmetros nas duas versões
  (conferido no diff). Alinhar o banco é DDL em produção: decisão de dono.
- O lint desta base passou a ignorar `supabase/functions/_shared/promo-tarefas/**`
  (`eslint.config.js`): o 0.22.0 traz 2 avisos de estilo em arquivos que não
  podemos editar aqui. O kit roda o próprio lint na origem.

- Os testes são unitários sobre schema + contrato de erro. `index.ts` chama
  `serve()` no topo, então o laço HTTP não é invocado em teste; a fiação
  `schema → status` é verificada pelo envelope, não por requisição real.
- `deno check supabase/functions/os-webhook-dispatcher/*.ts` tem 2 erros
  `TS2345` **pré-existentes** em `annotateBlocked` (tipagem do client do
  supabase-js), idênticos no `HEAD` anterior. O CI roda `deno test`, não
  `deno check`, então não bloqueia.

## 6. Correções após revisão adversarial (pós-merge da #392)

Uma revisão por agentes independentes releu o diff `2c9d37b..5845e97` e
confirmou regressões que a #392 introduziu. Corrigidas aqui:

| O que quebrou                                                                                                                                                                                | Onde                                          | Correção                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `{ action: "decide", token, status }` passou a responder 422 (antes 200, decisão gravada): o roteamento olhava a **presença** da chave `action`, e o `CreateSchema` exige `action: "create"` | `mockup-approval/lib.ts`                      | `isCreatePayload` só aceita `action === "create"`                                                                                                      |
| `{"audit_retention_days": "365"}` passou a responder 422; o `Number()` antigo aceitava                                                                                                       | `cleanup-expired-data/index.ts`               | `z.preprocess` converte texto numérico. **Não** usamos `z.coerce`: ele transforma `NaN` em número e o erro sairia `too_small` em vez de `invalid_type` |
| Versão de contrato desconhecida saía como `INVALID_PAYLOAD`: o emissor não distinguia "corpo errado" de "versão errada"                                                                      | `external-db-bridge/contract.ts` + `index.ts` | código próprio `UNSUPPORTED_CONTRACT_VERSION` em `BRIDGE_ERROR_CODES`                                                                                  |
| `readContractError` tratava **qualquer** corpo com `code` string como recusa de validação — um 503 `AI_NOT_CONFIGURED` virava "campo inválido"                                               | `_shared/validation.ts`                       | exige também a **lista** de campos (`fields`/`campos`); sem ela devolve `null`                                                                         |
| Prazo de descontinuação mal escrito virava `Sunset: Invalid Date`                                                                                                                            | `_shared/contract-version.ts`                 | data inválida sai sem o `Sunset`, mantendo o `Deprecation`                                                                                             |
| Corpo ausente no `magic-up-jobs` dava 400 `INVALID_JSON` em vez de 422 apontando o campo                                                                                                     | `magic-up-jobs/index.ts`                      | passou a usar `parseJsonBody` como os demais                                                                                                           |
| `mark_integration_failed` fora de `try`: PostgREST fora do ar derrubava o `serve` e os destinos seguintes do lote                                                                            | `integration-dispatcher/index.ts`             | `try/catch` com log                                                                                                                                    |

Furos nos próprios testes, também corrigidos:

- **A guarda dos 3 casos casava com comentário.** `contratos_inventario_test.ts`
  varria o texto bruto do arquivo: um cabeçalho "cobre campo ausente, tipo
  incorreto e valor vazio" bastava, mesmo sem nenhuma asserção. Agora tira
  comentários e imports antes de casar (`semComentarios`). Provado: apagar os
  testes do `admin-maintenance` e deixar só o comentário faz a guarda acusar os
  três casos.
- **A guarda de sincronia do `eventos-inbox` não cobria
  `PROMO_EVENTOS_ENVELOPE_SUNSET`** — justamente a variável que a #392 passou a
  usar. Incluída.
- **`mockup-ai` e `magic-up-jobs` redeclaravam os schemas no teste**, então
  afrouxar o schema de produção não quebrava nada. Os schemas foram para
  `lib.ts` (padrão já usado em `brand-guidelines-infer` e `video-generate`) e o
  teste importa de lá. Provado: trocar `z.string().min(10)` por `z.string()` no
  `lib.ts` quebra o teste.
- **Dois testes diziam que os dispatchers recusam corpo não-JSON.** Eles não
  leem corpo nenhum — a carga vem do RPC da fila. Trocados por uma guarda que
  falha se `index.ts` passar a ler o corpo sem teste de payload.
- **O 502 `AI_CONTRACT_MISMATCH` do `brand-guidelines-infer` não tinha teste**
  e o teste vizinho sugeria 422 para proposta reprovada. Agora há teste do
  caminho real, e o comentário diz que o 422 ali é do helper genérico.

Avaliado e **não** alterado:

- A chave `details` (`error.flatten()`) sumiu do corpo de erro em 4 endpoints.
  Nada no front lê `body.details` (`grep -rn "\.details\b" src/` não retorna
  nada) e `fields` carrega a mesma informação. Reintroduzir seria churn.
