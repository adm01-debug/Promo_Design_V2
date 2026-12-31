# Onda 4: Ordens de serviço confiáveis (parte 2 de 2) — E066–E077

### E066 — Lista de OS filtra por atrasadas, hoje e esta semana

- **Rastreio:** PR-13
- **Onda / ordem:** onda 4 · depois de E057 · paralelizável com E063, E064, E070, E071
- **Objetivo de negócio:** acabar com isto: a lista não responde 'o que vence hoje?'.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D14
- **Contexto mínimo:** PR-13 (`PLANO-150.md`, propostas): Os filtros de data são pela criação; não há Atrasadas, Hoje e Esta semana. Evidência: `src/features/service-orders/lib/list-url-state.ts:10-18` (só data de criação)
- **Escopo — fazer:**
  1. Parâmetro prazo no endereço e filtro no banco por `delivery_date` e situação, com a mesma regra do isOverdue já corrigido (EX-08). Ligar o cartão Entregas Atrasadas do painel à lista filtrada.
- **Escopo — NÃO fazer:** Não filtrar no navegador só a página aberta.
- **Arquivos/objetos esperados:** `src/features/service-orders/lib/list-url-state.ts`, `src/features/service-orders/hooks/use-service-orders.ts`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx`
- **Checklist de conclusão:**
  - [ ] `list-url-state.test.ts`: prazo=atrasadas vai e volta do endereço
  - [ ] Teste do hook: prazo atrasadas → lt(`delivery_date`, hoje) e exclusão de entregue, concluida e cancelada
  - [ ] Em /mockup/service-orders?prazo=atrasadas o total é igual ao do painel
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-13 → resolvido (E066)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E067 — Dashboard abre com as ordens que precisam de atenção

- **Rastreio:** PR-10
- **Onda / ordem:** onda 4 · depois de E057, E066 · paralelizável com E064, E068–E070
- **Objetivo de negócio:** acabar com isto: atrasos e aprovações paradas só são vistos por quem abre outra tela.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D15
- **Contexto mínimo:** PR-10 (`PLANO-150.md`, propostas): Não existe bloco Precisa de atenção no Dashboard. Evidência: `src/hooks/use-widget-layout.ts:8-14` (sem bloco de atenção) · `src/features/service-orders/pages/ServiceOrderDashboard.tsx:190` (atrasadas só no painel (…)
- **Escopo — fazer:**
  1. Novo widget 'atencao' em primeiro lugar: atrasadas, vencem hoje e prontas sem entrega, com até 5 itens e link para a lista filtrada. Depende do EX-08. Ajustar useWidgetLayout para aceitar layout salvo sem o widget novo, em vez de descartar.
- **Escopo — NÃO fazer:** Não criar regra própria de atraso: usar isOverdue.
- **Arquivos/objetos esperados:** `src/hooks/use-widget-layout.ts`, `src/features/dashboard/components/DashboardWidgets.tsx`, `src/pages/Dashboard.tsx`, `src/pages/DashboardWidgetsPage.tsx`
- **Checklist de conclusão:**
  - [ ] Novo teste: 2 atrasadas e 1 de hoje → bloco mostra 2 e 1; nenhuma → 'Nada pendente'
  - [ ] Layout antigo salvo com 5 widgets → a ordem é mantida e o bloco novo aparece no topo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-10 → resolvido (E067)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E068 — Selecionar ordens e avançar todas para o próximo passo

- **Rastreio:** PR-12
- **Onda / ordem:** onda 4 · depois de E059 · paralelizável com E064, E067, E070, E071
- **Objetivo de negócio:** acabar com isto: tempo gasto em dia de lote grande.
- **Tipo:** front · **Risco:** R1 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** D16
- **Contexto mínimo:** PR-12 (`PLANO-150.md`, propostas): Não há seleção na lista nem gravação em lote. Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:441` (sem seleção)
- **Escopo — fazer:**
  1. Caixas de seleção na lista e barra com o próximo passo comum (interseção de getNextStatuses, sem Cancelada). Chama updateStatus uma a uma e mostra quantas deram certo e quais falharam.
- **Escopo — NÃO fazer:** Não oferecer cancelar nem arquivar em lote.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/components/BarraDeLote.tsx` (novo), `src/features/service-orders/pages/__tests__/ServiceOrderList.lote.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste: 3 ordens abertas selecionadas → botão 'Mudar 3 para Aprovada'; 3 chamadas
  - [ ] 1 das 3 falha → aviso '2 de 3 atualizadas' com o número da que falhou
  - [ ] Situações sem passo comum → botão desligado com o motivo
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-12 → resolvido (E068)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E069 — Lista de OS pode ser vista em tabela no computador

- **Rastreio:** PR-14
- **Onda / ordem:** onda 4 · depois de E066 · paralelizável com E067, E070–E072
- **Objetivo de negócio:** acabar com isto: comparar muitas ordens é lento.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D19
- **Contexto mínimo:** PR-14 (`PLANO-150.md`, propostas): Não existe tabela nem escolha de visão. Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:439-441`
- **Escopo — fazer:**
  1. Alternador cartões/tabela a partir de 1024 px, com colunas nº, situação, prazo, cliente, produto, técnica e quantidade; escolha guardada no navegador.
- **Escopo — NÃO fazer:** Não acrescentar exportar.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/components/TabelaDeOs.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste: escolher Tabela → existe role=table com 7 cabeçalhos; remontar → continua Tabela
  - [ ] A 375 px → sempre cartões
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-14 → resolvido (E069)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E070 — OS em digitação volta se o navegador fechar

- **Rastreio:** PR-15
- **Onda / ordem:** onda 4 · depois de E017 · paralelizável com E066–E069
- **Objetivo de negócio:** acabar com isto: queda de luz ou de navegador apaga a ordem em digitação.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D18
- **Contexto mínimo:** PR-15 (`PLANO-150.md`, propostas): Existe aviso ao sair, mas nada é guardado. Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:103-106` (só pergunta ao sair)
- **Escopo — fazer:**
  1. Guardar o formulário no localStorage por usuário, organização e id da OS, com atraso de 1 s, e oferecer Recuperar ou Descartar ao abrir; apagar ao salvar. Não guardar arte em base64.
- **Escopo — NÃO fazer:** Não criar OS no banco a cada tecla.
- **Arquivos/objetos esperados:** `src/features/service-orders/hooks/use-rascunho-os.ts` (novo), `src/features/service-orders/pages/ServiceOrder.tsx`
- **Checklist de conclusão:**
  - [ ] Novo teste: digitar, desmontar, montar → aviso Recuperar rascunho; aceitar devolve o texto
  - [ ] Salvar com sucesso → chave removida
  - [ ] Rascunho com mais de 7 dias → ignorado e removido
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-15 → resolvido (E070)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E071 — OS abre em modo leitura para consulta e produção

- **Rastreio:** PR-11
- **Onda / ordem:** onda 4 · depois de E058 · paralelizável com E066, E068, E069, E072
- **Objetivo de negócio:** acabar com isto: risco de alterar a ordem sem querer na bancada.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D17
- **Contexto mínimo:** PR-11 (`PLANO-150.md`, propostas): Não há tela ou modo só de leitura; ordem Concluída também abre com campos editáveis e só recusa ao salvar. Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:635` (mesma tela editável para todos)
- **Escopo — fazer:**
  1. Componente ServiceOrderView em ?edit=ID&modo=ver, com arte, medidas, técnica, quantidades, observações e histórico, e botão Editar. Concluída e Cancelada abrem direto nesse modo.
- **Escopo — NÃO fazer:** Não criar link público da OS.
- **Arquivos/objetos esperados:** `src/features/service-orders/components/ServiceOrderView.tsx` (novo), `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/pages/__tests__/ServiceOrder.leitura.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste: modo=ver → nenhum input editável e botão Editar presente
  - [ ] OS concluida sem modo → abre em leitura e sem botão Salvar
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-11 → resolvido (E071)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E072 — Entregue e Concluída se distinguem de relance

- **Rastreio:** PR-33
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E069, E071, E073, E074
- **Objetivo de negócio:** acabar com isto: no gráfico de situações as duas fatias parecem uma só.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D20
- **Contexto mínimo:** PR-33 (`PLANO-150.md`, propostas): As duas usam o mesmo verde; só o ícone de confirmação diferencia a etiqueta, e no gráfico nem isso. Evidência: `src/index.css:95-96` e 181-182
- **Escopo — fazer:**
  1. Mudar --status-entregue nos 2 temas e o valor em STATUS_PDF_RGB, conferindo contraste 4,5:1 e diferença para Pronta.
- **Escopo — NÃO fazer:** Não mudar as outras 5 cores.
- **Arquivos/objetos esperados:** `src/index.css`, `src/features/service-orders/lib/ClientSummaryPdf.ts`, `src/test/contraste-tokens.test.ts`
- **Checklist de conclusão:**
  - [ ] `src/test/contraste-tokens.test.ts` verde com a cor nova
  - [ ] `grep -E -- '--status-(entregue|concluida)' src/index.css` mostra valores diferentes nos 2 temas
  - [ ] STATUS_PDF_RGB.entregue diferente de concluida
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-33 → resolvido (E072)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E073 — Tirar os exemplos dos números

- **Rastreio:** GAR-demo
- **Onda / ordem:** onda 4 · depois de E057 · paralelizável com E072, E074, E075
- **Objetivo de negócio:** acabar com isto: indicadores misturam teste com venda.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D21
- **Contexto mínimo:** GAR-demo (`garimpo/INVENTARIO.md`): A etiqueta já aparece nas duas listas; falta decidir se saem das listas e dos painéis (nenhum painel usa a marca de teste hoje: `eh_teste` não aparece em src/features/dashboard). Evidência: supabase/migrations/20261231200000 (8 clientes) e 20261231220000 (20 OS).
- **Escopo — fazer:**
  1. Migration que faz as funções de painel ignorarem `eh_teste`; opção 'Mostrar exemplos' nas duas listas.
- **Escopo — NÃO fazer:** Não apagar dado nem criar DELETE; excluir continua sendo arquivar.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>.sql` (novo), `supabase/migrations/ledger.json`, `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/clients/pages/ClientsPage.tsx`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] com só OS de teste, o painel mostra zero
  - [ ] contagem de linhas no banco não muda
  - [ ] `supabase/migrations/ledger.json` tem a mesma contagem de arquivos .sql da pasta (gate de migrations verde)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: GAR-demo → resolvido (E073)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E074 — Combinar com o Fast o acesso à arte

- **Rastreio:** GAR-E292
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E072, E073, E076
- **Objetivo de negócio:** acabar com isto: gravação continua recebendo trabalho por fora do sistema.
- **Tipo:** integração · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D02
- **Contexto mínimo:** GAR-E292 (`garimpo/INVENTARIO.md`): Cadastrar o destino e o segredo combinado, definir como o Fast baixa a arte e provar com 1 OS. Depende do Fast. Evidência: supabase/migrations/20270105100000 e `20270108100000_job_do_fast_leva_arte_e_mockup.sql`; `docs/garimpo/INVENTARIO.md` (E292)
- **Escopo — fazer:**
  1. Função de leitura que, com a assinatura combinada, devolve o endereço temporário da arte e do mockup daquela OS.
- **Escopo — NÃO fazer:** Não tornar o arquivo público.
- **Arquivos/objetos esperados:** `supabase/functions/` (⚠️ confirmar o arquivo)
- **Checklist de conclusão:**
  - [ ] pedido sem assinatura recebe 401
  - [ ] pedido válido baixa o arquivo
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** desligar o destino e reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E075 — Ligar o destino Fast e provar com uma OS de teste

- **Rastreio:** GAR-E292
- **Onda / ordem:** onda 4 · depois de E044, E074 · paralelizável com E073, E076
- **Objetivo de negócio:** acabar com isto: gravação continua recebendo trabalho por fora do sistema.
- **Tipo:** integração · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D02
- **Contexto mínimo:** GAR-E292 (`garimpo/INVENTARIO.md`): Cadastrar o destino e o segredo combinado, definir como o Fast baixa a arte e provar com 1 OS. Depende do Fast. Evidência: supabase/migrations/20270105100000 e `20270108100000_job_do_fast_leva_arte_e_mockup.sql`; `docs/garimpo/INVENTARIO.md` (E292)
- **Escopo — fazer:**
  1. Cadastrar o destino e o segredo nos dois sistemas.
  2. Aprovar 1 OS marcada como teste e acompanhar até aparecer no Fast com arte e cores.
- **Escopo — NÃO fazer:** Não escrever o segredo no repositório. Não usar OS de cliente real.
- **Arquivos/objetos esperados:** `docs/garimpo/INVENTARIO.md`
- **Checklist de conclusão:**
  - [ ] `evento_destinos` tem 1 linha ativa do Fast
  - [ ] segredo está só no cofre
  - [ ] fila mostra Entregue
  - [ ] o trabalho aparece no Fast com arte, mockup e cores
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: GAR-E292 → resolvido (E075)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** desligar o destino e reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E076 — Agendar a conferência mensal de 5% das ordens e mostrar o resultado

- **Rastreio:** ENT-5-mensal
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E074, E075
- **Objetivo de negócio:** acabar com isto: a empresa acredita ter uma conferência que nunca aconteceu.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D22
- **Contexto mínimo:** ENT-5-mensal (`enterprise-audit-report.md`): Agendar e mostrar o resultado. Evidência: supabase/migrations/20261231100000 (linhas 20 e 195: agendamento comentado); `docs/enterprise-audit-report.md:115` marca como feita
- **Escopo — fazer:**
  1. Migration com o agendamento do dia 1 às 6h e uma primeira execução.
  2. Cartão na Auditoria com mês, quantidade conferida, divergências e link para cada OS.
- **Escopo — NÃO fazer:** Não alterar OS. Não exportar lista.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>.sql` (novo), `supabase/migrations/ledger.json`, `src/features/audit/pages/AuditLogPage.tsx`, `src/features/audit/components/ConferenciaMensal.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] cron.job tem os-auditoria-amostral-mensal
  - [ ] primeira execução gravou ao menos 1 linha
  - [ ] `supabase/migrations/ledger.json` tem a mesma contagem de arquivos .sql da pasta (gate de migrations verde)
  - [ ] cartão mostra a última conferência
  - [ ] sem conferência, mostra quando será a próxima
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: ENT-5-mensal → resolvido (E076)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E077 — Verificar a onda 4 em produção

- **Rastreio:** IDs de E057–E076
- **Onda / ordem:** onda 4 · depois de E057–E076 · paralelizável com nenhuma
- **Objetivo de negócio:** prazo, situação e número da OS batem com a realidade, e a equipe acha a ordem que procura.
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
  - [ ] E057–E076: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
