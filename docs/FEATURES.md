# Checklist de Funcionalidades por Módulo

Mapa de referência das features do app Promo Design — rota exata e arquivo principal de implementação. Útil para onboarding, QA e localização rápida de código.

**Legenda de status:** ✅ Implementado · 🟡 Parcial · 🔴 Pendente (⬜) · 🔵 Refinar

**Como ler a coluna "Rota":**

- Caminho iniciado por `/` (ex.: `/mockup/editor`) → rota navegável definida em `src/App.tsx`. Cole após o domínio para abrir.
- `:param` (ex.: `/clients/:clientId/brand`) → segmento dinâmico; substituir pelo ID real.
- `(global)` → componente montado em todas as rotas (sidebar, command palette, notificações).
- `(componente)` / `(hook)` / `(lib)` / `(drawer)` / `(backend)` → não tem rota própria; é importado por outras telas. O tipo entre parênteses indica a categoria do artefato.
- `*(planejado)*` → rota proposta no backlog, ainda não registrada em `App.tsx`.

**Como ler a coluna "Arquivo principal":**

- Caminho relativo à raiz do repositório (ex.: `src/features/mockup/pages/MockupEditor.tsx`) → ponto de entrada do feature. Comece a leitura por aí.
- Pastas terminadas em `/` (ex.: `src/features/video/components/animations/`) → conjunto de arquivos irmãos; abra o `index.ts` para ver os exports.
- `*(planejado)*` ou `*(parcial via …)*` → arquivo ainda não criado, ou implementação parcial referenciando o arquivo onde mora hoje.
- Convenções de pasta: `pages/` = telas com rota, `components/` = UI reutilizável, `hooks/` = lógica de estado, `lib/` = utilitários puros (PDF, parsers), `supabase/functions/` = edge functions backend.

---

## 1. Dashboard & Navegação

| Funcionalidade                    | Rota                   | Arquivo principal                                         | Status | Observação                                                                               |
| --------------------------------- | ---------------------- | --------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------- |
| Dashboard principal               | `/`                    | `src/pages/Dashboard.tsx`                                 | ✅     | —                                                                                        |
| Sidebar colapsável                | (global)               | `src/components/AppSidebar.tsx`                           | ✅     | —                                                                                        |
| Command Palette (⌘K)              | (global)               | `src/components/CommandPalette.tsx`                       | ✅     | —                                                                                        |
| Notificações (polling 15s)        | (global)               | `src/components/NotificationPanel.tsx`                    | ✅     | —                                                                                        |
| Onboarding tour                   | (global)               | `src/components/OnboardingTour.tsx`                       | ✅     | —                                                                                        |
| Atalhos de teclado                | (global)               | `src/components/KeyboardShortcutsDialog.tsx`              | ✅     | —                                                                                        |
| Dashboard analytics avançado      | `/dashboard/analytics` | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx` | ✅     | Implementado: custo, chamadas, tokens, dias ativos e top models.                         |
| Widgets customizáveis (config UI) | `/dashboard/widgets`   | `src/pages/DashboardWidgetsPage.tsx`                      | ✅     | Implementado: mostrar/ocultar, reordenar e reset; ordem persistida em `useWidgetLayout`. |

## 2. Autenticação & Organização

| Funcionalidade              | Rota              | Arquivo principal                                      | Status |
| --------------------------- | ----------------- | ------------------------------------------------------ | ------ |
| Login / signup / OAuth      | `/auth`           | `src/pages/Auth.tsx`                                   | ✅     |
| Reset de senha              | `/reset-password` | `src/pages/ResetPassword.tsx`                          | ✅     |
| Rota protegida              | (wrapper)         | `src/components/ProtectedRoute.tsx`                    | ✅     |
| Organizações + membros      | `/organization`   | `src/features/organization/pages/OrganizationPage.tsx` | ✅     |
| Configurações + diagnóstico | `/settings`       | `src/pages/Settings.tsx`                               | ✅     |
| Audit log                   | `/audit`          | `src/features/audit/pages/AuditLogPage.tsx`            | ✅     |

## 3. Mockup Studio

| Funcionalidade                      | Rota                     | Arquivo principal                                  | Status | Observação                                                                                      |
| ----------------------------------- | ------------------------ | -------------------------------------------------- | ------ | ----------------------------------------------------------------------------------------------- |
| Novo mockup (3 steps)               | `/mockup/new`            | `src/features/mockup/pages/MockupNew.tsx`          | ✅     | —                                                                                               |
| Drafts salvos                       | `/mockup/drafts`         | `src/features/mockup/pages/MockupDrafts.tsx`       | ✅     | —                                                                                               |
| Histórico                           | `/mockup/history`        | `src/features/mockup/pages/MockupHistory.tsx`      | ✅     | —                                                                                               |
| Editor multi-view                   | `/mockup/editor`         | `src/features/mockup/pages/MockupEditor.tsx`       | ✅     | —                                                                                               |
| Canvas + mesh warp                  | (componente)             | `src/features/mockup/components/MockupCanvas.tsx`  | ✅     | —                                                                                               |
| Hook editor (state, AI, draft)      | (hook)                   | `src/features/mockup/hooks/use-mockup-editor.ts`   | ✅     | —                                                                                               |
| Templates de mockup salvos          | `/mockup/templates`      | `src/features/mockup/pages/MockupTemplates.tsx`    | ✅     | CRUD sobre `mockup_drafts` (flag `is_template` em `editor_state.meta`); usar, clonar e excluir. |
| Comparador de versões               | `/mockup/compare`        | `src/features/mockup/pages/MockupCompare.tsx`      | ✅     | Seleção A/B de rascunhos, preview lado a lado e tabela de diff de configurações.                |
| Aprovação de cliente (link público) | `/mockup/approve/:token` | `src/features/mockup/pages/ClientApprovalPage.tsx` | ✅     | `approval_tokens` + edge `mockup-approval` + página sem auth (PR #69).                          |

## 4. Service Orders

| Funcionalidade   | Rota                        | Arquivo principal                                                 | Status |
| ---------------- | --------------------------- | ----------------------------------------------------------------- | ------ |
| Criar/editar OS  | `/mockup/service-order`     | `src/features/service-orders/pages/ServiceOrder.tsx`              | ✅     |
| Lista de OS      | `/mockup/service-orders`    | `src/features/service-orders/pages/ServiceOrderList.tsx`          | ✅     |
| Dashboard OS     | `/mockup/service-dashboard` | `src/features/service-orders/pages/ServiceOrderDashboard.tsx`     | ✅     |
| PDF individual   | (lib)                       | `src/features/service-orders/lib/ServiceOrderPdf.ts`              | ✅     |
| PDF em lote      | (lib)                       | `src/features/service-orders/lib/ServiceOrderBatchPdf.ts`         | ✅     |
| Realtime updates | (hook)                      | `src/features/service-orders/hooks/use-service-order-realtime.ts` | ✅     |

## 5. Catálogo & Clientes

| Funcionalidade                   | Rota                               | Arquivo principal                                      | Status | Observação                                                                                       |
| -------------------------------- | ---------------------------------- | ------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------ |
| Catálogo de produtos             | `/catalog`                         | `src/features/catalog/pages/CatalogPage.tsx`           | ✅     | CRUD, filtros por categoria, ativar/inativar e placeholder progressivo (LQIP) nos cards.         |
| Clientes                         | `/clients`                         | `src/features/clients/pages/ClientsPage.tsx`           | ✅     | Cadastro e vínculo de assets/OS por organização.                                                 |
| Brand Guidelines por cliente     | `/clients/:clientId/brand`         | `src/features/dam/pages/BrandGuidelinesPage.tsx`       | ✅     | Edição do guia de marca do cliente (cores, fontes, restrições).                                  |
| Brand Guidelines — versionamento | `/clients/:clientId/brand/history` | `src/features/dam/pages/BrandHistoryPage.tsx`          | ✅     | Histórico em `brand_guidelines_history` (snapshot + trigger + RLS), diff A/B e restaurar versão. |
| Brand Guidelines — share público | `/brand/public/:token`             | `src/features/dam/pages/BrandSharePublicPage.tsx`      | ✅     | Link temporário público via `brand_share_tokens` + edge `brand-share` (PR #72).                  |
| Integrações                      | `/integrations`                    | `src/features/integrations/pages/IntegrationsPage.tsx` | ✅     | Fila de integrações, reprocessamento e diagnóstico de webhooks por organização.                  |

## 6. DAM (Digital Asset Management)

| Funcionalidade                   | Rota               | Arquivo principal                                                                                    | Status | Observação                                                                                                                                                                                                                                                         |
| -------------------------------- | ------------------ | ---------------------------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Biblioteca de assets             | `/dam`             | `src/features/dam/pages/DamLibraryPage.tsx`                                                          | ✅     | —                                                                                                                                                                                                                                                                  |
| Preview rápido                   | `/dam/preview`     | `src/features/dam/pages/DamPreviewPage.tsx`                                                          | ✅     | —                                                                                                                                                                                                                                                                  |
| Detalhe + audit trail            | (drawer)           | `src/features/dam/components/AssetDetailDrawer.tsx`                                                  | ✅     | —                                                                                                                                                                                                                                                                  |
| Versionamento                    | (componente)       | `src/features/dam/components/AssetVersionHistory.tsx`                                                | ✅     | —                                                                                                                                                                                                                                                                  |
| Upload com tags                  | (componente)       | `src/features/dam/components/AssetUploadDialog.tsx`                                                  | ✅     | —                                                                                                                                                                                                                                                                  |
| Coleções/Pastas                  | `/dam/collections` | `src/features/dam/pages/DamCollectionsPage.tsx`                                                      | ✅     | `dam_collections` hierárquica + `dam_collection_assets`, RLS por organização e RPC `count_collection_assets` (PR #70).                                                                                                                                             |
| Lixeira (assets arquivados)      | `/dam/trash`       | `src/features/dam/pages/DamTrashPage.tsx`                                                            | ✅     | View dedicada: busca, seleção em lote, restaurar em lote (`restoreMany`) e exclusão definitiva (`purgeMany` remove arquivos do storage e as linhas).                                                                                                               |
| Busca avançada (saved searches)  | `/dam`             | `src/features/dam/components/SavedSearchesMenu.tsx` + `src/features/dam/hooks/use-saved-searches.ts` | ✅     | Filtros nomeados, fixáveis e reaplicáveis em 1 clique; persistidos por usuário/organização na tabela `dam_saved_searches`.                                                                                                                                         |
| Prévia rápida (quick preview)    | `/dam`             | `src/features/dam/components/QuickPreviewPanel.tsx` + `src/features/dam/hooks/use-quick-preview.ts`  | ✅     | Painel lateral sticky com thumbnail ampliado, metadados, versão e ações; hover (debounce 150ms) ou clique para fixar. Estado persistido em `localStorage`.                                                                                                         |
| Busca por OCR (texto em imagens) | `/dam`             | `supabase/functions/asset-ocr/index.ts` + `src/features/dam/hooks/use-asset-upload.ts`               | ✅     | Extrai texto de imagens no upload via Lovable AI (Gemini 3 Flash). Busca em `/dam` e `AssetPicker` encontra pelo conteúdo interno; cards/lista mostram badge "OCR". Reprocesso manual no drawer e ação "DAM: Indexar OCR de imagens pendentes" no Command Palette. |

## 7. Magic Up (AI)

| Funcionalidade               | Rota                 | Arquivo principal                                  | Status | Observação                                                                                                                                          |
| ---------------------------- | -------------------- | -------------------------------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Gerar variações              | `/magicup/generate`  | `src/features/magic-up/pages/MagicUpGenerate.tsx`  | ✅     | —                                                                                                                                                   |
| Galeria de prompts           | `/magicup/prompts`   | `src/features/magic-up/pages/MagicUpPrompts.tsx`   | ✅     | —                                                                                                                                                   |
| Histórico                    | `/magicup/history`   | `src/features/magic-up/pages/MagicUpHistory.tsx`   | ✅     | —                                                                                                                                                   |
| Edge function AI             | (backend)            | `supabase/functions/mockup-ai/index.ts`            | ✅     | —                                                                                                                                                   |
| Favoritos (galeria dedicada) | `/magicup/favorites` | `src/features/magic-up/pages/MagicUpFavorites.tsx` | ✅     | Galeria dedicada com busca, detalhe (`Eye`), favoritar/desfavoritar, remover e download/compartilhamento via `DownloadMenu`.                        |
| Batch jobs (status fila)     | `/magicup/jobs`      | `src/features/magic-up/pages/MagicUpJobs.tsx`      | ✅     | Fila `magic_up_jobs` + RPCs `enqueue/cancel` + edge `magic-up-jobs`; botão "Gerar lote" no gerador e polling de status.                             |
| Estilos/presets gerenciáveis | `/magicup/styles`    | `src/features/magic-up/pages/MagicUpStyles.tsx`    | ✅     | CRUD por organização em `magic_up_styles` (RLS + UNIQUE org/slug); edge `magic-up-jobs` aceita slug custom; gerador e painel mesclam presets custom |

## 8. Video Studio

| Funcionalidade       | Rota                 | Arquivo principal                               | Status | Observação                                                                          |
| -------------------- | -------------------- | ----------------------------------------------- | ------ | ----------------------------------------------------------------------------------- |
| Novo vídeo (wizard)  | `/video/new`         | `src/features/video/pages/VideoNew.tsx`         | ✅     | —                                                                                   |
| Moodboard            | `/video/moodboard`   | `src/features/video/pages/VideoMoodboard.tsx`   | ✅     | —                                                                                   |
| Photodump            | `/video/photodump`   | `src/features/video/pages/VideoPhotodump.tsx`   | ✅     | —                                                                                   |
| Inspiração / Galeria | `/video/inspiration` | `src/features/video/pages/VideoInspiration.tsx` | ✅     | `/video/gallery` é alias e redireciona para cá (`<Navigate replace>` em `App.tsx`). |
| Cinema Mode (LUTs)   | `/video/cinema`      | `src/features/video/pages/VideoCinema.tsx`      | ✅     | —                                                                                   |
| Character Studio     | `/video/characters`  | `src/features/video/pages/CharacterStudio.tsx`  | ✅     | —                                                                                   |
| Histórico            | `/video/history`     | `src/features/video/pages/VideoHistory.tsx`     | ✅     | —                                                                                   |
| Animações modulares  | (pasta)              | `src/features/video/components/animations/`     | ✅     | —                                                                                   |

## 9. Outros

| Funcionalidade  | Rota                | Arquivo principal                                                                | Status | Observação                                                                      |
| --------------- | ------------------- | -------------------------------------------------------------------------------- | ------ | ------------------------------------------------------------------------------- |
| Templates       | `/mockup/templates` | `src/features/mockup/pages/MockupTemplates.tsx`                                  | ✅     | `/templates` é alias e redireciona para cá (`<Navigate replace>` em `App.tsx`). |
| Editor genérico | `/editor`           | `src/features/mockup/pages/MockupEditor.tsx` (redireciona para `/mockup/editor`) | ✅     | —                                                                               |
| 404 animado     | `*`                 | `src/pages/NotFound.tsx`                                                         | ✅     | —                                                                               |

## 10. Backlog consolidado (rotas planejadas)

Tabela resumo de gaps funcionais. Prioridade sugerida do topo (alto impacto / desbloqueia fluxos) ao fim (refinamentos).

| #   | Funcionalidade                          | Rota proposta                      | Status | Esforço | Justificativa                                                                                                  |
| --- | --------------------------------------- | ---------------------------------- | ------ | ------- | -------------------------------------------------------------------------------------------------------------- |
| 1   | Coleções/Pastas no DAM                  | `/dam/collections`                 | ✅     | G       | Implementado: `dam_collections` hierárquica + assets, RLS por org e RPC `count_collection_assets` (PR #70).    |
| 2   | Aprovação de cliente (link público)     | `/mockup/approve/:token`           | ✅     | G       | Implementado: `approval_tokens`, edge pública e página sem auth (PR #69).                                      |
| 3   | Brand Guidelines — share público        | `/brand/public/:token`             | ✅     | G       | Link temporário público via `brand_share_tokens` + edge `brand-share` (PR #72).                                |
| 4   | Magic Up — Batch jobs                   | `/magicup/jobs`                    | ✅     | G       | Implementado: fila `magic_up_jobs` + RPCs + edge `magic-up-jobs`, página de fila, botão "Gerar lote".          |
| 5   | Templates de mockup salvos              | `/mockup/templates`                | ✅     | M       | Implementado: CRUD sobre `mockup_drafts`, salvar como template no Studio/Rascunhos, usar/clonar/excluir.       |
| 6   | Comparador de versões de mockup         | `/mockup/compare`                  | ✅     | M       | Implementado: A/B com preview lado a lado e diff de configurações.                                             |
| 7   | Brand Guidelines — versionamento        | `/clients/:clientId/brand/history` | ✅     | M       | Implementado: snapshot automático, diff A/B e restaurar.                                                       |
| 8   | Magic Up — estilos/presets gerenciáveis | `/magicup/styles`                  | ✅     | M       | Implementado: CRUD por org em `magic_up_styles`, edge aceita slug custom, gerador/painel/fila usam os presets. |
| 9   | Dashboard analytics avançado            | `/dashboard/analytics`             | ✅     | M       | Implementado: custo, chamadas, tokens, dias ativos, top models.                                                |
| 10  | Lixeira DAM                             | `/dam/trash`                       | ✅     | P       | Implementado: galeria com seleção e restauração em lote.                                                       |
| 11  | Magic Up — favoritos                    | `/magicup/favorites`               | ✅     | P       | Implementado: galeria dedicada com toggle/delete inline.                                                       |
| 12  | Widgets customizáveis (config UI)       | `/dashboard/widgets`               | ✅     | P       | Implementado: mostrar/ocultar, reordenar e reset (localStorage).                                               |

**Esforço:** P = até 1 dia · M = 2-4 dias · G = 5+ dias.
