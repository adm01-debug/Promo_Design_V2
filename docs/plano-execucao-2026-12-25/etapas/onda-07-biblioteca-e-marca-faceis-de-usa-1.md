# Onda 7: Biblioteca e marca fáceis de usar (parte 1 de 2) — E115–E122

Objetivo: cada arquivo é achado, classificado e compartilhado sem retrabalho. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E115 & E116 & E117 & E118 & E119 & E121 & E125 & E127 & E129
  E018 --> E124
  E116 --> E120
  E121 --> E122 & E123
  E125 --> E126
  E127 --> E128
  E129 --> E130
  E130 --> E131
  subgraph fim [todas as etapas da onda]
    E132
  end
```

### E115 — Filtro Sem cliente e total de arquivados corretos

- **Rastreio:** AF-06, AF-26
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E116–E119
- **Objetivo de negócio:** acabar com isto: quem procura arquivo sem dono recebe a lista inteira e separa no olho.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-06 (`auditoria-front-2026-12-26.md`): A consulta passou a reconhecer "none", mas a Biblioteca e a Pré-visualização continuam trocando "none" por vazio antes de chamá-la, então nenhum filtro entra e a (…) Evidência: `src/features/dam/hooks/use-dam-library-results.ts:44`; `src/features/dam/pages/DamPreviewPage.tsx:187`. · AF-26 (`auditoria-front-2026-12-26.md`): O filtro Modificado em já vale. Falta o caso só arquivados + relevância: a tela filtra a página recebida e usa o tamanho dela como total. Evidência: `src/features/dam/hooks/use-assets.ts:143-146` (total) e :139 (data já enviada).
- **Escopo — fazer:**
  1. (AF-06) Em `use-dam-library-results.ts:44` e `DamPreviewPage.tsx:186-187`, usar clientId: state.clientId === "all" ? undefined : state.clientId. Em `lib/fetch-all-filtered-assets.ts`, tratar "none" com .is("`client_id`", null), para não mandar "none" como id. A função do banco já aceita o filtro (migration 20261227220000).
  2. (AF-26) Em `use-assets.ts`, não usar o ramo de relevância quando archivedOnly for verdadeiro: useRelevance = sortBy === "relevance" && effectiveSearch.length > 0 && !filters.archivedOnly. A consulta comum já filtra e conta certo. Tirar filteredRows.
- **Escopo — NÃO fazer:** Não criar migration: o banco já está pronto no repositório. Não criar parâmetro novo no banco para um caso sem botão na tela.
- **Arquivos/objetos esperados:** `src/features/dam/hooks/use-dam-library-results.ts`, `src/features/dam/pages/DamPreviewPage.tsx`, `src/features/dam/lib/fetch-all-filtered-assets.ts`, `src/features/dam/hooks/__tests__/use-dam-library-results.test.tsx` (novo), `src/features/dam/hooks/use-assets.ts`, `src/features/dam/hooks/__tests__/use-assets.test.ts`
- **Checklist de conclusão:**
  - [ ] `grep -c '"none" ? null' src/features/dam/hooks/use-dam-library-results.ts src/features/dam/pages/DamPreviewPage.tsx` → 0 nos dois (hoje 1 em cada)
  - [ ] Teste vitest novo de use-dam-library-results: estado clientId "none" chama .is("`client_id`", null)
  - [ ] Banco de produção: `select pronargs from pg_proc where proname='search_assets_ranked'` → 13
  - [ ] Em /dam/preview com Cliente = Sem cliente, o total é igual a `select count(*) from assets where client_id is null and not is_archived` da organização
  - [ ] `grep -c 'filteredRows' src/features/dam/hooks/use-assets.ts` → 0 (hoje 3)
  - [ ] Caso novo em `use-assets.test.ts`: archivedOnly + relevance + count 40 devolve total 40 e não chama a RPC
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-06, AF-26 → resolvido (E115)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E116 — Enviar arquivo como Logo ou Documento, com nome longo dentro da janela

- **Rastreio:** FE-15, DS-B39, EX-10
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E115, E117–E119
- **Objetivo de negócio:** acabar com isto: logo de cliente entra como Arte e não aparece quando o guia da marca pede a logo.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-15 (`AUDITORIA.md` §8): A lista Tipo de arquivo só tem Arte Final, Mockup, Foto / Referência e Outro. Logo e Documento existem no sistema e nos filtros. Evidência: `src/features/dam/components/AssetUploadDialog.tsx:328-331`; `src/features/dam/lib/dam-constants.ts:120-127` · DS-B39 (`AUDITORIA.md` §6): Mesma entrega de FE-15. Evidência: `src/features/dam/components/AssetUploadDialog.tsx:328-331` · EX-10 (`AUDITORIA-COMPLETA.md` §1.5): A coluna de conteúdo do diálogo continua sem min-w-0 dentro da grade, e o nome do arquivo é texto solto dentro de um flex, então não encurta com reticências. Evidência: `src/features/dam/components/AssetUploadDialog.tsx:259`; `src/features/dam/components/AssetUploadList.tsx:84-85`.
- **Escopo — fazer:**
  1. (FE-15) Em `AssetUploadDialog.tsx`, gerar as opções a partir de VALID_ASSET_TYPES + ASSET_TYPE_LABEL (`dam-constants.ts`), mantendo "art" como padrão. Conferir que o rascunho (`use-asset-upload-draft.ts`) aceita os 6 tipos.
  2. (EX-10) Em `AssetUploadDialog.tsx:259` trocar "space-y-4" por "min-w-0 space-y-4". Em `AssetUploadList.tsx:84-85`, pôr o nome em `<span className="min-w-0 truncate" title={e.file.name}>` e dar shrink-0 aos selos ok/erro.
- **Escopo — NÃO fazer:** Não reclassificar em massa os arquivos antigos. Não mudar o Dialog base, que é usado em outras telas.
- **Arquivos/objetos esperados:** `src/features/dam/components/AssetUploadDialog.tsx`, `src/features/dam/components/__tests__/AssetUploadDialog.test.tsx`, `src/features/dam/components/AssetUploadList.tsx`, `src/features/dam/components/__tests__/AssetUploadList.test.tsx`
- **Checklist de conclusão:**
  - [ ] Caso novo em `AssetUploadDialog.test.tsx`: abrir Tipo de arquivo mostra 6 opções, entre elas Logo e Documento
  - [ ] Caso novo: escolher Logo e enviar chama o insert de assets com `asset_type` = "logo"
  - [ ] Em /dam, enviar um arquivo como Logo e filtrar por Logos: o arquivo aparece
  - [ ] `grep -c 'min-w-0 space-y-4' src/features/dam/components/AssetUploadDialog.tsx` → 1 (hoje 0)
  - [ ] Caso novo em `AssetUploadList.test.tsx`: arquivo de 150 letras é desenhado num elemento com classe truncate e title igual ao nome
  - [ ] Em /dam, a 375 e 1366 px, com um arquivo de 150 letras na janela de envio, `d=document.querySelector('[role=dialog]'); d.scrollWidth<=d.clientWidth` → true
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-15, DS-B39, EX-10 → resolvido (E116)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E117 — Achar qualquer arquivo da biblioteca para pôr na coleção

- **Rastreio:** FE-16, DS-B56
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E115, E116, E119, E120
- **Objetivo de negócio:** acabar com isto: arte antiga não entra em coleção, então a coleção não serve para campanha nem para cliente recorrente.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-16 (`AUDITORIA.md` §8): A tela busca 50 arquivos, tira os que já estão na coleção e mostra 20. Não há busca, filtro nem próxima página. Evidência: `src/features/dam/pages/DamCollectionsPage.tsx:88-91` e :220-221 · DS-B56 (`AUDITORIA.md` §6): Mesma entrega de FE-16. Evidência: `src/features/dam/pages/DamCollectionsPage.tsx:220-221`
- **Escopo — fazer:**
  1. Em `DamCollectionsPage.tsx`, trocar o bloco "Biblioteca para adicionar" por um botão Adicionar arquivos que abre o AssetPicker já pronto (busca, tipo, cliente, páginas) com multiSelect e excludeAssetIds={assetIds}; ao confirmar, gravar os escolhidos num único insert (nova mutação addAssets em `use-dam-collections.ts`). Tirar o useAssets de 50 itens da tela.
- **Escopo — NÃO fazer:** Não criar outro seletor de arquivos.
- **Arquivos/objetos esperados:** `src/features/dam/pages/DamCollectionsPage.tsx`, `src/features/dam/hooks/use-dam-collections.ts`, `src/features/dam/hooks/__tests__/use-dam-collections.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'slice(0, 20)' src/features/dam/pages/DamCollectionsPage.tsx` → 0 (hoje 1)
  - [ ] `grep -c '<AssetPicker' src/features/dam/pages/DamCollectionsPage.tsx` → 1 (hoje 0)
  - [ ] Teste vitest novo de use-dam-collections: addAssets com 3 ids faz 1 insert com 3 linhas
  - [ ] Em /dam/collections?colecao=…, buscar pelo nome um arquivo fora dos 50 mais novos e confirmar: ele aparece na coleção e o contador sobe 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-16, DS-B56 → resolvido (E117)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E118 — Mostrar os avisos de erro com acentos e não chamar falha de coleção vazia

- **Rastreio:** P150-E112
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E115, E116, E119, E120
- **Objetivo de negócio:** acabar com isto: na falha, a pessoa lê um texto quebrado ou acha que a coleção perdeu os arquivos.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E112 (`PLANO-150.md`): As 10 telas têm Tentar novamente, mas 4 textos foram escritos com \u00e3 dentro de atributo, que o navegador mostra ao pé da letra: "N\u00e3o foi poss\u00edvel…". Evidência: `src/features/dam/pages/BrandGuidelinesPage.tsx:537`; `src/features/dam/pages/BrandHistoryPage.tsx:120`.
- **Escopo — fazer:**
  1. Trocar os 4 textos por acentos reais. Em `DamCollectionsPage.tsx`, ler isError e refetch de useCollectionAssets e de collectionAssets e, com erro, mostrar `<ErrorState title="Não foi possível carregar os arquivos da coleção" onRetry>`. Criar teste que varre os .tsx por atributo com \u00.
- **Escopo — NÃO fazer:** Não tocar em `ServiceOrder.tsx`, que está na PR #492.
- **Arquivos/objetos esperados:** `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/features/dam/pages/BrandHistoryPage.tsx`, `src/features/audit/pages/AuditLogPage.tsx`, `src/features/dam/pages/DamCollectionsPage.tsx`, `src/test/acentos-em-atributos.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -rnE '(title|description|label|placeholder)="[^"]*\\u00' src --include=*.tsx | grep -v ServiceOrder.tsx | wc -l` → 0 (hoje 4)
  - [ ] Teste vitest novo `acentos-em-atributos.test.ts` falha se um atributo JSX tiver \u00
  - [ ] Com /rest/v1/dam_collection_assets respondendo 500, /dam/collections?colecao=… mostra a mensagem e Tentar novamente, e não o texto de coleção vazia
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E112 → resolvido (E118)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E119 — Prévia ao lado da grade e da lista, sem escurecer a tela e com o arquivo fixado

- **Rastreio:** EX-09, DS-B34
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E115–E118
- **Objetivo de negócio:** acabar com isto: quem liga a Prévia perde a Biblioteca em vez de ganhar tempo para conferir arte.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-09 (`AUDITORIA-COMPLETA.md` §1.5): O mouse já aciona a prévia na grade, mas: (1) no computador o painel de celular abre junto e o fundo escuro dele cobre a tela inteira, só o conteúdo fica escondido. Evidência: `src/features/dam/pages/DamLibraryPage.tsx:329-330` (hover ligado). · DS-B34 (`AUDITORIA.md` §6): Mesma entrega de EX-09: o painel já recebe o arquivo na grade, mas escurece a tela no computador, some ao tirar o mouse e não vale na lista. Evidência: `src/features/dam/pages/DamLibraryPage.tsx:329-330`; `src/features/dam/components/QuickPreviewPanel.tsx:331-337`
- **Escopo — fazer:**
  1. Em `QuickPreviewPanel.tsx`, desenhar o Sheet só abaixo de 1024 px, com useMediaQuery("(min-width: 1024px)") de `src/hooks/use-media-query.ts`; no computador fica só o painel lateral. Abaixo de 1024 px, abrir o Sheet apenas para arquivo fixado, porque o toque no cartão já abre o detalhe. Em `use-quick-preview.ts`, setHoverAsset(null) deixa de limpar o último arquivo (só cancela o temporizador), para a pessoa levar o mouse até o painel.
  2. Em `AssetListView.tsx`, criar as props onHover/onHoverEnd e ligar em onMouseEnter/onMouseLeave da TableRow; `DamLibraryPage.tsx` passa quickPreview.setHoverAsset. Em DamLibraryPage, chamar quickPreview.hydratePinFromAssets(displayedAssets) num useEffect. Trocar o texto vazio do painel por "Passe o mouse sobre um arquivo para ver a prévia".
- **Escopo — NÃO fazer:** Não mudar o Sheet base (`src/components/ui/sheet.tsx`) nem o clique do cartão, que continua abrindo o detalhe. Não criar segundo estado de fixado: usar o que o hook já grava.
- **Arquivos/objetos esperados:** `src/features/dam/components/QuickPreviewPanel.tsx`, `src/features/dam/hooks/use-quick-preview.ts`, `src/features/dam/components/__tests__/QuickPreviewPanel.test.tsx` (novo), `src/features/dam/hooks/__tests__/use-quick-preview.test.ts` (novo), `src/features/dam/components/AssetListView.tsx`, `src/features/dam/pages/DamLibraryPage.tsx`
- **Checklist de conclusão:**
  - [ ] Teste vitest novo `QuickPreviewPanel.test.tsx`: com matchMedia em 1366 px e um arquivo ativo, `document.querySelectorAll('[role=dialog]').length` é 0 e o nome do arquivo aparece no painel
  - [ ] Teste vitest novo `use-quick-preview.test.ts`: setHoverAsset(a), 200 ms, setHoverAsset(null) → activeAsset continua sendo a
  - [ ] Em /dam a 1366 px com Prévia ligada, passar o mouse num cartão mostra o arquivo no painel e o clique em Baixar no painel inicia o download
  - [ ] `grep -c 'onHover' src/features/dam/components/AssetListView.tsx` → 3 ou mais (hoje 0)
  - [ ] `grep -c 'hydratePinFromAssets' src/features/dam/pages/DamLibraryPage.tsx` → 1 (hoje 0)
  - [ ] Em /dam, na visão em lista, a 1366 px, passar o mouse numa linha mostra o arquivo no painel; fixar e recarregar mantém o mesmo arquivo no painel
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-09, DS-B34 → resolvido (E119)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E120 — Definir e aplicar o tamanho máximo de arquivo

- **Rastreio:** FN-4.4-upload
- **Onda / ordem:** onda 7 · depois de E116 · paralelizável com E117, E118, E121, E122
- **Objetivo de negócio:** a equipe sabe qual o tamanho máximo e o envio respeita esse limite.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D34
- **Contexto mínimo:** FN-4.4-upload (`_auditoria-implementacao-2026-11-28.md`): Decidir o limite; hoje 20 MB na OS e na biblioteca. Evidência: `src/lib/upload-limits.ts:5-10`
- **Escopo — fazer:**
  1. Mudar MAX_UPLOAD_MB para 50 e o texto exibido; provar envio de um arquivo de 45 MB com barra de progresso.
- **Escopo — NÃO fazer:** Não contratar plano nem trocar a forma de envio.
- **Arquivos/objetos esperados:** `src/lib/upload-limits.ts`
- **Checklist de conclusão:**
  - [ ] arquivo de 45 MB sobe e abre
  - [ ] arquivo de 51 MB é recusado com o limite no texto
  - [ ] teste de upload-limits passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FN-4.4-upload → resolvido (E120)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E121 — Carregar a Biblioteca sem o texto extraído de cada imagem

- **Rastreio:** AF-37
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E120, E124–E126
- **Objetivo de negócio:** acabar com isto: a Biblioteca fica mais lenta e gasta mais banda quanto mais arquivos e textos extraídos houver.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-37 (`auditoria-front-2026-12-26.md`): A listagem segue pedindo todas as colunas. Agora a grade mostra 2 linhas desse texto, mas baixa ele inteiro. Além disso, a janela de envio e o detalhe do arquivo carregam todos os arquivos da organização, com todas as colunas, só para sugerir tags. Evidência: `src/features/dam/hooks/use-assets.ts:152`; `src/features/dam/components/AssetUploadDialog.tsx:66`; `src/features/dam/components/AssetDetailDrawer.tsx:50`.
- **Escopo — fazer:**
  1. Em `use-assets.ts`, trocar select("*") da listagem por constante ASSET_LIST_COLUMNS com as colunas de Asset menos `ocr_text` (incluir `lock_version`, usado ao salvar tags). O trecho no cartão passa a aparecer só em resultado achado pelo texto (`ocr_match`, que vem da RPC). `use-asset-ocr.ts` busca `ocr_text` ao abrir o arquivo quando ele não vier na linha. Em `filter-diagnosis.ts`, sem `ocr_text` não afirmar que a busca não corresponde.
- **Escopo — NÃO fazer:** Não mexer na coluna `ocr_text` do banco nem na RPC de relevância.
- **Arquivos/objetos esperados:** `src/features/dam/hooks/use-assets.ts`, `src/features/dam/hooks/use-asset-ocr.ts`, `src/features/dam/components/AssetCard.tsx`, `src/features/dam/lib/filter-diagnosis.ts`, `src/features/dam/hooks/__tests__/use-assets.test.ts`
- **Checklist de conclusão:**
  - [ ] `grep -c 'select("\*", hasPagination' src/features/dam/hooks/use-assets.ts` → 0 (hoje 1)
  - [ ] Caso novo em `use-assets.test.ts`: o texto do select da listagem não contém `ocr_text`
  - [ ] Em /dam, a resposta de /rest/v1/assets da grade não tem a chave `ocr_text`; ao abrir uma imagem com texto, o texto aparece no detalhe
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E122 — Cartões de arquivo com altura fixa ao carregar e versão sem nada por cima

- **Rastreio:** EX-17, DS-B55
- **Onda / ordem:** onda 7 · depois de E121 · paralelizável com E120, E123–E125
- **Objetivo de negócio:** acabar com isto: a pessoa clica no arquivo errado quando a lista desce de repente.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-17 (`AUDITORIA-COMPLETA.md` §1.5): O bloco virou 4:3, mas o cartão é a imagem 4:3 mais a faixa do nome, então a página ainda pula quando os arquivos chegam. Evidência: `src/features/dam/components/AssetPicker.tsx:305`; `src/features/dam/components/AssetCard.tsx:61` e :112-114; `src/features/dam/pages/DamTrashPage.tsx:124` · DS-B55 (`AUDITORIA.md` §6): Botão de remover, botão de adicionar e caixinha do seletor ficam no mesmo canto (alto, direita) do selo v2, v3. Evidência: `src/features/dam/pages/DamCollectionsPage.tsx:183` e :227; `src/features/dam/components/AssetPicker.tsx:324`.
- **Escopo — fazer:**
  1. (EX-17) Criar AssetCardSkeleton em `AssetGridSkeleton.tsx`: borda e cantos do Card, faixa aspect-[4/3] e bloco p-4 com linha de 20 px. Usar no AssetGridSkeleton (grade), em `AssetPicker.tsx:305` e em `DamTrashPage.tsx:124`.
  2. (DS-B55) Em `AssetCard.tsx`, juntar os selos de tipo e versão num só grupo no alto à esquerda (flex gap-1, absolute top-2 left-2), aplicando badgeClassName no grupo para a Lixeira continuar com o recuo da caixa de seleção. O canto alto à direita fica livre para os botões.
- **Escopo — NÃO fazer:** Não fixar a altura dos cartões reais. Não mudar os botões das telas que usam o cartão.
- **Arquivos/objetos esperados:** `src/features/dam/components/AssetGridSkeleton.tsx`, `src/features/dam/components/AssetPicker.tsx`, `src/features/dam/pages/DamTrashPage.tsx`, `src/features/dam/components/AssetCard.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -rc 'AssetCardSkeleton' src/features/dam/components/AssetPicker.tsx src/features/dam/pages/DamTrashPage.tsx` → 1 ou mais em cada
  - [ ] `grep -c 'aspect-square' src/features/dam/pages/DamTrashPage.tsx` → 0 (hoje 1)
  - [ ] Em /mockup, com o seletor aberto a 1366 px, a altura do bloco de carregamento e a de um cartão sem tags nem cores diferem no máximo 2 px (getBoundingClientRect)
  - [ ] `grep -c 'absolute top-2 right-2' src/features/dam/components/AssetCard.tsx` → 0 (hoje 1)
  - [ ] Em /dam/collections?colecao=… com arquivo v2 a 1366 px, os retângulos do selo v2 e do botão Remover não se cruzam
  - [ ] Em /dam/trash, a caixa de seleção e o grupo de selos têm 4 px ou mais entre si
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-17, DS-B55 → resolvido (E122)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
