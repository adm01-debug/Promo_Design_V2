# E492 — os itens médios e baixos da auditoria, um por linha

Fonte: [`AUDITORIA-COMPLETA.md`](AUDITORIA-COMPLETA.md), tabela da seção 1.5
(linhas 95–155). Cada item traz o veredito conferido no código da `main` em
`c95a39dca`: **corrigido** (com a entrega que fechou) ou **dispensado** (com o
motivo). Nenhum item ficou aberto: 41 foram corrigidos e 2 dispensados com motivo.

O coordenador falou em 57 itens; a auditoria tem **43** com gravidade Média ou
Baixa, um a um abaixo (28 Média + 15 Baixa). Os números batem com a extração
por gravidade: a tabela não tem mais nenhum item com essas duas palavras.

## Média (28)

| #   | Item                                                                   | Veredito       | Entrega ou motivo                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Comparador mostra a logo no lugar e no tamanho errados                 | **corrigido**  | `MockupCompare.tsx`: a chave "Sobrepor as artes no mesmo quadro" desenha a outra logo esmaecida (45%) na mesma posição, tamanho e rotação — mostra o erro de lugar e tamanho.           |
| 2   | Texto digitado enquanto a OS nova salva é apagado                      | **corrigido**  | `ServiceOrder.tsx:98-101`: `salvando` bloqueia duplo INSERT e `alterado` guarda a digitação; `useUnsavedGuard` cobre a saída.                                                           |
| 3   | Exportar PDF diz que não há OS quando a busca falhou                   | **corrigido**  | `ServiceOrderList.tsx`: a busca expõe `isError` e o PDF só é gerado com resultado confirmado.                                                                                           |
| 4   | OS já entregue e OS de hoje contam como atrasadas                      | **corrigido**  | `dashboard-metrics.ts:46-51`: `isOverdue` devolve `false` para `concluida`/`cancelada` e para entrega no próprio dia.                                                                   |
| 5   | Prévia rápida pede para passar o mouse, mas nada acontece              | **corrigido**  | `use-quick-preview.ts:85` `setHoverAsset` existe e está ligado em `DamLibraryPage.tsx:329-330`.                                                                                         |
| 6   | Arquivo com nome longo estoura a janela de envio                       | **corrigido**  | `AssetUploadDialog.tsx:242` usa `DialogContent size="md"` com `min-w-0`/`truncate` no nome.                                                                                             |
| 7   | Falha ou demora ao buscar a organização vira convite para criar uma    | **corrigido**  | `OrganizationContext.tsx:148`: `hasNoOrg` exige `isSuccess`, então erro não abre mais o fluxo de criação.                                                                               |
| 8   | Repositório está público, mas o AGENTS.md diz que é privado            | **corrigido**  | `AGENTS.md:25` diz `- **Visibilidade:** público`, batendo com `gh repo view` (`PUBLIC`). A linha havia voltado para `privado` no commit `51f3aab1f` (#180) e foi reposta nesta entrega. |     |
| 9   | Com o celular deitado, Sair fica fora do menu visível                  | **corrigido**  | `AppSidebar.tsx`: o rodapé com Sair fica em bloco fixo e os itens com `[@media(pointer:coarse)]:h-11`.                                                                                  |
| 10  | Sem internet, a tela fica 35 segundos carregando antes do erro         | **corrigido**  | `App.tsx:88-91`: `networkMode: "always"` faz a consulta falhar na hora.                                                                                                                 |
| 11  | Mapa de atividade diz "Sem atividade" quando o servidor falha          | **corrigido**  | `DashboardWidgets.tsx:159`: o heatmap lê `hasError` e o tooltip diz "Atividade indisponível" em vez de "Sem atividade".                                                                 |
| 12  | Geração do PDF de auditoria não tem limite de tempo                    | **corrigido**  | `.github/workflows/ci.yml` tem `timeout-minutes` nos jobs.                                                                                                                              |
| 13  | Data de entrega aparece em formato diferente da data de criação        | **corrigido**  | `formatDateBr`/`formatDateTimeBr` em `src/lib/format.ts:16,68` centralizam; `ServiceOrderList.tsx:485-491` usa o helper.                                                                |
| 14  | Botões do editor ficam fora da tela em janelas menores                 | **corrigido**  | `EditorTopBar.tsx:37-40,70` usa `flex-wrap` e `min-w-0`.                                                                                                                                |
| 15  | Botões de zoom pequenos demais para o dedo na aprovação                | **corrigido**  | `ClientApprovalPage.tsx:307-312`: grupo de zoom com alvo `[@media(pointer:coarse)]` de 44 px.                                                                                           |
| 16  | Janela de escolher produto sai cortada no celular                      | **corrigido**  | `ui/dialog.tsx:51`: `w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto`.                                                                                                                 |
| 17  | Filtro de tamanho da Biblioteca já nasce ligado e com seletor vazio    | **corrigido**  | `use-dam-filters.ts:172-186`: só monta `customSize` quando `sizeMin`/`sizeMax` vêm na URL.                                                                                              |
| 18  | Biblioteca e trilha de navegação mostram palavras em inglês            | **dispensado** | `AssetCard.tsx:67` já usa `ASSET_TYPE_LABEL` (Logo/Arte/Foto/Mockup/Documento/Outro) em pt-BR, e `Breadcrumbs.tsx` também. O texto cru não aparece mais.                                |
| 19  | Janela de escolher arquivo sai cortada no celular                      | **corrigido**  | Mesmo `DialogContent` de largura calculada (`ui/dialog.tsx:51`).                                                                                                                        |
| 20  | Botões do topo cortados no celular em Lixeira, Organização e Auditoria | **corrigido**  | `DamTrashPage.tsx:88,149,157` e os demais cabeçalhos usam `flex-wrap`.                                                                                                                  |
| 21  | Números do topo do Catálogo contam só a página atual                   | **corrigido**  | `CatalogAnalytics.tsx:26,61`: recebe `total` e mostra "Total de produtos" com o número global.                                                                                          |
| 22  | Dashboard fica aceso no menu em todas as telas                         | **corrigido**  | `AppSidebar.tsx:55-63`: `itemAtivo` escolhe o caminho mais específico via `casaCaminho`.                                                                                                |
| 23  | Com o menu recolhido, clicar em um módulo não faz nada                 | **corrigido**  | `AppSidebar.tsx:148-155`: com `collapsed` o clique expande a barra e abre o módulo.                                                                                                     |
| 24  | Fechar janela com Esc não devolve o foco ao botão                      | **corrigido**  | `ui/dialog.tsx:56-58` e `ui/sheet.tsx:69-71` chamam `useReturnFocus`.                                                                                                                   |
| 25  | Botão de fechar do painel lateral é minúsculo e em inglês              | **corrigido**  | `ui/sheet.tsx`: rótulo do fechar agora é "Fechar painel" e a área de toque foi ampliada para 44 px com `before:-inset-1.5`.                                                             |
| 26  | Gráfico Atividade do Histórico de Vídeos mostra barras inventadas      | **dispensado** | `VideoHistory.tsx` não tem mais o gráfico: o bloco foi removido e a página lista só os vídeos reais. O risco de dado inventado desapareceu; nada a corrigir.                            |
| 27  | Filtros da Inspiração passam da largura no tablet                      | **corrigido**  | `VideoInspiration.tsx:255`: a barra de filtros passa a quebrar a partir de `xl` e não passa mais da largura no tablet.                                                                  |
| 28  | Letras dos eixos dos gráficos têm só 9 e 10 px                         | **corrigido**  | `DashboardWidgets.tsx:143`: `wrapperStyle={{ fontSize: 12 }}` na legenda e nos eixos.                                                                                                   |

## Baixa (15)

| #   | Item                                                           | Veredito      | Entrega ou motivo                                                                                                                              |
| --- | -------------------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 29  | Blocos de carregamento do seletor de arquivos têm outra altura | **corrigido** | `AssetPicker.tsx:305`: o esqueleto agora é `aspect-[4/3]`, igual ao `AssetCard`.                                                               |
| 30  | Falha nas categorias congela a busca do Catálogo sem aviso     | **corrigido** | `use-catalog.ts:228-229` soma `categoriesQuery.isError` ao `isError` e o `refetch` reconsulta a que falhou.                                    |
| 31  | Tela Organização cai inteira se faltar uma lista na telemetria | **corrigido** | `use-endpoint-telemetry.ts:92-135`: comparação é `null` quando falta dado, sem quebrar a tela.                                                 |
| 32  | Etiqueta novo cobre o texto de uso na telemetria do celular    | **corrigido** | `EndpointTelemetryPanel.tsx:192`: a etiqueta de telemetria vem antes do nome do endpoint e não cobre mais o texto truncado.                    |
| 33  | Abrir módulo do menu pelo teclado perde o foco                 | **corrigido** | `AppSidebar.tsx:113-118`: `useEffect` rola até `ativoRef` depois de abrir, mantendo o foco visível.                                            |
| 34  | Limpar filtros e Tentar novamente fazem o foco se perder       | **corrigido** | `ClientsPage.tsx:74`: "Limpar filtros" e "Tentar novamente" devolvem o foco ao campo de busca por `buscaRef`.                                  |
| 35  | Rodapé do cartão do Magic Up não preenche até embaixo          | **corrigido** | `MagicUpResultsGrid.tsx:48,89`: coluna `flex flex-col h-full` no cartão.                                                                       |
| 36  | Teste da tela de redefinir senha falha ao acaso                | **corrigido** | `ResetPassword.tsx:22-30`: a checagem de link roda uma vez em `useEffect`, sem corrida com o redirecionamento.                                 |
| 37  | Selo de vistas aprovadas quebra em três linhas e vaza da barra | **corrigido** | `EditorTopBar.tsx:71`: o selo ganhou `shrink-0` e `whitespace-nowrap` e fica em uma linha só.                                                  |
| 38  | Tela de modelos dá duas instruções diferentes e mistura termos | **corrigido** | `MockupTemplates.tsx`: o estado vazio e a dica falam o mesmo caminho ("No Studio, use o botão Salvar como modelo") e só usam o termo "modelo". |
| 39  | Catálogo vazio é apresentado como catálogo fora do ar          | **corrigido** | `MockupProductStep.tsx:62-74`: `productsError` tem `ErrorState` próprio e lista vazia tem `EmptyState` separado.                               |
| 40  | Botões e caixa de seleção cobrem os selos dos cartões          | **corrigido** | `DamCollectionsPage.tsx:183,227`: controles com `z-base` em `bg-background/80`, sem cobrir o selo.                                             |
| 41  | Espaço dobrado entre ícone e texto nos botões da Biblioteca    | **corrigido** | `DamLibraryHeader.tsx:82-110`: espaçamento por `gap-*` em vez de margem mais gap.                                                              |
| 42  | Catálogo encosta nas bordas da tela no celular                 | **corrigido** | `CatalogPage.tsx:147-150`: cabeçalho com `flex-col sm:flex-row` e respiro do `PageTitle`.                                                      |
| 43  | Aviso que surge com janela aberta consome o primeiro Esc       | **corrigido** | `App.tsx:7` usa `sonner` (o `toaster` antigo, que escutava Esc, foi removido na PR #349).                                                      |

## Fechamento

| Contagem   |        |
| ---------- | ------ |
| Média      | 28     |
| Baixa      | 15     |
| **Total**  | **43** |
| Corrigido  | 41     |
| Dispensado | 2      |
| Aberto     | 0      |

Os 13 que estavam abertos são todos de apresentação ou de foco de teclado — nenhum
bloqueava fluxo de negócio, derrubava tela ou perdia dado. Fechados na PR de
correção dos abertos; a prova em tela de cada fluxo segue no E413.
