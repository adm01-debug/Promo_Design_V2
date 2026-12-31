# Onda 10: Um só padrão e nada sobrando (parte 2 de 2) — E181–E190

### E181 — Bordas, divisórias, desfoque, camadas e espaços com um valor só

- **Rastreio:** DS-C63, DS-C64, DS-C68, P150-E040, P150-E055, P150-E058
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E179, E180, E182, E183
- **Objetivo de negócio:** as telas têm o mesmo acabamento e uma mudança de padrão vale para todas.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-C63 (`AUDITORIA.md` §6): O PLANO-150 marca 'feito', mas o módulo ainda usa /10, /20, /30, /40, /50 e /60. Evidência: `src/features/mockup/components/EditorRightPanel.tsx` (5x /20), `MockupRightPanel.tsx` (/10, /20, 5x /30), `ClientPatternBadge.tsx` (/30) (…) · DS-C64 (`AUDITORIA.md` §6): O MockupListItem foi corrigido, mas restam 15 usos de border-border ou divide-border com transparência (/30, /50, /60), que quase somem no fundo. Evidência: `src/features/organization/components/BrandRecommendationPanel.tsx:95`,143,175,216; `src/components/ColumnSelector.tsx:103`. · DS-C68 (`AUDITORIA.md` §6): As telas de OS e Configurações usam sm; faltam 3 pontos da Biblioteca. Evidência: `src/features/dam/pages/DamPreviewPage.tsx:367` (md) · `src/features/dam/components/BrandPreviewCard.tsx:47` e (…) · P150-E040 (`PLANO-150.md`): 11 usos de z-10 e z-[1] fora da escala nomeada (mesmo valor de z-base, sem efeito visual). Evidência: `src/components/ProjectCard.tsx:59` e :67; `src/features/magic-up/pages/MagicUpHistory.tsx:549` e :575; `src/features/video/pages/VideoHistory.tsx:225` · P150-E055 (`PLANO-150.md`): 3 usos de hover:text-primary/80. Evidência: `src/features/video/pages/VideoNew.tsx:425`, :455 e :489 · P150-E058 (`PLANO-150.md`): gap-1.5, space-y-1.5 e pr-2.5 em telas novas. Evidência: `src/features/dam/pages/DamPreviewPage.tsx:390`; `src/features/audit/components/AuditAlertsManager.tsx:164`.
- **Escopo — fazer:**
  1. (DS-C63) Trocar border-primary/10, /20, /30, /50 e /60 por border-primary/40 (realce) ou border-primary (selecionado, contorno da logo) nos 7 arquivos de src/features/mockup/.
  2. (DS-C64) Trocar border-border/NN e divide-border/NN por border-border e divide-border em todo src, menos nas amostras de cor redondas (`VideoMoodboard.tsx:258` e `VideoCinema.tsx:320`).
  3. (DS-C68) Trocar os 3 pontos por backdrop-blur-sm.
  4. (P150-E040) Trocar z-10 por z-base e z-[1] por z-base, conferindo a ordem no VideoHistory; acrescentar ao ESLint a recusa de z-`<número>`.
  5. (P150-E055) Trocar hover:text-primary/80 por hover:no-underline.
  6. (P150-E058) gap-1.5 → gap-2, space-y-1.5 → space-y-2, pr-2.5 -mr-2.5 → pr-3 -mr-3.
- **Escopo — NÃO fazer:** Não mexer em cores de fundo nem em outros módulos. Não mudar o valor de --border. Não mudar opacidade nem cor. Não mudar a escala. Não mexer em outros links. Não mexer em outros espaços.
- **Arquivos/objetos esperados:** `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/mockup/components/ClientPatternBadge.tsx`, `src/features/mockup/components/EditorViewThumbnails.tsx`, `src/features/mockup/components/MockupCanvas.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/dam/pages/DamPreviewPage.tsx`, `src/features/dam/components/BrandPreviewCard.tsx`, `src/features/dam/components/ExportProgressPanel.tsx`, e mais 2 citados no escopo
- **Checklist de conclusão:**
  - [ ] `rg -oN 'border-primary/(10|20|30|50|60)' src/features/mockup -g '*.tsx' | wc -l` devolve 0 (hoje 16)
  - [ ] `rg -o --no-filename '(border|divide)-border/[0-9]+' src -g '*.tsx' | wc -l` → 2
  - [ ] `rg -oP 'backdrop-blur(?!-sm)' src -g '*.tsx' | wc -l` → 0
  - [ ] `rg -o --pcre2 '(?<![-a-z])z-(\[[0-9]+\]|[0-9]+)' src -g '*.tsx' -g '!**/animations/**' | wc -l` → 0
  - [ ] eslint . --max-warnings=0 termina com 0 problemas
  - [ ] `rg -o 'text-(muted-foreground|sidebar-foreground|foreground|primary)/[0-9]+' src -g '*.tsx' -g '!**/animations/**' | wc -l` → 0
  - [ ] O comando de aceite da E058 no PLANO-150 devolve 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-C63, DS-C64, DS-C68, P150-E040, P150-E055, P150-E058 → resolvido (E181)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E182 — Etiquetas, contadores e cartões com acabamento correto

- **Rastreio:** P150-E072, P150-E045, P150-E060, EX-23
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E180, E181, E183, E184
- **Objetivo de negócio:** contador e etiqueta cabem no lugar certo, e nada disputa atenção com a ação principal.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E072 (`PLANO-150.md`): O componente Badge declara size sm, mas não o recebe: o tamanho é ignorado e vai para o HTML. Nenhuma tela usa ainda. Evidência: `src/components/ui/badge.tsx:20-23` e :36-37 · P150-E045 (`PLANO-150.md`): Ao trocar o tamanho antigo, os dois contadores ficaram sem classe de texto: herdam 16 px no menu e 14 px no sino, dentro de um círculo de 18 px. Evidência: `src/components/AppSidebar.tsx:170`; `src/components/NotificationPanel.tsx:246` · P150-E060 (`PLANO-150.md`): O degradê saiu e o verde de aprovar está certo, mas 'Usar esta receita' ficou na variante cheia em todos os cartões; o aceite pede no máximo 1 botão cheio à vista. Evidência: `src/features/video/pages/VideoInspiration.tsx:129-136` · EX-23 (`AUDITORIA-COMPLETA.md` §1.5): O cartão não tem cor de fundo própria; só o rodapé tem `bg-card`. Ao esticar para igualar o vizinho, sobra a cor da página no pé. Evidência: `src/features/magic-up/components/MagicUpResultsGrid.tsx:79` e :124
- **Escopo — fazer:**
  1. (P150-E072) Em `badge.tsx`, receber size e passar para badgeVariants({ variant, size }).
  2. (P150-E045) Acrescentar text-caption e px-1 aos dois contadores.
  3. (P150-E060) Acrescentar `variant="outline"` ao botão 'Usar esta receita' do RecipeCard.
  4. (EX-23) Acrescentar `bg-card` à className do `motion.div` do cartão (linha 79). O rodapé continua como está.
- **Escopo — NÃO fazer:** Não mudar as etiquetas existentes. Não mudar a contagem. Não mudar o texto nem a ação. Não mexer em textos, cores ou ordem de outras partes da tela.
- **Arquivos/objetos esperados:** `src/components/ui/badge.tsx`, `src/components/ui/__tests__/badge.test.tsx` (novo), `src/components/AppSidebar.tsx`, `src/components/NotificationPanel.tsx`, `src/features/video/pages/VideoInspiration.tsx`, `src/features/magic-up/components/MagicUpResultsGrid.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'badgeVariants({ variant, size })' src/components/ui/badge.tsx` → 1
  - [ ] vitest: `<Badge size="sm">` tem a classe h-5 e não tem atributo size
  - [ ] Em 1366 px, com 12 OS abertas e 12 avisos, os dois contadores têm font-size 12px e scrollWidth <= clientWidth
  - [ ] `sed -n '129,136p' src/features/video/pages/VideoInspiration.tsx | grep -c 'variant="outline"'` → 1
  - [ ] Em /video/inspiration a 1366 px, 0 botões de cartão têm o fundo da cor primária
  - [ ] `sed -n '74,82p' src/features/magic-up/components/MagicUpResultsGrid.tsx | grep -c 'bg-card'` → 1
  - [ ] Em /magicup/generate a 1366 px, com um cartão de nome em 1 linha ao lado de um de 2 linhas, a cor calculada do cartão e a do rodapé são iguais
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E072, P150-E045, P150-E060, EX-23 → resolvido (E182)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E183 — Restos de texto e ícone em Configurações, Dashboard e PDF da marca

- **Rastreio:** DS-O79, DS-O112, DS-O114, DS-K108, DS-K107
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E180–E182, E184
- **Objetivo de negócio:** as telas de uso diário não mostram sigla, erro falso nem escolha que se perde.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-O79 (`AUDITORIA.md` §6): viewMode começa sempre em grid; só o número de colunas é guardado no navegador. Evidência: `src/pages/Dashboard.tsx:56` (colunas já ficam guardadas em `src/components/ColumnSelector.tsx:125`) · DS-O112 (`AUDITORIA.md` §6): Agora só dono e administrador veem o botão, mas ele continua gravando 'Erro de teste manual' como erro comum. Evidência: `src/pages/Settings.tsx:98-111` · DS-O114 (`AUDITORIA.md` §6): O aal1 foi traduzido; restam 'elevar esta sessão a AAL2' e '(AAL2)' nas mensagens de 2FA. Evidência: `src/pages/Settings.tsx:192-197` e 473 (nível traduzido) · 299-300 e 467 (AAL2 escrito) · DS-K108 (`AUDITORIA.md` §6): Restam 3 pontos: filtro ativo, histórico de situação e aviso de arrastar do Dashboard. Evidência: `src/components/FilterChip.tsx:44` (✓) · `src/features/service-orders/components/StatusHistoryPanel.tsx:79` (→) · `src/pages/Dashboard.tsx:420` (⠿) · DS-K107 (`AUDITORIA.md` §6): Nas telas os emojis soltos saíram. Falta o PDF do manual: os títulos são "✓ Do" e "✗ Don't"; além do inglês, a fonte padrão do jsPDF não tem esses símbolos. Evidência: `src/features/dam/lib/brand-kit-pdf.ts:156-157`; `src/components/FilterChip.tsx:44`
- **Escopo — fazer:**
  1. (DS-O79) Guardar viewMode no localStorage (ex.: promo-dashboard-view), com leitura e gravação protegidas por try/catch, no mesmo padrão de getDefaultColumns.
  2. (DS-O112) Mostrar o botão Testar só em desenvolvimento (import.meta.env.DEV).
  3. (DS-O114) Trocar por 'confirmar o segundo fator nesta sessão' e tirar '(AAL2)'.
  4. (DS-K108) Trocar por Check, ArrowRight e GripVertical do lucide, com aria-hidden.
  5. (DS-K107) Trocar por "Faça" e "Não faça" em `brand-kit-pdf.ts`, sem símbolo. Em FilterChip, usar o ícone Check do lucide no lugar do texto ✓.
- **Escopo — NÃO fazer:** Não criar tabela no banco para isso. Não mexer no ErrorLogger. Não mudar a lógica do segundo fator. Não tirar o sinal do filtro ativo: ele é o que o diferencia além da cor. Não tirar os emojis dos estilos do Magic Up: são dado escolhido pela pessoa.
- **Arquivos/objetos esperados:** `src/pages/Dashboard.tsx`, `src/pages/Settings.tsx`, `src/components/FilterChip.tsx`, `src/features/service-orders/components/StatusHistoryPanel.tsx`, `src/features/dam/lib/brand-kit-pdf.ts`
- **Checklist de conclusão:**
  - [ ] Novo teste: salvar 'list', montar de novo → viewMode 'list'
  - [ ] Teste: localStorage que lança erro → 'grid', sem quebrar a tela
  - [ ] `grep -c 'useState<"grid" | "list">("grid")' src/pages/Dashboard.tsx` → 0
  - [ ] `grep -c 'import.meta.env.DEV' src/pages/Settings.tsx` → 1 ou mais
  - [ ] Na build de produção, /settings como administrador mostra Atualizar e Limpar, sem Testar
  - [ ] `sed -n '293,303p;464,469p' src/pages/Settings.tsx | grep -c AAL2` → 0
  - [ ] `rg -n '✓|⠿' src/components/FilterChip.tsx src/pages/Dashboard.tsx | wc -l` → 0
  - [ ] `grep -c '→' src/features/service-orders/components/StatusHistoryPanel.tsx` → 0
  - [ ] `rg -c "✓ Do|✗ Don't" src/features/dam/lib/brand-kit-pdf.ts` → nenhuma linha
  - [ ] `grep -c '✓' src/components/FilterChip.tsx` → 0
  - [ ] O PDF baixado do guia da marca mostra Faça e Não faça
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-O79, DS-O112, DS-O114, DS-K108, DS-K107 → resolvido (E183)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E184 — Fontes do próprio site e só duas famílias

- **Rastreio:** PR-35, PR-34
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E182, E183, E186, E187
- **Objetivo de negócio:** acabar com isto: a primeira pintura depende de um servidor de fora, e o endereço de quem acessa vai para o Google.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D48
- **Contexto mínimo:** PR-35 (`PLANO-150.md`, propostas): Não feito: o index.html carrega de fonts.googleapis.com. Evidência: index.html:24-36; `src/features/dam/lib/google-fonts-loader.ts:42` (guia da marca também usa o Google) · PR-34 (`PLANO-150.md`, propostas): Não feito: Inter, Space Grotesk e JetBrains Mono seguem no index.html. Evidência: index.html:30 e :35; `src/index.css:78-80`
- **Escopo — fazer:**
  1. (PR-35) Instalar os pacotes @fontsource das famílias que ficarem, importar só os pesos usados em `main.tsx` e tirar os 4 links do Google do index.html. A regra do `vercel.json` continua liberando o Google, porque o guia da marca usa fontes de clientes.
  2. (PR-34) Trocar --font-display por Inter em `index.css` e tirar Space Grotesk do endereço das fontes no index.html. Manter a classe font-display, que passa a apontar para Inter.
- **Escopo — NÃO fazer:** Não apertar a CSP de fontes nesta etapa. Não mexer no carregador de fontes do guia da marca (google-fonts-loader).
- **Arquivos/objetos esperados:** `index.html`, `src/main.tsx`, `package.json`, `src/index.css`
- **Checklist de conclusão:**
  - [ ] `grep -c 'fonts.googleapis' index.html` → 0
  - [ ] Na aba Rede de /auth, 0 requisição para fonts.googleapis.com e fonts.gstatic.com
  - [ ] O guia de uma marca com fonte do Google continua mostrando a fonte
  - [ ] `grep -c 'Space' index.html src/index.css` → 0 nos dois
  - [ ] Na aba Rede de /, nenhum arquivo de Space Grotesk é baixado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-35, PR-34 → resolvido (E184)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E185 — Remover estilos, componentes e funções que nenhuma tela usa

- **Rastreio:** DS-C42, DS-K121, ORF-utilitarios
- **Onda / ordem:** onda 10 · depois de E182 · paralelizável com E186, E188, E189
- **Objetivo de negócio:** acabar com isto: só manutenção: quem edita se confunde sobre qual cor vale.
- **Tipo:** front · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-C42 (`AUDITORIA.md` §6): Seguem sem uso: .text-gradient-accent, .bg-gradient-accent, cores glow.* e as variáveis --glow-*, sidebar-ring, sidebar-primary-foreground, fundo hover-veil e as (…) Evidência: `src/index.css:253` e :264; `tailwind.config.ts:137-141`, :153-155, :172-187 (0 uso em src por rg) · DS-K121 (`AUDITORIA.md` §6): radio-group e os demais já saíram. Restam `chart.tsx` e `form.tsx`, sem nenhuma importação. Evidência: `src/components/ui/chart.tsx` e `src/components/ui/form.tsx` (0 importação por rg) · ORF-utilitarios (`_orfaos-2026-12-17.md`): Remover as duas e a permissão delas. Evidência: `src/features/mockup/lib/mesh-warp.ts:78` (getWarpConfig); `src/features/dam/lib/color-contrast.ts:38` (wcagLevel)
- **Escopo — fazer:**
  1. (DS-C42) Apagar as classes, cores e animações listadas de `index.css` e `tailwind.config.ts`. Manter --gradient-accent só se algo ainda a usar.
  2. (DS-K121) Apagar `src/components/ui/chart.tsx` e `form.tsx`. Se react-hook-form e @hookform/resolvers ficarem sem uso, tirar do `package.json` no mesmo PR.
  3. (ORF-utilitarios) Apagar as funções, os testes que só cobrem elas e as linhas da lista de permitidos.
- **Escopo — NÃO fazer:** Não remover --shadow-glow, pulse-glow nem tokens de status e gráfico: têm uso. Não remover recharts: os gráficos das telas usam direto. Não mudar o cálculo da curvatura.
- **Arquivos/objetos esperados:** `src/index.css`, `tailwind.config.ts`, `src/components/ui/chart.tsx`, `src/components/ui/form.tsx`, `package.json`, `src/features/mockup/lib/mesh-warp.ts`, `src/features/dam/lib/color-contrast.ts`, `scripts/scan-orfaos.mjs`
- **Checklist de conclusão:**
  - [ ] `rg -c 'gradient-accent|--glow-|hover-veil|accordion' src/index.css tailwind.config.ts` → nenhuma linha
  - [ ] `vitest run src/test/contraste-tokens.test.ts` passa
  - [ ] `npm run build` termina com código 0
  - [ ] `ls src/components/ui/chart.tsx src/components/ui/form.tsx` → arquivo não existe
  - [ ] `npx tsc --noEmit -p tsconfig.app.json` termina com código 0
  - [ ] `grep -rnE 'wcagLevel|getWarpConfig' src | wc -l` → 0
  - [ ] CI verde (job checks) na PR
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-C42, DS-K121, ORF-utilitarios → resolvido (E185)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E186 — Remover o código morto do Bitrix

- **Rastreio:** MST-bitrix-call
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E184, E185, E187, E188
- **Objetivo de negócio:** acabar com isto: só peso e confusão.
- **Tipo:** edge · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D50
- **Contexto mínimo:** MST-bitrix-call (`_master.md`): Bitrix foi desligado e nada importa esse arquivo. Evidência: `supabase/functions/_shared/bitrix-call.ts`; `supabase/functions/_shared/bitrix_call_test.ts`; `docs/pendencias/_master.md:478`
- **Escopo — fazer:**
  1. Apagar os dois arquivos e atualizar `_master.md`.
- **Escopo — NÃO fazer:** Não remover colunas ou registros com dados do Bitrix.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/bitrix-call.ts`, `supabase/functions/_shared/bitrix_call_test.ts`, `docs/pendencias/_master.md`
- **Checklist de conclusão:**
  - [ ] `grep -rn 'bitrix-call' supabase src | wc -l` → 0
  - [ ] gate deno verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: MST-bitrix-call → resolvido (E186)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E187 — Remover o código de exportação sem tela

- **Rastreio:** ORF-exportacao
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E184, E186, E188, E189
- **Objetivo de negócio:** acabar com isto: código guardado pode voltar por engano.
- **Tipo:** front · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D50
- **Contexto mínimo:** ORF-exportacao (`_orfaos-2026-12-17.md`): Exportar com dado de cliente saiu das telas por ordem do dono. Evidência: `docs/pendencias/_orfaos-2026-12-17.md`; lista de permitidos do verificador de órfãos (16 linhas, 9 de exportação)
- **Escopo — fazer:**
  1. Apagar os nove arquivos, os trechos comentados nos painéis e as linhas da lista de permitidos.
- **Escopo — NÃO fazer:** Não mexer no PDF da OS nem no download do mockup.
- **Arquivos/objetos esperados:** `scripts/scan-orfaos.mjs`, `docs/pendencias/_orfaos-2026-12-17.md`
- **Checklist de conclusão:**
  - [ ] gate de órfãos verde com 9 linhas a menos
  - [ ] teste exportar-excluir-telas verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: ORF-exportacao → resolvido (E187)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E188 — Confirmar que ninguém usa e retirar a ponte

- **Rastreio:** ORF-bridge
- **Onda / ordem:** onda 10 · depois de E001 · paralelizável com E185–E187
- **Objetivo de negócio:** acabar com isto: função publicada sem dono é manutenção e risco à toa.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D51
- **Contexto mínimo:** ORF-bridge (`_orfaos-2026-12-17.md`): Decidir uso ou retirada. Evidência: `supabase/functions/external-db-bridge/contract.ts:15` (cita `audit_logs`, tabela que não existe; a real é `audit_log`); nenhum chamador em src.
- **Escopo — fazer:**
  1. Ver nos registros de 30 dias se houve chamada; sem chamadas, remover a função, o teste e as citações.
- **Escopo — NÃO fazer:** Não retirar se houver qualquer chamada.
- **Arquivos/objetos esperados:** `supabase/functions/external-db-bridge/` (⚠️ confirmar o arquivo), `docs/API.md`, `ARCHITECTURE.md`
- **Checklist de conclusão:**
  - [ ] registro de 30 dias com 0 chamadas anotado na PR
  - [ ] `ls supabase/functions/ | grep -c external-db-bridge` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: ORF-bridge → resolvido (E188)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E189 — Retirar a limpeza que não limpa

- **Rastreio:** EXP-cleanup
- **Onda / ordem:** onda 10 · depois de E137 · paralelizável com E185, E187
- **Objetivo de negócio:** acabar com isto: confunde e contraria a ordem de não apagar.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D51
- **Contexto mínimo:** EXP-cleanup (`_exportar-excluir-2026-12-26.md`): Risco eliminado no banco; sobra função e ações de limpeza sem efeito. Evidência: supabase/functions/cleanup-expired-data/; supabase/migrations/20261231140000 (funções de limpeza só registram 'skipped' e DELETE revogado)
- **Escopo — fazer:**
  1. Remover cleanup-expired-data do repositório e do projeto, e as ações cleanup e `cleanup_per_org` do admin-maintenance e da tela; atualizar inventário, `API.md` e o smoke. Remover purgeMany e remove, sem uso, dos hooks da biblioteca.
- **Escopo — NÃO fazer:** Não apagar registro nem as travas de DELETE.
- **Arquivos/objetos esperados:** `supabase/functions/cleanup-expired-data/` (⚠️ confirmar o arquivo), `supabase/functions/admin-maintenance/index.ts`, `src/features/dam/hooks/` (⚠️ confirmar o arquivo), `docs/API.md`
- **Checklist de conclusão:**
  - [ ] `ls supabase/functions/ | grep -c cleanup` → 0
  - [ ] `grep -rn 'purgeMany' src | wc -l` → 0
  - [ ] `contratos_inventario_test` verde com 13 funções
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EXP-cleanup → resolvido (E189)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E190 — Verificar a onda 10 em produção

- **Rastreio:** IDs de E170–E189
- **Onda / ordem:** onda 10 · depois de E170–E189 · paralelizável com nenhuma
- **Objetivo de negócio:** a mesma coisa tem a mesma cara em todas as telas e o que morreu sai do sistema.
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
  - [ ] E170–E189: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
