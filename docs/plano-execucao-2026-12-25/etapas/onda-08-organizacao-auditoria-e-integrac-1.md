# Onda 8: Organização, auditoria e integrações que o dono entende (parte 1 de 3) — E133–E140

Objetivo: a tela mostra pessoas pelo nome, números verdadeiros e só a integração que está viva. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E133 & E135 & E137 & E138 & E142 & E144 & E145 & E146 & E148
  E133 --> E134
  E135 --> E136
  E138 --> E139
  E139 --> E140 & E141
  E142 --> E143
  E145 --> E147
  E148 --> E149
  E149 --> E150
  subgraph fim [todas as etapas da onda]
    E151
  end
```

### E133 — Criar função que lista membros com nome e e-mail

- **Rastreio:** DS-B81
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E135–E137, E139
- **Objetivo de negócio:** acabar com isto: o administrador pode mudar o papel ou remover a pessoa errada.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-B81 (`AUDITORIA.md` §6): Não existe tabela de perfis nem função que devolva nome e e-mail dos membros; falta criar a função e usar o nome nas telas. Evidência: `src/features/organization/pages/OrganizationPage.tsx:279` (`user_id`.slice(0,8)); `src/hooks/use-organization.ts:19-24` (só `user_id` e papel).
- **Escopo — fazer:**
  1. Migration com `listar_membros`(_org uuid) SECURITY DEFINER, `search_path` fixo, que devolve id, `user_id`, papel, nome e e-mail só de membros não arquivados e só para quem é membro da organização; revogar de anon e PUBLIC; ledger atualizado; teste SQL em banco vazio.
- **Escopo — NÃO fazer:** Não expor auth.users direto nem dar acesso a anon.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>.sql` (novo), `supabase/migrations/ledger.json`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] chamada por quem não é membro devolve erro ou zero linhas
  - [ ] chamada por membro devolve e-mail preenchido
  - [ ] `supabase/migrations/ledger.json` tem a mesma contagem de arquivos .sql da pasta (gate de migrations verde)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E134 — Mostrar o nome na lista de membros e na Auditoria

- **Rastreio:** DS-B81, AF-14
- **Onda / ordem:** onda 8 · depois de E133 · paralelizável com E135–E138
- **Objetivo de negócio:** acabar com isto: o administrador pode mudar o papel ou remover a pessoa errada.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-B81 (`AUDITORIA.md` §6): Não existe tabela de perfis nem função que devolva nome e e-mail dos membros; falta criar a função e usar o nome nas telas. Evidência: `src/features/organization/pages/OrganizationPage.tsx:279` (`user_id`.slice(0,8)); `src/hooks/use-organization.ts:19-24` (só `user_id` e papel). · AF-14 (`auditoria-front-2026-12-26.md`): Falta o nome da pessoa; entra em DS-B81. Evidência: `src/hooks/use-organization.ts:42`,54 (avisos de erro); `src/features/organization/pages/OrganizationPage.tsx:408` (confirmação cita só o código)
- **Escopo — fazer:**
  1. Usar a função em useOrgMembers; em `OrganizationPage.tsx` trocar o código por nome e e-mail (código só como reserva), inclusive na confirmação de remoção e nos aria-label; em `AuditLogPage.tsx` usar o nome no filtro de pessoa.
- **Escopo — NÃO fazer:** Não incluir o e-mail em exportação ou log.
- **Arquivos/objetos esperados:** `src/hooks/use-organization.ts`, `src/features/organization/pages/OrganizationPage.tsx`, `src/features/audit/pages/AuditLogPage.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'slice(0, 8)' src/features/organization/pages/OrganizationPage.tsx` → no máximo 1 (reserva)
  - [ ] teste de tela mostra nome e e-mail do membro
  - [ ] a confirmação de remoção cita o nome
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-B81, AF-14 → resolvido (E134)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E135 — Uso das funções não derruba a tela e mostra o nome no celular

- **Rastreio:** EX-19, FE-20, EX-20
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E133, E134, E137, E138
- **Objetivo de negócio:** acabar com isto: uma resposta parcial do banco derruba a tela de administração inteira.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-19 (`AUDITORIA-COMPLETA.md` §1.5): Só há guarda para resposta nula; falta normalizar endpoints, compliance e totais antes de usar. Evidência: `src/features/organization/hooks/use-endpoint-telemetry.ts:95`,96,109,110 (.map direto em data.endpoints e data.compliance) · FE-20 (`AUDITORIA.md` §8): Só falta o painel de uso das funções; feito junto com EX-19. Evidência: `src/features/organization/hooks/use-last-hour-overview.ts` (parseOverviewPayload, com teste). · EX-20 (`AUDITORIA-COMPLETA.md` §1.5): Empilhar nome e números em telas estreitas. Evidência: `src/features/organization/components/EndpointTelemetryPanel.tsx:194`,198 (etiqueta antes do nome; bloco de números ainda shrink-0 na mesma linha)
- **Escopo — fazer:**
  1. (EX-19) Em `use-endpoint-telemetry.ts`, trocar o cast por uma função parseEndpointTelemetry (mesmo padrão de parseOverviewPayload em `use-last-hour-overview.ts`) que devolve listas vazias e totais zerados quando faltarem; criar teste ao lado.
  2. (EX-20) Em `EndpointTelemetryPanel.tsx`, trocar a linha para flex-col no celular e sm:flex-row a partir de 640 px, mantendo o nome com truncate e title.
- **Escopo — NÃO fazer:** Não mudar a RPC nem esconder erro real: falha de rede continua mostrando o estado de erro. Não remover nenhuma medida da linha.
- **Arquivos/objetos esperados:** `src/features/organization/hooks/use-endpoint-telemetry.ts`, `src/features/organization/hooks/__tests__/use-endpoint-telemetry.test.ts` (novo), `src/features/organization/components/EndpointTelemetryPanel.tsx`
- **Checklist de conclusão:**
  - [ ] teste `use-endpoint-telemetry.test.ts` cobre {} , listas nulas e totais ausentes sem lançar erro e passa
  - [ ] `grep -c 'as unknown as EndpointTelemetry' src/features/organization/hooks/use-endpoint-telemetry.ts` → 0
  - [ ] em 375 px, com nome de 30 caracteres, o nome aparece com pelo menos 200 px de largura e a página não rola de lado
  - [ ] em 1280 px a linha segue única
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-19, FE-20, EX-20 → resolvido (E135)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E136 — Custo de IA em uma moeda só, e datas e números no formato brasileiro

- **Rastreio:** FE-19, P150-E144
- **Onda / ordem:** onda 8 · depois de E135 · paralelizável com E133, E134, E137, E138
- **Objetivo de negócio:** acabar com isto: dólar mostrado como real faz o gasto parecer cerca de cinco vezes menor.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D35
- **Contexto mínimo:** FE-19 (`AUDITORIA.md` §8): Definir a moeda gravada no banco e mostrar uma só, com o mesmo formato, nas quatro telas. Evidência: `src/features/organization/components/AiUsagePanel.tsx:14`; `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:17` (BRL). · P150-E144 (`PLANO-150.md`): 1 formato dd/MM/yy e percentuais e tempos com toFixed (ponto no lugar da vírgula) em 8 painéis. Evidência: `src/features/organization/components/SnapshotHistoryDialog.tsx:313` e 337 · `MonthlyGrowthPanel.tsx:96` · `CacheHitPanel.tsx:44` · `AiUsagePanel.tsx:112`
- **Escopo — fazer:**
  1. (FE-19) Confirmar em `_shared/ai.ts` e na RPC de cota qual moeda é gravada; criar formatCustoIa em src/lib e usar nas quatro telas, corrigindo o texto 'custo em reais'.
  2. (P150-E144) Trocar por dd/MM/yyyy e formatNumberBr nos painéis de src/features/organization/components (menos o CSV de BrandRecommendationPanel).
- **Escopo — NÃO fazer:** Não alterar valores já gravados no banco. Não mudar o cálculo dos números.
- **Arquivos/objetos esperados:** `src/lib/format-custo-ia.ts` (novo), `src/features/organization/components/AiUsagePanel.tsx`, `src/features/organization/components/EndpointTelemetryPanel.tsx`, `src/features/organization/components/LastHourOverviewPanel.tsx`, `src/features/dashboard/pages/DashboardAnalyticsPage.tsx`, `src/features/organization/components/SnapshotHistoryDialog.tsx`, `src/features/organization/components/MonthlyGrowthPanel.tsx`, `src/features/organization/components/CacheHitPanel.tsx`, `src/features/organization/components/SlowQueriesPanel.tsx`, e mais 3 citados no escopo
- **Checklist de conclusão:**
  - [ ] `grep -rn 'BRL' src/features/organization src/features/dashboard` não traz linha de custo de IA (se aprovado US$)
  - [ ] teste de formatCustoIa passa
  - [ ] o mesmo valor aparece com o mesmo texto nas quatro telas
  - [ ] `rg -on '"dd/MM/yy[" ]' src -g '!**/*.test.*' | wc -l` → 0
  - [ ] `rg -n 'toFixed\((1|2)\)' src/features/organization/components -g '!BrandRecommendationPanel.tsx' -g '!EndpointTelemetryPanel.tsx' -g '!*.test.*' | wc -l` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-19, P150-E144 → resolvido (E136)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E137 — Nota de saúde que considera a lentidão e não pune a guarda de dados

- **Rastreio:** SLO-saude, EXP-nota-saude
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E133–E136
- **Objetivo de negócio:** acabar com isto: sistema lento aparece como saudável.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** SLO-saude (`SLO-admin-maintenance.md`): Usar os nomes da função e testar. Evidência: `src/features/organization/components/HealthDashboardPanel.tsx:122` (`baseline_days`), :197 (items) x (…) · EXP-nota-saude (`_exportar-excluir-2026-12-26.md`): Tirar a retenção da nota e mostrar só como volume guardado. Evidência: `src/features/organization/components/HealthDashboardPanel.tsx:128-152` (registros 'elegíveis' acima de 100 mil = crítico)
- **Escopo — fazer:**
  1. (SLO-saude) Enviar `slo_baseline_days` e ler sources; teste com resposta real de exemplo.
  2. (EXP-nota-saude) Remover o sinal de retenção do cálculo e mostrar 'Registros guardados: N' sem cor; em MaintenancePanel trocar 'rem.' por texto sem sentido de remoção.
- **Escopo — NÃO fazer:** Não mudar o contrato da função. Não religar limpeza.
- **Arquivos/objetos esperados:** `src/features/organization/components/HealthDashboardPanel.tsx`, `src/features/organization/components/__tests__/HealthDashboardPanel.test.tsx` (novo), `src/features/organization/components/MaintenancePanel.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'slo_baseline_days' src/features/organization/components/HealthDashboardPanel.tsx` → 1
  - [ ] teste: fonte acima da meta reduz a nota e aparece como sinal
  - [ ] `grep -c 'elegíveis' src/features/organization/components/HealthDashboardPanel.tsx` → 0
  - [ ] teste com 200 mil registros não muda a nota
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: SLO-saude, EXP-nota-saude → resolvido (E137)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E138 — Tirar os três botões e explicar a limpeza automática

- **Rastreio:** SLO-vacuum
- **Onda / ordem:** onda 8 · depois de E001 · paralelizável com E134–E136, E142
- **Objetivo de negócio:** acabar com isto: o administrador clica e só recebe erro.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D39
- **Contexto mínimo:** SLO-vacuum (`SLO-admin-maintenance.md`): O comando não pode rodar dentro de função; os três botões não têm como funcionar. Evidência: supabase/migrations/20260712212612 (linha 47: EXECUTE de VACUUM dentro de função, que o Postgres proíbe).
- **Escopo — fazer:**
  1. Remover os botões e o hook, deixar 'O banco faz essa limpeza sozinho' e a última data; migration que retira `run_manual_vacuum` e ação correspondente no admin-maintenance.
- **Escopo — NÃO fazer:** Não apagar histórico de manutenção.
- **Arquivos/objetos esperados:** `src/features/organization/components/VacuumHealthPanel.tsx`, `supabase/migrations/<data>.sql` (novo), `supabase/migrations/ledger.json`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `grep -c 'VACUUM' src/features/organization/components/VacuumHealthPanel.tsx` → 0
  - [ ] `grep -rn 'run_manual_vacuum' src supabase/functions/ | wc -l` → 0
  - [ ] `supabase/migrations/ledger.json` tem a mesma contagem de arquivos .sql da pasta (gate de migrations verde)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Publicação da tela confirmada (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: SLO-vacuum → resolvido (E138)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E139 — Traduzir os dez painéis técnicos

- **Rastreio:** DS-A61
- **Onda / ordem:** onda 8 · depois de E138 · paralelizável com E133, E142, E143, E145
- **Objetivo de negócio:** acabar com isto: o dono não entende se há problema nem o que fazer.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-A61 (`AUDITORIA.md` §6): Traduzir rótulos e explicar cada medida em uma frase nos dez painéis técnicos. Evidência: `src/features/organization/components/TableBloatPanel.tsx`; `src/features/organization/components/CacheHitPanel.tsx`.
- **Escopo — fazer:**
  1. Trocar rótulos por português simples e pôr o termo técnico só na dica: Tabelas com espaço desperdiçado, Leitura em memória, Atividade agora, Tabelas com mais gravação, Cópia do banco.
  2. Mesma regra em Limpeza, Saúde do banco, Duração, Meta de tempo e Uso de IA; status warning/critical viram Atenção/Crítico.
- **Escopo — NÃO fazer:** Não alterar as consultas. Não alterar limites nem consultas.
- **Arquivos/objetos esperados:** `src/features/organization/components/TableBloatPanel.tsx`, `src/features/organization/components/CacheHitPanel.tsx`, `src/features/organization/components/LiveActivityPanel.tsx`, `src/features/organization/components/TopWritersPanel.tsx`, `src/features/organization/components/ReplicationStatusPanel.tsx`, `src/features/organization/components/VacuumHealthPanel.tsx`, `src/features/organization/components/DbHealthPanel.tsx`, `src/features/organization/components/MaintenanceDurationPanel.tsx`, `src/features/organization/components/SloBaselinePanel.tsx`, e mais 1 citados no escopo
- **Checklist de conclusão:**
  - [ ] `grep -nE '>(Dead ratio|Seq scans|Idx scans|Heap hit|Wait|Query|Writes|Replay lag|Flush lag|Write lag|Slots)<'` nos cinco arquivos → 0
  - [ ] CI verde (job checks) na PR
  - [ ] `grep -nE '>(Cache hit|Commits|Deadlocks|Rollbacks|Temp files|Baseline|Tokens \(in / out\))<'` nos cinco arquivos → 0
  - [ ] VacuumHealthPanel não mostra {i.status} cru
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-A61 → resolvido (E139)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E140 — Criar a tela Sistema, com resumo em português, e mover os painéis

- **Rastreio:** PR-30
- **Onda / ordem:** onda 8 · depois de E139 · paralelizável com E141–E144
- **Objetivo de negócio:** acabar com isto: tarefa comum (convidar alguém) fica escondida atrás de dezenas de números técnicos.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D38
- **Contexto mínimo:** PR-30 (`PLANO-150.md`, propostas): Separar Pessoas e convites de Sistema. Evidência: `src/features/organization/pages/OrganizationPage.tsx:180-188` (sete blocos técnicos antes de Membros)
- **Escopo — fazer:**
  1. Rota /admin/sistema (carregada sob demanda) com os blocos hoje em OrganizationPage, exceto política de duas etapas; item no menu só para quem passa em `is_any_org_admin`.
  2. No topo, uma linha por assunto (rotinas, banco, filas, IA) com Está bem ou Precisa de atenção e link para o painel.
- **Escopo — NÃO fazer:** Não remover painel nem mudar permissão no banco. Não criar consulta nova ao banco.
- **Arquivos/objetos esperados:** `src/App.tsx`, `src/features/organization/pages/SistemaPage.tsx` (novo), `src/features/organization/pages/OrganizationPage.tsx`, `src/components/AppLayout.tsx`
- **Checklist de conclusão:**
  - [ ] /organization mostra Membros sem rolar em 1280x800
  - [ ] /admin/sistema mostra os painéis para o administrador da plataforma e aviso de acesso para os demais
  - [ ] resumo mostra no máximo 6 linhas, cada uma com texto de situação
  - [ ] teste com uma rotina em falha mostra 'Precisa de atenção'
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-30 → resolvido (E140)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
