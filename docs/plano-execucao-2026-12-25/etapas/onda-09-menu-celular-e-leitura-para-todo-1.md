# Onda 9: Menu, celular e leitura para todos (parte 1 de 2) — E152–E160

Objetivo: achar a tela, ler e tocar funciona no celular, no teclado e no leitor de tela. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E154 & E157 & E159 & E160 & E161 & E162 & E163 & E164 & E165 & E166 & E167 & E168
  E009 --> E152
  E152 --> E153 & E155
  E154 --> E156
  E155 --> E156
  E157 --> E158
  subgraph fim [todas as etapas da onda]
    E169
  end
```

### E152 — Fazer o menu inteiro rolar em tela baixa, com o rodapé em 320 px

- **Rastreio:** EX-13, P150-E056
- **Onda / ordem:** onda 9 · depois de E009 · paralelizável com E154, E157–E159
- **Objetivo de negócio:** acabar com isto: quem usa o celular deitado não consegue trocar de tela nem sair da conta.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-13 (`AUDITORIA-COMPLETA.md` §1.5): O rodapé do menu tem altura fixa e não rola: no toque são até 7 itens de 44 px mais usuário e atalhos (mais de 390 px), numa tela deitada de cerca de 375 px. Evidência: `src/components/AppSidebar.tsx:245` (só os módulos rolam); `src/components/AppSidebar.tsx:310` e :484 · P150-E056 (`PLANO-150.md`): Com Arquivados, dono e administrador têm 8 linhas de 32 px: rodapé de cerca de 345 px e módulos com cerca de 367 px em 768 (a meta era até 320 e pelo menos 380). Evidência: `src/components/AppSidebar.tsx:310-531` (Arquivados em :421)
- **Escopo — fazer:**
  1. (EX-13) Em `AppSidebar.tsx`, quando a altura for menor que 640 px (variante [@media(max-height:640px)]), a rolagem passa para o aside inteiro (overflow-y-auto) e o nav perde flex-1/overflow próprio; o logo segue fixo no topo. Trocar h-screen por h-dvh e tirar touch-none do aside, que bloqueia a rolagem por toque.
  2. (P150-E056) Se PR-08 for aprovada, esta etapa cai. Se não, tirar Arquivados do rodapé e abrir a tela por um botão dentro de Organização.
- **Escopo — NÃO fazer:** Não esconder itens nem reduzir o alvo de toque abaixo de 44 px. Não deixar /organization/archived sem entrada.
- **Arquivos/objetos esperados:** `src/components/AppSidebar.tsx`, `e2e/menu-tela-baixa.spec.ts` (novo), `src/features/organization/pages/OrganizationPage.tsx`
- **Checklist de conclusão:**
  - [ ] Teste Playwright em 812x375 e 667x375 com hasTouch: o botão "Sair da conta" fica dentro da área visível depois de scrollIntoViewIfNeeded e pode ser tocado
  - [ ] No mesmo teste, os 4 módulos do menu são alcançáveis por rolagem
  - [ ] Em 1366x768 o rodapé continua fixo (posição de "Sair da conta" não muda ao rolar os módulos)
  - [ ] Em 1366x768, como dono, o rodapé do menu mede no máximo 320 px (getBoundingClientRect)
  - [ ] `vitest run src/components/__tests__/rotas-com-entrada.test.ts` passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-13, P150-E056 → resolvido (E152)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E153 — Menu que mantém o foco, lembra se está recolhido, e busca que acha Arquivados

- **Rastreio:** EX-21, P150-E124, P150-E129
- **Onda / ordem:** onda 9 · depois de E152 · paralelizável com E157–E160
- **Objetivo de negócio:** acabar com isto: quem usa teclado ou leitor de tela perde o lugar a cada módulo aberto.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-21 (`AUDITORIA-COMPLETA.md` §1.5): O botão do módulo é um componente criado dentro do AppSidebar: a cada abertura o React o destrói e recria, e o foco se perde. Falta tirá-lo para fora. Evidência: `src/components/AppSidebar.tsx:140` e :254 · P150-E124 (`PLANO-150.md`): A escolha é lida do navegador, mas um efeito que roda já na abertura a descarta (setRecolhidoManual(null)), então a partir de 1280 px o menu sempre volta aberto. Evidência: `src/components/AppLayout.tsx:47-49` (anula :35-44) · P150-E129 (`PLANO-150.md`): A busca monta a lista de `nav-items.ts`, e Arquivados está só no menu lateral. Evidência: `src/components/nav-items.ts:102-108`; `src/components/AppSidebar.tsx:421-423`; `src/components/CommandPalette.tsx:44-57`
- **Escopo — fazer:**
  1. (EX-21) Mover ModuleButton para fora de AppSidebar (componente de topo no mesmo arquivo), recebendo mod, ativo, expandido, collapsed, contador, naGaveta e onToggle por propriedade.
  2. (P150-E124) Em `AppLayout.tsx`, ao mudar a largura, reler a preferência: a partir de 1280 px usar o valor guardado; abaixo, null. Não rodar isso na primeira montagem.
  3. (P150-E129) Acrescentar Arquivados a rodape com o campo papeis: ["owner","admin"]; menu e busca filtram por can(). Apoio de busca: "excluidos restaurar devolver". Ajustar montarTrilha para manter Organização › Arquivados.
- **Escopo — NÃO fazer:** Não devolver o foco com setTimeout ou focus() manual; não mudar o visual. Não gravar preferência abaixo de 1280 px. Não liberar a tela para outros papéis.
- **Arquivos/objetos esperados:** `src/components/AppSidebar.tsx`, `src/components/__tests__/AppSidebar.test.tsx` (novo), `src/components/AppLayout.tsx`, `src/components/__tests__/AppLayout.test.tsx` (novo), `src/components/nav-items.ts`, `src/components/CommandPalette.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -cE '^  const ModuleButton' src/components/AppSidebar.tsx` → 0
  - [ ] `vitest run src/components/__tests__/AppSidebar.test.tsx` passa: focar "Magic Up", apertar Enter, e document.activeElement continua sendo o mesmo botão, com aria-expanded="true"
  - [ ] `vitest run src/components/__tests__/AppLayout.test.tsx` passa: com promo.sidebar-collapsed=1 e largura ampla, o aside monta com data-sidebar="collapsed" e continua assim após os efeitos
  - [ ] Em 1366 px: recolher, recarregar e o menu mede 64 px
  - [ ] `vitest run src/components/__tests__/CommandPalette.test.tsx` passa: dono digita arquivados e a tela aparece; membro não vê
  - [ ] vitest de nav-items: montarTrilha('/organization/archived') → Organização, Arquivados
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-21, P150-E124, P150-E129 → resolvido (E153)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E154 — Separar Arquivos de Mockup Studio no menu

- **Rastreio:** PR-07
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E152, E157–E159
- **Objetivo de negócio:** acabar com isto: quem procura um cliente ou arquivo não imagina que está em Mockup Studio.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D06
- **Contexto mínimo:** PR-07 (`PLANO-150.md`, propostas): Não feito: o grupo Mockup Studio tem 13 itens, 6 deles de arquivos e cadastro. Evidência: `src/components/nav-items.ts:51-66`
- **Escopo — fazer:**
  1. Em `nav-items.ts`, criar o módulo arquivos (path /dam) e mover os 6 itens. Em montarTrilha, trocar a base fixa "Mockup Studio" das telas de cliente por "Arquivos". Ajustar a descrição do tour. Busca rápida e trilha herdam da mesma lista.
- **Escopo — NÃO fazer:** Não mudar endereços nem permissões.
- **Arquivos/objetos esperados:** `src/components/nav-items.ts`, `src/hooks/use-onboarding-tour.ts`, `src/components/__tests__/nav-items.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `vitest run src/components/__tests__/nav-items.test.ts` passa: montarTrilha('/clients')[0].rotulo = 'Arquivos' e o módulo mockup tem 7 itens
  - [ ] `vitest run src/components/__tests__/rotas-com-entrada.test.ts` passa
  - [ ] Em /dam o menu abre o grupo Arquivos com Biblioteca marcada
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-07 → resolvido (E154)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E155 — Abrir um menu da conta, com Documentação só para dono e administrador

- **Rastreio:** PR-08, PR-31
- **Onda / ordem:** onda 9 · depois de E152 · paralelizável com E157–E160
- **Objetivo de negócio:** acabar com isto: sobra pouco espaço para as telas de trabalho, e o celular deitado perde Sair.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D06
- **Contexto mínimo:** PR-08 (`PLANO-150.md`, propostas): Não feito: são até 7 linhas no rodapé (com Arquivados), mais usuário, atalhos e Recolher: cerca de 345 px de 768. Evidência: `src/components/AppSidebar.tsx:310-531` · PR-31 (`PLANO-150.md`, propostas): Não feito: o item e a rota /docs não olham o papel da pessoa. A tela mostra o `ARCHITECTURE.md` inteiro. Evidência: `src/components/AppSidebar.tsx:467-482`; `src/pages/ArchitectureDocs.tsx:1`
- **Escopo — fazer:**
  1. (PR-08) Trocar as 6 NavLink e o Sair por um DropdownMenu no bloco do usuário, montado a partir de rodape (`nav-items.ts`), com Arquivados só para dono e administrador. Sair abre a confirmação. Manter o contador de avisos e os atalhos fora do menu.
  2. (PR-31) Usar can(["owner","admin"]) no menu, filtrar o item na busca rápida e, em /docs e /docs/padrao, mostrar "Acesso restrito" para os demais, depois que o papel carregar.
- **Escopo — NÃO fazer:** Não tirar as telas da busca rápida. Não tratar como proteção de segurança: o texto continua no pacote do site.
- **Arquivos/objetos esperados:** `src/components/AppSidebar.tsx`, `src/components/nav-items.ts`, `src/components/__tests__/AppSidebar.test.tsx` (novo), `src/components/CommandPalette.tsx`, `src/pages/ArchitectureDocs.tsx`, `src/pages/DesignReference.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -c '<NavLink' src/components/AppSidebar.tsx` → nenhuma linha
  - [ ] `vitest run src/components/__tests__/AppSidebar.test.tsx` passa: abrir a conta mostra Configurações, Organização, Integrações, Auditoria e Sair; membro comum não vê Arquivados
  - [ ] Em 1366x768 o rodapé mede no máximo 140 px
  - [ ] `vitest run src/components/__tests__/AppSidebar.test.tsx` passa: com papel de membro não existe link Documentação; com admin existe
  - [ ] Como membro, /docs mostra Acesso restrito e nenhum trecho do `ARCHITECTURE.md`
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-08, PR-31 → resolvido (E155)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E156 — Pôr em português os nomes que faltam no menu, na trilha e nos avisos

- **Rastreio:** PR-09
- **Onda / ordem:** onda 9 · depois de E154, E155 · paralelizável com E160–E163
- **Objetivo de negócio:** acabar com isto: quem não fala inglês não sabe o que cada tela faz.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D06
- **Contexto mínimo:** PR-09 (`PLANO-150.md`, propostas): Já traduzidos: Análises, Blocos do painel, Modo cinema. Faltam: Fila de jobs, Character Studio, Moodboard, Photodump, Templates, Dashboard OS, Preview de ativos e DAM. Evidência: `src/components/nav-items.ts:55`,58,61,63,80,93-95 e :166; `src/features/dashboard/constants.ts:29` e :37; `src/hooks/use-onboarding-tour.ts:39`.
- **Escopo — fazer:**
  1. Trocar os rótulos em `nav-items.ts` (e "Dashboard" por "Painel" na trilha), nos títulos das telas, em `constants.ts`, no tour, nas boas-vindas e nos guard(...) de `App.tsx`. Guardar o nome antigo como palavra de apoio em APOIOS da busca rápida.
- **Escopo — NÃO fazer:** Não mudar endereços nem os nomes Mockup Studio, Magic Up e Video Studio.
- **Arquivos/objetos esperados:** `src/components/nav-items.ts`, `src/components/CommandPalette.tsx`, `src/App.tsx`, `src/hooks/use-onboarding-tour.ts`, `src/features/dashboard/constants.ts`
- **Checklist de conclusão:**
  - [ ] `rg -c 'Character Studio|Photodump|Fila de jobs|Dashboard OS|Preview de ativos' src/components/nav-items.ts` → nenhuma linha
  - [ ] `rg -c 'Cinema Mode' src/features/dashboard/constants.ts src/hooks/use-onboarding-tour.ts` → nenhuma linha
  - [ ] Ctrl+K e digitar photodump acha a tela com o nome novo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-09 → resolvido (E156)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E157 — Tirar a estrela que não guarda nada dos projetos recentes

- **Rastreio:** FE-18, DS-O78
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E152–E155
- **Objetivo de negócio:** acabar com isto: a pessoa marca o favorito, volta e ele sumiu: perde a confiança no sistema.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D49
- **Contexto mínimo:** FE-18 (`AUDITORIA.md` §8): O favorito vive só na memória do cartão e some ao trocar de tela. Falta gravar ou tirar o botão. Evidência: `src/components/ProjectCard.tsx:33` e :56
- **Escopo — fazer:**
  1. (FE-18) Em `ProjectCard.tsx`, remover o botão de favorito e o estado fav. O cartão mistura rascunho, OS e imagem, que têm favoritos próprios (ou nenhum) nas suas telas; a estrela aqui promete algo que não existe.
- **Escopo — NÃO fazer:** Não criar tabela nova de favoritos nesta etapa.
- **Arquivos/objetos esperados:** `src/components/ProjectCard.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'setFav' src/components/ProjectCard.tsx` → 0
  - [ ] No Dashboard, o cartão de projeto recente não mostra botão "Adicionar aos favoritos"
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-18, DS-O78 → resolvido (E157)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E158 — Usar um só sinal de favorito em todas as telas

- **Rastreio:** DS-C36
- **Onda / ordem:** onda 9 · depois de E157 · paralelizável com E152–E155
- **Objetivo de negócio:** acabar com isto: a pessoa não reconhece de relance o que é favorito.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-C36 (`AUDITORIA.md` §6): Na Biblioteca é estrela azul (primary); no Magic Up e nos personagens é coração rosa (accent); o título de Favoritos do Magic Up usa coração azul. Evidência: `src/features/dam/components/AssetDetailDrawer.tsx:101`; `src/features/magic-up/pages/MagicUpHistory.tsx:578`.
- **Escopo — fazer:**
  1. Criar `src/components/FavoriteIcon.tsx` (Heart; ligado: fill-accent text-accent; desligado: cor do texto) e usar em AssetDetailDrawer, RelatedFavorites, MagicUpHistory, MagicUpHistoryDetail, MagicUpFavorites e CharacterStudio. Estrela fica só para Template e Contato principal.
- **Escopo — NÃO fazer:** Não mexer em como o favorito é gravado nem na estrela de Template.
- **Arquivos/objetos esperados:** `src/components/FavoriteIcon.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `rg -l 'FavoriteIcon' src/features | wc -l` → 6
  - [ ] `rg -n '<Star' src/features/dam/components/AssetDetailDrawer.tsx src/features/dam/components/RelatedFavorites.tsx | wc -l` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-C36 → resolvido (E158)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E159 — Pôr os ícones ao lado de texto em 16 px

- **Rastreio:** P150-E054
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E152–E155
- **Objetivo de negócio:** acabar com isto: ícones 50% maiores que o texto, com linhas mais altas e quebras em listas e menu.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E054 (`PLANO-150.md`): A troca pôs w-4.5 h-4.5, medida que o Tailwind 3 não tem e que o projeto não declara: a classe não gera estilo e o ícone cai no padrão de 24 px, fora dos botões que forçam 16 px. São 222 usos em 89 arquivos. Conferido na configuração, não medido na tela. Evidência: `tailwind.config.ts:23-190` (sem spacing 4.5); exemplos `src/components/AppSidebar.tsx:175` e :295, `src/components/Breadcrumbs.tsx:40` (…)
- **Escopo — fazer:**
  1. Trocar w-4.5 h-4.5 e h-4.5 w-4.5 por w-4 h-4 em todo src. Acrescentar no ESLint uma regra que recusa -4.5 em classe.
- **Escopo — NÃO fazer:** Não criar a medida 4.5 no Tailwind: o padrão aprovado é 16 px.
- **Arquivos/objetos esperados:** `eslint.config.js`
- **Checklist de conclusão:**
  - [ ] `rg -o '[wh]-4\.5' src -g '*.tsx' | wc -l` → 0
  - [ ] Em / a 1366 px, os ícones dos itens do submenu medem 16 x 16 px (getBoundingClientRect)
  - [ ] eslint . --max-warnings=0 termina com 0 problemas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E054 → resolvido (E159)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E160 — Mostrar listas e números de uma vez, sem espera acumulada

- **Rastreio:** P150-E041, AF-38
- **Onda / ordem:** onda 9 · depois de E001 · paralelizável com E153, E155, E156, E161
- **Objetivo de negócio:** acabar com isto: a pessoa espera a tela e pode ler um total errado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E041 (`PLANO-150.md`): Sobraram os atrasos por item sem limite: no Histórico do Magic Up são 0,03 s por cartão, sem paginação (300 imagens = 9 s). Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:529`; `MagicUpFavorites.tsx:119`; `MagicUpPrompts.tsx:304`; `MagicUpStyles.tsx:234`. · AF-38 (`auditoria-front-2026-12-26.md`): Teto de 60 e carregamento sob demanda entraram no Histórico. Falta travar o atraso (`i * 0.03` sem limite: o 60º cartão espera 1,8 s) no Histórico, Favoritos, Prompts (…) Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:529` e :547; `src/features/magic-up/pages/MagicUpFavorites.tsx:119` e :133.
- **Escopo — fazer:**
  1. (P150-E041) Limitar o atraso a Math.min(i, 8) * 0.02 nos 10 pontos com atraso por item (menos as bolhas do login). Em `StatCard.tsx`, mostrar o valor final direto e apagar `use-count-up.ts`.
  2. (AF-38) Limitar o atraso a 12 posições: `delay: Math.min(i, 12) * 0.03` nas 6 listas (0.04 e 0.05 onde for o caso). Acrescentar `loading="lazy" decoding="async"` nas imagens de Favoritos, resultados e vídeos.
- **Escopo — NÃO fazer:** Não tirar a animação de entrada dos blocos. Não remover a animação.
- **Arquivos/objetos esperados:** `src/hooks/use-count-up.ts`, `src/components/__tests__/StatCard.test.tsx` (novo), `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/pages/MagicUpPrompts.tsx`, `src/features/magic-up/pages/MagicUpStyles.tsx`, `src/features/magic-up/components/MagicUpResultsGrid.tsx`, `src/features/video/pages/VideoHistory.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -n 'delay: (i|index) \* 0' src -g '*.tsx' | grep -v 'AuthLeftPanel\|animations' | wc -l` → 0
  - [ ] `rg -l 'useCountUp' src | wc -l` → 0
  - [ ] `vitest run src/components/__tests__/StatCard.test.tsx` passa: com value=42 a primeira pintura contém 42
  - [ ] `grep -rnE 'delay: (i|index) \* 0' src/features/magic-up/pages src/features/magic-up/components/MagicUpResultsGrid.tsx src/features/video/pages/VideoHistory.tsx | wc -l` → 0
  - [ ] `grep -c 'loading="lazy"' src/features/magic-up/pages/MagicUpFavorites.tsx src/features/magic-up/components/MagicUpResultsGrid.tsx` → 1 em cada
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E041, AF-38 → resolvido (E160)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
