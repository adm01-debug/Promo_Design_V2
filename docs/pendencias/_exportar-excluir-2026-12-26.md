# Exportar sai das telas e excluir vira arquivar — classificação (tarefa 211 / PM-E144)

> Regra do dono: guardar tudo, para sempre; nada de exportar, baixar ou copiar em massa. Baixar a
> própria arte para produção é o trabalho do setor e continua.
>
> Medido em `main` (26/12, `97eb41490`); itens 5 e 33 revistos a pedido do coordenador (26/12). Uma linha por linha citada na tarefa; "a" = arte ou prévia
> para produzir (fica), "b" = lista ou relatório com dado de cliente ou pedido (tira o botão, mantém a
> função), "c" = apagar registro (vira arquivar onde há coluna; senão tira o botão e a tabela é
> listada na coluna "Tabela sem arquivamento"), "d" = limpeza técnica de rascunho próprio (fica, com
> confirmação).

## Tabela única

| # | Arquivo:linha | O que é | Classe | O que muda nesta PR |
|---|---------------|---------|--------|---------------------|
| 1 | `src/features/audit/hooks/use-audit-alerts.ts:131` | `delete` em `audit_alert_rules` (regra da própria organização) | **c** | Vira arquivar por `is_active = false`. Regra inativa sai da lista; botão "Reativar" traz de volta. Função e arquivo ficam. |
| 2 | `src/features/audit/hooks/use-audit-export.ts:5` | Importa `buildAuditCsv`/`downloadCsv` para baixar o log de auditoria | **b** | Botão "Exportar" sai de `/audit`. Hook e arquivo ficam, sem uso na tela. |
| 3 | `src/features/audit/hooks/use-audit-export.ts:34` | `downloadCsv` do log de auditoria (até 5.000 eventos com usuário) | **b** | idem #2. |
| 4 | `src/features/audit/hooks/use-audit-export.ts:37` | Erro de "exportar a auditoria" | **b** | idem #2. |
| 5 | `src/features/audit/hooks/use-audit-views.ts:92` | `delete` em `audit_saved_views` (visão salva: nome + filtros do próprio usuário) | **d** | Preferência pessoal, não registro de trabalho: a remoção **fica**, por quem criou, com confirmação (`ConfirmDialog`, "Remover"). O log de auditoria não é tocado. |
| 6 | `src/features/audit/index.ts:18` | Barrel publica `buildAuditCsv`/`downloadCsv` | **b** | Fica: é o barrel público da feature (`docs/adr/0003-feature-folders.md`), não é tela. |
| 7 | `src/features/audit/lib/audit-csv.ts:33` | Função `downloadCsv` (baixa CSV) | **b** | Fica como função (regra: sem apagar a função). As telas que a chamavam (#2, #10-#17, #25-#28) deixam de chamá-la. |
| 8 | `src/features/catalog/hooks/use-catalog.ts:183` | `delete` em `catalog_products` | **c** | Tabela tem `active` (types.ts) e a tela já alterna Ativo/Inativo: produto sai da tela pela situação. Botão "Excluir" sai do cartão; função e arquivo ficam. |
| 9 | `src/features/catalog/hooks/use-catalog.ts:207` | `delete` em `product_categories` | **c** | Tabela sem arquivamento. Botão "Excluir categoria" sai do diálogo de categorias; as categorias continuam listadas por nome. |
| 10 | `src/features/clients/hooks/use-client-contacts.ts:114` | `delete` em `client_contacts` (contato do cliente) | **c** | Tabela sem arquivamento. Botão "Excluir contato" sai; contatos continuam listados com empresa, e-mail e telefone. |
| 11 | `src/features/clients/hooks/use-clients.ts:74` | `delete` em `clients` | **c** | Tabela tem `is_active`, mas a tela não tem nenhum controle de situação. Tirar só o botão deixaria o cliente impossível de desativar, então a tela ganha o alternador Ativo/Inativo (mesmo padrão do Catálogo) e o cliente desativado sai da lista. Função `deleteClient` fica. |
| 12 | `src/features/clients/pages/ClientsPage.tsx:205` | Erro de **"exportar os clientes"** mostrado ao **salvar** cliente | **b** | Bug: mensagem errada. Passa a "salvar o cliente". O botão "Exportar" sai da tela. |
| 13 | `src/features/dam/components/ExportMenu.tsx:28` | Importa `downloadCsv` (CSV de metadados) | **b** | `ExportMenu` (Preview de Assets) sai da tela inteiro: CSV baixa a lista de assets com cliente e a última opção era ZIP com todos os arquivos (cópia em massa). Arquivo fica. |
| 14 | `src/features/dam/components/ExportMenu.tsx:149` | Aviso "Nenhum asset para exportar" (CSV) | **b** | idem #13. |
| 15 | `src/features/dam/components/ExportMenu.tsx:162` | `downloadCsv("dam-…csv")` — lista de assets com coluna de cliente | **b** | idem #13. |
| 16 | `src/features/dam/components/ExportMenu.tsx:182` | Aviso "Nenhum asset para exportar" (ZIP) | **b** | idem #13. |
| 17 | `src/features/dam/components/ExportMenu.tsx:251` | Aviso "Nenhum asset para exportar" (ZIP por tipo) | **b** | idem #13. |
| 18 | `src/features/dam/components/ExportMenu.tsx:322` | Aviso "Nenhum asset para exportar" (CSV direto) | **b** | idem #13. |
| 19 | `src/features/dam/components/ExportMenu.tsx:357` | Aviso "Nenhum asset disponível para exportar" | **b** | idem #13. |
| 20 | `src/features/dam/components/LibraryExportMenu.tsx:37` | Importa `downloadCsv` (Biblioteca) | **b** | `LibraryExportMenu` sai da Biblioteca e da Prévia: CSV/PDF de assets e "todos filtrados" é relatório com dado de cliente. A cópia de **um** arquivo fica no card e no drawer do asset. Arquivo fica. |
| 21 | `src/features/dam/components/LibraryExportMenu.tsx:213` | Aviso "Nenhum asset para exportar" (CSV da página) | **b** | idem #20. |
| 22 | `src/features/dam/components/LibraryExportMenu.tsx:227` | `downloadCsv("dam-assets-…csv")` — lista com cliente | **b** | idem #20. |
| 23 | `src/features/dam/components/LibraryExportMenu.tsx:241` | Aviso "Nenhum asset para exportar" (PDF) | **b** | idem #20. |
| 24 | `src/features/dam/components/LibraryExportMenu.tsx:267` | Aviso "Nenhum asset para exportar" (todos) | **b** | idem #20. |
| 25 | `src/features/dam/components/LibraryExportMenu.tsx:296` | `downloadCsv("dam-assets-todos-…csv")` — **todos** os filtrados | **b** | idem #20. |
| 26 | `src/features/dam/components/LibraryExportMenu.tsx:331` | Erro de "exportar a biblioteca" | **b** | idem #20. |
| 27 | `src/features/dam/components/LibraryExportMenu.tsx:341` | Aviso "Nenhum asset para exportar" (todos) | **b** | idem #20. |
| 28 | `src/features/dam/components/SavedSearchesMenu.tsx:119` | Erro de "exportar as buscas" (baixa JSON de filtros) | **b** | O item "Exportar filtros (JSON)" sai do menu de filtros salvos; fica "Salvar" e "Importar". O JSON leva os filtros atuais (cliente, busca), que é dado de cliente. |
| 29 | `src/features/dam/hooks/use-assets.ts:251` | `delete` em `assets` + remove o arquivo do storage (exclusão definitiva) | **c** | Já existe `is_archived` e a tela já tem **Arquivar** (card e drawer). "Excluir" (arquivo sai do storage, sem volta) e o botão "Excluir definitivamente" da Lixeira saem; o registro arquivado fica listado. `remove`/`purgeMany` ficam no hook. |
| 30 | `src/features/dam/hooks/use-assets.ts:290` | `delete` em vários assets arquivados (purge da Lixeira) | **c** | idem #29. |
| 31 | `src/features/dam/hooks/use-dam-collections.ts:123` | `delete` em `dam_collections` (coleção) | **c** | Tabela sem arquivamento. Botão "Excluir coleção" sai; as coleções continuam listadas por nome. |
| 32 | `src/features/dam/hooks/use-dam-collections.ts:149` | `delete` em `dam_collection_assets` (tirar o asset da coleção) | **c** | Vínculo, não registro: o asset e a coleção continuam. Sai o "remover da coleção"; o vínculo continua listado. |
| 33 | `src/features/dam/hooks/use-saved-searches.ts:162` | `delete` em `dam_saved_searches` (filtro salvo do próprio usuário) | **d** | Preferência pessoal: a remoção **fica**, por quem criou, com confirmação (`ConfirmDialog`, "Remover"). Nenhum arquivo da biblioteca é afetado. |
| 34 | `src/features/dam/lib/asset-export.ts:143` | `downloadCsv` usada pelos dois menus de DAM | **b** | Fica como função (#7). |
| 35 | `src/features/integrations/hooks/use-technique-map.ts:121` | `delete` em `integration_technique_map` (técnica → job) | **c** | Tabela sem arquivamento. Botão "Remover mapeamento" sai; os pares técnica → job continuam listados. |
| 36 | `src/features/magic-up/hooks/use-magic-up-prompts.ts:124` | `delete` em `magic_up_prompts` | **c** | Tabela sem arquivamento. Botão "Excluir prompt" sai; prompts continuam listados por título. |
| 37 | `src/features/magic-up/hooks/use-magic-up-styles.ts:98` | `delete` em `magic_up_styles` | **c** | Tabela sem arquivamento. Botão "Excluir estilo" sai; estilos continuam listados por nome. |
| 38 | `src/features/magic-up/hooks/use-magicup-history.ts:104` | `delete` em `magicup_history` (imagem gerada) | **c** | Tabela sem arquivamento. Botão "Excluir imagem" sai; a imagem continua listada. |
| 39 | `src/features/mockup/components/MockupTopBar.tsx:43` | Texto "Escolha um produto para salvar **e exportar**" | **d** | Rascunho próprio: salvar e exportar a arte é o trabalho do setor. Texto fica. |
| 40 | `src/features/mockup/components/MockupTopBar.tsx:44` | Texto "Escolha a área de gravação **para exportar**" | **d** | idem #39. |
| 41 | `src/features/mockup/hooks/use-mockup-drafts.ts:131` | `delete` em `mockup_drafts` (rascunho do próprio editor) | **d** | Fica, com confirmação (a tela já confirma antes). |
| 42 | `src/features/mockup/hooks/use-mockup-editor-exports.ts:99` | Aviso de exportação PNG/JPG/PDF da **arte** | **a** | Fica. |
| 43 | `src/features/mockup/hooks/use-mockup-editor-exports.ts:122` | Atualiza o aviso de exportação da arte | **a** | Fica. |
| 44 | `src/features/mockup/hooks/use-mockup-editor-exports.ts:125` | "PNG exportado com sucesso" | **a** | Fica. |
| 45 | `src/features/mockup/hooks/use-mockup-editor-exports.ts:130` | "Não foi possível exportar. Reduza a escala…" | **a** | Fica. |
| 46 | `src/features/mockup/hooks/use-mockup-editor-exports.ts:132` | id do aviso de exportação | **a** | Fica. |
| 47 | `src/features/mockup/hooks/use-mockup-editor.ts:437` | Erro "Não foi possível exportar" da arte | **a** | Fica. |
| 48 | `src/features/organization/components/BrandRecommendationPanel.tsx:16` | Importa `downloadCsv` (recomendações de marca) | **b** | Botão "Exportar CSV" sai do painel. |
| 49 | `src/features/organization/components/BrandRecommendationPanel.tsx:47` | `downloadCsv("recomendacoes-marca-…csv")` | **b** | idem #48. |
| 50 | `src/features/organization/components/EndpointTelemetryPanel.tsx:17` | Importa `downloadCsv` (telemetria de endpoints) | **b** | Botão "Exportar" sai do painel. |
| 51 | `src/features/organization/components/EndpointTelemetryPanel.tsx:112` | `downloadCsv("telemetria-endpoints-…csv")` | **b** | idem #50. |
| 52 | `src/features/organization/components/MaintenanceDurationPanel.tsx:81` | Aviso "Sem histórico para exportar" | **b** | Botão "Exportar CSV" sai do painel. |
| 53 | `src/features/organization/components/MaintenanceDurationPanel.tsx:117` | Erro de "exportar o CSV" | **b** | idem #52. |
| 54 | `src/features/organization/components/RemixOriginPanel.tsx:23` | Importa `downloadCsv` (remixes por origem) | **b** | Botão "Exportar CSV" sai do painel. |
| 55 | `src/features/organization/components/RemixOriginPanel.tsx:67` | `downloadCsv("remixes-por-origem-…csv")` | **b** | idem #54. |
| 56 | `src/features/organization/hooks/use-invites.ts:95` | `delete` em `organization_invites` (convite pendente) | **c** | Convite pendente, não registro do trabalho: cancelar é a ação certa (a tabela tem `status`, e o próprio botão já diz "Cancelar convite"). Botão "Excluir" troca por "Cancelar convite", que marca o convite como cancelado; o registro fica. |
| 57 | `src/features/service-orders/pages/ServiceOrderList.tsx:255` | Aviso "Nenhuma OS para exportar com os filtros atuais" | **b** | Botão "Exportar CSV" sai da lista de OS. |
| 58 | `src/features/video/hooks/use-character-profiles.ts:157` | `delete` em `character_profiles` | **c** | Tabela sem arquivamento. Botão "Excluir personagem" sai; personagens continuam listados por nome. |
| 59 | `src/features/video/hooks/use-videos.ts:54` | `delete` em `videos` | **c** | Tabela tem `deleted_at`: vira arquivar (preenche `deleted_at`), o vídeo sai da lista e continua no banco. Botão continua, renomeado "Arquivar". |
| 60 | `src/features/video/pages/VideoCinema.tsx:93` | "Selecione um produto para exportar o frame" | **a** | Frame da arte para produção. Fica. |
| 61 | `src/features/video/pages/VideoCinema.tsx:152` | Erro de "exportar o quadro" | **a** | Fica. |
| 62 | `src/hooks/use-notifications.ts:150` | `delete` em `notifications` do próprio usuário ("Limpar tudo") | **d** | Limpeza técnica da própria caixa de avisos: fica, com confirmação. |
| 63 | `src/hooks/use-organization.ts:47` | `delete` em `organization_members` (remover membro) | **c** | Vínculo de pessoa à organização, não registro de trabalho; a tabela não tem arquivamento. O botão "Remover" sai, e cada membro continua listado com nome e papel. |

## Tabelas sem arquivamento (classe c) — para decidir depois

Estas tabelas só perdem o botão porque não têm coluna de arquivar e esta PR não toca em migration:

`product_categories` · `client_contacts` · `dam_collections` ·
`dam_saved_searches` · `integration_technique_map` · `magic_up_prompts` · `magic_up_styles` ·
`magicup_history` · `character_profiles` · `organization_members`

Já têm arquivamento e passam a usá-lo: `audit_alert_rules` (`is_active`), `catalog_products`
(`active`, pela situação), `clients` (`is_active`), `assets` (`is_archived`), `organization_invites`
(`status`), `videos` (`deleted_at`).

## O que fica (a e d)

- Exportar arte para produção: editor de mockup (`use-mockup-editor-exports.ts`, `use-mockup-editor.ts`)
  e frame do Cinema (`VideoCinema.tsx`).
- Copiar **um** arquivo do DAM (card, prévia e drawer do asset): é o asset indo para produção, não a
  lista.
- Baixar rascunho próprio (mockup) excluir e "Limpar tudo" da própria caixa de avisos.
- Remover a **própria** preferência salva, com confirmação: vista salva da auditoria
  (`AuditSavedViewsMenu`) e filtro salvo da biblioteca (`SavedSearchesMenu`). É ajuste pessoal de
  tela, não dado de cliente, pedido, produto, arte ou histórico.
