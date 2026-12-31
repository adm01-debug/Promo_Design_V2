# Onda 2: O cliente aprova exatamente a arte montada (parte 1 de 2) — E024–E030

Objetivo: a arte que o cliente vê, compara e recebe em PDF é a mesma que a equipe montou. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E029 & E034 & E035 & E036 & E037 & E038
  E006 --> E024 & E026 & E028 & E030 & E031
  E007 --> E033
  E008 --> E032
  E024 --> E025 & E026 & E027
  E027 --> E028
  E032 --> E033
  subgraph fim [todas as etapas da onda]
    E039
  end
```

### E024 — Gravar a foto do produto no rascunho e no link do cliente

- **Rastreio:** EX-02
- **Onda / ordem:** onda 2 · depois de E006 · paralelizável com E029–E031, E034
- **Objetivo de negócio:** acabar com isto: o cliente vê só a logo sobre um quadro branco e não tem como aprovar com segurança.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-02 (`AUDITORIA-COMPLETA.md` §1.5): Os dois salvamentos do editor de várias vistas não enviam a foto, e o hook grava vazio quando ela falta: além de nascer sem foto, um rascunho que já tinha foto perde a que tinha. Evidência: `src/features/mockup/pages/MockupEditor.tsx:509` e :563 (saveDraft sem thumbnailUrl) + `src/features/mockup/hooks/use-mockup-drafts.ts:121` e :139 (…)
- **Escopo — fazer:**
  1. MockupEditor: incluir thumbnailUrl (a foto atual do produto, nunca /placeholder.svg) nos dois saveDraft, de preferência num único montador montarRascunho() usado pelo autosave e pelo link.
  2. use-mockup-drafts: no UPDATE, só enviar `product_name`, `product_sku` e `thumbnail_url` quando o campo vier definido; undefined não pode virar null.
  3. handleCreateApproval: sem foto do produto, avisar 'Escolha o produto antes de enviar' e não criar o link.
- **Escopo — NÃO fazer:** Não gravar a imagem do produto em base64 no banco: usar o endereço que já existe.
- **Arquivos/objetos esperados:** `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/hooks/use-mockup-drafts.ts`, `src/features/mockup/hooks/__tests__/use-mockup-drafts.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'thumbnailUrl' src/features/mockup/pages/MockupEditor.tsx` devolve 1 ou mais (hoje 0)
  - [ ] Teste vitest novo do hook: saveDraft({id, name}) sem thumbnailUrl gera um update cujo objeto não contém a chave `thumbnail_url`
  - [ ] Na tela: abrir Editor Multivistas pelo Studio, gerar o link e abrir em janela anônima mostra a foto do produto e a logo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E025 — Conferir os links em aberto que estão sem foto e repor a foto

- **Rastreio:** EX-02
- **Onda / ordem:** onda 2 · depois de E024 · paralelizável com nenhuma
- **Objetivo de negócio:** os links já enviados a clientes também mostram o produto.
- **Tipo:** dado · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-02 (`AUDITORIA-COMPLETA.md` §1.5): Os dois salvamentos do editor de várias vistas não enviam a foto, e o hook grava vazio quando ela falta: além de nascer sem foto, um rascunho que já tinha foto perde a que tinha. Evidência: `src/features/mockup/pages/MockupEditor.tsx:509` e :563 (saveDraft sem thumbnailUrl) + `src/features/mockup/hooks/use-mockup-drafts.ts:121` e :139 (…)
- **Escopo — fazer:**
  1. Consulta só de leitura no Supabase fygxlswpkjtjpcefjfty: SELECT t.id, d.id, d.name, d.product_sku FROM `approval_tokens` t JOIN `mockup_drafts` d ON d.id = t.mockup_id WHERE t.status='pending' AND t.expires_at > now() AND d.thumbnail_url IS NULL. Se houver linhas, listar para o dono e, com a autorização dele, preencher `thumbnail_url` com a foto do catálogo pelo SKU. Não selecionar a coluna token.
- **Escopo — NÃO fazer:** Não escrever no banco sem autorização e não copiar token de link para documento, PR ou log.
- **Arquivos/objetos esperados:** só o registro neste plano
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado (e valores guardados fora do repositório)
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] A consulta foi rodada e o número de linhas está registrado na PR ou no plano
  - [ ] Depois da correção autorizada, a mesma consulta devolve 0 linhas (ou só rascunhos sem SKU, listados)
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-02 → resolvido (E025)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** voltar os valores guardados antes · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E026 — Abrir o rascunho no editor de vistas com tudo o que foi salvo, inclusive valores zerados

- **Rastreio:** FE-06, FE-10
- **Onda / ordem:** onda 2 · depois de E006, E024 · paralelizável com E028–E031
- **Objetivo de negócio:** acabar com isto: o rascunho abre vazio e, na primeira logo colocada, o salvamento automático apaga nome, SKU e foto do trabalho anterior.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-06 (`AUDITORIA.md` §8): Pelo link com id (Fila de integração) o editor pega produto, SKU, foto, área e técnica só da URL: mostra 'Produto', sem foto, e ao salvar regrava o nome como 'Rascunho — (…) Evidência: `src/features/mockup/pages/MockupEditor.tsx:108` e :186-222; :511 e :565; `src/features/mockup/hooks/use-mockup-drafts.ts:47` · FE-10 (`AUDITORIA.md` §8): A leitura ainda usa 'se tiver valor', que ignora o zero. Efeito pequeno: os controles da tela começam em 10, então o zero só aparece por recomendação automática ou dado (…) Evidência: `src/features/mockup/pages/MockupEditor.tsx:208` e :212
- **Escopo — fazer:**
  1. (FE-06) Depende de FE-22 passo 1. 1) MockupEditor: buscar o rascunho por id e usar productName, productSku e thumbnailUrl da linha quando a URL não os trouxer; URL preenchida tem prioridade só em rascunho novo. 2) Gravar em `editor_state`.contexto área (nome, largura, altura) e técnica, e ler de volta. 3) Preservar o nome salvo: só montar 'Rascunho — X' quando não há nome. 4) Não disparar autosave enquanto o rascunho do id não terminou de carregar. 5) Restaurar números com !== undefined (cobre FE-10).
  2. (FE-10) Trocar if (state.logoOpacity) e if (state.shadowIntensity) por comparação com undefined, como já faz `use-mockup-editor.ts:680-682`. Fazer na mesma PR do FE-06.
- **Escopo — NÃO fazer:** Não mudar o endereço /mockup/editor?id= usado pela Fila de integração. Não mudar o limite mínimo dos controles (10).
- **Arquivos/objetos esperados:** `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/hooks/use-mockup-drafts.ts`, `src/features/mockup/pages/__tests__/MockupEditor.rascunho.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste vitest da tela: /mockup/editor?id=X com linha {name:'Caneca Aurora', `product_sku`:'SKU-1', `thumbnail_url`:'u'} mostra 'Caneca Aurora' ou o produto da linha, e o primeiro saveDraft envia name 'Caneca Aurora', productSku 'SKU-1' e thumbnailUrl 'u'
  - [ ] Teste: enquanto a busca do rascunho está pendente, 10 s de relógio falso geram 0 chamadas de saveDraft
  - [ ] Na tela: abrir pela Fila de integração mostra a foto do produto no quadro
  - [ ] `grep -cE 'if \(state\.(logoOpacity|shadowIntensity)\)' src/features/mockup/pages/MockupEditor.tsx` devolve 0 (hoje 2)
  - [ ] Teste vitest: rascunho com logoOpacity 0 e shadowIntensity 0 abre com os dois valores em 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-06, FE-10 → resolvido (E026)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E027 — Mostrar ao cliente a logo exatamente onde a equipe posicionou

- **Rastreio:** EX-01, FE-09
- **Onda / ordem:** onda 2 · depois de E024 · paralelizável com E029–E032
- **Objetivo de negócio:** acabar com isto: o cliente aprova ou recusa um desenho que não é o que será gravado: risco direto de retrabalho e devolução.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-01 (`AUDITORIA-COMPLETA.md` §1.5): O editor grava x/y em pixels de um quadro de 800 px e a página do cliente aplica os mesmos pixels num quadro de 420 px: a logo sai deslocada quase o dobro para baixo e (…) Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:354` e :376 (quadro 420, left: placement.x) x `src/features/mockup/pages/MockupEditor.tsx:93` e :826 (…) · FE-09 (`AUDITORIA.md` §8): Mesmo defeito do EX-01; a PR #327 corrigiu só a escolha da face e a área. Passos em EX-01. Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:354` e :376-377
- **Escopo — fazer:**
  1. Exportar VIRTUAL_CANVAS_SIZE (800) de `src/features/mockup/lib/mockup-views.ts` e usar no MockupEditor e na ClientApprovalPage.
  2. Na ClientApprovalPage trocar `<ScaledCanvas size={420}>` por size={VIRTUAL_CANVAS_SIZE}; o ScaledCanvas já reduz para caber na tela, então left/top/width e a sombra passam a valer na mesma medida do editor.
  3. Extrair de use-mockup-warp-effect a conta da deformação (área × escala × 2, limites 64 a 2048) para uma função tamanhoDaDeformacao(view, scale) em `mockup-views.ts` e usar nos dois lados, no lugar de 480,480.
  4. Limitar a altura visível do quadro na página do cliente (max-width de 420 px no invólucro em telas grandes, se necessário) para não empurrar os botões.
- **Escopo — NÃO fazer:** Não regravar os rascunhos existentes nem mudar o formato de placements: os dados salvos estão certos, só a leitura está errada.
- **Arquivos/objetos esperados:** `src/features/mockup/lib/mockup-views.ts`, `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/hooks/use-mockup-warp-effect.ts`, `src/features/mockup/pages/__tests__/ClientApprovalPage.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'size={420}' src/features/mockup/pages/ClientApprovalPage.tsx` devolve 0 (hoje 1)
  - [ ] `grep -cE '^ +480,$' src/features/mockup/pages/ClientApprovalPage.tsx` devolve 0 (hoje 2)
  - [ ] Teste novo `src/features/mockup/pages/__tests__/ClientApprovalPage.test.tsx`: com placement {x:100,y:80,scale:0.5} na face Frente, o quadro tem 800 px e a logo tem left 100px, top 80px e width 50%; `npx vitest run src/features/mockup/pages/__tests__/ClientApprovalPage.test.tsx` passa
  - [ ] Na tela: (posição da logo ÷ lado do quadro) em /mockup/editor e em /mockup/approve/:token do mesmo rascunho difere no máximo 1%, a 375 e a 1366 px
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-01, FE-09 → resolvido (E027)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E028 — Comparar duas versões com a logo no lugar certo e diferenças verdadeiras

- **Rastreio:** EX-05, FE-07
- **Onda / ordem:** onda 2 · depois de E006, E027 · paralelizável com E026, E029–E031
- **Objetivo de negócio:** acabar com isto: quem compara duas versões recebe a informação falsa de que são iguais.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-05 (`AUDITORIA-COMPLETA.md` §1.5): Hoje está pior que no achado: desde 27/12 a lista de rascunhos não traz mais a montagem (editorState é sempre nulo), então o comparador não desenha logo nenhuma e a (…) Evidência: `src/features/mockup/hooks/use-mockup-drafts.ts:47` (editorState = null). · FE-07 (`AUDITORIA.md` §8): Mesmo defeito do EX-05: a tela lê placement e o editor de vistas grava placements por face. Passos em EX-05. Evidência: `src/features/mockup/pages/MockupCompare.tsx:78-79` x `src/features/mockup/pages/MockupEditor.tsx:515`
- **Escopo — fazer:**
  1. Depende da leitura individual do rascunho (FE-22, passo 1). 1) MockupCompare: buscar os dois rascunhos completos por id (useMockupDraft). 2) Criar `src/features/mockup/lib/mockup-composition.ts` com normalizarMontagem(editorState): devolve, por face, tamanho do quadro, retângulo da área e placement, aceitando os dois formatos (Studio: placement, quadro 500, área centralizada areaW×areaH; Vistas: placements por face, quadro 800, areaPercent). 3) Criar um componente MockupPreview que desenha a partir disso e usar no Comparador e na ClientApprovalPage. 4) Tabela: comparar rotação, escala e posição por face; valor ausente mostra 'Sem dado' e o status 'Sem dado', nunca 'Igual'.
- **Escopo — NÃO fazer:** Não voltar a trazer `editor_state` na lista de rascunhos (o Dashboard usa a mesma lista).
- **Arquivos/objetos esperados:** `src/features/mockup/pages/MockupCompare.tsx`, `src/features/mockup/lib/mockup-composition.ts` (novo), `src/features/mockup/components/MockupPreview.tsx` (novo), `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/mockup/lib/__tests__/mockup-composition.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] Teste novo `src/features/mockup/lib/__tests__/mockup-composition.test.ts` cobre os dois formatos e o estado nulo; `npx vitest run src/features/mockup/lib/__tests__/mockup-composition.test.ts` passa
  - [ ] `grep -cE '(leftS|rightS|s|sF)\.placement\b' src/features/mockup/pages/MockupCompare.tsx` devolve 0 (hoje 4)
  - [ ] Teste da tela: dois rascunhos iguais exceto rotação 0 e 30 mostram a linha Rotação com 0° e 30° e status 'Diferente'; dois rascunhos sem montagem mostram 'Sem dado'
  - [ ] Na tela: em /mockup/compare a logo aparece na mesma posição relativa em que aparece no editor, com diferença de até 1%
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-05, FE-07 → resolvido (E028)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E029 — Colocar a arte montada no PDF de aprovação do Studio

- **Rastreio:** FE-08
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E024, E026–E028
- **Objetivo de negócio:** acabar com isto: o vendedor manda ao cliente um PDF de aprovação sem a arte.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-08 (`AUDITORIA.md` §8): handleExportPdf ainda passa a imagem vazia; o PDF sai com o texto cinza 'Imagem do mockup'. Reaproveitar o PNG HD atual não basta: ele calcula a posição e o tamanho da logo com a escala da foto e não com a do quadro de 500 px, então só acerta quando a foto (…) Evidência: `src/features/mockup/hooks/use-mockup-editor.ts:498` (mockupImageDataUrl vazio), :410-420 e :427-428 (contas do PNG).
- **Escopo — fazer:**
  1. Extrair de handleExportImage uma função comporMockupStudio(opções) em `src/features/mockup/lib/export-service.ts` que devolve o canvas, com escala do quadro = 2400/500: posição = (250 − área/2 + x) × 4,8 e largura da logo = área × escala × 4,8, foto encaixada como no quadro (object-contain).
  2. Usar a mesma função no PNG e no PDF.
  3. pdf-export: encaixar a imagem pela proporção dela (doc.getImageProperties), não pela proporção da área de gravação, para não esticar.
  4. Falha ao montar a imagem mostra aviso e não baixa PDF vazio.
- **Escopo — NÃO fazer:** Não tirar o registro de saída (registrarSaida) nem mexer no export do editor de vistas. Conferir antes o que a PR #491 já mudou em export-service.
- **Arquivos/objetos esperados:** `src/features/mockup/hooks/use-mockup-editor.ts`, `src/features/mockup/lib/export-service.ts`, `src/features/mockup/lib/pdf-export.ts`, `src/features/mockup/lib/__tests__/export-service.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'mockupImageDataUrl: ""' src/features/mockup/hooks/use-mockup-editor.ts` devolve 0 (hoje 1)
  - [ ] Teste vitest da geometria: foto 1000x1000, área 200x200, x=50, y=50, escala 0,5 → logo em (960, 960) com 480 px de largura no canvas de 2400
  - [ ] Teste do PDF: generateApprovalPdf com imagem quadrada e área 10x5 chama addImage com largura igual à altura
  - [ ] Na tela: PDF e PNG HD do Studio mostram a logo na mesma posição do quadro, com diferença de até 1%
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-08 → resolvido (E029)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E030 — Reabrir o rascunho já com produto, cor e área escolhidos

- **Rastreio:** FE-22
- **Onda / ordem:** onda 2 · depois de E006 · paralelizável com E024, E026–E028
- **Objetivo de negócio:** quem reabre um mockup continua do ponto em que parou.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-22 (`AUDITORIA.md` §8): Piorou em 27/12 (PR #420): a lista deixou de trazer `editor_state` e o hook devolve sempre nulo, então 'Editar' em Rascunhos, Histórico, Modelos e Dashboard abre o Studio vazio, com o id do rascunho preso. Evidência: `src/features/mockup/hooks/use-mockup-drafts.ts:47` (editorState = null).
- **Escopo — fazer:**
  1. handleSaveDraft: gravar também areaW, areaH e um resumo da área (id, nome, medidas, formato), para a área manual e para o Comparador.
  2. MockupNew: ao restaurar, buscar o produto por selectedProductId (useProduct), a variação e a área por id; área 'manual' é remontada do resumo; restaurar selectedTemplate.
  3. Só ir para o Canvas quando produto e área existirem; produto fora do catálogo mostra aviso com o nome salvo e volta para a etapa Produto, mantendo a logo.
- **Escopo — NÃO fazer:** Não trocar o produto salvo por outro parecido quando o original não for encontrado.
- **Arquivos/objetos esperados:** `src/features/mockup/hooks/use-mockup-editor.ts`, `src/features/mockup/pages/MockupNew.tsx`, `src/features/mockup/hooks/use-products.ts`, `src/features/mockup/hooks/__tests__/abrir-rascunho.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste vitest: rascunho com selectedProductId, selectedAreaId e step canvas abre com MockupCanvas na tela (hoje tela vazia)
  - [ ] Teste: produto que não volta do catálogo mostra o aviso e nenhum update é enviado
  - [ ] Na tela: salvar, sair, clicar em Editar em Rascunhos volta ao Canvas com a mesma foto, cor, área e logo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-22 → resolvido (E030)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
