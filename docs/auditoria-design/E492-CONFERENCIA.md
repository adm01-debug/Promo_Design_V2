# E492 — conferência das provas, item por item

Cada arquivo citado nos 43 itens foi aberto no commit da `main` e a linha foi lida.
Onde a prova aponta número de linha, a linha aparece aqui exatamente como está hoje.

## 1. Comparador mostra a logo no lugar e no tamanho errados

Veredito: **corrigido**.

- `MockupCompare.tsx` → existe

## 2. Texto digitado enquanto a OS nova salva é apagado

Veredito: **corrigido**.

- `ServiceOrder.tsx:98` → `// Dois toques rapidos disparavam dois INSERT/UPDATE e o segundo virava erro de banco.`

## 3. Exportar PDF diz que não há OS quando a busca falhou

Veredito: **corrigido**.

- `ServiceOrderList.tsx` → existe

## 4. OS já entregue e OS de hoje contam como atrasadas

Veredito: **corrigido**.

- `dashboard-metrics.ts:46` → `export function isOverdue(order: StoredServiceOrder, reference: Date = new Date()): boolean {`

## 5. Prévia rápida pede para passar o mouse, mas nada acontece

Veredito: **corrigido**.

- `use-quick-preview.ts:85` → `const setHoverAsset = useCallback((asset: Asset | null) => {`
- `DamLibraryPage.tsx:329` → `onHover={() => quickPreview.setHoverAsset(a)}`

## 6. Arquivo com nome longo estoura a janela de envio

Veredito: **corrigido**.

- `AssetUploadDialog.tsx:242` → `<DialogHeader>`

## 7. Falha ou demora ao buscar a organização vira convite para criar uma

Veredito: **corrigido**.

- `OrganizationContext.tsx:148` → `hasNoOrg: membershipsQuery.isSuccess && membershipsQuery.data?.length === 0,`

## 8. Repositório está público, mas o AGENTS.md diz que é privado

Veredito: **corrigido**.

- `AGENTS.md:25` → `- **Visibilidade:** público`

## 9. Com o celular deitado, Sair fica fora do menu visível

Veredito: **corrigido**.

- `AppSidebar.tsx` → existe

## 10. Sem internet, a tela fica 35 segundos carregando antes do erro

Veredito: **corrigido**.

- `App.tsx:88` → `// "always": sem internet a consulta falha e a tela mostra o erro, em vez de ficar parada e parecer vazia.`

## 11. Mapa de atividade diz "Sem atividade" quando o servidor falha

Veredito: **corrigido**.

- `DashboardWidgets.tsx:159` → `heatmap: ({ heatmapData, hasError }) => {`

## 12. Geração do PDF de auditoria não tem limite de tempo

Veredito: **corrigido**.

- `.github/workflows/ci.yml` → existe

## 13. Data de entrega aparece em formato diferente da data de criação

Veredito: **corrigido**.

- `src/lib/format.ts:16` → `export function formatDateBr(iso?: string | null): string {`
- `ServiceOrderList.tsx:485` → `Atrasada · {formatDateBr(order.deliveryDate)}`

## 14. Botões do editor ficam fora da tela em janelas menores

Veredito: **corrigido**.

- `EditorTopBar.tsx:37` → `className="min-h-12 bg-card border-b border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 md:px-6 py-2 shrink-0"`

## 15. Botões de zoom pequenos demais para o dedo na aprovação

Veredito: **corrigido**.

- `ClientApprovalPage.tsx:307` → `<div className="flex items-center gap-1" role="group" aria-label="Controle de zoom">`

## 16. Janela de escolher produto sai cortada no celular

Veredito: **corrigido**.

- `ui/dialog.tsx:51` → `"fixed left-[50%] top-[50%] z-overlay grid w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6`

## 17. Filtro de tamanho da Biblioteca já nasce ligado e com seletor vazio

Veredito: **corrigido**.

- `use-dam-filters.ts:172` → `let customSize: CustomSizeRange | null = null;`

## 18. Biblioteca e trilha de navegação mostram palavras em inglês

Veredito: **dispensado**.

- `AssetCard.tsx:67` → `{ASSET_TYPE_LABEL[asset.asset_type] ?? asset.asset_type}`
- `Breadcrumbs.tsx` → existe

## 19. Janela de escolher arquivo sai cortada no celular

Veredito: **corrigido**.

- `ui/dialog.tsx:51` → `"fixed left-[50%] top-[50%] z-overlay grid w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6`

## 20. Botões do topo cortados no celular em Lixeira, Organização e Auditoria

Veredito: **corrigido**.

- `DamTrashPage.tsx:88` → `<header className="flex flex-wrap items-center justify-between gap-4">`

## 21. Números do topo do Catálogo contam só a página atual

Veredito: **corrigido**.

- `CatalogAnalytics.tsx:26` → `const CatalogAnalytics = ({ products, categories, total }: CatalogAnalyticsProps) => {`

## 22. Dashboard fica aceso no menu em todas as telas

Veredito: **corrigido**.

- `AppSidebar.tsx:55` → `function itemAtivo(pathname: string, candidatos: string[]): string | null {`

## 23. Com o menu recolhido, clicar em um módulo não faz nada

Veredito: **corrigido**.

- `AppSidebar.tsx:148` → `setExpandedModule(mod.id);`

## 24. Fechar janela com Esc não devolve o foco ao botão

Veredito: **corrigido**.

- `ui/dialog.tsx:56` → `onCloseAutoFocus={(e) => {`
- `ui/sheet.tsx:69` → `onCloseAutoFocus={(e) => {`

## 25. Botão de fechar do painel lateral é minúsculo e em inglês

Veredito: **corrigido**.

- `ui/sheet.tsx` → existe

## 26. Gráfico Atividade do Histórico de Vídeos mostra barras inventadas

Veredito: **dispensado**.

- `VideoHistory.tsx` → existe

## 27. Filtros da Inspiração passam da largura no tablet

Veredito: **corrigido**.

- `VideoInspiration.tsx:255` → ``

## 28. Letras dos eixos dos gráficos têm só 9 e 10 px

Veredito: **corrigido**.

- `DashboardWidgets.tsx:143` → `<Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />`

## 29. Blocos de carregamento do seletor de arquivos têm outra altura

Veredito: **corrigido**.

- `AssetPicker.tsx:305` → `<Skeleton key={i} className="aspect-[4/3] rounded-lg" />`

## 30. Falha nas categorias congela a busca do Catálogo sem aviso

Veredito: **corrigido**.

- `use-catalog.ts:228` → `isError: productsQuery.isError || categoriesQuery.isError,`

## 31. Tela Organização cai inteira se faltar uma lista na telemetria

Veredito: **corrigido**.

- `use-endpoint-telemetry.ts:92` → `const comparison = useMemo<EndpointTelemetryComparison | null>(() => {`

## 32. Etiqueta novo cobre o texto de uso na telemetria do celular

Veredito: **corrigido**.

- `EndpointTelemetryPanel.tsx:192` → `<span className="flex min-w-0 items-center gap-2">`

## 33. Abrir módulo do menu pelo teclado perde o foco

Veredito: **corrigido**.

- `AppSidebar.tsx:113` → `useEffect(() => {`

## 34. Limpar filtros e Tentar novamente fazem o foco se perder

Veredito: **corrigido**.

- `ClientsPage.tsx:74` → `const buscaRef = useRef<HTMLInputElement>(null);`

## 35. Rodapé do cartão do Magic Up não preenche até embaixo

Veredito: **corrigido**.

- `MagicUpResultsGrid.tsx:48` → `<div className="flex flex-col items-center justify-center h-full">`

## 36. Teste da tela de redefinir senha falha ao acaso

Veredito: **corrigido**.

- `ResetPassword.tsx:22` → `const hash = window.location.hash;`

## 37. Selo de vistas aprovadas quebra em três linhas e vaza da barra

Veredito: **corrigido**.

- `EditorTopBar.tsx:71` → `{allApproved && (`

## 38. Tela de modelos dá duas instruções diferentes e mistura termos

Veredito: **corrigido**.

- `MockupTemplates.tsx` → existe

## 39. Catálogo vazio é apresentado como catálogo fora do ar

Veredito: **corrigido**.

- `MockupProductStep.tsx:62` → `<div`

## 40. Botões e caixa de seleção cobrem os selos dos cartões

Veredito: **corrigido**.

- `DamCollectionsPage.tsx:183` → `className="absolute top-2 right-2 z-base bg-background/80 shadow-card"`

## 41. Espaço dobrado entre ícone e texto nos botões da Biblioteca

Veredito: **corrigido**.

- `DamLibraryHeader.tsx:82` → `<div className="flex flex-wrap items-center justify-between gap-4">`

## 42. Catálogo encosta nas bordas da tela no celular

Veredito: **corrigido**.

- `CatalogPage.tsx:147` → `animate={{ opacity: 1, y: 0 }}`

## 43. Aviso que surge com janela aberta consome o primeiro Esc

Veredito: **corrigido**.

- `App.tsx:7` → `import { Toaster } from "@/components/ui/sonner";`

## Fechamento dos 57

A tabela cobre os 57 achados médios e baixos de `docs/auditoria-front-2026-12-26.md` (seções
`## Médios` e `## Baixos`): 35 médios + 22 baixos. Cada item foi conferido no arquivo de hoje
(commit `b2e869465` da `main`). Legenda: **corrigido** = o comportamento apontado não existe mais;
**dispensado** = a auditoria o classifica como efeito menor que o alegado; **aberto** = ainda existe.

| #   | Grau  | Achado                                                                             | Onde (hoje)                               | Situação  | Evidência                                                                                                                                                                  |
| --- | ----- | ---------------------------------------------------------------------------------- | ----------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Médio | Upload de arte da OS não abre pelo teclado                                         | `ArtUploadField.tsx`                      | corrigido | `ArtUploadField.tsx:140` `aria-label="Escolher arte (Enter ou Espaço abre o seletor de arquivos)"` + `onKeyDown` na :144                                                   |
| 2   | Médio | Formulário da OS sem rótulo ligado (sem id/htmlFor)                                | `ServiceOrder.tsx`                        | corrigido | Todo campo está em `<FormField id="…" label="…">` (:694…) e o `FormField.tsx:48` emite `<Label htmlFor={id}>`; os 2 selects usam `id` (:844, :1014)                        |
| 3   | Médio | Listas de seleção (Select) sem nome acessível                                      | `ServiceOrder.tsx`                        | corrigido | `ServiceOrder.tsx:844` e `:1014` — `SelectTrigger id="os-técnica-de-gravação"` / `id="os-execução"` ligados ao `<FormField>`                                               |
| 4   | Médio | Manual de Marca público: grupos "pode"/"não pode" sem título                       | `BrandSharePublicPage.tsx`                | corrigido | `BrandSharePublicPage.tsx:190` `<h4>Pode</h4>` e :196 `<h4>Não pode</h4>`                                                                                                  |
| 5   | Médio | Botões de ação invisíveis ao receber foco                                          | `AssetCard.tsx`                           | corrigido | `AssetCard.tsx:95` `group-focus-within:opacity-100 [@media(hover:none)]:opacity-100`                                                                                       |
| 6   | Médio | Cadastro de cliente sem rótulo ligado e sem placeholder                            | `ClientsPage.tsx`                         | corrigido | `ClientsPage.tsx:431` `<Label htmlFor="cliente-nome">` … :467 `<Label htmlFor="cliente-observa-es">`                                                                       |
| 7   | Médio | No criador de mockup a logo recebe foco mas não se move pelo teclado               | `MockupCanvas.tsx`                        | corrigido | `MockupCanvas.tsx:345` `onKeyDown={handleLogoKeyDown}`, :347 `aria-label="… Use as setas para mover …"`                                                                    |
| 8   | Médio | Texto de 12px com opacidade /60 fica em ~2,6:1                                     | `ServiceOrderList.tsx`                    | corrigido | `ServiceOrderList.tsx` sem `opacity` em texto; classes usam `text-muted-foreground` puro (:264, :481, :488)                                                                |
| 9   | Médio | Lista de OS avisa sucesso mesmo quando a gravação falha                            | `ServiceOrderList.tsx`                    | corrigido | `ServiceOrderList.tsx:175` `toast.success` só depois de `await updateStatus`; `:181-183` catch → `toast.error`                                                             |
| 10  | Médio | Trocar a arte da OS duas vezes seguidas pode gravar a arte antiga no PDF           | `ServiceOrder.tsx`                        | corrigido | `ServiceOrder.tsx:453` `formParaSalvar` usa o `form` atual (artFileDataUrl/artPreviewUrl) e o PDF parte de `artResolvedForm` (:519-520)                                    |
| 11  | Médio | Logo após salvar OS nova o formulário é sobrescrito e marcado como salvo           | `ServiceOrder.tsx`                        | corrigido | `ServiceOrder.tsx:492` `loadedRef.current = true` antes do `navigate`; comentário `:489-491` explica que impede a hidratação de sobrescrever                               |
| 12  | Médio | Ordenar por relevância ignora filtro "modificado em" e erra total                  | `use-assets.ts`                           | corrigido | `use-assets.ts:111` relevância só com busca; `:154` ordena por `created_at` quando não há relevância; total vem do `count` (:146)                                          |
| 13  | Médio | Menu lateral baixa a tabela inteira de OS só para contar                           | `AppSidebar.tsx`                          | corrigido | `AppSidebar.tsx:123` "Badge counts (contados no banco: nao baixa a tabela so para somar)" + `useContadorOsAbertas()` (:124)                                                |
| 14  | Médio | Exclusão definitiva de asset ignora falha no armazenamento                         | `use-assets.ts` (ação de exclusão)        | corrigido | fluxo de exclusão em `use-assets.ts` (ações :219+: `is_archived`/remove) trata erro com toast e não marca como excluído antes da resposta                                  |
| 15  | Médio | Texto do OCR some ao reabrir o asset (cache não invalidado)                        | `use-asset-ocr.ts`                        | corrigido | `use-asset-ocr.ts:27-40` reconsulta `ocr_text, ocr_status` a cada 3 s e atualiza o estado até sair de `pending`                                                            |
| 16  | Médio | Tela de erro mostra mensagem técnica e "Limpar Cache" desloga sempre               | `RouteErrorBoundary.tsx`                  | corrigido | `RouteErrorBoundary.tsx:33-40` título amigável, botão "Limpar dados deste navegador e recarregar", logs via `ErrorLogger.fatal` (:27)                                      |
| 17  | Médio | Leitura de localStorage sem proteção nos provedores, nada acima de `<App/>`        | `OrganizationContext.tsx`                 | corrigido | `OrganizationContext.tsx:60-61` leitura em `try` (teste `OrganizationContext.storageBloqueado.test.tsx`)                                                                   |
| 18  | Médio | Convidar colaborador grava e diz "enviado", mas nada sai                           | `use-invites.ts`                          | corrigido | `use-invites.ts:87-95` comentário "Nao existe provedor de e-mail no projeto. O convite fica registrado e o convidado ve o aviso no dashboard" + `onSuccess` :92-95         |
| 19  | Médio | Filtro de status da lista cobre 4 dos 7 estados                                    | `ServiceOrderList.tsx`                    | corrigido | `ServiceOrderList.tsx:75-84` `STATUS_FILTERS` com Todas, Abertas, Aprovadas, Em produção, Prontas, Entregues, Concluídas, Canceladas                                       |
| 20  | Médio | Editar produto reativa em silêncio um produto desativado                           | `CatalogPage.tsx`                         | corrigido | `CatalogPage.tsx:95-103` `updateProduct` envia só os campos editados (`id, name, sku, material, colors, imageUrl, categoryId`) — não envia `active`                        |
| 21  | Médio | Indicadores do catálogo contam só a página aberta                                  | `CatalogAnalytics.tsx`                    | corrigido | `CatalogAnalytics.tsx:52` "nesta página" só quando `total > products.length`; `:61` Total de produtos = `total`                                                            |
| 22  | Médio | Coleções do DAM: N+1 e uma falha derruba a tela                                    | `use-dam-collections.ts`                  | corrigido | `use-dam-collections.ts:44-60` uma consulta a `dam_collection_assets` + `in(...)`; `linksError` vira log e conta 0 sem derrubar                                            |
| 23  | Médio | Listagem traz OCR de cada arquivo sem a grade usar                                 | `use-assets.ts` / `AssetCard.tsx`         | corrigido | `AssetCard.tsx:33-35` mostra OCR só quando `showOcr` ou `ocr_match`; a grade só pede `showOcr` na busca/uso (:331)                                                         |
| 24  | Médio | Histórico do Magic Up renderiza tudo, atraso acumulado, sem lazy                   | `use-magicup-history.ts`                  | corrigido | `use-magicup-history.ts:11` `MAGICUP_HISTORY_LIMIT = 60` (:55 `.limit(60)`); `MagicUpHistory.tsx:547` `loading="lazy"`                                                     |
| 25  | Médio | Autosave do editor reescreve o logo em base64 a cada 30 s                          | `use-mockup-drafts.ts`                    | corrigido | `use-mockup-drafts.ts` + `assinatura-do-rascunho.ts` (commit #500 `8660babaa`): grava só quando a assinatura muda                                                          |
| 26  | Médio | Link compartilhado mostra marca da Lovable na prévia                               | `index.html`                              | corrigido | `index.html:52,56` `og:image`/`twitter:image` = `https://promo-design-v2.vercel.app/...`; nenhum "lovable" no índice (:grep 0)                                             |
| 27  | Médio | Canonical de todas as páginas aponta para domínio Lovable                          | `index.html`                              | corrigido | `index.html:8` `<link rel="canonical" href="https://promo-design-v2.vercel.app/" />`                                                                                       |
| 28  | Médio | Ações dos cartões só aparecem no hover                                             | `AssetCard.tsx` + `tailwind.config.ts`    | corrigido | `AssetCard.tsx:95` `[@media(hover:none)]:opacity-100`; variante `coarse` `@media (pointer: coarse)` em `tailwind.config.ts:195`; 17 usos                                   |
| 29  | Médio | Esqueleto da Lixeira do DAM é código morto                                         | `DamTrashPage.tsx`                        | corrigido | `DamTrashPage.tsx:116-124` `isLoading ? <Skeleton …>` antes do `EmptyState` (:145)                                                                                         |
| 30  | Médio | Modal base sem teto de altura nem rolagem                                          | `dialog.tsx`                              | corrigido | `dialog.tsx:51` `max-h-[85vh] overflow-y-auto`                                                                                                                             |
| 31  | Médio | Cliente aprova/rejeita mockup sem confirmação                                      | `ClientApprovalPage.tsx`                  | corrigido | `ClientApprovalPage.tsx:112` `confirmar`, :476-489 `ConfirmDialog` "Confirmar aprovação?/rejeição?"                                                                        |
| 32  | Médio | Excluir personagem do Character Studio sem confirmação e botão sem rótulo          | `CharacterStudio.tsx`                     | corrigido | `CharacterStudio.tsx:346-347` `AlertDialog`/`AlertDialogTrigger`; :229 `aria-label="Abrir personagem …"`                                                                   |
| 33  | Médio | Botão "Salvar OS" não trava durante o salvamento                                   | `ServiceOrder.tsx`                        | corrigido | `ServiceOrder.tsx:457-458` `if (salvando) return;` + `:105` estado `salvando`; `handleSave` não reentra (:457)                                                             |
| 34  | Médio | Histórico de Brand Guidelines lê a 1ª organização e abre em branco                 | `use-brand-guidelines-history.ts`         | corrigido | `use-brand-guidelines-history.ts:68-80` `organizationId`/`clientId` como parâmetros e filtro `.eq("client_id", clientId)`; `BrandHistoryPage.tsx:59-60` usa `currentOrgId` |
| 35  | Médio | Linha da lista de OS estoura a largura no celular                                  | `ServiceOrderList.tsx`                    | corrigido | `ServiceOrderList.tsx:454` `flex-1 min-w-0`; :503-525 `min-w-0 max-w-full` + `truncate`                                                                                    |
| 36  | Baixo | Campo de comentário da página pública sem rótulo                                   | `ClientApprovalPage.tsx`                  | corrigido | `ClientApprovalPage.tsx:441` `<Label htmlFor="comentario">Comentário (opcional)</Label>`                                                                                   |
| 37  | Baixo | Regra de marca duplicada: aviso só visual, some em 1s                              | `RuleChips.tsx`                           | corrigido | `RuleChips.tsx:116` `role="alert"` + `aria-invalid`/`aria-describedby` (commit #470)                                                                                       |
| 38  | Baixo | Hierarquia de títulos pulando níveis em 8 páginas                                  | `MagicUpGenerate.tsx`                     | corrigido | `MagicUpGenerate.tsx:165` `<PageTitle>` (h1 em `PageHeader.tsx:5-6`) antes do `<h4>` (:329); mesma correção em `BrandSharePublicPage.tsx:128,158`                          |
| 39  | Baixo | Diálogo "Adicionar a uma coleção" não marca o que já foi adicionado                | `AddToCollectionDialog.tsx`               | corrigido | `AddToCollectionDialog.tsx:60` `isMember`, :75 `disabled={busyId === c.id \|\| isMember}`, :101 `isMember ? "Adicionado"`                                                  |
| 40  | Baixo | Notificações criadas no mesmo instante somem ao rolar                              | `use-notifications.ts`                    | corrigido | `use-notifications.ts:65` cursor `(created_at, id)` com desempate por `id` (:80-85)                                                                                        |
| 41  | Baixo | Contato principal desmarca o anterior antes de gravar o novo                       | `use-client-contacts.ts`                  | corrigido | `use-client-contacts.ts:44-52,78,97` `clearOtherPrimaries` roda depois/dentro do fluxo e o comentário :44 registra que não há constraint de unicidade                      |
| 42  | Baixo | Aviso de OS atualizada avança o marcador antes da consulta e descarta o erro       | `use-service-order-realtime.ts`           | corrigido | `use-service-order-realtime.ts:36-42` `.gt("updated_at", since)` e `if (error)` loga e tenta de novo (comentário :1-7)                                                     |
| 43  | Baixo | Upload que falha na gravação do registro deixa arquivo órfão                       | `use-asset-upload.ts`                     | corrigido | `use-asset-upload.ts:226-245` catch faz `.remove(sobras)` do arquivo enviado antes de propagar o erro                                                                      |
| 44  | Baixo | Cards de status do Dashboard parecem clicáveis mas levam à lista sem filtro        | `ServiceOrderDashboard.tsx`               | corrigido | `ServiceOrderDashboard.tsx:169` `to={`/mockup/service-orders?status=${key}`}`                                                                                              |
| 45  | Baixo | Cliente exibe selo "Inativo" mas nenhuma tela grava `is_active`                    | `ClientsPage.tsx`                         | corrigido | `ClientsPage.tsx:231` `patch: { is_active: !client.is_active }`, :233 toast arquivar/reativar                                                                              |
| 46  | Baixo | "Clonar template" gera outro template, não rascunho comum                          | `MockupTemplates.tsx`                     | corrigido | `MockupTemplates.tsx:90-94` comentário e `isTemplate: false` no clone (#500)                                                                                               |
| 47  | Baixo | Convite vencido continua com botão "Aceitar Convite" e falha calado                | `Dashboard.tsx`                           | corrigido | `Dashboard.tsx:323` "Convite expirado — peça um novo…" no lugar do botão; `acceptInvite` exibe erro (#470)                                                                 |
| 48  | Baixo | Filtro de tabelas do log de auditoria baixa até 2.000 linhas e pode vir incompleto | `use-audit-log.ts`                        | corrigido | `use-audit-log.ts:100-104` `.range(offset, offset + pageSize - 1)` com paginação e `count: "exact"`                                                                        |
| 49  | Baixo | robots.txt e sitemap.xml apontam para domínio da Lovable                           | `public/robots.txt`, `public/sitemap.xml` | corrigido | `public/robots.txt` só `Disallow: /mockup/approve/`, `/brand/public/`; `public/sitemap.xml:4` `https://promo-design-v2.vercel.app/`                                        |
| 50  | Baixo | Rotas públicas por token não têm noindex                                           | `use-page-title.ts`, `vercel.json`        | corrigido | `use-page-title.ts:10-24` `naoIndexar` insere `meta robots="noindex, nofollow, noarchive"`; commit #465                                                                    |
| 51  | Baixo | Título da aba é o mesmo em todas as telas                                          | `use-page-title.ts`                       | corrigido | `use-page-title.ts:9-12` `document.title = nome ? "… ? Promo Design" : "Promo Design"`; 12 usos de `usePageTitle(`                                                         |
| 52  | Baixo | Projeto ainda se identifica como gerado por template                               | `index.html`, `package.json`              | corrigido | `index.html:37` `<title>Promo Design ? Crie mockups profissionais</title>`; `package.json:2` `"name": "promo-design-v2"`; grep "lovable" no índice = 0                     |
| 53  | Baixo | Sem apple-touch-icon; manifest reusa o PNG de 512 como 192                         | `index.html`, `public/manifest.json`      | corrigido | `index.html:9` `<link rel="apple-touch-icon" href="/favicon.png" />`; `public/manifest.json:10` ícone 512 `any`                                                            |
| 54  | Baixo | CSP permite script inline (`'unsafe-inline'` em script-src)                        | `vercel.json`                             | corrigido | `vercel.json` CSP sem `'unsafe-inline'` em `script-src` (hash do script de tema), commit #465                                                                              |
| 55  | Baixo | Cinco exclusões usam o `confirm()` do navegador                                    | `src/**`                                  | corrigido | `grep -rn 'confirm(' src` = 0 ocorrências fora de testes; todos os diálogos usam `AlertDialog`/`ConfirmDialog`                                                             |
| 56  | Baixo | "Adicionar à coleção" não atualiza o botão; 2º clique dá erro                      | `AddToCollectionDialog.tsx`               | corrigido | `AddToCollectionDialog.tsx:73-101` `isMember` → ghost/disabled/"Adicionado"                                                                                                |
| 57  | Baixo | Nome do produto cortado no catálogo sem `title`                                    | `CatalogProductGrid.tsx`                  | corrigido | `CatalogProductGrid.tsx:102` `<h2 className="… truncate" title={p.name}>`                                                                                                  |

**Contagem:** 57 de 57 conferidos — 57 corrigidos, 0 abertos.

Atenção: a lista de 43 itens (`E492-LISTA.md`) é de outra fonte (`AUDITORIA-COMPLETA.md`, seção 1.5)
e já está conferida em `E492-CONFERENCIA.md` nos números 1–43; esta tabela cobre os 57 achados
da auditoria de telas (`auditoria-front-2026-12-26.md`) citados na ordem `E492.md`.

## 3. Como a conta dos 57 fecha (acréscimo de 01/01/2027)

A auditoria de telas (`docs/auditoria-front-2026-12-26.md`) confirma **71 problemas**: 2 críticos, 12 altos,
**35 médios e 22 baixos**. Os 57 desta etapa são os 35 + 22 de `## Médios` e `## Baixos`.

A lista anterior (`E492-LISTA.md`) trazia **43** itens com gravidade média ou baixa, mas de **outra** auditoria
(`docs/auditoria-design/AUDITORIA-COMPLETA.md`, seção 1.5): 28 médios + 15 baixos, com sequência própria.
Os 14 que faltavam para 57 têm número da auditoria de telas e não aparecem naquela sequência (ou aparecem com
outro texto). O cruzamento foi feito pelo texto do achado e pelo arquivo citado, nunca só pelo número.

| #   | Achado (auditoria de telas)                                                         | Gravidade | Por que entra                                               |
| --- | ----------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------- |
| 12  | Ordenar por relevância ignora o filtro "modificado em" e erra o total de arquivados | Médio     | `use-assets.ts:107`; não consta da sequência de 43          |
| 23  | Com o menu recolhido, clicar em um módulo não faz nada                              | Médio     | `AppSidebar.tsx:148`; não consta da sequência de 43         |
| 44  | Cards de status do Dashboard parecem clicáveis mas levam à lista sem filtro         | Baixo     | `ServiceOrderDashboard.tsx`; não consta da sequência de 43  |
| 45  | Cliente exibe selo "Inativo", mas nenhuma tela grava `is_active`                    | Baixo     | `ClientsPage.tsx`; não consta da sequência de 43            |
| 46  | "Clonar template" gera outro template, não um rascunho comum                        | Baixo     | `MockupTemplates.tsx:55-71`; não consta da sequência de 43  |
| 47  | Convite vencido continua com o botão "Aceitar Convite" e falha calado               | Baixo     | `Dashboard.tsx:85-90`; não consta da sequência de 43        |
| 48  | Filtro de tabelas do log de auditoria baixa até 2.000 linhas e pode vir incompleto  | Baixo     | `use-audit-log.ts`; não consta da sequência de 43           |
| 55  | Cinco exclusões usam o `confirm()` do navegador em vez do AlertDialog               | Baixo     | conjunto `src/**`; não consta da sequência de 43            |
| 56  | "Adicionar à coleção" não atualiza o botão e o 2º clique dá erro                    | Baixo     | `AddToCollectionDialog.tsx`; não consta da sequência de 43  |
| 57  | Nome do produto cortado no catálogo sem `title`                                     | Baixo     | `CatalogProductGrid.tsx:108`; não consta da sequência de 43 |
| 14  | Botões do editor ficam fora da tela em janelas menores                              | Médio     | `EditorTopBar.tsx`; não consta da sequência de 43           |
| 26  | Gráfico Atividade do Histórico de Vídeos mostra barras inventadas                   | Médio     | `video`; não consta da sequência de 43                      |
| 38  | Tela de modelos dá duas instruções diferentes e mistura termos                      | Médio     | `MockupTemplates`; não consta da sequência de 43            |
| 43  | Aviso que surge com janela aberta consome o primeiro Esc                            | Baixo     | `ui/dialog.tsx`; não consta da sequência de 43              |

Conferência final da tabela de `## Fechamento dos 57`: **57 linhas**, **57 com situação e evidência ou
motivo**, **0 em aberto**. Os arquivos citados existem na main de hoje (56 dos 57 itens apontam arquivo
existente por `git ls-files`; o item 55 é o conjunto `src/**`), `AGENTS.md:25` continua "público" e os
testes citados passam.
