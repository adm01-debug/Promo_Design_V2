# Onda 7: Biblioteca e marca fáceis de usar (parte 2 de 2) — E123–E132

### E123 — Abrir envio e detalhe sem baixar a biblioteca inteira

- **Rastreio:** AF-37
- **Onda / ordem:** onda 7 · depois de E121 · paralelizável com E122, E124–E126
- **Objetivo de negócio:** enviar e abrir arquivo fica rápido mesmo com a Biblioteca cheia.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-37 (`auditoria-front-2026-12-26.md`): A listagem segue pedindo todas as colunas. Agora a grade mostra 2 linhas desse texto, mas baixa ele inteiro. Além disso, a janela de envio e o detalhe do arquivo carregam todos os arquivos da organização, com todas as colunas, só para sugerir tags. Evidência: `src/features/dam/hooks/use-assets.ts:152`; `src/features/dam/components/AssetUploadDialog.tsx:66`; `src/features/dam/components/AssetDetailDrawer.tsx:50`.
- **Escopo — fazer:**
  1. Criar useAssetTagSuggestions(organizationId, enabled), que lê só a coluna tags com limite de 1000 linhas e staleTime de 5 min, e usar em `AssetUploadDialog.tsx:66` e `AssetDetailDrawer.tsx:50`. Separar as mutações (archive, restore, update, create) em useAssetMutations, para o detalhe e `use-asset-upload.ts:163` não dispararem a listagem.
- **Escopo — NÃO fazer:** Não mudar o retorno de useAssets para as telas de lista.
- **Arquivos/objetos esperados:** `src/features/dam/hooks/use-assets.ts`, `src/features/dam/hooks/use-asset-tag-suggestions.ts` (novo), `src/features/dam/hooks/use-asset-upload.ts`, `src/features/dam/components/AssetUploadDialog.tsx`, `src/features/dam/components/AssetDetailDrawer.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -rnE 'useAssets\((organizationId|currentOrgId)(, \{\})?\)' src/features/dam --include=*.ts --include=*.tsx | grep -v __tests__ | wc -l` → 0 (hoje 3)
  - [ ] Em /dam, abrir um arquivo não faz nenhuma chamada a /rest/v1/assets sem limit
  - [ ] As sugestões de tag continuam aparecendo no envio e na edição de tags
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-37 → resolvido (E123)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E124 — Manter Salvar à vista enquanto o guia tem alteração

- **Rastreio:** DS-B68
- **Onda / ordem:** onda 7 · depois de E018 · paralelizável com E121–E123, E125
- **Objetivo de negócio:** acabar com isto: quem edita regras e notas no fim da página sai achando que salvou.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-B68 (`AUDITORIA.md` §6): Salvar fica só no cabeçalho do topo, que rola junto com a página; não há barra fixa. Evidência: `src/features/dam/pages/BrandGuidelinesPage.tsx:547` e :578
- **Escopo — fazer:**
  1. Em `BrandGuidelinesPage.tsx`, quando alterado && editable, desenhar no fim do conteúdo uma barra sticky bottom-0 z-sticky border-t bg-background com o texto Alterações não salvas e o botão Salvar (mesmo handleSave e mesmo disabled). Envolver handleSave em try/catch com toast.error(mensagemErro(err, "salvar o guia da marca")).
- **Escopo — NÃO fazer:** Não tirar o Salvar do cabeçalho nem salvar sozinho.
- **Arquivos/objetos esperados:** `src/features/dam/pages/BrandGuidelinesPage.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'sticky bottom-0' src/features/dam/pages/BrandGuidelinesPage.tsx` → 1 (hoje 0)
  - [ ] Em /clients/:id/brand a 1366x768, alterar uma nota e rolar até o fim: o botão Salvar tem getBoundingClientRect().bottom ≤ innerHeight
  - [ ] Sem alteração, a barra não existe na página
  - [ ] Com a gravação respondendo 500, aparece aviso de erro e o texto digitado continua na tela
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-B68 → resolvido (E124)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E125 — Permitir ao servidor listar e cancelar links da marca

- **Rastreio:** PR-27
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E121–E124
- **Objetivo de negócio:** acabar com isto: sem isso ninguém sabe quantos links de um cliente estão no ar nem consegue fechá-los.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D07
- **Contexto mínimo:** PR-27 (`PLANO-150.md`, propostas): Falta tudo: função no banco para listar e cancelar, ação na função brand-share e a lista na janela Compartilhar. Evidência: `supabase/functions/brand-share/lib.ts:12-17` (só action create); `src/features/dam/lib/brand-share.ts:45-63`.
- **Escopo — fazer:**
  1. Migration nova: `list_brand_share_tokens`(`_brand_guideline_id`, `_user_id`), que devolve id, `created_at`, `expires_at`, `revoked_at` e nome de quem criou, e `revoke_brand_share_token`(_id, `_user_id`), que grava `revoked_at` = now(). As duas SECURITY DEFINER, exigem owner/admin/designer da organização do guia e têm EXECUTE só para `service_role`. Em brand-share, aceitar action list e revoke com sessão válida, no mesmo molde do create.
- **Escopo — NÃO fazer:** Não apagar linhas de `brand_share_tokens`, não devolver o token na lista e não abrir a tabela para authenticated.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>.sql` (novo), `supabase/rollbacks/<data>_volta.sql` (novo), `supabase/functions/brand-share/index.ts`, `supabase/functions/brand-share/lib.ts`, `supabase/functions/brand-share/index_test.ts`, `src/integrations/supabase/types.ts`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `index_test.ts`: revoke sem sessão → 401; de pessoa de outra organização → 403; com permissão → 200
  - [ ] `select has_function_privilege('authenticated','public.revoke_brand_share_token(uuid,uuid)','execute')` → false
  - [ ] Depois do revoke, GET brand-share?token=… devolve share.status = "revoked" e guideline nulo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E126 — Ver e cancelar os links da marca na janela Compartilhar

- **Rastreio:** PR-27, FE-17
- **Onda / ordem:** onda 7 · depois de E125 · paralelizável com E121, E123, E127, E128
- **Objetivo de negócio:** acabar com isto: sem isso ninguém sabe quantos links de um cliente estão no ar nem consegue fechá-los.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D07
- **Contexto mínimo:** PR-27 (`PLANO-150.md`, propostas): Falta tudo: função no banco para listar e cancelar, ação na função brand-share e a lista na janela Compartilhar. Evidência: `supabase/functions/brand-share/lib.ts:12-17` (só action create); `src/features/dam/lib/brand-share.ts:45-63`. · FE-17 (`AUDITORIA.md` §8): O banco tem a coluna de cancelamento, mas nenhuma função, rota ou botão a usa a pedido da pessoa; só arquivar o cliente cancela. Evidência: `supabase/functions/brand-share/index.ts:43-74` (só ler e criar); `supabase/migrations/20261121115000_brand_share_tokens.sql:20`.
- **Escopo — fazer:**
  1. Em `lib/brand-share.ts`, criar listBrandShareLinks e revokeBrandShareLink. Na janela Compartilhar de `BrandGuidelinesPage.tsx`, abrir mostrando os links (criado em, vale até, situação, quem criou) com Cancelar link e ConfirmDialog; o link novo só é criado no botão Gerar link, não ao abrir a janela.
- **Escopo — NÃO fazer:** Não cancelar sozinho os links que já estão no ar.
- **Arquivos/objetos esperados:** `src/features/dam/lib/brand-share.ts`, `src/features/dam/lib/__tests__/brand-share.test.ts`, `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/features/dam/components/BrandShareDialog.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `brand-share.test.ts`: payload de list e de revoke conferidos
  - [ ] Em /clients/:id/brand, abrir Compartilhar 2 vezes sem clicar em Gerar link não cria linha nova em `brand_share_tokens` (count igual antes e depois)
  - [ ] Cancelar um link e abri-lo em janela anônima mostra Este link de compartilhamento foi revogado.
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-27, FE-17 → resolvido (E126)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E127 — Buscar e filtrar na Biblioteca e na Pré-visualização pelo teclado, com lupa e limpar

- **Rastreio:** P150-E064, P150-E073
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E126, E129–E131
- **Objetivo de negócio:** acabar com isto: a busca mais usada da área é a única diferente das outras.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E064 (`PLANO-150.md`): O campo único existe e está em 23 arquivos, mas a Biblioteca, citada no aceite, ainda usa um campo comum; a busca lateral da Pré-visualização também. Evidência: `src/features/dam/pages/DamLibraryPage.tsx:169-174`; `src/features/dam/components/PreviewSidebar.tsx:69-75`. · P150-E073 (`PLANO-150.md`): O chip único existe em 17 arquivos, mas a barra lateral da Pré-visualização, listada na etapa, ainda usa etiqueta clicável sem foco e sem tecla. Evidência: `src/features/dam/components/PreviewSidebar.tsx:91-107`; `src/components/ui/badge.tsx` (sem tabIndex)
- **Escopo — fazer:**
  1. (P150-E064) Em `DamLibraryPage.tsx`, trocar o Input por `<SearchField size="sm" label="Buscar arquivo" value={search} onValueChange={setSearch} />`, mantendo o placeholder. Fazer o mesmo na busca de `PreviewSidebar.tsx`.
  2. (P150-E073) Em `PreviewSidebar.tsx`, trocar o Badge clicável por `<FilterChip active onClick>`, dentro de `<div role="group" aria-label="Filtrar por tipo">`, igual à DamLibraryPage.
- **Escopo — NÃO fazer:** Não mudar o mínimo de 3 letras. Não mudar a lista de tipos.
- **Arquivos/objetos esperados:** `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/components/PreviewSidebar.tsx`, `src/features/dam/components/__tests__/PreviewSidebar.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c '<SearchField' src/features/dam/pages/DamLibraryPage.tsx src/features/dam/components/PreviewSidebar.tsx` → 1 em cada (hoje 0)
  - [ ] Em /dam, digitar 3 letras mostra o botão Limpar busca; clicar esvazia o campo e a lista volta ao total
  - [ ] `grep -c 'role="button"' src/features/dam/components/PreviewSidebar.tsx` → 0 (hoje 1)
  - [ ] Teste vitest novo `PreviewSidebar.test.tsx`: getByRole("button",{name:"Logos"}) recebe foco com Tab e Enter chama setAssetTypes
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E064, P150-E073 → resolvido (E127)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E128 — Comparar arquivos direto da Biblioteca, mesmo com filtros

- **Rastreio:** PR-26
- **Onda / ordem:** onda 7 · depois de E127 · paralelizável com E126, E129–E131
- **Objetivo de negócio:** acabar com isto: escolher a arte certa entre versões parecidas leva mais tempo.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D33
- **Contexto mínimo:** PR-26 (`PLANO-150.md`, propostas): Biblioteca e Pré-visualização seguem em telas separadas. O modo Comparar (até 4 arquivos) já existe, mas só na Pré-visualização; na Biblioteca não há como marcar arquivos para comparar. Evidência: `src/features/dam/pages/DamPreviewPage.tsx:424-429` e :483-496; `src/features/dam/hooks/use-compare-selection.ts:4-5`; `src/App.tsx:260` e :270
- **Escopo — fazer:**
  1. Na grade e na lista de `DamLibraryPage.tsx`, modo Comparar com caixa de seleção nos cartões usando useCompareSelection (mesma chave dam-compare-selection, limite de 4) e barra com Comparar (n) e Limpar. Comparar grava o modo ligado em sessionStorage (mesma chave COMPARE_MODE_KEY da Pré-visualização) e abre /dam/preview.
  2. Em `DamPreviewPage.tsx`, buscar os arquivos marcados pelos ids, em consulta própria, em vez de procurar só na lista carregada (pageSize 50).
- **Escopo — NÃO fazer:** Não duplicar o CompareGrid. Não aumentar o pageSize da lista.
- **Arquivos/objetos esperados:** `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/components/AssetCard.tsx`, `src/features/dam/components/AssetListView.tsx`, `src/features/dam/pages/DamPreviewPage.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'useCompareSelection' src/features/dam/pages/DamLibraryPage.tsx` → 2 ou mais (hoje 0)
  - [ ] Em /dam, marcar 2 arquivos e clicar em Comparar abre /dam/preview com os 2 lado a lado
  - [ ] Marcar o 5º arquivo mostra o aviso Máximo de 4 e não marca
  - [ ] Teste vitest: com 2 ids que não estão na lista carregada, CompareGrid recebe 2 arquivos
  - [ ] Em /dam/preview, marcar arquivo da 3ª página da Biblioteca e comparar mostra os dois
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-26 → resolvido (E128)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E129 — Criar a fila de leitura de texto no banco

- **Rastreio:** FE-21
- **Onda / ordem:** onda 7 · depois de E001 · paralelizável com E127, E128
- **Objetivo de negócio:** acabar com isto: imagens ficam sem texto pesquisável quando a pessoa fecha a aba no meio.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-21 (`AUDITORIA.md` §8): O lote roda num laço no navegador, uma imagem por vez com meio segundo de espera, tanto na busca rápida quanto na janela da Biblioteca. Falta uma fila no servidor. Evidência: `src/components/CommandPalette.tsx:117-130`; `src/features/dam/components/BatchOcrDialog.tsx:144-149`
- **Escopo — fazer:**
  1. Migration com a função `enfileirar_ocr`(`p_org` uuid, `p_ids` uuid[] default null), que marca assets.ocr_status = 'queued' só para imagens da organização de quem chama (confere o vínculo em `organization_members`), e a função `reservar_ocr`(`p_lote` int), só para `service_role`, que reserva com FOR UPDATE SKIP LOCKED e devolve presos há mais de 10 min para 'queued'. Incluir 'queued' na restrição de `ocr_status`, se houver.
- **Escopo — NÃO fazer:** Não disparar OCR do acervo inteiro ao aplicar; não apagar texto já lido.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>_fila_ocr.sql` (novo)
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Teste SQL: usuário de outra organização chama `enfileirar_ocr` e 0 linhas mudam
  - [ ] Duas chamadas simultâneas de `reservar_ocr`(5) não devolvem ids repetidos
  - [ ] select `has_function_privilege`('authenticated','public.reservar_ocr(int)','execute') → false
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E130 — Processar a fila no servidor, sem depender da aba

- **Rastreio:** FE-21
- **Onda / ordem:** onda 7 · depois de E129 · paralelizável com E127, E128
- **Objetivo de negócio:** acabar com isto: imagens ficam sem texto pesquisável quando a pessoa fecha a aba no meio.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-21 (`AUDITORIA.md` §8): O lote roda num laço no navegador, uma imagem por vez com meio segundo de espera, tanto na busca rápida quanto na janela da Biblioteca. Falta uma fila no servidor. Evidência: `src/components/CommandPalette.tsx:117-130`; `src/features/dam/components/BatchOcrDialog.tsx:144-149`
- **Escopo — fazer:**
  1. Extrair de asset-ocr a leitura de uma imagem para um módulo comum e criar o modo de fila, chamado por cron a cada minuto com segredo próprio, em lotes de 5, respeitando `check_and_consume_ai_rate_limit`; falha marca 'failed' e não trava o lote.
- **Escopo — NÃO fazer:** Não aumentar o limite de uso de IA; não expor o segredo no cliente.
- **Arquivos/objetos esperados:** `supabase/functions/asset-ocr/index.ts`, `supabase/functions/_shared/ocr.ts` (novo), `supabase/migrations/<data>_cron_ocr.sql` (novo)
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Teste Deno da função: chamada sem o segredo devolve 401
  - [ ] Com 7 imagens em 'queued', após 2 execuções do cron: select count(*) from assets where `ocr_status`='queued' → 0
  - [ ] select count(\*) from cron.job where jobname='ocr-fila' → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E131 — Mostrar o andamento e liberar a pessoa para sair

- **Rastreio:** FE-21
- **Onda / ordem:** onda 7 · depois de E130 · paralelizável com E127, E128
- **Objetivo de negócio:** acabar com isto: imagens ficam sem texto pesquisável quando a pessoa fecha a aba no meio.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-21 (`AUDITORIA.md` §8): O lote roda num laço no navegador, uma imagem por vez com meio segundo de espera, tanto na busca rápida quanto na janela da Biblioteca. Falta uma fila no servidor. Evidência: `src/components/CommandPalette.tsx:117-130`; `src/features/dam/components/BatchOcrDialog.tsx:144-149`
- **Escopo — fazer:**
  1. Trocar os laços de `CommandPalette.tsx` e `BatchOcrDialog.tsx` por uma chamada a `enfileirar_ocr` e mostrar quantas faltam lendo `ocr_status` a cada 10 s. Texto: "Pode fechar esta tela: a leitura continua no servidor."
- **Escopo — NÃO fazer:** Não mexer no OCR de uma imagem só (use-asset-ocr).
- **Arquivos/objetos esperados:** `src/components/CommandPalette.tsx`, `src/features/dam/components/BatchOcrDialog.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'functions.invoke("asset-ocr"' src/components/CommandPalette.tsx src/features/dam/components/BatchOcrDialog.tsx` → 0 nos dois
  - [ ] Enfileirar 10 imagens, fechar a aba e, 5 min depois, reabrir a Biblioteca: as 10 têm texto ou situação de falha
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-21 → resolvido (E131)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E132 — Verificar a onda 7 em produção

- **Rastreio:** IDs de E115–E131
- **Onda / ordem:** onda 7 · depois de E115–E131 · paralelizável com nenhuma
- **Objetivo de negócio:** cada arquivo é achado, classificado e compartilhado sem retrabalho.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** IDs, evidências e checagens estão nas etapas desta onda.
- **Escopo — fazer:**
  1. Repetir, em produção, uma checagem de comportamento de cada etapa concluída da onda.
  2. Reabrir a etapa cuja checagem falhar, com a saída anexada.
  3. Atualizar status no CSV e na matriz.
- **Escopo — NÃO fazer:** não corrigir nada nesta etapa; não abrir a próxima onda com item reprovado.
- **Arquivos/objetos esperados:** só o registro neste plano
- **Checklist de conclusão:**
  - [ ] E115–E131: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
