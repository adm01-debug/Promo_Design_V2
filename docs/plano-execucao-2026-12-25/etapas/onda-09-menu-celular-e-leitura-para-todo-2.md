# Onda 9: Menu, celular e leitura para todos (parte 2 de 2) — E161–E169

### E161 — Depois de Tentar novamente ou Limpar filtros o foco fica na tela

- **Rastreio:** EX-22
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E156, E160, E162, E163
- **Objetivo de negócio:** acabar com isto: quem usa teclado ou leitor de tela recomeça do topo da página.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-22 (`AUDITORIA-COMPLETA.md` §1.5): Só Clientes devolve o foco à busca. No ErrorState comum o botão desliga ou some e o foco cai no corpo da página (OS, Catálogo, Dashboard, painel de OS). Limpar filtros do Catálogo e da lista de OS também não devolve o foco. Evidência: `src/features/clients/pages/ClientsPage.tsx:74-79` (corrigido) · `src/components/ErrorState.tsx:44-54` e `src/features/catalog/pages/CatalogPage.tsx:217` (…)
- **Escopo — fazer:**
  1. No ErrorState, ao acionar onRetry mover o foco para #main-content (que já tem tabIndex -1). Em CatalogPage e ServiceOrderList, dar ref ao SearchField e focar em Limpar filtros, como em ClientsPage.
- **Escopo — NÃO fazer:** Não tirar o disabled do botão durante a nova tentativa.
- **Arquivos/objetos esperados:** `src/components/ErrorState.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/components/__tests__/ErrorState.test.tsx`
- **Checklist de conclusão:**
  - [ ] `src/components/__tests__/ErrorState.test.tsx` ganha caso: com #main-content na página, clicar em Tentar novamente → document.activeElement.id = 'main-content'
  - [ ] `rg -l 'buscaRef' src/features/catalog/pages/CatalogPage.tsx src/features/service-orders/pages/ServiceOrderList.tsx | wc -l` → 2
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-22 → resolvido (E161)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E162 — Dar nome às listas de seleção e aos botões só com ícone que faltam

- **Rastreio:** AF-17, AF-04, P150-E130
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E156, E161, E163, E164
- **Objetivo de negócio:** quem usa leitor de tela sabe o que cada lista e botão faz.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-17 (`auditoria-front-2026-12-26.md`): Na OS todas têm rótulo. De 45 seletores do sistema, 5 seguem sem aria-label nem rótulo ligado. Evidência: `src/features/audit/components/AuditAlertRuleForm.tsx:285` · `src/features/organization/components/MaintenanceFailuresPanel.tsx:139`. · AF-04 (`auditoria-front-2026-12-26.md`): As 14 posições citadas foram corrigidas ou saíram da tela. Restam 3 iguais na área: favoritar personagem, remover cor personalizada e remover imagem de referência. Evidência: `src/features/video/pages/CharacterStudio.tsx:242-261`; `src/features/video/pages/VideoMoodboard.tsx:276-284` e :397-402 (feitos (…) · P150-E130 (`PLANO-150.md`): O leitor de tela anuncia só "botão" ao remover uma cor ou uma imagem de referência. Evidência: `src/features/video/pages/VideoMoodboard.tsx:276` e :397
- **Escopo — fazer:**
  1. (AF-17) Dar aria-label (ou id ligado ao Label) aos 5 SelectTrigger.
  2. (AF-04) CharacterStudio: `aria-label` 'Favoritar {nome}' ou 'Desfavoritar {nome}' e `aria-pressed`. VideoMoodboard: `aria-label={`Remover cor ${c}`}` e `Remover imagem de referência {i+1}`.
  3. (P150-E130) Acrescentar aria-label "Remover cor `<código>`" e "Remover imagem de referência `<n>`".
- **Escopo — NÃO fazer:** Não mudar as opções das listas. Não mudar posição nem aparência. Não mudar o comportamento.
- **Arquivos/objetos esperados:** `src/features/audit/components/AuditAlertRuleForm.tsx`, `src/features/organization/components/MaintenanceFailuresPanel.tsx`, `src/features/organization/components/SloBaselinePanel.tsx`, `src/features/organization/components/MaintenanceDurationPanel.tsx`, `src/features/video/pages/CharacterStudio.tsx`, `src/features/video/pages/VideoMoodboard.tsx`
- **Checklist de conclusão:**
  - [ ] Nos 4 arquivos, cada <SelectTrigger tem aria-label ou id usado em htmlFor: rg -A3 '<SelectTrigger' mostra o atributo em todos
  - [ ] `rg -c 'aria-label' src/features/organization/components/SloBaselinePanel.tsx` → 2 ou mais
  - [ ] `grep -c 'Remover cor' src/features/video/pages/VideoMoodboard.tsx` → 1
  - [ ] `grep -c 'Remover imagem de referência' src/features/video/pages/VideoMoodboard.tsx` → 1
  - [ ] `grep -cE 'Favoritar \$\{char.name\}|Desfavoritar \$\{char.name\}' src/features/video/pages/CharacterStudio.tsx` → 1 ou mais
  - [ ] `grep -c 'aria-label={`Remover' src/features/video/pages/VideoMoodboard.tsx` → 2 ou mais
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-17, AF-04, P150-E130 → resolvido (E162)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E163 — Gráficos e imagens geradas com descrição em texto

- **Rastreio:** DS-A31, DS-I94
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E156, E161, E162, E165
- **Objetivo de negócio:** acabar com isto: quem usa leitor de tela não recebe os números.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-A31 (`AUDITORIA.md` §6): Os 3 gráficos do painel de OS têm texto; faltam atividade semanal, Analytics, categoria (só material sem texto; categoria tem legenda), gerações por dia do Magic Up e (…) Evidência: `src/features/dashboard/components/DashboardWidgets.tsx:123` · `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:152`. · DS-I94 (`AUDITORIA.md` §6): Histórico, resultados e fila têm descrição; o detalhe (imagem grande) e Favoritos seguem com `alt=""`, e as cenas do Photodump também. Evidência: `src/features/magic-up/components/MagicUpHistoryDetail.tsx:37`; `src/features/magic-up/pages/MagicUpFavorites.tsx:133`.
- **Escopo — fazer:**
  1. (DS-A31) Seguir o padrão do painel de OS: parágrafo sr-only com nome e valores e aria-hidden no desenho, nos 5 gráficos sem texto.
  2. (DS-I94) Extrair o texto de MagicUpHistory:545 para `descreverImagem(item)` em `src/features/magic-up/lib/descrever-imagem.ts` e usar nas 3 telas do Magic Up; no Photodump, `alt={`${selectedProduct.name} no cenário ${scenario?.label}`}`.
- **Escopo — NÃO fazer:** Não repetir em texto os gráficos que já têm legenda com valores. Manter `alt=""` nas miniaturas que têm o nome do produto escrito ao lado.
- **Arquivos/objetos esperados:** `src/features/dashboard/components/DashboardWidgets.tsx`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/catalog/components/CatalogAnalytics.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/organization/components/RemixOriginPanel.tsx`, `src/features/magic-up/lib/descrever-imagem.ts` (novo), `src/features/magic-up/components/MagicUpHistoryDetail.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/video/pages/VideoPhotodump.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -B3 'ResponsiveContainer width' nos 5 arquivos` mostra um div aria-hidden="true" antes de cada gráfico sem legenda com valores
  - [ ] Teste em `dashboard-widgets-loading.test.tsx`: activity-chart com dados → existe texto 'Atividade semanal:' com os totais
  - [ ] `grep -c 'src={item.imageUrl} alt=""' src/features/magic-up/components/MagicUpHistoryDetail.tsx src/features/magic-up/pages/MagicUpFavorites.tsx` → 0 nos dois
  - [ ] `grep -c 'src={img.url} alt=""' src/features/video/pages/VideoPhotodump.tsx` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-A31, DS-I94 → resolvido (E163)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E164 — Pôr os títulos em ordem nas 4 telas que faltam

- **Rastreio:** AF-52
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E162, E165–E167
- **Objetivo de negócio:** acabar com isto: quem navega por títulos acha que faltou conteúdo.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-52 (`auditoria-front-2026-12-26.md`): Gerar Imagem foi corrigida (o painel abre com nível 2). Continuam pulando do nível 1 para o 3: Histórico do Magic Up, o painel 'Detalhes' em Favoritos, Organização e a página pública do guia da marca. Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:250` e :288; `src/features/magic-up/components/MagicUpHistoryDetail.tsx:24`.
- **Escopo — fazer:**
  1. MagicUpHistory:250 e :288 e MagicUpHistoryDetail:24 `h3` → `h2`; OrganizationPage:142 e BrandSharePublicPage:185 e :207 `as="h3"` → `as="h2"`, com 'Pode' e 'Não pode' em `h3`. As classes não mudam.
- **Escopo — NÃO fazer:** Não mudar tamanho nem peso das letras.
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/components/MagicUpHistoryDetail.tsx`, `src/features/organization/pages/OrganizationPage.tsx`, `src/features/dam/pages/BrandSharePublicPage.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c '<h3' src/features/magic-up/pages/MagicUpHistory.tsx src/features/magic-up/components/MagicUpHistoryDetail.tsx` → 0 nos dois
  - [ ] `grep -c '<h4' src/features/dam/pages/BrandSharePublicPage.tsx` → 0
  - [ ] `sed -n '142p' src/features/organization/pages/OrganizationPage.tsx | grep -c 'as="h3"'` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-52 → resolvido (E164)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E165 — Formulários e campos que cabem no celular, sem salto de zoom

- **Rastreio:** FN-4.3-grade, P150-E063
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E163, E164, E166, E168
- **Objetivo de negócio:** acabar com isto: campos e botões ficam espremidos no celular.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FN-4.3-grade (`_auditoria-implementacao-2026-11-28.md`): Conferir em 375 px e ajustar só onde aperta ou corta. Evidência: grep de grid-cols: 80 arquivos, 18 sem variação por largura, entre eles MagicUpLeftPanel:131, ClientsPage:446, AssetDetailDrawer:108,139 (…) · P150-E063 (`PLANO-150.md`): O comando do aceite dá 0 porque a letra pequena mudou de nome (text-xs virou text-caption). Evidência: `src/features/dam/components/AssetUploadList.tsx:137`; `src/features/dam/components/RuleChips.tsx:108`.
- **Escopo — fazer:**
  1. (FN-4.3-grade) Conferir em 375 px CatalogDialogs, MagicUpLeftPanel, InspirationGallery, ClientsPage, MockupRightPanel, EditorRightPanel, CompareGrid, RelatedFavorites e MotionPresetPicker; onde o texto cortar, usar uma coluna no celular.
  2. (FN-4.3-grade) Mesma regra em AuditAlertRuleForm, VideoCinema, StorageProjectionPanel, CacheHitPanel, AssetMetadataDiffDialog, Settings, AssetDetailDrawer, SizeRangeFilter e SlowQueriesPanel.
  3. (P150-E063) Trocar text-caption, text-xs ou text-sm desses 4 campos por text-base md:text-sm (md:text-xs no campo de regra), alargando o da página do PDF para w-16.
- **Escopo — NÃO fazer:** Não mudar o desenho acima de 640 px. Não mudar o tamanho da letra no computador.
- **Arquivos/objetos esperados:** `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/magic-up/components/MagicUpLeftPanel.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/dam/components/AssetDetailDrawer.tsx`, `src/features/audit/components/AuditAlertRuleForm.tsx`, `src/features/dam/components/AssetUploadList.tsx`, `src/features/dam/components/RuleChips.tsx`, `src/features/dam/components/TagChipsInput.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`
- **Checklist de conclusão:**
  - [ ] em 375 px nenhuma dessas telas rola de lado
  - [ ] todo campo tem ao menos 140 px de largura
  - [ ] lista das 18 conferidas na PR com o resultado de cada uma
  - [ ] `grep -c 'w-14 px-2 text-caption' src/features/dam/components/AssetUploadList.tsx` → 0 e `grep -c 'bg-transparent text-xs' src/features/dam/components/RuleChips.tsx` → 0 (hoje 1 em cada)
  - [ ] A 375 px, `parseFloat(getComputedStyle(campo).fontSize)` → 16 ou mais nos 4 campos
  - [ ] A 1366 px a altura dos 4 campos não muda mais que 2 px
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FN-4.3-grade, P150-E063 → resolvido (E165)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E166 — Impedir clique em botão carregando

- **Rastreio:** P150-E059
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E164, E165, E167, E168
- **Objetivo de negócio:** acabar com isto: clique duplo em gravação; alvo pequeno demais para remover imagem.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E059 (`PLANO-150.md`): No Button, o bloqueio do carregamento é escrito antes de {...props}: se a tela passar disabled, ele vence e o botão carregando aceita clique. Hoje as telas repetem a condição, então o risco é para uso novo. E o X de imagem do Moodboard mede 20 px. Evidência: `src/components/ui/button.tsx:60-62`; `src/features/video/pages/VideoMoodboard.tsx:399`
- **Escopo — fazer:**
  1. Em `button.tsx`, tirar disabled de props e aplicar disabled={disabled || loading} e aria-busy depois de {...props}. Em `VideoMoodboard.tsx:397`, usar size="icon-sm" sem w-5 h-5, com aria-label "Remover imagem de referência N".
- **Escopo — NÃO fazer:** Não mudar tamanhos e cores do Button.
- **Arquivos/objetos esperados:** `src/components/ui/button.tsx`, `src/features/video/pages/VideoMoodboard.tsx`, `src/components/ui/__tests__/button.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `vitest run src/components/ui/__tests__/button.test.tsx` passa: `<Button loading disabled={false}>` fica desabilitado e não chama onClick
  - [ ] `grep -c 'w-5 h-5 rounded-full bg-destructive' src/features/video/pages/VideoMoodboard.tsx` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E059 → resolvido (E166)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E167 — Tirar o gerador de PDF da primeira tela

- **Rastreio:** AF-11
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E164, E166
- **Objetivo de negócio:** acabar com isto: a primeira tela depois do login baixa centenas de kB que quase ninguém usa.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-11 (`auditoria-front-2026-12-26.md`): O menu, o sino e o barrel de mockup foram corrigidos. Mas o Dashboard ainda importa de @/features/service-orders, cujo barrel reexporta os 3 geradores de PDF com jspdf-autotable de efeito colateral. Tamanho não medido (sem build). Evidência: `src/pages/Dashboard.tsx:26`; `src/features/service-orders/index.ts:23-27`; `src/features/service-orders/lib/ServiceOrderPdf.ts:2`
- **Escopo — fazer:**
  1. Remover os geradores de PDF de `src/features/service-orders/index.ts` (como já feito em `mockup/index.ts`) e, nas telas que geram PDF, importar com import() dentro do clique. Ajustar `src/test/barrel-exports.test.ts`.
- **Escopo — NÃO fazer:** Não mudar o conteúdo dos PDFs.
- **Arquivos/objetos esperados:** `src/features/service-orders/index.ts`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/test/barrel-exports.test.ts`
- **Checklist de conclusão:**
  - [ ] `grep -cE 'lib/(ServiceOrderPdf|ServiceOrderBatchPdf|ClientSummaryPdf)' src/features/service-orders/index.ts` → 0
  - [ ] Depois do build, a aba Rede de / não baixa nenhum arquivo que contenha jsPDF
  - [ ] Em /mockup/service-orders, gerar o PDF de uma OS ainda baixa o arquivo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-11 → resolvido (E167)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E168 — Título da aba e ícones do celular corretos

- **Rastreio:** AF-65, AF-67
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E165, E166
- **Objetivo de negócio:** acabar com isto: com várias OS abertas, a aba fica com texto longo e repetido.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-65 (`auditoria-front-2026-12-26.md`): Cada tela já tem seu título. Falta a OS aberta: o nome do sistema é somado duas vezes ("OS-123 · Promo Design · Promo Design"). Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:91` com `src/hooks/use-page-title.ts:12`; restante em `src/components/AppLayout.tsx:110` · AF-67 (`auditoria-front-2026-12-26.md`): O ícone da Apple existe, mas aponta para o PNG de 512 px, que tem muita margem vazia. Evidência: index.html:9; `public/manifest.json` (icons e `theme_color`); public/ não tem apple-touch-icon.png
- **Escopo — fazer:**
  1. (AF-65) Em `ServiceOrder.tsx:91`, passar só numeroDaOs para usePageTitle.
  2. (AF-67) Gerar de favicon.png, sem a margem, apple-touch-icon.png (180x180, fundo cheio), icon-192.png e icon-512.png; atualizar index.html e `manifest.json`, com `theme_color` e `background_color` #0e0e11.
- **Escopo — NÃO fazer:** Não mudar o hook. Não redesenhar a marca.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrder.tsx`, `public/apple-touch-icon.png` (novo), `public/icon-192.png` (novo), `public/icon-512.png` (novo), `public/manifest.json`, `index.html`
- **Checklist de conclusão:**
  - [ ] `grep -c 'numeroDaOs} · Promo Design' src/features/service-orders/pages/ServiceOrder.tsx` → 0
  - [ ] Ao abrir uma OS, document.title contém 'Promo Design' 1 vez
  - [ ] file `public/apple-touch-icon.png` → 180 x 180; file `public/icon-192.png` → 192 x 192
  - [ ] jq '.icons|length' `public/manifest.json` → 2 ou mais, com 192x192 e 512x512
  - [ ] O painel Aplicativo do Chrome não acusa erro de ícone no manifesto
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-65, AF-67 → resolvido (E168)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E169 — Verificar a onda 9 em produção

- **Rastreio:** IDs de E152–E168
- **Onda / ordem:** onda 9 · depois de E152–E168 · paralelizável com nenhuma
- **Objetivo de negócio:** achar a tela, ler e tocar funciona no celular, no teclado e no leitor de tela.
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
  - [ ] E152–E168: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
