# PLANO DE 150 ETAPAS — Promo Design V2

Cada etapa é um ajuste que cabe em uma PR. O porquê e as medidas estão em [AUDITORIA.md](AUDITORIA.md); os valores, em [PADRAO-ALVO.md](PADRAO-ALVO.md). Evidências conferidas no commit `d4ece96`: as linhas podem andar conforme as etapas entram, então procure pelo trecho citado.

**Como executar:** uma etapa por branch e por PR, na ordem, respeitando "Depende de". Medida de tela se confere com o app aberto na largura indicada. Ao terminar, troque `[ ]` por `[x]` no Status.

## Índice por onda

| Onda                            | Etapas  | De – até    |
| ------------------------------- | ------- | ----------- |
| 1 Quebras de design             | 28      | E001 – E028 |
| 2 Fundação                      | 14      | E029 – E042 |
| 3 Fontes e proporções globais   | 16      | E043 – E058 |
| 4 Componentes base              | 18      | E059 – E076 |
| 5 Telas das tarefas frequentes  | 17      | E077 – E093 |
| 6 Demais telas                  | 14      | E094 – E107 |
| 7 Estados e retorno             | 14      | E108 – E121 |
| 8 Navegação e acessibilidade    | 16      | E122 – E137 |
| 9 Responsivo, textos e formatos | 9       | E138 – E146 |
| 10 Blindagem                    | 4       | E147 – E150 |
| **Total**                       | **150** |             |

| Tipo         | Etapas  |
| ------------ | ------- |
| Correção     | 65      |
| Padronização | 44      |
| Ajuste       | 41      |
| **Total**    | **150** |

Impacto: 85 alto, 60 médio, 5 baixo. Esforço: 66 pequeno, 69 médio, 15 grande. NÃO VERIFICADO VISUALMENTE: 5 etapa(s) (E040, E147, E148, E149, E150), baseadas só em leitura de código.

## As 15 primeiras, se só der para fazer 15

Nesta ordem nenhuma depende de etapa que ficou de fora.

| #   | Etapa                                                                                 | O que o usuário percebe                                                                                               |
| --- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| 1   | [E122](#e122) Fazer o Esc fechar só a camada aberta                                   | Apertar Esc fecha a janela e a pessoa continua na mesma tela, com o que estava fazendo.                               |
| 2   | [E001](#e001) Permitir que a área principal encolha para acabar com a rolagem lateral | A tela cabe na largura e os botões da direita voltam a aparecer.                                                      |
| 3   | [E002](#e002) Decidir o modo celular pela media query, não pela largura inflada       | No celular a tela abre com o menu recolhido e o conteúdo usa a largura toda.                                          |
| 4   | [E123](#e123) Trocar o menu do celular por gaveta que responde ao toque               | No celular dá para abrir os módulos, ver as notificações e sair da conta.                                             |
| 5   | [E004](#e004) Fazer o painel direito do editor de mockup rolar até o fim              | Quem monta o mockup consegue chegar às opções de exportação e à arte final.                                           |
| 6   | [E006](#e006) Manter os botões dentro do card de cliente, todos com a mesma altura    | Editar e excluir passam a agir sempre no cliente certo, e os cards ficam alinhados.                                   |
| 7   | [E007](#e007) Quebrar em linhas o cabeçalho da Biblioteca                             | O botão de enviar arquivo aparece logo ao abrir, e a primeira fileira de arquivos cabe na tela.                       |
| 8   | [E011](#e011) Mostrar a arte na proporção certa na aprovação, com zoom do conjunto    | O cliente aprova a arte como ela é, no celular e com zoom.                                                            |
| 9   | [E070](#e070) Usar um só estado vazio em todas as listas                              | Quando não há nada na lista, a tela diz o motivo e oferece o botão para o próximo passo.                              |
| 10  | [E108](#e108) Mostrar erro com Tentar novamente nas telas de OS                       | Ninguém recria, duplica ou sobrescreve uma OS por causa de uma falha de conexão: a tela avisa e deixa tentar de novo. |
| 11  | [E109](#e109) Mostrar erro e busca sem resultado em Dashboard, Clientes e Catálogo    | A pessoa sabe se a conexão caiu, se a busca não achou ou se ainda não há cadastro, e tem um botão para cada caso.     |
| 12  | [E030](#e030) Escurecer a cor primária e o anel de foco no tema claro                 | No tema claro os botões principais, os links e a marca de foco ficam fáceis de ler.                                   |
| 13  | [E029](#e029) Definir os 8 papéis de texto no Tailwind                                | Abre caminho para título, texto e legenda terem o mesmo tamanho em todas as telas.                                    |
| 14  | [E044](#e044) Subir para 12 px todo texto de 10 px                                    | Data de entrega, quantidade, situação da OS e rótulos dos painéis ficam legíveis em notebook comum.                   |
| 15  | [E056](#e056) Compactar o rodapé do menu lateral para mostrar mais telas              | O dobro de telas fica à vista no menu, sem rolar, e nada muda de lugar nem de nome.                                   |

## Onda 1 — Quebras de design

<a id="e001"></a>

### E001 — Permitir que a área principal encolha para acabar com a rolagem lateral

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A área principal cresce junto com o conteúdo e a página inteira rola para o lado: em 1366 px sobram 1634 px na Pré-visualização, 432 px no Banco de Prompts e 62 px no editor de mockup.
- Usuário percebe: A tela cabe na largura e os botões da direita voltam a aparecer.
- Evidência: `src/components/AppLayout.tsx:129` · `src/components/AppLayout.tsx:152` · `src/features/mockup/pages/MockupEditor.tsx:578` · `src/features/dam/pages/DamPreviewPage.tsx:435` (4 recipientes flexíveis sem largura mínima zero, em 3 arquivos; os 2 do AppLayout valem para todas as telas com menu)
- Mudança: Acrescentar min-w-0 logo depois de flex-1 nos quatro recipientes: AppLayout.tsx:129 `flex-1 pt-14` → `flex-1 min-w-0 pt-14`; AppLayout.tsx:152 `flex-1 transition-all ...` → `flex-1 min-w-0 transition-all ...`; MockupEditor.tsx:578 `flex-1 flex flex-col` → `flex-1 min-w-0 flex flex-col`; DamPreviewPage.tsx:435 `flex-1 relative flex flex-col bg-muted/20 overflow-hidden` → `flex-1 min-w-0 relative flex flex-col bg-muted/20 overflow-hidden`. Nada mais muda: as faixas que já têm overflow-x-auto (como as categorias do Banco de Prompts) passam a rolar dentro de si.
- Arquivos: `src/components/AppLayout.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/dam/pages/DamPreviewPage.tsx`
- Aceite: No console, `document.documentElement.scrollWidth - innerWidth` vale 0 em /magicup/prompts, /dam/preview e /mockup/editor a 1366x768, em /dam/preview a 1920x1080 e em /mockup/compare a 375x812 com duas versões escolhidas. A faixa de categorias do Banco de Prompts continua rolando com a roda ou o toque. Comando: `grep -hE 'flex-1 min-w-0' src/components/AppLayout.tsx src/features/mockup/pages/MockupEditor.tsx src/features/dam/pages/DamPreviewPage.tsx | wc -l` devolve hoje `0` e deve devolver `4`.
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [x]

<a id="e002"></a>

### E002 — Decidir o modo celular pela media query, não pela largura inflada

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Num celular de 375 px, 14 telas abrem com o menu fixo de computador, de 240 px (64% da largura), porque o código lê uma largura que o próprio conteúdo largo aumenta para até 1500 px.
- Usuário percebe: No celular a tela abre com o menu recolhido e o conteúdo usa a largura toda.
- Evidência: `src/hooks/use-mobile.tsx:6` · `src/hooks/use-mobile.tsx:11` · `src/hooks/use-mobile.tsx:14` (2 leituras de window.innerWidth em 1 arquivo; 14 de 40 telas com menu afetadas em 375 px)
- Mudança: Em src/hooks/use-mobile.tsx: criar a constante `const MOBILE_QUERY = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`;` e usá-la no `matchMedia` da linha 9; linha 6, `React.useState<boolean | undefined>(undefined)` → `React.useState(() => window.matchMedia(MOBILE_QUERY).matches)`, para a primeira pintura já sair certa; linhas 11 e 14, `setIsMobile(window.innerWidth < MOBILE_BREAKPOINT)` → `setIsMobile(mql.matches)`; retorno `!!isMobile` → `isMobile`. O nome do hook, o limite de 768 px e quem o usa (AppLayout, MockupEditor, ColumnSelector) não mudam.
- Arquivos: `src/hooks/use-mobile.tsx`
- Aceite: Com emulação de celular em 375x812, as 14 telas (/mockup/new, /mockup/editor, OS nova, OS aberta, /magicup/prompts, personagens do Video Studio, configurações, guia da marca, /dam, lixeira, /dam/preview, auditoria, documentação e organização) têm o botão `[aria-label="Abrir menu"]` e nenhum `aside[aria-label="Barra lateral principal"]` antes de abrir o menu. Em 1366 px o menu lateral continua fixo. Comando: `grep -c 'window.innerWidth' src/hooks/use-mobile.tsx` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e003"></a>

### E003 — Descontar a faixa da trilha da altura das telas

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 14 telas pedem a altura inteira da janela abaixo de uma faixa de 64 px e outras 4 forçam essa altura mínima: a página mede 832 px numa janela de 768 e ganha uma segunda barra de rolagem.
- Usuário percebe: Cada tela tem uma só barra de rolagem e os botões de baixo deixam de ficar cortados.
- Evidência: `src/features/mockup/pages/MockupEditor.tsx:547` · `src/features/magic-up/pages/MagicUpGenerate.tsx:139` · `src/features/video/pages/VideoNew.tsx:227` · `src/features/service-orders/pages/ServiceOrderList.tsx:301` · `src/components/AppLayout.tsx:154` · `src/components/AppSidebar.tsx:219` (14 h-screen e 4 min-h-screen em 18 páginas dentro do menu; largura do menu escrita 4 vezes em 2 arquivos)
- Mudança: 1) Em src/index.css, dentro do `:root` escuro (que vale para os dois temas), criar os tokens com os valores medidos hoje: `--app-topbar: 8.5rem;` e `--app-sidebar: 15rem;`; logo depois do bloco `.light`, ainda em `@layer base`, acrescentar `@media (min-width: 768px) { :root { --app-topbar: 4rem; } }` e `[data-sidebar="collapsed"] { --app-sidebar: 4rem; }`. Os valores finais da faixa (2.5rem e 3.5rem) entram na E057, só trocando o token. 2) Nas 14 telas de altura cheia, `h-screen` → `h-[calc(100dvh-var(--app-topbar))]`, mantendo o resto da classe: MockupNew:90, MockupEditor:547, MagicUpGenerate:139, MagicUpHistory:207, MagicUpFavorites:36, MagicUpStyles:106, MagicUpJobs:95, VideoNew:227, VideoMoodboard:143, VideoPhotodump:123, VideoCinema:132, VideoInspiration:223, CharacterStudio:194 e ArchitectureDocs:12. 3) Em MagicUpStyles:117, `flex-1 overflow-y-auto p-4 space-y-6` → `relative flex-1 overflow-y-auto p-4 space-y-6`, para os textos ocultos dos botões não somarem mais 6 px à página. 4) Em ServiceOrderList:301, ServiceOrder:491, ServiceOrderDashboard:90 e Settings:386, `min-h-screen bg-background` → `bg-background` (o AppLayout já garante a altura). 5) Largura do menu num token só: em AppSidebar:218-221 trocar `motion.aside` por `aside` (abertura e fechamento, linha 477), tirar `animate` e `transition`, somar `data-sidebar={collapsed ? "collapsed" : "open"}` e as classes `w-[var(--app-sidebar)] transition-[width] duration-200`; em AppLayout:150-153 somar ao `<main>` `data-sidebar={collapsed ? "collapsed" : "open"}` e trocar `${collapsed ? "ml-16" : "ml-[240px]"}` por `ml-[var(--app-sidebar)] duration-200`. A Pré-visualização (DamPreviewPage:350) fica para a E009, que usa o mesmo token.
- Arquivos: `src/index.css`, `src/components/AppLayout.tsx`, `src/components/AppSidebar.tsx`, `src/features/mockup/pages/MockupNew.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/pages/MagicUpStyles.tsx`, `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/VideoMoodboard.tsx`, `src/features/video/pages/VideoPhotodump.tsx`, `src/features/video/pages/VideoCinema.tsx`, `src/features/video/pages/VideoInspiration.tsx`, `src/features/video/pages/CharacterStudio.tsx`, `src/pages/ArchitectureDocs.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/pages/Settings.tsx`
- Aceite: Em 1366x768 e 1920x1080, `document.documentElement.scrollHeight === innerHeight` nas 14 telas de altura cheia e na lista de OS sem nenhuma ordem. No painel de OS sem nenhuma ordem a igualdade vale a 1920x1080; a 1366x768 ele rola só porque o próprio conteúdo passa da janela. O menu mede 240 px aberto e 64 px recolhido, e a borda esquerda do conteúdo encosta nele nos dois casos. Comando: `grep -rhoE '(min-)?h-screen' src/features/video src/features/magic-up src/features/service-orders src/features/mockup/pages/MockupNew.tsx src/features/mockup/pages/MockupEditor.tsx src/pages/Settings.tsx src/pages/ArchitectureDocs.tsx | wc -l` devolve hoje `18` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: —
- Status: [x]

<a id="e004"></a>

### E004 — Fazer o painel direito do editor de mockup rolar até o fim

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O painel direito do editor tem 1557 px de conteúdo e a mesma altura, então não rola: em 1440x900 o botão Exportar PNG fica em 1549 px, fora do alcance do mouse.
- Usuário percebe: Quem monta o mockup consegue chegar às opções de exportação e à arte final.
- Evidência: `src/features/mockup/components/EditorRightPanel.tsx:200` · `src/features/mockup/pages/MockupEditor.tsx:567` · `src/features/mockup/pages/MockupEditor.tsx:956` (1 painel; mesmo defeito medido em 1366x768, 1440x900 e 1920x1080)
- Mudança: Em EditorRightPanel.tsx:200, `w-64 bg-card border-l border-border flex flex-col overflow-y-auto` → `w-64 h-full bg-card border-l border-border flex flex-col overflow-y-auto`. O invólucro da linha 956 do MockupEditor já tem altura definida e não muda.
- Arquivos: `src/features/mockup/components/EditorRightPanel.tsx`
- Aceite: Em /mockup/editor a 1366x768, 1440x900 e 1920x1080, o elemento `aside[aria-label="Painel de propriedades"]` tem `clientHeight` menor que `scrollHeight` e, rolando com a roda do mouse, o botão de exportar PNG do fim do painel aparece inteiro. Comando: `grep -c 'w-64 h-full bg-card' src/features/mockup/components/EditorRightPanel.tsx` devolve hoje `0` e deve devolver `1`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e005"></a>

### E005 — Quebrar em linhas as barras do Studio e do editor de mockup

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: No celular de 375 px a barra do editor precisa de 1090 px e a do Mockup Studio leva o botão PNG HD até 798 px, tudo numa linha que não quebra.
- Usuário percebe: No celular dá para tocar em salvar, exportar e aprovar sem arrastar a tela para o lado.
- Evidência: `src/features/mockup/components/EditorTopBar.tsx:48` · `src/features/mockup/components/EditorTopBar.tsx:51` · `src/features/mockup/components/EditorTopBar.tsx:86` · `src/features/mockup/components/MockupTopBar.tsx:49` · `src/features/mockup/components/MockupTopBar.tsx:72` (2 barras em 2 arquivos, com até 7 botões cada)
- Mudança: Barra externa (EditorTopBar:48 e MockupTopBar:49): `h-12 bg-card border-b border-border flex items-center justify-between px-4 shrink-0` → `min-h-12 bg-card border-b border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 shrink-0`; grupo da esquerda: em MockupTopBar:50, `flex items-center gap-3` → `flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1`; em EditorTopBar:51, a mesma troca e mais `md:flex-1 md:basis-96 md:flex-nowrap`, para o nome do produto encolher em vez de empurrar os botões para a segunda linha; grupo de botões (EditorTopBar:86 e MockupTopBar:72): `flex items-center gap-2` → `flex flex-wrap items-center gap-2`; nome do produto (EditorTopBar:64): somar `min-w-0 truncate` e `title={productName}`; título (61) e aviso de salvamento (69) do editor: somar `shrink-0`. Mesmos botões, mesma ordem, mesmos textos.
- Arquivos: `src/features/mockup/components/EditorTopBar.tsx`, `src/features/mockup/components/MockupTopBar.tsx`
- Aceite: Em 375x812, em /mockup/editor e nas etapas Produto, Área e Canvas de /mockup/new, a barra tem `scrollWidth === clientWidth` e todo botão dela termina antes de 375 px. Em 1366 e 1920 px, sem o selo Todas as vistas aprovadas, as duas barras continuam com uma linha e cerca de 48 px de altura; no editor isso vale também com um produto de 36 letras, cujo nome termina em reticências quando falta espaço. Comando: `grep -hE 'className="h-12 bg-card border-b' src/features/mockup/components/EditorTopBar.tsx src/features/mockup/components/MockupTopBar.tsx | wc -l` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E001, E002
- Status: [x]

<a id="e006"></a>

### E006 — Manter os botões dentro do card de cliente, todos com a mesma altura

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A fileira de 5 botões mede 561 px num card de 335 px e invade o vizinho: clicar em Excluir no 1º cliente aciona Contatos do 2º, e em 1366 px a página rola 194 px para o lado.
- Usuário percebe: Editar e excluir passam a agir sempre no cliente certo, e os cards ficam alinhados.
- Evidência: `src/features/clients/pages/ClientsPage.tsx:240` · `src/features/clients/pages/ClientsPage.tsx:243` · `src/features/clients/pages/ClientsPage.tsx:250` · `src/features/clients/pages/ClientsPage.tsx:270` · `src/features/clients/pages/ClientsPage.tsx:275` (5 botões por card, em todos os cards; sobra de 194 px em 1366, 223 em 1280 e 308 em 1024)
- Mudança: Card (linha 240): `p-4 border rounded-md space-y-2 bg-card` → `flex h-full flex-col gap-2 p-4 border rounded-md bg-card`. Bloco do nome (242-245): `<div>` → `<div className="min-w-0">`; nome `font-semibold` → `font-semibold truncate` com `title={c.name}`; empresa `text-sm text-muted-foreground` → `text-sm text-muted-foreground truncate` com `title={c.company}`; etiqueta Inativo com `className="shrink-0"` e a linha 241 com `gap-2`. Fileira (250): `flex gap-2 pt-2` → `mt-auto flex flex-wrap items-center gap-1 pt-2`. Ficam à vista Brand e Contatos; Resumo PDF, Editar e Excluir vão para um `DropdownMenu` (de @/components/ui/dropdown-menu), igual ao da lista de OS: gatilho `<Button variant="ghost" size="icon" className="ml-auto h-9 w-9" aria-label={`Ações de ${c.name}`}><MoreHorizontal /></Button>`, conteúdo `align="end"` com um `DropdownMenuItem` por ação, na mesma ordem, cada um com o ícone e o onClick de hoje. Editar segue atrás de canEdit e Excluir atrás de canDelete, este depois de um `DropdownMenuSeparator` e com `className="text-destructive"`.
- Arquivos: `src/features/clients/pages/ClientsPage.tsx`
- Aceite: Em /clients a 375, 1024, 1366 e 1920 px, todo botão fica dentro da borda do próprio card e `document.documentElement.scrollWidth === innerWidth`. Com um cliente de nome e empresa de 80 caracteres, os botões de uma mesma fileira têm o mesmo topo. Abrir o menu do 1º card e escolher Editar abre o 1º cliente. Comando: `grep -c 'className="flex gap-2 pt-2"' src/features/clients/pages/ClientsPage.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e007"></a>

### E007 — Quebrar em linhas o cabeçalho da Biblioteca

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Até 12 controles numa linha que não quebra somam 1872 px: em 1366 px a página rola 506 px para o lado, Novo asset fica fora da tela, o título se espreme em 149 px e nenhum dos 24 arquivos aparece inteiro.
- Usuário percebe: O botão de enviar arquivo aparece logo ao abrir, e a primeira fileira de arquivos cabe na tela.
- Evidência: `src/features/dam/components/DamLibraryHeader.tsx:81` · `src/features/dam/components/DamLibraryHeader.tsx:84` · `src/features/dam/components/DamLibraryHeader.tsx:91` · `src/features/dam/components/DamLibraryHeader.tsx:195` · `src/features/dam/components/SavedSearchesMenu.tsx:274` · `src/features/dam/components/AssetCard.tsx:39` (1 cabeçalho com até 12 controles; 0 de 24 arquivos inteiros em 1366x768; 2 alturas de botão na mesma linha (36 e 40 px))
- Mudança: 1) DamLibraryHeader: `<header className="flex items-center justify-between gap-4">` → `<header className="space-y-3">` com duas linhas. Linha 1, `flex flex-wrap items-center justify-between gap-4`: o bloco do título com `min-w-0`, o ícone com `w-6 h-6 shrink-0` e, à direita, `<div className="flex items-center gap-2">` com Novo asset e o botão Redefinir. Linha 2, `flex flex-wrap items-center gap-2`: os demais controles, na ordem de hoje. 2) Altura única de 36 px: SavedSearchesMenu:274 `size="default"` → `size="sm"`; Novo asset `<Button onClick={onOpenUpload}>` → `<Button size="sm" onClick={onOpenUpload}>`; Redefinir mantém `size="icon"` e ganha `className="h-9 w-9"`. 3) DamLibraryPage: envolver o cabeçalho, a linha de busca, os tipos e as Tags em `<div className="space-y-3">`, mantendo `space-y-6` entre esse bloco e a grade; pôr os tipos (linhas 188-211) e o `TagFilter` (213-221) dentro de um mesmo `<div className="flex flex-wrap items-center gap-2">`, com os selos de tipo direto nele, sem o `<div className="flex flex-wrap gap-2">` de hoje. 4) Miniatura 4:3: AssetCard:39 `aspect-square` → `aspect-[4/3]` e AssetGridSkeleton:50 `aspect-square w-full` → `aspect-[4/3] w-full`. Nenhum filtro sai nem muda de função; os data-testid ficam.
- Arquivos: `src/features/dam/components/DamLibraryHeader.tsx`, `src/features/dam/components/SavedSearchesMenu.tsx`, `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/components/AssetCard.tsx`, `src/features/dam/components/AssetGridSkeleton.tsx`
- Aceite: Em /dam a 375, 1366 e 1920 px não há controle do cabeçalho fora da janela e Novo asset está visível sem rolar. Em 1366x768 o título ocupa uma linha, o ícone mede 24x24 px, todos os botões e seletores do cabeçalho medem 36 px de altura e a primeira fileira de arquivos aparece inteira, com o nome. Comando: `grep -c 'className="flex flex-wrap' src/features/dam/components/DamLibraryHeader.tsx` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e008"></a>

### E008 — Quebrar em linhas o cabeçalho do guia da marca

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Cinco botões espremem o título do guia da marca numa coluna de 125 px: em 1366 px ele quebra em 2 linhas e o subtítulo em 3 a 8, e em 375 px a página chega a 1131 px de largura.
- Usuário percebe: O nome da tela é lido numa linha e os botões ficam todos à vista.
- Evidência: `src/features/dam/pages/BrandGuidelinesPage.tsx:515` · `src/features/dam/pages/BrandGuidelinesPage.tsx:527` · `src/features/dam/pages/BrandHistoryPage.tsx:140` (1 cabeçalho com 5 botões; 1 ícone de título que encolhe de 20 para cerca de 6 px em 375 px)
- Mudança: BrandGuidelinesPage:515 `flex items-center justify-between` → `flex flex-wrap items-end justify-between gap-4`; BrandGuidelinesPage:527 `flex items-center gap-2` → `flex flex-wrap items-center gap-2`; BrandHistoryPage:140 `h-5 w-5` → `h-5 w-5 shrink-0`. O ícone do título da Biblioteca, com o mesmo defeito, é corrigido na E007. Botões, ordem e textos não mudam.
- Arquivos: `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/features/dam/pages/BrandHistoryPage.tsx`
- Aceite: Em /clients/:id/brand a 1366 e 1920 px o título ocupa uma linha (cerca de 32 px de altura); a 375 px os cinco botões terminam antes da borda da janela. Em /clients/:id/brand/history a 375 px o ícone do título mede 20x20 px. Comando: `grep -cE 'flex flex-wrap items-(end justify-between gap-4|center gap-2)"' src/features/dam/pages/BrandGuidelinesPage.tsx` devolve hoje `0` e deve devolver `2`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E001
- Status: [x]

<a id="e009"></a>

### E009 — Encaixar a imagem da Pré-visualização na altura da janela

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A Pré-visualização mede 922 px numa janela de 768, então as miniaturas ficam fora da vista, e a ficha do arquivo (177x73 px) cobre o canto da arte.
- Usuário percebe: A arte, as setas e as miniaturas aparecem juntas, sem nada por cima da imagem.
- Evidência: `src/features/dam/pages/DamPreviewPage.tsx:350` · `src/features/dam/pages/DamPreviewPage.tsx:427` · `src/features/dam/components/PreviewStage.tsx:162` · `src/features/dam/components/PreviewStage.tsx:164` · `src/features/dam/components/PreviewStage.tsx:274` (1 tela, 2 arquivos; 922 px em 768 e 1144 px em 1080)
- Mudança: DamPreviewPage:350 `min-h-screen bg-background flex flex-col` → `h-[calc(100dvh-var(--app-topbar))] bg-background flex flex-col` (token criado na E003); DamPreviewPage:427 `flex-1 flex overflow-hidden` → `flex-1 min-h-0 flex overflow-hidden`; PreviewStage:162 somar `min-h-0`; barra de dados (PreviewStage:164) deixa de flutuar: `absolute top-3 left-3 right-3 z-10 flex items-start justify-between gap-3 pointer-events-none` → `flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-2`; a ficha (165) `bg-background/90 backdrop-blur-sm border border-border rounded-lg p-3 max-w-md pointer-events-auto shadow-md` → `min-w-0 max-w-md` e a linha 169 `mt-1.5` → `mt-1`; o grupo de botões (185) `flex items-center gap-1.5 bg-background/90 backdrop-blur-sm border border-border rounded-lg p-1 pointer-events-auto shadow-md` → `flex flex-wrap items-center gap-2`; área da imagem (274) `flex-1 overflow-auto flex items-center justify-center p-12` → `flex-1 min-h-0 overflow-auto flex items-center justify-center px-16 pt-4 pb-12`, espaço em que cabem as setas de 40 px e o contador. Setas, contador, atalhos e zoom não mudam.
- Arquivos: `src/features/dam/pages/DamPreviewPage.tsx`, `src/features/dam/components/PreviewStage.tsx`
- Aceite: Em /dam/preview a 1366x768 e 1920x1080, `document.documentElement.scrollHeight === innerHeight`, e imagem, setas, contador e tira de miniaturas aparecem juntos sem rolar. No modo Ajustar, os retângulos da barra, das setas e do contador não se cruzam com o da imagem. Comando: `grep -hE 'min-h-screen|absolute top-3 left-3 right-3' src/features/dam/pages/DamPreviewPage.tsx src/features/dam/components/PreviewStage.tsx | wc -l` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: M
- Depende de: E001, E003
- Status: [x]

<a id="e010"></a>

### E010 — Caber as três ações dentro do cartão de rascunho

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: As três ações pedem 330 px num espaço de 232: em 1366 px o botão Excluir começa em 798 px num cartão que termina em 795 px e some nos 14 rascunhos.
- Usuário percebe: Volta a ser possível excluir um rascunho direto no cartão.
- Evidência: `src/features/mockup/pages/MockupDrafts.tsx:193` · `src/features/mockup/pages/MockupDrafts.tsx:197` · `src/features/mockup/pages/MockupDrafts.tsx:213` · `src/features/mockup/pages/MockupDrafts.tsx:221` (3 ações por cartão; 14 de 14 cartões com Excluir fora em 1366 px)
- Mudança: Fileira (193): `flex gap-1 mt-2 ...` → `flex flex-wrap items-center gap-1 mt-2 ...`, mantendo as classes de aparecer ao passar o mouse (a E133 trata delas). Editar continua com texto, `className="h-7 text-xs gap-1"` → `className="h-8 text-xs gap-1"`. O botão de modelo (202-214) vira só ícone: `size="icon" className="h-8 w-8"`, `aria-label="Usar como modelo"`, `title={draft.isTemplate ? "Deixar de usar como modelo" : "Usar como modelo"}`, mantendo `aria-pressed`, `disabled` e a estrela cheia quando ativo, sem o texto da linha 213. O botão de excluir (215-222) vira só ícone: `size="icon" className="h-8 w-8 text-destructive"`, `aria-label={`Excluir rascunho ${draft.name}`}` e `title="Excluir rascunho"`, sem o texto. A confirmação de exclusão não muda.
- Arquivos: `src/features/mockup/pages/MockupDrafts.tsx`
- Aceite: Na tela de rascunhos a 375, 1366 e 1920 px, com o mouse sobre um cartão comum e sobre um marcado como modelo, os três botões ficam inteiros dentro da borda do cartão e Excluir abre a confirmação. Comando: `grep -c 'size="icon"' src/features/mockup/pages/MockupDrafts.tsx` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e011"></a>

### E011 — Mostrar a arte na proporção certa na aprovação, com zoom do conjunto

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O quadro da arte tem 420x420 px fixos e no celular encolhe só na largura (293x420), tirando a logo do lugar; e no zoom de 200% só a logo cresce, não o produto.
- Usuário percebe: O cliente aprova a arte como ela é, no celular e com zoom.
- Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:334` · `src/features/mockup/pages/ClientApprovalPage.tsx:326` · `src/features/mockup/pages/ClientApprovalPage.tsx:356` · `src/features/mockup/pages/ClientApprovalPage.tsx:359` · `src/features/mockup/pages/MockupCompare.tsx:10` (1 moldura fixa e 1 controle de zoom de 50% a 200% em 7 passos)
- Mudança: Mover o `ScaledCanvas` do Comparador para `src/features/mockup/components/ScaledCanvas.tsx`, exportado, com as props `size: number`, `zoom?: number` (padrão 100) e `children`. Ele mede a largura disponível com o mesmo ResizeObserver, calcula `escala = Math.min(1, largura / size) * zoom / 100` e desenha três camadas: medidor `w-full`; dentro dele, caixa `mx-auto` com largura e altura `size * escala`; dentro dela, `div` de `size` por `size` com `transform: scale(escala)` e `transformOrigin: "top left"`. Em MockupCompare, apagar a versão local e usar `<ScaledCanvas size={CANVAS_SIZE}>`. Em ClientApprovalPage: linha 326 `flex items-center justify-center overflow-auto p-6` → `overflow-auto p-6`; envolver a moldura da linha 332 em `<ScaledCanvas size={420} zoom={zoom}>`; na moldura, trocar `style={{ width: 420, height: 420 }}` por `h-full w-full` na classe; no div da logo, remover `transform` e `transformOrigin` (linhas 359-360). left, top e largura da logo continuam como estão, porque o quadro interno mede sempre 420x420.
- Arquivos: `src/features/mockup/components/ScaledCanvas.tsx`, `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/mockup/pages/MockupCompare.tsx`
- Aceite: Em /mockup/approve/:token a 375 px, em 100%, a moldura tem largura igual à altura (diferença de até 1 px) e a posição da logo, dividida pelo lado da moldura, é a mesma medida em 1366 px. Em 200% a razão entre a largura da logo e a do produto é a mesma de 100%, e dá para rolar até os quatro cantos. O Comparador fica igual ao de hoje em 375 e 1366 px. Comando: `grep -cE 'width: 420, height: 420|zoom / 100' src/features/mockup/pages/ClientApprovalPage.tsx` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: —
- Status: [x]

<a id="e012"></a>

### E012 — Liberar a rolagem do painel esquerdo de Gerar Imagem

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Depois de escolher um produto, o gerador de campanha e as inspirações ficam espremidos em 24 px de altura para 1245 px de conteúdo.
- Usuário percebe: Objetivo, tom, público e inspirações voltam a ser usáveis com um produto escolhido.
- Evidência: `src/features/magic-up/components/MagicUpLeftPanel.tsx:49` · `src/features/magic-up/components/MagicUpLeftPanel.tsx:185` · `src/features/magic-up/components/InspirationGallery.tsx:65` · `src/features/magic-up/components/InspirationGallery.tsx:66` (1 painel com 2 rolagens internas; 12 inspirações na galeria)
- Mudança: MagicUpLeftPanel:49 `overflow-hidden` → `overflow-y-auto`, para o painel inteiro rolar; MagicUpLeftPanel:185 `p-3 flex-1 overflow-auto` → `p-3`; InspirationGallery:65 `grid grid-cols-2 gap-1.5 max-h-[300px] overflow-y-auto pr-1` → `grid grid-cols-2 gap-2`; na galeria, criar `const [showAll, setShowAll] = useState(false)`, desenhar `(showAll ? filtered : filtered.slice(0, 6))` e, abaixo da grade, quando `filtered.length` passar de 6, `<Button variant="outline" size="sm" className="w-full" onClick={() => setShowAll(!showAll)}>` com o texto `Ver mais` ou `Ver menos` (importar `Button` de @/components/ui/button, que o arquivo ainda não usa). Busca e categorias seguem filtrando a lista inteira. A largura do painel no celular fica para a E139.
- Arquivos: `src/features/magic-up/components/MagicUpLeftPanel.tsx`, `src/features/magic-up/components/InspirationGallery.tsx`
- Aceite: Em /magicup/generate a 1366x768, com um produto escolhido, o painel esquerdo tem um só elemento com `scrollHeight` maior que `clientHeight` e rolagem (o próprio painel); rolando até o fim aparecem os campos da campanha, 6 inspirações, o botão Ver mais e os detalhes do produto. Comando: `grep -hE 'max-h-\[300px\]|p-3 flex-1 overflow-auto' src/features/magic-up/components/InspirationGallery.tsx src/features/magic-up/components/MagicUpLeftPanel.tsx | wc -l` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e013"></a>

### E013 — Tirar os botões de cima do texto do prompt em Gerar Imagem

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Três botões flutuam sobre o campo de 96 px do prompt e cobrem da terceira linha em diante; em 375 px eles invadem o painel ao lado.
- Usuário percebe: Dá para ler e editar o prompt inteiro antes de gerar.
- Evidência: `src/features/magic-up/pages/MagicUpGenerate.tsx:181` · `src/features/magic-up/pages/MagicUpGenerate.tsx:190` · `src/features/magic-up/pages/MagicUpGenerate.tsx:192` · `src/features/magic-up/pages/MagicUpGenerate.tsx:217` (1 campo com 3 botões sobrepostos)
- Mudança: Linha 181 `flex-1 relative` → `flex-1 min-w-0`; linha 190 `w-full h-24` → `w-full h-28` (112 px, 4 linhas), sem mexer no resto da classe; linha 192 `absolute bottom-3 right-3 flex gap-2` → `mt-2 flex flex-wrap justify-end gap-2`; nos três botões tirar `h-7 text-xs gap-1` e `h-7 text-xs gap-1.5`, ficando `size="sm"` puro (36 px, texto 14); em Gerar sobra `className="bg-gradient-primary text-primary-foreground"`, que a E060 troca por cor cheia. Ordem, textos e ações não mudam.
- Arquivos: `src/features/magic-up/pages/MagicUpGenerate.tsx`
- Aceite: Em /magicup/generate a 375, 1366 e 1920 px, o retângulo de cada botão (Prompts, Gerar lote, Gerar) não cruza o do campo de texto; em 1366 px um prompt de 4 linhas aparece inteiro. Comando: `grep -c 'absolute bottom-3 right-3' src/features/magic-up/pages/MagicUpGenerate.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e014"></a>

### E014 — Mostrar a prévia do vídeo no formato escolhido

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O formato vertical 9:16 é desenhado com 340x480 px no passo 2 e quase quadrado, 400x401 px, no passo 3.
- Usuário percebe: A pessoa vê o enquadramento real antes de gastar uma geração.
- Evidência: `src/features/video/components/VideoNewConstants.ts:195` · `src/features/video/components/VideoNewConstants.ts:198` · `src/features/video/pages/VideoNew.tsx:643` · `src/features/video/pages/VideoNew.tsx:683` (4 formatos e 2 prévias em 2 arquivos)
- Mudança: Em VideoNewConstants.ts:195-198, trocar a altura máxima por largura fixa: `"9:16": "aspect-[9/16] w-[225px]"` (400 px de altura), `"4:5": "aspect-[4/5] w-[288px]"` (360), `"1:1": "aspect-square w-[340px]"` (340) e `"16:9": "aspect-video w-[400px]"` (225). Em VideoNew.tsx:643 `w-full max-w-[340px]` → `max-w-full shrink-0`; em VideoNew.tsx:683 `w-full max-w-[400px]` → `max-w-full shrink-0`.
- Arquivos: `src/features/video/components/VideoNewConstants.ts`, `src/features/video/pages/VideoNew.tsx`
- Aceite: Em /video/new a 1366x768, largura dividida pela altura da caixa da prévia dá 0,56 em 9:16, 0,80 em 4:5, 1,00 em 1:1 e 1,78 em 16:9 (tolerância de 0,02), igual nos passos 2 e 3. Comando: `grep -c 'max-h-' src/features/video/components/VideoNewConstants.ts` devolve hoje `4` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e015"></a>

### E015 — Fazer o passo 3 do Novo Vídeo rolar em vez de cortar

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O passo 3 é centralizado num painel que não rola: em 1366x768 o botão Gerar Vídeo já termina em 736 px e, com o andamento aberto ou a janela menor, o topo e o botão saem da tela sem volta.
- Usuário percebe: O botão de gerar e o andamento ficam sempre ao alcance.
- Evidência: `src/features/video/pages/VideoNew.tsx:680` · `src/features/video/pages/VideoNew.tsx:683` · `src/features/video/pages/VideoNew.tsx:701` · `src/features/video/pages/VideoNew.tsx:718` (1 painel; topo e fim inalcançáveis quando o conteúdo passa da altura)
- Mudança: Linha 680 `flex-1 flex flex-col items-center justify-center p-8` → `flex-1 min-h-0 overflow-y-auto flex flex-col items-center p-6`; na caixa da prévia (683) somar `mt-auto shrink-0`; no bloco de texto e botões (701) `text-center space-y-3 max-w-md` → `text-center space-y-3 max-w-md mb-auto shrink-0`. As margens automáticas mantêm tudo centralizado quando sobra espaço e deixam rolar quando falta.
- Arquivos: `src/features/video/pages/VideoNew.tsx`
- Aceite: Em /video/new, passo 3, formato 9:16, a 1366x600: rolando para cima aparece a borda superior da prévia e rolando para baixo aparece Gerar Vídeo inteiro. A 1920x1080 o conjunto continua centralizado na vertical. Comando: `grep -c 'flex-1 flex flex-col items-center justify-center p-8' src/features/video/pages/VideoNew.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E003
- Status: [x]

<a id="e016"></a>

### E016 — Fixar o botão Pré-visualizar no pé do painel do Novo Vídeo

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Para avançar é preciso rolar o painel inteiro: o botão Pré-visualizar fica em 1960 px, no fim de 1908 px de opções, numa janela de 768.
- Usuário percebe: Quem já sabe o que quer avança com um clique, sem rolar a lista de opções.
- Evidência: `src/features/video/pages/VideoNew.tsx:453` · `src/features/video/pages/VideoNew.tsx:634` · `src/features/video/pages/VideoNew.tsx:638` (1 botão no fim de um painel com 2,6 telas de altura)
- Mudança: No painel (453), `overflow-y-auto p-4 space-y-6` → `overflow-y-auto px-4 pt-4 space-y-6`: sem o recuo de baixo, a barra encosta no pé do painel. Envolver o botão das linhas 633-639 em `<div className="sticky bottom-0 z-10 -mx-4 border-t border-border bg-background p-4">`, como último filho do painel, e trocar a classe do botão `w-full gap-2 bg-gradient-primary text-primary-foreground h-11` → `w-full` (tamanho padrão de 40 px, cor cheia). Texto, ícone e ação não mudam.
- Arquivos: `src/features/video/pages/VideoNew.tsx`
- Aceite: Em /video/new a 1366x768 e 1920x1080, ao entrar no passo 2 o botão Pré-visualizar está inteiro na tela sem rolar e a barra dele termina junto com o painel, sem opções aparecendo por baixo; rolando o painel até o fim, o campo do prompt gerado aparece todo acima dele. Comando: `grep -c 'sticky bottom-0' src/features/video/pages/VideoNew.tsx` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E003
- Status: [x]

<a id="e017"></a>

### E017 — Mostrar a cena inteira no cartão do Photodump

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: A cena pronta ocupa só 128 dos 232 px do cartão (55%), porque a imagem é limitada a 70% dentro de uma margem de 24 px.
- Usuário percebe: Dá para avaliar a cena sem precisar baixar o arquivo.
- Evidência: `src/features/video/pages/VideoPhotodump.tsx:359` · `src/features/video/pages/VideoPhotodump.tsx:363` · `src/features/video/lib/photodump-scenes.ts:494` (1 cartão repetido por cena gerada; a imagem gerada é quadrada, como o cartão)
- Mudança: VideoPhotodump:359 `aspect-square bg-surface-2 flex items-center justify-center p-6 relative` → `relative aspect-square overflow-hidden bg-surface-2`; VideoPhotodump:363 `max-w-[70%] max-h-[70%] object-contain drop-shadow-xl` → `h-full w-full object-cover`. Como a cena já nasce quadrada, nada é cortado. A camada com Baixar não muda aqui.
- Arquivos: `src/features/video/pages/VideoPhotodump.tsx`
- Aceite: Em /video/photodump a 1366 px, com cenas geradas, a imagem tem a mesma largura e a mesma altura da área quadrada do cartão (diferença de até 1 px) e nenhuma borda da cena é cortada. Comando: `grep -cF 'max-w-[70%]' src/features/video/pages/VideoPhotodump.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e018"></a>

### E018 — Desenhar as barras de cinema sobre a imagem e reduzir o palco preto

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Ligar as barras de cinema não muda nada em 1366 px, porque elas caem na área preta em volta da imagem, e em 1920 px a imagem para em 896 px com 264 px de preto acima e abaixo.
- Usuário percebe: O controle mostra o efeito que promete, numa imagem maior e sem informação falsa.
- Evidência: `src/features/video/pages/VideoCinema.tsx:180` · `src/features/video/pages/VideoCinema.tsx:184` · `src/features/video/pages/VideoCinema.tsx:238` · `src/features/video/pages/VideoCinema.tsx:241` · `src/features/video/pages/VideoCinema.tsx:55` (2 barras fora do quadro, 3 selos fixos sem valor real, 3 ajustes que não voltam ao restaurar)
- Mudança: 1) Mover o bloco `{letterbox && (...)}` das linhas 178-183 para dentro do quadro da linha 184, logo depois do grão (linha 235), trocando `h-[12%]` por `h-[12.8%]` nas duas barras, a mesma proporção 2,39:1 que a exportação já usa (linha 109). 2) Quadro (184): `relative w-full max-w-4xl aspect-video mx-auto` → `relative w-full max-w-[calc((100dvh-14rem)*1.778)] aspect-video mx-auto`. 3) Remover os três selos fixos das linhas 237-245 (`2.39:1 Anamorphic`, `24fps`, `LOG → ...`) e manter o nome do produto (247) com `rounded bg-black/70 px-2 py-1 text-xs text-white`. 4) Linha 55: `const resetAll = () => { applyPreset(GRADING_PRESETS[0]); setLighting("three-point"); setLetterbox(true); setGrain(true); };`, os mesmos valores com que a tela abre. Preto e branco ficam: fazem parte da imagem do vídeo.
- Arquivos: `src/features/video/pages/VideoCinema.tsx`
- Aceite: Em /video/cinema a 1366x768, com as barras ligadas a parte visível da imagem tem largura dividida por altura de 2,39 (tolerância de 0,03) e, desligadas, 1,78. A 1920x1080 o quadro tem ao menos 1200 px de largura. A tela não mostra 2.39:1, 24fps nem LOG. Mudar iluminação, barras e granulado e clicar em Reset devolve os três ao estado de abertura. Comando: `grep -cE '2.39:1 Anamorphic|24fps|LOG →' src/features/video/pages/VideoCinema.tsx` devolve hoje `3` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e019"></a>

### E019 — Quebrar em linhas a barra de ações da OS no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: No celular de 375 px os botões da OS precisam de 576 px numa linha que só tem 327, e a página passa 599 px da tela.
- Usuário percebe: Quem abre a OS no celular alcança Salvar, Imprimir e Download.
- Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:59` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:87` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:96` (1 barra usada em 2 telas (OS nova e OS aberta), com 4 botões e 1 seletor)
- Mudança: ServiceOrderTopBar:59 `px-6 py-3 flex items-center justify-between` → `px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-2`, mantendo o começo da classe (`sticky top-0 z-30 bg-card/80 backdrop-blur-xl border-b border-border`); ServiceOrderTopBar:87 `flex items-center gap-2` → `flex flex-wrap items-center gap-2`. Botões, ordem e textos não mudam.
- Arquivos: `src/features/service-orders/components/ServiceOrderTopBar.tsx`
- Aceite: Em /mockup/service-order e em /mockup/service-order?edit=ID a 375 px, a barra tem `scrollWidth === clientWidth` e o seletor de situação e os quatro botões terminam antes de 375 px. Em 1366 e 1920 px a barra continua numa linha só. Comando: `grep -c 'flex flex-wrap' src/features/service-orders/components/ServiceOrderTopBar.tsx` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E002
- Status: [x]

<a id="e020"></a>

### E020 — Encurtar o topo da lista de OS no celular e rolar os filtros

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: No celular de 375 px o topo da lista fica preso com 307 px, 38% da altura, e a fileira de filtros mede 496 px: a página vai a 545 px e a ordenação some à direita.
- Usuário percebe: Quem usa o celular vê mais ordens de uma vez e alcança todos os filtros.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:303` · `src/features/service-orders/pages/ServiceOrderList.tsx:304` · `src/features/service-orders/pages/ServiceOrderList.tsx:342` · `src/features/service-orders/pages/ServiceOrderList.tsx:366` · `src/features/service-orders/pages/ServiceOrderList.tsx:377` · `src/features/service-orders/pages/ServiceOrderList.tsx:391` (1 tela; 307 de 812 px presos; 5 filtros e 1 ordenação em 496 px; em 768 px a página também passa, com 846 px)
- Mudança: Tudo em ServiceOrderList.tsx. 1) Linha 303: `sticky top-0 z-30 ... px-6 py-4` → `lg:sticky lg:top-0 z-30 ... px-4 md:px-6 py-4` (o resto da classe fica); 2) linha 304: `flex items-center justify-between mb-4` → `flex flex-wrap items-center justify-between gap-3 mb-4`; 3) linha 332: `flex flex-col sm:flex-row gap-3` → `flex flex-col lg:flex-row gap-3`; 4) linha 342: `flex gap-2` → `flex items-center gap-2`, e envolver só o STATUS_FILTERS.map em `<div className="flex w-0 flex-1 gap-2 overflow-x-auto lg:w-auto lg:flex-none lg:overflow-visible">`, com `shrink-0 text-xs` em cada filtro (era `text-xs`); o botão de ordenar fica fora dessa faixa, com `className="shrink-0"`, sempre visível; usar w-0, e não min-w-0, porque só w-0 impede a página de crescer; 5) linha 366: `flex flex-wrap items-end gap-2 mt-3` → `grid grid-cols-2 items-end gap-2 mt-3 lg:flex lg:flex-wrap`; no bloco Produto (linha 367) `flex flex-col` → `col-span-2 flex flex-col lg:col-auto`; 6) linha 377: `w-[200px]` → `w-full lg:w-[200px]`; linhas 391 e 420: `w-[160px]` → `w-full lg:w-[160px]`. A partir de 1024 px nada muda.
- Arquivos: `src/features/service-orders/pages/ServiceOrderList.tsx`
- Aceite: Em /mockup/service-orders a 375x812: document.documentElement.scrollWidth = 375, Exportar PDF, Nova OS e o botão de ordenar inteiros na tela, a faixa de filtros rola até Canceladas, e com a página rolada 500 px há 4 ou mais ordens inteiras visíveis (na simulação, 5). Em 1366x768 o topo continua preso, com 196 px. Comando: `grep -c '"sticky top-0 z-30' src/features/service-orders/pages/ServiceOrderList.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e021"></a>

### E021 — Caber Widgets, Diagnóstico e envio de arte no celular

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Em 375 px a tela de Widgets mede 509 px, a de Configurações 591 px, e na OS o envio de arte cria uma segunda coluna que espreme os outros campos.
- Usuário percebe: No celular os interruptores, os botões do Diagnóstico e os campos da OS aparecem inteiros.
- Evidência: `src/pages/DashboardWidgetsPage.tsx:125` · `src/pages/Settings.tsx:70` · `src/pages/Settings.tsx:78` · `src/pages/Settings.tsx:135` · `src/features/service-orders/components/ArtUploadField.tsx:58` · `src/features/service-orders/components/AssetVersionUpdateBanner.tsx:44` (3 telas, 4 arquivos; 5 descrições de Widgets, 1 bloco de Diagnóstico, 2 componentes da OS)
- Mudança: DashboardWidgetsPage.tsx:125 `text-xs text-muted-foreground truncate` → `text-xs text-muted-foreground sm:truncate` (no celular a descrição quebra em linhas); Settings.tsx:70 `flex items-center justify-between mb-4` → `flex flex-wrap items-center justify-between gap-2 mb-4`; Settings.tsx:78 `flex gap-2` → `flex flex-wrap gap-2`; Settings.tsx:135 `text-xs text-foreground truncate flex-1` → `text-xs text-foreground truncate w-0 flex-1` (a mensagem corta dentro do cartão em vez de alargar a página); ArtUploadField.tsx:58 `col-span-2` → `md:col-span-2`; AssetVersionUpdateBanner.tsx:44 `col-span-2 flex` → `md:col-span-2 flex`. Em 768 px ou mais nada muda.
- Arquivos: `src/pages/DashboardWidgetsPage.tsx`, `src/pages/Settings.tsx`, `src/features/service-orders/components/ArtUploadField.tsx`, `src/features/service-orders/components/AssetVersionUpdateBanner.tsx`
- Aceite: A 375x812: scrollWidth = 375 em /dashboard/widgets, com os 5 interruptores inteiros, e em /settings, com Testar, Atualizar, JSON e Limpar inteiros; em /mockup/service-order todos os campos da seção que traz o envio de arte têm a mesma margem esquerda e a mesma largura. Comando: `grep -hoE '"col-span-2' src/features/service-orders/components/ArtUploadField.tsx src/features/service-orders/components/AssetVersionUpdateBanner.tsx | wc -l` devolve hoje `2` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e022"></a>

### E022 — Manter a legenda da rosca de situações dentro do card

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Com as 7 situações a legenda ocupa 3 linhas em 36 px reservados e passa de 7 a 10 px abaixo do card em 375 e em 1366 px.
- Usuário percebe: A produção lê o nome de todas as situações, inclusive Pronta.
- Evidência: `src/features/service-orders/pages/ServiceOrderDashboard.tsx:151` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:173` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:171` (1 gráfico; legenda de 72 px em 36 px reservados)
- Mudança: ServiceOrderDashboard.tsx: na rosca de situações, linha 151, `height={200}` → `height={240}`; na Legend da linha 171, apagar `height={36}` (linha 173) e pôr `wrapperStyle={{ paddingTop: 8 }}`, para o gráfico reservar a altura real da legenda. Raio 45 e 75, cores e textos ficam. Os outros dois gráficos de altura 200 (linhas 199 e 241) não mudam.
- Arquivos: `src/features/service-orders/pages/ServiceOrderDashboard.tsx`
- Aceite: Em /mockup/service-dashboard a 375, 1366 e 1920 px, com as 7 situações, o fim da última linha da legenda fica 16 px ou mais acima da borda de baixo do card, e a rosca não encosta na legenda. Comando: `grep -c 'height={36}' src/features/service-orders/pages/ServiceOrderDashboard.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e023"></a>

### E023 — Dar margem lateral ao Catálogo

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O Catálogo é a única tela medida sem margem própria: em 375 px os cartões encostam nas duas bordas, com 0 px de sobra.
- Usuário percebe: O Catálogo respira nas laterais e fica alinhado com as outras telas.
- Evidência: `src/features/catalog/pages/CatalogPage.tsx:149` (1 tela; 0 px de margem contra 24 px nas demais)
- Mudança: CatalogPage.tsx:149 `max-w-5xl mx-auto space-y-6` → `w-full max-w-[1600px] mx-auto p-4 md:p-6 space-y-6` (recipiente largo do padrão). A ordem dos blocos não muda aqui.
- Arquivos: `src/features/catalog/pages/CatalogPage.tsx`
- Aceite: Em /catalog a sobra entre a área principal e o primeiro cartão é de 16 px dos dois lados em 375 px e de 24 px em 1100 e 1366 px; scrollWidth é igual à largura da janela. Comando: `grep -c 'max-w-5xl mx-auto space-y-6' src/features/catalog/pages/CatalogPage.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e024"></a>

### E024 — Devolver o texto aos botões Sugerir, Limpar Fundo e Criar OS do editor

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: No tema claro Sugerir e Limpar Fundo têm texto branco sobre fundo quase branco (1,05:1), e no escuro Criar OS tem verde apagado (3,84:1).
- Usuário percebe: O designer volta a ler os três botões do editor nos dois temas.
- Evidência: `src/features/mockup/components/EditorRightPanel.tsx:358` · `src/features/mockup/components/EditorRightPanel.tsx:360` · `src/features/mockup/components/EditorRightPanel.tsx:362` · `src/features/mockup/components/EditorRightPanel.tsx:376` · `src/features/mockup/components/EditorTopBar.tsx:98` (3 botões em 2 arquivos)
- Mudança: EditorRightPanel.tsx: linhas 360 e 374 `variant="secondary"` → `variant="outline"`; linhas 362 e 376 `h-7 text-[10px] gap-1 bg-primary/5 hover:bg-primary/10 border-primary/20` → `h-8 px-2 text-xs gap-2 bg-primary/5 hover:bg-primary/10 hover:text-foreground border-primary/20`; linha 358 `grid grid-cols-2 gap-1.5` → `grid grid-cols-[2fr_3fr] gap-2`, porque Limpar Fundo em 12 px não cabe na metade do painel. EditorTopBar.tsx:98 `border-green-200 hover:bg-green-50 text-green-700` → `border-success/40 text-foreground hover:bg-success/10 hover:text-foreground`; linha 101, no ícone PlusCircle, `w-3.5 h-3.5` → `w-3.5 h-3.5 text-success`. Os nomes dos botões e as ações não mudam.
- Arquivos: `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/EditorTopBar.tsx`
- Aceite: Em /mockup/editor a 1366x768, com um logo colocado: os três rótulos têm contraste de 4,5:1 ou mais nos temas claro e escuro, parados e com o ponteiro em cima; Sugerir e Limpar Fundo têm 32 px de altura e texto de 12 px sem corte. Comando: `cat src/features/mockup/components/EditorRightPanel.tsx src/features/mockup/components/EditorTopBar.tsx | grep -cE 'h-7 text-\[10px\] gap-1 bg-primary/5|text-green-700'` devolve hoje `3` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e025"></a>

### E025 — Tornar legíveis as etiquetas sobre rosa e roxo translúcidos

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: 7 etiquetas usam a cor de texto feita para fundo cheio sobre um fundo quase transparente: no claro ficam brancas sobre rosa bem claro, e o filtro Curadoria ativo mede 1,42:1.
- Usuário percebe: Dá para ler o filtro ativo da Inspiração e as etiquetas do Vídeo novo no tema claro.
- Evidência: `src/features/video/pages/VideoInspiration.tsx:76` · `src/features/video/pages/VideoInspiration.tsx:293` · `src/features/video/pages/VideoNew.tsx:263` · `src/features/video/pages/VideoNew.tsx:289` · `src/features/video/pages/VideoNew.tsx:294` · `src/features/video/pages/VideoNew.tsx:318` (7 etiquetas em 2 arquivos (5 rosas e 2 roxas))
- Mudança: Trocar só a cor do texto, mantendo fundo e borda: VideoInspiration.tsx:76 e :293 e VideoNew.tsx:263, :294 e :321 `text-accent-foreground` → `text-foreground`; VideoNew.tsx:289 e :318 `text-secondary-foreground` → `text-foreground`. Não mexer nos botões com `bg-gradient-accent` nem nos fundos cheios.
- Arquivos: `src/features/video/pages/VideoInspiration.tsx`, `src/features/video/pages/VideoNew.tsx`
- Aceite: Em /video/inspiration, com o filtro Curadoria ligado, e em /video/new, a 1366 px, as etiquetas têm contraste de 4,5:1 ou mais nos dois temas (calculado: 13,09:1 no claro e 12,87:1 no escuro sobre rosa a 20%). Comando: `grep -rnE 'bg-(accent|secondary)/(10|15|20)[^"]*text-(accent|secondary)-foreground' src | wc -l` devolve hoje `7` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e026"></a>

### E026 — Fazer calendário e controles nativos seguirem o tema do sistema

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: O CSS não diz ao navegador qual tema está em uso: com o aplicativo escuro e o computador claro, o ícone de calendário dos campos de data some no fundo.
- Usuário percebe: O ícone de calendário e as listas do navegador aparecem no tema que a pessoa escolheu.
- Evidência: `src/index.css:8` · `src/index.css:90` · `index.html:10` · `src/features/service-orders/pages/ServiceOrder.tsx:524` · `src/features/service-orders/pages/ServiceOrder.tsx:532` · `src/components/ThemeProvider.tsx:28` (0 declarações no CSS; 17 campos de data, hora ou número e 3 listas nativas)
- Mudança: src/index.css: primeira linha do bloco `:root` (linha 8) → acrescentar `color-scheme: dark;`; primeira linha do bloco `.light` (linha 90) → acrescentar `color-scheme: light;`. Não mexer no index.html nem no ThemeProvider: a classe do tema já é aplicada no elemento raiz.
- Arquivos: `src/index.css`
- Aceite: Em /mockup/service-order, com o aplicativo claro e o sistema escuro, getComputedStyle(document.documentElement).colorScheme = "light"; com o aplicativo escuro e o sistema claro, = "dark"; nos dois casos o ícone do campo de data aparece. Comando: `grep -c 'color-scheme:' src/index.css` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e027"></a>

### E027 — Tirar botão de menu, voltar ao topo e aviso de conexão de cima do conteúdo

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: No celular o botão de menu, de 40 px, cobre o começo do título em 4 telas; o botão de voltar ao topo divide o canto com avisos e exportação; e a faixa de conexão, de 28 px, tampa o logotipo.
- Usuário percebe: Nada mais fica por cima do título, dos botões e dos avisos.
- Evidência: `src/components/AppLayout.tsx:99` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:59` · `src/components/ScrollToTop.tsx:22` · `src/components/OnlineIndicator.tsx:20` · `src/features/dam/components/ExportProgressPanel.tsx:124` · `src/features/mockup/pages/MockupEditor.tsx:213` (4 elementos fixos; 4 telas com título coberto; 1 aviso a cada rascunho aberto)
- Mudança: 1) AppLayout.tsx:96-102, celular: pôr o botão dentro de `<header className="fixed inset-x-0 top-0 z-40 h-14 flex items-center px-3 bg-card border-b border-border">`; no botão, `fixed top-3 left-3 z-50 w-10 h-10 ...` → `w-10 h-10 ...`. O `pt-14` da área principal já reserva os 56 px. 2) Tirar `<ScrollToTop />` da linha 92 e colocá-lo logo depois desse header no celular e logo depois do AppSidebar no computador, para o menu aberto cobrir o botão. 3) Cabeçalhos internos fixos, `sticky top-0` → `sticky top-14 md:top-0`: ServiceOrderTopBar:59, Settings:387, DamPreviewPage:351 e, se ainda tiver `sticky top-0`, ServiceOrderList:303. 4) ScrollToTop.tsx:22: `fixed bottom-6 right-6 z-50 ... bg-primary text-primary-foreground shadow-glow` → `fixed top-2 right-3 md:top-auto md:bottom-6 md:right-6 z-40 ... border border-border bg-card text-foreground`; em 768 px ou mais, não mostrar enquanto houver aviso (`useSonner().toasts.length`, de `sonner`) ou painel de exportação aberto (`useExportQueue((s) => s.panelOpen && s.jobs.length)`, de `@/features/dam/hooks/use-export-queue`). 5) Folga no fim, `md:pb-20` junto do padding: ServiceOrderList:454, ServiceOrder:506, CatalogPage:149 e ClientsPage:203. 6) OnlineIndicator.tsx:20: `fixed top-0 left-0 right-0 z-[100] ... text-xs font-mono text-center py-1.5` → `fixed inset-x-0 bottom-4 z-[60] mx-auto w-fit max-w-[calc(100vw-2rem)] rounded-lg px-4 py-2 shadow-elevated ... text-xs text-center`; nas linhas 17 e 19, `y: -40` → `y: 40`. Não centralizar com -translate-x-1/2, que a animação anula. 7) MockupEditor.tsx:213: `toast.success("Rascunho carregado")` → `toast.success("Rascunho carregado", { position: "bottom-left", duration: 2000 })`.
- Arquivos: `src/components/AppLayout.tsx`, `src/components/ScrollToTop.tsx`, `src/components/OnlineIndicator.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/pages/Settings.tsx`, `src/features/dam/pages/DamPreviewPage.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/mockup/pages/MockupEditor.tsx`
- Aceite: A 375x812, com a página rolada 500 px em /mockup/service-order, /settings e /mockup/service-orders, o retângulo do título não cruza o do botão de menu (na simulação da OS: botão até 48 px, título a partir de 68 px). Sem internet, a 375 e 1366 px, logotipo, trilha e botão de menu ficam inteiros. A 1366 px, com um aviso na tela ou o painel de exportação aberto, o botão de voltar ao topo não aparece. Em /mockup/editor a 1366x768 o aviso do rascunho não cobre o painel direito. Comando: `cat src/components/AppLayout.tsx src/components/ScrollToTop.tsx src/components/OnlineIndicator.tsx | grep -cE 'fixed (top-3 left-3|bottom-6 right-6|top-0 left-0 right-0)'` devolve hoje `3` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e028"></a>

### E028 — Tirar o logotipo de cima do número 404

- Onda: 1 Quebras de design
- Tipo: Correção
- Problema: Na página de endereço inexistente o logotipo de 64 px flutua sobre o zero do 404, o número tem 120 a 160 px e nenhum dos 3 botões se destaca.
- Usuário percebe: A pessoa entende que a página não existe e vê logo por onde voltar.
- Evidência: `src/pages/NotFound.tsx:32` · `src/pages/NotFound.tsx:38` · `src/pages/NotFound.tsx:40` · `src/pages/NotFound.tsx:77` · `src/pages/NotFound.tsx:80` (1 tela; 1 logotipo sobre o número; 0 botões principais)
- Mudança: NotFound.tsx: apagar o bloco do logotipo animado (linhas 35 a 43), mantendo a importação de Layers, usada em Novo Mockup; linha 32 `text-[120px] md:text-[160px] font-display font-bold text-gradient-primary leading-none` → `text-4xl font-display font-bold text-gradient-primary leading-10` (36/40, o tamanho de vitrine do padrão); no `suggestions.map((s) => ...)` usar `(s, i)`; o primeiro botão, Dashboard, recebe `variant="default"` e `className="gap-2"`, com o ícone em `w-4 h-4`; os outros dois ficam com a variante, a classe e o ícone de hoje.
- Arquivos: `src/pages/NotFound.tsx`
- Aceite: Em /rota-inexistente a 375 e 1366 px o 404 aparece inteiro, com 36 px e nada por cima; Dashboard é o único botão de fundo cheio e o ícone dele é visível nos dois temas. Comando: `grep -cE 'text-\[1[26]0px\]|-translate-x-1/2' src/pages/NotFound.tsx` devolve hoje `2` e deve devolver `0`.
- Impacto: B · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

## Onda 2 — Fundação

<a id="e029"></a>

### E029 — Definir os 8 papéis de texto no Tailwind

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Não existe tamanho de texto com função definida: há 18 tamanhos diferentes em uso, de 7 a 160 px, e só 65% dos usos caem numa escala regular.
- Usuário percebe: Abre caminho para título, texto e legenda terem o mesmo tamanho em todas as telas.
- Evidência: `tailwind.config.ts:23` · `src/index.css:63` · `src/lib/utils.ts:2` · `src/lib/utils.ts:5` · `src/components/ui/calendar.tsx:31` (18 tamanhos; 1318 de 2027 usos na escala; 0 papéis de texto)
- Mudança: 1) tailwind.config.ts, em `theme.extend`, logo após fontFamily, criar `fontSize`, um papel por linha: `caption: ["0.75rem", { lineHeight: "1rem" }]`; `body: ["0.875rem", { lineHeight: "1.25rem" }]`; `"body-lg": ["1rem", { lineHeight: "1.5rem" }]`; `section: ["1rem", { lineHeight: "1.375rem", fontWeight: "600" }]`; `heading: ["1.125rem", { lineHeight: "1.5rem", letterSpacing: "-0.01em", fontWeight: "600" }]`; `"title-sm": ["1.25rem", { lineHeight: "1.625rem", letterSpacing: "-0.01em", fontWeight: "600" }]`; `title: ["1.5rem", { lineHeight: "1.875rem", letterSpacing: "-0.01em", fontWeight: "700" }]`; `showcase: ["2.25rem", { lineHeight: "2.5rem", letterSpacing: "-0.02em", fontWeight: "700" }]`. 2) src/lib/utils.ts: trocar `twMerge` por `const twMerge = extendTailwindMerge({ extend: { classGroups: { "font-size": [{ text: ["caption", "body", "body-lg", "section", "heading", "title-sm", "title", "showcase"] }] } } })`; sem isso, juntar `text-caption` com uma cor de texto apaga o tamanho. 3) src/test/utils.test.ts: testar que `cn("text-caption", "text-muted-foreground")` mantém as duas classes e que `cn("text-sm", "text-title")` devolve só `text-title`. Nenhuma tela muda de classe nesta etapa.
- Arquivos: `tailwind.config.ts`, `src/lib/utils.ts`, `src/test/utils.test.ts`
- Aceite: Os dois testes novos passam; um elemento de prova com `text-title` mede 24 px, altura de linha 30 px e peso 700, e com `text-caption` 12 e 16 px; as telas ficam iguais às de antes. Comando: `grep -E '^ +(caption|body|"body-lg"|section|heading|"title-sm"|title|showcase): \[' tailwind.config.ts | grep -vc Inter` devolve hoje `0` e deve devolver `8`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e030"></a>

### E030 — Escurecer a cor primária e o anel de foco no tema claro

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: No tema claro a cor principal é clara demais: 225 textos nela e 94 textos brancos sobre ela, em 40 telas, ficam entre 2,73 e 2,85:1, abaixo do mínimo de 4,5:1.
- Usuário percebe: No tema claro os botões principais, os links e a marca de foco ficam fáceis de ler.
- Evidência: `src/index.css:100` · `src/index.css:123` · `src/index.css:143` · `src/index.css:148` · `src/components/ui/button.tsx:12` · `src/features/mockup/components/MockupProductStep.tsx:94` (225 textos e 94 rótulos brancos em 40 telas; 51 usos do anel)
- Mudança: src/index.css, bloco `.light`: `--primary` 190 95% 40% → 190 95% 31%; `--ring` e `--sidebar-ring` 190 95% 40% → 190 95% 31%; `--sidebar-primary` 190 95% 40% → 190 95% 25%; criar `--primary-text: 190 95% 25%`. Bloco `:root`: criar `--primary-text: 190 95% 55%`; o resto do escuro fica. tailwind.config.ts, em `theme.extend`: criar `textColor: { primary: { DEFAULT: "hsl(var(--primary-text))" } }`, como objeto, para `text-primary-foreground` continuar existindo. Etiquetas pequenas: MockupProductStep:94 `bg-primary/20 text-primary` → `bg-primary text-primary-foreground`; MagicUpHistory:566 e MagicUpFavorites:143 `bg-primary/80` → `bg-primary`. Nenhuma outra classe muda.
- Arquivos: `src/index.css`, `tailwind.config.ts`, `src/features/mockup/components/MockupProductStep.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`
- Aceite: No tema claro a 1366 px, em /, /mockup/new, /mockup/service-orders e /magicup/history: texto branco sobre a primária = 4,55:1; texto na primária = 6,13:1 no fundo da página, 6,40:1 no cartão e 4,90:1 sobre a primária a 20%; anel de foco com 3:1 ou mais. No tema escuro as cores calculadas são as mesmas de antes. Comando: `grep -cE -- '--(primary|ring|sidebar-ring): 190 95% 31%;' src/index.css` devolve hoje `0` e deve devolver `3`.
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [x]

<a id="e031"></a>

### E031 — Fazer gradiente e brilho herdarem as cores do tema

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Os degradês e o brilho repetem a cor escrita por extenso: corrigir a cor principal não corrige os 24 usos em degradê, que no claro começam em 2,85:1, e no escuro a ponta roxa fica em 4,13:1.
- Usuário percebe: O botão em degradê fica tão legível quanto os outros e acompanha o tema.
- Evidência: `src/index.css:53` · `src/index.css:54` · `src/index.css:57` · `src/index.css:133` · `src/index.css:137` · `src/index.css:49` (12 cores por extenso (6 em cada tema); 24 usos do degradê principal em 18 arquivos)
- Mudança: src/index.css, nos blocos `:root` e `.light`: `--gradient-primary` → `linear-gradient(135deg, hsl(var(--primary)), hsl(var(--secondary)) 120%)`; `--gradient-accent` → `linear-gradient(135deg, hsl(var(--secondary)), hsl(var(--accent)))`; `--shadow-glow` → `0 0 40px -10px hsl(var(--primary) / 0.3)` no escuro e `/ 0.15` no claro; `--glow-primary`, `--glow-secondary` e `--glow-accent` → `var(--primary)`, `var(--secondary)` e `var(--accent)`. O fim em 120% deixa a ponta visível menos roxa, sem mudar a cor roxa. `--gradient-surface` e as outras sombras não mudam.
- Arquivos: `src/index.css`
- Aceite: Nos botões com degradê principal de / e /auth, nos dois temas, o texto tem 4,5:1 ou mais do começo ao fim (calculado: mínimo de 4,68:1 no escuro e 4,55:1 no claro). Comando: `grep -cE -- '--(gradient-(primary|accent)|shadow-glow|glow-[a-z]+): .*[0-9]+ [0-9]+% [0-9]+%' src/index.css` devolve hoje `12` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E030
- Status: [x]

<a id="e032"></a>

### E032 — Ajustar o texto suave nos dois temas

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: O cinza dos textos de apoio falha sobre superfícies cinza: no claro cai a 4,03:1 e reprova 223 textos em 16 telas; no escuro cai a 4,19:1 e reprova 31 textos em 6 telas.
- Usuário percebe: Datas, legendas e dicas em cinza ficam legíveis em qualquer fundo do sistema.
- Evidência: `src/index.css:25` · `src/index.css:107` · `src/components/ui/tabs.tsx:15` · `src/features/magic-up/pages/MagicUpJobs.tsx:56` · `src/features/magic-up/pages/MagicUpJobs.tsx:102` (254 textos medidos em 1366 px: 223 no claro e 31 no escuro)
- Mudança: src/index.css: `--muted-foreground` 240 5% 55% → 240 5% 60% no bloco `:root`; 240 5% 45% → 240 5% 41% no bloco `.light`. Nenhuma classe muda.
- Arquivos: `src/index.css`
- Aceite: Nos dois temas, o texto suave sem transparência tem 4,5:1 ou mais sobre todas as superfícies. Calculado: escuro 5,62 em surface-2, 5,30 em muted e 4,98 em surface-3; claro 5,14, 4,90 e 4,66. Conferir em /magicup/jobs e nas abas de /settings a 1366 px. Comando: `grep -cE -- '--muted-foreground: 240 5% (60|41)%;' src/index.css` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e033"></a>

### E033 — Separar a cor de texto da cor de fundo em vermelho, roxo e rosa

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Uma cor só serve de fundo e de texto: no escuro o vermelho de Sair mede 4,35:1 em 40 telas, o texto dos botões roxos 4,47:1 e a etiqueta rosa de favorito 3,41:1.
- Usuário percebe: Erros, exclusões, botões roxos e etiquetas rosas ficam legíveis nos dois temas.
- Evidência: `src/index.css:22` · `src/index.css:28` · `src/index.css:30` · `src/components/AppSidebar.tsx:433` · `tailwind.config.ts:43` · `src/features/magic-up/pages/MagicUpHistory.tsx:561` · `src/pages/Auth.tsx:297` (136 usos de texto vermelho; 132 textos sobre roxo em 16 telas; 10 etiquetas de favorito; 9 botões com fundo próprio no ponteiro, em 7 arquivos)
- Mudança: src/index.css, `:root`: `--destructive` 0 72% 55% → 0 72% 51.5%; `--secondary-foreground` 0 0% 98% → 0 0% 100%; `--accent-foreground` 0 0% 98% → 240 10% 6%; criar `--destructive-text: 0 72% 65%`, `--secondary-text: 260 60% 73%` e `--accent-text: 330 80% 68%`. Bloco `.light`: `--accent` 330 70% 50% → 330 70% 48%; criar `--destructive-text: 0 72% 41%`, `--secondary-text: 260 50% 44%` e `--accent-text: 330 70% 40%`. tailwind.config.ts, no `extend.textColor` criado na E030: acrescentar `destructive`, `secondary` e `accent`, cada um como `{ DEFAULT: "hsl(var(--NOME-text))" }`, sempre objeto. MagicUpHistory.tsx:561 `bg-accent/90` → `bg-accent`. Botões de contorno e fantasma com fundo próprio no ponteiro herdam `hover:text-accent-foreground`, que passa a ser escuro e sumiria no tema escuro. Por isso, acrescentar `hover:text-destructive` ao className de RouteErrorBoundary:63, MagicUpHistoryDetail:100 e EditorRightPanel:392, e `hover:text-foreground` ao de MockupRightPanel:266 e :291, RuleChips:71, Auth:297 e :334 e NotFound:78. Nenhuma outra classe muda.
- Arquivos: `src/index.css`, `tailwind.config.ts`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/components/RouteErrorBoundary.tsx`, `src/features/magic-up/components/MagicUpHistoryDetail.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/dam/components/RuleChips.tsx`, `src/pages/Auth.tsx`, `src/pages/NotFound.tsx`
- Aceite: No escuro a 1366 px, Sair no menu tem 4,5:1 ou mais, os botões roxos 4,68:1 e a etiqueta de favorito de /magicup/history 5,41:1; no claro a etiqueta tem 4,97:1. Texto em vermelho, roxo e rosa sobre a própria cor a 15%, em cima do cartão: 4,99:1 ou mais nos dois temas. O texto escuro nos botões de contorno e fantasma com o ponteiro em cima continua legível sobre o rosa. Nos dois temas, com o ponteiro em cima, Entrar com Google e Entrar com Apple em /auth e as sugestões da página 404 mantêm a cor de texto da página (hoje, no claro, o texto fica branco sobre branco). Comando: `grep -cE -- '--(destructive|secondary|accent)-text:' src/index.css` devolve hoje `0` e deve devolver `6`.
- Impacto: A · Esforço: P · Risco: M
- Depende de: E024, E025, E030
- Status: [x]

<a id="e034"></a>

### E034 — Alinhar verde, âmbar e azul de informação nos dois temas

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: No tema claro o verde de sucesso usado como texto mede 3,71:1, no escuro o branco sobre verde mede 2,45:1, e o azul de informação não existe no padrão: há 11 azuis soltos em 6 arquivos.
- Usuário percebe: Mensagens de sucesso, alerta e informação ficam legíveis e usam sempre a mesma cor.
- Evidência: `src/index.css:34` · `src/index.css:115` · `src/features/magic-up/pages/MagicUpJobs.tsx:41` · `src/features/dam/components/BrandAdherenceGauge.tsx:15` · `src/features/organization/components/HealthDashboardPanel.tsx:65` · `src/features/organization/components/DbHealthPanel.tsx:64` (11 azuis em 6 arquivos (8 sky e 3 blue))
- Mudança: src/index.css, `:root`: `--success-foreground` 0 0% 98% → 240 10% 6%; criar `--success-text: 152 60% 45%`, `--warning-text: 38 92% 50%`, `--info: 217 91% 66%`, `--info-foreground: 240 10% 6%` e `--info-text: 217 91% 66%`. Bloco `.light`: `--success` 152 55% 38% → 152 55% 31%; criar `--success-text: 152 55% 27%`, `--warning-text: 38 92% 26%`, `--info: 217 91% 50%`, `--info-foreground: 0 0% 100%` e `--info-text: 217 91% 42%`. `--warning` e `--warning-foreground` não mudam. tailwind.config.ts: em `colors`, `info: { DEFAULT: "hsl(var(--info))", foreground: "hsl(var(--info-foreground))" }`; em `extend.textColor` (criar se ainda não existir), `success`, `warning` e `info` como `{ DEFAULT: "hsl(var(--NOME-text))" }`. Trocas: MagicUpJobs:41 `bg-blue-500/10 text-blue-500 border-blue-500/30` → `bg-info/10 text-info border-info/30`; BrandAdherenceGauge:15 `stroke-sky-400` → `stroke-info` e `text-sky-400` → `text-info`; HealthDashboardPanel:65, MonthlyGrowthPanel:47, SlowQueriesPanel:46 e DbHealthPanel:64 `text-sky-500` → `text-info`; HealthDashboardPanel:66 `bg-sky-500/10 border-sky-500/30` → `bg-info/10 border-info/30`.
- Arquivos: `src/index.css`, `tailwind.config.ts`, `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/dam/components/BrandAdherenceGauge.tsx`, `src/features/organization/components/HealthDashboardPanel.tsx`, `src/features/organization/components/MonthlyGrowthPanel.tsx`, `src/features/organization/components/SlowQueriesPanel.tsx`, `src/features/organization/components/DbHealthPanel.tsx`
- Aceite: Texto de sucesso, alerta e informação sobre a própria cor a 15%, em cima do cartão, com 4,5:1 ou mais nos dois temas (calculado: mínimo de 4,99:1 no escuro e 5,29:1 no claro). Em /magicup/jobs, Processando aparece em azul legível no claro e no escuro. Comando: `grep -rhoE '(sky|blue)-[0-9]{2,3}' src --include=*.tsx --include=*.ts --exclude=*.test.* --exclude=*.stories.* | wc -l` devolve hoje `11` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e035"></a>

### E035 — Dar contraste à borda dos campos

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: A borda que mostra onde fica cada campo quase não aparece: 1,37:1 no escuro e 1,39:1 no claro, quando o mínimo é 3:1.
- Usuário percebe: A pessoa enxerga onde digitar e se a chave está ligada ou desligada.
- Evidência: `src/index.css:40` · `src/index.css:122` · `src/components/ui/input.tsx:11` · `src/components/ui/select.tsx:20` · `src/components/ui/switch.tsx:12` (8 usos: 7 nos componentes de base e 1 no campo de etiquetas; vale para todas as telas)
- Mudança: src/index.css: `--input` 240 6% 18% → 240 6% 43% no bloco `:root`; 240 6% 85% → 240 6% 56% no bloco `.light`. `--border` não muda, porque é só divisória. Nenhuma classe muda.
- Arquivos: `src/index.css`
- Aceite: Em /mockup/service-order e /settings a 1366 px, nos dois temas, a borda dos campos e o fundo da chave desligada têm 3:1 ou mais (calculado: escuro 3,47 no fundo da página, 3,27 no cartão e 3,04 em surface-2; claro 3,34, 3,49 e 3,04). As divisórias entre cartões continuam suaves. Comando: `grep -cE -- '--input: 240 6% (43|56)%;' src/index.css` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: P · Risco: M
- Depende de: —
- Status: [x]

<a id="e036"></a>

### E036 — Corrigir as cores das 7 situações da OS e levá-las ao Tailwind

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Nas etiquetas de situação da OS, 10 de 14 combinações de cor e fundo ficam abaixo de 4,5:1, e Entregue e Concluída têm a mesma cor sem nada que as diferencie.
- Usuário percebe: A situação de cada ordem é lida de relance, nos dois temas.
- Evidência: `src/features/service-orders/hooks/use-service-orders.ts:456` · `src/features/service-orders/hooks/use-service-orders.ts:457` · `src/index.css:74` · `src/index.css:154` · `src/index.css:160` · `src/features/service-orders/pages/ServiceOrderList.tsx:502` (7 situações em 2 temas; 14 classes escritas à mão; 14 cores de fundo repetidas)
- Mudança: 1) src/index.css, `:root`: aberta 217 91% 60% → 217 91% 66%; aprovada 280 70% 60% → 280 70% 69%; cancelada 0 72% 55% → 0 72% 68%; produção, pronta, entregue e concluída ficam. Bloco `.light`: aberta 217 91% 42%; aprovada 280 70% 45%; producao 38 92% 26%; pronta 195 85% 28%; entregue e concluida 152 55% 27%; cancelada 0 72% 41%. Apagar as 14 linhas `--status-*-bg`. 2) tailwind.config.ts, em `colors`: `status: { aberta: "hsl(var(--status-aberta))", ... }` com as 7. 3) use-service-orders.ts, STATUS_CONFIG: `text-[hsl(var(--status-X))]` → `text-status-X` e `bg-[hsl(var(--status-X-bg)/0.15)]` → `bg-status-X/15`, com X = aberta, aprovada, producao, pronta, entregue, concluida e cancelada; acrescentar ao tipo o campo opcional `icon?: LucideIcon` e, só em concluida, `icon: CheckCircle2`, de lucide-react. 4) Mostrar o ícone antes do nome, `<Icon className="mr-1 h-4 w-4 shrink-0" aria-hidden="true" />`, com a etiqueta em `inline-flex items-center`: ServiceOrderList:500-505, ServiceOrderDashboard:312-316 e StatusHistoryPanel:62-79. As cores do gráfico de situações não mudam aqui.
- Arquivos: `src/index.css`, `tailwind.config.ts`, `src/features/service-orders/hooks/use-service-orders.ts`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/features/service-orders/components/StatusHistoryPanel.tsx`
- Aceite: Em /mockup/service-orders e /mockup/service-dashboard a 1366 px, as 7 etiquetas têm 4,5:1 ou mais sobre o cartão e sobre surface-2 nos dois temas (calculado: mínimo de 4,55:1), e só Concluída traz o ícone de confirmação. Os testes de STATUS_CONFIG continuam passando. Comando: `grep -c 'status-.*-bg' src/index.css` devolve hoje `14` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e037"></a>

### E037 — Criar as 6 cores de gráfico

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Cada gráfico traz sua própria lista de cores: 24 cores fixas em 4 arquivos, que não mudam com o tema, e no histórico de vídeos a quarta fatia usa o cinza do fundo e some.
- Usuário percebe: Os gráficos usam as mesmas cores em todo o sistema e nenhuma fatia desaparece.
- Evidência: `src/features/catalog/components/CatalogAnalytics.tsx:17` · `src/features/magic-up/pages/MagicUpHistory.tsx:36` · `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:27` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:33` · `src/features/video/pages/VideoHistory.tsx:55` · `src/features/magic-up/pages/MagicUpStyles.tsx:279` (5 listas de cores em 5 arquivos; 22 cores soltas em 4 telas de Magic Up e Personagens)
- Mudança: 1) src/index.css, nos blocos `:root` e `.light`: `--chart-1: var(--primary)`, `--chart-2: var(--secondary)`, `--chart-3: var(--accent)`, `--chart-4: var(--warning)` no `:root` e `--chart-4: 38 92% 40%` no `.light`, `--chart-5: var(--success)`, `--chart-6: var(--info)`. 2) tailwind.config.ts, em `colors`: `chart: { 1: "hsl(var(--chart-1))", ... 6: "hsl(var(--chart-6))" }`. 3) Criar src/lib/chart-colors.ts com `export const CHART_COLORS: string[] = [1, 2, 3, 4, 5, 6].map((n) => `hsl(var(--chart-${n}))`)`. 4) Apagar a lista local e importar essa em CatalogAnalytics:17, MagicUpHistory:36, ServiceOrderDashboard:33, DashboardAnalyticsPage:27 e VideoHistory:51 (nos dois últimos, `COLORS` → `CHART_COLORS` nos usos 160 e 107). STATUS_CHART_COLORS fica como está. 5) Cores soltas: MagicUpJobs:36 `amber-500` → `warning`, :46 `emerald-500` → `success`, :51 e :224 `red-500` → `destructive`, mantendo /10 e /30; MagicUpPrompts:353 e MagicUpStyles:279 `text-red-500 hover:text-red-600 hover:bg-red-500/10` → `text-destructive hover:text-destructive hover:bg-destructive/10`; MagicUpPrompts:417 e MagicUpStyles:154, :195 e :348 `text-red-500` → `text-destructive`; CharacterStudio:265 `fill-red-500 text-red-500` → `fill-accent text-accent`.
- Arquivos: `src/index.css`, `tailwind.config.ts`, `src/lib/chart-colors.ts`, `src/features/catalog/components/CatalogAnalytics.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/video/pages/VideoHistory.tsx`, `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/magic-up/pages/MagicUpStyles.tsx`, `src/features/video/pages/CharacterStudio.tsx`
- Aceite: Em /catalog, /magicup/history, /dashboard/analytics, /mockup/service-dashboard e /video/history a 1366 px, a primeira série tem a cor primária do tema e as cores mudam ao trocar de tema; com 4 formatos de vídeo a quarta fatia é âmbar e visível. Em /magicup/jobs as etiquetas de situação usam só as cores do padrão. Comando: `grep -rnE '(CHART_COLORS|COLORS) = \[' src/features | wc -l` devolve hoje `5` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E033, E034
- Status: [x]

<a id="e038"></a>

### E038 — Fechar a escala de cantos em 4, 8 e 12

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: Há 8 arredondamentos de canto na tela, de 2 a 24 px: o botão usa 10 px, o cartão 12, as telas vazias 16 e a de erro 24.
- Usuário percebe: Botões, campos, cartões e telas vazias passam a ter cantos da mesma família.
- Evidência: `tailwind.config.ts:93` · `tailwind.config.ts:94` · `src/components/RouteErrorBoundary.tsx:45` · `src/components/EmptyState.tsx:31` · `src/features/dashboard/components/DashboardWidgets.tsx:186` · `src/components/ui/drawer.tsx:41` (36 cantos fora da escala em 23 arquivos: 26 de 16 ou 24 px e 10 avulsos)
- Mudança: tailwind.config.ts, borderRadius: `md` calc(var(--radius) - 2px) → calc(var(--radius) - 4px), que dá 8 px; `sm` calc(var(--radius) - 4px) → calc(var(--radius) - 8px), que dá 4 px; `lg` fica em var(--radius), 12 px; acrescentar `xl: "var(--radius)"`. Nas telas: `rounded-2xl` e `rounded-3xl` → `rounded-lg` em todos os usos; `rounded-[3px]` (DashboardWidgets:186 a 190, 210 e 218) e `rounded-[2px]` (chart.tsx:216 e 319) → `rounded-sm`; `rounded-t-[10px]` (drawer.tsx:41) → `rounded-t-lg`. `rounded-full` e o `rounded-[inherit]` de scroll-area.tsx:15 ficam. `--radius` não muda.
- Arquivos: `tailwind.config.ts`, `grep -rlE 'rounded(-[a-z]+)?-(2xl|3xl|\[[0-9.]+(px|rem)\])' src --include=*.tsx --exclude=*.test.* --exclude=*.stories.*`
- Aceite: Em /mockup/service-order, / e /mockup/history (vazia) a 1366 px, o raio calculado é 8 px em botão, campo e lista, 12 px em cartão, janela e tela vazia, e 4 px na caixa de seleção. Comando: `grep -rhoE 'rounded(-[a-z]+)?-(2xl|3xl|\[[0-9.]+(px|rem)\])' src --include=*.tsx --include=*.ts --exclude=*.test.* --exclude=*.stories.* | wc -l` devolve hoje `36` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: M
- Depende de: —
- Status: [x]

<a id="e039"></a>

### E039 — Reduzir as sombras a três

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: As telas usam 12 sombras diferentes, e 61 usos vêm de fora das três que o sistema já declara.
- Usuário percebe: Cartões, menus e janelas passam a ter a mesma profundidade em todas as telas, e fica claro o que está por cima.
- Evidência: `src/components/ui/card.tsx:9` · `src/components/ui/dialog.tsx:39` · `src/components/MockupListItem.tsx:42` · `src/features/dam/components/AssetCard.tsx:34` · `src/features/mockup/pages/MockupEditor.tsx:694` · `src/components/ScrollToTop.tsx:22` (61 usos em 41 arquivos)
- Mudança: Em tailwind.config.ts, dentro de extend, criar boxShadow com card: "var(--shadow-card)", elevated: "var(--shadow-elevated)" e glow: "var(--shadow-glow)"; em src/index.css apagar as três classes .shadow-glow, .shadow-card e .shadow-elevated (linhas 242 a 252), que passam a vir do Tailwind; as variáveis --shadow-* ficam como estão; em src/lib/utils.ts acrescentar ao extendTailwindMerge criado na E029 o grupo shadow: [{ shadow: ["card", "elevated", "glow"] }] (E039, E040 e E041 mexem no mesmo trecho: uma depois da outra); shadow-sm → shadow-card; shadow-md, shadow-lg, shadow-xl e shadow-2xl → shadow-elevated; hover:shadow-md e hover:shadow-lg → hover:shadow-elevated; hover:shadow-elegant (classe que não existe, em AssetCard.tsx:34 e DamCollectionsPage.tsx:277) → hover:shadow-elevated; a palavra shadow sozinha em ClientApprovalPage.tsx:333 e MockupEditor.tsx:916 → shadow-card; shadow-lg shadow-primary/10 dos itens selecionados em VideoMoodboard.tsx:186 e 216 e VideoCinema.tsx:291 → apagar as duas classes, pois a borda na cor primária já marca a seleção; Auth.tsx:266 shadow-lg hover:shadow-primary/25 transition-shadow → apagar as três; hover:shadow-glow em ProjectCard.tsx:44, MagicUpProductPickerModal.tsx:89 e DashboardWidgets.tsx:79 → hover:shadow-elevated; ScrollToTop.tsx:22 shadow-glow → shadow-elevated, se a E027 ainda não tiver tirado a sombra; shadow-glow fica só na marca (AuthLeftPanel, Auth, ResetPassword, OnboardingDialog, LoadingScreen e, se a E028 ainda não tiver tirado o logotipo, NotFound) e no item selecionado de MagicUpHistory.tsx:515; não mexer em drop-shadow do canvas nem nas animações de vídeo.
- Arquivos: `grep -rnE 'shadow-(sm|md|lg|xl|2xl|elegant|primary/)' src --include=*.tsx; mais tailwind.config.ts, src/index.css e src/lib/utils.ts`
- Aceite: O comando devolve 0. Na tela, em 1366 px: o cartão da lista de clientes tem no box-shadow o valor de --shadow-card e a janela Novo cliente, o de --shadow-elevated, nos dois temas. Comando: `rg -o --no-filename --pcre2 --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' '(?<![-a-z])shadow-(sm|md|lg|xl|2xl|elegant|primary/[0-9]+)(?![a-z0-9])' src | wc -l` devolve hoje `61` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E029
- Status: [x]

<a id="e040"></a>

### E040 — Nomear as camadas de sobreposição

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: São 11 números de camada sem nome em 75 usos, e o mesmo número 50 serve para janela, menu, botão flutuante e painel de exportação. NÃO VERIFICADO VISUALMENTE.
- Usuário percebe: Janela, aviso e botão flutuante deixam de disputar o mesmo lugar: o que precisa de atenção fica sempre por cima.
- Evidência: `src/components/AppLayout.tsx:99` · `src/components/ScrollToTop.tsx:22` · `src/components/ui/dialog.tsx:22` · `src/components/OnboardingTour.tsx:185` · `src/components/OnlineIndicator.tsx:20` · `src/components/AppSidebar.tsx:221` (75 usos em 44 arquivos, fora as animações de vídeo)
- Mudança: Em tailwind.config.ts, dentro de extend, criar zIndex com base: "10", sticky: "20", sidebar: "30", floating: "40", overlay: "50", toast: "60" e tour: "70"; em src/lib/utils.ts acrescentar ao extendTailwindMerge criado na E029 o grupo z: [{ z: ["base", "sticky", "sidebar", "floating", "overlay", "toast", "tour"] }] (depois da E039 e antes da E041, que mexem no mesmo trecho); z-50 em src/components/ui (dialog, alert-dialog, sheet, drawer, popover, dropdown-menu, menubar, context-menu, hover-card, tooltip, select) → z-overlay; ui/toast.tsx z-[100] → z-toast; OnlineIndicator.tsx:20 (z-[60] depois da E027) → z-toast; em ui/sonner.tsx acrescentar style={{ zIndex: 60 }} ao <Sonner>, antes de {...props}, pois o aviso nasce com zIndex 999999999 e cobriria o tour; focus:z-[100] do atalho de pular para o conteúdo em AppLayout.tsx:84 e Auth.tsx:100 → focus:z-tour; OnboardingTour.tsx:145, 160 e 185 → z-tour; AppSidebar.tsx:221 z-40 → z-sidebar; AppLayout.tsx: barra do topo do celular criada na E027 (<header> com z-40) → z-floating, sem camada própria no botão, véu (111) e gaveta (119) → z-overlay, se a E123 ainda não os tiver trocado pelo Sheet; ScrollToTop.tsx:22 e ExportProgressPanel.tsx:124 → z-floating; PdfProgressOverlay.tsx:44 e 54, MagicUpProductPickerModal.tsx:38, MagicUpStyles.tsx:340, MagicUpPrompts.tsx:409 e a lista de sugestões de TagChipsInput.tsx:170 → z-overlay; barras presas ao topo em ServiceOrderTopBar.tsx:59, ServiceOrderList.tsx:303, Settings.tsx:387 e DamPreviewPage.tsx:351 → z-sticky; painel lateral do editor em MockupEditor.tsx:956 z-40 → z-floating; nos palcos (div da área de desenho em MockupCanvas.tsx:219, palco preto em VideoCinema.tsx:177 e os dois quadros da prévia em VideoNew.tsx:643 e 683) acrescentar isolate à classe, para as camadas internas não saírem dele; dentro desses palcos: z-10 → z-base, z-20 → z-sticky, z-30 → z-floating; z-5 em MockupCanvas.tsx:285, 295 e 296 (classe que não existe) e z-[5] em MockupEditor.tsx:721 → apagar; calendar.tsx focus-within:z-20 → focus-within:z-base; todo z-10, z-[1] e z-0 restante → z-base; DashboardWidgetWrapper.tsx:21 fica com zIndex 50 em style, pois só vale durante o arrasto; não mexer em src/features/video/components/animations.
- Arquivos: `grep -rnE 'z-([0-9]+|\[[0-9]+\])' src --include=*.tsx | grep -v animations; mais tailwind.config.ts e src/lib/utils.ts`
- Aceite: O comando devolve 0. Na tela, em 375 e 1366 px: com a janela Novo cliente aberta, o botão de voltar ao topo e a barra do topo do celular ficam atrás do véu; o aviso de salvo aparece por cima da janela; a lista de um campo de seleção aberto dentro da janela aparece por cima dela; o tour fica por cima de avisos, janelas, menu e barras. Comando: `rg -o --no-filename --pcre2 --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!**/animations/**' '(?<![-a-z])z-(\[[0-9]+\]|[0-9]+)' src | wc -l` devolve hoje `75` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: M
- Depende de: E027, E029
- Status: [x]

<a id="e041"></a>

### E041 — Definir duração e curva únicas de movimento

- Onda: 2 Fundação
- Tipo: Padronização
- Problema: No Histórico do Magic Up o último de 300 cartões só aparece aos 9 segundos, e os números do painel contam por 1,5 segundo mostrando valor errado.
- Usuário percebe: Listas e painéis aparecem de uma vez, e o número certo já está na tela quando ela abre.
- Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:514` · `src/features/dashboard/components/StatCard.tsx:20` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:330` · `src/components/AppLayout.tsx:152` · `src/components/AuthLeftPanel.tsx:33` · `src/components/ProjectCard.tsx:52` (107 usos em 48 arquivos (83 transition-all, 16 durações de 300 a 700 ms e 8 molas), mais 17 cascatas de atraso por item)
- Mudança: Em tailwind.config.ts, dentro de extend, criar transitionTimingFunction com DEFAULT e standard iguais a "cubic-bezier(0.22, 1, 0.36, 1)" e transitionDuration com 250: "250ms"; em src/lib/utils.ts acrescentar ao extendTailwindMerge criado na E029 o grupo ease: [{ ease: ["standard"] }] (depois da E040, que mexe no mesmo trecho); em src/App.tsx:94 <MotionConfig reducedMotion="user"> → <MotionConfig reducedMotion="user" transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}>; as 8 molas (AppSidebar:294, AppLayout:118, OnboardingTour:167 e 184, ColumnSelector:135, LoadingScreen:14, MockupEditor:955, NotFound:29): apagar o atributo transition inteiro; na gaveta do AppLayout (se a E123 ainda não a tiver trocado pelo Sheet) e no painel do MockupEditor usar transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}; todo transition escrito no componente substitui o do MotionConfig, por isso leva a curva junto; durações do framer-motion fora do padrão (MiniSparkline:45, OnboardingTour:202, ServiceOrder:510, VideoCinema:201 e 214, VideoPreviewAnimation:88, NotFound:22): apagar o atributo transition para herdar 0,2 s e a curva; apagar também os transition={{ duration: 0.2 }} que já existem em AppLayout 140 e 164, DashboardWidgets 285 e 298 e AppSidebar 267 (e 220, se a E003 ainda não o tiver tirado); duration-300, duration-500 e duration-700 → duration-200; ui/sheet.tsx:32 duration-300 e duration-500 → duration-250 e ease-in-out → ease-standard; transition-all → transition-colors quando só muda cor ou borda; transition-transform quando há scale, rotate ou translate; transition-opacity quando só muda opacidade; transition-[width] em barra de progresso; transition-[color,background-color,border-color,box-shadow,transform] quando muda cor e sombra ou posição juntas; AppLayout.tsx:152 transition-all → transition-[margin] duration-200; atraso por item em MagicUpHistory:514, MagicUpFavorites:96, MagicUpPrompts:328, MagicUpStyles:252, InspirationGallery:71, MagicUpResultsGrid:68, VideoHistory:160, VideoPhotodump:356, ProjectCard:43, MockupListItem:38, ServiceOrderDashboard:118, StatCard:25, DashboardWidgets:73 e 217, OnboardingDialog:82, AuthLeftPanel:81 e PasswordStrength:43 → transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1], delay: Math.min(i, 8) * 0.02 }}, com o nome do índice de cada arquivo; atrasos fixos de bloco em ServiceOrderDashboard (139, 187, 234, 283, 330), DashboardWidgets (106, 174), Dashboard (291, 300), CatalogAnalytics (61), VideoMoodboard (174, 204, 267, 304, 346, 389), MiniSparkline (34), NotFound (49, 57, 71, 87), LoadingScreen (49) e AuthLeftPanel (45, 61, 98) → apagar o atributo transition; StatCard.tsx:20 → const count = value; apagar o import e o arquivo src/hooks/use-count-up.ts, que só é usado ali; AuthLeftPanel.tsx: apagar o bloco das 6 partículas sem fim (linhas 20 a 36); NotFound.tsx:37 e EmptyState.tsx:30: tirar o repeat: Infinity e o movimento de sobe e desce (na NotFound, se a E028 ainda não tiver apagado o bloco; no EmptyState, se a E070 ainda não o tiver feito); ease-out em MockupListItem.tsx:41 e BrandAdherenceGauge.tsx:53 → apagar; nas 3 rolagens suaves por código (OnboardingTour:106, ScrollToTop:21 e PreviewThumbStrip:30) behavior: "smooth" → behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"; ficam como estão: os três movimentos contínuos de LoadingScreen (19, 29 e 41), os ícones girando enquanto carrega, o cursor do ui/input-otp e as animações de vídeo.
- Arquivos: `grep -rnE 'transition-all|duration-(300|500|700)|type: "spring"|delay: |repeat: Infinity' src --include=*.tsx | grep -v animations; mais src/components/OnboardingTour.tsx, src/components/ScrollToTop.tsx, src/features/dam/components/PreviewThumbStrip.tsx, tailwind.config.ts, src/lib/utils.ts, src/App.tsx e src/hooks/use-count-up.ts`
- Aceite: O comando devolve 0. Na tela, em 1366 px: com 300 imagens no Histórico do Magic Up, todos os cartões têm opacidade 1 até 400 ms depois de a lista chegar; no Dashboard, o primeiro número pintado em cada cartão já é o valor final. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!**/animations/**' 'transition-all|duration-(300|500|700)|type: "spring"' src | wc -l` devolve hoje `107` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E029
- Status: [x]

<a id="e042"></a>

### E042 — Aplicar o tema antes da primeira pintura

- Onda: 2 Fundação
- Tipo: Correção
- Problema: No tema claro a tela abre preta e só fica branca cerca de 320 milésimos depois, e a barra do navegador no celular fica escura sempre.
- Usuário percebe: Quem usa o tema claro deixa de ver o piscar escuro a cada abertura, e a barra do celular acompanha o tema.
- Evidência: `src/components/ThemeProvider.tsx:25` · `src/components/ThemeProvider.tsx:22` · `src/index.css:176` · `index.html:9` (1 carga medida (fundo escuro aos 271 ms, branco aos 593 ms) e 1 cor fixa do navegador)
- Mudança: No index.html, logo depois da linha 9 (theme-color) e antes das folhas de estilo, incluir um <script> sem src que, dentro de try/catch, lê localStorage.getItem("mockstudio-theme"), usa "dark" quando não houver valor, tira as classes light e dark de document.documentElement, põe a classe do tema e grava no meta theme-color #0e0e11 (escuro) ou #fafafa (claro); index.html:9 content #0b0b12 → #0e0e11, valor do tema padrão; em ThemeProvider.tsx, dentro do useEffect que troca a classe, atualizar também document.querySelector('meta[name="theme-color"]') com #0e0e11 no escuro e #fafafa no claro; em src/index.css apagar a regra transition do body (linhas 175 a 177), para a troca ser imediata; manter a chave mockstudio-theme e o escuro como padrão; a política de segurança do vercel.json já aceita script dentro da página.
- Arquivos: `index.html, src/components/ThemeProvider.tsx e src/index.css`
- Aceite: O comando devolve 1. Na tela, em 1366 px, com mockstudio-theme = light e a rede lenta simulada: a primeira pintura já tem fundo claro (sem quadro em rgb(14,14,17)). Em 375 px: ao trocar o tema, o meta theme-color muda para #fafafa no claro e #0e0e11 no escuro. Comando: `grep -c 'getItem("mockstudio-theme")' index.html` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: P · Risco: M
- Depende de: —
- Status: [x]

## Onda 3 — Fontes e proporções globais

<a id="e043"></a>

### E043 — Subir para 12 px todo texto de 7, 8 e 9 px

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Há 104 usos de texto com 7, 8 ou 9 px, que viram 245 textos na tela, de 25% a 42% menores que o mínimo legível.
- Usuário percebe: Dá para ler sem aproximar o rosto: réguas, horários, etiquetas e legendas do editor, do Magic Up e do vídeo.
- Evidência: `src/features/mockup/components/EditorRightPanel.tsx:539` · `src/features/mockup/components/MockupCanvas.tsx:240` · `src/features/magic-up/pages/MagicUpHistory.tsx:561` · `src/features/video/pages/VideoCinema.tsx:305` · `src/features/magic-up/components/InspirationGallery.tsx:53` · `src/features/dam/components/BrandPreviewCard.tsx:89` (104 usos em 37 arquivos, fora a animação de vídeo MatrixRain)
- Mudança: text-[7px], text-[8px] e text-[9px] → text-caption em todos os usos; onde houver sm:text-[10px] ou sm:text-xs junto do texto trocado, apagar a variante; réguas em MockupCanvas.tsx:240 e 254: manter o <span> em todas as marcas e somar a classe invisible quando i % 5 !== 0, para os riscos não saírem do lugar; na régua lateral, mr-1 → mr-0.5 e o risco w-2 (linha 255) → w-1, para dois dígitos caberem; as duas réguas continuam com 24 px; rótulos da área no canvas (MockupCanvas.tsx:311, 314 e 317; MockupEditor.tsx:739, 742 e 745): text-caption whitespace-nowrap, com -bottom-4 → -bottom-5 na largura e -right-8 → -right-10 na altura; o nome da área continua em -top-5; pílulas de categoria em InspirationGallery.tsx:53: px-2 py-0.5 text-[9px] → h-8 px-3 text-caption, e gap-1 do grupo → gap-2; botões Usar e Copiar da mesma galeria (linhas 85 e 95): py-1 → h-8; botão Limpar em EditorRightPanel.tsx:508: h-5 px-1.5 → h-8 px-3; etiquetas Badge com h-3.5 ou h-4 e px-1 nos painéis de Organização, em BatchOcrDialog.tsx:305 e AssetUploadAutoSuggestions.tsx:29 → h-5 px-2; botões de posição da marca d'água em EditorRightPanel.tsx:852: px-1 py-1 → h-8 px-1; histórico de posição em EditorRightPanel.tsx:535 e 539: a linha cresce para caber 16 px de texto, sem altura fixa; dias da semana do calendário em DashboardWidgets.tsx:199: w-4 → w-6; selo de contraste em BrandPreviewCard.tsx:89, que em 12 px cobriria a bolinha de cor: absolute -bottom-1 -right-1 → absolute top-full left-1/2 mt-1 -translate-x-1/2, com text-caption leading-none px-1, e na linha 74 flex gap-2 mt-3 → flex gap-4 mt-3 pb-5; descrições de cartão com truncate que passam a cortar em VideoCinema.tsx, VideoPhotodump.tsx e MagicUpProductPickerModal.tsx → line-clamp-2; parágrafo de duas ou mais linhas em 12 px recebe leading-[18px]; não mexer em src/features/video/components/animations.
- Arquivos: `grep -rnE 'text-\[(7|8|9)px\]' src --include=*.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 e 375 px, em /mockup/editor, /magicup/history e /video/cinema: nenhum texto com font-size de 7, 8 ou 9 px; as réguas mostram 0, 5, 10 sem números encostados e com um risco a cada 20 px; as pílulas da galeria medem 32 px de altura. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!**/animations/**' 'text-\[(7|8|9)px\]' src | wc -l` devolve hoje `104` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E029
- Status: [x]

<a id="e044"></a>

### E044 — Subir para 12 px todo texto de 10 px

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: O tamanho de 10 px é o segundo mais usado do sistema: 499 usos em 115 arquivos, em rótulos, datas, quantidades e situação da OS.
- Usuário percebe: Data de entrega, quantidade, situação da OS e rótulos dos painéis ficam legíveis em notebook comum.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:502` · `src/features/service-orders/pages/ServiceOrderList.tsx:523` · `src/features/mockup/components/EditorRightPanel.tsx:207` · `src/features/mockup/components/MockupRightPanel.tsx:130` · `src/features/video/pages/VideoNew.tsx:250` · `src/features/catalog/components/CatalogProductGrid.tsx:100` (499 usos em 115 arquivos)
- Mudança: text-[10px] → text-caption em todos os usos; par text-[10px] sm:text-xs → só text-caption; etiquetas de arquivo em AssetCard.tsx:94, AssetListView.tsx:135 e PreviewStage.tsx:170: text-[10px] px-1.5 py-0 → text-caption px-2 py-0.5; os 16 botões com texto de 10 px (exemplo AssetUploadList.tsx:140, h-5 px-1.5): text-caption com h-8 px-3 e gap-2, menos Sugerir e Limpar Fundo (EditorRightPanel.tsx:362 e 376), que ficam com px-2 como na E024; campo de página em AssetUploadList.tsx:134: h-5 w-12 px-1 → h-8 w-14 px-2; etiquetas Badge com h-4 e px-1 ou px-1.5 → h-5 px-2; contador do sino em NotificationPanel.tsx:246: text-caption, mantendo 18 px de altura até a etapa do sino; rótulos dos painéis do editor e do Studio que passarem de uma linha em 320 px de painel: trocar truncate por quebra normal, sem reduzir a letra; descrições de produto cortadas por truncate em MagicUpProductPickerModal.tsx, VideoPhotodump.tsx e VideoCinema.tsx → line-clamp-2; parágrafo de duas ou mais linhas recebe leading-[18px]; cabeçalho de tabela em SnapshotHistoryDialog.tsx:271 a 277 → text-caption.
- Arquivos: `grep -rn 'text-\[10px\]' src --include=*.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 px, em /mockup/service-orders, /mockup/editor, /mockup/new e /dam: nenhum texto com font-size de 10 px, nenhum texto sobreposto e nenhuma barra de rolagem lateral; em 375 px, scrollWidth igual a clientWidth na lista de OS. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' 'text-\[10px\]' src | wc -l` devolve hoje `499` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E029
- Status: [x] (o item de 375 px na lista de OS fecha com a E020)

<a id="e045"></a>

### E045 — Subir para 12 px todo texto de 11 px

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: São 99 usos de 11 px (ou 0,8rem) em 50 arquivos, um degrau a 1 px do tamanho de 12 que já existe.
- Usuário percebe: Descrições do menu, avisos e histórico de arquivos ficam no mesmo tamanho dos outros textos pequenos.
- Evidência: `src/components/AppSidebar.tsx:183` · `src/components/AppSidebar.tsx:331` · `src/components/OnboardingTour.tsx:217` · `src/features/dam/components/AssetAuditTrail.tsx:464` · `src/features/dam/components/AssetVersionHistory.tsx:181` · `src/components/ui/calendar.tsx:31` (98 usos de 11 px em 49 arquivos e 1 de 0,8rem no calendário)
- Mudança: text-[11px] → text-caption em todos os usos; ui/calendar.tsx text-[0.8rem] → text-caption, mantendo as colunas de w-9; descrição do módulo no menu (AppSidebar.tsx:183): text-caption truncate, com min-w-0 no div da linha 181, para ficar em uma linha só; contadores do menu (AppSidebar.tsx:186): text-caption, mantendo min-w-[18px] h-[18px]; tour (OnboardingTour.tsx:217 e a outra linha de 11 px): text-caption leading-[18px]; Button com 11 px (5 usos): text-caption.
- Arquivos: `grep -rnE 'text-\[(11px|0\.8rem)\]' src --include=*.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 px: as descrições dos 4 módulos do menu têm 12 px e ocupam uma linha só, com reticências se faltar espaço; o painel de notificações e o tour não têm texto de 11 px. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' 'text-\[(11px|0\.8rem)\]' src | wc -l` devolve hoje `99` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E029
- Status: [x]

<a id="e046"></a>

### E046 — Levar os títulos de 14 px das telas de estúdio para 20 px

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Em 14 telas o título tem 14 px, igual ao texto comum e menor que o nome da marca no menu (24 px).
- Usuário percebe: Ao abrir o editor, o Mockup Studio, o Magic Up ou o vídeo, dá para saber na hora em que tela se está.
- Evidência: `src/features/mockup/components/MockupTopBar.tsx:51` · `src/features/mockup/components/EditorTopBar.tsx:62` · `src/features/magic-up/pages/MagicUpGenerate.tsx:142` · `src/features/dam/pages/DamPreviewPage.tsx:363` · `src/features/video/pages/VideoMoodboard.tsx:162` · `src/features/magic-up/pages/MagicUpPrompts.tsx:161` (14 títulos de 14 px em 14 arquivos, mais 1 de 20 px e 1 com degradê)
- Mudança: H1 com text-sm em MockupTopBar:51, EditorTopBar:62, MagicUpGenerate:142, MagicUpHistory:211, MagicUpFavorites:40, MagicUpStyles:110, MagicUpJobs:99, VideoNew:232, VideoMoodboard:148, VideoPhotodump:128, VideoInspiration:226, VideoCinema:136 e CharacterStudio:198 → text-title-sm font-display font-semibold text-foreground; DamPreviewPage.tsx:363 font-bold text-sm leading-none → text-title-sm font-display font-semibold, e o subtítulo da linha 364 de 10 px → text-caption text-muted-foreground; manter a barra de 48 px; onde título e contagem dividem a linha, pôr min-w-0 truncate no título para ele ceder espaço antes dos botões; MagicUpPrompts.tsx:161 text-xl font-bold → text-title-sm font-semibold md:text-title md:font-bold (tela de trabalho comum, 24 px no computador); VideoHistory.tsx:61 e 62: tirar o span text-gradient-primary e deixar o título todo em text-foreground, com text-title-sm font-semibold md:text-title md:font-bold; VideoMoodboard.tsx:162, frase de apoio de 20 px → text-section font-semibold sem font-display, menor que o título da tela; não trocar os textos dos títulos nem os nomes do menu nesta etapa.
- Arquivos: `grep -rnE '<h1[^>]*text-sm' src --include=*.tsx; mais MagicUpPrompts.tsx, VideoHistory.tsx e VideoMoodboard.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 px: o H1 mede 20 px nas 14 telas e 24 px em /magicup/prompts e /video/history; a barra dos estúdios continua com 48 px; em 375 px o título não empurra botão para fora da tela. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' '<h1 [^\n]*text-sm' src | wc -l` devolve hoje `14` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E029
- Status: [x]

<a id="e047"></a>

### E047 — Levar os títulos de 16, 18 e 20 px das telas de trabalho para 24 px

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Doze títulos de telas de trabalho têm 16, 18 ou 20 px, enquanto o catálogo e a biblioteca já usam 24.
- Usuário percebe: Lista de OS, painel de OS, rascunhos, modelos e configurações passam a ter o mesmo título forte do resto do sistema.
- Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:70` · `src/features/service-orders/pages/ServiceOrderList.tsx:306` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:94` · `src/features/mockup/pages/MockupDrafts.tsx:76` · `src/pages/Settings.tsx:388` · `src/pages/ArchitectureDocs.tsx:19` (12 títulos em 11 arquivos: 1 de 16 px, 5 de 18 px e 6 de 20 px)
- Mudança: Classe de tamanho e peso do H1 → text-title-sm font-semibold md:text-title md:font-bold, com font-display text-foreground (20 px no celular, 24 px a partir de 768 px); aplicar em ServiceOrderTopBar:70 (text-base), ServiceOrderList:306 (text-lg), Settings:388 (text-lg), ArchitectureDocs:19 (text-lg tracking-tight), BrandSharePublicPage:106 e 125 (text-lg), ServiceOrderDashboard:94, MockupTemplates:76, MockupCompare:163, MockupDrafts:76, MockupHistory:28 e BrandHistoryPage:139 (text-xl); ícones dentro desses títulos → w-5 h-5; na barra da OS (ServiceOrderTopBar.tsx) manter py-3 e o número da OS abaixo do título em text-caption; a barra pode crescer até 8 px; não mexer em Auth, ResetPassword e NotFound, que são vitrine, nem no Dashboard, que já chega a 24 px.
- Arquivos: `src/features/service-orders/components/ServiceOrderTopBar.tsx, src/features/service-orders/pages/{ServiceOrderList,ServiceOrderDashboard}.tsx, src/features/mockup/pages/{MockupTemplates,MockupCompare,MockupDrafts,MockupHistory}.tsx, src/features/dam/pages/{BrandSharePublicPage,BrandHistoryPage}.tsx, src/pages/{Settings,ArchitectureDocs}.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 px: H1 com font-size 24 px e peso 700 nas telas listadas; em 375 px: 20 px, peso 600 e em até duas linhas. Comando: `rg -o --no-filename -U --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!**/magic-up/**' --glob '!**/ResetPassword.tsx' --glob '!**/Dashboard.tsx' '<h1[^{}"]*"[^"]*\btext-(base|lg|xl)\b' src | wc -l` devolve hoje `12` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E029
- Status: [x]

<a id="e048"></a>

### E048 — Reduzir para 24 px os títulos de 30 px e seus ícones

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Cinco telas têm título de 30 px, três delas com ícone de 32 px maior que o próprio texto, e os 46 títulos do sistema dividem-se entre dois pesos.
- Usuário percebe: Clientes, auditoria e análises ganham espaço no topo e ficam iguais às outras telas.
- Evidência: `src/features/clients/pages/ClientsPage.tsx:206` · `src/features/clients/pages/ClientsPage.tsx:207` · `src/features/audit/pages/AuditLogPage.tsx:182` · `src/features/organization/pages/OrganizationPage.tsx:99` · `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:109` · `src/features/catalog/pages/CatalogPage.tsx:159` (5 títulos de 30 px, 3 ícones de 32 px e 7 ícones de 24 px)
- Mudança: ClientsPage:206, AuditLogPage:182 e OrganizationPage:99 text-3xl font-bold → text-title-sm font-semibold md:text-title md:font-bold font-display; DashboardAnalyticsPage:109 e DashboardWidgetsPage:94 text-2xl sm:text-3xl font-semibold tracking-tight → a mesma classe; ícones do título h-8 w-8 em ClientsPage:207, AuditLogPage:183 e OrganizationPage:100 → w-5 h-5; ícones do título h-6 w-6 em CatalogPage:159, DashboardAnalyticsPage:110, AuditEventDetailPage:188, IntegrationsPage:17, DamCollectionsPage:144, DamTrashPage:95 e DamLibraryHeader:84 → w-5 h-5; títulos que já têm 24 px (CatalogPage:158, DamCollectionsPage:143, DamTrashPage:94, DamLibraryHeader:83, BrandGuidelinesPage:522, BrandSharePublicPage:153, AuditEventDetailPage:187 e IntegrationsPage:16): text-2xl → text-title font-bold; IntegrationsPage passa de font-semibold para font-bold; regra de peso única: 700 no título de 24 px e 600 no de 20 px; não mexer no título de Auth, que é vitrine.
- Arquivos: `src/features/clients/pages/ClientsPage.tsx, src/features/audit/pages/*.tsx, src/features/organization/pages/OrganizationPage.tsx, src/pages/DashboardWidgetsPage.tsx, src/features/dashboard/pages/DashboardAnalyticsPage.tsx, src/features/catalog/pages/CatalogPage.tsx, src/features/dam/pages/*.tsx, src/features/dam/components/DamLibraryHeader.tsx e a página de Integrações (grep -rln '<h1' src/features/integrations)`
- Aceite: O comando devolve 0. Na tela, em 1366 px, em /clients, /audit, /organization e /dashboard/analytics: H1 com 24 px e peso 700, ícone do título com 20 px. Comando: `rg -o --no-filename -U --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!**/Auth.tsx' '<h1[^{}"]*"[^"]*\btext-3xl\b' src | wc -l` devolve hoje `5` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E029
- Status: [x]

<a id="e049"></a>

### E049 — Acertar título e respiro interno do card

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: O título do cartão nasce com 24 px, igual ao da página, e por isso 31 dos 36 usos trocam o tamanho à mão; o respiro interno varia entre 8 valores.
- Usuário percebe: Os cartões ficam alinhados entre si, e o título do cartão deixa de competir com o da página.
- Evidência: `src/components/ui/card.tsx:27` · `src/features/clients/pages/ClientsPage.tsx:230` · `src/features/organization/components/MaintenancePanel.tsx:101` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:140` · `src/features/magic-up/pages/MagicUpHistory.tsx:232` · `src/features/dam/components/AssetCard.tsx:87` (36 usos de CardTitle (31 com tamanho próprio) e 116 de 341 cartões visíveis com 12 px de respiro)
- Mudança: ui/card.tsx:27 text-2xl font-semibold leading-none tracking-tight → text-section font-semibold; tirar text-sm, text-base, text-lg e font-semibold dos 29 CardTitle que repetem tamanho (Organização, Auditoria, BrandSharePublicPage, DashboardAnalyticsPage e DashboardWidgetsPage), mantendo flex, gap e quebra; OsWebhookQueueTab.tsx:69 e IntegrationQueueTab.tsx:199, que são rótulo de número: text-sm font-medium → text-body font-medium text-muted-foreground; ClientsPage.tsx:230, contagem de clientes → className="text-body font-medium text-muted-foreground"; em src/index.css, na regra h1 a h6 com font-family: var(--font-display), deixar só h1 e criar h2, h3, h4, h5, h6 com font-family: var(--font-body); títulos de janela em ui/dialog.tsx, ui/alert-dialog.tsx, ui/sheet.tsx e ui/drawer.tsx: acrescentar font-display, para continuarem em Space Grotesk; tirar font-display dos títulos e mensagens com 16 px ou menos em MagicUpHistory:493, MagicUpProductPickerModal:49, MagicUpResultsGrid:40, MagicUpFavorites:80, MagicUpJobs:155 e 167, VideoInspiration:63, VideoNew:463, 652 e 692, VideoHistory:148 e 202, VideoPhotodump:268 e 396, ProjectCard:104, MockupListItem:69, OnboardingTour:214, MockupTemplates:112, MockupCompare:185, MockupDrafts:150 e MockupHistory:63; respiro p-3 → p-4 em StatCard:26 e DashboardSkeleton:5 (que ficam só com p-4), MagicUpHistory:232, 236, 240, 246 e 296, MagicUpJobs:180, AuditAlertsManager:167, ClientContactsDialog:239, RemixOriginPanel:115, LongRunningTxnsPanel:179, MaintenanceDurationPanel:170, SloBaselinePanel:154, OnboardingDialog:84, AssetCard:87, MockupDrafts:182, MockupHistory:114 e VideoHistory:201; respiro p-5 → p-4 em ServiceOrderDashboard:119, 140, 188, 235, 284 e 331, ClientApprovalPage:400 e DamCollectionsPage:266; respiro p-5 → p-6 nas janelas de confirmação de MagicUpPrompts:415 e MagicUpStyles:346; cartões vazios com p-8 e p-12 ficam como estão, pois mudam na etapa do estado vazio.
- Arquivos: `grep -rnE '<CardTitle|bg-card' src --include=*.tsx; mais src/components/ui/{card,dialog,alert-dialog,sheet,drawer}.tsx e src/index.css`
- Aceite: O comando devolve 0. Na tela, em 1366 px: título de cartão com 16 px, peso 600 e fonte Inter em /organization; "28 cliente(s)" com 14 px em /clients; cartões de /mockup/service-orders/dashboard e do Histórico do Magic Up com 16 px de respiro; título de janela em Space Grotesk. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' '<CardTitle[^\n]*text-(xs|sm|base|lg|xl)' src | wc -l` devolve hoje `31` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E029
- Status: [x]

<a id="e050"></a>

### E050 — Usar um só tamanho nos títulos de seção

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Os títulos de seção usam 8 tamanhos, de 10 a 36 px, e os rótulos em maiúsculas são montados de 25 jeitos diferentes.
- Usuário percebe: Fica claro onde começa cada parte da tela, no painel de OS, no Dashboard, no editor e no Magic Up.
- Evidência: `src/features/dashboard/components/DashboardWidgets.tsx:64` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:142` · `src/features/service-orders/components/SectionTitle.tsx:13` · `src/features/mockup/pages/ClientApprovalPage.tsx:401` · `src/features/mockup/components/MockupAreaStep.tsx:63` · `src/features/video/pages/VideoMoodboard.tsx:176` (101 títulos h2 e h3 com tamanho solto em uma linha (39 h2 e 100 h3 no total) e 196 usos de maiúsculas)
- Mudança: Título de seção de página → text-section font-semibold text-foreground (16 px, Inter): SectionTitle.tsx:13, ServiceOrderDashboard (142, 190, 237, 286, 337), CatalogAnalytics (84, 131), Settings (73, 185, 396, 409, 467), ClientApprovalPage:401, MockupCompare:227, NotificationPanel:264, os h3 dos painéis de Organização com text-sm ou text-base, LastHourOverviewPanel:120, BrandGuidelinesInferHistoryPanel:71, OnboardingTour:214 e as confirmações de MagicUpStyles:350; Dashboard: h2 de DashboardWidgets.tsx:64, 110, 180 e 250, de 12 px em maiúsculas → text-section font-semibold text-foreground, sem font-mono, uppercase e tracking-wider; título de bloco grande ou de mensagem → text-heading font-display font-semibold (18 px): Dashboard:224, AuditEventDetailPage:160, ClientApprovalPage (223, 231, 250), DamCollectionsPage (176, 208), BrandGuidelinesPage:847, CatalogProductGrid:52, MockupAreaStep:49, VideoNew:702, CharacterStudio (327, 429), CharacterCreator:59, OnboardingDialog:68, MfaChallenge:71, ProtectedRoute:31, RouteErrorBoundary:49, ModuleErrorBoundary:56; EmptyState:35 → text-section font-semibold, os mesmos 16 px da E070; VideoMoodboard:162 → text-section font-semibold, se a E046 ainda não tiver mudado; nome de item dentro de cartão ou lista (h3 com text-sm e truncate) → text-body font-semibold; os de text-xs → text-caption font-semibold; rótulo de painel de estúdio, em h2, h3, h4, p ou label com uppercase → text-caption font-medium uppercase tracking-wide text-muted-foreground, só com até 3 palavras; frase maior perde uppercase e tracking; todo outro uppercase do sistema usa essa mesma receita; em etiqueta Badge e cabeçalho de tabela manter só uppercase tracking-wide; ficam como estão os títulos de vitrine (AuthLeftPanel:64) e o texto de exemplo do palco (VideoCinema:217 e BrandApplicationPreview); não criar componente novo; onde já existe SectionTitle na OS, continuar com ele.
- Arquivos: `grep -rnE '<h[234]|uppercase' src --include=*.tsx`
- Aceite: O comando devolve 2 (AuthLeftPanel e o texto de exemplo do palco de cinema). Na tela, em 1366 px: Ações Rápidas e Projetos Recentes no Dashboard com 16 px e peso 600; os títulos dos gráficos do painel de OS com 16 px; os rótulos dos painéis do editor com 12 px, em Inter, todos com o mesmo espaçamento. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' '<h[23]\b[^\n]*\btext-(xs|sm|base|lg|xl|2xl|3xl|4xl)\b' src | wc -l` devolve hoje `101` e deve devolver `2`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E029, E049
- Status: [x]

<a id="e051"></a>

### E051 — Trocar a fonte de máquina de escrever por Inter fora de código

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: A letra de máquina de escrever aparece em 824 textos visíveis, e 54% deles são texto comum, como nome de produto, instrução e rótulo de campo.
- Usuário percebe: Nomes, instruções e rótulos ficam mais fáceis de ler, e a letra especial passa a indicar só código e número de OS.
- Evidência: `src/features/mockup/components/EditorRightPanel.tsx:584` · `src/features/magic-up/pages/MagicUpPrompts.tsx:367` · `src/features/magic-up/pages/MagicUpHistory.tsx:574` · `src/features/service-orders/pages/ServiceOrderList.tsx:368` · `src/features/audit/components/AuditFilters.tsx:185` · `src/features/video/pages/VideoCinema.tsx:282` (442 usos em 109 arquivos, 227 deles em Mockup, Magic Up, Vídeo e Dashboard)
- Mudança: Apagar font-mono de rótulo, título, nome de produto, instrução para a IA, contagem, data, porcentagem, medida, botão, etiqueta e mensagem; onde o texto apagado for número que muda (contagem, porcentagem, zoom, custo, tempo, página, medida em cm) acrescentar tabular-nums; em Mockup, Magic Up, Vídeo e Dashboard manter só 10 usos: SKU em MagicUpHistoryDetail:48 e EditorRightPanel:226, códigos com barra em MagicUpStyles:262 e 327, os 5 atalhos de teclado de MockupRightPanel:525 a 541 e o link de aprovação em MockupEditor:1068; em OS manter no número da OS (ServiceOrderList:497, ServiceOrder:519, ServiceOrderTopBar:72), no SKU (ServiceOrder:624) e no atalho ESC (PdfPreviewDialog:86); tirar de medidas, DPI, quantidades, versão, página, gráfico e filtros; em Catálogo manter no SKU (CatalogProductGrid:97 e ProductPicker:152); em Biblioteca manter em código de cor, identificador curto, texto lido da imagem, JSON e atalhos; tirar de nota, porcentagem, contagem e contraste; em Auditoria manter em nome de tabela, identificador, IP, JSON e atalhos (AuditDiffDialog, AuditDiffView, AuditEventDetailPage, AuditLogPage e os campos de busca por identificador, chave, IP e navegador de AuditFilters); tirar dos nomes de período e dos valores do filtro que já são palavras; em Organização manter em nome de tabela, índice, PID, endereço de log, comando e consulta SQL; tirar de rótulo, tamanho, custo, tempo, contagem e data; nas telas gerais manter em KeyboardShortcutsDialog:45, no atalho do menu, nos nomes de erro de ModuleErrorBoundary:71 e RouteErrorBoundary:68, no endereço de NotFound:61 e em Settings:269 e 292; tirar de LoadingScreen, OnlineIndicator, PdfProgressOverlay, ProjectCard, MockupListItem, AuthLeftPanel, ui/chart.tsx:246 e ui/tag-counter.tsx:31; não mexer nas animações de vídeo.
- Arquivos: `grep -rn 'font-mono' src --include=*.tsx`
- Aceite: O comando devolve 10. Na tela, em 1366 px: em /mockup/editor e /magicup/generate só SKU, atalho, código e link usam JetBrains Mono; em /mockup/service-orders só o número da OS; nenhum rótulo de campo com essa letra. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!**/animations/**' '\bfont-mono\b' src/features/magic-up src/features/video src/features/mockup src/features/dashboard | wc -l` devolve hoje `227` e deve devolver `10`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E029
- Status: [x]

<a id="e052"></a>

### E052 — Carregar só os pesos usados e definir fontes de reserva

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: A página baixa 12 combinações de letra e peso, duas delas sem nenhum uso, e 146 textos pedem um negrito que nunca foi carregado.
- Usuário percebe: A tela carrega um pouco mais rápido, o negrito fica igual em todo lugar e a aparência não se perde se a fonte falhar.
- Evidência: `src/components/AppSidebar.tsx:319` · `src/features/catalog/components/CatalogAnalytics.tsx:65` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:126` · `src/index.css:61` · `index.html:18` · `tailwind.config.ts:26` (12 pesos declarados em 2 linhas do index.html, 146 textos com peso 700 sem fonte e 85 usos de font-bold)
- Mudança: index.html:18 e 22 → family=Space+Grotesk:wght@600;700&family=JetBrains+Mono&family=Inter:wght@400;500;600&display=swap (JetBrains Mono só no peso 400), com o atributo data-app-font nos dois <link>; em src/features/dam/lib/google-fonts-loader.ts:12 o seletor → link[href*="fonts.googleapis.com"]:not([data-app-font]), para a prévia da marca de um cliente que use Space Grotesk continuar baixando todos os pesos; src/index.css:61 a 63 → --font-display: "Space Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; --font-mono: "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace; --font-body: "Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; tailwind.config.ts:24 a 26 → sans: ["var(--font-body)"], display: ["var(--font-display)"], mono: ["var(--font-mono)"], apagando body, que tem 0 usos; font-bold → font-semibold em todo texto em Inter: números de cartão sem font-display (CatalogAnalytics 65 a 77, ServiceOrderDashboard:126, MagicUpHistory 233 a 241, MagicUpJobs:121, VideoHistory:71, MockupDrafts 96 e 100, LastHourOverviewPanel:75, MockupEditor:938), iniciais e contadores (AppSidebar 186 e 319, NotificationPanel:246), EditorRightPanel (406, 439, 453, 535), AssetUploadList:70 e BrandPreviewCard:89; font-bold fica só junto de Space Grotesk, no título de 24 px, na marca, na vitrine e nos números que já têm font-display; prévia da marca do cliente (BrandApplicationPreview e BrandPreviewCard 54, 60 e 118) não muda, pois usa a fonte do cliente; font-mono junto de font-medium, font-semibold ou font-bold → tirar o peso, exceto no número da OS da lista, que fica em 400 com text-foreground.
- Arquivos: `index.html, src/index.css, tailwind.config.ts, src/features/dam/lib/google-fonts-loader.ts e grep -rn 'font-bold' src --include=*.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 px, no Dashboard: a aba de rede mostra só os pesos 400, 500 e 600 de Inter, 600 e 700 de Space Grotesk e 400 de JetBrains Mono; com fonts.googleapis.com bloqueado, o texto aparece na fonte do sistema operacional e não em Arial ou Times. Comando: `grep -c 'wght@300' index.html` devolve hoje `2` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E051
- Status: [x]

<a id="e053"></a>

### E053 — Levar eixos e legendas dos gráficos a 12 px na cor do tema

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Em 19 dos 22 pontos os gráficos usam letra de 9, 10 ou 11 px, e na tela de análises a data da caixa de detalhe some, com contraste de 1,1 para 1.
- Usuário percebe: Dá para ler os dias, as quantidades e a caixa que abre ao passar o mouse, no claro e no escuro.
- Evidência: `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:150` · `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:152` · `src/features/mockup/pages/MockupDrafts.tsx:119` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:208` · `src/features/dashboard/components/DashboardWidgets.tsx:119` · `src/features/magic-up/pages/MagicUpHistory.tsx:265` (19 usos abaixo de 12 px em 7 telas)
- Mudança: Criar src/lib/chart-theme.ts com export const CHART_FONT_SIZE = 12; chartTick = { fontSize: CHART_FONT_SIZE, fill: "hsl(var(--muted-foreground))" }; chartTooltip = { contentStyle: { background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontSize: CHART_FONT_SIZE }, labelStyle: { color: "hsl(var(--foreground))" }, itemStyle: { color: "hsl(var(--foreground))" }, cursor: { fill: "hsl(var(--muted) / 0.4)" } }; chartLegend = { fontSize: CHART_FONT_SIZE, color: "hsl(var(--muted-foreground))" }; tick={{ fontSize: 9, 10 ou 11 ... }} → tick={chartTick} em DashboardAnalyticsPage (150, 151), DashboardWidgets (119, 125), RemixOriginPanel (127, 128), MagicUpHistory (265, 271), CatalogAnalytics (139, 145), ServiceOrderDashboard (208, 214, 246, 250) e MockupDrafts (119); contentStyle das caixas de detalhe em DashboardWidgets:130, RemixOriginPanel:129, MagicUpHistory 276 e 316 e CatalogAnalytics 103 e 147 → {...chartTooltip}, mantendo formatter e labelFormatter; DashboardAnalyticsPage:152: acrescentar {...chartTooltip} e, no YAxis da linha 151, allowDecimals={false}; legendas em RemixOriginPanel:137 e ServiceOrderDashboard 171 e 269 → wrapperStyle={chartLegend}; RemixOriginPanel: tirar stroke="currentColor" dos dois eixos; se os nomes do eixo encostarem em 375 px, usar interval="preserveStartEnd", sem reduzir a letra.
- Arquivos: `grep -rnE 'fontSize: ?(9|10|11)' src --include=*.tsx; novo arquivo src/lib/chart-theme.ts`
- Aceite: O comando devolve 0. Na tela, em 1366 px, nos dois temas: textos dos eixos com 12 px e cor igual a --muted-foreground; em /dashboard/analytics a caixa de detalhe tem fundo do cartão e a data com contraste de pelo menos 4,5 para 1; o eixo de chamadas só mostra números inteiros. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' 'fontSize: ?(9|10|11)\b' src | wc -l` devolve hoje `19` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E029
- Status: [x]

<a id="e054"></a>

### E054 — Levar a 16 px os ícones menores ao lado de texto

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: De 995 ícones ao lado de texto, 383 têm menos de 16 px, e 308 ícones dentro de botão declaram um tamanho que o botão ignora.
- Usuário percebe: Os ícones de data, produto, arquivo e situação ficam reconhecíveis de relance.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:509` · `src/features/magic-up/components/InspirationGallery.tsx:87` · `src/features/video/pages/VideoHistory.tsx:211` · `src/features/mockup/components/EditorRightPanel.tsx:536` · `src/components/Breadcrumbs.tsx:75` · `src/components/LayoutPopover.tsx:25` (532 usos de 10, 12 e 14 px em 147 arquivos (211 ícones fora de botão e 302 dentro; o resto são marcas de estado))
- Mudança: Ícone dentro de Button (ou de AlertDialogAction e AlertDialogCancel): apagar as classes de largura e altura w-2.5, w-3, w-3.5 e w-5, pois ui/button.tsx já fixa 16 px; manter as outras classes, como animate-spin; ícone fora de botão ao lado de texto de 12 a 14 px: w-2.5 h-2.5, w-3 h-3 e w-3.5 h-3.5 → w-4 h-4 shrink-0, inclusive a seta de ui/navigation-menu.tsx:52; ícone de 28 px (w-7 h-7) ao lado de texto → w-5 h-5; ícone ao lado de título h1 ou h2 → w-5 h-5; gap-1 entre esse ícone e o texto → gap-2, menos dentro de etiqueta, que fica com gap-1; etiqueta com altura h-4 que receber ícone de 16 px → h-5; SectionTitle.tsx:11 → w-4 h-4 dentro do quadro de 28 px; ficam como estão 23 usos que não são ícone ao lado de texto: ponto de presença (AppSidebar:322), quadrinhos de legenda (DashboardWidgets 186 a 190 e FailureHeatmapPanel 99 a 103), marcas de seleção em ui/context-menu, ui/dropdown-menu, ui/menubar, ui/select, ui/radio-group e ui/chart, e os símbolos dentro de quadros de 16 px (MockupCanvas:357, MockupEditor:792 e EditorViewThumbnails:64).
- Arquivos: `grep -rnE '(w|h)-(2\.5|3|3\.5) (w|h)-(2\.5|3|3\.5)' src --include=*.tsx`
- Aceite: O comando devolve 23. Na tela, em 1366 px, em /mockup/service-orders: todos os ícones das linhas medem 16 por 16 px, a linha não ganha quebra nova e nenhum botão muda de altura. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' '\bw-(2\.5|3|3\.5) h-(2\.5|3|3\.5)\b|\bh-(2\.5|3|3\.5) w-(2\.5|3|3\.5)\b' src | wc -l` devolve hoje `532` e deve devolver `23`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e055"></a>

### E055 — Tirar a opacidade dos textos do menu e do texto suave

- Onda: 3 Fontes e proporções globais
- Tipo: Correção
- Problema: Em 45 pontos o texto cinza ou colorido ainda perde força com transparência, e nas datas do Histórico o contraste cai para 2,64 para 1, quando o mínimo é 4,5.
- Usuário percebe: Descrições do menu, datas, dicas e os avisos dos números do painel deixam de sumir no fundo, no claro e no escuro.
- Evidência: `src/components/AppSidebar.tsx:183` · `src/components/AppSidebar.tsx:355` · `src/features/service-orders/pages/ServiceOrderList.tsx:523` · `src/features/magic-up/pages/MagicUpHistory.tsx:579` · `src/features/dashboard/components/StatCard.tsx:42` · `src/features/service-orders/components/ArtUploadField.tsx:149` (45 usos fora das animações: 25 no cinza, 5 no menu, 8 no texto principal e 7 na cor primária)
- Mudança: text-sidebar-foreground/60, /50 e /40 em AppSidebar.tsx (183, 331, 341, 352 e 355) → text-sidebar-foreground; text-muted-foreground/30 a /80 → text-muted-foreground, em textos (ServiceOrderList:523, MagicUpHistory:579, MagicUpFavorites:156, MagicUpJobs:219, MagicUpStyles:327, VideoPhotodump:184, ArtUploadField:149, ClientSelector:66, ClientPatternBadge:64, QuickPreviewPanel:95, BrandGuidelinesInferDialog:269, BrandAdherenceGauge:109, MaintenanceStorageSection:228 e PdfProgressOverlay:83) e também nos ícones de lugar vazio, que recebem aria-hidden="true"; StatCard.tsx:42 text-[9px] sm:text-[10px] text-primary/70 → text-xs text-muted-foreground, e o rótulo acima dele text-[10px] sm:text-xs → text-xs (se a E043 e a E044 já tiverem trocado o tamanho para text-caption, mudar só a cor); text-primary/60 e /80 nos avisos de soltar logo (MockupCanvas 400 e 401, MockupEditor 866 e 867), em ArtUploadField:147 e em AssetDetailOcrSection:171 → text-primary; text-foreground/60 em Auth:123 → text-muted-foreground; text-foreground/80 e /90 (RecentIncidentsPanel 220 e 264, LongRunningTxnsPanel:220, PdfProgressOverlay:72, VersionHistoryItems:83) → text-foreground; hover:text-foreground/80 em AssetAuditTrail:239 → hover:text-muted-foreground; ui/toast.tsx:77 text-foreground/50 do botão fechar → text-muted-foreground; não mexer nas animações de vídeo.
- Arquivos: `grep -rnE 'text-(muted-foreground|sidebar-foreground|foreground|primary)/[0-9]+' src --include=*.tsx | grep -v animations`
- Aceite: O comando devolve 0. Na tela, em 1366 px, nos dois temas: descrições do menu, datas do Histórico do Magic Up, linha de criação e entrega da lista de OS e "4 abertas" no Dashboard com contraste de pelo menos 4,5 para 1. Comando: `rg -o --no-filename --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!**/animations/**' 'text-(muted-foreground|sidebar-foreground|foreground|primary)/[0-9]+' src | wc -l` devolve hoje `45` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E030, E032, E033
- Status: [x]

<a id="e056"></a>

### E056 — Compactar o rodapé do menu lateral para mostrar mais telas

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: Em um notebook de 1366 por 768 o rodapé do menu ocupa 496 px e só 4 dos 17 itens de navegação aparecem inteiros.
- Usuário percebe: O dobro de telas fica à vista no menu, sem rolar, e nada muda de lugar nem de nome.
- Evidência: `src/components/AppSidebar.tsx:313` · `src/components/AppSidebar.tsx:338` · `src/components/AppSidebar.tsx:359` · `src/components/AppSidebar.tsx:387` · `src/components/AppSidebar.tsx:183` · `src/components/AppSidebar.tsx:240` (rodapé de 496 px contra 216 px de navegação; 4 de 17 itens visíveis; 10 linhas com py-2.5)
- Mudança: Tudo em src/components/AppSidebar.tsx, mantendo os mesmos itens, nomes, destinos e ordem; importar cn de @/lib/utils; linhas 312 e 313: rodapé p-2 space-y-1 → p-2, e a linha do usuário py-2 → h-10; trocar a linha Tema (338 a 348), a linha ⌘K Busca rápida (350 a 357) e a grade de 3 (359 a 382) por uma linha só: <div className={cn("flex items-center", collapsed ? "flex-col gap-1" : "justify-between")}> com ThemeToggle, NotificationPanel, Atalhos e Tour (cabem 5 botões na linha, porque a E129 acrescenta a busca rápida), só com ícone de 16 px, cada botão com h-8 w-8 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 e aria-label; Atalhos e Tour usam o Tooltip já usado no menu; o tema e o sino usam title, com o mesmo texto do aria-label; em NotificationPanel.tsx:239, p-2 → inline-flex items-center justify-center e essas medidas, e na linha 241 w-4.5 h-4.5 (classe que não existe) → w-4 h-4; apagar o rótulo visível Tema; o ThemeToggle ganha aria-label com o mesmo texto do title; a dica ⌘K sai da linha própria e passa para o texto do Tooltip de Atalhos: "Atalhos de teclado (busca rápida: ⌘K)"; o atalho continua funcionando; linhas de Configurações, Organização, Integrações, Auditoria, Documentação, Sair e Recolher: py-2.5 → h-8 [@media(pointer:coarse)]:h-11, com ícone w-5 h-5 → w-4 h-4; botões de módulo (169 a 185): px-3 py-2.5 → h-10 px-3 [@media(pointer:coarse)]:h-11, e o subtítulo da linha 183 sai da tela e vai para um Tooltip à direita com mod.description, sem title, para não abrir duas dicas; com o menu recolhido a dica continua com o nome do módulo; marca (240): font-bold text-2xl tracking-tight → font-semibold text-lg (18 px), mantendo o degradê; avatar (316 a 320): div com bg-gradient-primary → <Avatar className="h-8 w-8"> com <AvatarFallback className="bg-gradient-primary text-xs font-semibold text-primary-foreground">{userInitials}</AvatarFallback>, de src/components/ui/avatar.tsx, mantendo o ponto de presença.
- Arquivos: `src/components/AppSidebar.tsx, src/components/ThemeToggle.tsx e src/components/NotificationPanel.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 por 768, com o grupo Mockup Studio aberto: rodapé com até 320 px, área de navegação com pelo menos 380 px e pelo menos 8 itens inteiros visíveis; com o menu recolhido (64 px) nada fica cortado na lateral; em tela de toque, itens com 44 px. Comando: `grep -c 'py-2.5' src/components/AppSidebar.tsx` devolve hoje `10` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e057"></a>

### E057 — Reduzir a faixa da trilha de 64 para 40 px e alinhá-la ao conteúdo

- Onda: 3 Fontes e proporções globais
- Tipo: Ajuste
- Problema: A trilha de navegação ocupa 64 px no topo de 39 telas e, no celular, o título só aparece 136 px abaixo do topo, sem contar o respiro da página.
- Usuário percebe: O conteúdo sobe na tela, sobretudo no celular, e o começo da trilha fica alinhado com o título da página.
- Evidência: `src/components/AppLayout.tsx:154` · `src/components/AppLayout.tsx:129` · `src/components/AppLayout.tsx:130` · `src/components/Breadcrumbs.tsx:55` · `src/components/Breadcrumbs.tsx:51` (faixa de 64 px em 39 telas; 136 px antes da página em 375 px; 3 margens esquerdas (16, 20 e 24 px))
- Mudança: Breadcrumbs.tsx: aceitar a prop className?: string e trocar flex items-center gap-3 text-xs text-muted-foreground mb-4 px-1 por cn("flex h-[var(--app-topbar)] min-w-0 items-center gap-2 px-6 text-xs text-muted-foreground", className); no computador (AppLayout.tsx:154 a 156): apagar o div p-4 pb-0 e deixar só <Breadcrumbs />; no Dashboard, sem trilha, não sobra faixa; no celular: apagar o div p-4 (AppLayout.tsx:130 a 132) e pôr <Breadcrumbs className="h-auto flex-1 px-0" /> dentro do <header> fixo criado na E027, logo depois do botão do menu, trocando nesse header px-3 por gap-3 pl-3 pr-14, espaço do botão de voltar ao topo; o main mantém o pt-14, que reserva os 56 px, também no Dashboard; em Breadcrumbs.tsx, o div da linha 59 e o <span> do último nome recebem min-w-0, e o texto do último nome recebe truncate, para não quebrar linha em 375 px; em src/index.css, --app-topbar criada na E003: 8.5rem → 3.5rem no :root e 4rem → 2.5rem dentro do @media (min-width: 768px); barras dos estúdios com px-4 (MockupTopBar, EditorTopBar, DamPreviewPage:351 e os cabeçalhos de 48 px de Magic Up e Vídeo) → px-4 md:px-6; importar cn de @/lib/utils em Breadcrumbs.tsx; não trocar os textos da trilha nesta etapa.
- Arquivos: `src/components/AppLayout.tsx, src/components/Breadcrumbs.tsx, src/index.css, src/features/mockup/components/{MockupTopBar,EditorTopBar}.tsx, src/features/dam/pages/DamPreviewPage.tsx e grep -rln 'h-12.*px-4' src/features/{magic-up,video}/pages`
- Aceite: O comando devolve 0. Na tela, em 1366 px: faixa da trilha com 40 px, começo da trilha, do título e das barras de estúdio em x = 24 px a partir do menu, título do Dashboard em y = 24; em 375 px: título de /mockup/drafts em y de até 80 px e trilha dentro da barra do topo, que continua visível ao rolar; nenhuma tela de altura cheia ganha rolagem dupla. Comando: `grep -cE 'p-4 pb-0|p-4 flex items-center gap-4' src/components/AppLayout.tsx` devolve hoje `2` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E003, E027
- Status: [x]

<a id="e058"></a>

### E058 — Levar ícone, rótulo e campo para o espaço de 8 px

- Onda: 3 Fontes e proporções globais
- Tipo: Padronização
- Problema: Há 456 espaços de 6 ou 10 px fora da medida do sistema, 112 ícones de botão com margem dobrada, e na janela Novo cliente o rótulo fica a 3 px do campo.
- Usuário percebe: Ícone e texto ficam juntos do mesmo jeito em todos os botões, e cada rótulo fica claramente ligado ao seu campo.
- Evidência: `src/features/catalog/pages/CatalogPage.tsx:172` · `src/features/clients/pages/ClientsPage.tsx:301` · `src/features/dam/components/DamLibraryHeader.tsx:153` · `src/features/mockup/pages/MockupCompare.tsx:170` · `src/components/ui/card.tsx:18` · `src/components/AppSidebar.tsx:169` (456 usos em 133 arquivos, 112 ícones com margem em 42 arquivos e 10 campos sem separação)
- Mudança: gap-1.5 → gap-2 entre ícone e texto, campos e botões; dentro de etiqueta pequena → gap-1; space-y-1.5 → space-y-2, inclusive em ui/card.tsx:18 e no cabeçalho de ui/dialog.tsx:55, ui/alert-dialog.tsx, ui/sheet.tsx e ui/drawer.tsx; space-x-1.5 → space-x-2; mt-1.5, mb-1.5, ml-1.5 e mr-1.5 → 2 da mesma direção; p-1.5 → p-2; py-1.5 → py-2 em item de menu e lista, e py-1 em etiqueta e botão que já tem altura fixa; px-1.5 → px-2; p-2.5 → p-3 em item com borda e p-2 em botão só com ícone; py-2.5 → py-2; px-2.5 → px-3; gap-2.5 → gap-2; mt-2.5 e mb-2.5 → 2; em src/components/ui aplicar a mesma tabela, menos tabs.tsx:30, menubar.tsx:39 e tooltip.tsx:20, em que py-1.5 → py-1, porque a aba e o menu ficam dentro de uma barra de 40 px (select, command, dropdown-menu, context-menu, itens de menubar e badge, este px-2.5 → px-2); etiquetas montadas à mão px-1.5 py-0.5 → px-2 py-0.5; py-0.5 em etiqueta é permitido e fica; tirar mr-1, mr-1.5, mr-2, ml-1 e ml-2 dos 112 ícones filhos de Button, que já separa com gap-2; <div><Label> com campo logo abaixo em ClientsPage.tsx (janela Novo cliente) e ClientContactsDialog.tsx (153 a 178) → <div className="space-y-2">, e o espaço entre campos space-y-3 → space-y-4 em ClientsPage.tsx:292 e gap-3 → gap-4 em ClientContactsDialog.tsx:151; não mexer em posições negativas nem em top, left, right e bottom.
- Arquivos: `grep -rnE '(gap|space-[xy]|m[trblxy]?|p[trblxy]?)-(1\.5|2\.5)' src --include=*.tsx`
- Aceite: O comando devolve 0. Na tela, em 1366 px: na janela Novo cliente, 8 px entre rótulo e campo e 16 px entre campos; em /dam, 8 px entre ícone e texto nos botões do topo; em /integrations a aba ativa não passa da barra de abas; em 375 px, os botões de /catalog não passam a ocupar mais linhas do que hoje. Comando: `rg -o --no-filename --pcre2 --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' '(?<![\w-])(gap|gap-x|gap-y|space-x|space-y|m[trblxy]?|p[trblxy]?)-(1\.5|2\.5)(?!\d)' src | wc -l` devolve hoje `456` e deve devolver `0`.
- Impacto: M · Esforço: G · Risco: B
- Depende de: —
- Status: [x]

## Onda 4 — Componentes base

<a id="e059"></a>

### E059 — Completar o botão: tamanho de 32 px, pressionado e carregando

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O botão do sistema não tem o tamanho de 32 px, então 199 usos encolhem a altura à mão (de 16 a 32 px) e 81 botões montam o próprio sinal de carregando.
- Usuário percebe: Os botões ficam fáceis de acertar, afundam ao clicar e mostram que estão trabalhando sem o texto sumir.
- Evidência: `src/components/ui/button.tsx:21` · `src/components/ui/button.tsx:39` · `src/features/magic-up/pages/MagicUpPrompts.tsx:373` · `src/features/mockup/pages/MockupDrafts.tsx:218` · `src/features/mockup/pages/ClientApprovalPage.tsx:417` (199 tags <Button> com h-4 a h-8 escrito no uso; 81 de 482 Button com Loader2 próprio (leitura da árvore do código, sem testes, stories e src/components/ui))
- Mudança: Em src/components/ui/button.tsx: criar size "xs" = "h-8 rounded-md px-3 text-xs" e size "icon-sm" = "h-8 w-8"; na base, trocar "transition-colors" por "transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98]"; criar em tailwind.config.ts, em extend.backgroundImage, "hover-veil": "linear-gradient(hsl(0 0% 0% / 0.08), hsl(0 0% 0% / 0.08))" e trocar nas variantes default, destructive e secondary (linhas 12, 13 e 15) hover:bg-primary/90, hover:bg-destructive/90 e hover:bg-secondary/80 por hover:bg-hover-veil; nos 16 <Button> que usam a classe bg-gradient-primary ou bg-gradient-accent, somar hover:bg-gradient-primary ou hover:bg-gradient-accent (a mesma de cada um), porque o véu troca a imagem de fundo e deixaria o botão transparente; criar a prop "loading?: boolean": com asChild a prop é ignorada e só children é repassado (o Slot aceita um filho só); quando true e sem asChild, o botão mostra <Loader2 className="animate-spin" aria-hidden /> antes do conteúdo, mantém o texto, recebe disabled={disabled || loading} e aria-busy="true" e a classe "[&>svg~svg]:hidden", que esconde o ícone próprio enquanto gira; nos 199 usos com h-4, h-5, h-6, h-7 ou h-8: botão com texto vira size="xs", botão só com ícone vira size="icon-sm", e saem do className h-_, w-_, px-_, text-xs, text-[..px] e gap-_; os 15 ToggleGroupItem com h-7 (AssetAuditTrail, AssetVersionHistory e LibraryActivityDialog) passam a h-8; Button de texto com h-9 vira size="sm", o de ícone de ColumnSelector:111 vira size="icon-sm", com h-10 fica no tamanho que já tem (default ou icon) e com h-11 ou h-12 vira size="lg"; em 80 dos 81 botões com Loader2 próprio, trocar o ternário por loading={condição}, manter o ícone normal (sem mr-* nem ml-*, porque o botão já dá o espaço) e o texto fixo; em LibraryExportMenu:401 o texto de progresso "Exportando x/y" continua; fica de fora "Cancelar geração" em VideoNew:740, que precisa continuar clicável enquanto gira; em src/components/MfaChallenge.tsx o botão de verificar passa a loading={...}, também com o texto mantido
- Arquivos: `src/components/ui/button.tsx`, `tailwind.config.ts`, `src/components/MfaChallenge.tsx`, `busca dos usos com altura à mão: rg -U -l '<Button[^>]*h-[4-8]' src`, `busca do carregando: rg -l 'Loader2' src -g '*.tsx'`
- Aceite: Em /mockup/drafts, /clients e /organization a 1366 px, nenhum botão feito com <Button> tem menos de 32 px de altura; em /clients, ao salvar, o botão mantém o texto, mostra o giro e tem aria-busy="true"; com o mouse sobre o botão principal o texto mantém 4,5:1 ou mais nos dois temas (na paleta da E030); em /auth o botão Entrar mantém o degradê com o mouse em cima; em /video/new, durante a geração, "Cancelar geração" continua clicável; o comando devolve 0 Comando: `rg -U --multiline-dotall -o '<Button\b(?:=\x3e|[^\x3e])*?\bh-[4-8]\b' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/ui/**' --no-filename | grep -c '<Button'` devolve hoje `199` e deve devolver `0`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E030
- Status: [x]

<a id="e060"></a>

### E060 — Usar cor cheia no botão principal e verde só para aprovar

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O botão principal aparece em degradê em 17 lugares e liso nos demais, e o verde de aprovar é pintado à mão com 2 verdes diferentes.
- Usuário percebe: O botão mais importante tem sempre a mesma cara, e o verde passa a significar só uma coisa: aprovar.
- Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:424` · `src/features/mockup/components/MockupRightPanel.tsx:549` · `src/features/video/pages/CharacterStudio.tsx:414` · `src/features/magic-up/pages/MagicUpPrompts.tsx:373` · `src/features/magic-up/pages/MagicUpPrompts.tsx:168` · `src/features/mockup/pages/MockupDrafts.tsx:82` (17 <Button> com degradê: 12 em tela de trabalho e 5 na vitrine e nas boas-vindas; 2 botões verdes à mão)
- Mudança: Em src/components/ui/button.tsx criar variant "success" = "bg-success text-success-foreground hover:bg-hover-veil"; em ClientApprovalPage o botão Aprovar troca "bg-emerald-600 hover:bg-emerald-700" por variant="success"; em MockupRightPanel o botão que abre a Ordem de serviço perde "bg-green-600 hover:bg-green-700 text-white" e fica na variante default, porque não é aprovação; tirar bg-gradient-primary, bg-gradient-accent (e as versões hover: somadas na E059), bg-gradient-to-r, from-_, to-_, text-white, text-primary-foreground, text-accent-foreground e border-none destes botões, que ficam na variante default lisa: EmptyState (se a E070 ainda não tiver tirado), AssetUploadDialog, PromptGenerator, MagicUpGenerate, MockupDrafts, CharacterStudio, VideoNew (2) e VideoPhotodump (2); em MagicUpPrompts, "Usar" de cada cartão vira variant="outline" e o botão do topo troca variant={showForm ? "ghost" : "outline"} por variant={showForm ? "ghost" : "default"}; em VideoInspiration, "Remixar no Studio" vira variant="outline"; manter o degradê só em Auth, ResetPassword, MfaChallenge, OnboardingDialog e OnboardingTour
- Arquivos: `src/components/ui/button.tsx`, `src/components/EmptyState.tsx`, `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/dam/components/AssetUploadDialog.tsx`, `src/features/magic-up/components/PromptGenerator.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/video/pages/CharacterStudio.tsx`, `src/features/video/pages/VideoInspiration.tsx`, `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/VideoPhotodump.tsx`
- Aceite: Em /magicup/prompts e /video/inspiration a 1366 px há no máximo 1 botão de cor cheia visível; em /mockup/approve/:token, Aprovar usa a cor --success com contraste de texto de 4,5:1 ou mais nos dois temas; o comando devolve 5 (só vitrine e boas-vindas) Comando: `rg -U --multiline-dotall -o '<Button\b(?:=\x3e|[^\x3e])*?\b(bg-gradient-|from-primary)' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' --no-filename | grep -c '<Button'` devolve hoje `17` e deve devolver `5`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E034, E059
- Status: [x]

<a id="e061"></a>

### E061 — Trocar pelo componente os 60 botões comuns feitos à mão

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Há 147 botões escritos à mão fora do componente; 60 deles são botões comuns, com altura, cor e contorno de foco próprios em 25 arquivos.
- Usuário percebe: As ferramentas do editor e das telas de criação reagem igual ao mouse e ao teclado, e dá para ver onde o foco está.
- Evidência: `src/features/mockup/components/MockupCanvas.tsx:123` · `src/features/mockup/pages/MockupEditor.tsx:585` · `src/features/mockup/components/EditorRightPanel.tsx:575` · `src/features/mockup/components/MockupTopBar.tsx:56` · `src/features/magic-up/components/MagicUpHistoryDetail.tsx:43` (147 <button> em 58 arquivos: 60 viram Button ou ToggleGroup aqui; 25 são busca, chave ou chip e saem nas etapas E062, E064, E069 e E073; 62 ficam porque são cartão de escolha, miniatura, item de menu, título que ordena ou marca do cliente)
- Mudança: Trocar estes <button> por componente: barras de ferramenta de MockupCanvas (linhas 123 a 206, 9 botões) e MockupEditor (585 a 670, 9 botões) viram <Button variant="ghost" size="icon-sm"> com aria-label e, quando ligados, aria-pressed e "bg-primary/10 text-primary", sem o tabIndex={-1} dos 3 botões de MockupEditor (espelhar e girar) e com o title atual mantido; escolhas de um valor entre vários em EditorRightPanel (571 mistura de cor, 658 perspectiva, 757 formato, 779 escala, 849 posição da marca-d'água), MockupRightPanel (356, 430, 592), MagicUpLeftPanel (132, 148) e PromptGenerator:96 viram <ToggleGroup type="single" size="sm" variant="outline"> com itens "h-8 text-xs data-[state=on]:border-primary data-[state=on]:bg-primary/10 data-[state=on]:text-primary", a mesma grade de hoje no className do grupo, o title de cada item mantido, onValueChange={(v) => { if (v) … }} para o clique no item já ligado não apagar a escolha, e String(valor) na ida e Number(v) na volta quando o valor é número (escala de exportação); no Magic Up, manter a lógica atual do clique, que também preenche o prompt; passos de MockupTopBar:56 e VideoNew:237 viram <Button variant="ghost" size="xs"> com aria-current="step" no passo atual; botões de fechar com X em MagicUpHistoryDetail:32, MagicUpLeftPanel:70 e MagicUpProductPickerModal:52 viram <Button variant="ghost" size="icon-sm"> com aria-label "Fechar detalhes", "Remover produto" e "Fechar", nessa ordem; botões com texto em NotificationPanel (237, 269, 278, 322), OnboardingTour (222, 238), ProjectCard (58, 78), ProtectedRoute:35, AuditSavedViewsMenu:278, AuditLogPage:372, InspirationGallery (80, 89), MagicUpGenerate:233, ServiceOrderTopBar:73, FrameAnchorsPicker (59, 68), MotionPresetPicker:83, VideoHistory:191, VideoMoodboard:358, VideoNew (305, 335) e VideoPhotodump:292 viram <Button size="xs"> ou size="icon-sm" quando só têm ícone, com variant="outline" se hoje têm borda e variant="ghost" se não têm (em VideoMoodboard, o X sobre a foto usa variant="destructive"), sempre com aria-label quando só têm ícone; em Auth, o olho da senha (221) vira variant="ghost" size="icon-sm", na mesma posição dentro do campo, e os textos "Esqueceu a senha?" (192) e "Voltar ao login" (372) viram variant="link" com className="h-auto p-0 text-xs", os três com type="button"; na camada base de src/index.css criar ":where(a, button, summary, [role='button']):focus-visible { outline: 2px solid hsl(var(--ring)); outline-offset: 2px; }" (assim janelas e o <main> que recebem foco por código não ganham contorno) para os 62 que ficam; trocar por texto comum os 11 <label> que não têm campo: em MagicUpHistoryDetail (4) e CharacterStudio (3) usar <p className="mb-1 text-xs font-medium text-muted-foreground">, e em CharacterCreator (4) usar o mesmo <p> com id e pôr role="group" aria-labelledby={id} no grupo de botões
- Arquivos: `src/index.css`, `src/components/NotificationPanel.tsx`, `src/components/OnboardingTour.tsx`, `src/components/ProjectCard.tsx`, `src/components/ProtectedRoute.tsx`, `src/pages/Auth.tsx`, `src/features/mockup/components/MockupCanvas.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/mockup/components/MockupTopBar.tsx`, `demais arquivos: rg -l '<button' src/features/{audit,magic-up,service-orders,video}`
- Aceite: Em /mockup/editor a 1366 px, os 9 botões da barra medem 32×32 px e, com Tab, cada um mostra anel de 2 px; em /auth o olho da senha recebe foco visível; o comando devolve "até 87" Comando: `n=$(rg -o '<button\b' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/ui/**' --no-filename | wc -l); [ $n -le 87 ] && echo 'até 87' || echo $n` devolve hoje `147` e deve devolver `até 87`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E059
- Status: [x]

<a id="e062"></a>

### E062 — Trocar campos, listas e chaves nativas pelos componentes do sistema

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: 25 campos são montados à mão, com alturas de 29 a 42 px e letra de até 10 px, e 4 opções de ligar e desligar são botões escritos "On" e "Off".
- Usuário percebe: Todo campo tem o mesmo tamanho e a mesma cara, e fica claro o que está ligado ou desligado no editor.
- Evidência: `src/features/magic-up/components/InspirationGallery.tsx:43` · `src/features/mockup/components/EditorRightPanel.tsx:601` · `src/features/mockup/components/MockupRightPanel.tsx:386` · `src/features/mockup/pages/MockupCompare.tsx:134` · `src/features/video/pages/VideoNew.tsx:590` · `src/features/video/pages/VideoCinema.tsx:434` (35 campos nativos em src: 25 trocáveis (17 de texto, 3 listas, 3 áreas de texto, 2 caixas de marcar) e 10 que ficam (6 de arquivo escondidos, 2 de cor, 2 dentro da caixa de etiquetas RuleChips e TagChipsInput))
- Mudança: <input> de texto, busca e endereço vira <Input>, sem bg-surface-_, bg-muted, rounded-_, border-_, py-_, text-* nem focus:* próprios; quando há lupa, manter só className="pl-10": MockupProductStep, MockupHistory, MockupTemplates, MagicUpHistory, MagicUpFavorites, MagicUpPrompts, MagicUpProductPickerModal, InspirationGallery, VideoInspiration, VideoNew, VideoHistory, VideoPhotodump, VideoMoodboard:310, CharacterStudio, CharacterCreator, FrameAnchorsPicker e MotionPresetPicker; <select> vira <Select> com <SelectTrigger> em MockupCompare:134, MagicUpHistory:404 e VideoInspiration:272, mantendo a largura e o aria-label de hoje: nos dois últimos, value="todos" no lugar do valor vazio e de volta para null na mudança; em MockupCompare, <SelectValue placeholder="Selecionar versão…" /> e um primeiro item value="nenhuma" ("Nenhuma versão") que chama onChange(""); <textarea> vira <Textarea> em MagicUpGenerate:182, VideoNew:590 e GeneratedPromptPanel:69 (este mantém font-mono e h-32); as 2 caixas de marcar de VideoCinema (433 e 447) viram <Switch checked onCheckedChange>; os 4 botões On/Off viram <Switch>: EditorRightPanel 597 com aria-label="Textura", 607 com aria-label="Sombra", 795 com aria-label="Incluir marca-d'água" e MockupRightPanel 382 com aria-label="Sombra"; os textos "On", "Off" e "Ativo" saem
- Arquivos: `src/features/mockup/components/MockupProductStep.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/mockup/pages/MockupCompare.tsx`, `src/features/mockup/pages/MockupHistory.tsx`, `src/features/mockup/pages/MockupTemplates.tsx`, `magic-up e video: rg -l '<(input|select|textarea)' src/features/magic-up src/features/video`
- Aceite: Em /mockup/history, /magicup/history e /video/new a 1366 px, todo campo de texto e lista mede 40 px; em /mockup/editor, Textura, Sombra e Marca-d'água são chaves com role="switch" e nome; o comando devolve 10 (arquivo, cor e caixa de etiquetas) Comando: `rg -o '<(input|select|textarea)\b' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/ui/**' --no-filename | wc -l` devolve hoje `35` e deve devolver `10`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E035
- Status: [x]

<a id="e063"></a>

### E063 — Usar 16 px nos campos no celular

- Onda: 4 Componentes base
- Tipo: Correção
- Problema: A 375 px de largura, 31 campos têm letra menor que 16 px, o que faz o iPhone ampliar a página ao tocar; 25 deles baixam a letra à mão para 10 ou 12 px.
- Usuário percebe: No celular, tocar num campo não dá mais aquele salto de zoom, inclusive no comentário do cliente que aprova a arte.
- Evidência: `src/components/ui/textarea.tsx:12` · `src/components/ui/select.tsx:20` · `src/features/audit/components/AuditFilters.tsx:217` · `src/features/service-orders/pages/ServiceOrderList.tsx:377` · `src/features/dam/components/AssetUploadList.tsx:134` · `src/features/mockup/pages/ClientApprovalPage.tsx:406` (31 campos com menos de 16 px a 375 px (medido no navegador); 25 usos de Input e SelectTrigger com text-xs ou text-[10px])
- Mudança: Em src/components/ui/textarea.tsx e em SelectTrigger de src/components/ui/select.tsx trocar "text-sm" por "text-base md:text-sm", igual ao Input; nos 25 usos de Input e SelectTrigger, apagar text-xs e text-[10px] do className e manter o resto (font-mono só nos filtros de código, IP e chave); nos mesmos usos, h-5, h-7 e h-8 viram h-9 (nos Input, com py-1), para a letra caber sem corte; em AssetUploadList o campo da página do PDF passa de "h-5 w-12 text-[10px] px-1" para "h-9 w-16 px-2 py-1"; em Settings o código de verificação passa de "h-8 text-xs font-mono tracking-widest" para "font-mono tracking-widest"; os campos convertidos na E062 não recebem text-* próprio
- Arquivos: `src/components/ui/textarea.tsx`, `src/components/ui/select.tsx`, `src/features/audit/components/AuditFilters.tsx`, `src/features/dam/components/AssetUploadList.tsx`, `src/features/dam/components/AssetAuditTrail.tsx`, `src/features/dam/components/JumpToPage.tsx`, `src/features/dam/components/SavedSearchesMenu.tsx`, `src/features/mockup/components/ClientSelector.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/pages/Settings.tsx`, `painéis: rg -l 'SelectTrigger className=.*text-xs|h-8 text-xs' src/features/organization/components`
- Aceite: A 375 px, nas 45 telas, 0 campos com letra calculada abaixo de 16 px; em /mockup/approve/:token o comentário mede 16 px; a 1366 px os campos continuam com 14 px; o comando devolve 0 Comando: `rg -U --multiline-dotall -o '<(Input|SelectTrigger|Textarea)\b(?:=\x3e|[^\x3e])*?\btext-(xs|\[)' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/ui/**' --no-filename | grep -cE '<(Input|SelectTrigger|Textarea)'` devolve hoje `25` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E062
- Status: [x]

<a id="e064"></a>

### E064 — Criar um campo de busca único

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O campo de busca é montado de 22 formas, com 5 alturas (29, 34, 38, 40 e 42 px), e 2 delas nem têm lupa.
- Usuário percebe: A busca tem sempre a mesma cara, com lupa e botão de limpar, alinhada aos filtros ao lado.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:334` · `src/features/catalog/pages/CatalogPage.tsx:186` · `src/features/magic-up/components/InspirationGallery.tsx:37` · `src/features/dam/pages/DamLibraryPage.tsx:153` · `src/features/dam/components/DamLibraryHeader.tsx:104` · `src/features/magic-up/pages/MagicUpHistory.tsx:348` (20 lupas posicionadas à mão em 20 arquivos, mais 2 buscas sem lupa (Biblioteca e Lixeira))
- Mudança: Criar src/components/SearchField.tsx sobre <Input>, com as props value: string, onValueChange: (v: string) => void, label: string (vira aria-label), placeholder?: string, size?: "default" | "sm" (40 ou 36 px), className?: string e autoFocus?: boolean; dentro dele, <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />, campo type="text" (o tipo "search" desenharia um segundo X) com "pl-10 pr-10" e, com texto digitado, botão de limpar de 24×24 px com X de 16 px e aria-label="Limpar busca"; usar nos 20 arquivos com lupa à mão e em DamLibraryPage:153 e DamTrashPage:142, levando para onValueChange tudo o que o onChange faz hoje (como voltar à página 1); em ProductPicker sai o X próprio (linhas 93 a 104); em barra com filtros (lista de OS, Biblioteca, Lixeira, Catálogo, Histórico Magic Up e Inspiração) usar size="sm" e deixar em h-9 os seletores e botões da mesma linha; em MagicUpHistory:348 trocar "flex gap-3" por "flex flex-wrap items-center gap-3" e o bloco da busca por "relative flex-1 min-w-[220px]"; na Biblioteca, mover SavedSearchesMenu, os 2 seletores de data e tamanho, SizeRangeFilter e o botão Só OCR de DamLibraryHeader (linhas 104 a 151 e 177 a 193) para a linha da busca em DamLibraryPage:150, depois do campo, passando as mesmas props; no cabeçalho ficam só as ações
- Arquivos: `src/components/SearchField.tsx`, `src/features/dam/components/DamLibraryHeader.tsx`, `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/pages/DamTrashPage.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `demais: rg -U -l '<Search\b[^>]*absolute' src`
- Aceite: Em /mockup/service-orders, /dam e /magicup/history a 1366 px, busca, seletores e botões da mesma linha medem 36 px e têm o mesmo centro vertical; a 375 px a busca de /magicup/history tem 220 px ou mais; em /dam e /dam/trash há lupa no campo; o comando devolve 0 Comando: `rg -U -o '<Search\b[^\x3e]*?absolute' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/SearchField.tsx' --no-filename | grep -c '<Search'` devolve hoje `20` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E062
- Status: [x]

<a id="e065"></a>

### E065 — Criar o campo completo: rótulo ligado, erro e foco

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: 113 rótulos aparecem na tela mas não estão ligados ao campo, 26 deles no formulário de OS, e nenhum campo muda de cor quando tem erro.
- Usuário percebe: Clicar no nome do campo já põe o cursor nele, e o campo errado fica vermelho com a explicação embaixo.
- Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:518` · `src/features/clients/pages/ClientsPage.tsx:294` · `src/features/catalog/components/CatalogDialogs.tsx:74` · `src/features/mockup/pages/MockupCompare.tsx:171` · `src/components/ui/select.tsx:20` · `src/components/ui/badge.tsx:7` (125 rótulos sem htmlFor: 12 envolvem o próprio campo e estão certos; 113 soltos em 23 arquivos (ServiceOrder 26, EditorRightPanel 17, MockupRightPanel 11, ClientsPage 6, CatalogDialogs 6))
- Mudança: Criar src/components/FormField.tsx (não é o FormField de ui/form.tsx, que nenhuma tela usa) com as props id: string, label: string, required?: boolean, hint?: string, error?: string, compact?: boolean, className?: string e children, que é um único campo ou uma função (campo) => elemento: renderiza <div className="space-y-2"> com <Label htmlFor={id}> (text-sm; text-xs com compact), "*" quando required, o campo clonado com id, aria-required, aria-invalid={!!error} e aria-describedby (com <Select>, usar a função e espalhar {...campo} no <SelectTrigger>, porque a raiz do Select ignora esses atributos), a dica em "text-xs text-muted-foreground" e o erro em <p id={`${id}-erro`} role="alert" className="text-xs text-destructive">; usar FormField nos 26 rótulos de ServiceOrder (ids "os-…"; os 4 obrigatórios são os-cliente, os-produto, os-tecnica e os-quantidade; na Técnica, id, aria-required, aria-invalid e aria-describedby vão no SelectTrigger, que recebe o foco; saem as classes border-destructive e os fieldError, que o FormField passa a cobrir), em ClientsPage (ids "cliente-…"), CatalogDialogs (ids "produto-…" e rótulo visível em Categoria), AuditAlertRuleForm, AssetUploadDialog, PreviewSidebar, BrandGuidelinesPage e OrganizationPage; nos painéis EditorRightPanel e MockupRightPanel usar FormField compact; em qualquer arquivo, onde o rótulo nomeia grupo de botões ou só um texto, trocar <label> por <p id="…"> com aria-labelledby no grupo (role="group"); onde nomeia controle deslizante, trocar por <span> com as mesmas classes, porque o nome do controle entra na E131; em src/components/ui/slider.tsx repassar aria-label e aria-labelledby ao SliderPrimitive.Thumb, que é quem recebe o foco; o Label dentro do rótulo de MfaPolicyPanel:118 vira <span>; em MockupCompare passar id ("versao-a", "versao-b") ao seletor e htmlFor ao rótulo; nos demais rótulos soltos, pôr htmlFor e id iguais; em Input, Textarea e SelectTrigger somar "aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-destructive hover:border-ring/50"; em SelectTrigger e Badge trocar focus:outline-none, focus:ring-2, focus:ring-ring e focus:ring-offset-2 pelas versões focus-visible:; em TabsTrigger somar "hover:text-foreground"; em src/components/ui/label.tsx:8, `peer-disabled:opacity-70` → `peer-disabled:opacity-50`, o valor único de desativado.
- Arquivos: `src/components/FormField.tsx`, `src/components/ui/slider.tsx`, `src/components/ui/input.tsx`, `src/components/ui/textarea.tsx`, `src/components/ui/select.tsx`, `src/components/ui/tabs.tsx`, `src/components/ui/badge.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/catalog/components/CatalogDialogs.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/mockup/pages/MockupCompare.tsx`, `demais: rg -l '<[lL]abel' src/features src/pages`, `src/components/ui/label.tsx`
- Aceite: Em /mockup/service-order a 1366 px, clicar no rótulo leva o foco ao campo (em lista, abre as opções); campo com aria-invalid="true" mostra borda --destructive; clicar com o mouse no seletor não mostra anel e chegar com Tab mostra; o comando devolve 12 (rótulos que envolvem o próprio campo) Comando: `rg -U -P -o '<(label|Label)\b(?![^\x3e]*htmlFor)' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/ui/**' --no-filename | wc -l` devolve hoje `125` e deve devolver `12`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E035, E061, E062
- Status: [x]

<a id="e066"></a>

### E066 — Criar a janela em três larguras, com rolagem e fechar em português

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: As janelas usam 8 larguras diferentes, o componente não limita a altura e o botão de fechar, de 16 px, é lido como "Close".
- Usuário percebe: As janelas têm tamanho previsível, nunca passam da tela e são fáceis de fechar.
- Evidência: `src/components/ui/dialog.tsx:39` · `src/components/ui/dialog.tsx:47` · `src/components/ui/dialog.tsx:45` · `src/components/ui/dialog.tsx:73` · `src/components/ui/sheet.tsx:65` · `src/features/audit/components/AuditDiffDialog.tsx:28` (33 janelas DialogContent; 24 escrevem a própria largura (sm, md, lg, xl, 2xl, 3xl, 4xl, 5xl))
- Mudança: Em src/components/ui/dialog.tsx, DialogContent ganha a prop size?: "sm" | "md" | "lg" = max-w-md (448 px), max-w-2xl (672 px), max-w-5xl (1024 px), com padrão "sm", e a base troca "w-full max-w-lg" por "w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto"; o botão de fechar de dialog.tsx e sheet.tsx vira "absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md opacity-70 hover:opacity-100 focus-visible:ring-2 focus-visible:ring-ring" e o texto oculto "Close" vira "Fechar"; DialogTitle troca "leading-none" por "leading-6" e ganha "pr-8"; AlertDialogContent troca "w-full max-w-lg" por "w-[calc(100%-2rem)] max-w-md max-h-[85vh] overflow-y-auto"; o CommandDialog de src/components/ui/command.tsx passa size="md"; o véu de dialog.tsx, alert-dialog.tsx, sheet.tsx e drawer.tsx troca "bg-black/80" por "bg-black/60 backdrop-blur-sm"; nos usos, apagar max-w-_, sm:max-w-_ e max-h-* do DialogContent (em OnboardingDialog, também overflow-hidden, que cortaria o conteúdo em tela baixa) e passar size: "sm" em CatalogDialogs (2), ProductPicker, MockupEditor, KeyboardShortcutsDialog, OnboardingDialog, AuditAlertRuleForm, AuditSavedViewsMenu, ColumnsDialog, AddToCollectionDialog, SavedSearchesMenu e CsvColumnsDialog; "md" em AssetUploadDialog, ClientContactsDialog, BatchOcrDialog, PdfPageSelectorDialog e LibraryActivityDialog; "lg" em SnapshotHistoryDialog, AssetPicker, QuickVersionCompareDialog, BrandGuidelinesInferDialog, AssetMetadataDiffDialog e PdfPreviewDialog (este troca "w-[95vw] h-[90vh]" por "h-[85vh]"); AuditDiffDialog usa size={entry.old_values && entry.new_values ? "lg" : "md"}; em ClientsPage, a janela de cliente (linha 288) usa "md"; as demais janelas sem largura própria ficam no padrão "sm"
- Arquivos: `src/components/ui/dialog.tsx`, `src/components/ui/drawer.tsx`, `src/components/ui/command.tsx`, `src/components/ui/sheet.tsx`, `src/components/ui/alert-dialog.tsx`, `src/features/audit/components/AuditDiffDialog.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/catalog/components/CatalogDialogs.tsx`, `src/features/catalog/components/ProductPicker.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/clients/components/ClientContactsDialog.tsx`, `demais: rg -l '<DialogContent' src`
- Aceite: A 1366×768, toda janela mede 448, 672 ou 1024 px de largura e no máximo 653 px de altura, com rolagem interna; a 375 px sobra 16 px de cada lado; o botão de fechar mede 32×32 px e é lido "Fechar"; o comando devolve 0 Comando: `rg -U --multiline-dotall -o '<DialogContent\b(?:=\x3e|[^\x3e])*?\bmax-w-' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/ui/**' --no-filename | grep -c '<DialogContent'` devolve hoje `24` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: M
- Depende de: —
- Status: [x]

<a id="e067"></a>

### E067 — Criar a confirmação única, com botão vermelho e nome do item

- Onda: 4 Componentes base
- Tipo: Padronização
- Status: [x]
- Problema: 9 confirmações usam a caixa do navegador, 2 são montadas à mão e só 5 das 17 do sistema pintam de vermelho o botão que apaga.
- Usuário percebe: Antes de apagar, a pessoa vê o nome do que vai sumir e um botão vermelho, sempre na mesma janela.
- Evidência: `src/features/clients/pages/ClientsPage.tsx:175` · `src/features/dam/pages/DamCollectionsPage.tsx:115` · `src/features/mockup/pages/MockupDrafts.tsx:234` · `src/features/mockup/pages/MockupTemplates.tsx:220` · `src/features/service-orders/pages/ServiceOrderList.tsx:608` · `src/features/magic-up/pages/MagicUpPrompts.tsx:410` (9 confirm() do navegador em 7 arquivos; 17 AlertDialogAction, 5 vermelhos (Configurações, Transações longas, menu lateral, buscas salvas e editor); 2 janelas à mão em Prompts e Estilos)
- Mudança: Em src/components/ui/alert-dialog.tsx, AlertDialogAction ganha a prop variant?: VariantProps<typeof buttonVariants>["variant"], que já inclui a success da E060, e usa buttonVariants({ variant }); criar src/components/ConfirmDialog.tsx com <ConfirmDialog open onOpenChange title description confirmLabel cancelLabel="Cancelar" variant="destructive" onConfirm loading?>, com variant aceitando "destructive", "default" e "success", em que o clique em confirmar faz preventDefault e chama onConfirm (quem abriu fecha com onOpenChange(false) ao terminar) e, com loading, os 2 botões ficam desativados e o de confirmar mostra o giro; o foco inicial fica no botão de sair (o de cancelLabel), como o AlertDialog já faz; e, no mesmo arquivo, <ConfirmProvider> (montado em App.tsx dentro do ThemeProvider) e o hook useConfirm(), que devolve askConfirm({ title, description, confirmLabel, variant }): Promise<boolean>, fecha a janela e responde false em Esc e Cancelar; no teste ClientContactsDialog.test.tsx, envolver o componente em <ConfirmProvider>; trocar os 9 confirm() por await askConfirm(...): cliente (título: Excluir o cliente "{nome}"?), contato (Excluir o contato "{nome}"?), coleção (Excluir a coleção "{nome}"?, texto: Os arquivos não serão apagados.), arquivo no detalhe (Excluir "{nome}"?), Lixeira (Excluir "{nome}"? ou Excluir {n} arquivos?, com os 3 primeiros nomes e "e mais {n}"), limpar OCR (variant default, botão Limpar) e as 3 exportações de ExportMenu (variant default, botão Exportar); trocar as 2 janelas à mão de MagicUpPrompts:409 e MagicUpStyles:340 por ConfirmDialog, com o mesmo texto e sem o useEffect do Esc; pôr variant="destructive" em 15 ações que apagam ou derrubam: as 10 que hoje estão em ciano (MockupTemplates, MockupDrafts, CatalogDialogs, CatalogProductGrid, ServiceOrderList, IntegrationQueueTab, MaintenancePanel, RetentionSettingsPanel, VacuumHealthPanel e LiveActivityPanel) e as 5 pintadas por className, que perdem a classe (Settings, LongRunningTxnsPanel, AppSidebar, SavedSearchesMenu e MockupEditor); ficam na variante default a exportação de LibraryExportMenu e o Redefinir de DamLibraryPage, que só limpa filtros; citar o item no título com drafts.find((d) => d.id === deleteId)?.name em Rascunhos, "Excluir o modelo "{nome}"?" em Modelos, "Excluir a categoria "{nome}"?" no Catálogo e o número em Ordens de serviço; texto padrão das exclusões: "Esta ação não pode ser desfeita." (as que já têm texto próprio, como a de buscas salvas, que dá para desfazer, mantêm o seu); nos botões que abrem exclusão (CatalogDialogs:195, CatalogProductGrid:147, MockupDrafts:215, MockupTemplates:179, SavedSearchesMenu:412, DamCollectionsPage:295, MagicUpPrompts:350, MagicUpStyles:276, MagicUpHistoryDetail:97, EditorRightPanel 337 e 389, MockupRightPanel 223 e 304, ArtUploadField 105 e 126) usar variant="ghost" com "text-destructive hover:bg-destructive/10 hover:text-destructive"
- Arquivos: `src/components/ConfirmDialog.tsx`, `src/components/ui/alert-dialog.tsx`, `src/App.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/clients/components/ClientContactsDialog.tsx`, `src/features/dam/pages/DamCollectionsPage.tsx`, `src/features/dam/pages/DamTrashPage.tsx`, `src/features/dam/hooks/use-asset-ocr.ts`, `src/features/dam/components/ExportMenu.tsx`, `src/features/dam/components/AssetDetailDrawer.tsx`, `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/mockup/pages/MockupTemplates.tsx`, `src/features/catalog/components/CatalogDialogs.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/magic-up/pages/MagicUpStyles.tsx`, `demais: rg -l 'AlertDialogAction' src`
- Aceite: Em /clients, /mockup/drafts, /catalog e /mockup/service-orders, a janela de excluir cita o nome ou número do item e o botão Excluir usa --destructive; Esc e Cancelar não apagam nada; o comando devolve 0 Comando: `rg -o '\bconfirm\(' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' --no-filename | wc -l` devolve hoje `9` e deve devolver `0`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E060
- Status: [x]

<a id="e068"></a>

### E068 — Criar recipiente e cabeçalho de página únicos

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: As 39 telas com menu usam 16 combinações de largura e margem, e o título começa em 17 posições diferentes a 1920 px.
- Usuário percebe: Ao trocar de tela, o título e o conteúdo ficam sempre no mesmo lugar.
- Evidência: `src/pages/Dashboard.tsx:216` · `src/features/catalog/pages/CatalogPage.tsx:149` · `src/features/service-orders/pages/ServiceOrderList.tsx:454` · `src/pages/Settings.tsx:392` · `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:107` · `src/features/clients/pages/ClientsPage.tsx:206` (16 combinações na raiz de 39 rotas do casco; 45 <h1> escritos à mão, 6 deles em telas públicas)
- Mudança: Criar src/components/PageContainer.tsx com as props variant e className?: string (somada com cn): "largo" = "w-full max-w-[1600px] mx-auto p-4 md:p-6 space-y-6", "leitura" = "w-full max-w-4xl mx-auto p-4 md:p-6 space-y-6", "estudio" = "flex h-[calc(100dvh-var(--app-topbar))] flex-col overflow-hidden"; criar src/components/PageHeader.tsx com as props title: ReactNode, description?: string, icon?: LucideIcon, actions?: ReactNode, variant?: "pagina" | "estudio" e o subcomponente exportado PageTitle, que é o único lugar com a tag <h1> e é usado pelo próprio PageHeader nas duas variantes: em "pagina", linha "flex flex-wrap items-start justify-between gap-4", h1 "text-title-sm md:text-title font-display", ícone h-5 w-5 text-primary e descrição "text-body text-muted-foreground"; em "estudio", barra "flex min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-1 md:px-6", que mede 48 px no computador e quebra linha no celular com h1 "text-title-sm font-display"; trocar a raiz e o h1 de cada tela: "largo" em Dashboard, Analytics, Rascunhos, Modelos, Comparador, Histórico de mockups, lista e painel de OS, Catálogo, Banco de Prompts, Histórico de vídeos, Organização, Clientes, Biblioteca, Coleções, Lixeira, Histórico da marca, Integrações, Auditoria e evento da Auditoria; "leitura" em formulário de OS, Configurações, Widgets, Guia da marca e Documentação; "estudio" nas 14 telas de estúdio da A1 do padrão, com a rolagem no bloco de conteúdo de dentro; barras com passos ou botões próprios (MockupTopBar, EditorTopBar, ServiceOrderTopBar, DamPreviewPage) mantêm a barra e trocam só o h1 por <PageTitle>; em Configurações, lista de OS, formulário de OS, Documentação e Moodboard, o cabeçalho entra no mesmo recipiente do corpo e a faixa de ponta a ponta sai; tirar py-6, py-8, py-10, py-12, container, min-h-screen e os max-w-* antigos dessas raízes; manter className="md:pb-20", a folga da E027, em lista de OS, formulário de OS, Catálogo e Clientes; as telas públicas ficam como estão
- Arquivos: `src/components/PageContainer.tsx`, `src/components/PageHeader.tsx`, `src/pages/Dashboard.tsx`, `src/pages/DashboardWidgetsPage.tsx`, `src/pages/Settings.tsx`, `src/pages/ArchitectureDocs.tsx`, `demais telas: rg -l '<h1' src/features`
- Aceite: A 1920 px, o x do título é igual ao x do primeiro bloco de conteúdo em todas as telas (diferença 0 px) e há no máximo 3 posições de título, uma por variante; a 1366 px, o y do título é o mesmo em todas as telas "largo" e "leitura"; o comando devolve 7 (1 no PageHeader e 6 em telas públicas) Comando: `rg -o '<h1\b' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' --no-filename | wc -l` devolve hoje `45` e deve devolver `7`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E003, E027, E029, E046, E047, E048
- Status: [x]

<a id="e069"></a>

### E069 — Criar o cartão de número único

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O cartão de número existe em 15 receitas, com o número em 14, 16, 18, 20, 24 ou 30 px e o rótulo de 9 a 14 px.
- Usuário percebe: Os números importantes têm o mesmo tamanho em toda tela e não tremem quando atualizam.
- Evidência: `src/features/dashboard/components/StatCard.tsx:34` · `src/features/dashboard/components/StatCard.tsx:42` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:126` · `src/features/catalog/components/CatalogAnalytics.tsx:65` · `src/features/magic-up/pages/MagicUpJobs.tsx:121` · `src/features/organization/components/LastHourOverviewPanel.tsx:67` (15 arquivos com cartão de número próprio; 28 linhas de número de destaque: 16 px 1, 18 px 3, 20 px 7, 24 px 16, 30 px 1)
- Mudança: Mover src/features/dashboard/components/StatCard.tsx para src/components/StatCard.tsx com as props label: string, value: ReactNode, icon?: LucideIcon, hint?: string (recebe também o antigo change), tone?: "default" | "success" | "warning" | "destructive", sparkData?: number[], index?: number, onClick?: () => void, active?: boolean, to?: string e inline?: boolean; o valor aparece direto, sem contagem animada (já tirada na E041), e index serve só ao atraso de entrada; value nulo mostra "—", sem dica nem linha (a E109 conta com isso); to?: string (E089): o cartão vira <Link to={to}> com "block hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", no lugar de onClick; inline?: boolean, padrão false (E091, E094 e E099): miolo "flex flex-col sm:flex-row sm:items-baseline sm:gap-2", com o número antes do rótulo, e respiro "px-3 py-2" no lugar de p-4; cartão "rounded-lg border border-border bg-card p-4", rótulo em cima "text-caption text-muted-foreground", número "text-2xl leading-[30px] font-semibold tabular-nums text-foreground" em Inter (sem font-display e sem font-mono) e dica "text-caption text-muted-foreground"; tone pinta só o número e o ícone (text-success, text-warning, text-destructive); tons locais: ok vira success, warn e warning viram warning, error, danger e critical viram destructive, info e neutral viram default; com onClick, o cartão é <button type="button" aria-pressed={active}> e, ativo, usa "border-primary bg-primary/10"; trocar as receitas próprias por <StatCard> em DashboardWidgets, DashboardAnalyticsPage, ServiceOrderDashboard:126, CatalogAnalytics:65, MockupDrafts:96, MagicUpHistory:233, MagicUpJobs:121 (com onClick e active do filtro), VideoHistory:71, OsWebhookQueueTab:73, IntegrationQueueTab:203, LastHourOverviewPanel (apagar a função StatCard local), RecentIncidentsPanel (apagar StatTile), DbHealthPanel:143, AiUsagePanel:96 e MaintenanceFailuresPanel:362; somar tabular-nums nas colunas de número desses mesmos arquivos
- Arquivos: `src/components/StatCard.tsx`, `src/features/dashboard/components/StatCard.tsx`, `src/features/dashboard/components/DashboardWidgets.tsx`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/features/catalog/components/CatalogAnalytics.tsx`, `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/video/pages/VideoHistory.tsx`, `src/features/integrations/components/OsWebhookQueueTab.tsx`, `src/features/integrations/components/IntegrationQueueTab.tsx`, `src/features/organization/components/LastHourOverviewPanel.tsx`, `src/features/organization/components/RecentIncidentsPanel.tsx`, `src/features/organization/components/DbHealthPanel.tsx`, `src/features/organization/components/AiUsagePanel.tsx`, `src/features/organization/components/MaintenanceFailuresPanel.tsx`
- Aceite: Em /, /mockup/service-dashboard, /catalog, /magicup/jobs e /integrations a 1366 px, todo número de destaque mede 24 px, peso 600, com font-variant-numeric tabular-nums, e nenhum texto do cartão fica abaixo de 12 px; o comando devolve 15 arquivos Comando: `rg -l 'from .@/components/StatCard' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' | wc -l` devolve hoje `0` e deve devolver `15`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E029, E041
- Registro: o cartão único nasceu em src/components/StatCard.tsx; 13 arquivos importam dele (o plano pedia 15, mas CatalogAnalytics e MockupDrafts passaram a mostrar número que não existia, e o DashboardWidgets já consumia o cartão pela rota antiga).
- Status: [x]

<a id="e070"></a>

### E070 — Usar um só estado vazio em todas as listas

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O componente de lista vazia é usado em 1 arquivo; as outras listas montam a sua, com ícone de 32 a 64 px, e 7 telas não oferecem nenhum próximo passo.
- Usuário percebe: Quando não há nada na lista, a tela diz o motivo e oferece o botão para o próximo passo.
- Evidência: `src/components/EmptyState.tsx:24` · `src/features/service-orders/pages/ServiceOrderList.tsx:473` · `src/features/dam/pages/DamLibraryPage.tsx:261` · `src/features/clients/pages/ClientsPage.tsx:236` · `src/features/catalog/components/CatalogProductGrid.tsx:51` · `src/features/mockup/pages/MockupTemplates.tsx:118` (1 arquivo usa <EmptyState>; cerca de 45 textos Nenhum/Nenhuma em telas e painéis; 7 de 12 telas de lista vazias sem botão (captura))
- Mudança: Em src/components/EmptyState.tsx: deixar description opcional e somar as props onAction?: () => void, secondaryLabel?: string, secondaryPath?: string, onSecondary?: () => void e size?: "page" | "compact" (py-16 ou py-8); ícone h-6 w-6 dentro de círculo h-12 w-12 bg-muted; título "text-base font-semibold" (16 px em Inter, sem font-display), texto "text-sm text-muted-foreground max-w-prose"; botão na variante default lisa, com <Button asChild><Link …> quando há caminho e <Button onClick> quando há ação; tirar o repeat: Infinity e deixar só a entrada de 200 ms; usar o componente em mais 26 arquivos, com estes textos e ações (o botão de criar ou enviar só aparece para quem já vê hoje o botão igual no topo da tela; "Limpar filtros" volta ao valor inicial cada filtro da tela): lista de OS sem ordens ("Nova OS" para /mockup/service-order e, como segunda ação, "Criar a partir de um mockup" para /mockup/new) e com filtro ("Limpar filtros", clearAllFilters); Clientes ("Cadastre o cliente para usar a marca e os contatos nas OS.", botão "Novo cliente", só para quem pode editar); Catálogo ("Novo produto" ou "Limpar filtros"); Biblioteca com filtro ("Nenhum arquivo com esses filtros", "Limpar filtros") e sem arquivos ("A biblioteca está vazia", "Envie a primeira arte, logo ou foto.", "Enviar arquivo"); Coleções ("Nova coleção"); Lixeira ("A lixeira está vazia", sem botão); Rascunhos, Modelos, Histórico de mockups e Comparador ("Criar mockup", /mockup/new), com moldura "rounded-lg border-2 border-dashed border-border" em Rascunhos; em Modelos o texto vira "Em Rascunhos, use o botão com a estrela para transformar um mockup em modelo."; Histórico e Fila do Magic Up ("Gerar imagem", /magicup/generate); Favoritos ("Ver histórico", /magicup/history), com o ícone Heart no lugar de StopCircle; Prompts ("Novo prompt"), Estilos ("Novo estilo"); Novo Vídeo e Photodump ("Abrir catálogo", /catalog); Histórico de vídeos ("Criar vídeo", /video/new); Inspiração ("Limpar filtros"); Auditoria ("Limpar filtros"); Organização ("Nova organização"); Dashboard com todos os widgets escondidos ("Nenhum widget visível", "Escolher widgets", /dashboard/widgets); em size="compact": MockupProductStep, ProductPicker, PreviewStage ("Nenhum arquivo selecionado") e MagicUpProductPickerModal, que hoje não avisa nada ("Nenhum produto com esse nome ou SKU." com busca, "Nenhum produto com imagem no catálogo." sem busca)
- Arquivos: `src/components/EmptyState.tsx`, `src/pages/Dashboard.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`, `src/features/catalog/components/ProductPicker.tsx`, `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/pages/DamCollectionsPage.tsx`, `src/features/dam/pages/DamTrashPage.tsx`, `src/features/dam/components/PreviewStage.tsx`, `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/mockup/pages/MockupTemplates.tsx`, `src/features/mockup/pages/MockupHistory.tsx`, `src/features/mockup/pages/MockupCompare.tsx`, `src/features/mockup/components/MockupProductStep.tsx`, `MagicUpHistory, MagicUpJobs, MagicUpFavorites, MagicUpPrompts, MagicUpStyles e MagicUpProductPickerModal em src/features/magic-up`, `VideoNew, VideoPhotodump, VideoHistory e VideoInspiration em src/features/video/pages`, `src/features/audit/pages/AuditLogPage.tsx`, `src/features/organization/pages/OrganizationPage.tsx`
- Aceite: Com a base vazia, a 1366 px, as telas da lista mostram círculo de 48 px com ícone de 24 px, título, texto e botão que leva ao próximo passo (entre as telas, só a Lixeira fica sem botão); nenhuma animação continua depois de 200 ms; o comando devolve 27 arquivos Comando: `rg -l '<EmptyState\b' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' | wc -l` devolve hoje `1` e deve devolver `27`.
- Impacto: A · Esforço: G · Risco: B
- Depende de: —
- Status: [x]

<a id="e071"></a>

### E071 — Usar uma só paginação

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: 5 listas montam a própria paginação, cada uma de um jeito; as setas da lista de OS não têm nome e a paginação do sistema mostra "Previous" e "Next".
- Usuário percebe: Em qualquer lista a pessoa vê em que página está, quantos itens há no total e os botões em português.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:636` · `src/features/catalog/pages/CatalogPage.tsx:230` · `src/features/catalog/components/ProductPicker.tsx:175` · `src/components/ui/pagination.tsx:60` · `src/components/ResultsPagination.tsx:131` · `src/features/dam/pages/DamLibraryPage.tsx:317` (3 telas usam <ResultsPagination>; 5 listas têm paginação própria; 3 itens com href="#"; 3 textos em inglês)
- Mudança: Em src/components/ui/pagination.tsx: "Previous" vira "Anterior", "Next" vira "Próxima", "More pages" vira "Mais páginas", e os aria-label em inglês "pagination", "Go to previous page" e "Go to next page" viram "Paginação", "Ir para página anterior" e "Ir para próxima página"; os itens passam de <a> a <button type="button">, com aria-current="page" na atual e disabled no limite; SnapshotHistoryDialog (linhas 345 a 385) usa os mesmos itens e troca as classes pointer-events-none opacity-50 por disabled; em src/components/ResultsPagination.tsx, tirar os 3 href="#" e o preventDefault, e criar a prop itemNounPlural?: string (padrão: itemNoun + "s"); usar <ResultsPagination> nas 5 listas, só quando há mais de uma página, como hoje: ServiceOrderList:631 a 644 (itemNoun="ordem", itemNounPlural="ordens"), CatalogPage:225 a 235 (itemNoun="produto"), ProductPicker:170 a 180 e MockupProductStep:108 a 125 (itemNoun="produto", com page={page + 1} e onPageChange={(p) => setPage(p - 1)}, porque contam a partir de 0; MockupProductStep ganha as props total e pageSize, passadas por MockupNew com productsData?.total ?? 0 e 24) e DamTrashPage:186 (itemNoun="arquivo"); em DamLibraryPage, apagar o bloco do JumpToPage (linhas 316 a 318) e o import, e apagar src/features/dam/components/JumpToPage.tsx se nada mais o usar; o botão de limpar de ProductPicker já ganhou nome na E064; atualizar src/components/**tests**/ResultsPagination.test.tsx, que hoje confere aria-disabled e pointer-events-none do link, para conferir o botão desativado
- Arquivos: `src/components/ResultsPagination.tsx`, `src/features/organization/components/SnapshotHistoryDialog.tsx`, `src/features/mockup/pages/MockupNew.tsx`, `src/components/ui/pagination.tsx`, `src/components/__tests__/ResultsPagination.test.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/catalog/components/ProductPicker.tsx`, `src/features/mockup/components/MockupProductStep.tsx`, `src/features/dam/pages/DamTrashPage.tsx`, `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/components/JumpToPage.tsx`
- Aceite: Em /mockup/service-orders e /catalog a 1366 px, com mais de uma página, o rodapé mostra "Mostrando X–Y de Z ordens" ou "produtos", com Anterior e Próxima; as setas têm nome acessível; em /dam há um só campo de ir para página; o comando devolve 8 usos Comando: `rg -o '<ResultsPagination\b' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' --no-filename | wc -l` devolve hoje `3` e deve devolver `8`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E064
- Status: [x]

<a id="e072"></a>

### E072 — Criar etiqueta pequena e etiquetas de sucesso, atenção e informação

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: 105 das 170 etiquetas baixam a letra para 8, 9 ou 10 px à mão, e sucesso, atenção e erro usam 271 cores soltas, algumas quase ilegíveis no tema claro (contraste de 2,15).
- Usuário percebe: As etiquetas ficam legíveis, e verde, amarelo e vermelho querem dizer a mesma coisa em todo o sistema.
- Evidência: `src/components/ui/badge.tsx:7` · `src/features/magic-up/pages/MagicUpJobs.tsx:46` · `src/features/mockup/components/EditorTopBar.tsx:88` · `src/features/organization/components/RecentIncidentsPanel.tsx:75` · `src/features/dam/components/BrandPreviewCard.tsx:89` · `src/features/catalog/components/CatalogProductGrid.tsx:100` (271 cores cruas do Tailwind em 49 arquivos (verde 106, âmbar, amarelo e laranja 112, vermelho 30, azul 17, roxo e ciano 6); 105 de 170 Badge com letra de 8 a 10 px; 59 etiquetas em <span>)
- Mudança: Em src/components/ui/badge.tsx: criar size: "default" = "px-3 py-0.5 text-xs" e "sm" = "h-5 px-2 text-xs", os dois com font-medium e gap-1; criar as variantes success = "border-success/30 bg-success/10 text-success", warning = "border-warning/30 bg-warning/10 text-warning" e info = "border-info/30 bg-info/10 text-info"; tirar hover:bg-*/80 das 3 variantes cheias; nos usos, className com text-[8px], text-[9px], text-[10px], h-4, h-5, px-1, px-1.5 ou py-0 vira size="sm"; as 59 etiquetas em <span> com fundo e canto próprios viram <Badge size="sm" variant=…>; trocar as cores cruas: emerald e green viram success; amber, yellow e orange viram warning; red e rose viram destructive; sky e blue viram info; fundo claro com /10, borda com /30, barra e ponto que já são cheios continuam cheios (bg-success, bg-warning), e o par "dark:text-…" sai; estrela de favorito e de modelo (ProjectCard, MockupDrafts) usa "fill-warning text-warning", o coração de CharacterStudio já feito em E037 e a medalha de 3º lugar de MonthlyGrowthPanel usa text-muted-foreground, para não repetir a cor da 1ª; em RecentIncidentsPanel ficam 2 tons: destructive para falha, falha crítica, trava e regressão de SLO, e warning para os demais; em Configurações o selo da verificação usa variant={isMfaStrong ? "success" : "outline"}; no editor, "vista aprovada" usa text-success, bg-success/10 e border-success/40, e a marca sobre fundo cheio usa bg-success text-success-foreground; em BrandPreviewCard o selo de contraste troca #dc2626, #16a34a e #2563eb por bg-destructive text-destructive-foreground, bg-success text-success-foreground e bg-info text-info-foreground, com text-xs no lugar de text-[7px]; em MagicUpHistory:561 e 566 e MagicUpFavorites:143 as etiquetas sobre a foto viram "inline-flex items-center gap-1 rounded-sm bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground", e "★ FAV" vira <Heart className="h-4 w-4 fill-accent text-accent" /> Favorito; em src/components/ui/toast.tsx:77, se ainda existir, red-300, red-50, red-400 e red-600 viram os tokens destructive e ring
- Arquivos: `src/components/ui/badge.tsx`, `src/components/ui/toast.tsx`, `src/pages/Settings.tsx`, `src/features/organization/components/RecentIncidentsPanel.tsx`, `src/features/dam/components/BrandPreviewCard.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `cores: rg -l '\b(emerald|green|amber|yellow|orange|red|rose|sky|blue|purple|cyan)-[0-9]{2,3}' src`, `etiquetas: rg -l '<Badge' src`
- Aceite: Em /magicup/jobs, /organization, /catalog e /settings, nos dois temas, nenhuma etiqueta com letra abaixo de 12 px e todo par texto e fundo com contraste de 4,5:1 ou mais; passar o mouse numa etiqueta sem clique não muda a cor; o comando devolve 0 Comando: `rg -o '\b(emerald|green|amber|yellow|orange|red|rose|sky|blue|purple|cyan|violet|pink|indigo|teal)-[0-9]{2,3}' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '*.{ts,tsx}' --no-filename | wc -l` devolve hoje `271` e deve devolver `0`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E029, E033, E034, E037
- Status: [x]

<a id="e073"></a>

### E073 — Criar um chip de filtro único

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: O filtro em pílula tem 5 desenhos diferentes em 7 telas, os 7 filtros de tipo da Biblioteca não funcionam pelo teclado e o X de remover tem só 16 px.
- Usuário percebe: Os filtros têm a mesma cara, mostram qual está ligado e funcionam com mouse, toque e teclado.
- Evidência: `src/features/dam/pages/DamLibraryPage.tsx:196` · `src/features/service-orders/pages/ServiceOrderList.tsx:346` · `src/features/magic-up/pages/MagicUpJobs.tsx:133` · `src/features/video/pages/VideoInspiration.tsx:262` · `src/features/magic-up/components/InspirationGallery.tsx:53` · `src/features/dam/components/TagFilter.tsx:100` (5 desenhos em 7 telas; 3 grupos de etiqueta clicável sem foco; 5 botões de remover com área de 12 a 16 px)
- Mudança: Criar src/components/FilterChip.tsx com as props children, active?: boolean, onClick?: () => void, count?: number, onRemove?: () => void, removeLabel?: string, title?: string e className?: string: com onClick é <button type="button" aria-pressed={active}>; sem onClick e com onRemove é <span> com um botão de 24×24 px, X de 12 px e aria-label={removeLabel}; base "inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"; desligado "border-border bg-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground"; ligado "border-primary bg-primary/10 text-primary"; usar como filtro em ServiceOrderList:346 (sai o Button cheio, para só "Nova OS" ser cheio), DamLibraryPage:195, PreviewSidebar:78, DamLibraryHeader:93, MagicUpJobs:130, MagicUpPrompts 276 e 287, MagicUpGenerate 241, 271 e 278, InspirationGallery:50, VideoInspiration 258 e 287, CharacterCreator 100, 116 e 132 e na etiqueta clicável de QuickPreviewPanel:223; usar com onRemove em AuditFilters:355, ActiveFiltersBar:143, ActiveFiltersSummaryPanel:175, TagFilter:95, TagChipsInput:134 e VideoMoodboard:328, com removeLabel="Remover {nome}"; apagar a função Chip local de AuditFilters e renomear a interface FilterChip de ActiveFiltersSummaryPanel:19 para FilterChipItem, para não bater com o componente; grupos de filtro ficam em <div role="group" aria-label="Filtrar por tipo" className="flex flex-wrap gap-2">, com o nome do filtro
- Arquivos: `src/components/FilterChip.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/components/PreviewSidebar.tsx`, `src/features/dam/components/DamLibraryHeader.tsx`, `src/features/dam/components/ActiveFiltersBar.tsx`, `src/features/dam/components/ActiveFiltersSummaryPanel.tsx`, `src/features/dam/components/TagFilter.tsx`, `src/features/dam/components/TagChipsInput.tsx`, `src/features/dam/components/QuickPreviewPanel.tsx`, `src/features/audit/components/AuditFilters.tsx`, `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/magic-up/components/InspirationGallery.tsx`, `src/features/video/pages/VideoInspiration.tsx`, `src/features/video/pages/VideoMoodboard.tsx`, `src/features/video/components/CharacterCreator.tsx`
- Aceite: Em /dam a 1366 px, Tab passa por Todos, Logos e Artes, Enter liga o filtro e aria-pressed muda; todos os chips medem 32 px; o X de remover mede 24×24 px; em /mockup/service-orders só "Nova OS" tem cor cheia; o comando devolve 17 arquivos Comando: `rg -l '^\s*<FilterChip\b' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' | wc -l` devolve hoje `0` e deve devolver `17`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E030
- Status: [x]

<a id="e074"></a>

### E074 — Usar um só sistema de aviso, no tema certo

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Há 2 sistemas de aviso ligados ao mesmo tempo: 72 arquivos usam um e 20 usam o outro, e o primeiro segue o tema do computador, não o do app.
- Usuário percebe: Os avisos aparecem sempre no mesmo canto, com a mesma cara e no tema que a pessoa escolheu.
- Evidência: `src/App.tsx:96` · `src/App.tsx:97` · `src/components/ui/sonner.tsx:1` · `src/components/ui/toast.tsx:77` · `src/features/clients/pages/ClientsPage.tsx:28` · `src/components/ThemeProvider.tsx:13` (72 arquivos com sonner e 20 com use-toast; 22 arquivos citam o sistema antigo, contando App e o próprio Toaster; 73 chamadas toast({…}))
- Mudança: Em src/components/ui/sonner.tsx, trocar o useTheme de "next-themes" por useTheme de "@/components/ThemeProvider" e passar closeButton e containerAriaLabel="Avisos" ao <Sonner>; nos 20 arquivos com useToast, importar { toast } de "sonner", como os outros 72, e converter: toast({ title, description, variant: "destructive" }) vira toast.error(title, { description }); aviso de ação concluída vira toast.success(title, { description }); aviso neutro vira toast(title, { description }); botão de ação vira { action: { label, onClick } }; tirar toast das listas de dependência de useCallback e useEffect; em src/App.tsx apagar <Toaster /> e o import; apagar src/components/ui/toast.tsx, src/components/ui/toaster.tsx e src/hooks/use-toast.ts; tirar next-themes e @radix-ui/react-toast de package.json e do arquivo de trava, se nada mais os importar; no teste ClientContactsDialog.test.tsx trocar o mock de "@/hooks/use-toast" pelo de "sonner"
- Arquivos: `src/App.tsx`, `src/components/ui/sonner.tsx`, `src/components/ui/toast.tsx`, `src/components/ui/toaster.tsx`, `src/hooks/use-toast.ts`, `package.json`, `package-lock.json`, `usos: rg -l 'use-toast' src`
- Aceite: Com o app no tema claro e o computador no escuro, [data-sonner-toaster] tem data-theme="light"; em /clients, salvar e errar mostram o mesmo tipo de aviso, no mesmo canto, com o X sempre visível; o comando devolve 0 Comando: `rg -l 'use-toast|ui/toaster' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' | wc -l` devolve hoje `22` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: M
- Depende de: —
- Status: [x]

<a id="e075"></a>

### E075 — Baixar a altura das linhas de tabela e fixar o cabeçalho

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Cada linha da Auditoria tem 73 px, então só 4 de 28 aparecem a 1366×768, e o cabeçalho some ao rolar.
- Usuário percebe: Cabem mais linhas na tela, e o nome das colunas continua à vista ao rolar.
- Evidência: `src/components/ui/table.tsx:77` · `src/components/ui/table.tsx:63` · `src/components/ui/table.tsx:7` · `src/features/mockup/pages/MockupCompare.tsx:229` · `src/features/organization/components/VacuumHealthPanel.tsx:134` · `src/features/organization/components/CacheHitPanel.tsx:95` (linha de 73 px na Auditoria e de 73 a 89 px nas Integrações (medido a 1366×768); 9 <table> cruas em 8 arquivos contra 7 usos de <Table>)
- Mudança: Em src/components/ui/table.tsx: TableHead troca "h-12 px-4" por "h-10 px-3"; TableCell troca "p-4" por "px-3 py-2"; TableHeader ganha "sticky top-0 z-sticky bg-card"; o contêiner de Table ganha "max-h-[calc(100dvh-12rem)]" ao lado de "overflow-auto" e a prop containerClassName, para o cabeçalho fixar dentro dele; em SnapshotHistoryDialog passar containerClassName="max-h-none overflow-visible", porque a janela já tem a sua rolagem; nas linhas da Auditoria, Integrações e lista da Biblioteca, botões de ação passam a 32 px de altura (size="xs", ou size="icon-sm" quando só têm ícone, da E059); trocar as 9 <table> cruas por Table, TableHeader, TableRow, TableHead, TableBody e TableCell, sem px-_, py-_, border-* nem sticky próprios, passando para containerClassName a borda e a altura máxima do <div> de rolagem em volta, que sai, e número à direita com "text-right tabular-nums": TopWritersPanel:75, VacuumHealthPanel:134, ReplicationStatusPanel 153 e 198, TableBloatPanel:153, CacheHitPanel:95, LiveActivityPanel:197, UnusedIndexesPanel:107 e MockupCompare:229
- Arquivos: `src/components/ui/table.tsx`, `src/features/organization/components/SnapshotHistoryDialog.tsx`, `src/features/audit/pages/AuditLogPage.tsx`, `src/features/integrations/components/OsWebhookQueueTable.tsx`, `src/features/integrations/components/IntegrationQueueTable.tsx`, `src/features/integrations/components/TechniqueMapTable.tsx`, `src/features/dam/components/AssetListView.tsx`, `src/features/mockup/pages/MockupCompare.tsx`, `src/features/organization/components/TopWritersPanel.tsx`, `src/features/organization/components/VacuumHealthPanel.tsx`, `src/features/organization/components/ReplicationStatusPanel.tsx`, `src/features/organization/components/TableBloatPanel.tsx`, `src/features/organization/components/CacheHitPanel.tsx`, `src/features/organization/components/LiveActivityPanel.tsx`, `src/features/organization/components/UnusedIndexesPanel.tsx`
- Aceite: Em /audit e /integrations a 1366 px, linha de um texto só mede de 40 a 48 px e o cabeçalho mede 40 px; ao rolar a tabela até o fim, os nomes das colunas continuam visíveis; o comando devolve 0 Comando: `rg -o '<table\b ' src -g '!**/*.{test,spec,stories}.*' -g '!**/__tests__/**' -g '!src/test/**' -g '!src/components/ui/**' --no-filename | wc -l` devolve hoje `9` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E040, E059
- Status: [x]

<a id="e076"></a>

### E076 — Mostrar o calendário em português e com o dia de hoje distinto

- Onda: 4 Componentes base
- Tipo: Padronização
- Problema: Os 6 calendários do sistema mostram "December" e "Su Mo Tu", e o dia de hoje tem fundo cheio, igual a uma data escolhida.
- Usuário percebe: O calendário aparece em português, e a pessoa não confunde hoje com o dia que ela marcou.
- Evidência: `src/components/ui/calendar.tsx:12` · `src/components/ui/calendar.tsx:41` · `src/components/ui/calendar.tsx:31` · `src/features/service-orders/pages/ServiceOrderList.tsx:401` · `src/features/audit/components/AuditFilters.tsx:120` (1 componente base e 6 usos em 3 telas (lista de OS, Auditoria e Histórico Magic Up), nenhum com idioma definido)
- Mudança: Em src/components/ui/calendar.tsx: importar { ptBR } de "react-day-picker/locale" e passar locale={ptBR} ao <DayPicker> antes de {...props}; trocar today: "bg-accent text-accent-foreground" por today: "rounded-md ring-1 ring-inset ring-primary" (sem cor de texto, para o dia de hoje escolhido manter o texto claro); o text-[0.8rem] de weekday já feito em E045; nos botões de mês anterior e próximo, trocar "h-7 w-7" por "h-8 w-8" e "opacity-50 hover:opacity-100" por "text-muted-foreground hover:text-foreground"; nenhum dos 6 usos muda
- Arquivos: `src/components/ui/calendar.tsx`
- Aceite: Em /mockup/service-orders a 1366 px, o calendário do filtro mostra o mês e os dias da semana em português; hoje aparece só com contorno e o dia escolhido com fundo --primary; os botões de mês têm nome em português; o comando devolve 1 Comando: `grep -c 'locale={ptBR}' src/components/ui/calendar.tsx` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

## Onda 5 — Telas das tarefas frequentes

<a id="e077"></a>

### E077 — Mostrar 8 ordens sem rolar na lista de OS, mesmo com nome longo

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Em 1366x768 só 4 de 20 ordens aparecem inteiras: a primeira começa a 284 px do topo, cada uma ocupa 105 px e o produto está em letra de 12 px.
- Usuário percebe: A produção vê 8 ordens de uma vez e lê produto e cliente sem forçar a vista.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:303` · `src/features/service-orders/pages/ServiceOrderList.tsx:366` · `src/features/service-orders/pages/ServiceOrderList.tsx:454` · `src/features/service-orders/pages/ServiceOrderList.tsx:479` · `src/features/service-orders/pages/ServiceOrderList.tsx:507` · `src/features/service-orders/pages/ServiceOrderList.tsx:523` (1 tela: 20 linhas por página, 3 linhas de texto em cada; 4 inteiras em 1366x768; lista presa a 1024 px em 1920)
- Mudança: cabeçalho (linha 303): `px-6 py-4` → `py-2`; a E068 já pôs cabeçalho e lista no mesmo `PageContainer` `largo` (1600 px) e tirou a faixa de ponta a ponta: procurar cada trecho pelo texto e não criar outro recipiente; linha 304: `mb-4` → `mb-2`; linha 366: `mt-3` → `mt-2` e os 3 filtros em uma faixa só, com o rótulo ao lado do campo: cada `flex flex-col` → `flex items-center gap-2`, rótulo `text-xs text-muted-foreground` sem `mb-1`, sem caixa alta e sem `font-mono`; lista (linha 454): se ainda houver `max-w-5xl mx-auto p-6`, apagar, para título, busca e linhas começarem no mesmo x; linha 479: `space-y-3` → `space-y-2`; linha 491: `p-4` → `px-4 py-2`; conteúdo da ordem em 2 linhas de texto de 20 px, sem `mb-1` na primeira nem `mt-1` na segunda, para cada ordem medir 58 px: na primeira, número (`font-mono text-sm text-foreground`, em peso 400 como na E052), selo da situação, prazo, quantidade e data de criação, os três últimos em `text-xs text-muted-foreground`; na segunda, produto em `text-sm text-foreground`, cliente e técnica em `text-sm text-muted-foreground`; apagar o bloco da linha 523 depois de mover os dados; produto e cliente: `<span className="flex min-w-0 items-center gap-2" title={texto completo}>` com o ícone em `h-4 w-4 shrink-0` e o texto em `<span className="truncate">`; o contêiner da segunda linha ganha `min-w-0`
- Arquivos: `src/features/service-orders/pages/ServiceOrderList.tsx`
- Aceite: Em /mockup/service-orders a 1366x768, com 20 ordens, 8 ou mais aparecem inteiras; produto e cliente medem 14 px e nenhum texto mede menos de 12 px; em 1920 cada linha tem 1500 px ou mais e título e linhas têm o mesmo x inicial; com nome de 80 caracteres todas as linhas têm a mesma altura e o nome inteiro aparece ao passar o mouse. Comando: `grep -c 'max-w-5xl\|space-y-3\|muted-foreground/60 mt-1' src/features/service-orders/pages/ServiceOrderList.tsx` devolve hoje `3` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E057, E068
- Status: [x]

<a id="e078"></a>

### E078 — Destacar prazo e atraso na lista de OS

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O prazo é o texto mais apagado da lista (10 px, contraste 2,64:1) e as 6 ordens vencidas não têm nenhuma marca.
- Usuário percebe: A lista já mostra quais ordens estão atrasadas, sem precisar abrir o painel.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:523` · `src/features/service-orders/pages/ServiceOrderList.tsx:528` · `src/features/service-orders/lib/dashboard-metrics.ts:80` · `src/features/service-orders/lib/dashboard-metrics.ts:81` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:355` (0 marcas de atraso na lista; 1 regra de atraso, hoje escrita dentro do filtro do painel e sem uso na lista)
- Mudança: em src/features/service-orders/lib/dashboard-metrics.ts: exportar `isOverdue(order: StoredServiceOrder, reference: Date = new Date()): boolean` com o mesmo corpo do filtro das linhas 79-82, sem mudar a regra: falsa sem data de entrega ou com situação `concluida` ou `cancelada`; nos outros casos, `new Date(order.deliveryDate) < reference`; trocar o filtro por `orders.filter((o) => isOverdue(o, reference))`; em dashboard-metrics.test.ts: acrescentar casos de `isOverdue` que fixam a regra atual (vencida em produção = sim; sem data, concluída e cancelada = não); a lista usa a mesma função, sem regra própria; data escrita com `order.deliveryDate.slice(0, 10).split("-").reverse().join("/")`, sem `new Date`, para não trocar o dia pelo fuso; na lista, prazo sem atraso: `Entrega: {dd/MM/yyyy}` em `text-xs text-muted-foreground`, com a data em `<span className="font-medium text-foreground">`; na lista, prazo vencido: `<span className="inline-flex items-center gap-1 text-xs font-medium text-destructive"><Clock className="h-4 w-4 shrink-0" aria-hidden="true" />Atrasada · {dd/MM/yyyy}</span>` no lugar do texto do prazo; no painel (linha 355): `text-[10px] text-destructive` → `text-xs text-foreground`, com só a data em `<span className="font-semibold text-destructive">`, no formato dd/MM/yyyy
- Arquivos: `src/features/service-orders/lib/dashboard-metrics.ts`, `src/features/service-orders/lib/__tests__/dashboard-metrics.test.ts`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`
- Aceite: Em /mockup/service-orders toda ordem vencida mostra ícone de relógio e o texto "Atrasada · dd/mm/aaaa"; o número de atrasadas do painel é o mesmo de antes da etapa, e a soma das marcas em todas as páginas da lista, sem filtro, é igual a ele; prazo com 12 px ou mais e contraste de 4,5:1 ou mais nos dois temas; os testes de dashboard-metrics passam. Comando: `grep -rl 'isOverdue' src/features/service-orders --include=*.ts --include=*.tsx --exclude-dir=__tests__ | wc -l` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E033, E077
- Status: [x]

<a id="e079"></a>

### E079 — Tornar Salvar a ação principal da OS

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Na ordem de serviço o botão em destaque da barra é Download; o rodapé tem 2 botões cheios e repete 3 ações da barra.
- Usuário percebe: Fica claro qual botão guarda o trabalho; baixar e imprimir ficam juntos na barra do topo.
- Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:111` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:117` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:128` · `src/features/service-orders/pages/ServiceOrder.tsx:835` · `src/features/service-orders/pages/ServiceOrder.tsx:841` · `src/features/service-orders/pages/ServiceOrder.tsx:853` (3 botões cheios na tela (Download, Salvar e Preview); 3 ações repetidas no rodapé, 2 delas com o mesmo código)
- Mudança: barra, Salvar (linha 111): `variant="outline"` → sem `variant` (padrão, cor cheia); barra, Download (linha 128): acrescentar `variant="outline"`; rodapé (linha 834): `flex flex-col sm:flex-row gap-3 pb-10` → `flex justify-end pb-6`; rodapé: manter só o botão de salvar, sem `size="lg"` e sem `flex-1`, com o texto "Salvar" e, depois de salvo, "Salvo" (sem o sinal digitado, o ícone já confirma); apagar os botões "Preview do PDF" (839-846) e "Preview + Baixar" (847-854); apagar de ServiceOrder.tsx os imports `Eye` e `Download` se não tiverem outro uso; `handlePreviewPdf` e `handleDownloadPdf` continuam, usados pela barra
- Arquivos: `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`
- Aceite: Em /mockup/service-order e em ?edit= o topo tem 1 só botão cheio, Salvar; o rodapé tem 1 botão, Salvar, alinhado à direita; pré-visualizar, imprimir e baixar continuam funcionando pela barra. Comando: `grep -c 'size="lg"' src/features/service-orders/pages/ServiceOrder.tsx` devolve hoje `3` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E060
- Status: [x]

<a id="e080"></a>

### E080 — Mostrar no topo da OS o cliente, o produto e a situação, e deixar claro como mudá-la

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O título da ordem aberta é o genérico "Ordem de Serviço", o número aparece em 12 px, cliente e produto não aparecem no topo, e cancelar pelo menu da lista leva 1 clique sem confirmação.
- Usuário percebe: Em qualquer ponto da página dá para saber de quem é a ordem e em que situação está, e cancelar passa a pedir confirmação.
- Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:70` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:72` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:96` · `src/features/service-orders/pages/ServiceOrder.tsx:493` · `src/features/service-orders/pages/ServiceOrderList.tsx:572` · `src/features/service-orders/pages/ServiceOrderList.tsx:575` (1 barra de topo e 1 menu; até 2 itens de situação por ordem, todos com o mesmo ícone de confirmado)
- Mudança: ServiceOrderTopBar: novas props `clientName: string` e `productName: string`, passadas em ServiceOrder.tsx com `form.clientName` e `form.productName`; h1 (linha 70): mudar só o texto fixo para `{editId ? osNumber : "Nova ordem de serviço"}`, com a classe que a E047 deixou, mais `truncate`; bloco da esquerda com `min-w-0`; ordem aberta: o botão de copiar o número vai para o lado do h1 e a linha de baixo vira `<p className="max-w-xs truncate text-sm text-muted-foreground" title={…}>` com `{clientName} · {productName}`, sem o ponto quando faltar um dos dois e sem a linha quando faltarem ambos; ordem nova: a linha de baixo continua com o número e o botão de copiar, como hoje; seletor (linha 96): `w-[140px] h-9 text-xs` → `w-40 h-9 text-sm font-medium` mais `STATUS_CONFIG[currentStatus].bg` e `.color`, com `aria-label="Situação da OS"`; menu da lista (linhas 567-577): texto `Mudar para {STATUS_CONFIG[s].label}` com `ArrowRight` em `h-4 w-4` no lugar de `CheckCircle2`; item da situação `cancelada`: texto "Cancelar OS", ícone `XCircle`, classe `text-destructive`, e abre a confirmação antes de chamar `handleChangeStatus`; confirmação com o `ConfirmDialog` da E067, com a ordem alvo guardada em estado: título `Cancelar {order.osNumber}?`, texto "A ordem sai da produção. Você ainda poderá consultá-la na lista.", `confirmLabel="Cancelar OS"`, `cancelLabel="Voltar"` e `variant="destructive"`
- Arquivos: `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`
- Aceite: Em /mockup/service-order?edit= a 1366, com a página rolada até o fim, número, cliente, produto e situação continuam visíveis e a situação tem a cor do selo da lista; no menu da lista todo item de situação começa com verbo; "Cancelar OS" só muda a situação depois de confirmar em janela que cita o número. Comando: `grep -c 'Mudar para' src/features/service-orders/pages/ServiceOrderList.tsx` devolve hoje `0` e deve devolver `1`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E036, E047, E067
- Status: [x]

<a id="e081"></a>

### E081 — Fechar os vazios da grade do formulário de OS

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O formulário da ordem deixa 2 fileiras incompletas, com 527 px e 391 px vazios, e um título de seção 8 px fora da linha do botão.
- Usuário percebe: Os campos ficam em fileiras completas e a ordem é preenchida com menos rolagem.
- Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:516` · `src/features/service-orders/pages/ServiceOrder.tsx:592` · `src/features/service-orders/pages/ServiceOrder.tsx:593` · `src/features/service-orders/pages/ServiceOrder.tsx:746` · `src/features/service-orders/components/ArtUploadField.tsx:119` (2 grades com buraco, 1 cabeçalho de seção desalinhado e 1 ícone de 32 px ao lado de texto de 14 px)
- Mudança: Informações da OS (linha 516, 4 campos): `md:grid-cols-3` → `sm:grid-cols-2 lg:grid-cols-4`; não mexer na outra grade com a mesma classe, a dos 3 interruptores perto da linha 784; Produção (linha 746, 3 campos): `md:grid-cols-2` → `md:grid-cols-3`; Dados do Produto (linha 592): `flex items-center justify-between mb-4` → `flex flex-wrap items-start justify-between gap-2`; o espaço de 16 px já vem do `SectionTitle`; ArtUploadField (linha 119): `w-8 h-8` → `h-5 w-5`
- Arquivos: `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/components/ArtUploadField.tsx`
- Aceite: Em /mockup/service-order a 1366 os 4 campos de Informações da OS ficam em 1 fileira e os 3 de Produção em outra, alinhados aos 3 interruptores; a distância entre título e primeiro campo é igual em todas as seções; o ícone do arquivo mede 20 px. Comando: `grep -c 'lg:grid-cols-4' src/features/service-orders/pages/ServiceOrder.tsx` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E068
- Status: [x]

<a id="e082"></a>

### E082 — Subir as entregas atrasadas e fechar o vazio do Painel de OS

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: No painel de ordens as entregas atrasadas são o último bloco (y 898 em 1366x768 e y 1781 no celular) e o cartão ao lado tem 390 px vazios.
- Usuário percebe: Ao abrir o painel, a produção vê primeiro o que está atrasado.
- Evidência: `src/features/service-orders/pages/ServiceOrderDashboard.tsx:229` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:241` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:295` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:339` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:347` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:364` (2 listas cortadas (5 de 6 atrasadas, 3 de 22 entregas visíveis) e 1 cartão esticado de 647 px com gráfico de 200 px)
- Mudança: nova ordem da página: cartões de situação, listas de entregas, os 2 gráficos, evolução mensal; listas: tirar o bloco das linhas 279-367 da grade da linha 229 e pôr logo depois dos cartões em `<div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">`, com Entregas Atrasadas primeiro e Entregas do Mês depois; evolução mensal: tirar da grade da linha 229 e deixar por último, em largura total, com os 200 px de altura do gráfico; atrasadas: estado `showAllOverdue`; `slice(0, 5)` → `slice(0, showAllOverdue ? undefined : 5)`; com mais de 5, trocar o contador da linha 364 por `<Button variant="link" size="sm">` com "Ver todas as {n} atrasadas" e, aberto, "Mostrar só 5"; entregas do mês: `space-y-2 max-h-40 overflow-y-auto` → `space-y-2`; ordenar uma cópia por `deliveryDate` crescente, mostrar 5 e usar o mesmo botão com "Ver todas as {n} entregas" e estado `showAllDeliveries`; com 5 itens ou menos, manter o contador em texto, flexionado: "1 atrasada" ou "{n} atrasadas", "1 entrega" ou "{n} entregas"; importar `useState` e `Button`, se faltarem
- Arquivos: `src/features/service-orders/pages/ServiceOrderDashboard.tsx`
- Aceite: Em /mockup/service-dashboard a 1366x768 o título Entregas Atrasadas e pelo menos 3 itens aparecem sem rolar; nenhuma lista rola por dentro; com 71 atrasadas, 1 clique mostra as 71; a borda de baixo do cartão Evolução Mensal fica a até 24 px da legenda em 1366 e 1920. Comando: `grep -c 'max-h-40' src/features/service-orders/pages/ServiceOrderDashboard.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e083"></a>

### E083 — Mostrar as 7 situações no Painel de OS com as mesmas cores do selo

- Onda: 5 Telas das tarefas frequentes
- Tipo: Correção
- Problema: O painel mostra 4 das 7 situações (16 de 28 ordens) e pinta a mesma situação com cores diferentes: Aprovada é roxa no selo e verde no gráfico.
- Usuário percebe: Os números fecham com o total, e cada situação tem a mesma cor na lista, no painel e no PDF.
- Evidência: `src/features/service-orders/pages/ServiceOrderDashboard.tsx:46` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:110` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:219` · `src/features/service-orders/pages/ServiceOrderList.tsx:71` · `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:160` · `src/features/service-orders/lib/ClientSummaryPdf.ts:23` (3 situações sem cartão nem filtro (12 de 28 ordens); 17 cores fixas no painel, 5 no Analytics e 7 no PDF)
- Mudança: cartões (linhas 82-87): 7, na ordem do fluxo, com ícones `FileText` (aberta), `ThumbsUp` (aprovada), `Clock` (em_producao), `Package` (pronta), `Truck` (entregue), `CheckCircle2` (concluida) e `XCircle` (cancelada); grade `grid-cols-2 md:grid-cols-4 gap-4` → `grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-4`; clique do cartão (linha 120): `/mockup/service-orders` → `/mockup/service-orders?status=${key}`; filtros da lista (`STATUS_FILTERS`): Todas, Abertas, Aprovadas, Em produção, Prontas, Entregues, Concluídas, Canceladas; como 8 filtros não cabem ao lado da busca entre 1024 e 1279 px, na linha da busca e na faixa de filtros criadas na E020 trocar os prefixos `lg:` por `xl:`; `STATUS_CHART_COLORS`: aberta `hsl(var(--status-aberta))`, aprovada `hsl(var(--status-aprovada))`, em_producao `hsl(var(--status-producao))`, pronta `hsl(var(--status-pronta))`, entregue `hsl(var(--status-entregue))`, concluida `hsl(var(--status-concluida))`, cancelada `hsl(var(--status-cancelada))`; linha Concluídas da evolução mensal (265 e 267): `hsl(155, 60%, 45%)` → `hsl(var(--status-concluida))`; barras por técnica: apagar os `<Cell>` das linhas 218-220 e o import de `CHART_COLORS` que a E037 deixou (ou a lista local, se ainda existir) e usar `fill="hsl(var(--chart-1))"` no `<Bar>`; a rosca de situações mantém seus `<Cell>`; Analytics: apagar os `<Cell>` das linhas 159-161 e o import de `CHART_COLORS` (ou a lista `COLORS`), usar `fill="hsl(var(--chart-1))"` no `<Bar>` e tirar o import `Cell`; PDF: criar ao lado de `STATUS_CONFIG`, em use-service-orders.ts, `export const STATUS_PDF_RGB: Record<OsStatus, [number, number, number]>` com aberta [10, 84, 205], aprovada [142, 34, 195], em_producao [127, 83, 5], pronta [11, 102, 132], entregue [31, 107, 71], concluida [31, 107, 71], cancelada [180, 29, 29]; em ClientSummaryPdf.ts apagar `STATUS_COLOR` e usar o mapa novo nas linhas 232 e 239; Concluída continua com a cor de Entregue, como manda o padrão; o que a distingue é o nome e o ícone de confirmação
- Arquivos: `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/service-orders/lib/ClientSummaryPdf.ts`, `src/features/service-orders/hooks/use-service-orders.ts`
- Aceite: Em /mockup/service-dashboard a soma dos 7 cartões é igual ao total de ordens e cada cartão abre a lista já filtrada; de 1024 px em diante nenhum filtro da lista fica fora do alcance; cada fatia tem a cor do selo da mesma situação nos dois temas; as barras de uma série têm uma cor só no painel e em Analytics; o PDF de resumo do cliente com uma ordem de cada situação usa as cores dos selos do tema claro. Comando: `grep -hE 'hsl\([0-9]|"#[0-9a-f]{6}"' src/features/service-orders/pages/ServiceOrderDashboard.tsx src/features/dashboard/pages/DashboardAnalyticsPage.tsx | wc -l` devolve hoje `18` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E020, E036, E037
- Status: [x]

<a id="e084"></a>

### E084 — Pôr as áreas do produto antes dos modelos no Mockup Studio

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Na etapa Área os 8 modelos genéricos ocupam 565 px e empurram as áreas reais do produto para y 913; na etapa seguinte há 4 botões cheios em 3 cores.
- Usuário percebe: As áreas certas do produto são a primeira escolha, e o botão de baixar a imagem se destaca sozinho.
- Evidência: `src/features/mockup/components/MockupAreaStep.tsx:110` · `src/features/mockup/components/MockupAreaStep.tsx:154` · `src/features/mockup/components/MockupAreaStep.tsx:159` · `src/features/mockup/components/MockupRightPanel.tsx:549` · `src/features/mockup/components/MockupRightPanel.tsx:569` · `src/features/mockup/components/MockupRightPanel.tsx:602` (1 bloco fora de ordem com 8 cartões; 3 botões cheios no painel além do PNG HD do topo)
- Mudança: mover o bloco Áreas de Personalização do Produto (linha 153 até o fim da lista de áreas) para antes do bloco Templates Rápidos (linhas 108-151); ordem final: cores, áreas do produto, modelos rápidos; envolver o bloco de áreas em `<div className="mb-6">` para manter 24 px até os modelos; o último bloco fica sem margem de baixo; linha 159: "Use um template acima ou crie área manual." → "Use um modelo abaixo ou crie uma área manual."; Gerar Ordem de Serviço (linha 549): tirar a cor própria, se a E060 ainda não tirou, e usar `variant="outline" className="w-full gap-2 text-xs"`; Editor Multivistas (linha 569): `variant="secondary"` → `variant="outline"`; Layout Aprovação (linha 602): acrescentar `variant="outline"`; PNG HD no topo (MockupTopBar) continua como único botão cheio
- Arquivos: `src/features/mockup/components/MockupAreaStep.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`
- Aceite: Em /mockup/new a 1366x768, na etapa Área com produto que tem áreas cadastradas, a primeira área aparece sem rolar e os modelos vêm depois; na etapa Canvas há 1 só botão de fundo cheio, PNG HD. Comando: `grep -oE 'MOCKUP_TEMPLATES\.map|printAreas\.map' src/features/mockup/components/MockupAreaStep.tsx | head -1` devolve hoje `MOCKUP_TEMPLATES.map` e deve devolver `printAreas.map`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e085"></a>

### E085 — Liberar altura para a arte no editor de mockup

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: No editor em computador as 4 vistas aparecem duas vezes: a faixa de baixo repete o trilho lateral, tira 140 px da arte e fica 64 px abaixo da dobra em 1366x768.
- Usuário percebe: A arte aparece maior e a faixa de baixo cabe na tela.
- Evidência: `src/features/mockup/pages/MockupEditor.tsx:568` · `src/features/mockup/pages/MockupEditor.tsx:878` · `src/features/mockup/pages/MockupEditor.tsx:882` · `src/features/mockup/pages/MockupEditor.tsx:940` · `src/features/mockup/components/EditorRightPanel.tsx:883` (2 seletores com as mesmas 4 vistas no computador; 2 botões cheios (PNG HD e Arte Final))
- Mudança: linha 878: `h-[140px] … gap-3 px-4 overflow-x-auto shrink-0` → `flex items-center gap-2 border-t border-border bg-card px-4 text-xs shrink-0`, com `h-10` no computador e `h-14 overflow-x-auto` no celular; computador: mostrar só `Aprovação: {approvedViews.size} de {VIEWS.length} vistas` em `text-xs text-muted-foreground`, com `role="status"`, e o `aria-label` da `<section>` vira "Progresso de aprovação", porque ali deixa de haver navegação; quando `allApproved`, ícone `Check` em `h-4 w-4 text-success` antes do texto; celular (`isMobile`): o trilho lateral não existe ali, então manter o seletor, sem miniatura: um botão por vista com `h-11 px-3 text-xs shrink-0`, borda `border-primary` na ativa, `Check` em `h-4 w-4` na aprovada e os mesmos `aria-label` e `aria-current`; o texto da aprovação vem depois dos botões; apagar o separador `h-20` da linha 929, o número grande da linha 938 e a miniatura das linhas 892-922; EditorRightPanel (linha 883): acrescentar `variant="outline"`; PNG HD no topo fica como único botão cheio
- Arquivos: `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`
- Aceite: Em /mockup/editor a 1366x768 há um só seletor de vistas, a faixa de baixo mede 40 px, aparece inteira sem rolar e a área da arte ganha 100 px de altura em relação a antes da etapa; em 375 ainda dá para trocar entre as 4 vistas com botões de 44 px; só PNG HD tem fundo cheio. Comando: `grep -c 'h-\[140px\]' src/features/mockup/pages/MockupEditor.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E003, E004
- Status: [x]

<a id="e086"></a>

### E086 — Nomear as ações do editor pelo que fazem

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: 4 dos 6 botões do topo do editor estão em caixa alta, "Arte Final" dá nome a 2 arquivos diferentes e o mesmo ícone serve para centralizar e para encaixar.
- Usuário percebe: Cada botão diz o que faz, e o PDF do cliente não se confunde mais com a arte de produção.
- Evidência: `src/features/mockup/components/EditorTopBar.tsx:101` · `src/features/mockup/components/EditorTopBar.tsx:135` · `src/features/mockup/components/EditorTopBar.tsx:59` · `src/features/mockup/components/EditorRightPanel.tsx:884` · `src/features/mockup/components/ClientSelector.tsx:56` · `src/features/mockup/pages/MockupEditor.tsx:620` (4 rótulos em caixa alta, 1 nome para 2 arquivos, 1 opção de 40 caracteres cortada, 3 ícones trocados e 1 botão Voltar repetido)
- Mudança: EditorTopBar: `CRIAR O.S.` → "Criar OS"; `PDF APROVAÇÃO` → "PDF de aprovação"; `APROVAR CLIENTE` → "Enviar para aprovação"; `ARTE FINAL` → "Arte final"; EditorRightPanel (linha 884): `Arte Final (PDF Otimizado)` → "PDF de aprovação", o mesmo nome do botão do topo que chama a mesma função; ClientSelector (linha 56): `Sem cliente (usar padrão da organização)` → "Padrão da organização"; ícone de Centralizar: `Maximize` → `Crosshair` em MockupCanvas.tsx (157) e em MockupEditor.tsx (620 e 828, menu do botão direito); `Maximize` continua em Encaixar (EditorRightPanel 649 e MockupRightPanel 421); EditorTopBar: apagar o botão Voltar e o divisor (linhas 52-61), porque a trilha acima já tem voltar; apagar os imports que ficarem sem uso: `Maximize` em MockupCanvas e MockupEditor, `ChevronLeft` e `useNavigate` em EditorTopBar
- Arquivos: `src/features/mockup/components/EditorTopBar.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/ClientSelector.tsx`, `src/features/mockup/components/MockupCanvas.tsx`, `src/features/mockup/pages/MockupEditor.tsx`
- Aceite: Em /mockup/editor nenhum botão está em caixa alta; os 2 botões que geram o PDF do cliente têm o mesmo nome; o seletor fechado mostra "Padrão da organização" inteiro; Centralizar e Encaixar têm ícones diferentes no editor e no Studio; existe um só botão de voltar, o da trilha. Comando: `grep -cE 'CRIAR O\.S\.|PDF APROVAÇÃO|APROVAR CLIENTE|ARTE FINAL' src/features/mockup/components/EditorTopBar.tsx` devolve hoje `4` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e087"></a>

### E087 — Subir os rascunhos para a primeira dobra

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Em Rascunhos 3 cartões de números com 138 px empurram o primeiro rascunho para y 322 em 1366x768 e y 610 no celular; dois mostram o mesmo número.
- Usuário percebe: O trabalho salvo aparece logo ao abrir a tela, pronto para continuar.
- Evidência: `src/features/mockup/pages/MockupDrafts.tsx:56` · `src/features/mockup/pages/MockupDrafts.tsx:78` · `src/features/mockup/pages/MockupDrafts.tsx:93` · `src/features/mockup/pages/MockupDrafts.tsx:97` · `src/features/mockup/pages/MockupDrafts.tsx:103` · `src/features/mockup/pages/MockupDrafts.tsx:109` (3 cartões e 1 gráfico antes da lista; o total já está no subtítulo)
- Mudança: apagar o bloco Analytics inteiro (linhas 88-135); apagar o cálculo `dailyDraftData` (linhas 56-70); apagar os imports que ficarem sem uso: `useMemo`, `TrendingUp`, `format` e a linha do recharts; `motion` continua em uso; subtítulo (linha 78): `{drafts.length} rascunho(s) salvo(s) na nuvem` → "1 rascunho salvo na nuvem" ou "{n} rascunhos salvos na nuvem"
- Arquivos: `src/features/mockup/pages/MockupDrafts.tsx`
- Aceite: Em /mockup/drafts a 1366x768 o primeiro cartão de rascunho começa a 170 px do topo ou menos; o total continua visível no subtítulo. Comando: `grep -c 'recharts\|Total de Rascunhos\|dailyDraftData' src/features/mockup/pages/MockupDrafts.tsx` devolve hoje `4` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e088"></a>

### E088 — Ocupar a largura do Dashboard e fechar a última fileira

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Em 1920 o Dashboard e o Histórico de Vídeos ficam colados à esquerda, com 552 px vazios à direita, e os projetos recentes terminam com meia fileira vazia.
- Usuário percebe: Em tela grande aparecem mais projetos recentes e nenhuma fileira termina pela metade.
- Evidência: `src/pages/Dashboard.tsx:216` · `src/pages/Dashboard.tsx:189` · `src/features/dashboard/constants.ts:56` · `src/features/video/pages/VideoHistory.tsx:59` · `src/features/dashboard/components/DashboardWidgets.tsx:79` (2 telas sem centralizar; 2 lugares vazios de 8 na última fileira; 1 de 6 atalhos com 13 px a mais de altura)
- Mudança: a largura de `/` e de `/video/history` já vem do `PageContainer` `largo` da E068: aqui só conferir que nenhuma das 2 raízes tem `max-w-*` próprio; Dashboard.tsx (linha 189): `items.slice(0, 6)` → `items.slice(0, gridColumns === 5 ? 10 : gridColumns * 2)`, para fechar 2 fileiras em 3, 4 e 5 colunas, com `gridColumns` nas dependências do `useMemo`; DashboardWidgets.tsx (linha 79): `flex flex-col` → `flex h-full flex-col` no link do atalho
- Arquivos: `src/pages/Dashboard.tsx`, `src/features/dashboard/components/DashboardWidgets.tsx`
- Aceite: Em 1920 a diferença entre a sobra da esquerda e a da direita na área de conteúdo é de até 8 px em / e em /video/history; em 1366, com 12 itens recentes, a última fileira fica completa em 3, 4 e 5 colunas; os 6 atalhos têm a mesma altura em 1366 e 1920. Comando: `grep -c 'items.slice(0, 6)' src/pages/Dashboard.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E068
- Status: [x]

<a id="e089"></a>

### E089 — Fazer os números do Dashboard dizerem o que contam

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: O Dashboard destaca em 24 px o total histórico de 28 ordens e deixa as 4 abertas em 10 px; os 4 cartões não abrem nada e a quantidade de peças aparece com ícone de visualização.
- Usuário percebe: O começo do dia mostra quantas ordens estão abertas, e cada número leva à lista certa com um clique.
- Evidência: `src/pages/Dashboard.tsx:112` · `src/pages/Dashboard.tsx:122` · `src/pages/Dashboard.tsx:172` · `src/features/dashboard/components/StatCard.tsx:26` · `src/features/dashboard/components/DashboardWidgets.tsx:206` · `src/pages/DashboardWidgetsPage.tsx:40` (0 de 4 cartões clicáveis; 2 cartões com a mesma linha; 3 séries sem legenda; 31 dias do mapa sem número; 2 de 5 blocos com nome ou descrição diferente)
- Mudança: 1º cartão: rótulo "Ordens de Serviço" → "OS abertas", valor `orders.length` → `abertas`, apoio (`change`, que na E069 passou a `hint`) `${abertas} abertas` → `${orders.length} no total`; 2º cartão, Em produção: apagar a chave `sparkData`; em `WidgetProps`, `sparkData: number[]` → `sparkData?: number[]`; `StatCard` (src/components/StatCard.tsx, desde a E069): usar a prop `to`, já criada na E069; destinos: `/mockup/service-orders?status=aberta`, `/mockup/service-orders?status=em_producao`, `/magicup/history` e `/mockup/drafts`; `stats` em `WidgetProps` ganha `to: string`; atividade semanal: importar `Legend` e pôr `<Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />`; altura 180 → 208, também em `ChartSkeleton` (DashboardSkeleton.tsx linha 45, `h-[180px]` → `h-[208px]`); mapa de calor, colunas: `flex flex-col gap-1 flex-1` → `flex flex-col gap-1 w-10`; célula `h-6` → `h-6 w-10 flex items-center justify-center text-xs`, com `{dayData.day}` escrito dentro; os 7 dias da semana sempre visíveis em `text-xs` (Dom, Seg, Ter, Qua, Qui, Sex, Sáb) na coluna `w-8`; mapa de calor, tons: `/20`, `/40`, `/70` e cheio → `bg-primary/15`, `bg-primary/30`, `bg-primary/45` com `text-foreground` e `bg-primary` com `text-primary-foreground`; mesma mudança na legenda Menos/Mais; mapa de calor, lado direito da grade: em `flex flex-col gap-6 sm:flex-row`, pôr o total do mês em `text-2xl font-semibold tabular-nums`, a frase "ordens, mockups e imagens criados em {mês}" em `text-sm text-muted-foreground` e a legenda Menos/Mais logo abaixo, retirada do cabeçalho; projetos recentes, ordem de serviço (linha 172): `views: 0`, e `lastEdited` recebe a data relativa seguida de ` · {n} peças` ("1 peça" no singular; sem o trecho quando a quantidade for 0), com `toLocaleString("pt-BR")`; DashboardWidgetsPage: "Atividade recente" → "Atividade semanal"; "Distribuição de atividade por dia e hora" → "Atividade por dia do mês"
- Arquivos: `src/pages/Dashboard.tsx`, `src/components/DashboardSkeleton.tsx`, `src/features/dashboard/components/DashboardWidgets.tsx`, `src/pages/DashboardWidgetsPage.tsx`
- Aceite: Em / o primeiro cartão mostra o número de ordens abertas; os 4 cartões abrem a lista certa por clique e por Enter; nenhum par de cartões tem a mesma linha; as 3 séries têm nome visível em 375; cada dia do mapa mostra seu número e a grade ocupa até 300 px de largura; nenhum cartão de ordem mostra o olho; nomes iguais em /dashboard/widgets. Comando: `grep -c 'sparkData: weeklyOs' src/pages/Dashboard.tsx` devolve hoje `2` e deve devolver `1`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E069
- Status: [x]

<a id="e090"></a>

### E090 — Mostrar título, busca e produtos do Catálogo antes dos gráficos

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: No Catálogo o título começa em y 472 e o primeiro produto em y 616 de 768, depois de 4 números e 2 gráficos; só 3 de 24 produtos aparecem.
- Usuário percebe: Dá para buscar e ver 9 produtos logo ao entrar, com foto maior.
- Evidência: `src/features/catalog/pages/CatalogPage.tsx:150` · `src/features/catalog/pages/CatalogPage.tsx:158` · `src/features/catalog/components/CatalogAnalytics.tsx:65` · `src/features/catalog/components/CatalogAnalytics.tsx:66` · `src/features/catalog/components/CatalogProductGrid.tsx:87` · `src/features/catalog/components/CatalogProductGrid.tsx:91` (408 px de números e gráficos antes do título; total de 24 no cartão contra 28 no subtítulo; foto de 56 px em 24 cartões)
- Mudança: mover `<CatalogAnalytics …/>` da linha 150 para depois da paginação (linha 241, ou o `ResultsPagination` da E071); ordem final: título, busca, produtos, páginas, números e gráficos; `CatalogAnalytics`: nova prop `total: number`, passada com `total={total}`; o cartão "Total de Produtos" mostra `{total}` no lugar de `{products.length}`; quando `total` for maior que `products.length`, os rótulos ganham o trecho "nesta página": "Ativos nesta página", "Inativos nesta página", "Produtos por Categoria nesta página" e "Produtos por Material nesta página"; gráficos continuam com 180 px, porque já não empurram nada; foto do produto: `w-14 h-14` → `h-20 w-20` nos 3 pontos (linhas 87, 88 e 91)
- Arquivos: `src/features/catalog/pages/CatalogPage.tsx`, `src/features/catalog/components/CatalogAnalytics.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`
- Aceite: Em /catalog a 1366x768 o título começa até y 96, a busca até y 160 e pelo menos 9 produtos aparecem inteiros sem rolar; a foto mede 80x80; com 28 e com 300 produtos o total do cartão é igual ao do subtítulo. Comando: `grep -oE '<CatalogAnalytics|<CatalogProductGrid' src/features/catalog/pages/CatalogPage.tsx | head -1` devolve hoje `<CatalogAnalytics` e deve devolver `<CatalogProductGrid`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E023, E057, E069
- Status: [x]

<a id="e091"></a>

### E091 — Subir as imagens do Histórico Magic Up para a primeira dobra

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: No Histórico do Magic Up a primeira imagem começa em y 500 de 768 (y 754 de 812 no celular) e nenhuma das 28 aparece inteira ao abrir.
- Usuário percebe: As imagens já criadas aparecem ao abrir a tela, sem rolar.
- Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:230` · `src/features/magic-up/pages/MagicUpHistory.tsx:232` · `src/features/magic-up/pages/MagicUpHistory.tsx:245` · `src/features/magic-up/pages/MagicUpHistory.tsx:250` · `src/features/magic-up/pages/MagicUpHistory.tsx:300` · `src/features/magic-up/pages/MagicUpHistory.tsx:347` (3 cartões, 2 gráficos de 120 px e metade da linha vazia quando há um só estilo)
- Mudança: bloco de números (linha 230): `px-4 pt-3 … pb-4` → `px-4 py-2 …`; grade da linha 231: `mb-3` → `mb-2`; 3 cartões de número: usar o `StatCard` da E069 com `inline`, prop já criada na E069: número e rótulo na mesma linha a partir de 640 px, um sobre o outro no celular; grade dos gráficos (linha 245): `grid grid-cols-1 md:grid-cols-2 gap-3` → `` `hidden md:grid gap-3 ${styleChartData.length > 1 ? "md:grid-cols-2" : ""}` ``; no celular os gráficos não aparecem; gráfico de gerações: `height={120}` → `height={64}`; cartões dos gráficos `p-3` → `px-3 py-2`; gráfico de estilos: `height={120}` → `height={64}`, `innerRadius={30}` → `{16}`, `outerRadius={50}` → `{28}`; rosca e legenda lado a lado em `flex items-center gap-4`, com a rosca em `h-16 w-16 shrink-0` e a legenda em `flex flex-wrap gap-x-3 gap-y-1`; filtros (linha 347): `p-4` → `px-4 py-2` e `space-y-3` → `space-y-2`
- Arquivos: `src/features/magic-up/pages/MagicUpHistory.tsx`
- Aceite: Em /magicup/history a 1366x768 a primeira imagem começa até y 410 e a primeira fileira de 4 aparece inteira; em 375x812 a primeira imagem começa até y 480; com imagens de um só estilo o gráfico de gerações ocupa a largura toda. Comando: `grep -c 'height={120}' src/features/magic-up/pages/MagicUpHistory.tsx` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E069
- Status: [x]

<a id="e092"></a>

### E092 — Abrir o detalhe de Favoritos ao lado da galeria

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Em Favoritos o detalhe abre embaixo da galeria, que encolhe para 15 px e deixa 846 px vazios; no celular o painel de 280 px deixa 95 px para as imagens.
- Usuário percebe: Dá para ver o detalhe de uma imagem sem perder as outras de vista; no celular ele usa a tela inteira.
- Evidência: `src/features/magic-up/pages/MagicUpFavorites.tsx:70` · `src/features/magic-up/pages/MagicUpFavorites.tsx:166` · `src/features/magic-up/pages/MagicUpFavorites.tsx:168` · `src/features/magic-up/pages/MagicUpHistory.tsx:590` · `src/features/magic-up/components/MagicUpHistoryDetail.tsx:24` · `src/features/magic-up/components/MagicUpHistoryDetail.tsx:26` (1 painel usado em 2 telas)
- Mudança: MagicUpFavorites: envolver a galeria (linhas 70-164) e o `AnimatePresence` do detalhe (166-175) em `<div className="flex flex-1 min-h-0 overflow-hidden">`, como já é no Histórico; a galeria mantém `flex-1 overflow-auto p-4` e ganha `min-w-0`; MagicUpHistoryDetail (linha 26): acrescentar `max-md:fixed max-md:inset-0 max-md:z-overlay max-md:!w-full max-md:border-l-0`; no computador continua com 280 px ao lado; botão de fechar (linha 32): se a E061 já o trocou por `<Button size="icon-sm">`, só acrescentar `className="max-md:h-11 max-md:w-11"` e `aria-label="Fechar detalhes"`; se ainda for `<button>`, trocar `p-1` por `inline-flex h-8 w-8 items-center justify-center max-md:h-11 max-md:w-11`, com ícone `h-4 w-4` e o mesmo `aria-label`
- Arquivos: `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/components/MagicUpHistoryDetail.tsx`
- Aceite: Em /magicup/favorites a 1366 com o detalhe aberto a galeria tem 800 px de largura ou mais e a altura toda; em 375, em Favoritos e no Histórico, o detalhe cobre a tela inteira e fechar volta à galeria na mesma posição de rolagem. Comando: `grep -c 'max-md:fixed' src/features/magic-up/components/MagicUpHistoryDetail.tsx` devolve hoje `0` e deve devolver `1`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E040
- Status: [x]

<a id="e093"></a>

### E093 — Pôr Aprovar primeiro e livrar a arte na aprovação do cliente

- Onda: 5 Telas das tarefas frequentes
- Tipo: Ajuste
- Problema: Na página do cliente em 375 px, Rejeitar vem acima de Aprovar com o mesmo peso, a validade cobre o canto da arte em 10 px e o nome da empresa não aparece nenhuma vez.
- Usuário percebe: O cliente vê a arte inteira, sabe quem enviou e encontra Aprovar primeiro.
- Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:194` · `src/features/mockup/pages/ClientApprovalPage.tsx:222` · `src/features/mockup/pages/ClientApprovalPage.tsx:391` · `src/features/mockup/pages/ClientApprovalPage.tsx:405` · `src/features/mockup/pages/ClientApprovalPage.tsx:409` · `src/features/mockup/pages/ClientApprovalPage.tsx:411` (2 botões, 1 selo sobre a arte, 6 desenhos coloridos em 2 arquivos, 1 campo sem rótulo e 0 menções à empresa)
- Mudança: linha 409: `flex flex-col sm:flex-row gap-3` → `flex flex-col-reverse sm:flex-row gap-3`; Rejeitar: `variant="destructive" className="flex-1"` → `variant="outline" size="lg" className="flex-1 text-destructive"`; Aprovar: manter o `variant="success"` que a E060 já pôs e usar `size="lg" className="flex-1"`, único botão cheio; selo do topo (linha 194): "Aprovação segura de mockup" → "Promo Brindes · Aprovação de mockup"; validade: apagar o selo das linhas 390-395 e pôr, abaixo de "Preparado para", `<p className="mt-1 text-sm text-muted-foreground">Responda até {dd/MM/yyyy}</p>`, só quando houver `data.mockup` e `data.expires_at`; textos em `text-sm`: "Preparado para" (206), "Respondido em" (257) e o nome da arte (271, também sem `font-mono`); link inválido (222): `<Link2Off className="mx-auto mb-3 h-6 w-6 text-muted-foreground" aria-hidden="true" />`; não encontrado (230): `<SearchX …/>` com as mesmas classes; tirar `{view.icon}` das abas (317-319 aqui e 729 em EditorRightPanel) e `{currentView.icon}` do selo do editor (872 em MockupEditor); apagar o campo `icon` de `MockupView`, das 4 vistas em mockup-views.ts e dos 3 tipos `ViewDef` (EditorViewThumbnails linha 6, mockup-editor-context.tsx linha 23 e use-mockup-editor-exports.ts linha 21); tirar `icon` dos dados de EditorRightPanel.test.tsx (linha 73) e use-mockup-editor-exports.test.ts (linha 62); comentário: `<Label htmlFor="comentario">Comentário (opcional)</Label>` acima do campo; `Textarea` com `id="comentario"`, `placeholder="Ex.: aumentar a logo"` e `className="mb-3 mt-2 min-h-[80px] text-base md:text-sm"`
- Arquivos: `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/mockup/lib/mockup-views.ts`, `src/features/mockup/components/EditorViewThumbnails.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/components/EditorRightPanel.test.tsx`, `src/features/mockup/context/mockup-editor-context.tsx`, `src/features/mockup/hooks/use-mockup-editor-exports.ts`, `src/features/mockup/hooks/__tests__/use-mockup-editor-exports.test.ts`
- Aceite: Em /mockup/approve/:token a 375 Aprovar vem acima, mede 44 px e é o único botão cheio; nada cobre a arte; "Promo Brindes" aparece no topo com link normal, inválido, expirado e já respondido; frases medem 14 px; o campo tem rótulo ligado e letra de 16 px em 375; nenhum desenho colorido digitado nas abas de vista da página nem do editor, e a verificação de tipos passa. Comando: `grep -hE '🔗|🔍|🟦|🟧|◀|▶' src/features/mockup/pages/ClientApprovalPage.tsx src/features/mockup/lib/mockup-views.ts | wc -l` devolve hoje `6` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E060
- Status: [x]

## Onda 6 — Demais telas

<a id="e094"></a>

### E094 — Subir a primeira linha de Integrações

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: Em Integrações a primeira linha da fila começa em y 499 de 768 e só 3 de 28 eventos cabem, com linhas de 73 a 89 px; Entregue aparece na cor de ação e Pendente em roxo.
- Usuário percebe: Cabem 8 eventos na tela em vez de 3, e a cor diz se o envio deu certo.
- Evidência: `src/features/integrations/pages/IntegrationsPage.tsx:14` · `src/features/integrations/components/IntegrationQueueTab.tsx:203` · `src/features/integrations/components/IntegrationQueueTab.tsx:261` · `src/features/integrations/components/OsWebhookQueueTab.tsx:68` · `src/features/integrations/components/OsWebhookQueueTable.tsx:108` · `src/features/integrations/components/OsWebhookQueueTable.tsx:23` (2 abas com 4 cartões de 110 px cada; 2 tabelas; 4 etiquetas com cor trocada)
- Mudança: IntegrationsPage: a margem lateral já vem do `PageContainer` `largo` da E068, não criar outro recipiente; `Tabs` com `space-y-6` → `space-y-4`; as 2 abas: `space-y-6` → `space-y-4` na raiz; 4 cartões de cada aba: trocar `Card`, `CardHeader` e `CardContent` pelo `StatCard` da E069 com `inline`, prop já criada na E069, altura de até 60 px; grade `gap-4 sm:grid-cols-2 lg:grid-cols-4` → `grid-cols-2 gap-4 lg:grid-cols-4`; cartão da tabela: `<CardContent className="pt-6">` → `className="p-0"`; carregamento e erro ficam em um `div` com `p-4`; tabelas, uma linha por evento: `whitespace-nowrap` nos títulos e nas células de evento, número, situação e datas; cliente ou detalhe ao lado do número, em `truncate` com `title`, dentro de `flex max-w-[14rem] items-center gap-2`; último erro `max-w-[16rem]` → `max-w-[12rem]`; Criado em continua relativo, com a data completa no `title`, e Próxima tentativa continua em `dd/MM/yyyy HH:mm`, sem cortar o ano; título e célula de Ações com `sticky right-0 bg-card`, para Reprocessar ficar visível quando a tabela rolar para o lado; Tentativas: título e célula com `text-right tabular-nums`; botão Reprocessar: `title="Reprocessar"` e texto em `<span className="ml-2 hidden 2xl:inline">`; abaixo de 1536 px só o ícone, com o `aria-label` que já existe; etiquetas nas 2 tabelas: Entregue `default` → `success`; Pendente `secondary` → `warning`; incluir os dois nomes no tipo de `STATUS_META`; as variantes são as da E072
- Arquivos: `src/features/integrations/pages/IntegrationsPage.tsx`, `src/features/integrations/components/IntegrationQueueTab.tsx`, `src/features/integrations/components/IntegrationQueueTable.tsx`, `src/features/integrations/components/OsWebhookQueueTab.tsx`, `src/features/integrations/components/OsWebhookQueueTable.tsx`
- Aceite: Em /integrations a 1366x768, sem aviso no topo, 8 linhas ou mais aparecem em cada aba e nenhuma linha sem o aviso de técnica fora do mapa passa de 50 px; o botão Reprocessar aparece sem rolar para o lado; o título começa no mesmo x de Clientes em 1366; Entregue é verde e Pendente é âmbar nas duas abas; em 375 a tabela rola dentro do próprio cartão. Comando: `grep -hE 'label: "(Entregue|Pendente)", variant: "(default|secondary)"' src/features/integrations/components/IntegrationQueueTable.tsx src/features/integrations/components/OsWebhookQueueTable.tsx | wc -l` devolve hoje `4` e deve devolver `0`.
- Impacto: B · Esforço: M · Risco: B
- Depende de: E057, E068, E069, E072, E075
- Status: [x]

<a id="e095"></a>

### E095 — Subir a primeira linha da Auditoria e caber os filtros

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: A primeira linha da tabela começa a 429 px em 1366x768, só 4 de 28 eventos aparecem, e 4 dos 5 textos de exemplo dos filtros técnicos saem cortados.
- Usuário percebe: Mais eventos à vista logo ao abrir, e os filtros de uso raro só aparecem quando a pessoa pede.
- Evidência: `src/features/audit/pages/AuditLogPage.tsx:180` · `src/features/audit/pages/AuditLogPage.tsx:258` · `src/features/audit/components/AuditFilters.tsx:89` · `src/features/audit/components/AuditFilters.tsx:222` · `src/features/audit/components/AuditFilters.tsx:241` · `src/features/audit/hooks/use-audit-shortcuts.ts:58` (14 controles de filtro em 2 linhas; 5 campos técnicos com fonte de código e 3 larguras (160, 180 e 200 px))
- Mudança: 1) AuditLogPage, cabeçalho: subtítulo `text-muted-foreground` → `text-sm text-muted-foreground`; botões Alertas e Exportar CSV sem `size` → `size="sm"` (36 px), e o mesmo no botão Vistas de AuditSavedViewsMenu:225, que fica na mesma linha. O título de 30 px é da E048, não mexer aqui. 2) AuditLogPage:258 `p-4 space-y-4` → `p-4 space-y-3`. 3) AuditFilters: ficam à vista período, De, Até, Ação, Tabela, Usuário e Limpar; os 5 campos técnicos (ID do registro, Chave, Valor, IP, User agent) vão para `<Collapsible open={aberto} onOpenChange={setAberto}>` de `src/components/ui/collapsible.tsx`, que envolve a primeira linha e o conteúdo; o conteúdo vai em `<CollapsibleContent className="flex flex-wrap gap-2 pt-2">` e o gatilho fica no fim da primeira linha: `<CollapsibleTrigger asChild><Button id="audit-more-filters" type="button" variant="ghost" size="sm">Mais filtros <ChevronDown className="h-4 w-4" /></Button></CollapsibleTrigger>`. 4) `aberto` nasce true se algum dos 5 campos vier preenchido e um `useEffect` o liga quando um deles for preenchido (visão salva ou endereço); nada o fecha sozinho. 5) Os 5 campos: `h-9 w-[200px] font-mono text-xs`, `w-[160px]` e `w-[180px]` → `h-9 w-[220px]`; o tamanho do texto fica o do `Input` (14 px, 16 no celular), sem fonte de código. 6) use-audit-shortcuts.ts, tecla `/`: se o campo de ID não estiver na tela, clicar em `#audit-more-filters` e focar o campo em `requestAnimationFrame`. 7) e2e/audit-shortcuts.spec.ts, cenário 2: tirar a checagem do campo visível antes da tecla, apertar `/` com o grupo fechado e checar que o campo aparece com o foco; cenário 4: clicar em Mais filtros antes de focar o campo. O cenário 3 não muda.
- Arquivos: `src/features/audit/pages/AuditLogPage.tsx`, `src/features/audit/components/AuditFilters.tsx`, `src/features/audit/hooks/use-audit-shortcuts.ts`, `e2e/audit-shortcuts.spec.ts`, `src/features/audit/components/AuditSavedViewsMenu.tsx`
- Aceite: Em /audit a 1366x768, sem filtro: a primeira linha da tabela começa a 340 px ou menos e pelo menos 8 linhas aparecem; abrindo Mais filtros, os 5 textos de exemplo aparecem inteiros; a tecla / abre o grupo e põe o foco no campo de ID. Comando: `rg -o 'w-\[220px\]' src/features/audit/components/AuditFilters.tsx | wc -l` devolve hoje `0` e deve devolver `5`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E048, E075
- Status: [x]

<a id="e096"></a>

### E096 — Preencher o Comparador antes da escolha

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: Antes de escolher as versões a tela é um quadro tracejado com 351 px vazios abaixo em 1366 e 663 px em 1920; sem nenhum mockup salvo, aparecem 2 quadros vazios colados.
- Usuário percebe: A pessoa escolhe as versões clicando nas imagens, e quem ainda não tem mockup vê um só aviso com o próximo passo.
- Evidência: `src/features/mockup/pages/MockupCompare.tsx:160` · `src/features/mockup/pages/MockupCompare.tsx:165` · `src/features/mockup/pages/MockupCompare.tsx:180` · `src/features/mockup/pages/MockupCompare.tsx:194` · `src/features/mockup/pages/MockupCompare.tsx:219` (2 quadros vazios ao mesmo tempo sem mockups; 1 caixa vazia de cerca de 525x560 px com uma só versão escolhida)
- Mudança: 1) Recipiente `largo`: já feito em E068. 2) Linha do título `mb-6` → `mb-1`; subtítulo `-mt-3 mb-6` → `mb-6`. 3) Sem rascunhos: só o `EmptyState` da E070 em tamanho de página, ícone `LayoutTemplate`, título `Nenhum mockup salvo ainda`, texto `Salve uma versão no editor para comparar aqui.`, ação `Criar mockup` → `/mockup/new`; esconder os 2 seletores e o segundo quadro (`drafts.length === 0 ? null : ...`). 4) Com rascunhos e menos de 2 versões escolhidas: no lugar do quadro tracejado, título de seção `Escolha pelas imagens` e grade `grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4` com `drafts.filter((d) => d.id !== leftId && d.id !== rightId).slice(0, 12)`; se não sobrar nenhum, título e grade somem; cada item é `<button type="button" aria-label={`Comparar ${d.name}`}>` com `rounded-lg border border-border bg-card overflow-hidden text-left hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring`, imagem `aspect-video object-contain bg-muted` (sem imagem, ícone `LayoutTemplate`), nome em 14 px `truncate` com `title` e data dd/mm/aaaa em 12 px `text-muted-foreground`. O primeiro clique chama `setLeftId`, o segundo `setRightId` (`leftId ? setRightId(d.id) : setLeftId(d.id)`). 5) Com 1 versão escolhida, os 2 cartões da comparação aparecem acima dessa grade e o cartão sem versão troca `null` por `<div className="flex items-center justify-center py-16 text-sm text-muted-foreground">Escolha a versão {i === 0 ? "A" : "B"} no campo acima ou nas imagens abaixo</div>`. Com as 2 escolhidas, a grade some. Os seletores continuam funcionando como hoje. Apagar os imports que sobrarem. O bloco de carregamento é da E113, não mexer aqui.
- Arquivos: `src/features/mockup/pages/MockupCompare.tsx`
- Aceite: Em /mockup/compare a 1366x768: com 4 ou mais rascunhos, pelo menos 4 miniaturas antes da escolha; 2 cliques em imagens abrem a comparação; com 1 escolha, o cartão vazio mostra a instrução; sem rascunhos existe 1 só bloco vazio. Em 1920 título, seletores e grade começam na mesma coluna, com sobra igual dos 2 lados. Comando: `rg -o 'Escolha pelas imagens|Escolha a versão' src/features/mockup/pages/MockupCompare.tsx | wc -l` devolve hoje `0` e deve devolver `2`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E068, E070
- Status: [x]

<a id="e097"></a>

### E097 — Aproveitar a largura nos formulários de Prompts e Estilos

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: Os 2 formulários param em 672 px e deixam de 422 a 976 px vazios ao lado; em Estilos isso empurra a lista para 454 px e só 3 de 8 estilos aparecem inteiros.
- Usuário percebe: A lista de estilos aparece ao abrir a tela, e clicar em Editar leva direto ao formulário.
- Evidência: `src/features/magic-up/pages/MagicUpStyles.tsx:121` · `src/features/magic-up/pages/MagicUpPrompts.tsx:188` · `src/features/magic-up/pages/MagicUpStyles.tsx:183` · `src/features/magic-up/pages/MagicUpStyles.tsx:72` · `src/features/magic-up/pages/MagicUpStyles.tsx:81` · `src/features/magic-up/pages/MagicUpPrompts.tsx:110` (2 formulários com largura máxima de 672 px; ao editar o último prompt, o formulário abre 1072 px acima da área visível)
- Mudança: 1) Estilos, `<form>`: `p-4 space-y-3 max-w-2xl` → `p-4 space-y-3`, na largura da lista. 2) Estilos, linha do título do formulário: título à esquerda; à direita, na mesma linha, Cancelar (quando editando) e o botão de enviar, que sai do rodapé do formulário. 3) Estilos, campos numa linha só: `grid grid-cols-1 md:grid-cols-3 xl:grid-cols-[180px_180px_80px_1fr] gap-4` com Slug, Nome, Emoji e Prompt (Prompt com `md:col-span-3 xl:col-span-1`); rótulo e campo com `space-y-2`; Textarea `rows={3}` → `className={cn("resize-y", form.prompt ? "h-24" : "h-10 min-h-10")}`, com `cn` importado de `@/lib/utils`. 4) Prompts, `<form>`: tirar `max-w-2xl`; Título, Categoria e Tags numa linha `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[1fr_180px_1fr] gap-4`; o Prompt fica abaixo, na largura toda, com 3 linhas. 5) Nas 2 telas: `const formRef = useRef<HTMLFormElement>(null)` e `ref={formRef}` no `<form>`; no fim de `startEdit`, `requestAnimationFrame(() => { formRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); formRef.current?.querySelector<HTMLElement>("input:not([disabled]),textarea")?.focus({ preventScroll: true }); })`. 6) Estilos, `handleUpdate`: depois de `setEditing(null);` chamar `resetForm();`.
- Arquivos: `src/features/magic-up/pages/MagicUpStyles.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`
- Aceite: Em /magicup/styles a 1366x768 a lista começa a 320 px ou menos e 6 estilos aparecem inteiros; em 1366 e 1920 a borda direita do formulário é a mesma da grade nas 2 telas; Editar no último cartão deixa o formulário visível com o foco no primeiro campo liberado; depois de salvar a edição de um estilo, Slug, Nome e Prompt ficam vazios e Emoji volta ao valor inicial. Comando: `rg -o 'max-w-2xl' src/features/magic-up/pages/MagicUpStyles.tsx src/features/magic-up/pages/MagicUpPrompts.tsx | wc -l` devolve hoje `2` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E068
- Status: [x]

<a id="e098"></a>

### E098 — Compactar a fila de gerações

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: Cada geração ocupa a largura toda com conteúdo só à esquerda: 42,5% da área útil fica vazia em 1366 e 58,6% em 1920, e 2 das 5 situações não mostram horário.
- Usuário percebe: Cabem mais gerações na tela e dá para saber desde quando cada uma espera.
- Evidência: `src/features/magic-up/pages/MagicUpJobs.tsx:178` · `src/features/magic-up/pages/MagicUpJobs.tsx:180` · `src/features/magic-up/pages/MagicUpJobs.tsx:199` (1 lista de uma coluna; 2 de 5 situações (na fila e processando) sem horário)
- Mudança: 1) Lista: `space-y-3` → `grid grid-cols-1 xl:grid-cols-2 gap-4`. 2) Cartão: `rounded-xl border border-border bg-card p-3 flex gap-3` → `rounded-lg border border-border bg-card p-4 flex gap-4 min-w-0`. 3) Horário sempre visível: `{isFinal(job) && job.completed_at && (<span>...)}` → `<span className="text-xs text-muted-foreground">{isFinal(job) && job.completed_at ? format(new Date(job.completed_at), "dd/MM/yyyy HH:mm") : `Pedido em ${format(new Date(job.created_at), "dd/MM/yyyy HH:mm")}`}</span>`. A etiqueta de situação segue a da E072; botão Cancelar, filtros e ordem não mudam.
- Arquivos: `src/features/magic-up/pages/MagicUpJobs.tsx`
- Aceite: Em /magicup/jobs a 1366 e 1920 há 2 colunas de cartões e em 1920 o maior retângulo vazio fica abaixo de 30% da área útil; gerações na fila e processando mostram `Pedido em` com data e hora. Comando: `rg -o 'Pedido em' src/features/magic-up/pages/MagicUpJobs.tsx | wc -l` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E072
- Status: [x]

<a id="e099"></a>

### E099 — Ocupar a largura e tirar o gráfico inventado do Histórico de Vídeos

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: O gráfico Atividade desenha 7 barras com números fixos no código, iguais com 0 ou 12 vídeos; a página para em 1152 px e o primeiro vídeo só aparece a 396 px.
- Usuário percebe: O gráfico mostra o que aconteceu de verdade na semana, e os vídeos aparecem logo ao abrir.
- Evidência: `src/features/video/pages/VideoHistory.tsx:80` · `src/features/video/pages/VideoHistory.tsx:59` · `src/features/video/pages/VideoHistory.tsx:78` · `src/features/video/pages/VideoHistory.tsx:55` · `src/features/video/pages/VideoHistory.tsx:97` · `src/features/video/pages/VideoHistory.tsx:154` (1 gráfico com 7 valores fixos; 1 rosca de até 4 fatias sem legenda; 552 px vazios à direita em 1920)
- Mudança: 1) Recipiente `largo`: já feito em E068. 2) A busca sai da linha própria (`flex gap-3 mb-6`) e vai para `actions` do `PageHeader`, à direita do título, com `w-full sm:w-72`; subtítulo sem `mb-6`. 3) Faixa de números `gap-4 mb-6` → `gap-4 mb-4`; os 3 blocos em uma linha só, com `px-3 py-2`: total em `StatCard` com `inline`, da E069 (`Total de vídeos`); os outros 2 em `flex items-center gap-4`, rótulo à esquerda e gráfico à direita com `h-10` no lugar de `h-[80px]`. 4) Atividade → título `Últimos 7 dias` com contagem real: `const dias = Array.from({ length: 7 }, (_, i) => { const d = subDays(new Date(), 6 - i); return { rotulo: format(d, "dd/MM"), n: videos.filter((v) => isSameDay(new Date(v.created_at), d)).length }; }); const max = Math.max(1, ...dias.map((d) => d.n));`; barra com altura `${Math.max(4, (d.n / max) * 100)}%`, `bg-primary/40` e `title={`${d.rotulo}: ${d.n}`}`; com `videos.length === 0`, texto `Sem dados`. Apagar o comentário `Simple dummy bar chart`. 5) Por Formato: rosca 40x40 (`innerRadius={10} outerRadius={18}`), a 4ª cor já feita em E037 (`CHART_COLORS`), e ao lado `<ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">` com bolinha `h-2 w-2 rounded-full` na cor, nome e quantidade de cada formato. 6) Grade: `xl:grid-cols-4 gap-4` → `xl:grid-cols-4 2xl:grid-cols-5 gap-4`.
- Arquivos: `src/features/video/pages/VideoHistory.tsx`
- Aceite: Em /video/history a 1366x768 o primeiro vídeo começa a 300 px ou menos; em 1920 as margens esquerda e direita são iguais; com 0 vídeos o cartão da semana mostra Sem dados e com 1 vídeo de hoje só a última barra cresce; cada fatia tem nome e quantidade visíveis. Comando: `rg -o '\[30, 45, 25, 60, 40, 55, 35\]' src/features/video/pages/VideoHistory.tsx | wc -l` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E037, E068, E069
- Status: [x]

<a id="e100"></a>

### E100 — Abrir o Character Studio com um personagem e convidar só quando a lista está vazia

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: Com 6 personagens cadastrados, 806 px da tela mostram Criar Primeiro Personagem; com 1 item o contador diz 1 personagens e os avatares medem 30 e 48 px, acima do nome.
- Usuário percebe: A tela já abre com um personagem pronto para usar, e o convite para criar só aparece para quem não tem nenhum.
- Evidência: `src/features/video/pages/CharacterStudio.tsx:98` · `src/features/video/pages/CharacterStudio.tsx:435` · `src/features/video/pages/CharacterStudio.tsx:429` · `src/features/video/pages/CharacterStudio.tsx:205` · `src/features/video/pages/CharacterStudio.tsx:323` · `src/features/video/pages/CharacterStudio.tsx:242` (1 convite errado com 1 ou mais personagens; 6 avatares de 30 px na lista e 1 de 48 px no detalhe)
- Mudança: 1) Logo depois de `filteredChars`, criar `const atual = isCreating ? null : (characters.find((c) => c.id === selectedChar?.id) ?? filteredChars[0] ?? null);` e usar `atual` no lugar de `selectedChar` no painel da direita (linhas 313 a 415) e no destaque da lista (linha 239, `atual?.id === char.id`). O clique na lista e `deleteChar` continuam com `setSelectedChar`. 2) O bloco do convite só aparece quando `characters.length === 0`; o título repetido `Character Studio` vira `Nenhum personagem ainda` e o botão fica como está. Ordem dos blocos do painel, dentro do mesmo `AnimatePresence`: criando → formulário; `atual` → detalhe; `characters.length === 0` → convite; senão `<p key="sem-resultado" className="m-auto text-sm text-muted-foreground">Nenhum personagem com esse nome.</p>`. 3) Contador: `{characters.length} personagens` → `{characters.length} {characters.length === 1 ? "personagem" : "personagens"}`. 4) Avatar da lista `text-3xl` → `text-2xl leading-none`; avatar do detalhe `w-20 h-20 ... text-5xl` → `w-16 h-16 ... text-2xl` (24 px é o teto em tela de trabalho).
- Arquivos: `src/features/video/pages/CharacterStudio.tsx`
- Aceite: Em /video/characters a 1366x768 com 6 personagens, o primeiro já aparece no painel e marcado na lista; com 0, aparece Criar Primeiro Personagem; com 1, o contador diz 1 personagem; nenhum texto passa de 24 px. Comando: `rg -o 'text-(3xl|4xl|5xl)' src/features/video/pages/CharacterStudio.tsx | wc -l` devolve hoje `2` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e101"></a>

### E101 — Mostrar na Biblioteca só os filtros ligados de fato

- Onda: 6 Demais telas
- Tipo: Correção
- Problema: Ao abrir a Biblioteca limpa, o filtro de tamanho já aparece ligado com a etiqueta custom, o seletor ao lado fica sem texto e o endereço ganha ?sizeUnit=MB.
- Usuário percebe: Só aparece como ligado o filtro que a pessoa ligou, e o item atual fica em destaque sem esconder o próprio texto.
- Evidência: `src/features/dam/hooks/use-dam-filters.ts:175` · `src/features/dam/components/DamLibraryHeader.tsx:144` · `src/features/dam/components/SizeRangeFilter.tsx:136` · `src/features/audit/pages/AuditEventDetailPage.tsx:309` · `src/features/dam/components/AssetPicker.tsx:343` · `src/features/dam/components/version-history/VersionTimeline.tsx:155` (1 filtro ligado sem ninguém ligar em toda abertura; 4 itens atuais ou selecionados com fundo rosa em 4 arquivos (contraste de 1,29:1 no pior caso))
- Mudança: 1) use-dam-filters.ts:175 `if (minUrl >= 0 || maxUrl >= 0) {` → `if (params.get("sizeMin") || params.get("sizeMax")) {`. 2) Na leitura do valor guardado (mesmo arquivo, `JSON.parse(customLs)`), aceitar só se `minBytes` ou `maxBytes` não for nulo; senão `customSize = null`. Isso limpa o valor errado que o defeito já gravou nos navegadores. 3) DamLibraryHeader, depois do `SIZE_RANGE_OPTIONS.map`: `{state.customSize && <SelectItem value="custom">Personalizado</SelectItem>}`. 4) SizeRangeFilter: apagar a `<Badge>` com `custom` e o import de Badge que sobrar; o botão mostra só a faixa. 5) Item atual ou selecionado: `bg-accent/50` → `bg-primary/10` em AuditEventDetailPage:309, VersionTimeline:155 e AssetVersionHistory:236; `isSelected && "bg-accent"` → `isSelected && "bg-primary/10"` em AssetPicker:343. 6) Fundo ao passar o mouse nessas 4 listas: `hover:bg-accent` → `hover:bg-muted`. 7) Acrescentar em use-dam-filters.test.tsx um caso: abrir `/dam` sem parâmetros dá `customSize` nulo e endereço sem `sizeUnit`.
- Arquivos: `src/features/dam/hooks/use-dam-filters.ts`, `src/features/dam/hooks/__tests__/use-dam-filters.test.tsx`, `src/features/dam/components/DamLibraryHeader.tsx`, `src/features/dam/components/SizeRangeFilter.tsx`, `src/features/audit/pages/AuditEventDetailPage.tsx`, `src/features/dam/components/AssetPicker.tsx`, `src/features/dam/components/version-history/VersionTimeline.tsx`, `src/features/dam/components/AssetVersionHistory.tsx`
- Aceite: Em /dam sem filtro: o seletor mostra Qualquer tamanho, o botão mostra Personalizado… em contorno e o endereço continua /dam. Com 1 a 5 MB aplicado, o seletor lê Personalizado e o botão lê a faixa. Em /audit/event/:id a palavra atual e o identificador têm contraste de 4,5:1 ou mais nos 2 temas. Comando: `rg -o 'bg-accent/50|isSelected && "bg-accent"' src/features | wc -l` devolve hoje `4` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E030, E032
- Status: [x]

<a id="e102"></a>

### E102 — Trazer Baixar para o alto do detalhe do arquivo

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: No detalhe do arquivo, Baixar começa a 926 px numa janela de 768 px, depois de 1074 px de conteúdo, e a estrela de favorito fica 8x5 px por cima do X de fechar.
- Usuário percebe: Quem abre um arquivo para baixar encontra o botão na hora, sem rolar, e não favorita sem querer ao fechar.
- Evidência: `src/features/dam/components/AssetDetailDrawer.tsx:248` · `src/features/dam/components/AssetDetailDrawer.tsx:259` · `src/features/dam/components/AssetDetailDrawer.tsx:114` · `src/features/dam/components/AssetDetailDrawer.tsx:81` · `src/features/dam/components/AssetDetailDrawer.tsx:89` (7 ações no fim da gaveta, todas com o mesmo peso; 1 sobreposição entre favoritar e fechar)
- Mudança: 1) Logo abaixo da imagem e antes da grade de dados, nova linha `<div className="flex flex-wrap gap-2">` com Baixar em `<Button size="sm" asChild>` (botão principal, só se `url`) e `Abrir na pré-visualização` em `<Button variant="outline" size="sm" asChild>` (texto de hoje: `Abrir no Preview`, mesma condição `!isOnPreviewPage`). A linha aparece também para arquivo que não é imagem e só é desenhada quando há `url` ou `!isOnPreviewPage`. 2) Tirar esses 2 botões do bloco do fim; Copiar URL, Adicionar à coleção, Nova versão, Arquivar ou Restaurar e Excluir continuam lá, na mesma ordem. 3) Imagem: `max-h-96` → `max-h-72` nas 2 ocorrências (linhas 114 e 115). 4) `SheetTitle`: `truncate flex items-center gap-2` → `flex items-center gap-2 pr-10`, e o nome mantém `truncate` com `title={asset.name}`. 5) Botão de favorito: `h-7 w-7` → `h-8 w-8`.
- Arquivos: `src/features/dam/components/AssetDetailDrawer.tsx`
- Aceite: Em /dam a 1366x768, ao abrir um arquivo, Baixar fica inteiro acima de 768 px sem rolar e é o único botão cheio da gaveta além de Excluir; a distância entre a estrela e o X é de 8 px ou mais. Comando: `rg -o 'Abrir na pré-visualização' src/features/dam/components/AssetDetailDrawer.tsx | wc -l` devolve hoje `0` e deve devolver `1`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e103"></a>

### E103 — Equilibrar as colunas do histórico da marca

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: A tela abre sem versão escolhida: a lista ocupa 60% da altura da janela mesmo com 1 item e a direita mostra só um aviso, com 46,5% da área útil vazia em 1366 e 52,9% em 1920.
- Usuário percebe: A versão mais recente já aparece aberta, e comparar versões funciona também pelo teclado.
- Evidência: `src/features/dam/pages/BrandHistoryPage.tsx:71` · `src/features/dam/pages/BrandHistoryPage.tsx:151` · `src/features/dam/pages/BrandHistoryPage.tsx:154` · `src/features/dam/pages/BrandHistoryPage.tsx:161` · `src/features/dam/pages/BrandHistoryPage.tsx:193` · `src/features/dam/pages/BrandHistoryPage.tsx:214` (1 tela; caixa de 461 px quase vazia com 1 versão; 1 botão dentro de outro em cada linha da lista)
- Mudança: 1) `history.find((r) => r.id === selected) ?? null` → `history.find((r) => r.id === selected) ?? history[0] ?? null`, (a lista já vem da mais nova para a mais antiga), e o destaque da lista usa `r.id === selectedRow?.id`. O bloco Selecione uma versão para ver os detalhes sai, porque só sobra o caso sem versões. 2) `<ScrollArea className="h-[60vh]">` → `<div className="max-h-[60vh] overflow-y-auto">`; tirar o import de ScrollArea. 3) Sem versões, a lista e o painel dão lugar a `<Card className="p-6 text-center text-sm text-muted-foreground">Nenhuma versão ainda. Cada vez que o guia for salvo, uma versão aparece aqui.</Card>` na largura das 3 colunas. 4) Linha da lista: de `<button>` com botão dentro para `<div className="flex items-center gap-2 rounded-lg border p-3 ...">` (mesmas cores de estado) com `<button type="button" className="flex-1 min-w-0 text-left" onClick={() => setSelected(r.id)} aria-current={isSel}>` e, ao lado, `<Button variant="outline" size="xs" className="shrink-0" onClick={() => setCompareTo(isCmp ? null : r.id)}>`; o `stopPropagation` deixa de ser preciso. 5) Rótulos: `comparar` → `Comparar`; `remover base` → `Tirar da comparação`. 6) Fundo ao passar o mouse `hover:bg-accent` → `hover:bg-muted`.
- Arquivos: `src/features/dam/pages/BrandHistoryPage.tsx`
- Aceite: Em /clients/:id/brand/history a 1366x768, ao abrir, o painel da direita mostra a versão mais recente e o maior vazio fica abaixo de 25%; com 1 versão a caixa da lista tem a altura do item; nenhum botão fica dentro de outro (`document.querySelectorAll('button button').length` = 0) e Comparar mede 32 px. Comando: `rg -o 'ScrollArea' src/features/dam/pages/BrandHistoryPage.tsx | wc -l` devolve hoje `3` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E059
- Status: [x]

<a id="e104"></a>

### E104 — Trazer as ações da Lixeira para junto da seleção

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: Sem nada marcado, o cabeçalho da Lixeira mostra 3 botões desligados e um contador quebrado em 2 linhas; em 24 de 24 cartões a caixa de seleção cobre o começo do tipo do arquivo.
- Usuário percebe: As ações aparecem só quando há arquivo marcado, ao lado da seleção, e o tipo de cada arquivo volta a ser legível.
- Evidência: `src/features/dam/pages/DamTrashPage.tsx:92` · `src/features/dam/pages/DamTrashPage.tsx:103` · `src/features/dam/pages/DamTrashPage.tsx:159` · `src/features/dam/pages/DamTrashPage.tsx:175` · `src/features/dam/components/AssetCard.tsx:41` (3 botões desligados na abertura; 24 de 24 cartões com a caixa sobre a etiqueta; linha de 1105 px em tela de 375)
- Mudança: 1) Cabeçalho: `flex items-center justify-between gap-4` → `flex flex-wrap items-center justify-between gap-4`, só com título, texto e contador. Contador: `{total} arquivado(s)` → `<Badge variant="secondary" className="whitespace-nowrap">{total} {total === 1 ? "arquivo" : "arquivos"}</Badge>`. 2) Linha Selecionar página: `flex items-center gap-2` → `flex flex-wrap items-center gap-2 min-h-9`; com `hasSelection`, mostrar nela, à direita (`ml-auto flex flex-wrap gap-2`), Limpar seleção, Restaurar selecionados e Excluir definitivamente, na ordem de hoje e com `size="sm"`; sem seleção, nenhum dos 3 é desenhado. Trocar `disabled={!hasSelection || !canDelete || ...}` por `disabled={!canDelete || ...}` nos 2 últimos e tirar `disabled={!hasSelection}` de Limpar seleção. 3) AssetCard: nova prop opcional `badgeClassName?: string` e `className={cn("absolute top-2 left-2 capitalize", badgeClassName)}`; a Lixeira passa `badgeClassName={canDelete ? "left-9" : undefined}`. As outras telas não mudam. 4) Caixa: `absolute top-2 left-2 z-10 bg-background/80` (`z-base` desde a E040) → `absolute top-2 left-2 z-base h-5 w-5 bg-background`.
- Arquivos: `src/features/dam/pages/DamTrashPage.tsx`, `src/features/dam/components/AssetCard.tsx`
- Aceite: Em /dam/trash a 1366: sem seleção não existe botão desligado de ação e o contador fica em 1 linha; com 1 marcado, os 3 botões aparecem na linha da seleção; entre a caixa e a etiqueta há 4 px ou mais em todos os cartões. Em 375 px não há rolagem lateral. Comando: `rg -o 'arquivado\(s\)|disabled=\{!hasSelection' src/features/dam/pages/DamTrashPage.tsx | wc -l` devolve hoje `4` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E040
- Status: [x]

<a id="e105"></a>

### E105 — Mostrar nome e regras inteiros no manual público da marca

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: No celular o cliente vê Banco Horizonte como Banco H..., lê regras cortadas em 260 px e encontra 13 selos de 7 e 9 px com códigos como FAIL ao lado das próprias cores.
- Usuário percebe: O cliente lê o próprio nome e as regras por inteiro e entende o que cada cor aceita, sem código que parece erro.
- Evidência: `src/features/dam/components/BrandPreviewCard.tsx:60` · `src/features/dam/components/BrandPreviewCard.tsx:46` · `src/features/dam/components/BrandPreviewCard.tsx:204` · `src/features/dam/components/RuleChips.tsx:65` · `src/features/dam/pages/BrandSharePublicPage.tsx:152` · `src/features/dam/pages/BrandGuidelinesPage.tsx:197` (1 nome cortado (105 px a menos em 375), 1 de 4 regras cortada em 375, 1366 e 1920, 13 selos de 7 e 9 px na página pública e 1 por cor no guia interno)
- Mudança: 1) BrandPreviewCard, nome: `text-3xl font-bold truncate` → `text-2xl font-bold break-words` em todas as larguras (24 px é o teto da página do cliente); faixa `p-8 flex items-center gap-6` → `p-4 sm:p-8 flex items-center gap-4 sm:gap-6`; inicial do logo `text-3xl` → `text-2xl`. 2) BrandPreviewCard, bolinhas de cor: apagar o `<span aria-hidden>` das linhas 87 a 101; no `aria-label`, deixar só `Copiar cor ${c.name || c.hex.toUpperCase()}`. 3) BrandPreviewCard, paleta: os 2 `<Badge>` por cor (`·W` e `·B`) → `<span className="text-xs text-muted-foreground shrink-0">Texto {w.ratioWhite >= w.ratioBlack ? "branco" : "preto"}</span>`; título `Paleta completa · contraste WCAG` → `Paleta completa`; apagar `levelVariant` e os imports de Badge e WcagLevel que sobrarem. 4) BrandPreviewCard, amostras Primária e Secundária: `<button type="button">` → `<span className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium">` com o mesmo `style`. 5) RuleChips: `max-w-[260px] truncate` → `min-w-0 break-words whitespace-normal`; na etiqueta, `items-start max-w-full`. 6) BrandSharePublicPage:152: `flex items-center gap-2 mb-1` → `flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2 mb-1`, e `whitespace-nowrap` no h1. 7) BrandGuidelinesPage, lista de cores: tirar o selo de 9 px da linha dos campos e pôr embaixo dela, dentro do mesmo Tooltip, `<p className="flex items-center gap-1 pl-12 text-xs text-muted-foreground">` com ícone Check ou X de 16 px e o texto `Texto branco: lê bem` (contraste de 4,5:1 ou mais) ou `Texto branco: não lê`; com código de cor inválido, `Cor inválida`. Cada cor passa a ser `<div key={i} className="space-y-1">` com a linha dos campos e esse texto. Apagar `const variant` (linhas 146 e 147) e o import de Badge, se sobrar.
- Arquivos: `src/features/dam/components/BrandPreviewCard.tsx`, `src/features/dam/components/RuleChips.tsx`, `src/features/dam/pages/BrandSharePublicPage.tsx`, `src/features/dam/pages/BrandGuidelinesPage.tsx`
- Aceite: Em /brand/public/:token a 375, 1366 e 1920: nome do cliente e todas as regras inteiros; Manual de Marca em 1 linha a 375; nenhum texto visível com AAA, FAIL ou WCAG; a tecla Tab não para em Primária nem em Secundária. No guia interno, nenhum texto de contraste menor que 12 px. Comando: `rg -o '·W|·B|FAIL|WCAG|max-w-.260px. truncate|text-3xl font-bold truncate' src/features/dam/components/BrandPreviewCard.tsx src/features/dam/components/RuleChips.tsx | wc -l` devolve hoje `6` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e106"></a>

### E106 — Desenhar tabelas e código na Documentação

- Onda: 6 Demais telas
- Tipo: Correção
- Problema: As 40 linhas de tabela da Documentação aparecem como texto corrido cheio de barras, todo código vem entre crases e a tela tem 2 títulos principais (18 e 36 px) e 2 barras de rolagem.
- Usuário percebe: A documentação fica legível, com um título só e uma única rolagem.
- Evidência: `src/pages/ArchitectureDocs.tsx:26` · `src/pages/ArchitectureDocs.tsx:12` · `src/pages/ArchitectureDocs.tsx:19` · `src/pages/ArchitectureDocs.tsx:25` · `ARCHITECTURE.md:7` · `src/features/dam/pages/BrandGuidelinesPage.tsx:496` (40 linhas de tabela em 4 tabelas; 2 h1; 2 rolagens; 2 telas com receita própria para o mesmo recipiente de leitura)
- Mudança: 1) ARCHITECTURE.md: reescrever as 4 tabelas como listas, um item por linha da tabela e nenhum dado perdido: `- **Front-end:** React 18, TypeScript 5.8 e Vite 8`; nas de mais de 2 colunas, `- **Catálogo** (`src/features/catalog`): Produtos, categorias...`. Sem instalar biblioteca. 2) ArchitectureDocs: o recipiente `leitura` e o título ficam os da E068 (`PageHeader`, com o nome que está no menu, `Documentação`); tirar o botão Voltar, `ScrollArea` e `h-screen`, se ainda houver, para sobrar só a rolagem da área principal; o `#` do Markdown deixa de ser desenhado, `components={{ h1: () => null }}`, para não repetir o título. 3) Classes do `<article>`: manter as de hoje e acrescentar `prose-code:before:content-none prose-code:after:content-none prose-headings:font-semibold prose-h2:text-lg prose-h3:text-base prose-p:max-w-prose prose-li:max-w-prose`. Apagar os imports que sobrarem. 4) Guia da marca: recipiente `leitura` já feito em E068; só conferir que começa na mesma coluna da Documentação.
- Arquivos: `ARCHITECTURE.md`, `src/pages/ArchitectureDocs.tsx`
- Aceite: Em /docs a 1366 e 1920: nenhum caractere | nem crase visível nos textos, `document.querySelectorAll('h1').length` = 1 com 24 px, nenhum texto acima de 24 px e uma só barra de rolagem. O título de /docs e o do guia da marca começam na mesma coluna. Nenhuma linha de parágrafo passa de 75 caracteres. Comando: `grep -c '^|' ARCHITECTURE.md` devolve hoje `40` e deve devolver `0`.
- Impacto: B · Esforço: M · Risco: B
- Depende de: E068
- Status: [x]

<a id="e107"></a>

### E107 — Caber o login em 1366×768 e dar forma de caixa à opção Lembrar

- Onda: 6 Demais telas
- Tipo: Ajuste
- Problema: A página de login mede 802 px numa janela de 768, a caixa Lembrar neste dispositivo sai redonda (canto de 8 px em 16) e o selo de segurança aparece 2 vezes.
- Usuário percebe: O login cabe na tela sem rolar, e a opção de marcar parece uma caixa em todo o sistema.
- Evidência: `src/pages/Auth.tsx:148` · `src/components/ui/checkbox.tsx:14` · `src/pages/Auth.tsx:383` · `src/components/AuthLeftPanel.tsx:102` · `src/components/AuthLeftPanel.tsx:82` · `src/pages/Auth.tsx:273` (34 px de rolagem em 1366x768 e 18 px em 375x812; caixa usada em todo o sistema; 3 cartões com efeito de clique sem ação)
- Mudança: 1) Auth, formulário: `space-y-5` → `space-y-4`; os 2 campos e os 3 botões `h-12` → `h-11` (44 px, tamanho `lg` da vitrine); `mt-6` do separador e do grupo de login social → `mt-4`. O `mt-*` dos rodapés não tem efeito (o `space-y-8` do bloco manda) e fica como está. 2) Auth, botão de enviar: apagar `<Sparkles ...>` e o import que sobrar; fica só Entrar ou Enviar link. 3) checkbox.tsx: canto de 4 px já feito em E038 (`rounded-sm` passou a 4 px); só conferir. 4) AuthLeftPanel: apagar o bloco Conexão segura (linhas 91 a 103) e o import de Shield; o do formulário fica; no bloco do título grande (linha 62) acrescentar `my-auto`, para ele continuar no meio da altura. 5) AuthLeftPanel, 3 cartões: apagar `hover:border-primary/30 transition-colors group` e `group-hover:bg-primary/20 transition-colors`; o respiro continua `p-4`.
- Arquivos: `src/pages/Auth.tsx`, `src/components/AuthLeftPanel.tsx`
- Aceite: Em /auth a 1366x768 `document.documentElement.scrollHeight` é 768 ou menos, e a 375x812 é 812 ou menos; o canto calculado da caixa é 4 px; o selo de segurança aparece 1 vez e o título do painel esquerdo continua no meio da altura; passar o mouse não muda os 3 cartões; Entrar não tem ícone. Comando: `rg -o 'Dados criptografados' src/pages/Auth.tsx src/components/AuthLeftPanel.tsx | wc -l` devolve hoje `2` e deve devolver `1`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E038
- Status: [x]

## Onda 7 — Estados e retorno

<a id="e108"></a>

### E108 — Mostrar erro com Tentar novamente nas telas de OS

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Com o servidor fora, a lista diz que nenhuma ordem foi criada, o painel mostra zeros e Nenhuma entrega atrasada, e uma OS existente abre como formulário em branco com Salvar ligado.
- Usuário percebe: Ninguém recria, duplica ou sobrescreve uma OS por causa de uma falha de conexão: a tela avisa e deixa tentar de novo.
- Evidência: `src/features/service-orders/hooks/use-service-orders.ts:178` · `src/features/service-orders/pages/ServiceOrderList.tsx:464` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:343` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:77` · `src/features/service-orders/pages/ServiceOrder.tsx:62` · `src/features/service-orders/pages/ServiceOrder.tsx:66` (0 mensagens de erro nas 3 telas de OS; 12 de 12 listas do sistema testadas sem servidor dizem que não há dados)
- Mudança: 1) Criar `src/components/ErrorState.tsx`, `export default`, props `title: string; description?: string; onRetry?: () => void; retrying?: boolean; size?: "page" | "card"; retrySize?: "sm" | "lg"` (padrões: `Verifique sua conexão e tente novamente.`, `card`, `sm`). Desenho: `<div role="alert">` centralizado, `py-16` em page e `py-8` em card; círculo de 48 px `rounded-full bg-destructive/10` com `AlertCircle` de 24 px `text-destructive`; título em `<h2>` de 16 px peso 600; texto de 14 px `text-muted-foreground max-w-md`; com `onRetry`, `<Button variant="outline" size={retrySize} disabled={retrying}>Tentar novamente</Button>`. Criar o teste `src/components/__tests__/ErrorState.test.tsx` (papel de alerta, clique chama `onRetry`, sem `onRetry` não há botão). 2) use-service-orders.ts: ler `isError, refetch, isFetching` da consulta e devolver os três. 3) Regra de uso em todas as telas das E108 a E112: o erro vem antes do vazio e só quando não há dado guardado para mostrar (`isError && lista.length === 0`). Em App.tsx:86, `new QueryClient({ defaultOptions: { queries: { networkMode: "always", refetchOnReconnect: true } } })`: sem isso, com o navegador sem internet a consulta fica parada, sem erro, e a tela volta a dizer que está vazia. 4) ServiceOrderList: nesse caso, no lugar da lista, `<ErrorState size="page" title="Não foi possível carregar as ordens de serviço" onRetry={() => void refetch()} retrying={isFetching} />`; o contador vira `Total indisponível`; Exportar PDF continua desligado. Com `isLoading` (também depois de clicar em Tentar novamente), no lugar do vazio fica `<div className="min-h-64" aria-busy="true" />`; os blocos de espera entram na E113. 5) ServiceOrderDashboard: `isLoading` → 4 `<Skeleton className="h-32 rounded-lg" />` na grade dos números e 2 `<Skeleton className="h-72 rounded-lg" />` na dos gráficos, sem número no subtítulo; erro → só o cabeçalho e `ErrorState` de página com `Não foi possível carregar o painel de OS`. Zeros e ✓ só depois de os dados chegarem. 6) ServiceOrder: criar `const abertaRef = useRef<string | null>(null)`, que recebe `existingOrder.id` no efeito que preenche o formulário e `newOrder.id` em `handleSave`, antes do `navigate`; `const semOrdem = !!editId && !existingOrder && abertaRef.current !== editId`. Assim a OS recém-salva não pisca como não encontrada enquanto a lista se atualiza. Com `semOrdem`: antes do `return` final (depois de todos os hooks), devolver o cabeçalho simples com Voltar e o título Ordem de Serviço e, abaixo, em `w-full max-w-4xl mx-auto p-4 md:p-6 space-y-6`: `isLoading || isFetching` → 3 `<Skeleton className="h-48 rounded-lg" />`; erro → `ErrorState` `Não foi possível abrir a OS`; carregou e não achou → `EmptyState` `OS não encontrada`, `Ela pode ter sido excluída.`, ação `Ver ordens de serviço` → `/mockup/service-orders`. Nesses casos ServiceOrderTopBar não é desenhada e, no `handleKeyDown`, Ctrl+S e Ctrl+P só chamam `preventDefault`. OS nova (sem `edit`) continua igual.
- Arquivos: `src/components/ErrorState.tsx`, `src/components/__tests__/ErrorState.test.tsx`, `src/features/service-orders/hooks/use-service-orders.ts`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/App.tsx`
- Aceite: Com a tabela de OS respondendo 500: /mockup/service-orders e o painel de OS mostram a mensagem e Tentar novamente, que refaz a busca, sem texto de vazio, 0 nem ✓; /mockup/service-order?edit=<id> não mostra campo editável nem Salvar, e Ctrl+S não grava. Com um id inexistente aparece OS não encontrada. Salvar uma OS nova continua mostrando o formulário, sem passar por essa mensagem. Com o navegador sem internet aparece o mesmo erro. Comando: `rg -l '<ErrorState' src/features/service-orders --glob '!**/*.test.*' | wc -l` devolve hoje `0` e deve devolver `3`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E070
- Status: [x]

<a id="e109"></a>

### E109 — Mostrar erro e busca sem resultado em Dashboard, Clientes e Catálogo

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Com o servidor fora, o Dashboard mostra tudo zerado e as telas de Clientes e Catálogo dizem que não há cadastro; uma busca sem resultado mostra a mesma frase de cadastro vazio.
- Usuário percebe: A pessoa sabe se a conexão caiu, se a busca não achou ou se ainda não há cadastro, e tem um botão para cada caso.
- Evidência: `src/pages/Dashboard.tsx:54` · `src/features/clients/pages/ClientsPage.tsx:236` · `src/features/clients/hooks/use-clients.ts:82` · `src/features/catalog/components/CatalogProductGrid.tsx:53` · `src/features/catalog/hooks/use-catalog.ts:225` · `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:60` (4 telas; 3 consultas do Dashboard sem erro tratado; 2 telas com a mesma frase para busca e cadastro vazio; 1 mensagem única para qualquer falha das análises)
- Mudança: Usar o `ErrorState` da E108. 1) Hooks: devolver também `isError` e `refetch` em use-clients.ts, use-catalog.ts (`isError: productsQuery.isError`, `refetch: productsQuery.refetch`), use-mockup-drafts.ts e use-magicup-history.ts (este também `isLoading`). 2) Dashboard: se OS, rascunhos ou imagens falharem, `<ErrorState title="Alguns dados não carregaram" onRetry={...} />` dentro de um card acima dos indicadores, refazendo só as consultas com erro; o cartão de número (`StatCard`; depois da E069 ele fica em `src/components/StatCard.tsx`) e `WidgetProps.stats` aceitam `value: number | null`; nulo mostra `—` sem animação, sem o texto de apoio e sem a linha do gráfico; os números da consulta que falhou, ou que está sendo refeita sem dado, recebem nulo. `WidgetProps` ganha `hasError?: boolean`, opcional por causa do teste que já existe: com erro e sem atividade, o gráfico semanal mostra `Não foi possível carregar a atividade.` no lugar de `Crie mockups, ordens ou imagens...`; com erro e sem projetos, o bloco Projetos recentes mostra `Não foi possível carregar os projetos.` no lugar do convite. 3) Clientes: erro sem dados → título do card `Clientes` e `ErrorState` `Não foi possível carregar os clientes`; busca preenchida e 0 resultados → `EmptyState` com `size="compact"` `Nenhum cliente encontrado para “{search}”` com botão `Limpar filtros` (`onAction={() => setSearch("")}`); sem busca e sem dados → `Nenhum cliente cadastrado` com o botão de novo cliente se `canEdit`. 4) Catálogo: CatalogProductGrid recebe `isError`, `onRetry`, `search`, `hasFilter` e `onClearFilters`; CatalogPage passa `hasFilter={!!search.trim() || catFilter !== "all"}`. Erro sem dados → `ErrorState` `Não foi possível carregar os produtos`; `hasFilter` e 0 itens → `Nenhum produto encontrado` citando o termo quando houver, com `Limpar filtros` (zera busca e categoria), sem Cadastrar primeiro produto; sem filtro → texto de hoje. Com erro, o subtítulo não mostra `0 produtos`. 5) Análises: o `<header>` com h1 aparece também no erro; abaixo, card com `ErrorState` `Não foi possível carregar as análises` e o texto `Se o problema continuar, confirme com o dono da organização se você é administrador.`, com `refetch` de `useAnalytics`.
- Arquivos: `src/pages/Dashboard.tsx`, `src/features/dashboard/components/StatCard.tsx`, `src/features/dashboard/components/DashboardWidgets.tsx`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/clients/hooks/use-clients.ts`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/catalog/hooks/use-catalog.ts`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`, `src/features/mockup/hooks/use-mockup-drafts.ts`, `src/features/magic-up/hooks/use-magicup-history.ts`
- Aceite: Com o servidor em 500, /, /clients, /catalog e a tela de análises mostram mensagem e Tentar novamente, sem nenhum 0 nem convite para criar o primeiro. Com o servidor normal, buscar zzzz em Clientes e no Catálogo cita zzzz e oferece Limpar filtros, que traz a lista de volta. Comando: `rg -l '<ErrorState' src/pages/Dashboard.tsx src/features/clients src/features/catalog src/features/dashboard --glob '!**/*.test.*' | wc -l` devolve hoje `0` e deve devolver `4`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E070, E108
- Status: [x]

<a id="e110"></a>

### E110 — Mostrar erro com Tentar novamente nas telas de mockup

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Quando a busca falha, as 4 telas de rascunhos dizem que não há nada, o passo de produto não tem botão, e o cliente final é mandado pedir link novo ou parar no login interno, com o link ainda válido.
- Usuário percebe: O vendedor não acha que perdeu os mockups, e o cliente consegue tentar de novo sem pedir outro link.
- Evidência: `src/features/mockup/hooks/use-mockup-drafts.ts:48` · `src/features/mockup/pages/MockupDrafts.tsx:141` · `src/features/mockup/components/MockupProductStep.tsx:66` · `src/features/mockup/pages/ClientApprovalPage.tsx:224` · `src/features/mockup/pages/ClientApprovalPage.tsx:251` · `src/features/dam/pages/BrandSharePublicPage.tsx:109` (0 de 4 telas de rascunhos tratam erro; 1 passo do Studio sem botão e 1 consulta de produtos que nunca avisa a falha; 2 páginas do cliente com 5 estados de falha; 2 botões que levam ao login interno)
- Mudança: Usar o `ErrorState` da E108. 1) use-mockup-drafts.ts: `isError` e `refetch` já feitos em E109. 2) MockupDrafts, MockupTemplates, MockupHistory e MockupCompare: antes do vazio, com erro e sem dados, `<ErrorState size="page" title="Não foi possível carregar seus mockups" onRetry={() => void refetch()} />`; nesse caso MockupDrafts não mostra a faixa de números nem `0 rascunho(s)`. 3) use-products.ts: hoje `useProducts` engole a falha e devolve lista vazia, então `isError` nunca liga. Em `fetchProductsWithFallback`, no `if (!result)` e no `catch`, com `CATALOG_PLACEHOLDER_ENABLED` desligado, lançar `new Error("Catálogo indisponível")` no lugar de `fallbackToMain`; apagar o `cacheKey` do `sessionStorage`, que impede nova tentativa na mesma aba, e usar `retry: 1` em `useProducts`. Catálogo que responde sem nenhum item continua sendo lista vazia. Em use-products.test.ts, o caso `devolve lista vazia com total 0 quando o catálogo real não responde` passa a esperar `isError` verdadeiro e `data` indefinido (continua provando que não aparece produto de exemplo), com o tempo do `waitFor` em 5000 ms por causa da segunda tentativa. MockupNew lê `isError, refetch` de `useProducts` e passa `isError` e `onRetry` a MockupProductStep: erro → `ErrorState` `Não foi possível carregar os produtos`; busca sem resultado → `EmptyState` compacto da E070, `Nenhum produto encontrado` + `Limpar filtros` (limpa a busca); sem busca → `Nenhum produto no catálogo`. A frase de catálogo indisponível sai. ProductPicker, a escolha de produto da OS, também lê `isError, refetch` e mostra `<ErrorState title="Não foi possível carregar os produtos" onRetry={() => void refetch()} />` no lugar da lista. 4) ClientApprovalPage e BrandSharePublicPage: o estado do link troca `error: string | null` por `error: "invalido" | "falha" | null`. Token fora do formato, 404 ou 410 → `invalido`; qualquer outra resposta ruim ou falta de rede → `falha`. O texto cru do servidor deixa de aparecer. 5) Aprovação: `falha` → `ErrorState` de página, `retrySize="lg"`, `Não foi possível abrir o mockup`, `onRetry={reload}`; `invalido` → `ErrorState` sem botão, `Link inválido ou expirado`, `Peça um link novo a quem enviou este mockup.`; o bloco Nada por aqui usa essa mesma mensagem e os 2 emojis de 30 px saem. Com `data.status === "expired"`, abaixo do título, `<p className="text-sm text-muted-foreground mt-2">Peça um link novo a quem enviou este mockup.</p>`. 6) Manual da marca: `falha` → `Não foi possível abrir o guia da marca` com `onRetry={reload}` e `retrySize="lg"`; `invalido`, expirado ou revogado → título de hoje e `Peça um link novo a quem enviou este guia.`; apagar os 2 botões Ir para o site e o import de Link.
- Arquivos: `src/features/mockup/hooks/use-mockup-drafts.ts`, `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/mockup/pages/MockupTemplates.tsx`, `src/features/mockup/pages/MockupHistory.tsx`, `src/features/mockup/pages/MockupCompare.tsx`, `src/features/mockup/pages/MockupNew.tsx`, `src/features/mockup/components/MockupProductStep.tsx`, `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/dam/pages/BrandSharePublicPage.tsx`, `src/features/mockup/hooks/use-products.ts`, `src/features/mockup/hooks/__tests__/use-products.test.ts`, `src/features/catalog/components/ProductPicker.tsx`
- Aceite: Com 500 no servidor e no catálogo externo: as 4 telas de rascunhos, o passo de produto e a escolha de produto da OS mostram Tentar novamente e nenhum texto que comece por Nenhum; /mockup/approve/:token e /brand/public/:token a 375 px mostram Tentar novamente com 44 px de altura, que refaz a chamada. Com 404 aparece o pedido de link novo, sem botão. Nenhum estado das 2 páginas tem link para o sistema interno. Comando: `rg -l '<ErrorState' src/features/mockup src/features/dam/pages/BrandSharePublicPage.tsx --glob '!**/*.test.*' | wc -l` devolve hoje `0` e deve devolver `7`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E070, E108, E109
- Status: [x]

<a id="e111"></a>

### E111 — Mostrar erro com Tentar novamente em Magic Up e Vídeo

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Quando a consulta falha, 5 telas dizem que não há nada, 4 avisam sem botão para tentar de novo e Character Studio mostra 3 personagens de exemplo como se fossem da empresa.
- Usuário percebe: Ninguém acha que perdeu o histórico quando foi só a conexão, e a lista mostra apenas personagens de verdade.
- Evidência: `src/features/magic-up/hooks/use-magicup-history.ts:36` · `src/features/magic-up/pages/MagicUpHistory.tsx:494` · `src/features/magic-up/pages/MagicUpGenerate.tsx:168` · `src/features/magic-up/pages/MagicUpJobs.tsx:159` · `src/features/video/pages/CharacterStudio.tsx:97` · `src/features/video/pages/VideoHistory.tsx:148` (5 telas com erro mudo, 4 avisos sem ação e 3 personagens falsos, em 10 telas)
- Mudança: Usar o `ErrorState` da E108, sempre antes do teste de vazio. 1) Hooks passam a devolver o que falta: use-magicup-history (já feito em E109), use-magic-up-jobs, use-magic-up-prompts e use-magic-up-styles (`refetch`; na fila, `refetchInterval: (query) => (query.state.status === "error" ? false : 3000)`, senão o aviso some e volta a cada 3 s), use-videos (`isError`, `refetch`), use-character-profiles (`isError`, `refetch`; `isLoading` já existe). 2) Títulos: MagicUpProductPickerModal `Não foi possível carregar os produtos` (MagicUpGenerate passa `isError` e `refetch` do seu `useProducts`), no lugar da grade; MagicUpHistory `Não foi possível carregar o histórico`; MagicUpFavorites `Não foi possível carregar os favoritos`; VideoNew e VideoPhotodump `Não foi possível carregar os produtos` (com `isError, refetch` de `useProducts`, que passa a avisar a falha na E110); VideoHistory `Não foi possível carregar os vídeos`; MagicUpStyles `Não foi possível carregar os estilos`; MagicUpJobs `Não foi possível carregar a fila`. Nos 2 últimos o bloco feito à mão sai. No erro, os números de VideoHistory e da fila mostram `—`. 3) MagicUpGenerate: apagar o `<Alert variant="destructive" className="mb-4">`; dentro da área de resultados, que já tem `p-4`, mostrar `ErrorState` `Não foi possível carregar a fila de gerações`; `MagicUpResultsGrid` só aparece se `!jobsError || jobs.length > 0`. 4) MagicUpPrompts: o aviso de 12 px vira `ErrorState` `Não foi possível carregar os prompts da organização`, texto `Os modelos de fábrica continuam disponíveis.`, acima da lista, que segue visível. 5) CharacterStudio: apagar `DEMO_CHARACTERS` e chamar `useCharacterProfiles()`; na lista, carregando → 6 `<Skeleton className="h-20 rounded-lg" />`; erro → `ErrorState` de card `Não foi possível carregar os personagens`; contador e convite do painel escondidos nos 2 casos. 6) Busca sem resultado: VideoHistory com busca → `EmptyState` da E070 com `Nenhum vídeo encontrado` e botão `Limpar filtros` (`setSearch("")`), senão o texto de hoje; em CharacterStudio, já feito em E100. 7) MagicUpJobs.error.test.tsx: trocar a checagem do texto técnico pela do botão Tentar novamente.
- Arquivos: `src/features/magic-up/hooks/use-magicup-history.ts`, `src/features/magic-up/hooks/use-magic-up-jobs.ts`, `src/features/magic-up/hooks/use-magic-up-prompts.ts`, `src/features/magic-up/hooks/use-magic-up-styles.ts`, `src/features/video/hooks/use-videos.ts`, `src/features/video/hooks/use-character-profiles.ts`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/magic-up/pages/MagicUpStyles.tsx`, `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/magic-up/pages/__tests__/MagicUpJobs.error.test.tsx`, `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/VideoPhotodump.tsx`, `src/features/video/pages/VideoHistory.tsx`, `src/features/video/pages/CharacterStudio.tsx`, `src/features/magic-up/components/MagicUpProductPickerModal.tsx`
- Aceite: Com o servidor e o catálogo externo em 500, as 10 telas e a janela de escolha de produto do Magic Up têm um bloco com papel de alerta e o botão Tentar novamente, que refaz a consulta; nenhuma mostra Nenhum nem os nomes Ana, Lucas ou Equipe Fit; em Gerar Imagem o aviso fica a 16 px ou mais das bordas. Buscar zzz em Vídeos e em Personagens mostra o texto de busca sem resultado. Comando: `rg -l '<ErrorState' src/features/magic-up src/features/video --glob '!**/*.test.*' | wc -l` devolve hoje `0` e deve devolver `11`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E070, E100, E108, E109, E110
- Status: [x]

<a id="e112"></a>

### E112 — Mostrar erro com Tentar novamente em Biblioteca, Marca e Auditoria

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Com o servidor fora, a Biblioteca diz que não há arquivos, a Auditoria diz Nenhum resultado e o guia da marca abre em branco com Salvar ligado, o que grava um guia vazio por cima do guia do cliente.
- Usuário percebe: A falha aparece como falha, com botão para tentar de novo, e não dá para apagar o guia de um cliente sem querer.
- Evidência: `src/features/dam/pages/BrandGuidelinesPage.tsx:562` · `src/features/dam/pages/DamLibraryPage.tsx:261` · `src/features/dam/pages/DamTrashPage.tsx:155` · `src/features/audit/pages/AuditLogPage.tsx:123` · `src/features/audit/pages/AuditEventDetailPage.tsx:160` · `src/features/integrations/components/OsWebhookQueueTab.tsx:43` (10 arquivos; 6 com erro que parece vazio e 4 com aviso sem botão; 8 números que mostram 0 na falha (4 em cada fila de Integrações))
- Mudança: Usar o `ErrorState` da E108. 1) Hooks devolvem `isError` e `refetch`: use-assets, use-dam-library-results (repassa), use-brand-guidelines e use-brand-guidelines-history; o de coleções já devolve os dois. Em use-brand-guidelines, `isError: query.isLoadingError` (falhou sem nunca ter carregado): assim uma falha ao atualizar em segundo plano não esconde o formulário de quem está escrevendo o primeiro guia. 2) DamLibraryPage, DamTrashPage e PreviewStage (novas props opcionais `isError?` e `onRetry?`, vindas de DamPreviewPage): com erro e sem arquivos, `Não foi possível carregar os arquivos`, antes do vazio. 3) BrandGuidelinesPage: com `isError`, depois de todos os hooks, devolver só a trilha e `ErrorState` de página `Não foi possível carregar o guia da marca`, sem formulário, sem Salvar, sem Compartilhar e sem Exportar PDF. BrandHistoryPage: igual, com `Não foi possível carregar o histórico da marca`. 4) AuditLogPage: ler `isError, refetch`; erro sem linhas → `Não foi possível carregar a auditoria`; para saber se há filtro, exportar e usar `hasActiveFilters` de AuditSavedViewsMenu:107; vazio com filtro → bloco de hoje com Limpar filtros; vazio sem filtro → `Nenhum evento registrado ainda`, sem o botão. 5) AuditEventDetailPage: `const naoExiste = !isError || (error as Error)?.message === "Evento não encontrado"`; não existe → título atual com `Ele pode ter sido apagado ou você não tem acesso.`; falha → `ErrorState` `Não foi possível abrir o evento`; Voltar para auditoria fica nos 2 casos e a mensagem técnica sai. 6) DamCollectionsPage: o Card de erro à mão → `ErrorState` `Não foi possível carregar as coleções`. 7) OsWebhookQueueTab e IntegrationQueueTab: o Alert de erro da fila → `ErrorState` `Não foi possível carregar a fila`; o do mapa de técnicas → `Não foi possível carregar o mapa de técnicas`; números dos 4 cartões: `isLoading ? <Skeleton className="h-8 w-12" /> : isError ? "—" : item.value`.
- Arquivos: `src/features/dam/hooks/use-assets.ts`, `src/features/dam/hooks/use-dam-library-results.ts`, `src/features/dam/hooks/use-brand-guidelines.ts`, `src/features/dam/hooks/use-brand-guidelines-history.ts`, `src/features/dam/pages/DamLibraryPage.tsx`, `src/features/dam/pages/DamTrashPage.tsx`, `src/features/dam/pages/DamPreviewPage.tsx`, `src/features/dam/components/PreviewStage.tsx`, `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/features/dam/pages/BrandHistoryPage.tsx`, `src/features/dam/pages/DamCollectionsPage.tsx`, `src/features/audit/pages/AuditLogPage.tsx`, `src/features/audit/pages/AuditEventDetailPage.tsx`, `src/features/integrations/components/OsWebhookQueueTab.tsx`, `src/features/integrations/components/IntegrationQueueTab.tsx`, `src/features/audit/components/AuditSavedViewsMenu.tsx`
- Aceite: Com o servidor em 500: Biblioteca, Lixeira, Pré-visualização, Coleções, guia e histórico da marca, Auditoria, detalhe do evento e as 2 filas de Integrações mostram a mensagem e Tentar novamente, que refaz a busca; no guia da marca não existe formulário nem Salvar; nas filas os números mostram um traço. Na Auditoria, erro, vazio com filtro e vazio sem filtro têm textos diferentes. Comando: `rg -l '<ErrorState' src/features/dam src/features/audit src/features/integrations --glob '!**/BrandSharePublicPage.tsx' --glob '!**/*.test.*' | wc -l` devolve hoje `0` e deve devolver `10`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E108
- Status: [x]

<a id="e113"></a>

### E113 — Mostrar blocos de carregamento em vez de vazio, zero ou roda

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Enquanto carregam, 4 listas afirmam que estão vazias e 5 telas mostram contagem 0; o resto usa uma roda que aparece 155 vezes em 7 tamanhos, e ao chegar o dado tudo pula de lugar.
- Usuário percebe: Durante a espera a tela já tem o formato do que vem, e ninguém lê que a lista está vazia antes da hora.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:455` · `src/features/dam/pages/DamTrashPage.tsx:151` · `src/features/clients/pages/ClientsPage.tsx:234` · `src/features/catalog/components/CatalogProductGrid.tsx:42` · `src/features/mockup/pages/MockupCompare.tsx:150` · `src/pages/Auth.tsx:48` (155 usos de Loader2 em 92 arquivos, em 7 tamanhos (12 a 32 px); 4 blocos piscando feitos à mão; 1 tela em branco na checagem do login)
- Mudança: Fazer em 4 commits, um por bloco, nesta ordem. A) Listas: enquanto `isLoading`, mostrar `<Skeleton>` na mesma grade da lista, dentro de `<div role="status" aria-busy="true">` com `<span className="sr-only">Carregando</span>`. Lista de OS: 8 de `h-16 rounded-lg`. MagicUpHistory e MagicUpFavorites (use-magicup-history já devolve `isLoading` desde a E109): 8 de `aspect-square rounded-lg`. DamTrashPage:151 → `{isLoading ? (`. MagicUpResultsGrid, VideoNew, VideoPhotodump, MockupProductStep e MagicUpProductPickerModal: 8 de `aspect-square rounded-lg`. VideoHistory, MockupDrafts, MockupTemplates e MockupHistory: 8 de `aspect-video rounded-lg`. MagicUpJobs: 6 de `h-28 rounded-lg`. MagicUpStyles e MagicUpPrompts: 6 de `h-36 rounded-lg` (em Prompts, junto dos modelos de fábrica; sai o aviso do subtítulo). ClientsPage: 6 de `h-40 rounded-lg`, título `Carregando clientes…`. CatalogProductGrid: 9 de `h-32 rounded-lg` no lugar dos 3 blocos. ProductPicker: 6 de `h-12 rounded-md`. BrandHistoryPage: 6 de `h-16 rounded-lg`. BrandGuidelinesPage: `if (isLoading)`, depois de todos os hooks, com `h-8 w-64` e 4 de `h-32 rounded-lg` no mesmo recipiente, sem formulário. MockupCompare: tirar o `return` antecipado; título e texto ficam e a área de comparação mostra 2 de `h-96 rounded-lg`. DashboardAnalyticsPage:44, AiUsagePanel:40 e MockupListItem:50: `animate-pulse` à mão → `<Skeleton>` do mesmo tamanho. B) Contagens em OS, Clientes, Catálogo, Rascunhos e Vídeos: enquanto carrega, `Carregando…` no lugar do número no subtítulo e `<Skeleton className="h-8 w-12" />` nos cartões. C) Roda única: criar `src/components/ui/spinner.tsx`, `Spinner({ size = "sm", label, className })`, com `sm` 16, `md` 20 e `lg` 24 px sobre Loader2 `animate-spin`; com `label`, `role="status"` e texto `sr-only`; sem `label`, `aria-hidden`. Os de botão já saíram na E059, com `loading`; o de `Cancelar geração` (VideoNew:740) vira `Spinner` e o botão continua clicável. Trocar todo `<Loader2 ... />` que restar fora de `src/components/ui`: 12, 14 e 16 px → `sm`; 20 px → `md`; 24, 28 e 32 px → `lg`; manter margem e cor de cada um em `className` e apagar o import de `Loader2` que sobrar, porque import sem uso quebra a checagem de tipos. D) LoadingScreen: prop `fullScreen?: boolean` (`min-h-screen` no lugar de `min-h-[60vh]`), usada em App.tsx:100 e :112, ProtectedRoute.tsx:22 e Auth.tsx:48 (`if (authLoading) return <LoadingScreen fullScreen />;`); logotipo parado, sem o anel; só a barra se move; o conjunto nasce transparente e aparece depois de 300 ms com `transition={{ delay: 0.3 }}`, sem ficar fora da página; o texto Carregando... sai da fonte de código e continua igual, porque há teste que o procura logo ao desenhar. BrandSharePublicPage:93: acrescentar `role="status"`.
- Arquivos: `rg -l '<Loader2' src --glob '!**/*.test.*' --glob '!src/components/ui/**'`, `src/components/ui/spinner.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/magic-up/hooks/use-magicup-history.ts`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/dam/pages/DamTrashPage.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`, `src/features/catalog/components/ProductPicker.tsx`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/organization/components/AiUsagePanel.tsx`, `src/components/MockupListItem.tsx`, `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/components/LoadingScreen.tsx`, `src/components/ProtectedRoute.tsx`, `src/App.tsx`, `src/pages/Auth.tsx`, `src/features/dam/pages/BrandSharePublicPage.tsx`
- Aceite: Com a rede presa, a 1366x768: nenhuma lista mostra texto de vazio nem contagem que comece por 0, e todas mostram blocos na grade da lista; no Comparador o título continua visível; em /auth aparece Carregando... no centro da janela (meio entre 374 e 394 px de altura); a tela de carregamento tem no máximo 1 elemento em movimento contínuo. Comando: `rg -o '<Loader2' src --glob '!**/*.test.*' --glob '!**/__tests__/**' --glob '!src/components/ui/**' | wc -l` devolve hoje `155` e deve devolver `0`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E059, E108, E109
- Status: [x]

<a id="e114"></a>

### E114 — Pedir confirmação antes de apagar, trocar ou enviar em definitivo

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: 14 ações que apagam, trocam ou enviam algo em 11 arquivos rodam no primeiro clique, sem perguntar, inclusive a resposta do cliente no link de aprovação, que só aceita uma resposta.
- Usuário percebe: Um toque errado deixa de apagar um item ou de enviar uma resposta que não dá para corrigir.
- Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:413` · `src/features/video/pages/VideoHistory.tsx:194` · `src/features/magic-up/pages/MagicUpHistory.tsx:553` · `src/features/organization/pages/OrganizationPage.tsx:300` · `src/components/NotificationPanel.tsx:279` · `src/features/dam/pages/BrandHistoryPage.tsx:231` (14 ações em 11 arquivos (o detalhe do Histórico Magic Up usa a exclusão da tela que o abre))
- Mudança: A variante `success` do `ConfirmDialog` já feita em E067. Em todos os pontos, trocar a chamada direta no clique por: guardar o item em estado (`const [alvo, setAlvo] = useState(null)`), abrir o `ConfirmDialog` criado na E067 e só executar no botão de confirmar; o botão de confirmar fica desativado e com o indicador de carregando enquanto a gravação roda, e o cancelar diz `Cancelar`; exclusões usam a variante vermelha; o carregando vem do `isPending` da gravação: onde o gancho não o devolve (`deleteItem` de use-magicup-history.ts, `clearAll` de use-notifications.ts e a exclusão de personagem), fechar a janela ao confirmar, sem carregando; em AuditSavedViewsMenu e NotificationPanel, desenhar o `ConfirmDialog` como irmão do `DropdownMenu` ou do `Popover`, fora do conteúdo deles, porque o menu fecha antes e levaria a janela junto. VideoHistory.tsx:194 → `Excluir o vídeo “{video.name}”?` / `Não dá para desfazer.` / botão `Excluir`; MagicUpHistory.tsx:553 e :163 e MagicUpFavorites.tsx:135 → pedir confirmação dentro de `handleDelete`, que também atende o botão Excluir de MagicUpHistoryDetail.tsx:101: `Excluir esta imagem?` / `{produto ou “Sem produto”}, gerada em {dd/mm/aaaa}. Não dá para desfazer.` / `Excluir`; CharacterStudio.tsx:359 → `Excluir o personagem “{selectedChar.name}”?` / `Não dá para desfazer.` / `Excluir`; OrganizationPage.tsx:300 → `Remover este membro da organização?` / `Membro {8 primeiros caracteres já mostrados na linha}…, papel {ROLE_LABEL[m.role]}. A pessoa perde o acesso.` / `Remover`, com carregando = `removeMember.isPending`; OrganizationPage.tsx:349 → `Cancelar o convite de {inv.email}?` / `O link enviado deixa de valer.` / botão vermelho `Cancelar convite` e o de sair diz `Voltar`, com carregando = `deleteInvite.isPending`; AuditAlertsManager.tsx:213 → `Excluir a regra “{r.name}”?` / `Excluir`; AuditSavedViewsMenu.tsx:280 → `Excluir a vista “{v.name}”?` / `Excluir`; NotificationPanel.tsx:279 → `Limpar {n} notificações?` (`Limpar 1 notificação?` no singular) / `Não dá para desfazer.` / `Limpar` em vermelho, e a distância entre os dois botões do cabeçalho (linha 267) passa de `gap-1` para `gap-2`; Settings.tsx:107 → `Limpar {n} registros de diagnóstico?` (singular com 1) / `Limpar` em vermelho; BrandHistoryPage.tsx:231 → `Restaurar a versão {selectedRow.version}?` / `O guia atual vira histórico e pode ser restaurado depois.` / `Restaurar` na variante normal, não vermelha; ClientApprovalPage.tsx:425 → `Confirmar aprovação?` / `Depois de enviar, a resposta não pode ser alterada.` / `Aprovar` na variante `success`; ClientApprovalPage.tsx:413 → `Confirmar rejeição?` / mesmo texto / `Rejeitar` em vermelho; com o comentário vazio, o texto da janela começa com `Você não escreveu o que precisa mudar.`, mas a rejeição continua permitida: o comentário segue opcional, porque torná-lo obrigatório muda a regra. A ordem e a cor dos dois botões da página ficam com a E093.
- Arquivos: `src/features/video/pages/VideoHistory.tsx`, `src/features/video/pages/CharacterStudio.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/organization/pages/OrganizationPage.tsx`, `src/features/audit/components/AuditAlertsManager.tsx`, `src/features/audit/components/AuditSavedViewsMenu.tsx`, `src/components/NotificationPanel.tsx`, `src/features/dam/pages/BrandHistoryPage.tsx`, `src/pages/Settings.tsx`, `src/features/mockup/pages/ClientApprovalPage.tsx`
- Aceite: O comando devolve 11. Na tela, a 1366 e a 375 px: clicar em cada uma das 14 ações abre 1 janela com o nome do item e 0 requisições de gravação saem antes do botão de confirmar; Cancelar fecha sem gravar. No link de aprovação, Rejeitar sem comentário abre a janela com “Você não escreveu o que precisa mudar.”, e confirmar envia a resposta. Comando: `rg -l 'ConfirmDialog' src/features/video/pages/VideoHistory.tsx src/features/video/pages/CharacterStudio.tsx src/features/magic-up/pages/MagicUpHistory.tsx src/features/magic-up/pages/MagicUpFavorites.tsx src/features/organization/pages/OrganizationPage.tsx src/features/audit/components/AuditAlertsManager.tsx src/features/audit/components/AuditSavedViewsMenu.tsx src/components/NotificationPanel.tsx src/features/dam/pages/BrandHistoryPage.tsx src/pages/Settings.tsx src/features/mockup/pages/ClientApprovalPage.tsx | wc -l` devolve hoje `0` e deve devolver `11`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E029, E060, E067
- Status: [x]

<a id="e115"></a>

### E115 — Avisar antes de sair com alteração não salva

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Sair da OS ou do guia da marca com campos alterados descarta tudo sem perguntar: 0 avisos nas 3 saídas testadas, e nada na tela diz que há alteração não salva.
- Usuário percebe: Quem clica em outro item do menu sem querer não perde o que digitou.
- Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:67` · `src/features/service-orders/pages/ServiceOrder.tsx:276` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:64` · `src/features/dam/pages/BrandGuidelinesPage.tsx:376` · `src/features/dam/pages/BrandGuidelinesPage.tsx:563` (2 formulários (OS e guia da marca), 0 com guarda de saída)
- Mudança: Criar `src/hooks/use-unsaved-guard.tsx` com `useUnsavedGuard({ alterado: boolean, titulo: string })`, que devolve `dialogo` (o elemento a pôr na tela); o app usa BrowserRouter, sem `useBlocker`, então o gancho faz, só enquanto `alterado` for true: (1) `beforeunload` com `preventDefault()`; (2) clique em `a[href]` do próprio site, ouvido no `document` em fase de captura e sem Ctrl, Shift, Meta nem `target="_blank"`: `preventDefault()` + `stopPropagation()`, guardar o destino e abrir a janela; (3) `popstate` ouvido no `window` em fase de captura (cobre o voltar do navegador e todo `navigate(-1)`): `stopImmediatePropagation()`, devolver o endereço com `history.go(idxAtual - history.state.idx)` ignorando o `popstate` que isso gera, e abrir a janela; a janela é o `ConfirmDialog` da E067 com o `titulo` recebido, texto `O que você alterou será perdido.`, botão vermelho `Descartar` (segue para o destino guardado) e botão `Continuar editando` (`cancelLabel`), que recebe o foco inicial; ficam de fora, e isso deve constar no comentário do gancho, as trocas de tela feitas por código sem link (busca rápida e clique em notificação); em ServiceOrder.tsx, criar `const [alterado, setAlterado] = useState(false)`; virar true nos mesmos pontos em que a pessoa edita (`update()` na linha 276, envio e remoção de arte, troca de situação) e false nos 2 `setSaved(true)` de `handleSave`, antes do `navigate` da linha 382; não usar `!saved`, porque a OS nova já nasce com `saved = false`; título `Sair sem salvar a OS {form.osNumber}?`; em BrandGuidelinesPage.tsx, `alterado = JSON.stringify(campos da tela) !== JSON.stringify(mesmos campos de guidelines)`, com a mesma conversão do useEffect das linhas 362 a 371 e só depois de carregar; cliente ainda sem guia compara com os valores vazios iniciais; título `Sair sem salvar o guia da marca?`; nas duas telas, ao lado de Salvar, mostrar `<span className="text-caption text-warning">Alterações não salvas</span>` quando `alterado`.
- Arquivos: `src/hooks/use-unsaved-guard.tsx (novo)`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/dam/pages/BrandGuidelinesPage.tsx`
- Aceite: O comando devolve 2. Em /mockup/service-order e /clients/:id/brand, a 1366 px: digitar em um campo e clicar em Clientes no menu, no voltar da tela e no voltar do navegador abre a janela nas 3 saídas; Continuar editando mantém o texto e o endereço; Descartar sai. Sem alterar nada, ou logo depois de salvar, as 3 saídas não abrem janela. Comando: `rg -l 'use-unsaved-guard' src/features --glob '!**/*.test.*' | wc -l` devolve hoje `0` e deve devolver `2`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E029, E034, E067
- Status: [x]

<a id="e116"></a>

### E116 — Avisar sucesso só depois da resposta do servidor

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Na lista de OS, 2 ações avisam sucesso antes de o servidor responder; no editor de mockup aparece “Salvo na nuvem” até quando o salvamento falhou; e 9 ações terminam sem avisar nada.
- Usuário percebe: O aviso de que deu certo passa a ser verdade, e uma falha deixa de passar despercebida.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:152` · `src/features/service-orders/hooks/use-service-orders.ts:432` · `src/features/mockup/components/EditorTopBar.tsx:79` · `src/features/mockup/pages/MockupEditor.tsx:469` · `src/hooks/use-organization.ts:37` · `src/features/magic-up/components/DownloadMenu.tsx:105` (2 avisos adiantados, 1 indicador que mente e 9 ações sem aviso, em 9 arquivos)
- Mudança: use-service-orders.ts:417-435 → `updateStatus` e `deleteOrder` viram `async`: a primeira faz `await updateOrder(...)`, a segunda `await deleteMutation.mutateAsync(id)`; ServiceOrderList.tsx:150-162 → `handleChangeStatus` e `handleDelete` viram `async`, com `await` antes do `toast.success` e `catch` com `toast.error(e instanceof Error ? e.message : "Não foi possível mudar a situação. Tente novamente.")`, como hoje, para não perder o motivo que o sistema já explica (transição não permitida, OS alterada por outra pessoa), e `toast.error("Não foi possível excluir a OS. Tente novamente.")`; MockupEditor.tsx:445-474 → criar `const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle")`: `saving` antes do `saveDraft`, `saved` depois e `error` no `catch`, que troca o `console.error` por `ErrorLogger.error` + `toast.error("Não foi possível salvar o rascunho.")`, uma vez só até o próximo salvamento que der certo; EditorTopBar.tsx:26 e :69-83 → a propriedade `isSaving` dá lugar a `saveState`: `idle` não mostra nada, `saving` mostra `Salvando…`, `saved` mostra `Salvo na nuvem` e `error` mostra `Não foi possível salvar` em `text-destructive`; os 3 textos em `text-caption`, dentro de um `span` com `role="status"`; use-magicup-history.ts:102 → `onSuccess: () => { invalidate(); toast.success("Imagem excluída"); }, onError: () => toast.error("Não foi possível excluir a imagem. Tente novamente.")`; DamCollectionsPage.tsx:95, :107 e :117 → depois do `await`, `toast.success` com `Coleção “{nome}” criada`, `Coleção “{nome}” renomeada` e `Coleção “{nome}” excluída`; use-organization.ts:37 e :45 → manter o `invalidateQueries` e somar `toast.success("Papel atualizado")` e `toast.success("Membro removido")`, mais `onError` com `Não foi possível mudar o papel. Tente novamente.` e `Não foi possível remover o membro. Tente novamente.`; use-magic-up-jobs.ts:103 → `onSuccess: () => { toast.success("Geração cancelada"); return queryClient.invalidateQueries({ queryKey }); }`; DownloadMenu.tsx:105 e :111 → `toast.promise(downloadAs(...), { loading: "Preparando arquivo…", success: "Arquivo pronto", error: "Não foi possível baixar o arquivo." })`; na conversão, `if (!b) return resolve();` vira `if (!b) return reject(new Error("conversao_falhou"));`, recebendo o `reject` na `Promise`, para a falha não virar aviso de sucesso; e no `catch` da linha 72, antes de baixar direto, `toast.warning("Baixando no formato original")`.
- Arquivos: `src/features/service-orders/hooks/use-service-orders.ts`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/components/EditorTopBar.tsx`, `src/features/magic-up/hooks/use-magicup-history.ts`, `src/features/magic-up/hooks/use-magic-up-jobs.ts`, `src/features/magic-up/components/DownloadMenu.tsx`, `src/features/dam/pages/DamCollectionsPage.tsx`, `src/hooks/use-organization.ts`
- Aceite: O comando devolve 0. Com a gravação forçada a responder erro 500: na lista de OS, mudar situação e excluir mostram 1 aviso de erro e 0 de sucesso; no editor, a barra mostra “Não foi possível salvar” e nunca “Salvo na nuvem”; ao abrir o editor vazio não aparece nenhum estado. Com resposta normal, cada uma das 9 ações sem aviso mostra 1 aviso. Comando: `grep -hE 'deleteMutation\.mutate\(id\);|^      updateStatus\(id, status\);|Auto-save failed|^    onSuccess: \(\) =. qc\.invalidateQueries' src/features/service-orders/hooks/use-service-orders.ts src/features/service-orders/pages/ServiceOrderList.tsx src/features/mockup/pages/MockupEditor.tsx src/hooks/use-organization.ts | wc -l` devolve hoje `5` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E029, E074
- Status: [x]

<a id="e117"></a>

### E117 — Trocar mensagem técnica por orientação em português

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: 61 avisos mostram o texto original do erro, que pode vir em inglês, 12 avisos têm como título só “Erro”, e as 2 telas de falha mostram frases como “Cannot read properties of undefined”.
- Usuário percebe: Quando algo falha, a pessoa lê em português o que não deu certo e o que fazer.
- Evidência: `src/components/ModuleErrorBoundary.tsx:60` · `src/components/RouteErrorBoundary.tsx:53` · `src/pages/Auth.tsx:77` · `src/features/service-orders/pages/ServiceOrder.tsx:388` · `src/features/clients/pages/ClientsPage.tsx:124` · `src/features/integrations/components/OsWebhookQueueTab.tsx:59` (61 avisos com o texto do erro, 12 títulos só “Erro”, 2 telas de falha, 2 alertas de fila, 7 termos internos e cerca de 81 textos “Erro ao…” ou “Falha ao…”)
- Mudança: Criar `src/lib/mensagem-erro.ts` com `class ErroAviso extends Error` (erros que o próprio sistema escreve em português para a pessoa) e `mensagemErro(erro: unknown, acao: string): string`, que chama `ErrorLogger.error(acao, erro)` e devolve: `ErroAviso` → a própria mensagem; sem conexão (`Failed to fetch`, `NetworkError`) → `Sem conexão. Confira a internet e tente novamente.`; código `42501` ou status 403 → `Você não tem permissão para {acao}.`; código `23505` → `Já existe um registro com esses dados.`; qualquer outro → `Não foi possível {acao}. Tente novamente.`; trocar as 61 linhas achadas por `rg -n '\.message' src | rg 'toast|description|setError'` (menos SizeRangeFilter.tsx:86 e :90 e JumpToPage.tsx:37, que são validação já em português) por `toast.error(mensagemErro(e, "salvar o cliente"))`, com o verbo e o item de cada caso; os `throw new Error` com frase em português que chegam à pessoa (transição de situação e conflito de edição em use-service-orders.ts:379 e :421) passam a usar `ErroAviso`; `OrderEditError` passa a estender `ErroAviso`, mantendo o `code`; quem faz `throw new Error(await edgeErrorMessage(...))` passa a lançar `ErroAviso`, sem mudar a função `edgeErrorMessage`, que tem teste próprio; o conflito vira `Esta OS foi alterada por outra pessoa. Recarregue a página.`; os 12 títulos `"Erro"` saem: o aviso fica só com a frase completa; os textos `Erro ao X` e `Falha ao X` achados por `rg -n '["`](Erro|Falha) ' src`viram`Não foi possível X. Tente novamente.`, só nos que aparecem na tela (cerca de 81); mensagens de `ErrorLogger`, `console`e testes ficam como estão; Auth.tsx:75-79 → criar`const [formError, setFormError] = useState("")`e mostrar`<p role="alert" className="text-body text-destructive">`acima do botão Entrar, com mapa por`error.code`: `invalid_credentials`→`E-mail ou senha incorretos.`; `email_not_confirmed`→`Confirme seu e-mail antes de entrar.`; `over_request_rate_limit`→`Muitas tentativas. Aguarde um minuto.`; outros → `Não foi possível entrar. Tente novamente.`, ou `Não foi possível enviar o link. Tente novamente.` no modo de recuperação; limpar ao digitar; Auth.tsx:306 e :343 (`String(error)`) usam a mesma mensagem padrão; MfaChallenge.tsx:43 → com `verify.error`, `setError("Código incorreto. Confira no aplicativo e tente novamente."); setCode(""); return;`; :51-52, para qualquer outra falha → `setError("Não foi possível verificar o código. Tente novamente.")`; a linha 92 vira `<p role="alert" className="text-body text-destructive text-center">`; ResetPassword.tsx:97 → acima do medidor, sempre visível, `<p id="regra-senha" className="text-caption text-muted-foreground">Use pelo menos 10 caracteres. Letra maiúscula, número e símbolo deixam a senha mais forte.</p>`, com `aria-describedby="regra-senha"`no campo, porque a tela só exige os 10; ResetPassword.tsx:37 →`let description = "Não foi possível trocar a senha. Tente novamente.";`, sem o texto cru, mantendo os 2 casos já traduzidos abaixo; ModuleErrorBoundary.tsx e RouteErrorBoundary.tsx → as duas passam a montar o `ErrorState` criado na E108 (`size="page"`, `title`=`Não foi possível abrir {nome do módulo}`ou`Não foi possível abrir esta página`, e o texto abaixo em `description`), com botão `Tentar novamente`e, embaixo,`<details className="text-caption text-muted-foreground"><summary>Detalhe para o suporte</summary>{error.message}</details>`; saem o parágrafo com `error.name`, o `animate-pulse`e o texto técnico; texto do módulo:`Um erro inesperado interrompeu esta área. Os outros módulos continuam funcionando.`; texto da rota: `Um erro inesperado interrompeu esta tela.`; `Limpar Cache`vira`Limpar dados deste navegador e recarregar`e continua, como botão à parte, abaixo do`ErrorState`; IntegrationQueueTab.tsx:162-163 e OsWebhookQueueTab.tsx:59-60 → `Avise o administrador: o envio está parado.`e as variáveis vão para`<details><summary>Detalhe técnico</summary>…</details>`; termos internos: use-mfa.ts:61 → `Não foi possível começar a verificação em duas etapas. Tente novamente.`; :79 → `Verificação em duas etapas ativada`; :85 → `Código incorreto. Confira no aplicativo e tente novamente.`; :106 → `Não foi possível desativar a verificação em duas etapas. Tente novamente.`; DamTrashPage.tsx:74 → `Os arquivos serão apagados para sempre.`; ArtUploadField.tsx:94 → `Arte guardada (pré-visualização indisponível)`; MagicUpStyles.tsx:143 → `Identificador`; AssetUploadList.tsx:125 → `Página da miniatura:`; PdfPageSelectorDialog.tsx:142 → `será a miniatura principal`.
- Arquivos: `src/lib/mensagem-erro.ts (novo)`, `rg -l '\.message' src --glob '*.ts*' --glob '!**/*.test.*' | rg -v types`, rg -l '["`](Erro|Falha) ' src --glob '*.ts*' --glob '!**/*.test.*', `src/components/ModuleErrorBoundary.tsx`, `src/components/RouteErrorBoundary.tsx`, `src/pages/Auth.tsx`, `src/pages/ResetPassword.tsx`, `src/components/MfaChallenge.tsx`, `src/features/integrations/components/IntegrationQueueTab.tsx`, `src/features/integrations/components/OsWebhookQueueTab.tsx`, `src/hooks/use-mfa.ts`
- Aceite: O comando devolve 3 (as 3 validações de campo já escritas em português). Em /auth, a 375 e 1366 px, senha errada deixa “E-mail ou senha incorretos.” fixo acima de Entrar. Com um erro forçado dentro de uma tela, a página não contém “Cannot read” nem “TypeError” com o detalhe fechado. `rg 'title: "Erro"' src` devolve 0 linhas. Em /integrations, nenhum texto visível tem palavra em maiúsculas com sublinhado. Comando: `rg -n '\.message' src --glob '*.ts' --glob '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' | rg 'toast|description|setError' | wc -l` devolve hoje `64` e deve devolver `3`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E029, E074, E108
- Status: [x]

<a id="e118"></a>

### E118 — Levar o foco ao primeiro erro ao salvar a OS

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Salvar a OS com 4 campos obrigatórios vazios mostra 1 só aviso, e 3 dos 4 erros ficam até 1.033 px acima da parte visível da tela.
- Usuário percebe: Ao salvar com algo faltando, a tela vai sozinha até o primeiro campo que precisa ser preenchido.
- Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:367` · `src/features/service-orders/pages/ServiceOrder.tsx:484` · `src/features/service-orders/pages/ServiceOrder.tsx:558` · `src/features/service-orders/pages/ServiceOrder.tsx:653` · `src/features/service-orders/pages/ServiceOrder.tsx:755` (4 campos obrigatórios e 4 pontos que validam antes de seguir (salvar, PDF, arte final e imprimir); 1 aviso para 4 erros)
- Mudança: Os 4 campos já saem da E065 dentro do `FormField`, que põe `aria-required`, `aria-invalid`, `aria-describedby` e o texto do erro; não repetir nenhum deles à mão. Em ServiceOrder.tsx, criar `const ORDEM_CAMPOS = [["clientName", "os-cliente"], ["productName", "os-produto"], ["technique", "os-tecnica"], ["quantity", "os-quantidade"]] as const`, na ordem da tela e com os ids da E065: `os-cliente`, `os-produto`, `os-tecnica` (no `SelectTrigger`, que recebe o foco) e `os-quantidade`, e `mostrarErros(erros: ValidationErrors)`, que faz `setErrors(erros)`, avisa `toast.error(n === 1 ? "Falta 1 campo obrigatório" : `Faltam ${n} campos obrigatórios`)` e, no quadro seguinte (`requestAnimationFrame`), pega com `document.getElementById` o primeiro campo com erro na ordem acima e chama `scrollIntoView({ block: "center" })` e `focus({ preventScroll: true })`; usar `mostrarErros(validationErrors)` nos 4 pontos que hoje fazem `setErrors(validationErrors)` seguido de aviso (linhas 366-367, 402-403, 428-429 e 440-441), no lugar das duas linhas; assim o Ctrl+S também leva ao campo; passar `error={errors.clientName}`, e o mesmo nos outros 3, ao `FormField`; se ainda sobrarem depois da E065, apagar `fieldError` (linhas 479-488) e os 4 ternários com `border-destructive`, porque o `FormField` já mostra o erro e a borda vem do `aria-invalid`.
- Arquivos: `src/features/service-orders/pages/ServiceOrder.tsx`
- Aceite: O comando devolve 0. Em /mockup/service-order vazio, a 1366x768 e a 375 px: clicar no Salvar do rodapé mostra “Faltam 4 campos obrigatórios”, `document.activeElement` é o campo Nome do contato, ele está inteiro na parte visível, há 4 campos com `aria-invalid="true"` e cada erro aparece 1 vez só; preencher só esse campo e salvar leva ao Nome do produto. Ver PDF, Imprimir e Arte final fazem o mesmo. Comando: `grep -c 'setErrors(validationErrors)' src/features/service-orders/pages/ServiceOrder.tsx` devolve hoje `4` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E029, E065
- Status: [x]

<a id="e119"></a>

### E119 — Desativar etapas e ações até estarem prontas, dizendo o motivo

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: No Mockup Studio, sem produto, PDF, PNG HD e 2 das 3 etapas parecem prontos e não fazem nada ao clicar, e Salvar guarda um rascunho vazio; em Magic Up e Moodboard, 4 botões abrem desativados sem dizer o que falta.
- Usuário percebe: Fica claro o que ainda falta fazer antes de salvar, exportar ou gerar.
- Evidência: `src/features/mockup/components/MockupTopBar.tsx:142` · `src/features/mockup/components/MockupTopBar.tsx:59` · `src/features/mockup/hooks/use-mockup-editor.ts:374` · `src/features/video/pages/VideoNew.tsx:239` · `src/features/magic-up/pages/MagicUpGenerate.tsx:219` · `src/features/video/pages/VideoMoodboard.tsx:500` (3 ações e 4 etapas sem trava em 2 telas; 4 botões travados sem motivo em 2 telas)
- Mudança: MockupTopBar.tsx: criar `const pronto = hasProduct && hasArea` e `const motivo = !hasProduct ? "Escolha um produto para salvar e exportar." : "Escolha a área de gravação para exportar."`; Salvar (linha 126) → `disabled={!hasProduct || isSaving}`, porque salvar o rascunho só com o produto já funciona e deve continuar; PDF (linha 135) → `disabled={!pronto}`; PNG HD (linha 142) → `disabled={!pronto || isExporting}`; quando `!pronto`, mostrar antes dos três `<span id="motivo-acoes" className="text-caption text-muted-foreground hidden lg:inline">{motivo}</span>` (abaixo de 1024 px, manter a frase com `sr-only`) e pôr `aria-describedby="motivo-acoes"` nos três; MockupTopBar.tsx:56-67: cada etapa (já `Button` com `aria-current` desde a E061) recebe `disabled={(s === "area" && !hasProduct) || (s === "canvas" && !hasArea)}`, `title` com `Escolha um produto primeiro` ou `Escolha a área primeiro` só quando travada, e `disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-muted-foreground`; o `onClick` vira só `setStep(s)`; VideoNew.tsx:237-244: o mesmo, com `disabled={s !== "product" && !selectedProduct}` e `title="Escolha um produto primeiro"` quando travada; MagicUpGenerate.tsx: logo abaixo do bloco dos botões, quando `!prompt.trim() && !smartPrompt`, mostrar `<p id="motivo-gerar" className="text-caption text-muted-foreground text-right mt-1">Escreva um prompt ou escolha um produto para gerar.</p>` e ligar Gerar lote e Gerar com `aria-describedby="motivo-gerar"`; VideoMoodboard.tsx: criar `const falta = [!selectedTone && "o tom", !selectedMood && "a paleta de cores", selectedScenes.length === 0 && "um cenário"].filter(Boolean).join(", ")` e, acima do botão da linha 500, quando `!isComplete`, `<p id="motivo-moodboard" className="text-caption text-muted-foreground text-center mb-2">Falta escolher: {falta}.</p>`; `motivo-moodboard` existe só no texto de baixo; os botões das linhas 153 e 500 recebem `aria-describedby="motivo-moodboard"`, e, antes do botão da linha 153, a mesma frase aparece em `<span className="text-caption text-muted-foreground hidden lg:inline" aria-hidden="true">`, porque o botão desativado não mostra dica ao passar o mouse.
- Arquivos: `src/features/mockup/components/MockupTopBar.tsx`, `src/features/video/pages/VideoNew.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/video/pages/VideoMoodboard.tsx`
- Aceite: O comando devolve 3. A 1366 px, sem produto: em /mockup/new os botões Salvar, PDF e PNG HD e as etapas 2 e 3 têm `disabled = true` e o motivo aparece escrito; só com o produto, Salvar já funciona; escolhidos produto e área, os 5 ficam ativos e o motivo some. Em /video/new os passos 2 e 3 têm `disabled = true`. Em /magicup/generate e /video/moodboard há um texto visível dizendo o que falta, que some quando o botão fica ativo. Comando: `rg -o 'id="motivo-(acoes|gerar|moodboard)"' src/features -g '*.tsx' | wc -l` devolve hoje `0` e deve devolver `3`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E029, E061
- Status: [x]

<a id="e120"></a>

### E120 — Guardar prompt, passo e escolhas ao trocar de tela em Magic Up e Vídeo

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Escolher ou remover o produto apaga o prompt digitado, recarregar o Novo Vídeo no passo 2 volta ao passo 1 sem nada, e Editar abre Cinema e Moodboard zerados: 5 perdas em 5 arquivos.
- Usuário percebe: O que já foi escrito e escolhido continua lá ao trocar de produto, recarregar ou voltar para editar.
- Evidência: `src/features/magic-up/pages/MagicUpGenerate.tsx:345` · `src/features/magic-up/components/MagicUpLeftPanel.tsx:73` · `src/features/video/pages/VideoNew.tsx:139` · `src/features/video/pages/VideoNew.tsx:635` · `src/features/video/pages/VideoCinema.tsx:32` · `src/features/video/pages/VideoMoodboard.tsx:86` (2 pontos que apagam o prompt, 3 passos fora do endereço e 2 telas que ignoram a escolha guardada)
- Mudança: MagicUpGenerate.tsx: criar `const promptAutomatico = useRef("")` e guardar nele o texto toda vez que a tela preenche o campo sozinha (:122 e :345); :345 → `const anterior = promptAutomatico.current; const novo = buildSmartPrompt(product, selectedStyle, ""); promptAutomatico.current = novo; setPrompt((atual) => (!atual.trim() || atual === anterior ? novo : atual))`; a `setSelectedProduct` passada ao MagicUpLeftPanel, quando recebe `null`, limpa o campo só se ele ainda tiver o texto automático, para não sobrar o nome do produto antigo; MagicUpLeftPanel.tsx:73 → remover a linha `setPrompt("")`; o texto escrito pela pessoa fica no campo ao trocar ou tirar o produto; VideoNew.tsx:139 → trocar o `useState` de `step` por `useSearchParams`: `?step=product|config|preview`, com valor inválido ou sem produto valendo `product`; `setStep` grava o parâmetro sem `replace`, para o voltar do navegador ir ao passo anterior, preserva os outros parâmetros, inclusive `recipe`, e passa `{ state: location.state }` ao `setSearchParams`: sem isso a receita vinda da Inspiração viraria “link compartilhado” e seria registrada de novo; VideoNew.tsx:114 → ao escolher o produto (linhas 387-388), gravar `produto=<id>` e `step=config` em uma só chamada de `setSearchParams`, porque duas seguidas se apagam; com `produto` no endereço e nenhum escolhido na memória, buscar com `useProduct(id)`, já exportado por `@/features/mockup`, e usar o resultado como `selectedProduct`; enquanto busca, mostrar `<Spinner size="lg" label="Carregando produto" />`, da E113, no lugar do passo; se vier `null`, limpar o parâmetro e ficar no passo 1; VideoNew.tsx → guardar em `sessionStorage`, chave `video-new-draft`, um JSON com `aspectRatio, videoStyle, selectedTemplate, creationMode, aiPrompt, duration, selectedCharacter, motionPresetIds, promptOverride, startFrameUrl, endFrameUrl`, gravado em `useEffect` e lido no valor inicial de cada estado; a receita vinda da Inspiração (`remix`), o personagem vindo do Character Studio e o estilo sugerido pelo Moodboard têm prioridade sobre o guardado, e `characterId` não é guardado, porque só vale junto do personagem do Studio; JSON inválido é ignorado; apagar a chave quando `job?.id` aparecer, sinal de que a geração entrou na fila; os 2 links Editar (:303 e :333) levam `state={{ volta: location.search }}`, e VideoCinema.tsx:167 e VideoMoodboard.tsx:118 voltam para `/video/new` + esse texto, quando existir, para não perder o produto nem o passo; VideoCinema.tsx:31-40 → ler `const salvo = useCinemaStore((s) => s.preferences)` e iniciar `selectedPreset` com `GRADING_PRESETS.find((p) => p.id === salvo?.presetId) ?? GRADING_PRESETS[0]` e os demais com `salvo?.filters.temperature`, `.contrast`, `.saturation`, `.brightness`, `.vignette`, `salvo?.lighting`, `salvo?.letterbox` e `salvo?.grain`, cada um com o valor atual como reserva (`??`); VideoMoodboard.tsx:86-90 → ler `const salvo = useMoodboardStore((s) => s.preferences)` e iniciar com `salvo?.tone ?? null`, `salvo?.palette ?? null`, `salvo?.scenes ?? []`, `salvo?.customColors ?? []` e `salvo?.keywords ?? []`.
- Arquivos: `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/magic-up/components/MagicUpLeftPanel.tsx`, `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/VideoCinema.tsx`, `src/features/video/pages/VideoMoodboard.tsx`
- Aceite: O comando devolve 0. A 1366 px: em /magicup/generate, digitar um texto, escolher um produto e depois removê-lo mantém o texto, e com o campo vazio trocar de produto troca o texto automático; em /video/new, recarregar no passo 2 mantém passo, produto e formato, e o voltar do navegador no passo 3 vai ao passo 2; aplicar Golden Hour e clicar em Editar abre o Cinema com Golden Hour marcado, e Aplicar ao Vídeo volta ao mesmo passo e produto; o Moodboard reabre com o mesmo tom, paleta e cenários. Comando: `grep -hE 'setPrompt\(""\)|useState.(Tone|Mood) \| null.\(null\)|useState.GradingPreset.\(GRADING_PRESETS\[0\]\)|\[step, setStep\] = useState' src/features/magic-up/components/MagicUpLeftPanel.tsx src/features/video/pages/VideoNew.tsx src/features/video/pages/VideoCinema.tsx src/features/video/pages/VideoMoodboard.tsx | wc -l` devolve hoje `5` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E113
- Status: [x]

<a id="e121"></a>

### E121 — Dizer o que acontece nos formulários de acesso

- Onda: 7 Estados e retorno
- Tipo: Correção
- Problema: Nas 3 telas de acesso, o botão perde o nome durante o envio, a confirmação do link de senha some sozinha, um link vencido manda ao login sem 1 aviso, e a nova senha não pode ser vista nem abandonada.
- Usuário percebe: Quem entra ou troca a senha sabe o que está acontecendo e sempre tem como voltar.
- Evidência: `src/pages/Auth.tsx:64` · `src/pages/Auth.tsx:270` · `src/pages/ResetPassword.tsx:22` · `src/pages/ResetPassword.tsx:88` · `src/components/MfaChallenge.tsx:73` · `src/components/PasswordStrength.tsx:47` (3 botões de envio, 1 confirmação que some, 1 desvio sem aviso, 1 campo de senha sem mostrar, 3 textos com MFA e 2 títulos na mesma tela)
- Mudança: os 3 botões de envio (Auth.tsx:269-271, ResetPassword.tsx:104 e MfaChallenge.tsx:103): giro com o texto mantido já feito em E059, só conferir; Auth.tsx:60-64 → criar `const [sentTo, setSentTo] = useState("")`; no sucesso, `setSentTo(email)` no lugar do aviso e do `setMode("login")`; com `sentTo` preenchido, mostrar no lugar do formulário `<p role="status" className="text-body">Enviamos um link para {sentTo}. Confira também a caixa de spam.</p>` e o botão `variant="outline"` `Voltar ao login`, que limpa `sentTo` e volta ao modo de login; no modo de recuperação antes do envio, mostrar o mesmo botão `Voltar ao login` abaixo de Enviar link, se ainda não houver; ResetPassword.tsx:19-24 → antes do `navigate`, `toast.error("Link inválido ou vencido. Peça um novo em “Esqueceu a senha?”.", { id: "link-senha" })`, do `sonner`; o `id` evita aviso repetido; ResetPassword.tsx:86-95 → `type={showPassword ? "text" : "password"}`, `autoComplete="new-password"`, `className="pl-10 pr-10"` e o mesmo botão de olho de Auth.tsx:221-232, com `Mostrar senha` e `Ocultar senha`; ResetPassword.tsx:106 → depois de `</form>`, os dois dentro de um fragmento, `<button type="button" className="mt-4 block w-full text-center text-body text-primary hover:underline">Voltar ao login</button>`, que faz `await supabase.auth.signOut({ scope: "local" })` e `navigate("/auth", { replace: true })`: o link do e-mail já abre uma sessão e, sem encerrá-la, /auth mandaria a pessoa para o início; PasswordStrength.tsx:47 → `text-[10px]` vira `text-caption`; MfaChallenge.tsx:71 → remover o `h2`, porque a página já mostra o título; :73 → `Digite o código de 6 dígitos do seu aplicativo autenticador.`; :45-48 → aviso `Acesso confirmado.`, sem o título `Sucesso`; :31 → `setError("Não encontramos um autenticador nesta conta."); return;` no lugar do `throw`; :103 → `Verificar código`.
- Arquivos: `src/pages/Auth.tsx`, `src/pages/ResetPassword.tsx`, `src/components/MfaChallenge.tsx`, `src/components/PasswordStrength.tsx`
- Aceite: O comando devolve 0. A 375 e 1366 px: em /auth, com a rede lenta, o botão mostra o giro e continua escrito “Entrar”; pedir o link deixa na tela “Enviamos um link para {e-mail}” até a pessoa voltar; abrir /reset-password sem link mostra 1 aviso no login; com link válido, o botão de olho mostra a senha e Voltar ao login abre a tela de entrada; a tela do código tem 1 só título e nenhuma sigla MFA. Comando: `grep -c 'MFA' src/components/MfaChallenge.tsx` devolve hoje `3` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E029, E059
- Status: [x]

## Onda 8 — Navegação e acessibilidade

<a id="e122"></a>

### E122 — Fazer o Esc fechar só a camada aberta

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 1 ouvinte de teclado em todas as telas internas faz o Esc voltar de página: nas 4 camadas testadas na OS e em Clientes, fechar uma janela ou lista também trocou de tela, e com nada aberto o Esc sai do formulário e perde a edição.
- Usuário percebe: Apertar Esc fecha a janela e a pessoa continua na mesma tela, com o que estava fazendo.
- Evidência: `src/components/Breadcrumbs.tsx:36` · `src/components/Breadcrumbs.tsx:44` · `src/components/Breadcrumbs.tsx:47` · `src/components/BackButton.tsx:23` (1 ouvinte global em 1 arquivo, ativo em todas as telas internas menos o início)
- Mudança: Breadcrumbs.tsx: remover inteiro o `useEffect` que ouve `keydown` (linhas 34 a 49), a linha `const navigate = useNavigate();` e os imports `useEffect` e `useNavigate`, que ficam sem uso; não pôr nenhuma condição no lugar: sem camada aberta, Esc não faz nada; BackButton.tsx:23: `Voltar (Esc)` → `Voltar`; a Pré-visualização (DamPreviewPage) tem o próprio Esc, em `use-preview-shortcuts.ts`, que volta à Biblioteca: ele e a dica `(Esc)` ficam, mas a linha 34 vira `if (detailAsset || e.defaultPrevented) return;`, para o Esc que fechou um menu ou janela não sair também da tela; manter o Esc das janelas, menus, listas e calendário, que já fecham só a si mesmos; ajustar o teste do componente que esperar o Esc voltando de página, se houver.
- Arquivos: `src/components/Breadcrumbs.tsx`, `src/components/BackButton.tsx`, `src/features/dam/hooks/use-preview-shortcuts.ts`
- Aceite: O comando devolve 0. A 1366 px, abrir e fechar com Esc: menu “…” e exclusão em /mockup/service-orders, lista de técnica em /mockup/service-order, janela Novo cliente em /clients e painel de notificações. Nas 5 vezes a camada fecha e o endereço não muda. Em /mockup/editor e /video/new, Esc com nada aberto não troca de tela. Em /dam/preview, Esc com um menu aberto só fecha o menu, e com nada aberto volta à Biblioteca. Comando: `grep -c '"Escape"' src/components/Breadcrumbs.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e123"></a>

### E123 — Trocar o menu do celular por gaveta que responde ao toque

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: A 375 px, qualquer toque dentro do menu o fecha: abrir módulo, notificações e Sair não funcionam (3 de 3 ações testadas), e o botão que abre o menu mede 40 px, abaixo dos 44 do toque.
- Usuário percebe: No celular dá para abrir os módulos, ver as notificações e sair da conta.
- Evidência: `src/components/AppLayout.tsx:121` · `src/components/AppLayout.tsx:99` · `src/components/AppLayout.tsx:111` · `src/components/AppLayout.tsx:119` (1 gaveta feita à mão, em todas as telas internas no celular)
- Mudança: AppLayout.tsx: o bloco da gaveta (`AnimatePresence` com os 2 `motion.div`, linhas 104 a 127) → `<Sheet open={mobileOpen} onOpenChange={setMobileOpen}><SheetContent side="left" className="w-60 p-0"><SheetTitle className="sr-only">Menu</SheetTitle><AppSidebar naGaveta /></SheetContent></Sheet>`, de `src/components/ui/sheet.tsx`, que já traz véu, foco preso, Esc e devolução do foco; remover o `div` da linha 121 que fechava em qualquer toque; fechar só ao trocar de tela, com `useEffect(() => setMobileOpen(false), [location.pathname])`, ao tocar em um link do menu, inclusive o da tela já aberta (`onClick` no `SheetContent` que fecha quando `(e.target as HTMLElement).closest("a")`), ao tocar no véu, no botão de fechar ou com Esc; AppSidebar.tsx: criar a propriedade opcional `naGaveta?: boolean`; quando true, a raiz troca `fixed left-0 top-0 z-40 h-screen touch-none` por `relative h-full w-60` (e deixa de usar `w-[var(--app-sidebar)]`, se a E003 já estiver no ar), o cabeçalho com a marca ganha `pr-12` para não ficar sob o botão de fechar, fica sempre aberta em 240 px e não mostra o botão de recolher; sem ela, nada muda no computador; o botão do menu (linhas 96 a 102, ou o que a E027 tiver posto na barra superior) → `<Button variant="outline" size="icon" className="h-11 w-11" aria-label="Abrir menu" aria-expanded={mobileOpen} aria-haspopup="dialog" onClick={() => setMobileOpen(true)}><Menu className="h-4 w-4" aria-hidden="true" /></Button>`, no mesmo lugar em que estiver; a confirmação de Sair e o painel de notificações abrem por cima da gaveta, que continua aberta; para a lista de avisos rolar com o dedo por cima da gaveta, o AppSidebar passa `naGaveta` ao NotificationPanel, que o usa em `<Popover modal={naGaveta}>`; tirar os imports de `AnimatePresence` e `motion` só se não sobrar uso no arquivo.
- Arquivos: `src/components/AppLayout.tsx`, `src/components/AppSidebar.tsx`, `src/components/NotificationPanel.tsx`
- Aceite: O comando devolve 0. A 375x812, em / e em /mockup/service-orders: tocar em Magic Up abre os itens e o menu continua aberto; tocar no sino mostra o painel; tocar em Sair mostra a confirmação; tocar em Clientes abre a tela e fecha o menu. Com o menu aberto há 1 `[role=dialog]` com nome “Menu”, Esc fecha sem trocar de tela e o foco volta ao botão, que mede 44x44 px. Comando: `grep -c 'onClick={() =. setMobileOpen(false)}' src/components/AppLayout.tsx` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E002
- Status: [x]

<a id="e124"></a>

### E124 — Fazer o menu recolhido navegar e lembrar o estado

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Com o menu recolhido em 64 px, clicar nos 4 ícones de módulo não faz nada e sobram 0 links de tela; além disso, a cada recarga ele volta a 240 px.
- Usuário percebe: Dá para trabalhar com o menu recolhido, e ele continua do jeito que a pessoa deixou.
- Evidência: `src/components/AppSidebar.tsx:165` · `src/components/AppSidebar.tsx:131` · `src/components/AppLayout.tsx:21` (4 de 4 módulos sem ação e 2 estados que se perdem, em 2 arquivos)
- Mudança: AppSidebar.tsx:131 e AppLayout.tsx:21 → `useState(() => localStorage.getItem("promo.sidebar-collapsed") === "1")`, com a leitura dentro de `try/catch` que devolve false; AppSidebar.tsx: criar `mudarRecolhido(valor: boolean)`, que faz `setCollapsedState(valor)`, `onCollapseChange?.(valor)` e grava `"1"` ou `"0"` na mesma chave, também com `try/catch`; o botão de recolher (por volta da linha 459) passa a chamar `mudarRecolhido(!collapsed)`; AppSidebar.tsx:165 → `onClick={() => { if (collapsed) { mudarRecolhido(false); setExpandedModule(mod.id); } else toggleModule(mod.id); }}`: o clique no ícone abre o menu já no módulo escolhido; recolhido, cada módulo mantém a dica e o `aria-label` que já tem; com `naGaveta` (E123), o estado guardado é ignorado: no celular a gaveta abre sempre em 240 px.
- Arquivos: `src/components/AppSidebar.tsx`, `src/components/AppLayout.tsx`
- Aceite: O comando devolve 0. A 1366x768: recolher (o menu mede 64 px), recarregar e continuar em 64 px, com o conteúdo começando em x = 64; clicar no ícone do Magic Up leva o menu a 240 px com os 6 itens do Magic Up à mostra; recarregar mantém 240 px. A 375 px o menu abre com 240 px mesmo com o recolhido guardado. Comando: `grep -c 'collapsed ? undefined' src/components/AppSidebar.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E123
- Status: [x]

<a id="e125"></a>

### E125 — Marcar no menu só a tela atual e levá-la à vista

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: O Dashboard aparece aceso em todas as telas, e a 1366x768 o item da tela aberta fica fora da parte visível do menu em 24 das 29 telas que têm item ativo.
- Usuário percebe: O menu mostra sempre onde a pessoa está, sem precisar rolar para procurar.
- Evidência: `src/components/AppSidebar.tsx:161` · `src/components/AppSidebar.tsx:133` · `src/components/AppSidebar.tsx:278` · `src/components/AppSidebar.tsx:385` · `src/pages/Settings.tsx:403` (1 teste errado que afeta todas as telas, 5 links do rodapé sem marca e 1 controle de tema sem estado escrito)
- Mudança: AppSidebar.tsx: criar `itemAtivo(path)` = `pathname === path || (path !== "/" && pathname.startsWith(path + "/"))`; entre os itens que casam, vale só o de caminho mais longo, para /dam/trash não acender também a Biblioteca; exceções: `/mockup/service-order` conta como `/mockup/service-orders` e `/mockup/editor` como `/mockup/drafts`; :161 → `const isActive = mod.children.some((c) => itemAtivo(c.path))`; assim, /clients, /dam e /catalog acendem Mockup Studio, e o Dashboard só acende em `/` e `/dashboard/*`; :278 → `const childActive = itemAtivo(child.path)`; :133-138 → o valor inicial de `expandedModule` passa a ser o módulo que tem o item ativo, ou `null` quando nenhum tem, e um `useEffect` em `location.pathname` abre esse módulo quando a tela muda de módulo; não fecha o que a pessoa abriu se a tela nova não for de nenhum módulo; no `Link` do filho, guardar a referência do ativo e, em `useEffect` por `location.pathname` e `expandedModule`, chamar `scrollIntoView({ block: "nearest" })` depois dos 200 ms da animação de abrir; rodapé (:384 a :427), nos links de /settings, /organization, /integrations, /audit e /docs: trocar `Link` por `NavLink` com `className={({ isActive }) => cn(base, isActive && "bg-sidebar-accent text-sidebar-accent-foreground")}`; o `NavLink` já põe `aria-current="page"`; importar `cn` de `@/lib/utils`; Settings.tsx:403 → trocar o `ThemeToggle` por `<ToggleGroup type="single" aria-label="Tema">` com dois itens, `Claro` (ícone `Sun`) e `Escuro` (ícone `Moon`), ícones em `h-4 w-4`, ligados ao `theme` e ao `setTheme` do `useTheme` de `@/components/ThemeProvider`; ignorar valor vazio, para nunca ficar sem tema; tirar o import do `ThemeToggle`, que fica sem uso nesse arquivo. O botão do rodapé do menu continua.
- Arquivos: `src/components/AppSidebar.tsx`, `src/pages/Settings.tsx`
- Aceite: O comando devolve 0. A 1366x768, em /, /clients, /dam, /dam/trash, /mockup/service-order, /video/new e /settings: há no máximo 1 módulo aceso, exatamente 1 elemento do menu (aberto em 240 px) com `aria-current="page"`, e ele está inteiro dentro da área visível da navegação. Ir do Dashboard para Novo Vídeo pelo atalho abre Video Studio no menu. Em /settings, o tema em uso aparece marcado pelo nome. Comando: `grep -c 'location.pathname.startsWith(mod.path)' src/components/AppSidebar.tsx` devolve hoje `1` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e126"></a>

### E126 — Escrever a trilha em português, sem código nem link quebrado

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 20 das 39 telas com trilha mostram o trecho cru do endereço em inglês, 3 mostram um código de 36 caracteres, e 3 links da trilha levam a “Página não encontrada”.
- Usuário percebe: O caminho no topo diz onde a pessoa está com o mesmo nome que ela vê no menu, e todos os links funcionam.
- Evidência: `src/components/Breadcrumbs.tsx:70` · `src/components/Breadcrumbs.tsx:69` · `src/components/Breadcrumbs.tsx:77` · `src/components/CommandPalette.tsx:62` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:96` · `src/features/catalog/pages/CatalogPage.tsx:160` (20 trechos sem nome, 3 endereços sem rota ligados em 5 telas, 3 telas com código e 5 telas com nome diferente entre menu, busca e título)
- Mudança: Criar `src/components/nav-items.ts` e mover para lá a lista `modules` do AppSidebar.tsx (linhas 45 a 125), mais `rodape` com Configurações /settings, Organização /organization, Integrações /integrations, Auditoria /audit e Documentação /docs; o AppSidebar importa as duas; rótulos, ordem e ícones do menu não mudam; no mesmo arquivo, exportar `montarTrilha(pathname, nomeCliente?)`, que devolve `{ rotulo: string; to?: string }[]`; a regra geral é o nome do módulo ligado ao caminho do módulo + o nome do item do menu, sem link, por ser a tela atual; telas do rodapé têm só o próprio nome; casos fora do menu: `/mockup/service-order` → Mockup Studio › Ordens de Serviço (link) › Ordem de Serviço; `/mockup/editor` → Mockup Studio › Editor; `/clients/:id/brand` → Mockup Studio › Clientes (link) › {nome do cliente} (texto) › Guia da marca; `/clients/:id/brand/history` → o mesmo, com Guia da marca como link e Histórico no fim; `/audit/event/:id` → Auditoria (link) › Evento; caminho desconhecido não mostra trecho nenhum; em Breadcrumbs.tsx, trocar `LABEL_MAP` e o `segments.map` por essa lista; o nome do cliente vem de `useClients`, o mesmo gancho de BrandGuidelinesPage.tsx:245, chamado com `null` fora de `/clients/:id/…` para não buscar clientes em todas as telas, e enquanto carrega aparece `Cliente`; item sem `to` é `<span>`; o último recebe `aria-current="page"`; o `ChevronRight` e o `Home` recebem `aria-hidden="true"`; em CommandPalette.tsx, usar os nomes do menu: Catálogo de Produtos → Catálogo; Gerar Imagem IA → Gerar Imagem; Feed de Inspiração → Inspiração; Histórico Mockup, Histórico Magic Up e Histórico Vídeo → Histórico; Fila de Jobs Magic Up → Fila de Jobs; Estilos Magic Up → Estilos; o grupo já diz de qual módulo é; no título das telas (`title` do `PageHeader` ou `PageTitle`, desde a E068), repetir o nome do menu: ServiceOrderDashboard.tsx:96 → Dashboard OS; CatalogPage.tsx:160 → Catálogo; MagicUpGenerate.tsx:143 → Gerar Imagem; MagicUpJobs.tsx:100 → Fila de Jobs; MagicUpHistory.tsx:211 → Histórico; MagicUpFavorites.tsx:40 → Favoritos; MagicUpStyles.tsx:110 → Estilos; VideoInspiration.tsx:226 → Inspiração; VideoNew.tsx:232 → Novo Vídeo; VideoMoodboard.tsx:148 → Moodboard; VideoPhotodump.tsx:128 → Photodump; MockupTopBar.tsx:51 → Novo Mockup; MockupCompare.tsx:163 → Comparador; MockupHistory.tsx:29 → Histórico; DamLibraryHeader.tsx:85 → Biblioteca (DAM); DamTrashPage.tsx:96 → Lixeira; DamPreviewPage.tsx:363 → Preview de Assets; DashboardWidgetsPage.tsx:94 → Widgets; DashboardAnalyticsPage.tsx:111 → Analytics; BrandGuidelinesPage.tsx:522 → Guia da marca; ArchitectureDocs.tsx:19 → Documentação; OrganizationPage.tsx:100 → Organização; IntegrationsPage.tsx:18 → Integrações; AuditLogPage.tsx:183 → Auditoria; MockupTemplates.tsx:77 → Templates; VideoHistory.tsx:61-63 → Histórico.
- Arquivos: `src/components/nav-items.ts (novo)`, `src/components/Breadcrumbs.tsx`, `src/components/AppSidebar.tsx`, `src/components/CommandPalette.tsx`, `rg -l '<h1|<PageHeader|<PageTitle' src/pages src/features --glob '*.tsx' (só os 26 arquivos citados)`
- Aceite: O comando devolve 0. A 1366 px, abrir cada rota de App.tsx com trilha: nenhum trecho em minúsculas de inglês (dam, trash, audit, brand…), nenhum código de 36 caracteres, 1 item com `aria-current="page"`, e todo link da trilha responde uma tela que existe. Em /clients/:id/brand aparece o nome do cliente. Menu, busca, trilha e título têm o mesmo texto nas telas do menu, menos no início, que mostra a saudação. Comando: `grep -c 'LABEL_MAP' src/components/Breadcrumbs.tsx` devolve hoje `2` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E068
- Status: [x]

<a id="e127"></a>

### E127 — Deixar uma só trilha e um só voltar por tela

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 2 telas da marca mostram duas trilhas empilhadas e 7 telas têm dois botões de voltar; no guia da marca, o título só começa a 176 px do topo.
- Usuário percebe: Fica um só caminho e um só botão de voltar, e o conteúdo começa mais alto na tela.
- Evidência: `src/features/dam/pages/BrandGuidelinesPage.tsx:497` · `src/features/dam/pages/BrandHistoryPage.tsx:120` · `src/features/service-orders/components/ServiceOrderTopBar.tsx:64` · `src/features/mockup/components/EditorTopBar.tsx:56` · `src/pages/ArchitectureDocs.tsx:14` · `src/components/BackButton.tsx:16` (2 trilhas a mais em 2 arquivos e 6 botões de voltar a mais em 6 arquivos)
- Mudança: BrandGuidelinesPage.tsx: remover o `<Breadcrumb>` (linhas 497-513) e o botão Clientes (linhas 517-521); BrandHistoryPage.tsx: remover o `<Breadcrumb>` (linhas 120-138); ServiceOrderTopBar.tsx: remover o botão de voltar (linhas 61-68); EditorTopBar.tsx: já feito em E086; ArchitectureDocs.tsx: já feito em E106; AuditEventDetailPage.tsx: remover o botão das linhas 182-185 e a função `goBack`, se ficar sem uso; tirar os imports e o `useNavigate` que ficarem sem uso em cada arquivo; BackButton.tsx: `onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(telaMae))}`, em que `telaMae` é o último item com link da trilha da E126, ou `/` quando não houver; assim o botão funciona também em link aberto direto, inclusive nas telas que ajustam o próprio endereço ao abrir; o `aria-label` passa a `Voltar`; Breadcrumbs.tsx: não mostrar o `BackButton` em `/dam/preview`, onde fica a seta da própria tela (DamPreviewPage.tsx:353), que guarda os filtros da Biblioteca; se a E115 já estiver no ar, conferir que o voltar da trilha também abre o aviso de alteração não salva.
- Arquivos: `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/features/dam/pages/BrandHistoryPage.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/audit/pages/AuditEventDetailPage.tsx`, `src/components/BackButton.tsx`, `src/components/Breadcrumbs.tsx`
- Aceite: O comando devolve 0. A 1366 px, em /clients/:id/brand, /clients/:id/brand/history, /mockup/service-order, /mockup/editor, /docs, /audit/event/:id e /dam/preview: 1 `nav` de trilha e 1 botão ou link de voltar por tela. Em /clients/:id/brand o título começa em y ≤ 96. Abrir a OS por link direto e clicar em voltar leva a Ordens de Serviço. Comando: `rg '<Breadcrumb\b' src --glob '*.tsx' --glob '!src/components/ui/**' | wc -l` devolve hoje `2` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E086, E106, E126
- Status: [x]

<a id="e128"></a>

### E128 — Abrir a OS certa ao clicar na notificação e ajustar o sino

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Clicar no aviso de uma OS abre “Página não encontrada”, e o contador fica 24 px à direita do sino, que sai com 24 px em vez de 16.
- Usuário percebe: Clicar em uma notificação abre a OS citada, e o número de avisos fica junto do sino.
- Evidência: `src/components/NotificationPanel.tsx:230` · `src/components/NotificationPanel.tsx:241` · `src/components/NotificationPanel.tsx:246` · `src/components/NotificationPanel.tsx:72` · `src/features/organization/components/RecentIncidentsPanel.tsx:255` (1 destino errado, usado por todo aviso de OS; 1 sino, visível em todas as telas internas; 2 listas com não lido só pela cor)
- Mudança: NotificationPanel.tsx:230 → ``navigate(`/mockup/service-order?edit=${n.osId}`)``, o mesmo endereço usado na lista de OS; :239 → `className="flex items-center justify-center p-2 rounded-lg …"`, sem `relative` e com o resto das classes igual (se a E056 já tiver fixado `h-8 w-8`, manter essa medida); envolver o sino e o contador em `<span className="relative">`; :241 → `w-4.5 h-4.5` vira `w-4 h-4`; :246 → `-top-0.5 -right-0.5` vira `-top-2 -right-2.5`, e `text-[10px]` vira `text-caption`; :238 → `Notificações (1 não lida)` no singular e `(N não lidas)` no plural; :68-147 → o item vira `<motion.li>`, sem `role="listitem"`, `tabIndex` nem `onKeyDown`, com um `<button type="button" className="w-full text-left …">` dentro, que recebe o `onClick`, o `aria-label` e as classes de hoje; a lista da linha 290 continua sendo a `div` que rola, com `data-notif-scroll`, sem `role="list"` nem `aria-labelledby`; dentro dela, um `<ul className="space-y-0.5" aria-labelledby="notif-heading">` envolve só os avisos; o vazio e o carregar mais ficam fora do `<ul>` e dentro da `div`, senão a carga automática para de funcionar; manter os `data-testid` e `data-event-type` no botão; :105 → a linha do título fica `font-semibold` quando não lida e `font-normal` quando lida; o ponto colorido continua; o `aria-label` de hoje já diz “(não lida)”, então não repetir em texto oculto; RecentIncidentsPanel.tsx:255 → o ponto passa a `w-2 h-2` com `aria-hidden="true"`, seguido de `<span className="sr-only">Não lido</span>`, e o texto principal da linha fica `font-semibold` quando não lido.
- Arquivos: `src/components/NotificationPanel.tsx`, `src/features/organization/components/RecentIncidentsPanel.tsx`
- Aceite: O comando devolve 0. A 1366 px, clicar ou teclar Enter em um aviso de OS abre /mockup/service-order?edit=<id> com o número daquela OS. O sino mede 16x16 px e o contador encosta nele (distância horizontal ≤ 0) com o menu aberto e recolhido. O leitor de tela anuncia cada aviso como botão e diz “não lida”. Comando: ``grep -c 'navigate(`/service-orders/' src/components/NotificationPanel.tsx`` devolve hoje `1` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: E029
- Status: [x]

<a id="e129"></a>

### E129 — Achar todas as telas na busca rápida

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: A busca rápida lista 20 telas e deixa de fora 14 das 34 do menu: procurar “clientes”, “biblioteca” ou “auditoria” responde “Nenhum resultado encontrado”.
- Usuário percebe: Digitar o nome de qualquer tela leva direto a ela, e o atalho mostrado é o do teclado da pessoa.
- Evidência: `src/components/CommandPalette.tsx:35` · `src/components/AppSidebar.tsx:86` · `src/components/AppSidebar.tsx:355` · `src/components/KeyboardShortcutsDialog.tsx:10` · `src/components/ui/command.tsx:26` · `src/hooks/use-onboarding-tour.ts:59` (14 telas ausentes e 8 menções ao símbolo do Mac em 4 arquivos)
- Mudança: CommandPalette.tsx:35-71 → apagar a lista `pages` e montá-la a partir de `src/components/nav-items.ts`, criado na E126: um grupo por módulo, com os itens do menu, e o grupo Navegação com os 5 do rodapé; somar `value` com nome + grupo + palavras de apoio sem acento, para achar por outro nome: Biblioteca (DAM) → `arquivos dam`; Preview de Assets → `pre-visualizacao arquivos`; Lixeira → `excluidos`; Templates → `modelos`; Fila de Jobs → `fila de geracoes`; Dashboard OS → `painel ordens de servico`; Clientes, Coleções, Organização, Integrações, Auditoria e Documentação → a forma sem acento do próprio nome; CommandPalette.tsx: ouvir o evento `promo-open-palette` no `window` e abrir, do mesmo jeito que `promo-open-shortcuts` faz no AppLayout; AppSidebar.tsx:350-357 → a dica vira `<button type="button" onClick={() => window.dispatchEvent(new Event("promo-open-palette"))} aria-label="Abrir busca rápida" className="w-full h-9 px-3 flex items-center justify-between rounded-lg text-caption text-sidebar-foreground hover:bg-sidebar-accent/50 focus-visible:ring-2 focus-visible:ring-ring">Busca rápida<kbd>{tecla} K</kbd></button>`, sem `aria-hidden`; recolhido, mostrar só o ícone `Search` em `h-4 w-4` com o mesmo nome; como a E056 já juntou os ícones do rodapé em uma linha só, o botão entra nela como primeiro ícone (`Search` em `h-4 w-4`, botão `h-8 w-8`, dica `Busca rápida · {tecla} K`), a linha já tem espaço para 5 botões e a dica de Atalhos volta a `Atalhos de teclado`; criar `src/lib/tecla-atalho.ts` com `export const tecla = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"` e usar no lugar dos 5 `"⌘"` de KeyboardShortcutsDialog.tsx (linhas 10 a 15), do menu, de use-onboarding-tour.ts:59 e de MockupRightPanel.tsx:525; `"⇧"` vira `Shift` fora do Mac; na linha 10, tirar `(Command Palette)`; ui/command.tsx: `CommandDialog` recebe `title?: string`, com `Busca rápida` como padrão, e mostra `<DialogTitle className="sr-only">{title}</DialogTitle>` dentro do `DialogContent`.
- Arquivos: `src/components/CommandPalette.tsx`, `src/components/AppSidebar.tsx`, `src/components/KeyboardShortcutsDialog.tsx`, `src/components/ui/command.tsx`, `src/hooks/use-onboarding-tour.ts`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/lib/tecla-atalho.ts (novo)`
- Aceite: O comando devolve 1. A 1366 px, Ctrl+K e digitar clientes, biblioteca, auditoria, organização, integra, lixeira, coleções e documenta: nos 8 casos a tela certa é o primeiro item e Enter a abre. As 34 telas do menu aparecem na lista sem filtro. Clicar em Busca rápida no menu abre a janela, que tem nome acessível “Busca rápida”. No Windows, a janela de atalhos e o menu mostram Ctrl. Comando: `grep -c 'nav-items' src/components/CommandPalette.tsx` devolve hoje `0` e deve devolver `1`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: E029, E056, E126
- Status: [x]

<a id="e130"></a>

### E130 — Dar nome a todos os botões que só têm ícone

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 36 dos 159 botões só com ícone não têm nome nenhum, em 21 arquivos, inclusive as setas de página da lista de OS, e outros 7 dependem só da dica do mouse.
- Usuário percebe: Quem usa leitor de tela ou passa o mouse descobre o que cada ícone faz antes de clicar.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:627` · `src/features/mockup/components/MockupTopBar.tsx:82` · `src/features/dam/pages/DamLibraryPage.tsx:178` · `src/features/dam/pages/BrandGuidelinesPage.tsx:593` · `src/features/organization/pages/OrganizationPage.tsx:301` · `src/features/video/pages/VideoMoodboard.tsx:334` (36 botões sem nome em 21 arquivos, 7 só com dica em 5 arquivos e 2 com o mesmo nome em toda linha)
- Mudança: Pôr `aria-label` e `title` iguais em cada botão, e `aria-hidden="true"` no ícone: paginação → a da lista de OS e a do ProductPicker já feitas em E071; MagicUpProductPickerModal.tsx:116 e :128 `Ir para página anterior` e `Ir para próxima página`, os mesmos nomes da E071; limpar e fechar → ProductPicker.tsx:94 já feito em E064; MagicUpProductPickerModal.tsx:52, MagicUpHistoryDetail.tsx:32 e MagicUpLeftPanel.tsx:70 já feitos em E061; VideoNew.tsx:305 `Remover moodboard` e :335 `Remover cinema`; favoritar e excluir → MagicUpHistory.tsx:536 e MagicUpFavorites.tsx:118 `Favoritar` ou `Remover dos favoritos`, conforme o estado; MagicUpHistory.tsx:547 e MagicUpFavorites.tsx:129 `Excluir imagem`; CharacterStudio.tsx:248 `Favoritar {char.name}` ou `Remover {char.name} dos favoritos`; CharacterStudio.tsx:355 `Excluir {selectedChar.name}`; VideoHistory.tsx:191 `Excluir {video.name}`; AuditAlertsManager.tsx:210 `Excluir regra {r.name}`; InspirationGallery.tsx:89 `Copiar prompt`; VideoMoodboard.tsx:240 `Remover cor {c}`, :318 `Adicionar palavra-chave`, :334 já feito em E073 e :358 `Remover imagem de referência {i + 1}`; MockupTopBar.tsx:75 `Desfazer` com ``title={`Desfazer (${tecla}+Z)`}`` e :84 `Refazer` com ``title={`Refazer (${tecla}+Y)`}``, com `tecla` de src/lib/tecla-atalho.ts (E129); DamLibraryPage.tsx:178 `Ver em grade` e :181 `Ver em lista`, os dois com `className="data-[state=on]:bg-primary/15 data-[state=on]:text-primary"`; AssetPicker.tsx:273 e :281 com os mesmos nomes e `aria-pressed={view === "grid"}` e `aria-pressed={view === "list"}`; BrandGuidelinesPage.tsx:593 `Remover logo`; :620 ganha o texto `Adicionar` ao lado do ícone e `aria-label="Adicionar fonte"`, e o botão das 2 seções de cores (linhas 131-138) mostra o mesmo texto `Adicionar`, mantendo o `aria-label` que já tem; `Atualizar` em LongRunningTxnsPanel.tsx:139, RecentIncidentsPanel.tsx:141, TableBloatPanel.tsx:108 e UnusedIndexesPanel.tsx:63; os 7 que só têm `title` ganham `aria-label` com o mesmo texto: ThemeToggle.tsx:9 (já feito em E056), MockupRightPanel.tsx:154, LiveActivityPanel.tsx:234 (`Cancelar consulta`) e :249 (`Encerrar sessão`), LongRunningTxnsPanel.tsx:227, VacuumHealthPanel.tsx:168 e :192, os dois últimos com o nome da tabela no fim; nomes repetidos → OrganizationPage.tsx:301 `Remover membro {8 primeiros caracteres mostrados na linha}`; AuditFilters.tsx:360 já feito em E073.
- Arquivos: `src/components/ThemeToggle.tsx`, `rg -l 'size="(icon|sm)"|<button' src/features --glob '*.tsx' (só as linhas citadas em mudanca)`
- Aceite: O comando devolve 0. Na tela, a 1366 px, em /mockup/service-orders, /mockup/new, /dam, /magicup/history, /video/moodboard, /clients/:id/brand e /organization: todo `button` sem texto visível tem nome acessível não vazio, e não há dois botões da mesma lista com o mesmo nome de excluir ou remover. Comando: `rg -U --pcre2 -c --no-filename '(?s)<(Button|button|ToggleGroupItem)\b(?:(?!aria-label|title=|\x3e\s*<).)*\x3e\s*<[A-Z]\w+\s+className="[^"]*"\s*(aria-hidden="true"\s*)?/\x3e\s*</(Button|button|ToggleGroupItem)\x3e' src --glob '*.tsx' --glob '!**/*.test.*' --glob '!src/components/ui/**' | awk '{s+=$1} END {print s+0}'` devolve hoje `22` e deve devolver `0`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E061, E064, E071, E073, E129
- Status: [x]

<a id="e131"></a>

### E131 — Dar nome a campos, filtros e controles deslizantes e dizer o que está marcado

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 32 campos só têm o texto de exemplo, que some ao digitar; 15 listas de seleção e os 13 controles deslizantes não têm nome; e a maioria dos botões de escolha mostra o que está marcado só pela cor.
- Usuário percebe: Cada campo e cada controle diz o que é e se está ligado, também para quem usa leitor de tela.
- Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:405` · `src/features/service-orders/pages/ServiceOrder.tsx:787` · `src/features/mockup/components/EditorRightPanel.tsx:584` · `src/features/mockup/components/EditorRightPanel.tsx:573` · `src/features/magic-up/pages/MagicUpGenerate.tsx:252` · `src/components/LayoutPopover.tsx:42` (32 campos em 27 arquivos, 15 seletores em 12 arquivos, 13 deslizantes em 4 arquivos, 28 rótulos soltos nos 2 painéis de mockup, 3 interruptores na OS e pelo menos 16 grupos de escolha sem estado)
- Mudança: ui/slider.tsx: repasse do nome ao `SliderPrimitive.Thumb` já feito em E065; nos 13 `<Slider`, pôr `aria-label` como primeira propriedade: EditorRightPanel.tsx:587 `Opacidade do logo`, :620 `Intensidade da sombra`, :687 `Escala`, :702 `Rotação`, :814 `Opacidade da marca d'água`, :831 `Escala da marca d'água`, :871 `Compressão`; MockupRightPanel.tsx:371 `Opacidade do logo`, :395 `Intensidade da sombra`, :470 `Escala`, :483 `Rotação`; CharacterCreator.tsx:149 `Consistência do personagem`; VideoCinema.tsx:371 `{ctrl.label}`; nos 2 painéis de mockup, rótulos soltos e nome dos grupos de botões já feitos em E065; só conferir; campos com rótulo visível novo (`Label` ligado por `htmlFor`): ClientApprovalPage.tsx:405 `Comentário (opcional)`, se a E093 ainda não o tiver posto; ServiceOrder.tsx:825 `Observações`; CatalogDialogs.tsx:224 `Nome da categoria` e :229 `Descrição`; SavedSearchesMenu.tsx:452 `Nome da busca`; CharacterCreator.tsx:68, só ligar o rótulo que já existe; buscas: o nome vai na prop `label` do `SearchField` (E064), só conferir: `Buscar produto` em ProductPicker.tsx:84, CatalogPage.tsx:188, MagicUpProductPickerModal.tsx:65, MockupProductStep.tsx:42, VideoNew.tsx:359 e VideoPhotodump.tsx:165; `Buscar cliente` em ClientsPage.tsx:222; `Buscar arquivo` em AssetPicker.tsx:233 e DamLibraryPage.tsx:153; `Buscar versão` em AssetVersionHistory.tsx:101; `Buscar na lixeira` em DamTrashPage.tsx:142; `Buscar inspiração` em InspirationGallery.tsx:40; `Buscar nos favoritos` em MagicUpFavorites.tsx:62; `Buscar no histórico` em MagicUpHistory.tsx:353 e VideoHistory.tsx:124; `Buscar prompt` em MagicUpPrompts.tsx:266; `Buscar mockup` em MockupHistory.tsx:41; `Buscar modelo` em MockupTemplates.tsx:90; `Buscar ordem de serviço` em ServiceOrderList.tsx:336; `Buscar personagem` em CharacterStudio.tsx:220; outros campos, com `aria-label`: AuditFilters.tsx:214 `ID do registro`; TagChipsInput.tsx:159 `Adicionar tag`; BrandGuidelinesPage.tsx:635 `Nome da fonte {i + 1}`, :646 `Uso da fonte {i + 1}`, :657 `Link da fonte {i + 1}`, :717 `O que fazer com a marca`, :755 `O que evitar com a marca`; MagicUpGenerate.tsx:182 `Prompt da imagem`; VideoNew.tsx:590 `Descrição do vídeo`; VideoMoodboard.tsx:310 `Nova palavra-chave`; SavedSearchesMenu.tsx:332 `Novo nome da busca`; seletores, com `aria-label` no `SelectTrigger`: AuditFilters.tsx:179 `Filtrar por tabela` e :197 `Filtrar por usuário`; CatalogPage.tsx:195 `Filtrar por categoria`; AssetAuditTrail.tsx:305 `Filtrar por usuário`; AssetPicker.tsx:246 `Filtrar por tipo` e :259 `Filtrar por cliente`; AssetVersionHistory.tsx:110 `Filtrar por autor` e :126 `Ordenar versões`; MockupCompare.tsx:134 já feito em E065; BrandRecommendationPanel.tsx:82 `Filtrar por cliente`; LastHourOverviewPanel.tsx:133 e RecentIncidentsPanel.tsx:130 `Período`; OrganizationPage.tsx:282 `Papel do membro {8 primeiros caracteres da linha}`; ServiceOrderTopBar.tsx:96 `Situação da OS`; MagicUpHistory.tsx:404 `Filtrar por produto`; ServiceOrder.tsx:786, :793 e :800 → `<Label htmlFor="os-material-evento" className="flex-1 cursor-pointer">` com `<Switch id="os-material-evento">`, e o mesmo com `os-aprovar-primeira-peca` e `os-faz-parte-kit`; estado marcado: somar `aria-pressed={mesma condição que já troca a cor}` em EditorRightPanel.tsx:571, :597, :607, :658, :724, :757, :779 e :795; nos grupos iguais e no botão :383 de MockupRightPanel.tsx; MagicUpLeftPanel.tsx:132 e :148; InspirationGallery.tsx:50; MagicUpPrompts.tsx:287; MagicUpJobs.tsx:112 e :130; VideoNew.tsx:609 e nos grupos de formato, estilo, modelo e duração; VideoMoodboard.tsx:181, :211 e o de cenários; VideoPhotodump.tsx:303; VideoCinema.tsx:288 e :397; CharacterCreator.tsx:82 e :100; LayoutPopover.tsx:35 e :47, em que `Grid` vira `Grade`; nos cartões de escolha do Photodump, do Moodboard e do Cinema, mostrar `<Check className="w-4 h-4 text-primary" aria-hidden="true" />` no canto do marcado; MagicUpGenerate.tsx:241-252 → `aria-pressed={selectedStyle === style.id}` e, no marcado, `bg-primary/20 border-primary/40 text-primary` no lugar de `bg-surface-2 border-border text-muted-foreground`; onde a E073 já pôs o `FilterChip`, a prop `active` resolve.
- Arquivos: `src/components/LayoutPopover.tsx`, `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `rg -l 'placeholder=|<SelectTrigger|<select' src/features --glob '*.tsx' --glob '!**/*.test.*'`
- Aceite: O comando devolve 13. A 1366 px: em /mockup/editor, todo `[role=slider]` tem nome acessível e `querySelectorAll('button[aria-pressed]').length` ≥ 20; em /mockup/approve/:token, /mockup/service-orders, /catalog, /dam e /audit, todo campo e todo `[role=combobox]` tem nome mesmo preenchido; na OS, clicar no texto “Material de Evento?” liga o interruptor; em /magicup/generate, /magicup/jobs, /video/new, /video/cinema, /video/moodboard e /video/photodump, com algo escolhido há pelo menos 1 `[aria-pressed=true]`. Comando: `rg -U -o --no-filename '<Slider\s+aria-label' src --glob '*.tsx' --glob '!**/*.test.*' | grep -c 'aria-label'` devolve hoje `0` e deve devolver `13`.
- Impacto: M · Esforço: G · Risco: B
- Depende de: E064, E065, E073
- Status: [x]

<a id="e132"></a>

### E132 — Permitir abrir cartões e linhas pelo teclado

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 15 tipos de cartão ou linha abrem só com o mouse: são 141 itens em 10 telas, entre eles as 20 OS da lista e as 31 do painel; e o cartão de personagem recebe foco, mas não responde ao Enter.
- Usuário percebe: Quem usa o teclado chega a cada OS, mockup, arquivo e imagem com Tab e abre com Enter.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:492` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:351` · `src/components/ProjectCard.tsx:45` · `src/features/mockup/pages/MockupHistory.tsx:88` · `src/features/dam/components/AssetCard.tsx:28` · `src/features/video/pages/CharacterStudio.tsx:237` (15 elementos em 13 arquivos sem teclado, 1 com foco e sem Enter e 1 cartão de vídeo que parece clicável e não é; 141 itens na tela)
- Mudança: Itens que abrem outra tela viram link de verdade no título, que cobre o cartão inteiro: tirar o `onClick` do contêiner, garantir `relative` nele, e o título vira `<Link to={...} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring after:rounded-xl">`; os outros botões e menus do cartão recebem `relative z-base`; em ProjectCard, a faixa de ações do rodapé da imagem recebe `z-base pointer-events-none` e só o botão “…” recebe `pointer-events-auto`, para o clique no resto da faixa ainda abrir o cartão; isso vale para ServiceOrderList.tsx:492 (link no número da OS), ProjectCard.tsx:45, MockupListItem.tsx:44 e MockupHistory.tsx:88; ServiceOrderDashboard.tsx:120, :302 e :351 → a linha inteira vira `Link` com as mesmas classes, mais `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`; na linha 120, o `Link` fica dentro do `motion.div`, com `block` e `focus-visible:ring-inset`, e leva o `p-5`; ProjectCard e MockupListItem sem `path` não viram link nem mostram `cursor-pointer`; itens que abrem um detalhe na própria tela recebem `role="button"`, `tabIndex={0}`, `aria-label="Abrir {nome do item}"`, o anel `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring` e `onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); /* a mesma ação do clique */ } }}`, na mesma forma de MockupTemplates.tsx:132-139: MagicUpHistory.tsx:516, MagicUpFavorites.tsx:98, InspirationGallery.tsx:73 (`Usar prompt {trecho}`) e AssetCard.tsx:28 (só quando houver `onClick`); CharacterStudio.tsx:233-238 → somar o mesmo `onKeyDown` e `aria-label="Abrir {char.name}"`; AssetListView.tsx:92-103 → o clique na linha continua para o mouse, e o nome vira `<button type="button" className="text-left hover:underline focus-visible:ring-2 focus-visible:ring-ring" onClick={(e) => { e.stopPropagation(); onSelect(a); }}>`; AssetUploadAutoSuggestions.tsx:49 → o `Badge` vai dentro de `<button type="button" aria-label="Adicionar tag {t}">`, que recebe o clique; áreas de envio, ArtUploadField.tsx:144, MockupEditor.tsx:864 e AssetUploadDialog.tsx:272 → `role="button"`, `tabIndex={0}`, Enter e Espaço abrindo o seletor, e `aria-label="Escolher arte"`, `"Escolher logo"` e `"Escolher arquivos"`; PreviewStage.tsx:283 → a própria imagem recebe `role="button"`, `tabIndex={0}`, `aria-label={zoom === "fit" ? `Ampliar ${asset.name}`:`Reduzir ${asset.name}`}`, o anel de foco e Enter ou Espaço alternando `setZoom` entre `fit` e `actual`; o clique continua igual e nada a envolve, para o encaixe na janela não mudar; VideoHistory.tsx:161-172 → tirar `cursor-pointer` do cartão e pôr, sobre a imagem e abaixo dos botões Ver, Baixar e Excluir, `<button type="button" className="absolute inset-0 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" aria-label={`Abrir ${video.name}`} onClick={() => void openVideo(video.video_url)} />`; o véu que aparece ao passar o mouse (linha 172) recebe `pointer-events-none` e os botões Ver e Baixar, `pointer-events-auto`, senão ele cobre o botão novo.
- Arquivos: `src/components/ProjectCard.tsx`, `src/components/MockupListItem.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/features/service-orders/components/ArtUploadField.tsx`, `src/features/mockup/pages/MockupHistory.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/components/InspirationGallery.tsx`, `src/features/dam/components/AssetCard.tsx`, `src/features/dam/components/AssetListView.tsx`, `src/features/dam/components/AssetUploadAutoSuggestions.tsx`, `src/features/dam/components/AssetUploadDialog.tsx`, `src/features/dam/components/PreviewStage.tsx`, `src/features/video/pages/CharacterStudio.tsx`, `src/features/video/pages/VideoHistory.tsx`
- Aceite: O comando devolve 0 (a linha da lista de arquivos fica fora dele, porque mantém o clique do mouse e abre pelo nome). A 1366 px, só com o teclado: Tab para em cada OS de /mockup/service-orders e de /mockup/service-dashboard, em cada cartão de /, /mockup/history, /magicup/history, /magicup/favorites, /dam (grade e lista), /video/characters e /video/history, com anel visível, e Enter abre o item. Dentro do cartão, os botões de favoritar, excluir e “…” continuam com a própria ação. O clique do mouse abre como hoje. Comando: `rg -U --pcre2 -c --no-filename '(?s)<(motion\.div|div|TableRow|Badge|Card)\b(?:(?!tabIndex|\x3e\s*\n).)*\bonClick(?:(?!tabIndex|\x3e\s*\n).)*\x3e\s*\n' src/components/ProjectCard.tsx src/components/MockupListItem.tsx src/features/service-orders/pages/ServiceOrderList.tsx src/features/service-orders/pages/ServiceOrderDashboard.tsx src/features/service-orders/components/ArtUploadField.tsx src/features/mockup/pages/MockupHistory.tsx src/features/mockup/pages/MockupEditor.tsx src/features/magic-up/pages/MagicUpHistory.tsx src/features/magic-up/pages/MagicUpFavorites.tsx src/features/magic-up/components/InspirationGallery.tsx src/features/dam/components/AssetCard.tsx src/features/dam/components/AssetUploadAutoSuggestions.tsx | awk '{s+=$1} END {print s+0}'` devolve hoje `14` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E040
- Status: [x]

<a id="e133"></a>

### E133 — Mostrar as ações dos cartões sem depender do mouse

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Em 16 blocos de 13 arquivos, botões como Editar, Baixar e Excluir ficam com opacidade 0 até o mouse passar: com foco de teclado continuam em 0 e no celular não há como revelá-los.
- Usuário percebe: No celular e no teclado, as ações de cada cartão aparecem e podem ser usadas.
- Evidência: `src/features/mockup/pages/MockupDrafts.tsx:193` · `src/features/mockup/pages/MockupTemplates.tsx:167` · `src/features/catalog/components/CatalogProductGrid.tsx:121` · `src/features/magic-up/pages/MagicUpHistory.tsx:520` · `src/features/video/pages/VideoHistory.tsx:173` · `src/features/dam/components/AssetCard.tsx:70` (19 linhas com opacity-0 e group-hover:opacity-100 fora de src/components/ui; 3 são só véu ou seta (ProjectCard:55, MockupListItem:86, MockupTemplates:154) e ficam)
- Mudança: 1) Sempre visível: em MockupDrafts:193 e MockupTemplates:167, `flex gap-1 mt-2 opacity-0 group-hover:opacity-100 transition-opacity` → `flex gap-1 mt-2`. 2) Catálogo, CatalogProductGrid:121: tirar o bloco do canto absoluto e colocá-lo como último item da linha `flex items-start gap-3` (linha 82), `absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity` → `flex shrink-0 gap-1`; os 3 botões e a confirmação de exclusão não mudam. 3) MockupHistory:100 (só repete o clique do cartão): acrescentar `group-focus-within:opacity-100 [@media(hover:none)]:hidden`. 4) Cartões de imagem, acrescentar `group-focus-within:opacity-100 [@media(hover:none)]:opacity-100` em MagicUpHistory:520, MagicUpFavorites:102, MagicUpResultsGrid:100, VideoHistory:173 e 196, VideoPhotodump:365, VideoMoodboard:246 e 360, AssetCard:70, SavedSearchesMenu:384, ProjectCard:64 e 72; nas camadas `bg-black/40` somar `[@media(hover:none)]:bg-black/10`, para a imagem continuar visível no toque, e em cada botão de ícone branco dentro delas somar `[@media(hover:none)]:bg-black/60`, para o ícone não sumir sobre foto clara; em ProjectCard:72, que também desliza, somar `group-focus-within:translate-y-0 [@media(hover:none)]:translate-y-0`. Se o recipiente do cartão não tiver a classe `group`, colocá-la. O comportamento com mouse fica igual. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/mockup/pages/MockupTemplates.tsx`, `src/features/mockup/pages/MockupHistory.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/components/MagicUpResultsGrid.tsx`, `src/features/video/pages/VideoHistory.tsx`, `src/features/video/pages/VideoPhotodump.tsx`, `src/features/video/pages/VideoMoodboard.tsx`, `src/features/dam/components/AssetCard.tsx`, `src/features/dam/components/SavedSearchesMenu.tsx`, `src/components/ProjectCard.tsx`
- Aceite: Em 375x812 com toque emulado, em /mockup/drafts, /mockup/templates, /catalog e /magicup/history, a opacidade calculada do bloco de ações é 1 sem passar o mouse. Em 1366x768, com Tab até o botão Baixar de /magicup/history, a opacidade da camada é 1. Os ícones brancos têm fundo escuro próprio no toque. No catálogo, os 3 botões não cobrem o nome do produto. Comando: `rg -n 'opacity-0' src --glob '!src/components/ui/**' --glob '!**/*.test.*' --glob '!**/__tests__/**' | grep 'group-hover:opacity-100' | grep -v 'group-focus-within' | wc -l` devolve hoje `19` e deve devolver `3`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e134"></a>

### E134 — Abrir cada tela no topo, com foco no conteúdo e título próprio na aba

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: A troca de tela mantém a rolagem anterior: com a lista em 900 px, clicar numa OS abre o formulário também em 900 px; o foco fica no menu e as 45 rotas têm o mesmo título de aba.
- Usuário percebe: Cada tela abre pelo começo, e dá para achar a aba certa do navegador pelo nome.
- Evidência: `src/components/AppLayout.tsx:160` · `src/components/AppLayout.tsx:129` · `src/features/service-orders/pages/ServiceOrderList.tsx:492` · `src/features/service-orders/pages/ServiceOrderList.tsx:642` · `src/features/catalog/pages/CatalogPage.tsx:236` · `index.html:24` (0 ajustes de rolagem por rota; 1 título em 45 rotas; 2 listas paginadas sem volta ao topo)
- Mudança: 1) AppLayout.tsx: `const navType = useNavigationType();` e `useLayoutEffect` que depende só de `location.pathname`: se navType for diferente de "POP", `window.scrollTo(0, 0)`; depois, fora da primeira montagem, `document.getElementById("main-content")?.focus({ preventScroll: true })`. Voltar do navegador (POP) devolve a posição: guardar `window.scrollY` por `location.key` num `useRef(new Map<string, number>())`, na limpeza desse mesmo efeito (com a chave da tela que sai num ref), e, no POP, repetir `window.scrollTo(0, valor)` a cada quadro, por até 1 s, até a página ter altura para chegar lá; cancelar se a tela mudar. Como o efeito depende só do pathname, usar `eslint-disable-next-line react-hooks/exhaustive-deps` com o motivo. Mudança só de filtro no endereço não rola nem move o foco. 2) Nos dois `<main id="main-content">` (linhas 129 e 150), acrescentar `tabIndex={-1}` e `outline-none`. 3) Criar src/hooks/use-page-title.ts com `usePageTitle(nome?: string | null)`: num efeito, com `null` não faz nada; senão grava `nome ? nome + " · Promo Design" : "Promo Design"` em document.title. AppLayout chama o hook sempre, com o `rotulo` do último item de `montarTrilha(location.pathname)`, da E126 (`Dashboard` em `/`); não criar segunda lista. 4) Telas com registro aberto passam o nome delas: ServiceOrder.tsx usa o número da OS aberta (`OS-2026-1200 · Promo Design`) e, sem OS aberta ou enquanto carrega, `Ordem de Serviço`; guia da marca usa `Guia da marca: {cliente}` e o histórico `Histórico da marca: {cliente}`, sem o nome enquanto o cliente carrega. Para não haver disputa, o AppLayout passa `null` nessas 3 rotas. 5) Fora do menu, chamar o hook em Auth (`Entrar`), ResetPassword (`Redefinir senha`), NotFound (`Página não encontrada`), ClientApprovalPage (`Aprovação do mockup`) e BrandSharePublicPage (`Guia da marca`). 6) Paginação: em ServiceOrderList:642 (e no botão de página anterior) e CatalogPage:236 (e no anterior), a troca de página passa a chamar também `window.scrollTo({ top: 0 })`; com a paginação única da E071, isso vai no `onPageChange`. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/components/AppLayout.tsx`, `src/hooks/use-page-title.ts (novo)`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/dam/pages/BrandGuidelinesPage.tsx`, `src/features/dam/pages/BrandHistoryPage.tsx`, `src/features/dam/pages/BrandSharePublicPage.tsx`, `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/pages/Auth.tsx`, `src/pages/ResetPassword.tsx`, `src/pages/NotFound.tsx`
- Aceite: Em 1366x768: rolar /mockup/service-orders até 900 px e abrir uma OS dá window.scrollY = 0; Voltar devolve 900 (tolerância de 5 px). Enter em Clientes no menu: document.activeElement.id = "main-content". Trocar de página na lista de OS dá scrollY = 0. As abas de /clients e de uma OS aberta mostram `Clientes · Promo Design` e `OS-2026-1200 · Promo Design`. Comando: `rg -l 'document\.title =' src --glob '!**/*.test.*' --glob '!**/__tests__/**' | wc -l` devolve hoje `0` e deve devolver `1`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E071, E126
- Status: [x]

<a id="e135"></a>

### E135 — Guardar busca, filtro e aba no endereço

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Em 19 arquivos a busca, o filtro, a aba ou a página ficam só na memória e somem ao recarregar ou voltar; e onde já ficam no endereço, a data de início da lista de OS recua 1 dia a cada recarga.
- Usuário percebe: Ao voltar ou recarregar, a lista continua filtrada do jeito que estava.
- Evidência: `src/features/clients/pages/ClientsPage.tsx:49` · `src/features/catalog/pages/CatalogPage.tsx:23` · `src/features/service-orders/lib/list-url-state.ts:57` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:120` · `src/features/audit/hooks/use-audit-filters.ts:94` · `src/features/dam/pages/DamCollectionsPage.tsx:56` (19 arquivos sem leitura do endereço; 7 linhas com data lida ou gravada no fuso errado; 1 filtro que não limpa; 4 cartões de situação sem filtro)
- Mudança: 1) Criar src/hooks/use-url-filters.ts: `useUrlFilters<T extends Record<string, string>>(padrao: T): [T, (patch: Partial<T>) => void]`. O `padrao` é sempre constante declarada fora do componente, para os efeitos não rodarem em laço; todo valor é texto, e a página vira número com `Number(...)`, caindo no padrão se não for inteiro válido. Guarda os valores em useState, lidos do endereço na montagem; um efeito grava no endereço com `{ replace: true, state: location.state }` (sem o `state`, o Novo Vídeo perde a receita da Inspiração, E120), partindo de `new URLSearchParams(window.location.search)` para não apagar chaves de outros, e tira a chave quando o valor é igual ao padrão; outro efeito relê quando o endereço muda por fora (mesmo desenho de MagicUpHistory.tsx, linhas 74 a 130). 2) Trocar o useState por esse hook, com estas chaves: ClientsPage q; CatalogPage q, cat, page; MockupNew q; MockupTemplates q; MockupHistory q; MagicUpPrompts q, categoria; MagicUpFavorites q; MagicUpJobs situacao; VideoNew q; VideoInspiration q, categoria; CharacterStudio q; VideoHistory q; VideoPhotodump q; MockupCompare a, b; DamTrashPage q, page; IntegrationsPage aba (`<Tabs value={aba} onValueChange=...>`, padrão erp); OsWebhookQueueTab situacao, evento; IntegrationQueueTab situacao, destino (ao trocar de aba, apagar situacao, evento e destino). Mudar busca ou filtro volta a página para 1. 3) DamCollectionsPage:56: `selectedId` vem de `params.get("colecao")` com useSearchParams e grava sem replace, para o Voltar fechar a coleção. 4) Datas: list-url-state.ts:57 e 58, `new Date(fromRaw)` → `new Date(`${fromRaw}T00:00:00`)` (idem toRaw); MagicUpHistory:57, 63 e 115, `new Date(v)` → `new Date(`${v}T00:00:00`)`; linhas 86 e 87, `toISOString().slice(0, 10)` → `format(data, "yyyy-MM-dd")` do date-fns. 5) use-audit-filters.ts: `const hidratado = useRef(false);` e, no começo do efeito que lê o navegador, `if (hidratado.current) return; hidratado.current = true;`; a página passa a vir de `Number(params.get("p") ?? 1) - 1` e grava `p` quando maior que 1, sem ir para o localStorage; ao mudar filtro ou itens por página, tirar `p`; o `setPage(0)` do efeito de `[pageSize]`, que hoje também roda na montagem e apagaria a página do endereço, passa para dentro da função que troca os itens por página. 6) Cartões do painel de OS com `?status=`: já feito em E083. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/hooks/use-url-filters.ts (novo)`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/mockup/pages/{MockupNew,MockupTemplates,MockupHistory,MockupCompare}.tsx`, `src/features/magic-up/pages/{MagicUpPrompts,MagicUpFavorites,MagicUpJobs,MagicUpHistory}.tsx`, `src/features/video/pages/{VideoNew,VideoInspiration,CharacterStudio,VideoHistory,VideoPhotodump}.tsx`, `src/features/dam/pages/{DamCollectionsPage,DamTrashPage}.tsx`, `src/features/integrations/pages/IntegrationsPage.tsx`, `src/features/integrations/components/{OsWebhookQueueTab,IntegrationQueueTab}.tsx`, `src/features/audit/hooks/use-audit-filters.ts`, `src/features/service-orders/lib/list-url-state.ts`
- Aceite: Em 1366x768, fuso America/Sao_Paulo: digitar Banco em /clients e recarregar mantém ?q=Banco e o campo cheio; /mockup/service-orders?from=2026-12-10 recarregado 3 vezes mantém o endereço e o botão em 10/12/2026; clicar no cartão Em produção do painel de OS abre a lista com ?status=em_producao; /audit?p=3 recarregado continua na página 3; em /audit?action=DELETE, Limpar deixa o endereço em /audit; abrir uma coleção, recarregar e voltar: a coleção permanece e depois fecha. Comando: `rg --files-without-match 'useUrlFilters|useSearchParams' src/features/clients/pages/ClientsPage.tsx src/features/catalog/pages/CatalogPage.tsx src/features/mockup/pages/MockupNew.tsx src/features/mockup/pages/MockupTemplates.tsx src/features/mockup/pages/MockupHistory.tsx src/features/mockup/pages/MockupCompare.tsx src/features/magic-up/pages/MagicUpPrompts.tsx src/features/magic-up/pages/MagicUpFavorites.tsx src/features/magic-up/pages/MagicUpJobs.tsx src/features/video/pages/VideoNew.tsx src/features/video/pages/VideoInspiration.tsx src/features/video/pages/CharacterStudio.tsx src/features/video/pages/VideoHistory.tsx src/features/video/pages/VideoPhotodump.tsx src/features/dam/pages/DamCollectionsPage.tsx src/features/dam/pages/DamTrashPage.tsx src/features/integrations/pages/IntegrationsPage.tsx src/features/integrations/components/OsWebhookQueueTab.tsx src/features/integrations/components/IntegrationQueueTab.tsx | wc -l` devolve hoje `19` e deve devolver `0`.
- Impacto: A · Esforço: G · Risco: M
- Depende de: E083
- Status: [x]

<a id="e136"></a>

### E136 — Devolver o foco ao botão que abriu a janela

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: Em 3 de 3 janelas testadas o foco cai no começo da página ao fechar, e nenhuma das janelas do sistema devolve o foco; a escolha de produto do Magic Up nem se anuncia como janela.
- Usuário percebe: Quem usa teclado fecha a janela e continua de onde estava.
- Evidência: `src/components/ui/dialog.tsx:30` · `src/features/clients/pages/ClientsPage.tsx:344` · `src/features/service-orders/pages/ServiceOrderList.tsx:597` · `src/features/magic-up/components/MagicUpProductPickerModal.tsx:38` · `src/components/OnboardingDialog.tsx:68` (52 janelas no código, 14 com botão de abertura ligado e 0 com onCloseAutoFocus; 1 janela montada à mão; 1 janela sem título acessível)
- Mudança: 1) Criar src/hooks/use-return-focus.ts, que devolve `onOpenAutoFocus` e `onCloseAutoFocus`: ao abrir, guarda `document.activeElement` num ref (se ele estiver dentro de um `[role="menu"]`, guarda o botão apontado pelo `aria-labelledby` desse menu); ao fechar, se o elemento guardado ainda estiver na página e não for o `body`, chama `e.preventDefault()` e `focus()` nele. 2) Usar o hook dentro de DialogContent (ui/dialog.tsx), AlertDialogContent (ui/alert-dialog.tsx) e SheetContent (ui/sheet.tsx), chamando antes a função recebida por prop, se houver; assim valem para todas as janelas, inclusive a busca rápida, sem mexer em cada tela. 3) MagicUpProductPickerModal: `<AnimatePresence><motion.div className="fixed inset-0 ...">` → `<Dialog open={open} onOpenChange={(v) => !v && onClose()}><DialogContent size="lg" className="flex flex-col gap-0 overflow-hidden p-0">`, com `<DialogTitle>Selecionar produto</DialogTitle>` no lugar do h2; tirar o botão X próprio (linhas 52 a 57); busca, grade e paginação ficam iguais. 4) OnboardingDialog:68: `<h2 ...>` → `<DialogTitle ... text-center>`, com o mesmo texto, e o parágrafo logo abaixo → `<DialogDescription>`. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/hooks/use-return-focus.ts (novo)`, `src/components/ui/dialog.tsx`, `src/components/ui/alert-dialog.tsx`, `src/components/ui/sheet.tsx`, `src/features/magic-up/components/MagicUpProductPickerModal.tsx`, `src/components/OnboardingDialog.tsx`
- Aceite: Em 1366x768: abrir Novo cliente e fechar com Esc deixa document.activeElement no botão Novo cliente; abrir Excluir pelo menu de uma OS e cancelar devolve o foco ao botão de três pontos dessa OS; em /magicup/generate, Selecionar produto abre um [role=dialog] com nome, o Tab não sai dele e Esc fecha só a janela, sem mudar o endereço. Comando: `rg -l 'onCloseAutoFocus' src/components/ui | wc -l` devolve hoje `0` e deve devolver `3`.
- Impacto: M · Esforço: M · Risco: B
- Depende de: E066, E122
- Status: [x]

<a id="e137"></a>

### E137 — Corrigir a ordem dos títulos e a região principal das telas

- Onda: 8 Navegação e acessibilidade
- Tipo: Correção
- Problema: 22 das 45 rotas pulam do título de nível 1 para o de nível 3, 3 rotas têm o título principal fora de ordem ou repetido, 4 não têm a marca de conteúdo principal e a pré-visualização tem duas.
- Usuário percebe: Quem usa leitor de tela consegue pular de seção em seção sem se perder.
- Evidência: `src/components/ui/card.tsx:25` · `src/features/mockup/components/EditorRightPanel.tsx:205` · `src/features/dam/pages/DamPreviewPage.tsx:435` · `src/pages/Auth.tsx:97` · `src/features/service-orders/components/SectionTitle.tsx:13` · `src/components/AuthLeftPanel.tsx:64` (22 + 3 + 4 + 1 rotas, medidas em 45; 36 usos de CardTitle em 24 arquivos)
- Mudança: Trocar só a etiqueta HTML, sem mexer em classe nem em tamanho. 1) ui/card.tsx: CardTitle ganha a prop `as?: "h2" | "h3"`, padrão `"h2"`, no lugar do h3 fixo; isso resolve clientes, widgets, analytics, organização, integrações, evento da Auditoria e o guia público da marca. 2) `<h3` → `<h2` nos títulos de seção ou de cartão que vêm direto depois do h1: SectionTitle:13; MockupAreaStep:63, 92, 109 e 153; MockupProductStep:100; MockupRightPanel (8); EditorRightPanel:205, 248, 267, 279, 558, 636, 673 e 715 (a 743 já é h2); MockupDrafts:106 e 183; MockupTemplates:157 e 199; MockupHistory:115; MockupCompare:210; CatalogAnalytics:84 e 131; CatalogProductGrid:52 e 96; MagicUpPrompts:336; MagicUpHistory:247 e 297; VideoNew:404 e 463; VideoPhotodump:209, 268 e 396; VideoCinema:282, 316, 391 e 419; CharacterStudio:429; VideoHistory:75, 90, 148 e 202; Settings:73, 185, 396, 409 e 467; BrandGuidelinesPage:129, 580 e 618; EmptyState:35. Em Settings:424 e 448, MockupAreaStep:178 e VideoNew:575, `<h4` → `<h3`. Em VideoCinema:217, o h2 sobre a imagem → `<p>`. 3) Título principal único e primeiro: AuthLeftPanel:64, `<h2` → `<p`; no Catálogo já feito em E090; na Documentação já feito em E106. 4) Região principal: Auth:97, `<div ... role="main">` → `<main ...>`; NotFound:18, ResetPassword:61 e ClientApprovalPage:184, a `<div className="min-h-screen ...">` externa → `<main>` com as mesmas classes. 5) DamPreviewPage:435, `<main className=...>` → `<section aria-label="Pré-visualização do arquivo" className=...>`, com o fechamento correspondente. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/components/ui/card.tsx`, `src/components/{EmptyState,AuthLeftPanel}.tsx`, `src/pages/{Auth,NotFound,ResetPassword,Settings,ArchitectureDocs}.tsx`, `src/features/mockup/components/{MockupAreaStep,MockupProductStep,MockupRightPanel,EditorRightPanel}.tsx`, `src/features/mockup/pages/{MockupDrafts,MockupTemplates,MockupHistory,MockupCompare,ClientApprovalPage}.tsx`, `src/features/catalog/components/{CatalogAnalytics,CatalogProductGrid}.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/magic-up/pages/{MagicUpPrompts,MagicUpHistory}.tsx`, `src/features/video/pages/{VideoNew,VideoPhotodump,VideoCinema,CharacterStudio,VideoHistory}.tsx`, `src/features/dam/pages/{DamPreviewPage,BrandGuidelinesPage}.tsx`, `src/features/service-orders/components/SectionTitle.tsx`
- Aceite: Em 1366x768, nas 45 rotas: `document.querySelectorAll("h1").length` = 1, a lista de níveis de h1 a h6 na ordem da página nunca pula nível ao descer (depois de h1 vem h2, depois de h2 no máximo h3), e `document.querySelectorAll("main").length` = 1. A aparência das telas não muda. Comando: `rg -l '<(motion\.)?main' src/pages/Auth.tsx src/pages/NotFound.tsx src/pages/ResetPassword.tsx src/features/mockup/pages/ClientApprovalPage.tsx | wc -l` devolve hoje `0` e deve devolver `4`.
- Impacto: B · Esforço: M · Risco: B
- Depende de: E068, E090, E106
- Status: [x]

## Onda 9 — Responsivo, textos e formatos

<a id="e138"></a>

### E138 — Descontar o menu lateral nos pontos de quebra

- Onda: 9 Responsivo, textos e formatos
- Tipo: Ajuste
- Problema: Entre 768 e 1279 px o menu de 240 px continua aberto e as grades usam a largura da janela: 9 telas rolam para o lado em 1024 px e 5 em 1280 px; já em 1920 px as grades param em 4 ou 5 colunas, com cartões de 396 px.
- Usuário percebe: Em notebook pequeno nada fica cortado, e em tela grande cabem mais itens por linha.
- Evidência: `src/components/AppLayout.tsx:152` · `src/components/AppSidebar.tsx:131` · `src/features/clients/pages/ClientsPage.tsx:238` · `src/features/dam/pages/DamLibraryPage.tsx:279` · `src/features/mockup/pages/MockupDrafts.tsx:156` · `src/features/magic-up/pages/MagicUpHistory.tsx:508` (12 grades com as duas receitas repetidas, mais 3 de clientes e catálogo; rolagem lateral em 17 telas a 768, 9 a 1024 e 5 a 1280 px)
- Mudança: 1) Menu recolhido sozinho abaixo de 1280 px: criar src/hooks/use-media-query.ts (`useMediaQuery(query: string): boolean`, com matchMedia e aviso de mudança); em AppLayout, `const amplo = useMediaQuery("(min-width: 1280px)")` e `const collapsed = manual ?? !amplo`, em que `manual` é a escolha do botão de recolher, zerada quando `amplo` muda. O estado passa a morar só no AppLayout e desce para o AppSidebar pelas props `collapsed` e `onCollapseChange`, no lugar do useState da linha 131; no menu do celular, `collapsed={false}`. A preferência lembrada pela E124 vale só de 1280 px para cima: `manual` começa com ela quando `amplo` é verdadeiro e com `null` quando não é, e o botão só grava no navegador com `amplo` verdadeiro; a chamada `mudarRecolhido` da E124 passa a usar `onCollapseChange`. O botão continua podendo abrir o menu em tela menor. 2) Grades de cartões: `grid grid-cols-... sm:... lg:... xl:...` → `grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))]`, mantendo o gap, em MockupDrafts:156, MockupTemplates:122, MockupHistory:81, MagicUpFavorites:90, MagicUpHistory:508, VideoHistory:154, DamLibraryPage:279, DamCollectionsPage:180, 223 e 264, DamTrashPage:167 e AssetGridSkeleton:45. Em ClientsPage:238 e CatalogProductGrid:40 e 71 (esqueleto e lista iguais), cujo cartão é deitado e tem botões na mesma linha do nome, o mínimo é 300 px: `grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))]`; em 1366 px continuam 3 colunas. Em 375 px isso dá 1 coluna. Os demais pontos de quebra ficam como estão, porque com o menu recolhido a área útil passa a ser a janela menos 64 px. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/components/AppLayout.tsx`, `src/components/AppSidebar.tsx`, `src/hooks/use-media-query.ts (novo)`, `src/features/mockup/pages/{MockupDrafts,MockupTemplates,MockupHistory}.tsx`, `src/features/magic-up/pages/{MagicUpFavorites,MagicUpHistory}.tsx`, `src/features/video/pages/VideoHistory.tsx`, `src/features/dam/pages/{DamLibraryPage,DamCollectionsPage,DamTrashPage}.tsx`, `src/features/dam/components/AssetGridSkeleton.tsx`, `src/features/clients/pages/ClientsPage.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`
- Aceite: Em 1024x768 o menu abre com 64 px e em 1280x800 com 240 px. Nas 40 telas com menu, `document.documentElement.scrollWidth - innerWidth` ≤ 1 em 1024 e em 1280 px. Em 1920x1080, /mockup/drafts e /dam mostram 6 ou mais colunas, com cartões de 220 a 300 px, e em /catalog e /clients nenhum cartão tem menos de 300 px. Comando: `rg -n 'md:grid-cols-4 lg:grid-cols-5|lg:grid-cols-3 xl:grid-cols-4' src/features -g '*.tsx' | wc -l` devolve hoje `12` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E001, E005, E006, E007, E068, E124
- Status: [x]

<a id="e139"></a>

### E139 — Empilhar os painéis das telas de Magic Up e Vídeo no celular

- Onda: 9 Responsivo, textos e formatos
- Tipo: Ajuste
- Problema: Em 375 px, painéis de 288 a 380 px não encolhem: a prévia do Novo Vídeo fica com 4 px de largura, o resultado do Photodump com 100 px e a arte da Pré-visualização com 87 px.
- Usuário percebe: No celular dá para escolher, gerar e ver o resultado sem nada espremido.
- Evidência: `src/features/video/pages/VideoNew.tsx:453` · `src/features/magic-up/components/MagicUpLeftPanel.tsx:49` · `src/features/video/pages/VideoPhotodump.tsx:257` · `src/features/video/pages/VideoCinema.tsx:277` · `src/features/dam/components/PreviewSidebar.tsx:55` · `src/features/dam/pages/BrandGuidelinesPage.tsx:632` (5 painéis fixos em 5 telas; 6 barras de 48 px travadas; 6 grades de produto; 1 coluna de filtros; 1 linha de fontes)
- Mudança: 1) Recipiente dos painéis (MagicUpGenerate:147, VideoNew:451, VideoPhotodump:254, VideoCinema:175, CharacterStudio:212): `flex-1 flex overflow-hidden` → `flex-1 min-h-0 flex flex-col overflow-y-auto md:flex-row md:overflow-hidden`. 2) Painel: `w-72` → `w-full md:w-72` (MagicUpLeftPanel:49); `w-[380px]` → `w-full md:w-[380px]` (VideoNew:453, com `overflow-y-auto` → `md:overflow-y-auto`, para o botão fixo da E016 ficar à vista no celular); `w-[360px]` → `w-full md:w-[360px]` (VideoPhotodump:257); `w-[340px]` → `w-full md:w-[340px]` (VideoCinema:277); `w-[320px]` → `w-full md:w-[320px]` (CharacterStudio:214); em todos, a borda lateral passa a valer só em `md:` e entra `border-b md:border-b-0` (no Cinema, `border-t md:border-t-0`). Para o segundo painel não ser espremido na coluna, `flex-1` → `flex-none md:flex-1` em MagicUpGenerate:166 (somar `min-w-0`), VideoNew:641 (com `p-8` → `p-4 md:p-8`), VideoPhotodump:346, CharacterStudio:290 e no palco do Cinema (linha 177, com `min-h-[240px]`). Em CharacterStudio:214 somar `shrink-0 max-h-80 md:max-h-none`, para a lista rolar em até 320 px e o personagem escolhido aparecer logo abaixo. 3) Barra do topo das telas de Vídeo: quebra de linha já feita em E068, no `PageHeader` `estudio`; onde sobrou barra própria com `h-12`, usar a mesma receita `min-h-12 flex-wrap gap-x-3 gap-y-2 py-1`. 4) Grades: VideoNew:382 `grid-cols-3 lg:grid-cols-4` → `grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`; VideoPhotodump:190 `grid-cols-3 lg:grid-cols-5` → `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5`; MagicUpProductPickerModal:84 `grid-cols-3 sm:grid-cols-4` → `grid-cols-2 sm:grid-cols-4`; CharacterCreator:80 `grid-cols-3` → `grid-cols-2 sm:grid-cols-3`; VideoMoodboard:351 `grid-cols-6` → `grid-cols-3 sm:grid-cols-6` e 395 `grid-cols-3` → `grid-cols-1 sm:grid-cols-3`. 5) MockupDrafts:156 em 1 coluna no celular: já feito em E138. 6) PreviewSidebar:55: `w-72 shrink-0 ... flex flex-col` → `hidden md:flex w-72 shrink-0 ... flex-col`; no cabeçalho da DamPreviewPage, `<Button variant="outline" size="sm" className="md:hidden">Filtros</Button>` abre o mesmo conteúdo num Sheet `side="left"` com título Filtros. 7) BrandGuidelinesPage:634, 645, 656 e 668: `col-span-4`, `col-span-3`, `col-span-4`, `col-span-1` → `col-span-12 sm:col-span-4`, `col-span-12 sm:col-span-3`, `col-span-10 sm:col-span-4`, `col-span-2 sm:col-span-1`. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/features/magic-up/components/{MagicUpLeftPanel,MagicUpProductPickerModal}.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/video/pages/{VideoNew,VideoPhotodump,VideoCinema,VideoMoodboard,VideoInspiration,CharacterStudio}.tsx`, `src/features/video/components/CharacterCreator.tsx`, `src/features/dam/components/PreviewSidebar.tsx`, `src/features/dam/pages/{DamPreviewPage,BrandGuidelinesPage}.tsx`
- Aceite: Em 375x812, em /magicup/generate, /video/new (passo 2), /video/photodump, /video/cinema e /video/characters: nenhum elemento passa de x = 375, a área da prévia tem 300 px de largura ou mais e altura maior que 0 e o botão da barra do topo termina até x = 359. Cada cartão de produto tem 150 px ou mais. Em /dam/preview, Filtros abre a gaveta. Em 1366x768 as telas ficam iguais às de hoje. Comando: `rg -n '"w-(\[3[0-9]0px\]|72) ' src/features/magic-up src/features/video/pages | wc -l` devolve hoje `5` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E001, E002, E016, E068, E138
- Status: [x]

<a id="e140"></a>

### E140 — Garantir alvo de 44 px no toque e 24 px no mouse

- Onda: 9 Responsivo, textos e formatos
- Tipo: Ajuste
- Problema: Em 375 px, 1.450 de 1.667 controles (87%) têm menos de 44 px, e em 1366 px há 184 alvos menores que 24 px, como o botão de copiar o número da OS, com 12 px.
- Usuário percebe: No celular fica fácil acertar o botão certo com o dedo.
- Evidência: `src/components/ui/button.tsx:20` · `src/features/mockup/pages/ClientApprovalPage.tsx:279` · `src/features/service-orders/pages/ServiceOrderList.tsx:549` · `src/components/Breadcrumbs.tsx:65` · `src/features/magic-up/components/InspirationGallery.tsx:53` · `src/components/ui/checkbox.tsx:14` (1.450 de 1.667 controles abaixo de 44 px em 375; 184 abaixo de 24 px em 1366; na aprovação do cliente, 6 de 7)
- Mudança: 1) tailwind.config.ts: em `plugins`, acrescentar `plugin(({ addVariant }) => addVariant("coarse", "@media (pointer: coarse)"))`, com `import plugin from "tailwindcss/plugin"` (já vem com o Tailwind). 2) Componentes base, que cobrem quase tudo: `coarse:min-h-11` em ui/button (todos os tamanhos; nos de ícone também `coarse:min-w-11`), ui/input, ui/select (gatilho e opção), ui/tabs (gatilho; a lista ganha `coarse:h-auto`), ui/toggle e ui/dropdown-menu (itens). No computador a altura não muda. 3) ui/checkbox:14: `h-4 w-4` → `relative h-5 w-5 before:absolute before:-inset-1 before:content-[''] coarse:before:-inset-3`. 4) Tirar a altura avulsa que anula o componente: ClientApprovalPage:279 e 294 `h-7 w-7` → `size="icon-sm"`; 313 `size="sm"` com `h-7 text-xs` → `size="xs"`; ServiceOrderList:535 e 549 `h-8 w-8` → `size="icon-sm"`; MagicUpPrompts:373 → `size="xs"`. 5) Chips: em src/components/FilterChip.tsx (E073), somar `coarse:min-h-11` à base; isso cobre os de Banco de Prompts, Inspiração, Fila de Jobs e galeria, e os estilos do painel de Gerar Imagem já usam ui/toggle (E061). 6) Alvos pequenos, no mouse 24 px ou mais e no toque 44, com `inline-flex min-h-6 min-w-6 items-center justify-center coarse:min-h-11 coarse:min-w-11`: Breadcrumbs:60 e 79 (nos links só a altura); ServiceOrderTopBar:75, ícones `w-3 h-3` → `h-4 w-4`; AuditLogPage:374; AuditSavedViewsMenu:281; AuditFilters:359; RuleChips:71 (`h-4 w-4` → `h-6 w-6`); VideoMoodboard:334; CharacterStudio:262; VideoPhotodump:294, com o texto `Restaurar seleção`; VideoCinema:437 já feito em E062, com `Switch`. Onde a E061 ou a E073 já pôs Button ou FilterChip, o item 2 ou o 5 resolve e nada mais se faz. 7) Auth:195: `text-xs` → `text-sm min-h-6 py-1 -my-1`; Auth:225: `absolute right-3 top-1/2 -translate-y-1/2` → `absolute inset-y-0 right-0 my-auto flex h-11 w-11 items-center justify-center`, e o campo da senha `pr-10` → `pr-12`; o Label da caixa Lembrar ganha `py-2`. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `tailwind.config.ts`, `src/components/ui/{button,input,select,tabs,toggle,dropdown-menu,checkbox}.tsx`, `src/components/FilterChip.tsx`, `src/components/Breadcrumbs.tsx`, `src/pages/Auth.tsx`, `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/video/pages/{VideoMoodboard,VideoPhotodump,VideoCinema,CharacterStudio}.tsx`, `src/features/dam/components/RuleChips.tsx`, `src/features/audit/pages/AuditLogPage.tsx`, `src/features/audit/components/{AuditFilters,AuditSavedViewsMenu}.tsx`
- Aceite: Em 375x812 com toque emulado: na aprovação do cliente e na lista de OS nenhum botão tem menos de 44 px de altura; em /magicup/prompts, /magicup/history e /magicup/generate no máximo 10% dos controles ficam abaixo de 44 px. Em 1366x768 com mouse: nenhum controle tem menos de 24 px nas 45 rotas e os botões têm a mesma altura de antes. Nenhuma tela ganha rolagem lateral em 375 px. Comando: `rg -l 'coarse:min-h-11' src/components/ui | wc -l` devolve hoje `0` e deve devolver `6`.
- Impacto: A · Esforço: M · Risco: M
- Depende de: E059, E061, E062, E073
- Status: [x]

<a id="e141"></a>

### E141 — Corrigir os acentos da tela de Integrações

- Onda: 9 Responsivo, textos e formatos
- Tipo: Ajuste
- Problema: 81 linhas de texto da tela de Integrações e dos avisos de personagem estão sem acento, como Integracoes, Situacao, Proxima tentativa e Nao foi possivel.
- Usuário percebe: Os textos ficam escritos em português correto.
- Evidência: `src/features/integrations/pages/IntegrationsPage.tsx:18` · `src/features/integrations/components/OsWebhookQueueTable.tsx:65` · `src/features/integrations/components/OsWebhookQueueTab.tsx:142` · `src/features/integrations/components/IntegrationQueueTab.tsx:171` · `src/features/integrations/hooks/use-requeue-os-webhook.ts:50` · `src/features/video/hooks/use-character-profiles.ts:151` (81 linhas em 11 arquivos: 78 em src/features/integrations e 3 em use-character-profiles.ts)
- Mudança: Só nos textos que aparecem na tela, sem mexer em nome de variável, id, chave ou código de erro (fast_gravacoes, filtro-situacao, mapa-tecnica-os e ERR_* ficam): Integracoes → Integrações; servico → serviço; Situacao → Situação; Proxima e proximo → Próxima e próximo; Ultimo → Último; Acoes → Ações; tecnica(s) → técnica(s); Nao e nao → Não e não; Voce → Você; excluida → excluída; concluida → concluída; organizacao → organização; Fast Gravacoes → Fast Gravações; possivel → possível; `esta` e `estao` como verbo → está e estão (o pronome em `esta ordem`, `Esta técnica` e `essa` fica); há mais de 15 minutos; ja → já; sera e serao → será e serão; configuracao → configuração; minusculas → minúsculas; opcoes → opções; `job la` → `job lá`; `quem mantem o mapa e owner` → `quem mantém o mapa é owner`; reprocese → reprocesse. Em use-character-profiles.ts:151, 162 e 176, `Nao foi possivel` → `Não foi possível`. Atualizar os textos esperados nos testes de src/features/integrations/**/**tests**, que hoje procuram as frases sem acento. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/features/integrations/pages/IntegrationsPage.tsx`, `src/features/integrations/components/*.tsx`, `src/features/integrations/hooks/{use-requeue-integration-event,use-requeue-os-webhook,use-technique-map}.ts`, `src/features/integrations/**/__tests__/*`, `src/features/video/hooks/use-character-profiles.ts`
- Aceite: Em 1366x768, nas duas abas de /integrations e na janela de mapeamento, nenhum texto visível traz as palavras da lista sem acento; os filtros e o botão Reprocessar continuam funcionando; os testes do módulo passam. Comando: `rg -nP '(?<![-\w])(Integracoes|Situacao|Proxim[ao]|proximo|Ultimo|Acoes|[Tt]ecnicas?|[Nn]ao|[Vv]oce|excluida|concluida|[Ss]ervico|organizacao|Gravacoes|possivel|estao|ha|ja|sera|serao|configuracao|minusculas|opcoes)(?![-\w])' src/features/integrations src/features/video/hooks/use-character-profiles.ts --glob '!**/*.test.*' --glob '!**/__tests__/**' | grep -Ev ':[0-9]+:[[:space:]]*([/][/]|[*]|[/][*]|[{][/][*])' | wc -l` devolve hoje `81` e deve devolver `0`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

<a id="e142"></a>

### E142 — Usar um só termo por conceito em toda a interface

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: A mesma coisa tem vários nomes: o arquivo da Biblioteca é asset em 87 textos e arquivo em 27, a marca do cliente tem 4 nomes, e o número aparece como OS OS-2026-1200.
- Usuário percebe: A mesma coisa tem sempre o mesmo nome, em português, e só os nomes do menu ficam como a equipe já conhece.
- Evidência: `src/features/dam/components/DamLibraryHeader.tsx:196` · `src/features/clients/pages/ClientsPage.tsx:253` · `src/features/mockup/components/EditorTopBar.tsx:101` · `src/features/integrations/components/OsWebhookQueueTable.tsx:90` · `src/features/dam/components/AssetCard.tsx:42` · `src/features/magic-up/hooks/use-magic-up-jobs.ts:86` (87 textos com asset em 35 arquivos; 32 com template; 18 com preview; 14 com upload ou download; 17 com job; 10 com brand; 6 etiquetas de tipo com o valor cru; 4 repetições de OS)
- Mudança: Trocar só texto visível (tela, aviso, PDF e CSV), pela tabela B4 do PADRAO-ALVO; nome de variável, rota, coluna do banco e chave de URL não mudam. Os itens do menu também não mudam: Templates, Preview de Assets, Fila de Jobs, Dashboard OS e Biblioteca (DAM) ficam. 1) Títulos de tela repetem o menu: já feito em E126. 2) Arquivo: `Novo asset` (DamLibraryHeader:196 e AssetUploadDialog:248) → `Enviar arquivo`; `Tipo de asset` → `Tipo de arquivo`; `Asset arquivado` → `Arquivo guardado na lixeira`; `asset`/`assets` nos demais textos → `arquivo`/`arquivos`; `N asset(s)` → `plural(n, "arquivo", "arquivos")`, criando src/lib/plural.ts: `plural(n: number, um: string, varios: string): string` devolve o número em pt-BR e a palavra certa; `Escolher do DAM` → `Escolher da biblioteca`; no PDF e no CSV, `Biblioteca de Assets — Exportação` → `Biblioteca de arquivos: exportação`. 3) Tipo do arquivo: em src/features/dam/lib/dam-constants.ts, `ASSET_TYPE_LABEL: Record<AssetType, string>` = logo Logo, art Arte, photo Foto, mockup Mockup, document Documento, other Outro; usar em AssetCard:42, AssetListView:123, AssetDetailDrawer:123, PreviewStage:171, QuickPreviewPanel:135, AssetPicker:350 e asset-export.ts:256, tirando `capitalize`. 4) Marca: `Brand`, `Brand Guidelines`, `Manual de Marca`, `Brand kit` e `Brand guidelines salvas` → `Guia da marca` (`Guia da marca salvo`, `Guia da marca exportado`), inclusive em brand-kit-pdf.ts:56 e na página pública; `Brand Preview` e `Brand preview · aplicação visual da identidade` → `Aplicação visual da identidade`; `Do` → `Pode`; `Don't` → `Não pode`; `Regras (do)` → `Regras (pode)` e o par → `Regras (não pode)`; o selo `FAIL` já feito em E105; BrandPreviewCard:127 → `Um pequeno jabuti xereta viu dez cegonhas felizes · 0123456789`. 5) Modelo: `Salvar como Template` → `Salvar como modelo`; `Templates Rápidos` → `Modelos rápidos`; etiqueta `Template` em MockupDrafts, MockupCompare:215 e VideoNew:487 e 560 → `Modelo`; avisos `Template excluído!` → `Modelo excluído` e iguais. 6) Pré-visualização: botões ServiceOrderTopBar:120 → `Pré-visualizar`, ServiceOrder:845 → `Pré-visualizar PDF`, ServiceOrder:853 → `Pré-visualizar e baixar`, AssetDetailDrawer:253 já feito em E102; títulos e passos (PdfPreviewDialog:65 e 105, VideoNew:243 e 666, VideoCinema:220, VideoMoodboard:392, ArtUploadField:93 e 94, MockupCanvas:332, erro em use-mockup-editor-exports.ts:325) → `Pré-visualização` com o complemento de hoje. 7) Enviar e Baixar: `Upload de logo`, `Fazer upload de imagem`, `Upload` → `Enviar logo`, `Enviar imagem`, `Enviar`; `Download` → `Baixar`; `ou clique para upload` → `ou clique para enviar`; `upload na nuvem` → `envio para a nuvem`; `pronto para download` → `pronto para baixar`. 8) Geração: `Nenhum job ainda` → `Nenhuma geração na fila`; `Carregando jobs...` → `Carregando gerações…`; `Nenhum job neste filtro` → `Nenhuma geração neste filtro`; `Batch enfileirado com N jobs` → `plural(n, "imagem na fila", "imagens na fila")`; `Status do job` → `Andamento do vídeo`; `jobs de geração` → `a fila de gerações`. 9) OS: `CRIAR O.S.` já feito em E086; MockupRightPanel:566 `Gerar Ordem de Serviço` → `Gerar OS`; o número já vem com o prefixo: OsWebhookQueueTable:90, Dashboard:168, NotificationPanel:76 e as frases do sino usam `/^OS/i.test(n) ? n : `OS ${n}``; ServiceOrderList:600 `Excluir OS {order.osNumber}?` → `Excluir a {order.osNumber}?`. Atualizar os testes que procuram os textos antigos. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: rg -il '[ >"`](assets?|brand|templates?|preview|upload|download|jobs?|batch)[ <"`.!:]' src/features src/components src/pages --glob '!**/_.test._' --glob '!**/**tests**/**', `src/lib/plural.ts (novo)`, `src/features/dam/lib/dam-constants.ts`
- Aceite: Em 1366x768, no texto visível (innerText) de /dam, /dam/collections, /dam/trash, guia da marca, guia público, /magicup/jobs, OS aberta e editor de mockup, fora do menu, da trilha e do título da tela, não aparecem asset, Brand, Template, Preview, Upload, Download, job nem batch. `OS OS-` não aparece em nenhuma tela. Os cartões da Biblioteca mostram Arte, Foto, Documento e Outro. Comando: `rg -n 'Novo asset|Biblioteca de Assets|Lixeira de Assets|asset\(s\)|Tipo de asset|CRIAR O\.S\.|Brand Guidelines|Brand Preview|Brand preview|Manual de Marca|quick brown fox|Preview do PDF|Preview \+ Baixar|Salvar como Template|Templates Rápidos|Upload de logo|Fazer upload|Escolher do DAM|Nenhum job|Batch enfileirado|Status do job|Carregando jobs' src --glob '!**/*.test.*' --glob '!**/__tests__/**' | grep -Ev ':[0-9]+:[[:space:]]*([/][/]|[*]|[/][*])' | wc -l` devolve hoje `43` e deve devolver `0`.
- Impacto: M · Esforço: G · Risco: M
- Depende de: E086, E102, E105, E126
- Status: [x]

<a id="e143"></a>

### E143 — Traduzir os rótulos em inglês dos editores e da Auditoria

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: Rótulos de trabalho aparecem em inglês ou com o valor cru do banco: 15 controles do editor, como Blend Mode e Multiply, INSERT e service_orders em todas as linhas da Auditoria e 34 nomes de estilo e movimento de vídeo.
- Usuário percebe: Quem não lê inglês entende todos os botões e opções.
- Evidência: `src/features/mockup/components/EditorRightPanel.tsx:567` · `src/features/mockup/hooks/use-mockup-editor-types.ts:31` · `src/features/audit/pages/AuditLogPage.tsx:367` · `src/features/audit/pages/AuditLogPage.tsx:369` · `src/features/video/components/VideoNewConstants.ts:47` · `src/features/video/lib/motion-presets.ts:68` (15 rótulos dos painéis do editor, 2 colunas da Auditoria, 21 estilos, 13 movimentos, 2 tipos de luz e cerca de 25 rótulos soltos)
- Mudança: Trocar só o rótulo; id, valor gravado e texto enviado à IA não mudam. 1) Editores (EditorRightPanel, MockupRightPanel, use-mockup-editor-types.ts): Blend Mode → Modo de mistura; Multiply → Multiplicar; Screen → Clarear; Overlay → Sobrepor; Darken → Escurecer; Color Burn → Superexposição de cor; Auto-Fit → Ajuste à superfície; On/Off e Ativo/Off → Ligado/Desligado; Grid → Grade (MockupRightPanel:528, MockupCanvas:126); posição da marca-d'água (EditorRightPanel:854), `pos.replace("-", " ")` → mapa center Centro, top-left Sup. esq., top-right Sup. dir., bottom-left Inf. esq., bottom-right Inf. dir. A lista de misturas passa a existir só em use-mockup-editor-types.ts, usada também pelo EditorRightPanel. 2) ClientPatternBadge:50, 56 e 59: Placement → Posição; Blend preferido → Mistura preferida, com o rótulo da lista; Superfície comum com o rótulo de PERSPECTIVE_PRESETS. 3) Atalhos, MockupRightPanel:524 a 541: Undo / Redo · ⌘Z / ⌘Y · Grid · Del → Desfazer / Refazer · {tecla}+Z / {tecla}+Y · Grade · Delete, com `tecla` de src/lib/tecla-atalho.ts (E129). 4) Forma da área: `SHAPE_LABEL` = rectangle Retangular, circle Circular, oval Oval, square Quadrada, usado em MockupAreaStep:180 e MockupRightPanel:512. 5) Comparador, MockupCompare:57 a 59 e 85: superfície e mistura pelo rótulo; vazio vira — sem %; escala em porcentagem inteira (0.6 → 60%). 6) Auditoria: criar src/features/audit/lib/audit-labels.ts com `ACTION_LABEL` = INSERT Criou, UPDATE Alterou, DELETE Excluiu e `TABLE_LABEL` = service_orders Ordem de serviço, clients Cliente, client_contacts Contato, assets Arquivo, mockup_drafts Rascunho de mockup, brand_guidelines Guia da marca (sem entrada: o próprio nome com espaço no lugar do sublinhado); usar na lista, nos filtros e no detalhe, com o valor cru em `title`; AuditEventDetailPage: Record ID → ID do registro; Copiar record id → Copiar ID do registro; IP address → Endereço IP; User agent → Navegador; Diff visual → O que mudou; JSON cru → Dados completos; old_values e new_values → Antes e Depois; em AuditFilters, os mesmos nomes. 7) Configurações: Polling & Rate Limiting → Atualização automática; canal Service Orders → Ordens de serviço; `{aal}` → `aal2` Senha + 2FA, senão Só senha. 8) Analytics: Soma de cost_estimate → Estimativa do mês; Tokens (in/out) → Tokens (entrada/saída), `in` e `out` → entrada e saída; Top features → Recursos que mais gastam (também em AiUsagePanel:145), com mockup-ai Mockup com IA, magic-up Magic Up, ocr Leitura de imagem; `toFixed(1)` → `toLocaleString("pt-BR", { maximumFractionDigits: 1 })`. 9) Vídeo: Moodboard Creator → Moodboard; Product Photodump → Photodump; Color Grading → Correção de cor; Film Grain e Grain → Granulado; Keywords → Palavras-chave; IA Gen → IA; Wide → Paisagem; etiqueta Soul ID sai; Remixar no Studio → Usar esta receita; Reset em VideoCinema:143 → Restaurar ajustes e em CompareGrid:279 → Restaurar zoom. Estilos: Product Reveal Revelação do produto; Showcase 360° Giro 360°; Flash Promo Promoção relâmpago; Lifestyle Scene Cena do dia a dia; Unboxing Effect Abertura da caixa; Clean Minimal Minimalista; Social Burst Explosão social; Story Carousel Carrossel vertical; Zoom Pulse Zoom pulsante; Split Reveal Tela dividida; Glitch Effect Falha digital; Floating Particles Partículas flutuantes; Cinematic Bars Barras de cinema; Neon Glow Brilho neon; Bounce Drop Queda com quique; Morph Shapes Formas que se transformam; Spotlight Holofote; Typewriter Máquina de escrever; Color Sweep Varredura de cor; Matrix Rain Chuva digital; Brand Ambassador Embaixador da marca. Movimentos: Crash Zoom Zoom rápido; Dolly In Aproximação (dolly in); Dolly Out Afastamento (dolly out); Arc Shot Arco lateral; Crane Up Subida (grua); FPV Drone Voo de drone; Whip Pan Giro rápido (whip pan); Top Down Vista de cima; Bullet Time Tempo congelado; Slow Motion Câmera lenta; Speed Ramp Mudança de ritmo; Rack Focus Troca de foco; Fisheye Olho de peixe. Luz: Three-Point Três pontos; Rim Light Contraluz. Atenção: o `label` de LIGHTING_SETUPS vai para o texto enviado à IA (VideoCinema:162 → build-video-prompt.ts:126) e não muda; criar em cada item o campo `nome` em português e usá-lo só na tela, em VideoCinema:404 e na etiqueta de VideoNew:322, achado por `cinema.lighting` (sem achar, mostra `cinema.lightingLabel`). 10) Valor cru: MagicUpResultsGrid:118 mostra o nome do estilo; VideoNew:598, 696 e 707 usam o label de VIDEO_STYLES; VideoMoodboard:402 e 436 usam TONE_LABELS e PALETTE_LABELS de use-moodboard-preferences.ts. 11) AssetDetailOcrSection:56: none Não lido, pending Lendo…, done Texto lido, failed Falhou, sem `capitalize`. 12) Componentes base: breadcrumb.tsx:88 More → Mais; Previous, Next e More pages (E071) e Close (E066) só se ainda estiverem em inglês: Anterior, Próxima, Mais páginas, Fechar. Atualizar os testes que procuram os textos antigos. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/features/mockup/components/{EditorRightPanel,MockupRightPanel,MockupCanvas,MockupAreaStep,ClientPatternBadge}.tsx`, `src/features/mockup/hooks/use-mockup-editor-types.ts`, `src/features/mockup/pages/MockupCompare.tsx`, `src/features/audit/lib/audit-labels.ts (novo)`, `src/features/audit/pages/{AuditLogPage,AuditEventDetailPage}.tsx`, `src/features/audit/components/AuditFilters.tsx`, `src/pages/Settings.tsx`, `src/features/service-orders/hooks/use-service-order-realtime.ts`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/organization/components/AiUsagePanel.tsx`, `src/features/video/pages/{VideoNew,VideoCinema,VideoMoodboard,VideoPhotodump,VideoInspiration,CharacterStudio}.tsx`, `src/features/video/components/{VideoNewConstants,CinemaConstants}.ts`, `src/features/video/lib/motion-presets.ts`, `src/features/magic-up/components/MagicUpResultsGrid.tsx`, `src/features/dam/components/{AssetDetailOcrSection,CompareGrid}.tsx`, `src/components/ui/breadcrumb.tsx`
- Aceite: Em 1366x768, o texto visível dos dois editores não tem Blend, Multiply, Overlay, Grid, Undo nem rectangle; em /audit nenhuma linha mostra INSERT nem nome com sublinhado; /settings, /dashboard/analytics e as 6 telas de vídeo não têm os termos da esquerda. O prompt gerado para o mesmo estilo, movimento e luz é igual ao de antes, inclusive com `Three-Point lighting`. Comando: `rg -n 'Blend Mode|Undo / Redo|Blend preferido|Record ID<|record id|label="IP address|label="User agent|Diff visual|Polling & Rate|Top features|Tokens \(in/out\)|Soma de cost_estimate|Film Grain|Color Grading|Moodboard Creator|Product Photodump<|IA Gen|Soul ID$|Remixar no Studio|/\x3e Reset' src -g '*.tsx' --glob '!**/*.test.*' --glob '!**/__tests__/**' | wc -l` devolve hoje `26` e deve devolver `0`.
- Impacto: M · Esforço: G · Risco: B
- Depende de: E129
- Status: [x]

<a id="e144"></a>

### E144 — Escrever datas, números e telefones no formato brasileiro

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: A entrega da OS aparece como 2026-12-29 ao lado de 23/12/2026, a quantidade sai como 3000, o ano tem 2 dígitos em 10 pontos e o tamanho de arquivo usa ponto decimal, calculado de novo em mais de 10 arquivos.
- Usuário percebe: Datas, quantidades e telefones aparecem do jeito que se escreve no Brasil.
- Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:528` · `src/features/service-orders/pages/ServiceOrderList.tsx:529` · `src/features/service-orders/lib/ServiceOrderPdf.ts:142` · `src/features/audit/pages/AuditLogPage.tsx:354` · `src/features/organization/components/IndexBloatPanel.tsx:31` · `src/features/clients/components/ClientContactsDialog.tsx:180` (7 datas cruas em 4 arquivos; 10 usos de ano com 2 dígitos; 55 linhas com toFixed de 1 casa ou mais; 13 cálculos locais de tamanho; 2 de 3 campos de telefone sem máscara)
- Mudança: 1) Criar src/lib/format.ts com: `formatDateBr(iso?: string | null)`, que lê os 10 primeiros caracteres e devolve dd/mm/aaaa sem passar por fuso, — quando vazio e o próprio texto quando não estiver no formato aaaa-mm-dd; `formatNumberBr(n: number, casas = 0)`, com toLocaleString("pt-BR") e casas fixas; `formatBytes(bytes?: number | null)`, em B, KB, MB, GB, com 1 casa abaixo de 10 e vírgula (1,5 MB), ou — quando vazio; `maskPhone(v: string)`, movida de ServiceOrder.tsx:263 sem mudar a regra. 2) Data de entrega: ServiceOrderList:528, ServiceOrderDashboard:309 e 356, ServiceOrderPdf.ts:138 e 142 e ServiceOrderBatchPdf.ts:116 e 171 → `formatDateBr(...)`. 3) Quantidade, ServiceOrderList:529: `Qtd: {order.quantity}` → `Qtd: {formatNumberBr(Number(order.quantity))}`. 4) Ano: `"dd/MM/yy` → `"dd/MM/yyyy` nos 10 usos de AuditFilters, AuditLogPage, AuditEventDetailPage, SnapshotHistoryDialog, MaintenancePanel e MaintenanceFailuresPanel. 5) Tamanho de arquivo: apagar as cópias locais de formatBytes e fmtBytes em AssetListView, QuickPreviewPanel, SizeRangeFilter, PreviewStage, asset-export.ts, asset-pdf.ts (também formatSize), MonthlyGrowthPanel, SnapshotHistoryDialog, ReplicationStatusPanel, StorageProjectionPanel, UnusedIndexesPanel, IndexBloatPanel e DbHealthPanel, e as contas soltas de AssetDetailDrawer:74 e AssetUploadList:95, usando a de src/lib/format.ts; src/features/organization/lib/format-bytes.ts passa a reexportar dela. 6) Demais números na tela com `toFixed(1)`, `(2)` ou `(4)` (contraste em BrandPreviewCard e BrandGuidelinesPage, percentuais e tempos da Organização, ClientPatternBadge:52) → `formatNumberBr(valor, casas)`. Ficam com toFixed: VideoCinema:57 e 59 (CSS), recipe-affinity.ts, remix-telemetry.ts e o CSV de BrandRecommendationPanel:45. 7) Idioma fixo: EditorRightPanel:540 `toLocaleTimeString([], ...)` → `toLocaleTimeString("pt-BR", ...)`; ui/chart.tsx:188 `toLocaleString()` → `toLocaleString("pt-BR")`. 8) Telefone: ClientsPage:318 e ClientContactsDialog:180 com `inputMode="tel"` e, no onChange, `maskPhone` só quando o texto não começa com `+` e tem até 11 dígitos; fora disso, guardar o que foi digitado, porque a máscara embaralha número com código de país. 9) MockupDrafts:191: `formatDate(draft.updatedAt)` → `formatDistanceToNow(new Date(draft.updatedAt), { addSuffix: true, locale: ptBR })`, com a data completa em `title`, igual a Templates e Histórico. Atualizar os testes que esperam o formato antigo. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/lib/format.ts (novo)`, `src/features/service-orders/pages/{ServiceOrder,ServiceOrderList,ServiceOrderDashboard}.tsx`, `src/features/service-orders/lib/{ServiceOrderPdf,ServiceOrderBatchPdf}.ts`, `src/features/audit/{components/AuditFilters,pages/AuditLogPage,pages/AuditEventDetailPage}.tsx`, `src/features/clients/{pages/ClientsPage,components/ClientContactsDialog}.tsx`, `src/features/mockup/pages/MockupDrafts.tsx`, `src/features/mockup/components/{EditorRightPanel,ClientPatternBadge}.tsx`, `src/components/ui/chart.tsx`, `src/features/organization/lib/format-bytes.ts`, `rg -l 'toFixed\(' src/features/dam src/features/organization --glob '!**/*.test.*' --glob '!**/__tests__/**'`
- Aceite: Em 1366x768, no fuso America/Sao_Paulo: a OS com entrega em 2026-12-29 mostra 29/12/2026 na lista, no painel e no PDF; a quantidade 3000 mostra 3.000; /audit mostra o ano com 4 dígitos; um arquivo de 1,5 MB aparece com vírgula na Biblioteca; digitar 11987654321 em Novo cliente mostra (11) 98765-4321, e +55 11 98765-4321 fica como foi digitado. Comando: `rg -on '"dd/MM/yy[" ]' src --glob '!**/*.test.*' --glob '!**/__tests__/**' | wc -l` devolve hoje `10` e deve devolver `0`.
- Impacto: A · Esforço: M · Risco: B
- Depende de: —
- Status: [x]

<a id="e145"></a>

### E145 — Usar maiúscula só no início e plural correto

- Onda: 9 Responsivo, textos e formatos
- Tipo: Padronização
- Problema: 33 de 99 botões e 70 de 160 títulos usam Iniciais Maiúsculas, 49 linhas escrevem o plural entre parênteses, como 28 cliente(s), e 81 textos usam três pontos soltos no lugar de reticências.
- Usuário percebe: Os textos ficam mais naturais de ler: 28 clientes, 1 cliente, Novo produto.
- Evidência: `src/features/clients/pages/ClientsPage.tsx:230` · `src/features/service-orders/pages/ServiceOrderList.tsx:308` · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:288` · `src/features/catalog/pages/CatalogPage.tsx:179` · `src/features/mockup/pages/MockupDrafts.tsx:78` · `src/pages/Auth.tsx:153` (33 botões em 25 arquivos; 70 títulos em 44 arquivos; 49 linhas com plural entre parênteses em cerca de 27 arquivos; 81 textos com três pontos; 12 exemplos começando com Ex: ou ex.:)
- Mudança: 1) Plural: usar `plural(n, um, varios)` de src/lib/plural.ts (criado na E142) em todas as linhas devolvidas pelo comando de aceite: `{filtered.length} cliente(s)` → `plural(filtered.length, "cliente", "clientes")`; `{total} de {allTotal} ordem(ns)` → `{total} de {plural(allTotal, "ordem", "ordens")}`; entrega/entregas, atrasada/atrasadas, usuário/usuários, falha/falhas, execução/execuções, sessão/sessões, sinal/sinais, réplica/réplicas, cor/cores, página/páginas e as demais da mesma forma, flexionando também o adjetivo (`1 arquivo restaurado`, `3 arquivos restaurados`). `OS` não varia. MockupDrafts:78: já feito em E087 e E113. Fica como está `URL http(s)` em FrameAnchorsPicker:100. 2) Botões e títulos: só a primeira letra maiúscula, como Novo produto, Enviar convite, Ver todas, Limpar fundo, Usar no vídeo, Entregas do mês, Atalhos de teclado, Verificação de segurança, Convites pendentes, Ordem de serviço. Mantêm maiúsculas os nomes do menu (Mockup Studio, Magic Up, Video Studio, Cinema Mode, Character Studio, Dashboard OS, Ordens de Serviço, Novo Mockup, Novo Vídeo, Gerar Imagem, Banco de Prompts e os demais itens), marcas e siglas. 3) Reticências: `...` → `…` em todo texto visível (rótulo, placeholder, aviso); o operador `...` do código não é texto e fica. 4) Exemplos: `Ex:` e `ex.:` → `Ex.:` nos placeholders de MagicUpPrompts, MagicUpStyles, VideoMoodboard:315, CatalogDialogs, CharacterCreator:70, BrandGuidelinesPage e AuditFilters. 5) Auth:153: `Email` → `E-mail`. Atualizar os testes e2e e de unidade que procuram os textos antigos. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: rg -lP '(?<![\w.])(?!Date|set|http|handle)\p{L}+\((s|ns|es|ões|is)\)|\p{L}\.\.\.["<`]|"[Ee]x\.?:' src --glob '!**/*.test.*' --glob '!**/__tests__/**', `src/lib/plural.ts`, `src/pages/Auth.tsx`
- Aceite: Em 1366x768, o texto visível (innerText) das 45 rotas não tem (s), (ns) nem (ões); com 1 cliente a tela mostra 1 cliente e com 28, 28 clientes. Nos botões e títulos fora da lista de nomes do menu, só a primeira palavra tem maiúscula. O campo do login diz E-mail. Comando: `rg -nP '(?<![\w.])(?!Date|set|http|handle)\p{L}+\((s|ns|es|ões|is)\)' src --glob '!**/*.test.*' --glob '!**/__tests__/**' | wc -l` devolve hoje `49` e deve devolver `0`.
- Impacto: M · Esforço: G · Risco: B
- Depende de: E087, E113, E142
- Status: [x]

<a id="e146"></a>

### E146 — Mostrar o nome inteiro quando o texto é cortado

- Onda: 9 Responsivo, textos e formatos
- Tipo: Correção
- Problema: Em 32 textos de cartões e listas o nome é cortado numa linha e não há como lê-lo inteiro: em Rascunhos, 14 de 14 cartões escondem o cliente, de 91 a 177 px do nome.
- Usuário percebe: O nome do produto e do cliente aparece inteiro, ou ao passar o mouse.
- Evidência: `src/features/mockup/pages/MockupDrafts.tsx:183` · `src/features/mockup/components/MockupProductStep.tsx:100` · `src/features/mockup/components/MockupProductStep.tsx:94` · `src/features/catalog/components/CatalogProductGrid.tsx:96` · `src/features/dam/pages/DamCollectionsPage.tsx:308` · `src/features/video/pages/VideoNew.tsx:404` (32 elementos com truncate e sem title em 18 arquivos; 24 selos PERS de 8 px por página)
- Mudança: 1) Nomes, em 2 linhas com dica: `truncate` → `line-clamp-2` e `title={nome completo}` em MockupDrafts:183, MockupTemplates:157 e MockupHistory:115 (com `min-h-10`, para os cartões da linha ficarem iguais); MockupProductStep:100 (`text-xs` → `text-sm`, com `min-h-10`); DamCollectionsPage:308; MagicUpProductPickerModal:103; VideoNew:404 e 463; VideoPhotodump:209 e 268; VideoHistory:202; MagicUpPrompts:336; MagicUpStyles:259; MockupCompare:210; CharacterStudio:245; VideoNew:652. 2) Uma linha com dica, mantendo `truncate` e acrescentando `title`: ProjectCard:104 `title={title}`; CatalogProductGrid:96 `title={p.name}`; ServiceOrderDashboard:305 `title={o.productName}`; MagicUpHistory:574, MagicUpFavorites:151, MagicUpResultsGrid:120, MockupDrafts:185 e MockupTemplates:159 com o nome do produto; MockupProductStep:101, MagicUpProductPickerModal:106, VideoNew:407 e VideoPhotodump:212 com o SKU; VideoPhotodump:314 e 317 e VideoCinema:404 e 407 com o rótulo e a descrição (se a E044 já pôs `line-clamp-2`, só acrescentar `title`). 3) MockupHistory:117: `text-[10px] text-primary font-mono mt-1` → `text-xs text-muted-foreground mt-1 truncate`, com `title`; mesmas classes em MockupTemplates:159. 4) Selo, MockupProductStep:94 e 95: `text-[8px] bg-primary/20 text-primary px-1.5 py-0.5 rounded font-mono` com `PERS` → `text-xs bg-background/90 text-foreground border border-border px-2 py-0.5 rounded-md font-medium` com `Personalizável`. Escrever `title` depois de `className`. As linhas são as do commit d4ece96; se uma etapa anterior já moveu o trecho, procurar pelo texto.
- Arquivos: `src/components/ProjectCard.tsx`, `src/features/catalog/components/CatalogProductGrid.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`, `src/features/mockup/components/MockupProductStep.tsx`, `src/features/mockup/pages/{MockupDrafts,MockupTemplates,MockupHistory,MockupCompare}.tsx`, `src/features/magic-up/components/{MagicUpProductPickerModal,MagicUpResultsGrid}.tsx`, `src/features/magic-up/pages/{MagicUpHistory,MagicUpFavorites,MagicUpPrompts,MagicUpStyles}.tsx`, `src/features/video/pages/{VideoNew,VideoHistory,VideoPhotodump,VideoCinema,CharacterStudio}.tsx`, `src/features/dam/pages/DamCollectionsPage.tsx`
- Aceite: Em 1366x768, em /mockup/drafts, o cartão Mockup Caneta Metal Touch — Banco Horizonte mostra o nome inteiro em 2 linhas e os cartões da mesma linha têm a mesma altura. Com nomes longos, todo elemento com scrollWidth maior que clientWidth nas telas da lista tem title com o texto completo. O selo diz Personalizável, com contraste de 4,5:1 ou mais nos dois temas. Comando: `rg -n 'truncate[^"]*"\x3e' src/components/ProjectCard.tsx src/features/catalog/components/CatalogProductGrid.tsx src/features/service-orders/pages/ServiceOrderDashboard.tsx src/features/magic-up/components/MagicUpProductPickerModal.tsx src/features/magic-up/components/MagicUpResultsGrid.tsx src/features/magic-up/pages src/features/video/pages src/features/dam/pages/DamCollectionsPage.tsx src/features/mockup/pages src/features/mockup/components/MockupProductStep.tsx --glob '!**/*.test.*' --glob '!**/__tests__/**' | wc -l` devolve hoje `32` e deve devolver `0`.
- Impacto: A · Esforço: P · Risco: B
- Depende de: —
- Status: [x]

## Onda 10 — Blindagem

<a id="e147"></a>

### E147 — Barrar no lint cor crua, texto solto e altura avulsa

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: O lint já roda no CI, mas não olha o padrão visual: hoje entrariam sem aviso 703 tamanhos de texto soltos, 150 trechos com cor crua, 119 alturas avulsas em botão, 147 botões à mão e 9 confirmações do navegador. NÃO VERIFICADO VISUALMENTE.
- Usuário percebe: As telas continuam com a mesma aparência e a mesma letra legível depois de cada mudança no sistema.
- Evidência: `eslint.config.js:12` · `eslint.config.js:22` · `.github/workflows/ci.yml:79` · `src/features/mockup/pages/ClientApprovalPage.tsx:279` · `src/features/clients/pages/ClientsPage.tsx:175` (0 regras visuais; contagem por AST em src, sem testes: 703 px, 150 de paleta, 119 h-6/h-7 em Button, 147 <button>, 9 confirm e 0 hex em classe)
- Mudança: Em eslint.config.js, sem dependência nova e sem mexer em .github/workflows (a linha 79 já roda `eslint . --max-warnings=0` e reprova): 1) Declarar as listas `PADRAO_VISUAL` e `BOTAO_CRU`, com itens `{ selector, message }` e mensagem em português dizendo o que usar. Seletores, com `RE` aplicado a `Literal[value=/RE/]` e a `TemplateElement[value.raw=/RE/]`: texto solto `text-\[[0-9.]+(px|rem)\]` (usar text-caption, text-body e os outros papéis); paleta crua `(bg|text|border|from|via|to|ring|fill|stroke|shadow|divide|outline|accent|caret|placeholder|decoration)-(slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-[0-9]{2,3}` (usar success, warning, destructive, info); hex em classe `\[#[0-9a-fA-F]{3,8}`; altura avulsa, os mesmos dois seletores precedidos de `JSXOpeningElement[name.name='Button'] JSXAttribute[name.name='className'] `, com `(^|\s)h-[67](\s|$)` (usar size xs ou icon-sm); confirmação do navegador, `CallExpression[callee.name=/^(confirm|alert|prompt)$/]` e `CallExpression[callee.object.name='window'][callee.property.name=/^(confirm|alert|prompt)$/]` (usar ConfirmDialog); botão à mão, `JSXOpeningElement[name.name='button']` (usar Button). 2) Bloco `files: ["src/**/*.{ts,tsx}"]`, com `ignores` de `src/**/*.test.*`, `src/**/__tests__/**` e `src/test/**`, e `no-restricted-syntax: ["error", ...PADRAO_VISUAL, ...BOTAO_CRU]`. 3) Bloco seguinte para `src/components/ui/**`, só com `PADRAO_VISUAL`: é ali que o botão nasce. 4) Exceções em duas listas nomeadas no próprio arquivo, um caminho por linha com o motivo em comentário, aplicadas como últimos blocos: `EXCECOES_BOTAO`, os arquivos onde ficaram os `<button>` que a E061 manteve de propósito (cartão, amostra de cor e linha clicável) e o próprio FilterChip, montada com `rg -l '<button' src` depois das etapas de dep; ali vale só `PADRAO_VISUAL`. `EXCECOES_TEXTO`, só `src/features/video/components/animations/**` (letra desenhada dentro da imagem do vídeo); ali valem todos os itens menos o de texto solto. Nenhuma exceção desliga a regra inteira. Hex em dado (canvas, PDF, paletas de vídeo, cores das marcas dos clientes) não é alcançado, porque a regra só olha o formato de classe. Caso isolado usa `eslint-disable-next-line no-restricted-syntax -- motivo`. 5) Corrigir no mesmo PR o que restar acusado (até 20 casos); se houver mais, a etapa de origem ficou incompleta e deve ser fechada antes. Não rebaixar para warn.
- Arquivos: `eslint.config.js`, `rg -l 'text-\[[0-9.]+(px|rem)\]|<button' src --glob '!**/*.test.*' --glob '!**/__tests__/**'`
- Aceite: `eslint . --max-warnings=0` termina com 0 problemas. Num arquivo de prova, fora do commit, cada um dos 6 casos (text-[10px], bg-emerald-600, bg-[#fff], Button com h-7, window.confirm e <button>) é acusado uma vez com a mensagem em português; um fillStyle = "#1e3a8a" de canvas não é acusado. Comando: `rg -l 'no-restricted-syntax' eslint.config.js | wc -l` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: M · Risco: M
- Depende de: E028, E034, E036, E043, E044, E045, E059, E061, E062, E064, E067, E072, E073, E074
- Status: [x]

<a id="e148"></a>

### E148 — Testar no CI o contraste dos tokens

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Nada confere o contraste das cores: hoje 29 de 80 pares do tema escuro e 53 de 80 do claro ficam abaixo do mínimo, e uma troca de cor pode desfazer a correção sem ninguém notar. NÃO VERIFICADO VISUALMENTE.
- Usuário percebe: Os textos continuam legíveis nos dois temas mesmo depois de futuras mudanças de cor.
- Evidência: `src/index.css:34` · `src/index.css:74` · `src/index.css:150` · `vitest.config.ts:15` · `.github/workflows/ci.yml:89` (0 testes de contraste de token; com os valores-alvo da B1 e da B2, 176 de 176 pares calculados passam)
- Mudança: Criar src/test/contraste-tokens.test.ts, sem dependência nova. 1) Ler src/index.css com `fs.readFileSync` e extrair, por expressão regular, os `--nome: H S% L%;` do bloco `:root` (escuro) e do bloco `.light`, que herda do escuro o que não redefine. 2) Funções puras no próprio teste: hsl para rgb, luminância e razão de contraste da WCAG 2.x, e composição de cor com opacidade. 3) Para cada tema, com `it.each` e o nome do par na mensagem: texto ≥ 4,5:1, foreground, muted-foreground, primary-text, secondary-text, accent-text, destructive-text, success-text, warning-text e info-text sobre background, card, popover, surface-1, surface-2, surface-3 e muted (63 pares); texto de botão ≥ 4,5:1, primary, secondary, accent, destructive, success, warning e info com o próprio `-foreground` (7); controle ≥ 3:1, input e ring sobre background e card (4); situação ≥ 4,5:1, as 7 `--status-*` sobre a própria cor a 15% em background e em card (14). São 88 pares por tema. 4) Um teste confere que cada token citado existe nos dois temas, para não passar vazio. O valor é lido do CSS; não copiar as cores para o teste. O CI já roda os testes na linha 89, então nenhum workflow muda. Se um par falhar por valor diferente do PADRAO-ALVO, corrigir o token em index.css, não o limite.
- Arquivos: `src/test/contraste-tokens.test.ts (novo)`
- Aceite: `vitest run src/test/contraste-tokens.test.ts` passa com 176 pares. Trocar, sem commitar, `--muted-foreground` do tema claro para 240 5% 60% faz o teste falhar citando o nome do par, o tema e a razão calculada. Comando: `find src/test -name 'contraste-tokens.test.ts' | wc -l` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: P · Risco: B
- Depende de: E025, E030, E032, E033, E034, E035, E036
- Status: [x]

<a id="e149"></a>

### E149 — Testar no CI rolagem lateral e corte em 375, 1366 e 1920 px

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: Nenhum teste abre as telas em largura de celular: a rolagem lateral de até 1634 px e os botões cortados desta auditoria só foram achados à mão. NÃO VERIFICADO VISUALMENTE.
- Usuário percebe: Uma mudança futura que corte um botão ou faça a tela rolar para o lado é percebida logo.
- Evidência: `playwright.config.ts:4` · `playwright.config.ts:18` · `playwright.offline.config.ts:17` · `.github/workflows/ci.yml:206` · `src/integrations/supabase/client.ts:59` · `src/App.tsx:261` (10 testes e2e, 0 de largura; 45 telas x 3 larguras = 135 casos)
- Mudança: 1) Criar e2e/helpers/supabase-mock.ts: `installSupabaseMock(context)`. Antes de a página abrir, grava em sessionStorage uma sessão falsa na chave `sb-fygxlswpkjtjpcefjfty-auth-token` (validade futura, sem token real) e, em localStorage, `promo-design-onboarded` e `promo-tour-completed`, para o guia não cobrir a tela. Com `context.route`, responde localmente a tudo de `**/*.supabase.co/**` e a `**/functions/v1/**` (no modo dev as funções saem pelo próprio endereço do app): auth devolve o usuário falso, rest devolve listas fixas de 12 itens com nomes longos, storage devolve um SVG; o websocket de tempo real é interceptado com `routeWebSocket`. Qualquer outra chamada externa é abortada, exceto fontes; nenhuma requisição chega ao banco real. Os dados são inventados, sem nome de cliente. 2) Criar e2e/layout-larguras.spec.ts com a lista das 45 telas: as 44 rotas de src/App.tsx que abrem tela (inclusive /auth, /reset-password, aprovação e guia públicos e uma rota inexistente), com a OS nova e a OS aberta contadas à parte e as larguras 375x812 (com toque e isMobile), 1366x768 e 1920x1080; um teste por rota e largura. Cada teste espera o conteúdo principal, sem espera fixa longa, e exige: a) `document.documentElement.scrollWidth <= window.innerWidth`; b) todo `button`, `a[href]`, `input`, `select`, `textarea` e `[role=button]` visível, com mais de 4 px de lado (isso deixa de fora os textos só para leitor de tela), com `left >= -1` e `right <= innerWidth + 1`, salvo quando um ancestral dentro da tela tem overflow-x auto ou scroll; na falha, listar rota, largura e os 5 primeiros controles. 3) Um teste compara a lista de rotas com os `path=` de App.tsx, sem as 6 rotas que só redirecionam com `<Navigate>`, e falha se uma rota nova ficar de fora. 4) Não usar VITE_ novas: o .env do repositório já tem o endereço e a chave pública. O job e2e do CI (linha 206) já roda tudo que está em e2e/ quando a main recebe push, então nenhum workflow muda; por decisão registrada no próprio CI, esse job não roda na PR. Por isso, rodar o arquivo localmente antes de abrir a PR e colar o resultado nela.
- Arquivos: `e2e/helpers/supabase-mock.ts (novo)`, `e2e/layout-larguras.spec.ts (novo)`
- Aceite: `playwright test e2e/layout-larguras.spec.ts` passa nos 135 casos de largura e no caso da lista de rotas, com 0 requisições para fora de localhost e das fontes. Tirar, sem commitar, o `min-w-0` do main em AppLayout.tsx faz falhar /dam/preview em 1366 px. Depois do merge, o job e2e da main fica verde. Comando: `find e2e -name 'layout-larguras.spec.ts' | wc -l` devolve hoje `0` e deve devolver `1`.
- Impacto: M · Esforço: M · Risco: M
- Depende de: E001, E002, E003, E005, E006, E007, E008, E010, E019, E020, E021, E123, E138, E139
- Status: [x]

<a id="e150"></a>

### E150 — Criar a página de referência do padrão

- Onda: 10 Blindagem
- Tipo: Padronização
- Problema: O padrão visual só existe num arquivo de texto: não há tela que mostre papéis de texto, cores, botões, campos e estados lado a lado, nem como conferir os dois temas de uma vez. NÃO VERIFICADO VISUALMENTE.
- Usuário percebe: Botões, textos e cores ficam iguais de uma tela para a outra, porque há uma página pronta para conferir e copiar.
- Evidência: `src/App.tsx:261` · `src/pages/ArchitectureDocs.tsx:19` · `src/components/AppSidebar.tsx:421` · `src/components/ui/button.tsx:20` (0 páginas de referência; 1 rota de documentação)
- Mudança: 1) Criar src/pages/DesignReference.tsx, com PageContainer (leitura) e PageHeader de título `Padrão visual`, só com componentes e tokens que já existem; nenhum estilo próprio. Seções em h2: Texto (os 8 papéis, com nome, tamanho e uso); Cores (os tokens da B1, cada um com amostra, nome e razão de contraste calculada na hora a partir da variável CSS); Situação da OS (os 7 selos da B2, com nome escrito); Gráficos (chart-1 a chart-6); Botões (variantes default, outline, ghost, destructive e success; tamanhos xs, icon-sm, sm, default e lg; estados normal, desativado e carregando); Campos (texto, busca com SearchField, seletor, data, caixa e chave, com rótulo, ajuda e erro); Estados (EmptyState, ErrorState e Skeleton); Cartão e etiqueta (StatCard, Badge, FilterChip); Janela e confirmação (botões que abrem Dialog sm, md e lg e ConfirmDialog); Paginação (ResultsPagination). Acima de cada exemplo, o nome do componente e o caminho do arquivo, em font-mono. 2) App.tsx, ao lado da linha 261: `const DesignReference = lazyWithRetry(() => import("./pages/DesignReference"))` e `<Route path="/docs/padrao" element={guard("Padrão visual", <DesignReference />)} />`. 3) Entrada só por um link `Ver o padrão visual` no topo de ArchitectureDocs.tsx; não entra no menu lateral nem na busca rápida. 4) Na lista única de nomes de tela da E126, acrescentar `/docs/padrao` como `Padrão visual`, filho de Documentação, só para a trilha e o título da aba. 5) Os dados dos exemplos são fixos e inventados; a página não consulta o banco. 6) Incluir `/docs/padrao` na lista de rotas de e2e/layout-larguras.spec.ts (E149), cujo teste falha quando uma rota nova fica de fora.
- Arquivos: `src/pages/DesignReference.tsx (novo)`, `src/App.tsx`, `src/pages/ArchitectureDocs.tsx`, `src/components/nav-items.ts`, `e2e/layout-larguras.spec.ts`
- Aceite: Em 375x812, 1366x768 e 1920x1080, nos dois temas, /docs/padrao abre a partir do link da Documentação, tem 1 h1, mostra 8 papéis de texto, 7 situações e 5 tamanhos de botão, não rola para o lado e todas as razões de contraste de texto exibidas são 4,5 ou mais. O menu lateral continua com os mesmos itens. Comando: `rg -o '/docs/padrao' src/App.tsx | wc -l` devolve hoje `0` e deve devolver `1`.
- Impacto: B · Esforço: M · Risco: B
- Depende de: E029, E030, E033, E034, E036, E037, E059, E060, E062, E064, E065, E066, E067, E068, E069, E070, E071, E072, E073, E108, E126, E149
- Status: [x]

## Backlog além das 150

94 achados válidos, menores que os escolhidos. O código aponta para a seção 6 da AUDITORIA.

- O71 · Título promete custo por dia e o gráfico só mostra chamadas — **feito**: barra de custo (eixo direito) ao lado da de chamadas, cada uma com nome no tooltip e legenda na descrição
- O88 · Área de upload da arte não funciona pelo teclado — **feito**: área com `role="button"`, `tabIndex` e Enter/Espaço abrindo o seletor, mais o texto “selecione um arquivo”
- O96 · Botões de ação do card de OS repetem o clique do card — **feito**: barra de ações em `relative z-10`, sem herdar o link esticado do card
- O110 · Emojis usados como ícone no catálogo e no diagnóstico — **feito**: ícones lucide no catálogo, no diagnóstico, nos alertas da auditoria, no heatmap, na dashboard de OS, na dashboard e no painel do mockup
- O111 · Configurações mostra métricas internas a qualquer usuário — **feito**: os painéis de polling e de diagnóstico só aparecem para owner e admin
- O114 · Nível de segurança exibido como código "aal1" — **feito**: “Básico (somente senha)” e “Reforçado (senha e código)”, sem monoespaço
- O123 · Com um dia de uso, a barra do Analytics ocupa todo o gráfico — **feito**: largura da barra limitada a 32 px
- M21 · Trocar a área de soltar logo por botão legível — **feito**: área aceita arrastar e clicar, com texto instrutivo
- M22 · Aumentar a alça de redimensionar a logo — **feito**: alça de 44px, arrastar e setas do teclado com limite 10–150%
- M39 · Retirar o número fixo de produtos da busca — **feito**: placeholder sem quantidade fixa
- M57 · Desfazer botão dentro de link — **feito**: `Button asChild` em Drafts, Histórico e NotFound
- M59 · Trocar o olho pelo lápis no Editar do Histórico — **feito**
- M98 · Trocar o ícone do Catálogo no login — **feito**: ícone de caixa no lugar de usuários
- M109 · Unir Dashboard e Voltar ao início — **feito**: sugestão duplicada removida
- M111 · Permitir cancelar a geração de PDF — **feito**: botão Cancelar no overlay, com `AbortSignal` nos dois geradores
- M112 · Dar margem à janela de PDF no celular — **feito**: largura `calc(100%-2rem)`
- I32 · Trocar o ícone de imagem pelo X de remover — **feito**
- I34 · Levar ao histórico quando o vídeo termina — **feito**
- I44 · Remover a citação a outro produto no Moodboard — **feito**
- I45 · Tirar a contagem técnica do topo da Inspiração — **feito**
- I50 · Avisar quando o limite de escolhas foi atingido — **feito**
- I51 · Dar o mesmo nome e um só destaque à ação repetida — **feito**
- I53 · Corrigir o texto que promete IA no Photodump — **feito**
- I54 · Chamar de ficha o que Gerar Foto baixa — **feito**
- I65 · Tirar os espaços dentro das aspas de Editando — **feito**: nome entre aspas sem espaço
- I66 · Trocar Slug por um nome que a pessoa entenda — **feito**
- I90 · Alargar a busca da Inspiração — **feito**
- I92 · Escrever por extenso Remover favorito — **feito**
- I93 · Corrigir a concordância de Total Geradas — **feito**
- I94 · Descrever as imagens geradas — **feito**
- I95 · Abrir a imagem pronta a partir da fila — **feito**
- I100 · Dizer se a lista de estilos do sistema está aberta — **feito**
- B22 · Separar cor e texto de conexão lenta e sem conexão — **feito**
- B23 · Mostrar o tour só depois de fechar as boas-vindas — **feito**
- B24 · Mostrar a descrição inteira dos módulos nas boas-vindas — **feito**
- B34 · Fazer a Prévia rápida funcionar ao passar o mouse — **feito**
- B55 · Tirar o botão de cima da versão nos cartões da coleção — **feito**
- B57 · Remover o título repetido na coleção aberta — **feito**
- B68 · Manter Salvar à vista no guia da marca — **feito**
- B71 · Impedir que a amostra de cor encolha — **feito**
- B74 · Encerrar a espera quando o link da marca falha — **feito**
- B75 · Tirar a promessa de revogar o link da marca — **feito**
- B98 · Deixar uma só forma de abrir o evento — **feito**
- B100 · Dizer em palavras os atalhos da Auditoria — **feito**
- B101 · Ligar "a partir dos filtros" só quando houver filtro — **feito**
- B102 · Explicar quando não há regras de alerta — **feito**
- B103 · Compactar o cartão de regra de alerta — **feito**
- T7 · Usar 14px no corpo dos cartões de prompt e histórico do Magic Up — **feito**: corpo em `text-sm`
- T28 · Abrir a entrelinha de parágrafos de 12px — **feito**
- T33 · Padronizar os seletores de 28px — **feito**
- C27 · Usar a cor de link nos atalhos dos avisos do vídeo — **feito**
- C36 · Usar uma cor só para favorito — **feito**
- C38 · Padronizar o véu escuro atrás de janelas — **feito**
- C42 · Apagar tokens e utilitários sem uso — **feito**
- C43 · Apagar o App.css do modelo inicial — **feito**: arquivo morto do modelo Vite removido
- C48 · Dizer em texto a saúde das rotinas — **feito**
- C50 · Marcar com ícone os números fora do limite — **feito**
- C55 · Substituir a sombra que não existe nos cartões de arquivo — **feito**
- C56 · Ligar a animação de entrada da auditoria ou removê-la — **feito**
- C58 · Fazer o cursor do código de verificação piscar — **feito**
- C59 · Corrigir a camada das áreas de gravação no canvas — **feito**
- C60 · Trocar o contorno tracejado que não existe no modo de edição — **feito**
- C61 · Remover o brilho de fundo que não aparece no login — **feito**
- C62 · Usar borda de 1 px nos cartões de escolha — **feito**
- C63 · Reduzir as bordas em primária a dois valores — **feito**
- C64 · Usar uma só cor de divisória — **feito**
- C67 · Usar uma só opacidade para desativado — **feito**
- C68 · Reduzir o desfoque de fundo a um valor — **feito**
- K32 · Impedir clique repetido ao arquivar ou excluir asset — **feito**
- K62 · Permitir cancelar a geração de PDF — **feito**
- K82 · Trocar cartões feitos à mão pelo Card — **feito**
- K86 · Usar um só cartão de produto — **feito**
- K87 · Usar um só cartão de opção selecionável — **feito**
- K97 · Usar um só indicador de passos — **feito**
- K98 · Usar um só botão de ferramenta do canvas — **feito**
- K99 · Unificar os painéis de ajuste do mockup — **feito**
- K105 · Trocar emoji por ícone nos estilos, objetivos e tons do Magic Up — **feito**: listas sem emoji; inspiração com ícone de imagem e estilo de marca com pincel
- K106 · Trocar emoji por ícone nos estúdios de vídeo — **feito**: cenários, iluminação, figurinos e avatar do personagem sem emoji
- K107 · Trocar emoji solto em textos por ícone ou nada — **feito**: símbolos de confirmação, atenção e lâmpada removidos de painéis e textos
- K108 · Trocar símbolos de texto por ícones — **feito**: sinais de certo/errado da auditoria de marca e a estrela do seletor de páginas viraram texto e ícone
- K109 · Mover o fundo xadrez do canvas para uma classe única — **feito**
- K114 · Explicar o que o botão Limpar Cache apaga — **feito**
- K115 · Diferenciar conexão lenta de offline — **feito**
- K119 · Usar o botão do sistema na tela de sessão expirada — **feito**
- K121 · Excluir os componentes de base que ninguém usa — **feito**
- A19 · Permitir enviar arquivo pelo teclado nas áreas de arraste — **feito**
- A20 · Mostrar foco nos campos de regra e de tag — **feito**
- A21 · Sinalizar o filtro ativo além da cor — **feito**
- A31 · Dar alternativa em texto aos gráficos — **feito**
- A32 · Respeitar a preferência por menos movimento na rolagem e nos contadores — **feito**
- A61 · Traduzir os painéis técnicos da Organização — **feito**
- A63 · Traduzir os papéis owner e admin — **feito**
- A64 · Gravar rascunho com nome em português — **feito**
- A69 · Trocar a frase de amostra em inglês do cartão de marca — **feito**

## Propostas além do refinamento

Mudam estrutura, fluxo ou menu. Só título; nenhuma entra sem decisão do dono.

- Unir Mockup Studio e Editor Multivistas em um só editor
- Unir Rascunhos e Histórico de mockups em uma só tela
- Dar ao editor de mockup uma versão de leitura e aprovação no celular
- Pôr marca e contato da empresa num cabeçalho comum às páginas do cliente
- Acrescentar busca em Rascunhos
- Aceitar toque para mover a logo no canvas
- Criar o módulo Arquivos no menu e tirar Clientes, Catálogo e Biblioteca de dentro de Mockup Studio
- Juntar Configurações, Organização, Integrações, Auditoria, Documentação e Sair num menu da conta
- Traduzir os nomes do menu: Analytics, Widgets, Fila de Jobs, Cinema Mode, Character Studio, Moodboard Creator, Product Photodump
- Pôr o bloco "Precisa de atenção" no topo do Dashboard
- Criar modo somente leitura da OS para a produção
- Mudar a situação de várias OS de uma vez
- Filtrar OS por prazo: atrasadas, hoje, esta semana
- Oferecer tabela densa na lista de OS
- Salvar rascunho automático da OS
- Preencher a OS com os dados do cadastro do cliente
- Mostrar o histórico de OS no detalhe do cliente
- Pôr a lista antes do formulário nos contatos do cliente
- Juntar as duas filas de filtro na Fila de gerações
- Retirar os atalhos de estilo repetidos em Gerar Imagem
- Agrupar as opções do Novo Vídeo em seções recolhíveis
- Tentar de novo uma geração que falhou, direto na Fila
- Baixar todas as cenas do Photodump em um arquivo
- Abrir o formulário de novo estilo em janela
- Levar os gráficos do Catálogo e dos históricos para o painel analítico
- Juntar Biblioteca e Pré-visualização com modo de comparação
- Ver e revogar links públicos da marca
- Mostrar o que mudou direto na lista da Auditoria, com painel lateral
- Unir as duas filas de Integrações
- Levar os painéis técnicos de Organização e Configurações para uma área só de administradores
- Tirar a Documentação técnica do menu de quem não é administrador
- Trocar o rosa do hover por um tom neutro
- Separar por cor Entregue de Concluída
- Reduzir de três para duas famílias de fonte
- Hospedar as fontes no próprio domínio

### Itens órfãos do AUDITORIA.md

- M56 · Acrescentar busca em Rascunhos — **feito**
- M23 · Aceitar toque para mover a logo — **feito**
- O117 · Diálogo de contatos põe o formulário antes dos contatos — **feito**
- B97 · Mostrar o que mudou na lista da Auditoria — **feito**
- A68 · Traduzir Analytics, Widgets e Dashboard no menu — **feito**
