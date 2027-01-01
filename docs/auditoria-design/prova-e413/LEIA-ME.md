# Prova em tela — E413

Consertos cobertos: filtros, favoritos, rascunho duplicado e busca com vírgula.
Ambiente: `supabase start` descartável + `vite` em `http://127.0.0.1:5181`,
conta semeada `teste@promo.local` (organização de teste), 4 ativos no DAM e
1 modelo de mockup. Nenhum dado de produção foi usado.

| Prova | Fluxo                                            | Resultado                                                                                                                                                   |
| ----- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1    | Lista do DAM (`/dam`)                            | 4 ativos: `Caneca azul.png`, `Caneca, azul.png`, `Camiseta preta.png`, `Banner promo.png` — `e413-p1-lista.png`                                             |
| P2    | Busca com vírgula (`#filtro-buscar` = `Caneca,`) | 1 resultado: `Caneca azul.png`, sem erro de consulta — `e413-p2-busca-virgula.png`                                                                          |
| P3    | Filtro por tipo (`Artes`)                        | `aria-pressed` false → true, URL ganha `type=art`, painel passa a mostrar **1 asset** — `e413-p3-filtro-artes.png`                                          |
| P4    | Favorito no detalhe do ativo                     | botão `Favoritar` (pressed=false) vira `Desfavoritar` (pressed=true) — `e413-p4-favorito.png`                                                               |
| P5    | Duplicar modelo em Templates                     | grava `Modelo caneca azul (cópia)` como rascunho comum (`is_template=false`) e leva a `/mockup/drafts` — `e413-p5a-templates.png`, `e413-p5b-rascunhos.png` |

## Defeito encontrado e corrigido durante a prova

P5 reprovou na primeira execução: a tela Templates mostrava "Nenhum modelo salvo"
mesmo com modelo gravado. Causa: a PR #420 trocou `select("*")` por colunas
explícitas em `use-mockup-drafts.ts` (para não baixar o `editor_state` com o logo
em base64), e `rowToDraft` passou a calcular `isTemplate` sobre `null`.

Correção (aditiva): coluna `public.mockup_drafts.is_template` espelhada por
trigger a partir de `editor_state.meta.isTemplate`, com backfill
(`supabase/migrations/20270107100000_selo_de_modelo_do_rascunho.sql`, volta
pronta em `supabase/rollbacks/`), e a lista passa a ler essa coluna. A prova P5
acima é posterior à correção.

## Medicao de 2027-01-01 na main (749fa950e)

Ambiente: worktree limpo da main, `node_modules` do espelho, `vitest` em jsdom e
Postgres local descartavel (`pg-descartavel`) para a parte de banco. Nenhum dado
de producao.

| Item                                | Como foi medido                                                                                                | Resultado                                                                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Busca com virgula (alto 3)          | `npx vitest run src/features/dam/hooks/__tests__/use-assets.test.ts src/lib/__tests__/busca-postgrest.test.ts` | 8 arquivos / 52 testes passando antes do teste novo; com o teste novo, 8/8 no arquivo                                                             |
| Termo com virgula vira busca valida | caso `Caneca, azul` nas duas condicoes do `or()`                                                               | vira `Caneca  azul`: 2 condicoes, nenhuma virgula crua -- provado em teste que falha sem `sanitizeSearchTerm`                                     |
| Termo so de virgulas                | caso `,,`                                                                                                      | vira busca vazia, sem filtro quebrado -- `or()` nao e chamado                                                                                     |
| Selo de modelo (alto 6)             | `20270107100000` no banco descartavel                                                                          | `is_template` = true/false/false para modelo, sem `editor_state` e `meta` vazio; ao desmarcar o modelo no `editor_state`, a coluna passou a false |
| Favorito (alto 4)                   | testes do hook + P4 anterior                                                                                   | passa                                                                                                                                             |
| Rascunho duplicado (alto 5)         | testes de clone/selo + P5 anterior                                                                             | passa                                                                                                                                             |
| Filtros (alto 7)                    | testes de `use-dam-filters` e P3 anterior                                                                      | passa                                                                                                                                             |

O teste novo (`src/features/dam/hooks/__tests__/use-assets.test.ts`, casos da
busca com virgula) foi comprovado: com `sanitizeSearchTerm` removido, o caso
`Caneca, azul, preta` falha com 5 condicoes em vez de 2; o codigo foi restaurado
em seguida.

## Medicao em tela de 2027-01-02 (main b2e869465, PR #529)

Roteiro executado por `e2e/prova-e413-tela.spec.ts`: Chromium de verdade contra o app
local (`vite`, porta 5198) e um banco descartavel em memoria que responde como o
PostgREST (assets, historico do Magic Up, rascunhos, catalogo externo). Nenhuma
requisicao saiu para a internet. Resultado: `1 passed (14.9s)`, sem erro de console.

| Alto | O que foi visto na tela                                                                                  | Captura                 |
| ---- | -------------------------------------------------------------------------------------------------------- | ----------------------- |
| 3    | `/dam?size=gt20mb&client=none` pede `file_size=gte.20971520` e `client_id=is.null`                         | (pedido HTTP registrado) |
| 4    | "Sem cliente" passou a filtrar: antes da correcao o app pedia so o tamanho e ignorava o cliente            | (pedido HTTP registrado) |
| 5    | Historico do Magic Up: clicar na estrela envia `PATCH magicup_history {"favorite":true}` e o botao muda    | `e413-p4-favorito.png`  |
| 6    | Editor: salvar cria 1 rascunho (`POST`), salvar de novo faz `PATCH` no mesmo id - nao duplica             | `05-rascunho.png`       |
| 7    | Busca `Caneca, azul` vira `or=(name.ilike.%...%...)`, cada termo entre `%`; nenhuma virgula crua           | `06-busca-virgula.png`  |
| 7    | `/mockup/templates` abre com o estado vazio de modelos                                                     | `07-modelos.png`        |

Defeito real encontrado por esta prova e consertado em `src/features/dam/hooks/use-assets.ts`:
`useDamLibraryResults` converte o filtro "none" em `null`, e `onlyWithoutClient` so
comparava com `"none"` - a opcao "Sem cliente" nunca chegava ao banco.
