# Fechamento — E191–E200

Objetivo: documentos dizem a verdade e todo item da auditoria tem um fim registrado. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E190 --> E191 & E192 & E193 & E194 & E195 & E196 & E197
  E191 --> E198
  E192 --> E198
  E193 --> E198
  E194 --> E198
  E195 --> E198
  E196 --> E198
  E197 --> E198
  E198 --> E199
  E199 --> E200
```

### E191 — Corrigir os relatórios de auditoria que dizem o que não é

- **Rastreio:** FN-2.2, FN-2.3, FN-2.4, FN-2.5, FN-2.7, FN-7-doc, FN-4.2-doc, BK-risco-residual, BK-5.1, SFE-doc
- **Onda / ordem:** fechamento · depois de E190 · paralelizável com E192–E195
- **Objetivo de negócio:** quem ler os relatórios não procura arquivo nem função que não existe.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D52
- **Contexto mínimo:** FN-2.2 (`_auditoria-implementacao-2026-11-28.md`): Trocar os quatro caminhos; as funções existem, só o endereço está errado. · FN-2.7 (`_auditoria-implementacao-2026-11-28.md`): Nenhum código 3D existe. · FN-7-doc (`_auditoria-implementacao-2026-11-28.md`): Item 3: README ainda traz 4 situações de OS (são 7). Item 8: 'concluida' existe no código e no banco. · FN-4.2-doc (`_auditoria-implementacao-2026-11-28.md`): Restaurar o conteúdo. · BK-risco-residual (`BACKEND_AUDIT_REPORT.md`): O acesso já é só do administrador da plataforma; falta corrigir os textos. · SFE-doc (`senior-frontend-audit.md`): O processamento em segundo plano fica em `mesh-warp.ts:322`.
- **Escopo — fazer:**
  1. (FN-2.2) Em `enterprise-audit-report.md`: trocar os quatro caminhos da seção 2; tirar '3D' (linha 36) se a decisão FN-2.7 for corrigir o texto; dizer que o aviso automático de erros depende do Sentry ligado; citar `src/lib/upload-limits.ts`; trocar '100% das mutações' pela lista de tabelas auditadas; atualizar a linha 115 conforme ENT-5-mensal.
  2. (FN-2.7) Trocar '2D/3D' por '2D com curvatura simulada' no relatório.
  3. (FN-7-doc) Acrescentar no topo uma seção 'Correções de 31/12' com os quatro pontos e a referência de código de cada um, sem reescrever o histórico.
  4. (FN-4.2-doc) Recuperar com `git show 0b65a0fd:docs/senior-backend-audit-2026-07.md`, pôr no topo que é histórico de julho de 2026.
  5. (BK-risco-residual) Em `BACKEND_AUDIT_REPORT.md`: registrar a decisão aplicada; §5.1 dizer que o corte automático só existe na fila aposentada; §4.2 passar para 14 funções; retirar 'Retenção agressiva' e 'DROP PARTITION', que contrariam a ordem de não apagar; explicar ou unir as duas contagens do verificador de segurança; datar os números.
  6. (SFE-doc) Corrigir os três pontos e datar as contagens com o comando usado.
- **Escopo — NÃO fazer:** Não mexer em código nesta entrega. Não instalar biblioteca 3D. Não reescrever as conclusões antigas. Não descrever falha de segurança que não esteja já pública.
- **Arquivos/objetos esperados:** `docs/enterprise-audit-report.md`, `docs/pendencias/_auditoria-implementacao-2026-11-28.md`, `docs/senior-backend-audit-2026-07.md`, `docs/audit/BACKEND_AUDIT_REPORT.md`, `docs/senior-frontend-audit.md`
- **Checklist de conclusão:**
  - [ ] `grep -cE 'pdf-generator|use-warp-engine|bg-removal|auto-fit' docs/enterprise-audit-report.md` → 0
  - [ ] todo caminho src/ citado na seção 2 existe (test -f)
  - [ ] `grep -c 'AssetUploadDialog.tsx:36' docs/enterprise-audit-report.md` → 0
  - [ ] `grep -c '3D' docs/enterprise-audit-report.md` → 0
  - [ ] a seção existe e cita 4 pontos, cada um com arquivo:linha
  - [ ] `wc -c docs/senior-backend-audit-2026-07.md` > 11000
  - [ ] `grep -cE 'Retenção agressiva|Nas 15' docs/audit/BACKEND_AUDIT_REPORT.md` → 0
  - [ ] §5.1 cita os-webhook-dispatcher como único uso
  - [ ] `grep -c '\*\*272\*\*' docs/senior-frontend-audit.md` → 0
  - [ ] linha 42 cita `session-storage.ts`
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: todos os IDs do rastreio → resolvido (E191)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E192 — Atualizar o documento mestre de pendências e seus registros

- **Rastreio:** MST-numeros, EXP-63, ORF-doc, PND10-doc
- **Onda / ordem:** fechamento · depois de E190 · paralelizável com E191, E193–E195
- **Objetivo de negócio:** o retrato oficial das pendências volta a ser verdadeiro.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** MST-numeros (`_master.md`): Corrigir 207→246 migrations, PRs abertas (#491 e #492), 15→14 funções, caminhos dos dois arquivos do Bitrix (…) · EXP-63 (`_exportar-excluir-2026-12-26.md`): Corrigir o documento: o botão ficou e a remoção agora arquiva; as nove tabelas já têm arquivamento. · ORF-doc (`_orfaos-2026-12-17.md`): Atualizar para as 16 linhas permitidas de hoje. · PND10-doc (`PND-10-webhooks-erp.md`): Uma versão só: Supply não recebe do Design; chave de IA cadastrada; 'concluida' existe.
- **Escopo — fazer:**
  1. (MST-numeros) Corrigir cada linha citada, pôr no topo a data e o comando que mede cada número, e marcar `_ordem.md` e `_linha-de-base.md` como históricos.
  2. (EXP-63) Acrescentar nota datada: remover membro arquiva; as nove tabelas já arquivam; o que falta é botão de tela (EXP-botao-arquivar).
  3. (ORF-doc) Substituir a tabela pela saída atual do verificador, com o motivo de cada linha.
  4. (PND10-doc) Nota de estado atual no topo e ajuste das quatro linhas.
- **Escopo — NÃO fazer:** Não mexer em código nesta entrega.
- **Arquivos/objetos esperados:** `docs/pendencias/_master.md`, `docs/pendencias/_ordem.md`, `docs/pendencias/_linha-de-base.md`, `docs/pendencias/_exportar-excluir-2026-12-26.md`, `docs/pendencias/_orfaos-2026-12-17.md`, `docs/pendencias/PND-10-webhooks-erp.md`
- **Checklist de conclusão:**
  - [ ] `grep -cE '207 migrations|15 edge' docs/pendencias/_master.md` → 0 fora de trecho marcado como histórico
  - [ ] todo caminho supabase/ e src/ citado existe
  - [ ] o documento cita 20261231235000 e não lista mais 'sem arquivamento'
  - [ ] número de linhas da tabela = número de permitidos do verificador
  - [ ] o estado no topo não diz que o Supply recebe
  - [ ] `grep -c 'no lugar do inexistente' docs/pendencias/PND-10-webhooks-erp.md` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: MST-numeros, EXP-63, ORF-doc, PND10-doc → resolvido (E192)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E193 — Atualizar os documentos das funções e do controle de qualidade

- **Rastreio:** QG-doc, API-doc, SLO-doc, CORS-doc, RV-doc
- **Onda / ordem:** fechamento · depois de E190 · paralelizável com E191, E192, E194, E195
- **Objetivo de negócio:** quem mantém o sistema segue instrução que funciona.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** QG-doc (`QUALITY_GATE.md` e `deploy-supabase.yml`): Descrever o job único, a prévia de migrations e o gate. · API-doc (`docs/API.md`): Diz 12 funções (são 14: faltam eventos-inbox e eventos-despachante); limpeza 'diária' já desagendada. · SLO-doc (`SLO-admin-maintenance.md`): `slo_alerts` não existe (o aviso vai para notifications). · CORS-doc (`CORS_FIX_INSTRUCTIONS.md`): Marcar como histórico. · RV-doc (`REPORT_VALIDATION.md`): Atualizar versão, situação do banco e a referência ao `AGENTS.md`.
- **Escopo — fazer:**
  1. (QG-doc) Listar os jobs e as 10 verificações com o nome exato do `ci.yml`, o que cada uma barra e como rodar localmente.
  2. (API-doc) Reescrever a tabela com as 14 funções, quem chama, autenticação, códigos de erro (inclusive 422) e situação (viva, inerte, aposentada).
  3. (SLO-doc) Trocar os cinco pontos pelos nomes reais, citando a migration ou linha de cada um.
  4. (CORS-doc) Trocar o conteúdo por três linhas: resolvido, onde está a regra (`supabase/functions/_shared/cors.ts`) e como publicar (deploy automático).
  5. (RV-doc) Trocar 0.22.0 por 0.23.0, remover a pendência de alinhar o banco e dizer que cleanup-expired-data não é mais agendada.
- **Escopo — NÃO fazer:** Não mexer em código nesta entrega.
- **Arquivos/objetos esperados:** `docs/ci/QUALITY_GATE.md`, `docs/API.md`, `docs/SLO-admin-maintenance.md`, `CORS_FIX_INSTRUCTIONS.md`, `supabase/functions/REPORT_VALIDATION.md`
- **Checklist de conclusão:**
  - [ ] `grep -cE 'jobs paralelos|6 acima|sempre termina' docs/ci/QUALITY_GATE.md` → 0
  - [ ] todo job do `ci.yml` aparece no documento
  - [ ] cada pasta de supabase/functions/ com `index.ts` aparece 1 vez na tabela
  - [ ] `grep -cE '12 funcoes|banco externo' docs/API.md` → 0
  - [ ] `grep -cE 'slo_alerts|check-slo-regressions-hourly|elapsed_ms' docs/SLO-admin-maintenance.md` → 0
  - [ ] `grep -c 'Aguardando deploy' CORS_FIX_INSTRUCTIONS.md` → 0
  - [ ] `grep -c '0.22.0' supabase/functions/REPORT_VALIDATION.md` → 0 fora de histórico datado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: QG-doc, API-doc, SLO-doc, CORS-doc, RV-doc → resolvido (E193)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E194 — Atualizar o README e a página Documentação do sistema

- **Rastreio:** README-doc, README-pdf, ARQ-doc
- **Onda / ordem:** fechamento · depois de E190 · paralelizável com E191–E193, E195
- **Objetivo de negócio:** a página Documentação e o README descrevem o sistema que existe.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** README-doc (`README.md`): Vite 8 (não 5); 14 funções; 246 migrations; 7 situações da OS; porta 8080. · README-pdf (`README.md`): Apontar para o anexo gerado ou tirar o PDF parado. · ARQ-doc (`ARCHITECTURE.md`): Atualização por canais ao vivo (não há); 3 papéis (são 5: supabase/migrations/20260421115646).
- **Escopo — fazer:**
  1. (README-doc) Corrigir os dez pontos e trocar contagens que mudam toda semana pelo comando que mede.
  2. (README-pdf) Trocar o link por instrução de baixar o anexo do último run da main e marcar o PDF do repositório como histórico.
  3. (ARQ-doc) Reescrever as seções citadas a partir do código e conferir o texto em /docs.
- **Escopo — NÃO fazer:** Não mexer em código nesta entrega. Não versionar PDF a cada run. Não publicar detalhe de segurança que os documentos públicos ainda não trazem.
- **Arquivos/objetos esperados:** `README.md`, `ARCHITECTURE.md`
- **Checklist de conclusão:**
  - [ ] `grep -cE 'Vite-5|Vite 5|207|917|ERP_WEBHOOK|localhost:5173|não versionado' README.md` → 0
  - [ ] as 7 situações da OS aparecem na ordem de STATUS_TRANSITIONS
  - [ ] README não aponta `docs/audit_report.pdf` como atual
  - [ ] `grep -cE 'canais por organização|ERP_WEBHOOK_SECRET|Tabelas aceitas' ARCHITECTURE.md` → 0
  - [ ] papéis citados = valores do enum `app_role`
  - [ ] as funções citadas = pastas de supabase/functions/
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: README-doc, README-pdf, ARQ-doc → resolvido (E194)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E195 — Atualizar as decisões registradas e a lista de funções

- **Rastreio:** ADR-docs, FEAT-doc
- **Onda / ordem:** fechamento · depois de E190 · paralelizável com E191–E194
- **Objetivo de negócio:** ninguém promete função que não existe nem repete decisão já mudada.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** ADR-docs (`docs/adr/`): Acrescentar nota de atualização em cada uma; a 0005 contraria a ordem de guardar para sempre. · FEAT-doc (`FEATURES.md`): Lixeira não exclui de vez; não há cadastro aberto; leitura de imagem usa DeepSeek; atualização é a cada 10 s.
- **Escopo — fazer:**
  1. (ADR-docs) Incluir em cada ADR a seção 'Estado em 31/12/2026': 0001 intervalos reais; 0002 regra atual; 0005 colunas `old_values`/new_values e guarda permanente; 0007 quais funções devolvem o rastreio; 0009 funções que existem hoje.
  2. (FEAT-doc) Corrigir as cinco linhas e incluir as três rotas.
- **Escopo — NÃO fazer:** Não apagar a decisão original. Não mexer em código nesta entrega.
- **Arquivos/objetos esperados:** `docs/adr/0001-polling-vs-realtime.md`, `docs/adr/0002-rls-multitenant.md`, `docs/adr/0005-audit-strategy.md`, `docs/adr/0007-standardized-logging.md`, `docs/adr/0009-security-definer-privilege-model.md`, `docs/FEATURES.md`
- **Checklist de conclusão:**
  - [ ] `grep -l 'Estado em 31/12/2026' docs/adr/*.md | wc -l` → 5
  - [ ] `grep -cE 'purgeMany|Lovable AI|signup' docs/FEATURES.md` → 0
  - [ ] toda rota de `src/App.tsx` aparece na lista
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: ADR-docs, FEAT-doc → resolvido (E195)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E196 — Refazer o quadro de prontidão

- **Rastreio:** PRD-doc
- **Onda / ordem:** fechamento · depois de E190 · paralelizável com E197
- **Objetivo de negócio:** o dono vê o que está pronto na versão atual.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** PRD-doc (`prod-readiness.md`): Refazer a medição: 14 funções, 27 arquivos de teste, migrations 246, contradição sobre minutos de Actions (…)
- **Escopo — fazer:**
  1. (PRD-doc) Medir de novo cada linha na main atual, com data, commit e comando; linha sem prova vira 'não verificado'.
- **Escopo — NÃO fazer:** Não marcar OK por memória.
- **Arquivos/objetos esperados:** `docs/prod-readiness.md`
- **Checklist de conclusão:**
  - [ ] o topo cita o commit medido
  - [ ] nenhuma linha OK sem comando ou link
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: PRD-doc → resolvido (E196)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E197 — Corrigir nos planos de design o que está marcado como feito e não estava

- **Rastreio:** DS-A61, DS-A63, DS-B98, DS-C56, DS-C62, DS-C63, DS-I34, DS-I45, DS-I50, DS-I51, DS-I54, DS-I66, DS-I93, DS-I94, DS-K106, DS-K86, DS-K87, DS-K97, DS-K99, DS-M22, DS-T28, DS-T7, EX-05, EX-08, EX-16, EX-18, EX-19, EX-24, P150-E016, P150-E024, P150-E027, P150-E040, P150-E041, P150-E045, P150-E050, P150-E054, P150-E055, P150-E056, P150-E058, P150-E059, P150-E060, P150-E063, P150-E064, P150-E068, P150-E072, P150-E073, P150-E085, P150-E087, P150-E097, P150-E111, P150-E112, P150-E113, P150-E115, P150-E118, P150-E121, P150-E123, P150-E124, P150-E129, P150-E130, P150-E131, P150-E132, P150-E133, P150-E138, P150-E139, P150-E141, P150-E143, P150-E144, P150-E146
- **Onda / ordem:** fechamento · depois de E190 · paralelizável com E196
- **Objetivo de negócio:** o próximo agente não acredita em item que nunca foi entregue.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** a revalidação de 31/12 achou itens com `[x]` no `PLANO-150.md` ou corrigido no `E492-LISTA.md` que o código não confirma.
- **Escopo — fazer:**
  1. Em cada linha dos IDs do rastreio, trocar a marca pelo estado real e citar a etapa deste plano que fechou o item.
- **Escopo — NÃO fazer:** não reabrir o PLANO-150 nem mudar o texto das etapas dele.
- **Arquivos/objetos esperados:** `docs/auditoria-design/PLANO-150.md`, `docs/auditoria-design/E492-LISTA.md`
- **Checklist de conclusão:**
  - [ ] Cada ID do rastreio tem, no documento de origem, a etapa `Exxx` deste plano ao lado
  - [ ] `npx prettier --check docs` → 0 arquivos fora do padrão
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E198 — Reconciliar o inventário item por item

- **Rastreio:** os 251 IDs em aberto da matriz
- **Onda / ordem:** fechamento · depois de E191–E197 · paralelizável com nenhuma
- **Objetivo de negócio:** nenhum item fica sem destino.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** os 251 IDs da matriz de rastreabilidade.
- **Escopo — fazer:**
  1. Para cada ID, preencher o fim: resolvido (Exxx), bloqueado (Dxx) ou descartado com motivo.
  2. Conferir que o CSV e a matriz dizem a mesma coisa.
- **Escopo — NÃO fazer:** não fechar item sem evidência anexada na etapa.
- **Arquivos/objetos esperados:** `docs/plano-execucao-2026-12-25/MATRIZ_RASTREABILIDADE.md` (novo), `docs/plano-execucao-2026-12-25/plano_200_etapas.csv` (novo)
- **Checklist de conclusão:**
  - [ ] Matriz com 251 linhas e nenhuma sem destino
  - [ ] Toda etapa do CSV com status final e data
  - [ ] CI verde e PR mergeada na `main`
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E199 — Refazer a auditoria só dos itens tocados

- **Rastreio:** os 251 IDs em aberto da matriz
- **Onda / ordem:** fechamento · depois de E198 · paralelizável com nenhuma
- **Objetivo de negócio:** o que foi dado como resolvido está mesmo resolvido.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** mesmo método deste plano: ler o código e a produção, não a marca de feito. A rodada de 31/12 achou dezenas de itens marcados como feitos e não feitos.
- **Escopo — fazer:**
  1. Um agente que não executou a etapa roda de novo as checagens dos IDs marcados resolvido.
  2. O que falhar volta para a etapa de origem com a saída do comando.
- **Escopo — NÃO fazer:** não auditar área que o plano não tocou.
- **Arquivos/objetos esperados:** só o registro neste plano
- **Checklist de conclusão:**
  - [ ] Resultado por ID (confirmado ou reaberto) com comando e saída
  - [ ] Zero ID reaberto sem etapa responsável
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou fechar o item)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E200 — Entregar ao dono a conta final do plano

- **Rastreio:** os 251 IDs em aberto da matriz
- **Onda / ordem:** fechamento · depois de E199 · paralelizável com nenhuma
- **Objetivo de negócio:** o dono sabe o que mudou, o que falta e o que depende dele.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** números saem do CSV e da matriz, já reconciliados.
- **Escopo — fazer:**
  1. Escrever o relatório final em linguagem de negócio, com até 20 linhas: resolvidos, bloqueados por decisão, descartados e o que vigiar.
- **Escopo — NÃO fazer:** não listar arquivo nem termo técnico no corpo do relatório.
- **Arquivos/objetos esperados:** `docs/plano-execucao-2026-12-25/RELATORIO_FINAL.md` (novo)
- **Checklist de conclusão:**
  - [ ] Soma de resolvidos, bloqueados e descartados igual ao total da matriz
  - [ ] Decisões ainda sem resposta listadas com as etapas que seguram
  - [ ] CI verde e PR mergeada na `main`
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
