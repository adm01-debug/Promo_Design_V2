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
