# Onda 8: Organização, auditoria e integrações que o dono entende (parte 2 de 3) — E141–E150

### E141 — Textos de Organização, Integrações e Auditoria em português claro e com acentos

- **Rastreio:** DS-A63, P150-E141, P150-E143
- **Onda / ordem:** onda 8 · depois de E139 · paralelizável com E140, E146, E148, E149
- **Objetivo de negócio:** acabar com isto: aviso de permissão em inglês não diz a quem pedir acesso.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-A63 (`AUDITORIA.md` §6): Trocar nos sete lugares; só a política de duas etapas foi traduzida. Evidência: `src/features/organization/components/MaintenancePanel.tsx:116`; `MaintenanceFailuresPanel.tsx:168`; `SequenceSaturationPanel.tsx:60`. · P150-E141 (`PLANO-150.md`): Corrigir 'não gera job la', 'eventos vao para', 'fila de integracao'; o comando de aceite do plano não pega esses casos. Evidência: `src/features/integrations/components/IntegrationQueueTab.tsx:158-159`,243; `src/features/integrations/components/OsWebhookQueueTab.tsx:144` · P150-E143 (`PLANO-150.md`): Traduzir esses pontos e dar nome em português às ações e tabelas da Auditoria (hoje só 6 tabelas têm). Evidência: `src/features/mockup/components/MockupCanvas.tsx:131` (Grid); `src/features/video/pages/VideoNew.tsx:484` (Grain); `VideoMoodboard.tsx:506` (Keywords).
- **Escopo — fazer:**
  1. (DS-A63) Usar o rótulo de papel já existente (criar `src/lib/papel-label.ts` se não houver) nos sete arquivos.
  2. (P150-E141) Corrigir as quatro frases e trocar 'gera job' por 'envia o trabalho'; aproveitar para trocar os \u00e3 literais dos títulos em `AuditLogPage.tsx:300`,307, `BrandHistoryPage.tsx:120` e `BrandGuidelinesPage.tsx:537`, que aparecem quebrados na tela.
  3. (P150-E143) Trocar Grid por Grade, Grain por Granulado, Keywords por Palavras-chave, old/new values por Antes/Depois; criar um mapa único de ações (Criou, Alterou, Arquivou) e tabelas em português e usar na lista, no detalhe, nos filtros e nas regras de alerta.
- **Escopo — NÃO fazer:** Não mudar os valores gravados no banco. Não repetir os arquivos já cobertos pela PR #492. Não mudar o valor usado na consulta.
- **Arquivos/objetos esperados:** `src/features/organization/components/MaintenancePanel.tsx`, `src/features/organization/components/MaintenanceFailuresPanel.tsx`, `src/features/organization/components/SequenceSaturationPanel.tsx`, `src/features/organization/components/IndexBloatPanel.tsx`, `src/features/organization/components/SnapshotHistoryDialog.tsx`, `src/features/integrations/components/IntegrationQueueTab.tsx`, `src/features/audit/pages/AuditLogPage.tsx`, `src/features/integrations/components/OsWebhookQueueTab.tsx`, `src/features/dam/pages/BrandHistoryPage.tsx`, e mais 8 citados no escopo
- **Checklist de conclusão:**
  - [ ] `grep -rnE 'owner/admin|owner ou admin' src --include=*.tsx | grep -v test | wc -l` → 0
  - [ ] filtro de pessoa na Auditoria mostra o papel em português
  - [ ] `grep -nE 'job la|vao para|integracao\b' src/features/integrations/components/*.tsx` → 0 em texto visível
  - [ ] `grep -rnE '="[^"]*\\u00' src --include=*.tsx | wc -l` → 0 (somada à PR #492)
  - [ ] `grep -rnE '>(Grain|Keywords|old_values|new_values)<' src --include=*.tsx | wc -l` → 0
  - [ ] teste do mapa cobre toda tabela auditada, com reserva para tabela desconhecida
  - [ ] regra de alerta mostra 'Criou' e não INSERT
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-A63, P150-E141, P150-E143 → resolvido (E141)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E142 — Deixar uma ação por linha na Auditoria

- **Rastreio:** DS-B98
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E138–E140, E145
- **Objetivo de negócio:** acabar com isto: confunde quem procura diferença entre os botões.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-B98 (`AUDITORIA.md` §6): Ficar com um botão só e dar uso ou fim à janela de comparação que nunca abre. Evidência: `src/features/audit/pages/AuditLogPage.tsx:410` e :422 (mesmo link /audit/event/{id}).
- **Escopo — fazer:**
  1. Remover o segundo link (ícone) e manter 'Ver'; se PR-28 for aprovada, 'Ver' abre a comparação e o ícone leva à página; se não, remover o estado selected e o AuditDiffDialog da página. Corrigir `PLANO-150.md:2522`.
- **Escopo — NÃO fazer:** Não remover a página de detalhe do evento.
- **Arquivos/objetos esperados:** `src/features/audit/pages/AuditLogPage.tsx`, `docs/auditoria-design/PLANO-150.md`
- **Checklist de conclusão:**
  - [ ] `grep -c 'to={`/audit/event' src/features/audit/pages/AuditLogPage.tsx` → 1
  - [ ] teste da página encontra um único link por evento
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-B98 → resolvido (E142)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E143 — Abrir a comparação a partir da lista

- **Rastreio:** PR-28
- **Onda / ordem:** onda 8 · depois de E142 · paralelizável com E139, E140, E145, E146
- **Objetivo de negócio:** acabar com isto: conferir várias alterações exige abrir e voltar evento por evento.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D36
- **Contexto mínimo:** PR-28 (`PLANO-150.md`, propostas): A lista não mostra valores antes e depois; a comparação só existe na página do evento. Evidência: `src/features/audit/pages/AuditLogPage.tsx:51`,399 (só lista os campos alterados, com nome de coluna).
- **Escopo — fazer:**
  1. Ligar 'Ver' ao AuditDiffDialog existente, com link 'Abrir página do evento' dentro dele, e nomes de campo em português para as tabelas principais.
- **Escopo — NÃO fazer:** Não criar exportação dos eventos.
- **Arquivos/objetos esperados:** `src/features/audit/pages/AuditLogPage.tsx`, `src/features/audit/components/AuditDiffDialog.tsx`
- **Checklist de conclusão:**
  - [ ] clicar em 'Ver' abre a comparação sem mudar de endereço
  - [ ] teste da página abre e fecha a janela com Esc
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-28 → resolvido (E143)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E144 — Ajuda por teclado, aviso em texto e entrada suave na Auditoria e no painel do banco

- **Rastreio:** DS-B100, DS-C50, DS-C56
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E140, E145–E147
- **Objetivo de negócio:** acabar com isto: quem usa só teclado não descobre os atalhos de teclado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-B100 (`AUDITORIA.md` §6): O conteúdo está em palavras; falta poder focar a etiqueta pelo teclado. Evidência: `src/features/audit/pages/AuditLogPage.tsx:205-207` (etiqueta com dica em palavras, fora da ordem do teclado) · DS-C50 (`AUDITORIA.md` §6): Pôr ícone e texto em 'transação mais longa' e em conexões perto do limite. Evidência: `src/features/organization/components/DbHealthPanel.tsx:172`,188 (texto em Deadlocks e Rollbacks). · DS-C56 (`AUDITORIA.md` §6): Trocar pela classe do plugin já instalado. Evidência: `src/features/audit/pages/AuditLogPage.tsx:294`,337 (animate-fade-in); `tailwind.config.ts:171-190` só define accordion e pulse-glow.
- **Escopo — fazer:**
  1. (DS-B100) Trocar a etiqueta por um botão (Button size=sm variant=ghost) dentro do TooltipTrigger.
  2. (DS-C50) Em `DbHealthPanel.tsx`, repetir o padrão de Deadlocks (ícone mais 'Fora do limite: ') na transação mais longa e no percentual de conexões.
  3. (DS-C56) Trocar animate-fade-in por `animate-in fade-in duration-200 motion-reduce:animate-none` em todo o src e corrigir a linha do plano.
- **Escopo — NÃO fazer:** Não mudar os atalhos. Não mudar os limites. Não criar animação nova.
- **Arquivos/objetos esperados:** `src/features/audit/pages/AuditLogPage.tsx`, `src/features/organization/components/DbHealthPanel.tsx`, `docs/auditoria-design/PLANO-150.md`
- **Checklist de conclusão:**
  - [ ] com Tab o foco chega em 'Atalhos' e a dica abre
  - [ ] teste encontra getByRole('button', { name: /Atalhos/ })
  - [ ] `grep -c 'Fora do limite' src/features/organization/components/DbHealthPanel.tsx` → 4
  - [ ] teste com valores altos encontra o texto nos quatro
  - [ ] `grep -rn 'animate-fade-in' src | wc -l` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-B100, DS-C50, DS-C56 → resolvido (E144)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E145 — Abrir Integrações na fila viva

- **Rastreio:** PR-29
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E139, E142–E144
- **Objetivo de negócio:** acabar com isto: quem abre a tela vê uma fila parada e conclui que a integração quebrou.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D37
- **Contexto mínimo:** PR-29 (`PLANO-150.md`, propostas): Abrir na fila viva e deixar a antiga como histórico. Evidência: `src/features/integrations/pages/IntegrationsPage.tsx:15`,33,35 (aba padrão erp); supabase/migrations/20261231110000 remove o gatilho da fila antiga
- **Escopo — fazer:**
  1. Trocar a aba padrão, pôr a fila viva primeiro e renomear a antiga para 'Histórico (fila antiga)' com uma linha explicando que ela não recebe mais envios.
- **Escopo — NÃO fazer:** Não apagar dado nem criar DELETE; excluir continua sendo arquivar.
- **Arquivos/objetos esperados:** `src/features/integrations/pages/IntegrationsPage.tsx`, `src/features/integrations/components/OsWebhookQueueTab.tsx`
- **Checklist de conclusão:**
  - [ ] /integrations sem parâmetro abre a fila de Champions, Supply e Fast
  - [ ] ?aba=erp ainda abre o histórico
  - [ ] teste da página confirma a aba padrão
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-29 → resolvido (E145)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E146 — Registrar a decisão e, se aprovado, usar o corte no despachante vivo

- **Rastreio:** FN-4.1-breaker
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E141, E143, E144, E148
- **Objetivo de negócio:** acabar com isto: destino fora do ar atrasa os outros envios da rodada.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D40
- **Contexto mínimo:** FN-4.1-breaker (`_auditoria-implementacao-2026-11-28.md`): O despachante vivo tem prazo, nova tentativa e parada no banco, mas não pausa um destino que falha em sequência. Evidência: `supabase/functions/os-webhook-dispatcher/index.ts:23`; `supabase/functions/integration-dispatcher/lib.ts:29-37` (só tem prazo por chamada)
- **Escopo — fazer:**
  1. Se aprovado, usar `_shared/circuit-breaker.ts` por destino no integration-dispatcher, com teste; se não, só corrigir BACKEND_AUDIT §5.1.
- **Escopo — NÃO fazer:** Não reativar a fila antiga.
- **Arquivos/objetos esperados:** `supabase/functions/integration-dispatcher/index.ts`, `docs/audit/BACKEND_AUDIT_REPORT.md`
- **Checklist de conclusão:**
  - [ ] teste: após 5 falhas seguidas o destino é pulado e os outros seguem (se aprovado)
  - [ ] §5.1 descreve o que o código faz
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FN-4.1-breaker → resolvido (E146)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E147 — Retirar o adaptador do Supply

- **Rastreio:** PND10-supply
- **Onda / ordem:** onda 8 · depois de E145 · paralelizável com E144, E148, E149
- **Objetivo de negócio:** acabar com isto: código que sugere integração inexistente.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D41
- **Contexto mínimo:** PND10-supply (`PND-10-webhooks-erp.md`): A compra nasce no Champions; o adaptador ficou sem uso. Evidência: supabase/functions/integration-dispatcher/ (adaptador supply sem produtor); `docs/pendencias/PND-10-webhooks-erp.md:21`
- **Escopo — fazer:**
  1. Remover o adaptador, o teste e a opção de filtro na tela, sem apagar envios antigos.
- **Escopo — NÃO fazer:** Não apagar dado nem criar DELETE; excluir continua sendo arquivar.
- **Arquivos/objetos esperados:** `supabase/functions/integration-dispatcher/` (⚠️ confirmar o arquivo), `src/features/integrations/components/IntegrationQueueTab.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -rln 'supply' supabase/functions/integration-dispatcher | wc -l` → 0
  - [ ] histórico antigo segue visível
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PND10-supply → resolvido (E147)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E148 — Permitir devolver os seis tipos que faltam

- **Rastreio:** EXP-restaurar
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E141, E146, E147
- **Objetivo de negócio:** acabar com isto: arquivar vira, na prática, perder.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EXP-restaurar (`_exportar-excluir-2026-12-26.md`): Incluir os tipos que faltam na tela Arquivados. Evidência: `src/features/organization/hooks/use-arquivados.ts:11` (11 tipos; faltam vídeos, membros, convites, mapa de técnicas, regras de alerta e vínculos de (…)
- **Escopo — fazer:**
  1. Estender a função de restaurar no banco, se ela limitar os tipos, com as mesmas regras de papel.
- **Escopo — NÃO fazer:** Não apagar dado nem criar DELETE; excluir continua sendo arquivar.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>.sql` (novo), `supabase/migrations/ledger.json`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] teste SQL arquiva e devolve 1 item de cada tipo
  - [ ] membro comum não devolve membro removido
  - [ ] `supabase/migrations/ledger.json` tem a mesma contagem de arquivos .sql da pasta (gate de migrations verde)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E149 — Mostrar os seis tipos em Arquivados

- **Rastreio:** EXP-restaurar
- **Onda / ordem:** onda 8 · depois de E148 · paralelizável com E141, E147
- **Objetivo de negócio:** acabar com isto: arquivar vira, na prática, perder.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EXP-restaurar (`_exportar-excluir-2026-12-26.md`): Incluir os tipos que faltam na tela Arquivados. Evidência: `src/features/organization/hooks/use-arquivados.ts:11` (11 tipos; faltam vídeos, membros, convites, mapa de técnicas, regras de alerta e vínculos de (…)
- **Escopo — fazer:**
  1. Acrescentar em TIPOS_ARQUIVADOS com nome em português e aviso quando já existir ativo igual.
- **Escopo — NÃO fazer:** Não incluir botão de excluir de vez.
- **Arquivos/objetos esperados:** `src/features/organization/hooks/use-arquivados.ts`, `src/features/organization/pages/ArquivadosPage.tsx`
- **Checklist de conclusão:**
  - [ ] filtro da tela lista 17 tipos
  - [ ] teste devolve um vídeo arquivado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EXP-restaurar → resolvido (E149)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E150 — Pôr Arquivar em contatos, categorias, coleções, prompts, estilos e imagens

- **Rastreio:** EXP-botao-arquivar
- **Onda / ordem:** onda 8 · depois de E149 · paralelizável com nenhuma
- **Objetivo de negócio:** acabar com isto: listas crescem com itens errados que ninguém consegue tirar da vista.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D08
- **Contexto mínimo:** EXP-botao-arquivar (`_exportar-excluir-2026-12-26.md`): O banco já arquiva as nove; falta a tela em sete. Evidência: `docs/pendencias/_exportar-excluir-2026-12-26.md` (nove tabelas 'para decidir depois').
- **Escopo — fazer:**
  1. Botão com confirmação 'Você pode trazer de volta em Arquivados' e aviso de sucesso com Desfazer.
  2. Mesmo padrão, depois do primeiro lote em uso.
- **Escopo — NÃO fazer:** Não apagar dado nem criar DELETE; excluir continua sendo arquivar.
- **Arquivos/objetos esperados:** `src/features/clients/` (⚠️ confirmar o arquivo), `src/features/catalog/` (⚠️ confirmar o arquivo), `src/features/dam/` (⚠️ confirmar o arquivo), `src/features/magic-up/` (⚠️ confirmar o arquivo), `src/features/integrations/` (⚠️ confirmar o arquivo)
- **Checklist de conclusão:**
  - [ ] item some da lista e aparece em /organization/archived
  - [ ] teste exportar-excluir-telas segue verde
  - [ ] item some e volta por Arquivados em cada uma das quatro telas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EXP-botao-arquivar → resolvido (E150)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
