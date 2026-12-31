# Onda 4: Ordens de serviço confiáveis (parte 1 de 2) — E057–E065

Objetivo: prazo, situação e número da OS batem com a realidade, e a equipe acha a ordem que procura. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E057 & E061 & E062 & E063 & E064 & E065 & E072 & E074 & E076
  E016 --> E058
  E017 --> E070
  E044 --> E075
  E057 --> E066 & E067 & E073
  E058 --> E059 & E071
  E059 --> E060 & E068
  E066 --> E067 & E069
  E074 --> E075
  subgraph fim [todas as etapas da onda]
    E077
  end
```

### E057 — Atraso só conta ordem não entregue e com o dia de entrega já passado

- **Rastreio:** EX-08, FE-01, FE-02
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E058–E061
- **Objetivo de negócio:** acabar com isto: o número de atrasos é maior que o real e a equipe deixa de confiar nele.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D11
- **Contexto mínimo:** EX-08 (`AUDITORIA-COMPLETA.md` §1.5): isOverdue só exclui concluida e cancelada e compara new Date('aaaa-mm-dd') (meia-noite UTC, 21h do dia anterior em São Paulo) com agora. Evidência: `src/features/service-orders/lib/dashboard-metrics.ts:46-51` · FE-01 (`AUDITORIA.md` §8): A regra só exclui Concluída e Cancelada; Entregue continua contando. Evidência: `src/features/service-orders/lib/dashboard-metrics.ts:47` · FE-02 (`AUDITORIA.md` §8): new Date(deliveryDate) lê a data como meia-noite UTC e compara com o instante atual. Evidência: `src/features/service-orders/lib/dashboard-metrics.ts:50`
- **Escopo — fazer:**
  1. (EX-08) Em `dashboard-metrics.ts`: excluir também status entregue (se a decisão for A) e comparar datas locais (new Date(`${data.slice(0,10)}T00:00:00`) contra o início do dia de reference). Aplicar a mesma leitura de data no filtro deliveriesThisMonth (linha 87).
  2. (FE-01) Em isOverdue, acrescentar status entregue à exclusão (entra na mesma entrega do EX-08).
  3. (FE-02) Comparar dia com dia no horário local (mesma entrega do EX-08).
- **Escopo — NÃO fazer:** Não criar regra de atraso separada na lista: lista e painel usam a mesma função. Não mudar a situação de nenhuma ordem no banco. Não usar biblioteca nova de datas.
- **Arquivos/objetos esperados:** `src/features/service-orders/lib/dashboard-metrics.ts`, `src/features/service-orders/lib/__tests__/dashboard-metrics.test.ts`
- **Checklist de conclusão:**
  - [ ] `src/features/service-orders/lib/__tests__/dashboard-metrics.test.ts` ganha casos: entregue com data vencida → false; entrega hoje → false às 00h01 e às 23h59; entrega ontem → true
  - [ ] Novo caso: entrega no dia 1º do mês entra em deliveriesThisMonth com TZ=America/Sao_Paulo
  - [ ] `TZ=America/Sao_Paulo npx vitest run src/features/service-orders/lib` → todos verdes
  - [ ] `grep -c 'new Date(order.deliveryDate)' src/features/service-orders/lib/dashboard-metrics.ts` → 0
  - [ ] `dashboard-metrics.test.ts`: isOverdue de ordem entregue com data vencida → false
  - [ ] Painel e lista: ordem entregue vencida mostra 'Entrega: dd/mm/aaaa', sem 'Atrasada'
  - [ ] `TZ=America/Sao_Paulo npx vitest run src/features/service-orders/lib/__tests__/dashboard-metrics.test.ts com caso 'entrega hoje'` → false
  - [ ] `grep -c 'new Date(order.deliveryDate) < reference' src/features/service-orders/lib/dashboard-metrics.ts` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-08, FE-01, FE-02 → resolvido (E057)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E058 — Trocar a situação na OS aberta grava na hora e confirma

- **Rastreio:** FE-03, DS-O66
- **Onda / ordem:** onda 4 · depois de E016 · paralelizável com E057, E061, E062, E065
- **Objetivo de negócio:** acabar com isto: a pessoa acha que liberou a produção e a ordem continua na situação antiga.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D12
- **Contexto mínimo:** FE-03 (`AUDITORIA.md` §8): Hoje a troca liga o botão Salvar e a pergunta ao sair, mas não grava nem mostra texto algum; a cor do seletor já muda como se tivesse valido. Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:98-101` · `src/features/service-orders/pages/ServiceOrder.tsx:641-644` · DS-O66 (`AUDITORIA.md` §6): Agora liga o Salvar e a pergunta ao sair, mas segue sem gravar na hora e sem texto avisando. Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:98-101`
- **Escopo — fazer:**
  1. (FE-03) Em `ServiceOrder.tsx`, o seletor passa a chamar updateStatus(editId, nova) (useServiceOrders já devolve) com aviso de sucesso ou mensagemErro; em falha, o seletor volta à situação anterior. handleSave deixa de enviar status. Cancelada pede a mesma confirmação da lista.
- **Escopo — NÃO fazer:** Não gravar os outros campos do formulário junto com a situação. Não abrir PR separada do FE-03.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/service-orders/pages/__tests__/ServiceOrder.situacao.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `ServiceOrder.situacao.test.tsx`: escolher Aprovada → updateStatus chamado com (id,'aprovada') sem clicar em Salvar
  - [ ] updateStatus rejeita → toast de erro e o seletor volta para a situação anterior
  - [ ] Escolher Cancelada → abre janela com o número da OS e só grava ao confirmar
  - [ ] Editar Observações e trocar a situação → o texto digitado continua e segue como não salvo
  - [ ] Teste `ServiceOrder.situacao.test.tsx` do FE-03 verde: escolher Aprovada → updateStatus chamado sem clicar em Salvar
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-03, DS-O66 → resolvido (E058)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E059 — Seletor da OS só oferece os próximos passos válidos

- **Rastreio:** FE-04
- **Onda / ordem:** onda 4 · depois de E058 · paralelizável com E057, E061, E062, E065
- **Objetivo de negócio:** acabar com isto: uma ordem Aberta pode virar Concluída sem produção, e o histórico e os avisos ao Fast ficam errados.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-04 (`AUDITORIA.md` §8): O seletor lista as 7 situações e handleSave não chama canTransition; o banco só confere se o valor é um dos 7 e se a ordem fechada não muda. Além disso, uma OS Cancelada não reabre por dentro: o salvamento manda todos os campos e a guarda recusa. Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:109-117` (lista todas).
- **Escopo — fazer:**
  1. Em ServiceOrderTopBar, montar as opções com [situação gravada, ...getNextStatuses(situação gravada)], recebendo savedStatus separado de currentStatus. Junto com o FE-03 para Cancelada → Aberta gravar só o status.
- **Escopo — NÃO fazer:** Não mudar STATUS_TRANSITIONS.
- **Arquivos/objetos esperados:** `src/features/service-orders/components/ServiceOrderTopBar.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/service-orders/components/__tests__/ServiceOrderTopBar.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `ServiceOrderTopBar.test.tsx`: situação aberta → opções Aberta, Aprovada, Cancelada e nenhuma outra
  - [ ] Situação concluida → só Concluída
  - [ ] Situação cancelada → Cancelada e Aberta; escolher Aberta reabre sem erro ERR_ORDER_EDIT
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E060 — Banco recusa salto de situação

- **Rastreio:** FE-04
- **Onda / ordem:** onda 4 · depois de E059 · paralelizável com E057, E061–E063
- **Objetivo de negócio:** nenhuma tela ou integração consegue pular etapa da produção.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-04 (`AUDITORIA.md` §8): O seletor lista as 7 situações e handleSave não chama canTransition; o banco só confere se o valor é um dos 7 e se a ordem fechada não muda. Além disso, uma OS Cancelada não reabre por dentro: o salvamento manda todos os campos e a guarda recusa. Evidência: `src/features/service-orders/components/ServiceOrderTopBar.tsx:109-117` (lista todas).
- **Escopo — fazer:**
  1. Migration com trigger BEFORE UPDATE OF status em `service_orders` que aplica as mesmas transições de STATUS_TRANSITIONS e devolve erro em português; antes, medir no histórico quantos saltos já houve e conferir se alguma edge function muda status fora da regra.
- **Escopo — NÃO fazer:** Não corrigir em massa ordens antigas que saltaram etapa.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>_transicao_de_status_da_os.sql` (novo), `src/test/state-machine.test.ts`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `rg -n "from\(.service_orders.\)" supabase/functions` → cada update de status listado e compatível com as transições
  - [ ] Em transação desfeita: UPDATE de aberta para concluida → erro; de aberta para aprovada → ok
  - [ ] Teste que lê a migration e confere que as transições são iguais às de STATUS_TRANSITIONS
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-04 → resolvido (E060)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E061 — Duplicar OS cria número novo, sem prazo vencido, quantas vezes for preciso

- **Rastreio:** FE-05
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E057–E060
- **Objetivo de negócio:** acabar com isto: número estranho na produção e no PDF; repetir a mesma arte pela segunda vez dá erro sem explicação.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D13
- **Contexto mínimo:** FE-05 (`AUDITORIA.md` §8): A cópia usa `${osNumber}-COPY`. O número é único por usuário, então duplicar a mesma OS de novo é recusado. A cópia também leva a data de entrega antiga e nasce atrasada. Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:202-206` · `supabase/migrations/20260404152928_ec6d61bf-9571-417b-9f1f-0d1f5930475b.sql:3`
- **Escopo — fazer:**
  1. Em handleDuplicate, usar generateOsNumber() no lugar do sufixo, date = hoje e deliveryDate vazio; manter 'Cópia da OS X' nas observações e usar mensagemErro no erro.
- **Escopo — NÃO fazer:** Não renumerar as OS que já existem com -COPY.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrderList.tsx`, `src/features/service-orders/pages/__tests__/ServiceOrderList.duplicar.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'COPY' src/features/service-orders/pages/ServiceOrderList.tsx` → 0
  - [ ] Novo teste `ServiceOrderList.duplicar.test.tsx`: duplicar 2 vezes a mesma OS → addOrder chamado com 2 números no formato /^OS-\d{4}-\d{4}$/ e deliveryDate vazio
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-05 → resolvido (E061)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E062 — Busca com vírgula e parênteses encontra o registro em OS, Catálogo, Biblioteca, vídeos e produtos

- **Rastreio:** AF-10
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E058–E060, E063
- **Objetivo de negócio:** acabar com isto: razão social com vírgula é comum; a pessoa conclui que o cliente ou produto não existe.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-10 (`auditoria-front-2026-12-26.md`): OS e vídeos não quebram mais, mas removem a vírgula do termo: 'Silva, João' vira 'Silva João' e não encontra 'Silva, João'. Catálogo e Biblioteca usam escapeLike, que põe barra na vírgula sem aspas e não trata parênteses. Evidência: `src/features/service-orders/hooks/use-service-orders.ts:263` · `src/lib/busca-postgrest.ts:8-10` · `src/features/catalog/hooks/use-catalog.ts:105-106`.
- **Escopo — fazer:**
  1. Em `busca-postgrest.ts`, criar filtroOuIlike(campos, termo) que escapa % _ \ para o LIKE e põe o valor entre aspas duplas (escapando aspas e barra), e usá-lo em todos os .or() de busca por texto.
- **Escopo — NÃO fazer:** Não trocar a busca por filtro no navegador.
- **Arquivos/objetos esperados:** `src/lib/busca-postgrest.ts`, `src/features/service-orders/hooks/use-service-orders.ts`, `src/features/catalog/hooks/use-catalog.ts`, `src/features/dam/hooks/use-assets.ts`, `src/features/dam/lib/fetch-all-filtered-assets.ts`, `src/features/video/hooks/use-videos.ts`, `src/features/mockup/hooks/use-products.ts`
- **Checklist de conclusão:**
  - [ ] `busca-postgrest.test.ts`: 'Silva, João (ME)' → name.ilike."%Silva, João (ME)%"
  - [ ] Consulta real só de leitura com o termo 'a, b (c)' em `service_orders` e `catalog_products` → status 200
  - [ ] `rg -n 'replace\(/\[%\(\),\]/g' src | wc -l` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-10 → resolvido (E062)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E063 — Campo obrigatório vazio fica marcado e explicado na OS

- **Rastreio:** AF-16, P150-E118
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E060, E062, E065, E066
- **Objetivo de negócio:** acabar com isto: quem usa leitor de tela ouve o campo, mas não que está errado nem por quê; a borda também não muda.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-16 (`auditoria-front-2026-12-26.md`): Os rótulos estão ligados. Mas FormField só entrega aria-invalid, aria-required e aria-describedby quando o conteúdo é função, e a OS e os painéis de mockup passam o (…) Evidência: `src/components/FormField.tsx:40-45` e 61 (atributos só com função) · `src/features/service-orders/pages/ServiceOrder.tsx:705-716` · P150-E118 (`PLANO-150.md`): O foco vai ao primeiro erro e a contagem aparece; aria-invalid nunca chega ao campo e a borda não fica vermelha. Evidência: `src/components/FormField.tsx:61` · `src/features/service-orders/pages/ServiceOrder.tsx:705-716`
- **Escopo — fazer:**
  1. (AF-16) Em FormField, quando children for um elemento, aplicar os atributos com cloneElement (ou, para Select, passar pelo trigger com a forma de função). Input, Textarea e SelectTrigger ganham borda destructive com aria-invalid.
- **Escopo — NÃO fazer:** Não repetir os atributos à mão em cada campo. Não abrir PR separada do AF-16.
- **Arquivos/objetos esperados:** `src/components/FormField.tsx`, `src/components/ui/input.tsx`, `src/components/ui/select.tsx`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/components/__tests__/FormField.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `src/components/__tests__/FormField.test.tsx`: com error e `<Input>` filho → input tem aria-invalid=true e aria-describedby igual ao id do erro
  - [ ] Teste da OS: Salvar vazio → document.querySelectorAll('[aria-invalid="true"]').length = 4 e foco em Nome do contato
  - [ ] `rg -c 'aria-invalid' src/components/ui/input.tsx` → 1 ou mais
  - [ ] Teste da OS do AF-16: Salvar vazio → 4 elementos com aria-invalid=true
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-16, P150-E118 → resolvido (E063)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E064 — Botão de voltar ao topo não cobre nada no fim da página

- **Rastreio:** P150-E027
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E065–E068
- **Objetivo de negócio:** acabar com isto: toque errado no fim do formulário entre 768 e 1000 px.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E027 (`PLANO-150.md`): Menu e aviso de conexão foram resolvidos. A folga no fim (md:pb-20) só existe na lista de OS; faltou no formulário de OS, no Catálogo e em Clientes. Evidência: `src/components/ScrollToTop.tsx:40` · `src/features/service-orders/pages/ServiceOrder.tsx:654` e 1025
- **Escopo — fazer:**
  1. Pôr md:pb-20 no recipiente do formulário de OS, do Catálogo e de Clientes.
- **Escopo — NÃO fazer:** Não esconder o botão de voltar ao topo.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/clients/pages/ClientsPage.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -l 'md:pb-20' src/features/service-orders/pages/ServiceOrder.tsx src/features/catalog/pages/CatalogPage.tsx src/features/clients/pages/ClientsPage.tsx | wc -l` → 3
  - [ ] Em /mockup/service-order a 900x800, no fim da página, os retângulos de Salvar e Voltar ao topo não se cruzam
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E027 → resolvido (E064)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E065 — Cartão da OS fica com um clique para abrir e um menu com ações diferentes

- **Rastreio:** DS-O96
- **Onda / ordem:** onda 4 · depois de E001 · paralelizável com E058, E059, E063, E064
- **Objetivo de negócio:** acabar com isto: ruído visual e mais toques errados no celular.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-O96 (`AUDITORIA.md` §6): O lápis e o item Visualizar / Editar continuam abrindo o mesmo endereço do clique no cartão. Evidência: `src/features/service-orders/pages/ServiceOrderList.tsx:456-461`, 540-547 e 560-564
- **Escopo — fazer:**
  1. Em ServiceOrderList, remover o botão de lápis e o item Visualizar / Editar; o link do número continua cobrindo o cartão.
- **Escopo — NÃO fazer:** Não tirar Duplicar, as mudanças de situação nem Arquivar.
- **Arquivos/objetos esperados:** `src/features/service-orders/pages/ServiceOrderList.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'Visualizar / Editar' src/features/service-orders/pages/ServiceOrderList.tsx` → 0
  - [ ] `grep -c 'aria-label={`Editar OS' src/features/service-orders/pages/ServiceOrderList.tsx` → 0
  - [ ] Em /mockup/service-orders, Tab + Enter no número abre a OS
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-O96 → resolvido (E065)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
