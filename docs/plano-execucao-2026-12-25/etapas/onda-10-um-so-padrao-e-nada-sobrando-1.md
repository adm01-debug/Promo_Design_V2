# Onda 10: Um só padrão e nada sobrando (parte 1 de 2) — E170–E180

Objetivo: a mesma coisa tem a mesma cara em todas as telas e o que morreu sai do sistema. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E176 & E177 & E178 & E179 & E180 & E181 & E182 & E183 & E184 & E186 & E187 & E188
  E026 --> E171
  E027 --> E175
  E036 --> E174
  E037 --> E170
  E137 --> E189
  E170 --> E171
  E171 --> E172
  E172 --> E173
  E182 --> E185
  subgraph fim [todas as etapas da onda]
    E190
  end
```

### E170 — Usar os mesmos controles de aparência e posição nos dois editores

- **Rastreio:** DS-K99
- **Onda / ordem:** onda 10 · depois de E037 · paralelizável com E174–E177
- **Objetivo de negócio:** acabar com isto: ajuste feito em um editor não chega ao outro.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-K99 (`AUDITORIA.md` §6): O PLANO-150 marca 'feito', mas só a lista de modos de mistura foi unificada. Aparência, Superfície e Posição continuam em dois arquivos (908 e 637 linhas) e já divergiram: o do editor de vistas perdeu os rótulos Opacidade e Sombra. Evidência: `src/features/mockup/components/EditorRightPanel.tsx:551-730` x `src/features/mockup/components/MockupRightPanel.tsx:330-490`
- **Escopo — fazer:**
  1. Criar `src/features/mockup/components/LogoAdjustPanel.tsx` com as seções Aparência (mistura, opacidade, sombra), Superfície e Posição (escala, rotação), recebendo valores e funções por props, com rótulo visível em todos. Usar nos dois painéis. Se a PR-01 for aprovada, este é o primeiro passo dela.
- **Escopo — NÃO fazer:** Não mudar valores, limites nem o que é gravado.
- **Arquivos/objetos esperados:** `src/features/mockup/components/LogoAdjustPanel.tsx` (novo), `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -l 'LogoAdjustPanel' src/features/mockup/components | wc -l` devolve 3
  - [ ] `rg -c 'Opacidade do logo' src/features/mockup/components` acha só `LogoAdjustPanel.tsx` (hoje 2 arquivos)
  - [ ] `npx vitest run src/features/mockup/components/EditorRightPanel.test.tsx` passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-K99 → resolvido (E170)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E171 — Gravar os dois editores no mesmo formato

- **Rastreio:** PR-01
- **Onda / ordem:** onda 10 · depois de E026, E170 · paralelizável com E174, E176–E178
- **Objetivo de negócio:** acabar com isto: cada correção é feita duas vezes, e a arte salva num editor não abre no outro.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D01
- **Contexto mínimo:** PR-01 (`PLANO-150.md`, propostas): Mockup Studio e Editor Multivistas seguem separados, com formatos de gravação diferentes (placement x placements), quadros diferentes (500 x 800) e dois painéis. É a causa de EX-05, FE-06, FE-07 e FE-08. Evidência: `src/App.tsx` (rotas /mockup/new e /mockup/editor); `src/features/mockup/hooks/use-mockup-editor.ts:524` x `src/features/mockup/pages/MockupEditor.tsx:514`
- **Escopo — fazer:**
  1. Definir em `src/features/mockup/lib/mockup-composition.ts` o formato v2 (quadro 800, placements por face, área em % por face, contexto do produto). O Studio passa a gravar v2 com uma face; leitor aceita os três formatos antigos sem regravar em massa.
- **Escopo — NÃO fazer:** Não rodar migração em massa nos rascunhos.
- **Arquivos/objetos esperados:** `src/features/mockup/lib/mockup-composition.ts` (novo), `src/features/mockup/hooks/use-mockup-editor.ts`, `src/features/mockup/pages/MockupEditor.tsx`
- **Checklist de conclusão:**
  - [ ] Teste: normalizarMontagem devolve o mesmo resultado visual (±1%) para um rascunho antigo do Studio, um do Editor e um v2
  - [ ] `npx vitest run src/features/mockup` passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E172 — Editar várias faces dentro do Mockup Studio

- **Rastreio:** PR-01
- **Onda / ordem:** onda 10 · depois de E171 · paralelizável com E174–E176, E178
- **Objetivo de negócio:** acabar com isto: cada correção é feita duas vezes, e a arte salva num editor não abre no outro.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D01
- **Contexto mínimo:** PR-01 (`PLANO-150.md`, propostas): Mockup Studio e Editor Multivistas seguem separados, com formatos de gravação diferentes (placement x placements), quadros diferentes (500 x 800) e dois painéis. É a causa de EX-05, FE-06, FE-07 e FE-08. Evidência: `src/App.tsx` (rotas /mockup/new e /mockup/editor); `src/features/mockup/hooks/use-mockup-editor.ts:524` x `src/features/mockup/pages/MockupEditor.tsx:514`
- **Escopo — fazer:**
  1. Levar ao Studio o trilho de faces, a aprovação por vista e o botão Enviar para aprovação, usando os componentes que já existem (EditorViewThumbnails, EditorTopBar).
- **Escopo — NÃO fazer:** Não remover recurso do Studio.
- **Arquivos/objetos esperados:** `src/features/mockup/pages/MockupNew.tsx`, `src/features/mockup/components/MockupCanvas.tsx`, `src/features/mockup/components/MockupTopBar.tsx`
- **Checklist de conclusão:**
  - [ ] Na tela: em /mockup/new, etapa Canvas, dá para trocar entre 4 faces e gerar o link do cliente
  - [ ] Teste: gerar link pelo Studio chama mockup-approval com o id do rascunho aberto
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E173 — Levar /mockup/editor para o editor único

- **Rastreio:** PR-01
- **Onda / ordem:** onda 10 · depois de E172 · paralelizável com E175–E178
- **Objetivo de negócio:** acabar com isto: cada correção é feita duas vezes, e a arte salva num editor não abre no outro.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D01
- **Contexto mínimo:** PR-01 (`PLANO-150.md`, propostas): Mockup Studio e Editor Multivistas seguem separados, com formatos de gravação diferentes (placement x placements), quadros diferentes (500 x 800) e dois painéis. É a causa de EX-05, FE-06, FE-07 e FE-08. Evidência: `src/App.tsx` (rotas /mockup/new e /mockup/editor); `src/features/mockup/hooks/use-mockup-editor.ts:524` x `src/features/mockup/pages/MockupEditor.tsx:514`
- **Escopo — fazer:**
  1. Redirecionar /mockup/editor?id= e ?product= para o Studio com os mesmos dados; ajustar a Fila de integração e o botão Editor Multivistas; retirar a tela antiga só depois de os redirecionamentos passarem.
- **Escopo — NÃO fazer:** Não quebrar links antigos.
- **Arquivos/objetos esperados:** `src/App.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/integrations/components/IntegrationQueueTable.tsx`
- **Checklist de conclusão:**
  - [ ] Teste: /mockup/editor?id=X termina em /mockup/new?draft=X
  - [ ] `rg -n '/mockup/editor' src --glob '!**/*.test.*'` só acha o redirecionamento
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-01 → resolvido (E173)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E174 — Juntar Rascunhos e Histórico em uma tela

- **Rastreio:** PR-02
- **Onda / ordem:** onda 10 · depois de E036 · paralelizável com E170–E172, E175
- **Objetivo de negócio:** acabar com isto: menu maior e dúvida sobre onde está o trabalho.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D27
- **Contexto mínimo:** PR-02 (`PLANO-150.md`, propostas): As duas telas leem a mesma lista e abrem o mesmo endereço; o Histórico só não tem as ações de modelo e arquivar. Evidência: `src/features/mockup/pages/MockupDrafts.tsx:30` e `src/features/mockup/pages/MockupHistory.tsx:24` (mesmo useMockupDrafts, sem filtro próprio)
- **Escopo — fazer:**
  1. Em MockupDrafts, usar a busca do Histórico (nome, produto e SKU, guardada no endereço). Redirecionar /mockup/history para /mockup/drafts e tirar o item do menu, da paleta de comandos e da trilha.
- **Escopo — NÃO fazer:** Não perder as ações de modelo e arquivar.
- **Arquivos/objetos esperados:** `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/mockup/pages/MockupHistory.tsx`, `src/App.tsx`, `src/components/nav-items.ts`, `e2e/layout-larguras.spec.ts`
- **Checklist de conclusão:**
  - [ ] Teste: /mockup/history termina em /mockup/drafts mantendo ?q=
  - [ ] `grep -c '"/mockup/history"' src/components/nav-items.ts` devolve 0
  - [ ] Teste: buscar pelo SKU acha o rascunho
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-02 → resolvido (E174)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E175 — Abrir o mockup no celular em modo de conferência

- **Rastreio:** PR-03
- **Onda / ordem:** onda 10 · depois de E027 · paralelizável com E170, E172–E174
- **Objetivo de negócio:** acabar com isto: vendedor na rua pode mover a logo sem querer ao conferir a arte.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D28
- **Contexto mínimo:** PR-03 (`PLANO-150.md`, propostas): Não existe modo de leitura: no celular a pessoa cai no editor completo, com barra de ferramentas e painel sobreposto. Evidência: `src/features/mockup/pages/MockupEditor.tsx:175-180` e :970-995 (só esconde o painel e troca o trilho por botões)
- **Escopo — fazer:**
  1. Com largura de celular e rascunho aberto por id, mostrar MockupPreview (componente do EX-05) com seletor de faces, produto, SKU, botão Enviar para aprovação e 'Editar mesmo assim'. Sem autosave nesse modo.
- **Escopo — NÃO fazer:** Não retirar a edição no celular.
- **Arquivos/objetos esperados:** `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/components/MockupPreview.tsx` (novo), `src/features/mockup/components/MockupMobileReview.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste com useIsMobile true: não há [aria-label='Redimensionar logo'] nem barra 'Ferramentas de edição' na tela, e 30 s de relógio falso geram 0 gravações
  - [ ] 'Editar mesmo assim' mostra o editor completo
  - [ ] Em 375 px, scrollWidth da página é igual a clientWidth
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-03 → resolvido (E175)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E176 — Mesmo cartão de produto, com o nome inteiro visível, no Studio, Magic Up e Vídeo

- **Rastreio:** DS-K86, P150-E146
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E170–E173
- **Objetivo de negócio:** acabar com isto: o mesmo produto aparece de um jeito em cada módulo, e cada ajuste precisa ser feito 4 vezes.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-K86 (`AUDITORIA.md` §6): O PLANO-150 marca 'feito', mas há 4 cópias do cartão em grade, com fundo, altura e título diferentes, e nenhuma é um componente comum. Evidência: `src/features/mockup/components/MockupProductStep.tsx:87-120`; `src/features/magic-up/components/MagicUpProductPickerModal.tsx:94-112`. · P150-E146 (`PLANO-150.md`): Falta `title` no nome do produto do Photodump e na janela de escolher produto (pedidos no plano) e no produto escolhido em Gerar Imagem. Evidência: `src/features/video/pages/VideoPhotodump.tsx:253` e :256; `src/features/magic-up/components/MagicUpProductPickerModal.tsx:113`.
- **Escopo — fazer:**
  1. (DS-K86) Criar `src/components/ProductCard.tsx` (props product, selected, onSelect, badge): foto quadrada em bg-muted, nome em até 2 linhas, SKU, seleção com border-primary e aria-pressed, foto reserva em erro. Substituir as 4 cópias.
  2. (P150-E146) Acrescentar `title` com o nome (e o SKU onde é cortado) nas 4 posições; no MotionPresetPicker, `title={`${preset.label}: ${preset.description}`}`.
- **Escopo — NÃO fazer:** Não mudar a lista em linha do ProductPicker da OS nem o fluxo ao escolher. Não mudar o número de linhas.
- **Arquivos/objetos esperados:** `src/components/ProductCard.tsx` (novo), `src/features/mockup/components/MockupProductStep.tsx`, `src/features/magic-up/components/MagicUpProductPickerModal.tsx`, `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/VideoPhotodump.tsx`, `src/features/magic-up/components/MagicUpLeftPanel.tsx`, `src/features/video/components/MotionPresetPicker.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -l 'components/ProductCard' src/features | wc -l` devolve 4
  - [ ] Teste `src/components/__tests__/ProductCard.test.tsx`: selecionado tem aria-pressed true e o nome acessível inclui nome e SKU
  - [ ] `rg -c 'getProductImageUrl' src/features/video/pages/VideoNew.tsx src/features/mockup/components/MockupProductStep.tsx` não acha mais o uso dentro da grade de produtos
  - [ ] `grep -c 'title={product.name}' src/features/video/pages/VideoPhotodump.tsx src/features/magic-up/components/MagicUpProductPickerModal.tsx` → 1 em cada
  - [ ] `grep -c 'title={selectedProduct.name}' src/features/magic-up/components/MagicUpLeftPanel.tsx` → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-K86, P150-E146 → resolvido (E176)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E177 — Ter um único indicador de passos

- **Rastreio:** DS-K97
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E170, E171, E173, E179
- **Objetivo de negócio:** ajuste no indicador de passos é feito uma vez só.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-K97 (`AUDITORIA.md` §6): O visual já é o mesmo, mas são duas cópias do código, com ícone separador diferente (seta girada x seta). Evidência: `src/features/mockup/components/MockupTopBar.tsx:57-82`; `src/features/video/pages/VideoNew.tsx:383-407`
- **Escopo — fazer:**
  1. Criar `src/components/StepIndicator.tsx` (passos com id, rótulo, bloqueado, motivo; passo atual; onChange) com ChevronRight e usar nas duas telas.
- **Escopo — NÃO fazer:** Não mudar nomes nem ordem dos passos.
- **Arquivos/objetos esperados:** `src/components/StepIndicator.tsx` (novo), `src/features/mockup/components/MockupTopBar.tsx`, `src/features/video/pages/VideoNew.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -l 'components/StepIndicator' src/features | wc -l` devolve 2
  - [ ] `rg -c 'aria-current=\{step === s' src/features` não acha nada (hoje 2 arquivos)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-K97 → resolvido (E177)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E178 — Blocos, títulos e largura iguais em OS, Configurações, Dashboard e Catálogo

- **Rastreio:** DS-K82, P150-E068, P150-E050
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E171–E173, E179
- **Objetivo de negócio:** acabar com isto: mudar o visual dos cartões exige editar dezenas de arquivos.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-K82 (`AUDITORIA.md` §6): Os cartões de número foram unificados em `src/components/StatCard.tsx`; restam 51 ocorrências de borda e fundo escritos à mão em src. Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:662` (7 blocos) · `src/pages/Settings.tsx:408` (5 blocos). · P150-E068 (`PLANO-150.md`): Existem 8 <h1 em vez de 7 (sobra o do guia da marca) e em Configurações o título fica na esquerda enquanto o conteúdo é centralizado em 672 px. Evidência: `src/pages/Settings.tsx:402-407` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:107`. · P150-E050 (`PLANO-150.md`): 2 em Configurações (12 px, maiúsculas), 1 no Novo Vídeo e 3 em cartões; a meta era 2 exceções. Evidência: `src/pages/Settings.tsx:455` e :479; `src/features/video/pages/VideoNew.tsx:793`; `src/features/mockup/components/MockupAreaStep.tsx:134`
- **Escopo — fazer:**
  1. (DS-K82) Trocar os blocos à mão desses 5 arquivos por Card/CardContent, mantendo respiro e títulos. As outras telas seguem o mesmo molde depois.
  2. (P150-E068) Usar PageContainer (leitura em Configurações e guia da marca; largo na lista e no painel de OS) e PageTitle no guia da marca.
  3. (P150-E050) Settings: text-section font-semibold, sem maiúsculas. Títulos de cartão: text-body font-semibold (VideoNew, VideoHistory, MockupHistory, MockupAreaStep).
- **Escopo — NÃO fazer:** Não mudar textos, ordem dos blocos nem regras. Não tirar o topo fixo da lista de OS no computador. Não mudar a ordem dos títulos.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/pages/Settings.tsx`, `src/features/dashboard/components/DashboardWidgets.tsx`, `src/features/catalog/components/CatalogAnalytics.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/VideoHistory.tsx`, e mais 2 citados no escopo
- **Checklist de conclusão:**
  - [ ] `rg -o 'bg-card rounded-(xl|lg) border border-border|rounded-(xl|lg) border( border-border)? bg-card' src/features/service-orders src/features/catalog src/features/dashboard src/pages/Settings.tsx --no-filename | wc -l` → 0
  - [ ] Na mesma tela em 1366 px, a altura de cada bloco muda no máximo 8 px
  - [ ] `rg -o '<h1\b' src -g '!**/*.test.*' -g '!**/__tests__/**' --no-filename | wc -l` → 7
  - [ ] `rg --files-without-match 'PageContainer' src/pages/Settings.tsx src/features/service-orders/pages/ServiceOrderList.tsx src/features/service-orders/pages/ServiceOrderDashboard.tsx src/features/dam/pages/BrandGuidelinesPage.tsx | wc -l` → 0
  - [ ] A 1920 px, x do título = x do primeiro bloco em /settings
  - [ ] `rg -o '<h[23]\b[^\n]*\btext-(xs|sm|base|lg|xl|2xl|3xl|4xl)\b' src -g '*.tsx' | wc -l` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-K82, P150-E068, P150-E050 → resolvido (E178)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E179 — Aumentar para 14 px o texto dos cartões do Magic Up

- **Rastreio:** DS-T7, DS-T28
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E177, E178, E180, E181
- **Objetivo de negócio:** acabar com isto: texto pequeno para ler e escolher prompt.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-T7 (`AUDITORIA.md` §6): O plano diz 'feito: corpo em text-sm', mas o código usa `text-xs` nos 3 lugares. Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:598`; `src/features/magic-up/pages/MagicUpFavorites.tsx:175`. · DS-T28 (`AUDITORIA.md` §6): Os cartões de histórico, favoritos e fila usam `text-xs` puro. Coberto pelo passo de DS-T7. Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:598`; `src/features/magic-up/pages/MagicUpFavorites.tsx:175`.
- **Escopo — fazer:**
  1. Trocar `text-xs text-muted-foreground` por `text-sm text-muted-foreground` nos parágrafos de prompt das 3 telas (o `text-sm` já traz entrelinha de 20 px). Na fila (MagicUpJobs:231) e nos cartões de Estilos (MagicUpStyles:262), manter 12 px com `leading-[18px]` ou mais. Resolve também DS-T28.
- **Escopo — NÃO fazer:** Não mudar o número de linhas mostradas.
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/magic-up/pages/MagicUpJobs.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -cE 'text-xs text-muted-foreground.*line-clamp' src/features/magic-up/pages/MagicUpHistory.tsx src/features/magic-up/pages/MagicUpFavorites.tsx src/features/magic-up/pages/MagicUpPrompts.tsx` → 0 nos três
  - [ ] `grep -c 'leading-.*line-clamp-2.*job.prompt' src/features/magic-up/pages/MagicUpJobs.tsx` → 1
  - [ ] Em /magicup/history a 1366 px o `font-size` calculado do prompt é 14px
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-T7, DS-T28 → resolvido (E179)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E180 — Usar um fundo neutro ao passar o mouse

- **Rastreio:** PR-32
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E179, E181–E183
- **Objetivo de negócio:** acabar com isto: o rosa forte chama mais atenção que a ação principal.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D47
- **Contexto mínimo:** PR-32 (`PLANO-150.md`, propostas): Não feito: hover:bg-accent usa a cor rosa da marca (330 80% 60%) em botões de contorno, fantasmas e itens de lista. Evidência: `src/components/ui/button.tsx:15` e :17; `src/index.css:30`
- **Escopo — fazer:**
  1. Criar --hover e --hover-foreground nos dois temas (base: --muted) e a cor hover no Tailwind; trocar hover:bg-accent, focus:bg-accent, data-[state=open]:bg-accent e o texto correspondente nos componentes de ui e nas telas. Incluir o par no teste de contraste.
- **Escopo — NÃO fazer:** Não mudar --accent, usado em favorito e gráficos.
- **Arquivos/objetos esperados:** `src/index.css`, `tailwind.config.ts`, `src/components/ui/*` (⚠️ confirmar o arquivo), `src/test/contraste-tokens.test.ts`
- **Checklist de conclusão:**
  - [ ] `rg -c 'hover:bg-accent\b|focus:bg-accent\b' src/components/ui` → nenhuma linha
  - [ ] `vitest run src/test/contraste-tokens.test.ts` passa com o par hover/hover-foreground nos dois temas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-32 → resolvido (E180)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
