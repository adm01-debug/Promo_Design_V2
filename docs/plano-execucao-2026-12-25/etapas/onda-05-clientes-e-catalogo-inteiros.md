# Onda 5: Clientes e Catálogo inteiros — E078–E090

Objetivo: a busca acha qualquer cadastro, os números valem para tudo e o cliente fica ligado às suas ordens. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E078 & E081 & E085 & E089
  E078 --> E079 & E082
  E079 --> E080
  E082 --> E083
  E083 --> E084
  E085 --> E086
  E086 --> E087
  E087 --> E088
  subgraph fim [todas as etapas da onda]
    E090
  end
```

### E078 — Clientes abre em páginas, com blocos enquanto carrega, e a busca encontra qualquer cadastro

- **Rastreio:** DS-O119, P150-E113
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E081, E085–E087
- **Objetivo de negócio:** acabar com isto: a tela fica pesada e, acima de 1.000 clientes, os últimos em ordem alfabética não aparecem nem na busca.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-O119 (`AUDITORIA.md` §6): useClients busca tudo sem paginar (e o servidor corta em 1.000 linhas) e a tela desenha a lista inteira; a busca é feita no navegador. Evidência: `src/features/clients/hooks/use-clients.ts:36-48` · `src/features/clients/pages/ClientsPage.tsx:329` · P150-E113 (`PLANO-150.md`): Clientes mostra só o texto Carregando… e o mapa de atividade mostra 0 enquanto carrega. Evidência: `src/features/clients/pages/ClientsPage.tsx:297-298` · `src/features/dashboard/components/DashboardWidgets.tsx:159`
- **Escopo — fazer:**
  1. (DS-O119) Criar useClientsPage({ search, page, incluirArquivados }) com count exact, range e busca no banco por nome, empresa e e-mail; usar ResultsPagination e page no useUrlFilters. Manter useClients para os seletores de outras telas.
  2. (P150-E113) Trocar o texto por 6 Skeleton h-40 na mesma grade, com role=status e texto oculto. O mapa de atividade entra no EX-15.
- **Escopo — NÃO fazer:** Não paginar os seletores de cliente da Biblioteca e do Mockup nesta entrega. Não mudar a grade de cartões.
- **Arquivos/objetos esperados:** `src/features/clients/hooks/use-clients-page.ts` (novo), `src/features/clients/pages/ClientsPage.tsx`, `src/features/clients/hooks/__tests__/use-clients-page.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `use-clients-page.test.tsx`: página 2 → range(24,47); busca 'Acme' → filtro nos 3 campos
  - [ ] `rg -c 'ResultsPagination' src/features/clients/pages/ClientsPage.tsx` → 2 ou mais
  - [ ] Em /clients com 60 clientes: no máximo 24 cartões na tela e /clients?page=2 recarregado continua na página 2
  - [ ] `grep -c 'Skeleton' src/features/clients/pages/ClientsPage.tsx` → 2 ou mais
  - [ ] Teste: isLoading → role=status presente e nenhum 'Nenhum cliente cadastrado'
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-O119, P150-E113 → resolvido (E078)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E079 — Clientes mostra só os ativos, com opção de ver arquivados

- **Rastreio:** AF-59
- **Onda / ordem:** onda 5 · depois de E078 · paralelizável com E081–E083, E085
- **Objetivo de negócio:** acabar com isto: a lista cresce com quem não compra mais.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-59 (`auditoria-front-2026-12-26.md`): Arquivar e Reativar já gravam `is_active`. Falta esconder os arquivados por padrão e dar um filtro para vê-los; documento, endereço e etiquetas seguem sem campo na tela. Evidência: `src/features/clients/pages/ClientsPage.tsx:181-190`, 227-237 e 354 · `src/features/clients/hooks/use-clients.ts:12-18`
- **Escopo — fazer:**
  1. Filtro arquivados no useUrlFilters (padrão: ocultos) e interruptor 'Mostrar arquivados'; o selo passa de Inativo para Arquivado, igual à ação. Seletores de cliente da OS e do Mockup deixam de oferecer arquivados.
- **Escopo — NÃO fazer:** Não apagar nem reativar cliente em massa.
- **Arquivos/objetos esperados:** `src/features/clients/pages/ClientsPage.tsx`, `src/features/mockup/components/ClientSelector.tsx`
- **Checklist de conclusão:**
  - [ ] Novo teste `ClientsPage.arquivados.test.tsx`: 1 ativo e 1 arquivado → aparece 1; ligar o interruptor → 2
  - [ ] Contador do título acompanha o que está na lista
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E080 — Cadastro do cliente guarda CNPJ e cidade

- **Rastreio:** AF-59
- **Onda / ordem:** onda 5 · depois de E079 · paralelizável com E081–E083, E085
- **Objetivo de negócio:** o cadastro serve para faturar e para achar cliente por cidade.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D23
- **Contexto mínimo:** AF-59 (`auditoria-front-2026-12-26.md`): Arquivar e Reativar já gravam `is_active`. Falta esconder os arquivados por padrão e dar um filtro para vê-los; documento, endereço e etiquetas seguem sem campo na tela. Evidência: `src/features/clients/pages/ClientsPage.tsx:181-190`, 227-237 e 354 · `src/features/clients/hooks/use-clients.ts:12-18`
- **Escopo — fazer:**
  1. Se aprovado: campos CNPJ (com máscara e conferência de dígito), Cidade e UF no formulário.
- **Escopo — NÃO fazer:** Não buscar dados do CNPJ em serviço externo nesta entrega.
- **Arquivos/objetos esperados:** `src/features/clients/pages/ClientsPage.tsx`
- **Checklist de conclusão:**
  - [ ] Teste: CNPJ inválido → mensagem no campo e não salva
  - [ ] Salvar e reabrir → valores iguais
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-59 → resolvido (E080)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E081 — Todo cliente tem sempre um, e só um, contato principal

- **Rastreio:** AF-55
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E078–E080, E082
- **Objetivo de negócio:** acabar com isto: quem vai pedir aprovação fica sem saber com quem falar.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-55 (`auditoria-front-2026-12-26.md`): Cadastrar e editar foram corrigidos; a estrela (setPrimary) ainda desmarca o anterior antes de marcar o novo. A regra de um só principal não existe no banco. Evidência: `src/features/clients/hooks/use-client-contacts.ts:102-113`
- **Escopo — fazer:**
  1. Em setPrimary, marcar o novo primeiro e só depois chamar clearOtherPrimaries(id).
  2. Migration com função que troca o principal numa transação e índice único parcial (`client_id`) where `is_primary`; antes, medir clientes com mais de um principal e manter o mais recente. As 3 gravações da tela passam a usar a função.
- **Escopo — NÃO fazer:** Não juntar com a migration. Não apagar contatos.
- **Arquivos/objetos esperados:** `src/features/clients/hooks/use-client-contacts.ts`, `src/features/clients/hooks/__tests__/use-client-contacts.test.tsx` (novo), `supabase/migrations/<data>_um_contato_principal.sql` (novo)
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Novo teste `use-client-contacts.test.tsx`: update do novo falha → nenhum update de `is_primary` false foi enviado
  - [ ] Sucesso → a ordem das chamadas é marcar e depois desmarcar
  - [ ] SELECT `client_id` FROM `client_contacts` WHERE `is_primary` GROUP BY 1 HAVING count(*)>1 → 0 linhas
  - [ ] Em transação desfeita: segundo `is_primary` direto → erro de unicidade
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-55 → resolvido (E081)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E082 — Escolher o cliente preenche os dados da OS

- **Rastreio:** PR-16
- **Onda / ordem:** onda 5 · depois de E078 · paralelizável com E079–E081, E085
- **Objetivo de negócio:** acabar com isto: retrabalho e nomes diferentes para o mesmo cliente.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D03
- **Contexto mínimo:** PR-16 (`PLANO-150.md`, propostas): Há escolha de produto do Catálogo, mas não de cliente. Evidência: `src/features/service-orders/pages/ServiceOrder.tsx:700-742` (campos livres)
- **Escopo — fazer:**
  1. Botão Escolher cliente na seção Dados do cliente, reusando a busca de clientes ativos; usa o contato principal quando houver. Os campos continuam editáveis.
- **Escopo — NÃO fazer:** Não obrigar o cadastro: cliente avulso continua permitido.
- **Arquivos/objetos esperados:** `src/features/service-orders/components/EscolherCliente.tsx` (novo), `src/features/service-orders/pages/ServiceOrder.tsx`
- **Checklist de conclusão:**
  - [ ] Novo teste: escolher cliente com contato principal → 4 campos preenchidos e Salvar habilitado
  - [ ] Cliente arquivado não aparece na busca
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-16 → resolvido (E082)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E083 — OS guarda de qual cliente é

- **Rastreio:** PR-17
- **Onda / ordem:** onda 5 · depois de E082 · paralelizável com E079, E080, E087, E088
- **Objetivo de negócio:** acabar com isto: não dá para ver o histórico nem repetir pedido a partir do cliente.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D03
- **Contexto mínimo:** PR-17 (`PLANO-150.md`, propostas): Não há ligação entre OS e cliente no banco nem lista de OS no cliente. Evidência: `src/features/clients/pages/ClientsPage.tsx:127` (resumo acha OS pelo nome digitado) · `src/integrations/supabase/types.ts` (`service_orders` sem `client_id`)
- **Escopo — fazer:**
  1. Migration: `service_orders`.client_id opcional, com chave para clients da mesma organização e índice; preenchimento das antigas só com um único cliente de mesmo nome na organização, com contagem antes e depois.
- **Escopo — NÃO fazer:** Não alterar o nome digitado nas OS antigas.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>_os_ligada_ao_cliente.sql` (novo), `src/integrations/supabase/types.ts`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] SELECT count(*) de OS com `client_id` de outra organização → 0
  - [ ] Relatório da migration: ligadas, sem par e ambíguas somam o total
  - [ ] `npx vitest run src/test/rls-coverage.test.ts` → verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E084 — OS nova grava o cliente escolhido, e o cliente mostra as últimas ordens

- **Rastreio:** PR-17
- **Onda / ordem:** onda 5 · depois de E083 · paralelizável com E086–E089
- **Objetivo de negócio:** acabar com isto: não dá para ver o histórico nem repetir pedido a partir do cliente.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D03
- **Contexto mínimo:** PR-17 (`PLANO-150.md`, propostas): Não há ligação entre OS e cliente no banco nem lista de OS no cliente. Evidência: `src/features/clients/pages/ClientsPage.tsx:127` (resumo acha OS pelo nome digitado) · `src/integrations/supabase/types.ts` (`service_orders` sem `client_id`)
- **Escopo — fazer:**
  1. Enviar `client_id` no insert e no update quando o cliente veio do cadastro (PR-16); limpar se o nome for trocado à mão.
  2. No cartão do cliente, item Ordens de serviço abre janela com as 10 últimas, situação, data e link; ação Nova OS para este cliente.
- **Escopo — NÃO fazer:** Não exigir `client_id`. Não acrescentar exportar.
- **Arquivos/objetos esperados:** `src/features/service-orders/hooks/use-service-orders.ts`, `src/features/service-orders/pages/ServiceOrder.tsx`, `src/features/clients/components/HistoricoDeOsDialog.tsx` (novo), `src/features/clients/pages/ClientsPage.tsx`
- **Checklist de conclusão:**
  - [ ] Teste do hook: addOrder com cliente escolhido → insert contém `client_id`
  - [ ] Editar o nome à mão → `client_id` nulo
  - [ ] Novo teste: 12 ordens → mostra 10 e link Ver todas
  - [ ] Sem ordens → 'Nenhuma ordem para este cliente'
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-17 → resolvido (E084)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E085 — Busca do Catálogo funciona mesmo quando as categorias falham

- **Rastreio:** EX-18
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E078–E080, E082
- **Objetivo de negócio:** acabar com isto: a pessoa acredita que o produto não existe ou escolhe o errado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-18 (`AUDITORIA-COMPLETA.md` §1.5): Os produtos só são buscados com categoriesQuery.isSuccess; quando a atualização das categorias falha, isSuccess vira falso, a consulta desliga e placeholderData mantém os produtos antigos. O erro só aparece com a lista vazia. Evidência: `src/features/catalog/hooks/use-catalog.ts:119` e 121 · `src/features/catalog/components/CatalogProductGrid.tsx:51`
- **Escopo — fazer:**
  1. Em `use-catalog.ts`, trocar o enabled por !!user e resolver o nome da categoria fora da consulta (no retorno, com categoriesQuery.data), sem depender da ordem. isError passa a ser só o dos produtos; falha de categorias vira aviso no filtro (categoriesError).
- **Escopo — NÃO fazer:** Não esconder os produtos quando só as categorias falharem.
- **Arquivos/objetos esperados:** `src/features/catalog/hooks/use-catalog.ts`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/catalog/hooks/__tests__/use-catalog.test.tsx`
- **Checklist de conclusão:**
  - [ ] `src/features/catalog/hooks/__tests__/use-catalog.test.tsx` ganha caso: categorias com erro no refetch e busca nova → a consulta de produtos é feita com o termo novo
  - [ ] Caso: categorias falham na primeira carga → produtos aparecem sem nome de categoria
  - [ ] `grep -c 'categoriesQuery.isSuccess' src/features/catalog/hooks/use-catalog.ts` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-18 → resolvido (E085)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E086 — Banco responde quantos produtos ativos, inativos e por categoria e material existem

- **Rastreio:** FE-11, AF-35
- **Onda / ordem:** onda 5 · depois de E085 · paralelizável com E078, E084, E089
- **Objetivo de negócio:** acabar com isto: os números não servem para decidir sobre o catálogo.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-11 (`AUDITORIA.md` §8): O total ficou certo e os rótulos dizem 'nesta página', mas ativos, inativos e os 2 gráficos ainda são calculados com 24 produtos. Evidência: `src/features/catalog/components/CatalogAnalytics.tsx:47-63` · AF-35 (`auditoria-front-2026-12-26.md`): O total já confere e os rótulos dizem 'nesta página'; falta contar ativos, inativos, categoria e material no banco. Evidência: `src/features/catalog/components/CatalogAnalytics.tsx:47-63`
- **Escopo — fazer:**
  1. (FE-11) Migration com função SQL (SECURITY INVOKER) que devolve ativos, inativos, contagem por categoria e top 6 materiais, com os mesmos filtros de busca e categoria da tela.
- **Escopo — NÃO fazer:** Não usar SECURITY DEFINER.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>_resumo_do_catalogo.sql` (novo), `src/integrations/supabase/types.ts`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] Em produção (só leitura): ativos + inativos da função = SELECT count(*) FROM `catalog_products` visível ao mesmo usuário
  - [ ] Chamada como anon → recusada ou vazia
  - [ ] `src/test/rls-coverage.test.ts` continua verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E087 — Números e gráficos do Catálogo valem para o catálogo inteiro

- **Rastreio:** FE-11, AF-35
- **Onda / ordem:** onda 5 · depois de E086 · paralelizável com E078, E083, E084, E089
- **Objetivo de negócio:** acabar com isto: os números não servem para decidir sobre o catálogo.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-11 (`AUDITORIA.md` §8): O total ficou certo e os rótulos dizem 'nesta página', mas ativos, inativos e os 2 gráficos ainda são calculados com 24 produtos. Evidência: `src/features/catalog/components/CatalogAnalytics.tsx:47-63` · AF-35 (`auditoria-front-2026-12-26.md`): O total já confere e os rótulos dizem 'nesta página'; falta contar ativos, inativos, categoria e material no banco. Evidência: `src/features/catalog/components/CatalogAnalytics.tsx:47-63`
- **Escopo — fazer:**
  1. (FE-11) CatalogAnalytics passa a usar um hook useCatalogSummary com a função nova; saem os rótulos 'nesta página'. Em falha, mostrar '—'.
- **Escopo — NÃO fazer:** Não baixar o catálogo inteiro para contar no navegador.
- **Arquivos/objetos esperados:** `src/features/catalog/components/CatalogAnalytics.tsx`, `src/features/catalog/hooks/use-catalog-summary.ts` (novo), `src/features/catalog/pages/CatalogPage.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'nesta página' src/features/catalog/components/CatalogAnalytics.tsx` → 0
  - [ ] Novo teste `CatalogAnalytics.test.tsx`: página com 24 produtos e resumo 200/100 → cartões mostram 200 ativos e 100 inativos
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-11, AF-35 → resolvido (E087)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E088 — Analytics reúne catálogo, imagens e vídeos

- **Rastreio:** PR-25
- **Onda / ordem:** onda 5 · depois de E087 · paralelizável com E083, E084, E089
- **Objetivo de negócio:** acabar com isto: ocupam espaço de quem só quer achar um item.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D24
- **Contexto mínimo:** PR-25 (`PLANO-150.md`, propostas): No Catálogo os gráficos desceram para o fim; nos históricos continuam acima da lista. Nada foi para o Analytics. Evidência: `src/features/catalog/pages/CatalogPage.tsx:236` · `src/features/magic-up/pages/MagicUpHistory.tsx:253` · `src/features/video/pages/VideoHistory.tsx:135`
- **Escopo — fazer:**
  1. Criar no Analytics uma seção com produtos por categoria e material, gerações por dia e vídeos por formato, com os componentes atuais, e tirá-los das 3 telas. Depende do resumo do catálogo (FE-11).
- **Escopo — NÃO fazer:** Não remover a contagem simples do topo das listas.
- **Arquivos/objetos esperados:** `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/catalog/pages/CatalogPage.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/video/pages/VideoHistory.tsx`
- **Checklist de conclusão:**
  - [ ] `rg -l 'ResponsiveContainer' src/features/catalog src/features/magic-up/pages src/features/video/pages | wc -l` → 0
  - [ ] /dashboard/analytics mostra os 4 gráficos com título
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-25 → resolvido (E088)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E089 — Mapa de atividade avisa a falha e não mostra zero enquanto carrega

- **Rastreio:** EX-15
- **Onda / ordem:** onda 5 · depois de E001 · paralelizável com E084, E086–E088
- **Objetivo de negócio:** acabar com isto: parece que ninguém trabalhou no mês.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-15 (`AUDITORIA-COMPLETA.md` §1.5): Só a dica ao passar o mouse mudou para Atividade indisponível. O mapa segue todo apagado e o total mostra 0 com a legenda 'ordens, mockups e imagens criados em…'. O bloco também não recebe isLoading: mostra 0 enquanto carrega. Evidência: `src/features/dashboard/components/DashboardWidgets.tsx:159`, 218-219 e 231-233
- **Escopo — fazer:**
  1. No renderer heatmap, receber isLoading e hasActivity: carregando → ChartSkeleton; hasError sem dado → a frase 'Não foi possível carregar a atividade.' no lugar da grade e do total. Se só parte falhou, manter a grade e trocar o total por '—'.
- **Escopo — NÃO fazer:** Não repetir o cartão de erro com botão: ele já aparece no topo do Dashboard.
- **Arquivos/objetos esperados:** `src/features/dashboard/components/DashboardWidgets.tsx`, `src/features/dashboard/components/__tests__/dashboard-widgets-loading.test.tsx`
- **Checklist de conclusão:**
  - [ ] `src/features/dashboard/components/__tests__/dashboard-widgets-loading.test.tsx` ganha caso heatmap com hasError e contagens zeradas → contém 'Não foi possível carregar a atividade' e não contém '0'
  - [ ] Caso heatmap com isLoading → aria-busy ou Skeleton presente e nenhum total
  - [ ] Caso normal com 3 atividades → total 3
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-15 → resolvido (E089)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E090 — Verificar a onda 5 em produção

- **Rastreio:** IDs de E078–E089
- **Onda / ordem:** onda 5 · depois de E078–E089 · paralelizável com nenhuma
- **Objetivo de negócio:** a busca acha qualquer cadastro, os números valem para tudo e o cliente fica ligado às suas ordens.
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
  - [ ] E078–E089: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
