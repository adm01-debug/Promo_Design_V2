# Onda 2: O cliente aprova exatamente a arte montada (parte 2 de 2) — E031–E039

### E031 — Duplicar o modelo com a arte e os ajustes

- **Rastreio:** AF-60
- **Onda / ordem:** onda 2 · depois de E006 · paralelizável com E024, E026–E028
- **Objetivo de negócio:** acabar com isto: o vendedor duplica o modelo pronto e recebe uma casca com o nome certo e nada dentro.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-60 (`auditoria-front-2026-12-26.md`): A cópia já nasce rascunho comum, mas desde 27/12 nasce sem logo, posição e ajustes: a tela copia o editorState da lista, que é sempre nulo. O teste existente só exercita uma função escrita dentro do próprio teste e não pega isso. Evidência: `src/features/mockup/pages/MockupTemplates.tsx:65-79` (editorState: src.editorState ?? undefined) + `src/features/mockup/hooks/use-mockup-drafts.ts:47`.
- **Escopo — fazer:**
  1. Depende de FE-22 passo 1. handleClone busca o modelo completo (fetchMockupDraft) antes de gravar; falha na busca mostra erro e não cria a cópia. Trocar o teste por um que renderize a tela e confira o que é enviado ao saveDraft.
- **Escopo — NÃO fazer:** Não alterar o modelo original.
- **Arquivos/objetos esperados:** `src/features/mockup/pages/MockupTemplates.tsx`, `src/features/mockup/pages/__tests__/MockupTemplates.test.tsx` (novo), `src/features/mockup/hooks/__tests__/clone-de-modelo.test.ts`
- **Checklist de conclusão:**
  - [ ] Teste da tela: clicar em Duplicar chama saveDraft com editorState.logoPreview igual ao do modelo e isTemplate false
  - [ ] Teste: erro na busca do modelo gera 0 chamadas de saveDraft e um aviso
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-60 → resolvido (E031)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E032 — Parar de baixar a logo de volta a cada gravação

- **Rastreio:** AF-12
- **Onda / ordem:** onda 2 · depois de E008 · paralelizável com E027, E034, E035, E037
- **Objetivo de negócio:** o editor responde rápido mesmo com muitos rascunhos.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-12 (`auditoria-front-2026-12-26.md`): A lista ficou leve, mas faltou a outra metade da correção pedida: a busca de um rascunho completo. O efeito disso está no FE-22. Evidência: `src/features/mockup/hooks/use-mockup-drafts.ts:31` e :77 (lista leve), :47 (nulo), :125, :143 e :182 (select sem colunas)
- **Escopo — fazer:**
  1. Trocar os três .select() de gravação por .select(DRAFT_LIST_COLUMNS) e pôr limite de 200 na lista, com 'Carregar mais' em Rascunhos quando vier cheia. Fazer depois ou junto do FE-22 passo 1.
- **Escopo — NÃO fazer:** Não incluir `editor_state` na lista.
- **Arquivos/objetos esperados:** `src/features/mockup/hooks/use-mockup-drafts.ts`, `src/features/mockup/pages/MockupDrafts.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -cE '^ +\.select\(\)$' src/features/mockup/hooks/use-mockup-drafts.ts` devolve 0 (hoje 3)
  - [ ] Teste: com 200 linhas na resposta, a tela mostra 'Carregar mais'
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E033 — Guardar a logo como arquivo, não dentro do rascunho

- **Rastreio:** AF-12
- **Onda / ordem:** onda 2 · depois de E007, E032 · paralelizável com E034–E037
- **Objetivo de negócio:** o banco deixa de crescer com cópias da mesma logo.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-12 (`auditoria-front-2026-12-26.md`): A lista ficou leve, mas faltou a outra metade da correção pedida: a busca de um rascunho completo. O efeito disso está no FE-22. Evidência: `src/features/mockup/hooks/use-mockup-drafts.ts:31` e :77 (lista leve), :47 (nulo), :125, :143 e :182 (select sem colunas)
- **Escopo — fazer:**
  1. No envio da logo, subir para o Storage em pasta da organização e gravar logoPath em `editor_state`, mantendo a leitura de logoPreview antigo.
  2. Editor e Comparador usam endereço assinado.
  3. mockup-approval devolve logoPreview como endereço assinado válido pelo prazo do link.
  4. Política de acesso ao arquivo por organização, em migration com arquivo de volta.
- **Escopo — NÃO fazer:** Não converter nem remover o base64 dos rascunhos antigos nesta etapa; não criar pasta pública.
- **Arquivos/objetos esperados:** `src/features/mockup/hooks/use-mockup-editor.ts`, `src/features/mockup/pages/MockupEditor.tsx`, `supabase/functions/mockup-approval/index.ts`, `supabase/migrations/<data>.sql` (novo), `supabase/rollbacks/<data>_volta.sql` (novo)
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Rascunho novo: SELECT `editor_state` ? 'logoPath', length(`editor_state`::text) FROM `mockup_drafts` ORDER BY `created_at` DESC LIMIT 1 devolve true e menos de 5000
  - [ ] Rascunho antigo (base64) continua abrindo no editor e na página do cliente
  - [ ] Link em janela anônima mostra a logo; usuário de outra organização recebe erro ao pedir o arquivo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-12 → resolvido (E033)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E034 — Pedir o motivo antes de registrar uma rejeição

- **Rastreio:** FE-23
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E024, E032, E033, E036
- **Objetivo de negócio:** acabar com isto: rejeição sem motivo obriga a equipe a ligar para o cliente e atrasa o pedido.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D25
- **Contexto mínimo:** FE-23 (`AUDITORIA.md` §8): O comentário segue opcional; hoje só há um aviso na janela de confirmação ('Você não escreveu o que precisa mudar'). A função do servidor também aceita rejeição sem comentário. Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:418` e :459-463; `supabase/functions/mockup-approval/lib.ts` (DecideSchema, note opcional)
- **Escopo — fazer:**
  1. Se aprovado (A): 1) ClientApprovalPage: em Rejeitar, comentário com menos de 5 letras não abre a janela; foca o campo com o texto 'Conte o que precisa mudar'; o rótulo vira 'O que precisa mudar?' quando a pessoa tenta rejeitar. 2) `mockup-approval/lib.ts`: DecideSchema exige note para status rejected (superRefine) e responde 422 com o campo. 3) Teste Deno e teste da tela.
- **Escopo — NÃO fazer:** Não exigir comentário para aprovar e não invalidar links já enviados.
- **Arquivos/objetos esperados:** `src/features/mockup/pages/ClientApprovalPage.tsx`, `supabase/functions/mockup-approval/lib.ts`, `supabase/functions/mockup-approval/index_test.ts`
- **Checklist de conclusão:**
  - [ ] Teste da tela: clicar em Rejeitar com o campo vazio faz 0 requisições e o campo recebe foco com aria-invalid true
  - [ ] Teste em `supabase/functions/mockup-approval/index_test.ts`: rejected sem note responde 422; approved sem note continua 200
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-23 → resolvido (E034)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E035 — Mostrar marca e contato nas páginas do cliente

- **Rastreio:** PR-04
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E032, E033, E036, E037
- **Objetivo de negócio:** acabar com isto: cliente desconfia do link e, com dúvida, não tem com quem falar.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D26
- **Contexto mínimo:** PR-04 (`PLANO-150.md`, propostas): A aprovação tem só o texto 'Promo Brindes · Aprovação de mockup'; o manual de marca público não tem nem isso. Nenhuma mostra logo, telefone ou WhatsApp. Evidência: `src/features/mockup/pages/ClientApprovalPage.tsx:209-212`; `src/features/dam/pages/BrandSharePublicPage.tsx:95-150` (0 menções à empresa)
- **Escopo — fazer:**
  1. Criar `src/components/PublicHeader.tsx` (logo, 'Promo Brindes', título da página, link de WhatsApp) e usar em ClientApprovalPage e BrandSharePublicPage em todos os estados (carregando, erro, expirado, respondido). O contato vem de uma constante única com o número que o dono confirmar.
- **Escopo — NÃO fazer:** Não inventar número: sem a confirmação do dono, a etapa não começa. Não pôr link para o sistema interno.
- **Arquivos/objetos esperados:** `src/components/PublicHeader.tsx` (novo), `src/features/mockup/pages/ClientApprovalPage.tsx`, `src/features/dam/pages/BrandSharePublicPage.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -l 'PublicHeader' src/features | wc -l` devolve 2
  - [ ] Teste: nos estados válido, inválido e respondido, o cabeçalho aparece com o link do WhatsApp
  - [ ] Em 375 px o cabeçalho tem no máximo 64 px de altura
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-04 → resolvido (E035)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E036 — Editor com botão legível e miniaturas inteiras, e Rascunhos começando pela lista

- **Rastreio:** P150-E024, P150-E085, P150-E087
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E033–E035, E038
- **Objetivo de negócio:** acabar com isto: o designer não lê o botão no tema claro.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E024 (`PLANO-150.md`): Sugerir virou outline; Limpar Fundo ficou como secondary, com texto branco sobre fundo quase branco no tema claro. Evidência: `src/features/mockup/components/EditorRightPanel.tsx:375-383`; `src/index.css:117` (--secondary-foreground branco no .light) · P150-E085 (`PLANO-150.md`): A faixa de baixo foi corrigida, mas o trilho lateral passou a usar Button sem variante: cada vista ganhou altura fixa de 40 px para uma miniatura de ~84 px mais o nome (…) Evidência: `src/features/mockup/components/EditorViewThumbnails.tsx:31-40`; `src/components/ui/button.tsx:13` e :22 (padrão bg-primary e h-10). · P150-E087 (`PLANO-150.md`): O gráfico saiu, mas os três cartões foram recolocados com outro nome ('Rascunhos salvos', 'Templates', 'Último salvo') e o total aparece duas vezes. Evidência: `src/features/mockup/pages/MockupDrafts.tsx:76` e :119-131
- **Escopo — fazer:**
  1. (P150-E024) Em `EditorRightPanel.tsx:376` trocar variant="secondary" por variant="outline", igual ao Sugerir.
  2. (P150-E085) Em EditorViewThumbnails e nas duas grades do MockupAreaStep, usar variant="ghost" com h-auto, flex-col, items-stretch e whitespace-normal (ou `<button type="button">`), fundo bg-card nos não selecionados e key={view.id}. Conferir a mesma troca em outros Button com className de cartão (EditorRightPanel, histórico da IA e aprovação por vista).
  3. (P150-E087) Remover a faixa de StatCard (linhas 119-131) e os cálculos que sobrarem; subtítulo passa a '{n} rascunhos, {m} modelos · último salvo {quando}'. A busca fica na linha do título em telas largas.
- **Escopo — NÃO fazer:** Não mudar nome nem ação do botão. Não mudar ordem nem nomes das faces. Não tirar a busca nem as ações do cartão.
- **Arquivos/objetos esperados:** `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/EditorViewThumbnails.tsx`, `src/features/mockup/components/MockupAreaStep.tsx`, `src/features/mockup/pages/MockupDrafts.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -B1 -A8 'variant="secondary"' src/features/mockup/components/EditorRightPanel.tsx | grep -c 'Limpar Fundo'` devolve 0 (hoje 1)
  - [ ] No tema claro, o contraste do texto Limpar Fundo é de 4,5:1 ou mais, parado e com o ponteiro em cima
  - [ ] `grep -c 'key={view.id}' src/features/mockup/components/EditorViewThumbnails.tsx` devolve 1 (hoje 0)
  - [ ] Em /mockup/editor a 1366x768, cada botão do trilho tem altura maior ou igual à miniatura mais o nome (scrollHeight ≤ clientHeight) e nenhum se sobrepõe ao seguinte
  - [ ] Em /mockup/new, etapa Área, nenhum cartão tem scrollHeight maior que clientHeight e nenhum não selecionado tem fundo azul cheio
  - [ ] `grep -c 'StatCard' src/features/mockup/pages/MockupDrafts.tsx` devolve 0 (hoje 4)
  - [ ] Em 1366x768 o primeiro cartão começa a 170 px do topo ou menos
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E024, P150-E085, P150-E087 → resolvido (E036)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E037 — Dizer o nome de cada controle do painel de ajustes

- **Rastreio:** P150-E131
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E032, E033, E035, E038
- **Objetivo de negócio:** acabar com isto: quem olha o painel do editor não sabe o que o controle de 100% e a chave solta fazem.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E131 (`PLANO-150.md`): Os 13 têm aria-label, mas em 11 há também aria-labelledby apontando para o valor, que vence: o leitor de tela diz '60%' em vez de 'Escala'. Evidência: `src/features/mockup/components/EditorRightPanel.tsx:579-586`, :599-608, :686, :799-820.
- **Escopo — fazer:**
  1. Tirar aria-labelledby dos Slider e Switch dos dois painéis, deixando o aria-label; pôr rótulo visível Opacidade e Sombra no EditorRightPanel; dar ids próprios aos valores da marca d'água.
- **Escopo — NÃO fazer:** Não mudar limites nem valores.
- **Arquivos/objetos esperados:** `src/features/mockup/components/EditorRightPanel.tsx`, `src/features/mockup/components/MockupRightPanel.tsx`, `src/features/mockup/components/EditorRightPanel.test.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -c 'aria-labelledby="(editor|mockup)-(opacidade|intensidade|escala|rota-o|compress-o|sombra|textura|marca-d-gua)"' src/features/mockup/components` não acha nada
  - [ ] Teste em `EditorRightPanel.test.tsx`: getByRole('slider', {name: 'Escala'}) e getByRole('slider', {name: 'Opacidade do logo'}) existem; getByText('Sombra') e getByText('Opacidade') existem
  - [ ] Com marca d'água ligada, não há id repetido no painel
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E131 → resolvido (E037)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E038 — Mover e redimensionar a logo com o dedo nos dois editores

- **Rastreio:** DS-M22, PR-06
- **Onda / ordem:** onda 2 · depois de E001 · paralelizável com E036, E037
- **Objetivo de negócio:** acabar com isto: difícil acertar o tamanho da logo, impossível com o dedo.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-M22 (`AUDITORIA.md` §6): O editor de vistas ganhou alça de 44 px com teclado; no Mockup Studio ela continua com 16 px e só aceita mouse. Evidência: `src/features/mockup/components/MockupCanvas.tsx:368-374` (w-4 h-4) x `src/features/mockup/pages/MockupEditor.tsx:861` · PR-06 (`PLANO-150.md`, propostas): O editor de vistas ganhou o gesto de toque; o Studio, que é a tela principal, só responde ao mouse e ainda ignora o zoom no arraste. Evidência: `src/features/mockup/components/MockupCanvas.tsx:237-239` e :344 (só onMouse*); `src/features/mockup/hooks/use-mockup-editor.ts:340-360`.
- **Escopo — fazer:**
  1. (DS-M22) Extrair do MockupEditor a alça (alvo h-11 w-11, desenho interno h-5 w-5, onPointer*, teclado com setas) para `src/features/mockup/components/LogoResizeHandle.tsx` e usar nos dois canvas; no Studio, ligar a setPlacement e a pushHistory no fim do gesto; usar setPointerCapture para não perder o arraste.
  2. (PR-06) Trocar onMouseDown/Move/Up e onTouch\* por eventos Pointer com setPointerCapture na logo dos dois canvas.
  3. Pôr touch-action: none fixo na logo (classe touch-none), não no container.
  4. No Studio, dividir o deslocamento por zoom × escala da tela (como `MockupEditor.tsx:409`).
  5. Gravar no histórico só no fim do gesto.
- **Escopo — NÃO fazer:** Não mudar os limites de escala nem o formato salvo. Não tirar o movimento por setas do teclado nem o encaixe no centro.
- **Arquivos/objetos esperados:** `src/features/mockup/components/LogoResizeHandle.tsx` (novo), `src/features/mockup/components/MockupCanvas.tsx`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/hooks/use-mockup-editor.ts`
- **Checklist de conclusão:**
  - [ ] `rg -c 'LogoResizeHandle' src/features/mockup/components/MockupCanvas.tsx src/features/mockup/pages/MockupEditor.tsx` acha os dois arquivos
  - [ ] `grep -c 'w-4 h-4 bg-primary rounded-sm cursor-se-resize' src/features/mockup/components/MockupCanvas.tsx` devolve 0 (hoje 1)
  - [ ] Na tela: a alça mede 44x44 px no Studio em 100% e a seta para a direita aumenta a escala em 2 pontos
  - [ ] `rg -c 'onTouchStart|onMouseDown=\{handleLogo' src/features/mockup/components/MockupCanvas.tsx src/features/mockup/pages/MockupEditor.tsx` não acha nada
  - [ ] Teste vitest: pointerDown em (0,0), pointerMove para (40,20) com escala 0,5 move a logo 80 e 40 px
  - [ ] Na tela, em emulação de toque a 768 px: arrastar a logo no Studio muda a posição e a página não rola
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-M22, PR-06 → resolvido (E038)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E039 — Verificar a onda 2 em produção

- **Rastreio:** IDs de E024–E038
- **Onda / ordem:** onda 2 · depois de E024–E038 · paralelizável com nenhuma
- **Objetivo de negócio:** a arte que o cliente vê, compara e recebe em PDF é a mesma que a equipe montou.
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
  - [ ] E024–E038: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
