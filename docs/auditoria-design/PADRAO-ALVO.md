# PADRÃO-ALVO — Promo Design V2

Base: commit `d4ece96`. Decidido a partir do que já predomina no código, para chegar à consistência com a menor mudança. As etapas do [PLANO-150.md](PLANO-150.md) citam os nomes deste arquivo.

**Como ler:** a Parte A é regra comum, reaproveitável nos outros sistemas. A Parte B é só deste sistema: cor e identidade, que não mudam de matiz.

**Duas camadas de token.** Primitivo é a escala do Tailwind (`text-sm`, `p-4`, `rounded-lg`) e o valor HSL em `src/index.css`. Semântico é o nome com função (`text-title`, `bg-success`, `z-sticky`), em `tailwind.config.ts`. Camada de componente existe só onde já há componente compartilhado (`src/components/ui`).

---

## Parte A — Regra comum

### A1. Tela de trabalho x vitrine

| Classe                                                                           | Telas                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vitrine (teto 36 px)                                                             | `/auth`, `/reset-password`, 404, boas-vindas                                                                                                                                                                                                                         |
| Página do cliente (trabalho, com folga de vitrine: corpo 14–16 px, título 24 px) | `/mockup/approve/:token`, `/brand/public/:token`                                                                                                                                                                                                                     |
| Estúdio (altura cheia, barra de 48 px, título 20 px)                             | `/mockup/new`, `/mockup/editor`, `/magicup/generate`, `/magicup/history`, `/magicup/favorites`, `/magicup/styles`, `/magicup/jobs`, `/video/new`, `/video/moodboard`, `/video/photodump`, `/video/cinema`, `/video/inspiration`, `/video/characters`, `/dam/preview` |
| Trabalho comum (título 24 px)                                                    | todas as demais                                                                                                                                                                                                                                                      |

### A2. Texto: 8 papéis

| Papel (token)   | Tamanho / linha | Peso                  | Tracking | Família       | Uso                                                                                  | Primitivo de hoje                      |
| --------------- | --------------- | --------------------- | -------- | ------------- | ------------------------------------------------------------------------------------ | -------------------------------------- |
| `text-caption`  | 12 / 16         | 400 (500 em rótulo)   | 0        | Inter         | apoio, metadado, rótulo de campo, eixo de gráfico, etiqueta                          | `text-xs`                              |
| `text-body`     | 14 / 20         | 400 (500 em destaque) | 0        | Inter         | corpo, tabela, botão, menu                                                           | `text-sm`                              |
| `text-body-lg`  | 16 / 24         | 400                   | 0        | Inter         | campo no celular, leitura longa, vitrine                                             | `text-base`                            |
| `text-section`  | 16 / 22         | 600                   | 0        | Inter         | título de card e de seção                                                            | `text-base font-semibold`              |
| `text-heading`  | 18 / 24         | 600                   | -0,01em  | Space Grotesk | título de janela e de grande seção                                                   | `text-lg font-semibold`                |
| `text-title-sm` | 20 / 26         | 600                   | -0,01em  | Space Grotesk | título de página de estúdio; título de página no celular                             | `text-xl`                              |
| `text-title`    | 24 / 30         | 700                   | -0,01em  | Space Grotesk | título de página de trabalho; número de destaque (este em Inter 600, `tabular-nums`) | `text-2xl`                             |
| `text-showcase` | 36 / 40         | 700                   | -0,02em  | Space Grotesk | só vitrine                                                                           | `text-4xl`, `text-5xl`, `text-[160px]` |

- Nada abaixo de 12 px. Nada acima de 24 px em tela de trabalho. Campo com 16 px abaixo de 768 px de largura (`text-base md:text-sm`).
- Parágrafo de 12 px com mais de uma linha usa `leading-[18px]` (1,5). Linha de leitura até 75 caracteres (`max-w-prose`).
- Rótulo em maiúsculas: uma só receita, `text-caption font-medium uppercase tracking-wide text-muted-foreground`, em Inter, até 3 palavras.
- Coluna numérica e número de destaque: `tabular-nums`; em tabela, alinhado à direita.
- Um H1 por tela; H2 para seção; H3 para card dentro de seção.

### A3. Fontes

| Família        | Papel                                                                       | Pesos carregados = usados |
| -------------- | --------------------------------------------------------------------------- | ------------------------- |
| Inter          | toda a interface                                                            | 400, 500, 600             |
| Space Grotesk  | só `text-heading`, `text-title-sm`, `text-title`, `text-showcase` e a marca | 600, 700                  |
| JetBrains Mono | só código, SKU, número de OS, hash, IP e atalho de teclado                  | 400                       |

Quatro pesos no total (400, 500, 600, 700). `font-bold` só em Space Grotesk. Reserva: `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` (texto) e `ui-monospace, Menlo, Consolas, monospace` (mono). `display=swap` continua.

### A4. Espaço

- Grade de 4 px. Escala: 4, 8, 12, 16, 24, 32, 48, 64. Exceção única: 2 px (`py-0.5`) dentro de etiqueta.
- Página: `p-6` (24) no computador, `p-4` (16) no celular. Entre seções: `space-y-6` (24). Entre campos: `gap-4` (16). Rótulo ao campo: `space-y-2` (8). Ícone ao texto: `gap-2` (8).
- Card: `p-4` (lista, métrica) ou `p-6` (seção de formulário). Só esses dois.

### A5. Largura e estrutura da página

| Recipiente | Regra                                                       | Telas                                                                      |
| ---------- | ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| `largo`    | `w-full max-w-[1600px] mx-auto p-4 md:p-6`                  | listas, painéis, catálogo, biblioteca, auditoria, integrações, organização |
| `leitura`  | `w-full max-w-4xl mx-auto p-4 md:p-6` (896)                 | formulário de OS, configurações, widgets, guia da marca, documentação      |
| `estúdio`  | `h-[calc(100dvh-var(--app-topbar))]`, sem rolagem da página | telas de estúdio da A1                                                     |

- Cabeçalho e corpo da tela usam o mesmo recipiente: o título começa sempre na mesma coluna do conteúdo.
- Faixa da trilha (breadcrumb): 40 px (`--app-topbar: 2.5rem`); no celular, 56 px com o botão do menu (`--app-topbar: 3.5rem`).
- Menu lateral: 240 px aberto, 64 px recolhido (`--app-sidebar`). O `<main>` tem sempre `min-w-0`.
- Grade de cards: `grid-cols-[repeat(auto-fill,minmax(220px,1fr))]`, com cards de mesma altura (`h-full`). Card deitado, com imagem ao lado do texto (Catálogo e Clientes), usa mínimo de 300 px: `minmax(min(300px,100%),1fr)`.
- Em 1366×768 o primeiro dado útil aparece até 320 px do topo e a tabela mostra ao menos 8 linhas.

### A6. Forma, camada e movimento

| Eixo           | Tokens                                                                                                       | Valores                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------- |
| Raio           | `rounded-sm`, `rounded-md`, `rounded-lg` (= `xl`), `rounded-full`                                            | 4, 8, 12, redondo                                          |
| Sombra         | `shadow-card`, `shadow-elevated`, `shadow-glow`                                                              | card parado; menu, janela e aviso; um só destaque por tela |
| Borda          | `border` 1 px em `--border`; controle em `--input`; selecionado `border-primary`; realce `border-primary/40` | 1 px                                                       |
| Camada (`z-*`) | `base` 10, `sticky` 20, `sidebar` 30, `floating` 40, `overlay` 50, `toast` 60, `tour` 70                     | 7 nomes                                                    |
| Duração        | `duration-150` (hover), `duration-200` (padrão), `duration-250` (janela e painel)                            | 150–250 ms                                                 |
| Curva          | `ease-standard` = `cubic-bezier(0.22, 1, 0.36, 1)`                                                           | uma                                                        |
| Desativado     | `disabled:opacity-50`                                                                                        | um                                                         |
| Véu e desfoque | `bg-black/60` e `backdrop-blur-sm`                                                                           | um                                                         |

`prefers-reduced-motion` já é respeitado em CSS e no framer-motion; vale também para rolagem suave e contadores.

### A7. Controles

| Controle                 | Altura                     | Texto              | Uso                                          |
| ------------------------ | -------------------------- | ------------------ | -------------------------------------------- |
| Botão `xs` / `icon-sm`   | 32                         | 12                 | dentro de tabela, card e barra de ferramenta |
| Botão `sm`               | 36                         | 14                 | barra de filtros, junto de campo de 36       |
| Botão `default` / `icon` | 40                         | 14                 | padrão; igual a campo e seletor              |
| Botão `lg`               | 44                         | 14                 | vitrine e página do cliente                  |
| Campo, seletor, busca    | 40 (36 em barra de filtro) | 14 (16 no celular) | sempre igual ao botão da mesma linha         |

- No toque (`pointer: coarse`), alvo mínimo de 44×44 px. No mouse, 24×24 px.
- Hierarquia: `default` (um por tela), `outline`, `ghost`, `destructive`, e `success` só para aprovar. O degradê fica na marca e na vitrine; botão de trabalho usa cor cheia.
- Todo controle tem hover, `focus-visible` (anel de 2 px com afastamento de 2 px), pressionado, desativado e, quando grava, carregando (`loading`, com o texto mantido).
- Mouse sobre botão cheio: véu preto de 8% por cima do fundo (`hover:bg-hover-veil`, em `extend.backgroundImage`: `linear-gradient(hsl(0 0% 0% / 0.08), hsl(0 0% 0% / 0.08))`). Sai `hover:bg-*/90` e `/80`, que no tema claro derruba o texto para 3,86:1.
- Ícone de 16 px ao lado de texto de 12–14 px, 20 px ao lado de título, 24 px solto. Só `lucide-react`; emoji não é ícone.

### A8. Componentes únicos

| Papel                         | Componente                                                                                          | Situação hoje                                            |
| ----------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Recipiente e título de página | `PageContainer`, `PageHeader` (a criar)                                                             | 46 títulos com 6 tamanhos e 16 combinações de recipiente |
| Número de destaque            | `StatCard` (existe em `src/features/dashboard/components/StatCard.tsx`, sobe para `src/components`) | 15 receitas                                              |
| Busca                         | `SearchField` (a criar sobre `Input`)                                                               | 22 montagens, 5 alturas                                  |
| Chip de filtro                | `FilterChip` (a criar)                                                                              | receitas soltas                                          |
| Vazio, erro, carregando       | `EmptyState` (existe), `ErrorState` (a criar), `Skeleton` (existe)                                  | `EmptyState` usado 1 vez                                 |
| Paginação                     | `ResultsPagination` (existe)                                                                        | 3 formatos                                               |
| Confirmação                   | `ConfirmDialog` (a criar sobre `AlertDialog`)                                                       | 17 no padrão, 9 do navegador, 2 à mão                    |
| Aviso                         | `sonner`                                                                                            | 72 arquivos no padrão, 20 no antigo                      |
| Janela                        | `Dialog` com `size`: `sm` 448, `md` 672, `lg` 1024; altura máxima 85vh com rolagem                  | 8 larguras                                               |

### A9. Formulário, tabela e estados

- Formulário: rótulo visível ligado ao campo (`htmlFor`), obrigatório com `*`, erro abaixo do campo dizendo como corrigir, `aria-invalid`, foco no primeiro erro, máscara pt-BR. Saída com alteração não salva pede confirmação.
- Tabela: cabeçalho de 40 px fixo ao rolar, linha de 40–48 px (`py-2 px-3`), texto à esquerda, número à direita, corte com dica, paginação única.
- Toda busca de dados tem quatro estados distintos: carregando, erro com "Tentar novamente", vazio com próximo passo e busca sem resultado com "Limpar filtros". Falha nunca aparece como vazio nem como zero.
- Toda ação confirma sucesso só depois da resposta do servidor. Exclusão pede confirmação, cita o item e usa botão vermelho.

### A10. Navegação

- Esc fecha só a camada aberta e devolve o foco ao botão que a abriu.
- Trilha a partir do 2º nível, em português, sem código interno e sem link para rota inexistente. Um só "voltar" por tela.
- Busca, filtro, aba e página ficam no endereço. Troca de tela começa no topo; voltar preserva a posição.
- Cada tela tem título próprio na aba do navegador: `Tela · Promo Design`.

### A11. Texto

- pt-BR, frase com maiúscula só na primeira palavra, verbo no botão, `…` como reticência.
- Data `dd/mm/aaaa`, hora `HH:mm`, número `1.234,5`, moeda `R$ 1.234,56`, plural flexionado (nunca "(s)").

---

## Parte B — Próprio deste sistema

### B1. Cores (matiz e saturação iguais às de hoje; só muda a luminosidade necessária)

Contraste calculado por script, fórmula WCAG 2.x, com opacidade composta: **150 de 150 pares aprovados** (texto ≥ 4,5:1, inclusive com o mouse em cima do botão; borda de controle, foco e gráfico ≥ 3:1). Conta de papel: o efeito em tela ainda não foi renderizado e é critério de aceite das etapas de cor.

| Token                                               | Escuro hoje → alvo          | Claro hoje → alvo             |
| --------------------------------------------------- | --------------------------- | ----------------------------- |
| `--primary` (fundo)                                 | 190 95% 55% → igual         | 190 95% 40% → **190 95% 31%** |
| `--primary-text` (novo; é o que `text-primary` usa) | — → 190 95% 55%             | — → **190 95% 25%**           |
| `--ring`, `--sidebar-ring`                          | 190 95% 55% → igual         | 190 95% 40% → 190 95% 31%     |
| `--sidebar-primary`                                 | 190 95% 55% → igual         | 190 95% 40% → 190 95% 25%     |
| `--secondary-foreground`                            | 0 0% 98% → 0 0% 100%        | 0 0% 100% → igual             |
| `--secondary-text` (novo)                           | — → 260 60% 73%             | — → 260 50% 44%               |
| `--accent`                                          | 330 80% 60% → igual         | 330 70% 50% → 330 70% 48%     |
| `--accent-foreground`                               | 0 0% 98% → 240 10% 6%       | 0 0% 100% → igual             |
| `--accent-text` (novo)                              | — → 330 80% 68%             | — → 330 70% 40%               |
| `--destructive`                                     | 0 72% 55% → 0 72% 51.5%     | 0 72% 50% → igual             |
| `--destructive-text` (novo)                         | — → 0 72% 65%               | — → 0 72% 41%                 |
| `--success`                                         | 152 60% 45% → igual         | 152 55% 38% → 152 55% 31%     |
| `--success-foreground`                              | 0 0% 98% → 240 10% 6%       | 0 0% 100% → igual             |
| `--success-text` (novo)                             | — → 152 60% 45%             | — → 152 55% 27%               |
| `--warning`                                         | 38 92% 50% → igual          | 38 92% 45% → igual            |
| `--warning-text` (novo)                             | — → 38 92% 50%              | — → 38 92% 26%                |
| `--info`, `--info-foreground` (novos)               | — → 217 91% 66%, 240 10% 6% | — → 217 91% 50%, 0 0% 100%    |
| `--info-text` (novo)                                | — → 217 91% 66%             | — → 217 91% 42%               |
| `--muted-foreground`                                | 240 5% 55% → 240 5% 60%     | 240 5% 45% → 240 5% 41%       |
| `--input` (borda de controle)                       | 240 6% 18% → 240 6% 43%     | 240 6% 85% → 240 6% 56%       |
| `--border` (divisória)                              | igual                       | igual                         |

Os tokens `*-text` entram por `extend.textColor` no `tailwind.config.ts`: `text-primary`, `text-destructive`, `text-success` etc. passam a usar a versão legível **sem trocar classe em nenhuma tela**. Opacidade em texto (`text-*/60`) deixa de existir.

### B2. Situação da OS (mesma cor em selo, gráfico e PDF; sempre com o nome escrito)

| Situação    | Escuro                             | Claro                              |
| ----------- | ---------------------------------- | ---------------------------------- |
| Aberta      | 217 91% 66%                        | 217 91% 42%                        |
| Aprovada    | 280 70% 69%                        | 280 70% 45%                        |
| Em produção | 38 92% 50%                         | 38 92% 26%                         |
| Pronta      | 195 85% 55%                        | 195 85% 28%                        |
| Entregue    | 152 60% 45%                        | 152 55% 27%                        |
| Concluída   | 152 60% 45% + ícone de confirmação | 152 55% 27% + ícone de confirmação |
| Cancelada   | 0 72% 68%                          | 0 72% 41%                          |

Fundo do selo = a própria cor a 15%. Os `--status-*-bg`, repetidos, saem. Classes: `text-status-aberta`, `bg-status-aberta/15`.

### B3. Gráficos

`--chart-1` a `--chart-6` = `primary`, `secondary`, `accent`, `warning`, `success`, `info`. Única exceção: `--chart-4` no claro é `38 92% 40%` (3,29:1), porque o `warning` do claro mede 2,63:1 sobre o cartão. Gráfico de situação usa as cores da B2. Série única usa uma cor só. Eixo e legenda em 12 px, `muted-foreground`.

### B4. Vocabulário

| Conceito           | Termo único                                                    | Sai                                      |
| ------------------ | -------------------------------------------------------------- | ---------------------------------------- |
| Ordem de serviço   | "Ordem de serviço" em título; "OS" em etiqueta, coluna e botão | O.S., OS OS-…, CRIAR O.S.                |
| Item da biblioteca | Arquivo                                                        | Asset, assets, DAM (em texto)            |
| Marca do cliente   | Guia da marca                                                  | Brand, Brand Guidelines, Manual de Marca |
| Modelo pronto      | Modelo                                                         | Template                                 |
| Rascunho           | Rascunho                                                       | Draft                                    |
| Pedido de geração  | Geração / Fila de gerações                                     | Job, batch                               |
| Ver antes          | Pré-visualização                                               | Preview, Prévia                          |
| Ações de arquivo   | Enviar, Baixar                                                 | Upload, Download                         |
| Prompt             | Prompt (termo do ofício, fica)                                 | —                                        |

Nomes do menu não mudam: **Dashboard**, **Mockup Studio**, **Magic Up**, **Video Studio** e os nomes dos itens. A trilha, a busca rápida e o título da tela repetem o nome que está no menu.

---

## Tabela de migração: valor atual → padrão

| Hoje                                                                                    | Usos                         | Vira                                                                                                  |
| --------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------------------------------------------------------------------------------- |
| `text-[7px]`, `text-[8px]`, `text-[9px]`, `text-[10px]`, `text-[11px]`, `text-[0.8rem]` | 3 + 26 + 76 + 499 + 98 + 1   | `text-caption` (12)                                                                                   |
| `text-xs` / `text-sm` / `text-base`                                                     | 760 / 403 / 35               | `text-caption` / `text-body` / `text-body-lg` (mesmos tamanhos; troca só quando o arquivo for tocado) |
| H1 `text-sm`, 14 px                                                                     | 14 telas                     | `text-title-sm` (20)                                                                                  |
| H1 `text-base` e `text-lg`                                                              | 5 telas                      | `text-title` (24)                                                                                     |
| H1 `text-3xl`                                                                           | 5 telas de trabalho          | `text-title` (24)                                                                                     |
| `CardTitle` `text-2xl`                                                                  | padrão do componente         | `text-section` (16)                                                                                   |
| `text-[160px]`, `text-[120px]`, `text-5xl`                                              | 3                            | `text-showcase` (36)                                                                                  |
| `font-mono` em prosa ou rótulo                                                          | cerca de 443 textos visíveis | Inter (`font-mono` só nos casos da A3)                                                                |
| `font-bold` em Inter                                                                    | 145 textos                   | `font-semibold`                                                                                       |
| `gap-1.5`, `space-y-1.5`                                                                | 161 + 54                     | `gap-2`, `space-y-2`                                                                                  |
| `py-1.5`, `p-1.5`, `px-1.5`                                                             | 52 + 33 + 48                 | `py-1` ou `py-2`, `p-2`, `px-2`                                                                       |
| `p-2.5`, `py-2.5`, `px-2.5`                                                             | 24 + 22 + 11                 | `p-2` ou `p-3`, `py-2`, `px-3`                                                                        |
| Card `p-3`, `p-5`                                                                       | 12 + 8                       | `p-4`                                                                                                 |
| `h-6`, `h-7` em `Button`                                                                | 25 + 94                      | `size="xs"` ou `size="icon-sm"` (32)                                                                  |
| Raio 8 / 10 / 12 (`sm`/`md`/`lg`), 16, 24, avulsos                                      | 762 usos                     | 4 / 8 / 12, `rounded-lg`                                                                              |
| `shadow-sm` / `shadow-md`, `lg`, `xl`, `2xl`                                            | 13 / 42                      | `shadow-card` / `shadow-elevated`                                                                     |
| `z-[9998]`, `z-[9999]`, `z-[100]`, `z-50`…                                              | 75                           | `z-tour`, `z-toast`, `z-overlay`…                                                                     |
| `duration-300`, `500`, `700`, `1000`                                                    | 17                           | `duration-200`                                                                                        |
| `emerald-*`, `green-*`                                                                  | 106                          | `success`                                                                                             |
| `amber-*`, `yellow-*`, `orange-*`                                                       | 112                          | `warning`                                                                                             |
| `red-*`, `rose-*`                                                                       | 25                           | `destructive`                                                                                         |
| `sky-*`, `blue-*`                                                                       | 11                           | `info`                                                                                                |
| `purple-*`, `cyan-*`                                                                    | 6                            | `warning` ou `destructive`, pela gravidade                                                            |
| Hex e hsl fixos na interface                                                            | 38                           | `--chart-*` ou token semântico                                                                        |
| `max-w-sm…5xl` em janela                                                                | 8 larguras                   | `size="sm" / "md" / "lg"`                                                                             |

Continuam como estão, por serem dado e não interface: cores dentro do canvas, do PDF exportado, das paletas de vídeo e das marcas dos clientes (169 dos 189 hex).

## Referências de proporção (não de cópia)

| Produto           | O que serve de medida                                                                                            | Fonte                                                                                                                                                     |
| ----------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Atlassian (Jira)  | corpo 14/20, apoio 12/16, menor texto 12 px; título de 20/24 a 24/28; título nunca maior que 2× o corpo          | [Typography](https://atlassian.design/foundations/typography), [Applying typography](https://atlassian.design/foundations/typography/applying-typography) |
| Shopify (Polaris) | apoio 12/16 no computador; título de página 20 a 24 px; corpo de 13 px no computador e 16 px no celular          | [@shopify/polaris-tokens 9.4.2](https://www.npmjs.com/package/@shopify/polaris-tokens)                                                                    |
| Linear            | densidade maior no menu, alinhamento de ícone e rótulo, texto neutro mais escuro no claro e mais claro no escuro | [How we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui)                                                                 |
