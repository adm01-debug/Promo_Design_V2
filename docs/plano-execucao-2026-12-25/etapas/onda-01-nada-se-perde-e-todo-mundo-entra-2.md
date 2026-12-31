# Onda 1: Nada se perde e todo mundo entra e sai (parte 2 de 2) — E015–E023

### E015 — Formulários de acesso mostram o andamento e voltam ao login de verdade

- **Rastreio:** P150-E121
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E013, E016–E018
- **Objetivo de negócio:** acabar com isto: a pessoa não sabe se o envio está em andamento e pode ficar presa na mensagem do link enviado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E121 (`PLANO-150.md`): Entrar vira só um giro, sem texto; Salvar nova senha não mostra giro. Depois de enviar o link aparecem dois Voltar ao login, e o do rodapé não limpa sentTo: o formulário continua escondido. Evidência: `src/pages/Auth.tsx:287-295`, 313 e 405 · `src/pages/ResetPassword.tsx:120-126`
- **Escopo — fazer:**
  1. Usar a prop loading do Button em Auth e ResetPassword, mantendo o texto; o Voltar ao login do rodapé some quando há link enviado (ou também limpa sentTo).
- **Escopo — NÃO fazer:** Não mudar as mensagens de erro de entrada.
- **Arquivos/objetos esperados:** `src/pages/Auth.tsx`, `src/pages/ResetPassword.tsx`, `src/pages/__tests__/Auth.recuperar.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `src/pages/__tests__/Auth.recuperar.test.tsx`: após enviar o link existe 1 botão Voltar ao login e clicar mostra o campo Senha
  - [ ] Envio pendente → o botão continua com o texto Entrar e aria-busy=true
  - [ ] `rg -c 'loading=\{loading\}' src/pages/Auth.tsx src/pages/ResetPassword.tsx` → 1 em cada
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E121 → resolvido (E015)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E016 — Abrir outra OS sempre mostra e salva os dados dela

- **Rastreio:** EX-03
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E012–E015
- **Objetivo de negócio:** acabar com isto: uma ordem pode ser sobrescrita com cliente, arte e quantidade de outra, com aviso de sucesso.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-03 (`AUDITORIA-COMPLETA.md` §1.5): O formulário não recarrega quando muda o ?edit=. Clicar numa notificação de outra OS com uma OS aberta já leva ao caso. Ir para Nova OS a partir de uma OS aberta também mantém os dados antigos. Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:127` (só carrega se loadedRef for falso).
- **Escopo — fazer:**
  1. Remontar o formulário por ordem: em `App.tsx` (rota /mockup/service-order) ou no próprio `ServiceOrder.tsx`, separar um componente interno com key={editId ?? 'nova'}. Preservar o caso da OS recém-criada (abertaId === editId), que não pode perder o que está sendo digitado.
- **Escopo — NÃO fazer:** Não mudar a chave da animação do AppLayout para incluir a busca: isso remontaria todas as telas a cada filtro.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/__tests__/ServiceOrder.trocar-os.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `src/features/service-orders/pages/__tests__/ServiceOrder.trocar-os.test.tsx`: abrir ?edit=A, navegar para ?edit=B → campo Nome do contato mostra o cliente de B; Salvar chama updateOrder com id B e clientName de B
  - [ ] Mesmo teste: de ?edit=A para /mockup/service-order sem edit → Nome do contato vazio e Nº da OS diferente do de A
  - [ ] Teste: criar OS nova e digitar em Observações durante a troca de endereço → o texto continua no campo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-03 → resolvido (E016)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E017 — Texto digitado durante o salvamento continua como não salvo

- **Rastreio:** EX-06, AF-25
- **Onda / ordem:** onda 1 · depois de E016 · paralelizável com E012–E015
- **Objetivo de negócio:** acabar com isto: a pessoa sai da tela sem aviso e perde o que escreveu durante o salvamento.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-06 (`AUDITORIA-COMPLETA.md` §1.5): O texto não é mais apagado (loadedRef na criação), mas ao terminar o salvamento a tela faz setSaved(true) e setAlterado(false) mesmo que algo tenha sido digitado depois (…) Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:451-452` e 465-469 · AF-25 (`auditoria-front-2026-12-26.md`): O formulário não é mais sobrescrito; o indicador ainda vira Salvo mesmo com edição pendente. Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:463-469`
- **Escopo — fazer:**
  1. (EX-06) Em `ServiceOrder.tsx`, guardar uma referência do formulário enviado (ou um contador de edições em ref) no início de handleSave e só marcar saved/alterado se nada mudou até a resposta, nos dois ramos (criar e atualizar).
- **Escopo — NÃO fazer:** Não bloquear os campos durante o salvamento. Não abrir PR separada do EX-06.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/__tests__/ServiceOrder.salvar.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste em `src/features/service-orders/pages/__tests__/ServiceOrder.salvar.test.tsx`: com addOrder pendente, digitar em Observações e resolver a promessa → o botão mostra Salvar e está habilitado
  - [ ] Mesmo teste com updateOrder pendente → mesmo resultado
  - [ ] Sem digitar nada durante a espera → o botão mostra Salvo e está desligado
  - [ ] Teste `ServiceOrder.salvar.test.tsx` do EX-06 verde: digitar com addOrder pendente → botão Salvar habilitado depois da resposta
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-06, AF-25 → resolvido (E017)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E018 — Voltar com alteração não salva pergunta antes, em toda saída da tela

- **Rastreio:** P150-E115
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E012, E015, E019, E020
- **Objetivo de negócio:** acabar com isto: a pessoa perde a ordem digitada ao usar Voltar.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E115 (`PLANO-150.md`): O aviso funciona nos links do menu e ao fechar a aba. No Voltar (do navegador e da seta da tela) o gancho não chama stopImmediatePropagation, então o roteador troca de tela antes, e usa history.go(idx) no lugar da diferença entre as posições. Evidência: `src/hooks/use-unsaved-guard.tsx:84-101` e 126-132 · `src/components/BackButton.tsx:20`
- **Escopo — fazer:**
  1. Em `use-unsaved-guard.tsx`: guardar a posição atual, parar a propagação do popstate em captura e devolver com go(atual - nova); Descartar desliga a guarda e navega pelo roteador. Expor a guarda para NotificationPanel e CommandPalette perguntarem antes de navegar. Mostrar Alterações não salvas ao lado de Salvar na OS.
- **Escopo — NÃO fazer:** Não trocar o BrowserRouter por outro roteador nesta entrega.
- **Arquivos/objetos esperados:** `src/hooks/use-unsaved-guard.tsx`, `src/hooks/__tests__/use-unsaved-guard.test.tsx` (novo), `src/components/NotificationPanel.tsx`, `src/components/CommandPalette.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`
- **Checklist de conclusão:**
  - [ ] Novo teste `src/hooks/__tests__/use-unsaved-guard.test.tsx` com BrowserRouter: digitar e history.back() → endereço continua o da OS e a janela aparece
  - [ ] Continuar editando → texto mantido; Descartar → vai para a tela anterior sem segundo aviso
  - [ ] Clicar numa notificação de outra OS com alteração → janela aparece
  - [ ] `rg -l 'Alterações não salvas' src/features/service-orders | wc -l` → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E115 → resolvido (E018)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E019 — Falha ao buscar a organização mostra erro com Tentar novamente em todas as telas

- **Rastreio:** EX-11
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E018, E020–E022
- **Objetivo de negócio:** acabar com isto: quem já tem organização pode criar outra ou achar que perdeu as ordens.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-11 (`AUDITORIA-COMPLETA.md` §1.5): O Dashboard foi corrigido (hasNoOrg só com sucesso). Falta expor isError/refetch no contexto e usar nas telas: Clientes, Biblioteca, Coleções, Lixeira e Analytics dizem para selecionar ou criar organização, e a lista de OS mostra Nenhuma ordem de serviço (…) Evidência: `src/contexts/OrganizationContext.tsx:138-149` (não expõe erro nem refazer) · `src/features/clients/pages/ClientsPage.tsx:239-254`.
- **Escopo — fazer:**
  1. Expor isError e refetch em OrganizationContext. Criar uma guarda única (ex.: `src/components/OrganizationGate.tsx`) usada no AppLayout em volta do Outlet: carregando sem organização guardada → Skeleton; erro sem organização → ErrorState 'Não foi possível carregar sua organização' com refazer; sem organização de verdade → segue o fluxo de hoje.
- **Escopo — NÃO fazer:** Não bloquear /organization: é onde se cria a organização e se aceita convite.
- **Arquivos/objetos esperados:** `src/contexts/OrganizationContext.tsx`, `src/components/OrganizationGate.tsx` (novo), `src/components/AppLayout.tsx`, `src/components/__tests__/OrganizationGate.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `src/components/__tests__/OrganizationGate.test.tsx`: consulta com erro e sem organização guardada → texto 'Não foi possível carregar sua organização' e botão Tentar novamente, que chama refetch
  - [ ] Mesmo teste: carregando → não aparece 'Selecione ou crie uma organização' nem 'Nenhuma ordem de serviço'
  - [ ] Mesmo teste: sucesso com lista vazia → conteúdo da tela é mostrado
  - [ ] `rg -c 'isError' src/contexts/OrganizationContext.tsx` → 1 ou mais
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-11 → resolvido (E019)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E020 — Sem internet, avisar em até 3 segundos que não carregou ou não salvou

- **Rastreio:** EX-04, EX-14
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E018, E019, E021, E022
- **Objetivo de negócio:** acabar com isto: gravação repetida e fora de hora: cada clique em Salvar offline vira um envio, inclusive na OS.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-04 (`AUDITORIA-COMPLETA.md` §1.5): As consultas já falham na hora, mas as gravações (79 useMutation) continuam no modo padrão: ficam pausadas sem internet e são enviadas quando a conexão volta. Evidência: `src/App.tsx:90` (só queries); `src/features/clients/hooks/use-clients.ts:50` · EX-14 (`AUDITORIA-COMPLETA.md` §1.5): networkMode "always" fez a consulta tentar offline, mas nenhuma regra de repetição foi definida: o React Query repete 3 vezes com espera crescente e o cliente do banco (…) Evidência: `src/App.tsx:90` (sem retry); `src/integrations/supabase/client.ts:24`
- **Escopo — fazer:**
  1. (EX-04) Em `src/App.tsx`, acrescentar mutations: { networkMode: "always", retry: 0 } em defaultOptions do QueryClient, para a gravação falhar na hora em vez de ficar pausada. Criar um MutationCache com onError que mostra "Sem internet: nada foi salvo. Tente de novo quando voltar." somente quando navigator.onLine for false e a mutação não tiver onError próprio (evita aviso duplo). Extrair a criação do QueryClient para `src/lib/query-client.ts` para poder testar.
  2. (EX-14) No QueryClient, definir queries.retry como função: devolve false se navigator.onLine for false; com rede, no máximo 2 tentativas. Conferir na documentação da versão instalada do supabase-js como desligar a repetição automática de leituras e desligar (uma camada só repete).
- **Escopo — NÃO fazer:** Não criar fila offline nem reenvio automático; não mexer nas 79 mutações uma a uma. Não tirar o refetchOnReconnect nem editar o tipo gerado do banco.
- **Arquivos/objetos esperados:** `src/lib/query-client.ts` (novo), `src/App.tsx`, `src/lib/__tests__/query-client.test.ts` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'mutations:' src/lib/query-client.ts` → 1
  - [ ] `vitest run src/lib/__tests__/query-client.test.ts` passa: com onlineManager offline, 3 chamadas de mutate terminam em erro (isPaused=false) e, ao voltar online, o mutationFn não é chamado de novo
  - [ ] Em /clients, com o navegador em modo offline, clicar 3 vezes em Salvar no Novo cliente mostra o aviso e, ao religar a rede, a aba Rede mostra 0 POST em /rest/v1/clients
  - [ ] `vitest run src/lib/__tests__/query-client.test.ts` passa com o caso: offline, queryFn que rejeita é chamada 1 vez e o estado vira error
  - [ ] Em /clients, com o modo offline ligado antes de abrir a tela pelo menu, o botão Tentar novamente aparece em até 3 s
  - [ ] Com a rede ligada e a API respondendo 503, a aba Rede mostra no máximo 3 requisições da mesma consulta
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-04, EX-14 → resolvido (E020)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E021 — Preservar preferências ao recuperar de erro

- **Rastreio:** SFE-limpar-sessao
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E019, E020, E022
- **Objetivo de negócio:** acabar com isto: a pessoa perde rascunho local, filtros e 'lembrar neste dispositivo'.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** SFE-limpar-sessao (`senior-frontend-audit.md`): Limpar só o que pode causar o erro. Evidência: `src/components/RouteErrorBoundary.tsx:36-37` (limpa tudo)
- **Escopo — fazer:**
  1. Trocar clear() por remoção das chaves de cache e sessão do sistema, mantendo preferências e rascunhos.
- **Escopo — NÃO fazer:** Não deixar a pessoa presa em sessão quebrada.
- **Arquivos/objetos esperados:** `src/components/RouteErrorBoundary.tsx`
- **Checklist de conclusão:**
  - [ ] teste: após recuperar, tema e preferências continuam
  - [ ] `grep -c 'localStorage.clear' src/components/RouteErrorBoundary.tsx` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: SFE-limpar-sessao → resolvido (E021)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E022 — Corrigir as instruções para agentes

- **Rastreio:** AGENTS-regras
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E019–E021
- **Objetivo de negócio:** acabar com isto: agente novo erra o básico e repete trabalho proibido.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AGENTS-regras (`AGENTS.md`): Corrigir os comandos e incluir: nada é apagado, sem exportação com dado de cliente, Bitrix desligado, kit só por vendor-sync, ledger de migrations. Evidência: `AGENTS.md:41` (nome de branch inválido), :54 (apaga a branch antes de soltar a pasta), :63 (--no-verify)
- **Escopo — fazer:**
  1. Consertar o nome da branch, inverter a limpeza (git worktree remove e depois git branch -D), tirar --no-verify e acrescentar as cinco regras com o arquivo de referência de cada uma.
- **Escopo — NÃO fazer:** Não mexer em código nesta entrega.
- **Arquivos/objetos esperados:** `AGENTS.md`
- **Checklist de conclusão:**
  - [ ] `grep -cE '\{\{ h|no-verify' AGENTS.md` → 0
  - [ ] `grep -ciE 'nada é apagado|vendor-sync|ledger' AGENTS.md` ≥ 3
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: AGENTS-regras → resolvido (E022)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E023 — Verificar a onda 1 em produção

- **Rastreio:** IDs de E006–E022
- **Onda / ordem:** onda 1 · depois de E006–E022 · paralelizável com nenhuma
- **Objetivo de negócio:** o que a pessoa salvou volta a abrir, Sair encerra a conta e convite funciona.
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
  - [ ] E006–E022: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
