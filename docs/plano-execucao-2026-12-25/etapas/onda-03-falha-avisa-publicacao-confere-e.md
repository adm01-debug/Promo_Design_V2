# Onda 3: Falha avisa, publicação confere e chaves trocadas — E040–E056

Objetivo: erro em produção avisa alguém, publicação sai na ordem certa e as chaves expostas deixam de valer. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E040 & E041 & E043 & E044 & E048 & E049 & E051 & E052 & E053 & E054 & E055
  E014 --> E050
  E041 --> E042
  E044 --> E045
  E045 --> E046
  E046 --> E047
  E048 --> E050
  subgraph fim [todas as etapas da onda]
    E056
  end
```

### E040 — Ligar o aviso de erros em produção

- **Rastreio:** FN-2.9
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E041–E044
- **Objetivo de negócio:** acabar com isto: falhas em produção só são descobertas quando alguém reclama.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FN-2.9 (`_auditoria-implementacao-2026-11-28.md`): Cadastrar o endereço do projeto Sentry na Vercel, republicar e provar com um erro de teste. Evidência: `src/main.tsx:11` (só liga com VITE_SENTRY_DSN); `vercel.json` já libera o endereço do Sentry.
- **Escopo — fazer:**
  1. Cadastrar VITE_SENTRY_DSN no projeto da Vercel (Production), republicar, provocar um erro controlado e conferir a chegada no Sentry sem dado pessoal.
- **Escopo — NÃO fazer:** Não gravar o endereço no repositório nem ligar gravação de tela.
- **Arquivos/objetos esperados:** `docs/prod-readiness.md`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] o evento de teste aparece no Sentry em até 5 minutos
  - [ ] o evento não traz e-mail nem corpo de formulário (regras de src/lib/sentryPrivacidade)
  - [ ] `docs/prod-readiness.md` registra data e versão
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FN-2.9 → resolvido (E040)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E041 — Pôr prazo em todos os jobs do CI e do deploy

- **Rastreio:** EX-16
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E040, E043–E045
- **Objetivo de negócio:** acabar com isto: uma instalação travada segura a fila e gasta minutos de Actions até o limite de 6 horas.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-16 (`AUDITORIA-COMPLETA.md` §1.5): Nenhum job do `ci.yml` nem do `deploy-supabase.yml` tem timeout-minutes; a instalação do TeX Live no PDF de auditoria pode travar sem limite. Evidência: `.github/workflows/ci.yml:51`,195,263,288,322,340 (runs-on sem timeout-minutes; grep = 0); `deploy-supabase.yml` também sem prazo.
- **Escopo — fazer:**
  1. Em `.github/workflows/ci.yml` e `deploy-supabase.yml`, incluir timeout-minutes em cada job (checks 30, migrations-preview 20, e2e 30, carga 10, PDF 15, quality-gate 5, deploy 20) e prefixar a instalação do TeX Live com `timeout 600`. Corrigir a linha do EX-16 em `docs/auditoria-design/E492-LISTA.md`.
- **Escopo — NÃO fazer:** Não remover nem tornar opcional nenhum gate.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`, `.github/workflows/deploy-supabase.yml`, `docs/auditoria-design/E492-LISTA.md`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `grep -c 'timeout-minutes' .github/workflows/ci.yml` é igual a `grep -c 'runs-on:' .github/workflows/ci.yml`
  - [ ] o mesmo vale para `deploy-supabase.yml`
  - [ ] CI da PR termina verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com a mudança ativa (link)
  - [ ] Inventário atualizado: EX-16 → resolvido (E041)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR do workflow · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E042 — Ordenar a publicação e conferir todas as funções

- **Rastreio:** QG-deploy
- **Onda / ordem:** onda 3 · depois de E041 · paralelizável com E040, E043–E045
- **Objetivo de negócio:** acabar com isto: função nova pode ir ao ar antes da coluna de que precisa, sem ninguém notar.
- **Tipo:** ci · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** QG-deploy (`QUALITY_GATE.md` e `deploy-supabase.yml`): Publicar as funções depois das migrations e conferir as 14. Evidência: `.github/workflows/deploy-supabase.yml:121` (cinco funções); jobs functions e migrations dependem só de guard
- **Escopo — fazer:**
  1. Fazer functions depender de migrations; no teste de saúde, percorrer todas as pastas de supabase/functions/ com `index.ts`; retirar resíduo do migrate-helper e o comentário '156 migrations'.
- **Escopo — NÃO fazer:** Não enviar dado real no teste de saúde.
- **Arquivos/objetos esperados:** `.github/workflows/deploy-supabase.yml`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] job functions tem needs com migrations
  - [ ] log do deploy mostra 14 funções conferidas
  - [ ] `grep -cE 'migrate-helper|156 migrations' .github/workflows/deploy-supabase.yml` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Run na `main` com a mudança ativa (link)
  - [ ] Inventário atualizado: QG-deploy → resolvido (E042)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR do workflow · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E043 — Conferir em produção o endereço liberado e o administrador da plataforma

- **Rastreio:** CORS-dominio, BK-plataforma-prod
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E040–E042, E044
- **Objetivo de negócio:** ter certeza de que o endereço usado pela equipe e o acesso de administrador funcionam.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** CORS-dominio (`CORS_FIX_INSTRUCTIONS.md`): Conferir no endereço real de produção. Evidência: `supabase/functions/_shared/cors.ts` (lista de endereços liberados) · BK-plataforma-prod (`BACKEND_AUDIT_REPORT.md`): Consultar a tabela plataforma em produção. Evidência: supabase/migrations/20261231140000 (só preenche a tabela plataforma se havia exatamente 1 organização)
- **Escopo — fazer:**
  1. (CORS-dominio) Abrir o endereço que a equipe usa, chamar uma ação de IA e outra de aprovação e olhar o console.
  2. (BK-plataforma-prod) Rodar consulta só de leitura em plataforma e organizations e abrir a tela de manutenção com o dono.
- **Escopo — NÃO fazer:** Não liberar todos os endereços. Não inserir linha sem o sim do dono.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/cors.ts`, `docs/pendencias/_master.md`
- **Checklist de conclusão:**
  - [ ] nenhuma mensagem de CORS no console
  - [ ] resposta traz access-control-allow-origin igual ao endereço usado
  - [ ] plataforma tem exatamente 1 linha
  - [ ] tela de manutenção carrega para o dono e nega a um membro comum
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou fechar o item)
  - [ ] Inventário atualizado: CORS-dominio, BK-plataforma-prod → resolvido (E043)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E044 — Fazer as funções do kit aceitarem a chave nova

- **Rastreio:** FN-6-service_role
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E040–E043
- **Objetivo de negócio:** a troca da chave não derruba o envio de eventos.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FN-6-`service_role` (`_auditoria-implementacao-2026-11-28.md`): PR #411 já preparou as funções próprias. Falta o kit aceitar a chave nova, trocar a chave e o token de acesso, provar e fechar a issue. Evidência: issue #264 aberta (conferida); `docs/pendencias/_master.md:169`.
- **Escopo — fazer:**
  1. Lançar versão do kit promo-tarefas em que eventos-inbox e eventos-despachante leem SUPABASE_SECRET_KEY antes da antiga; trazer pelo vendor-sync e atualizar o lock.
- **Escopo — NÃO fazer:** Não editar a cópia à mão.
- **Arquivos/objetos esperados:** `supabase/functions/eventos-inbox/index.ts`, `supabase/functions/eventos-despachante/index.ts`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `grep -l SUPABASE_SECRET_KEY supabase/functions/eventos-*/index.ts | wc -l` → 2
  - [ ] gate `promo_tarefas` verde
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E045 — Trocar a chave mestra com o sistema no ar

- **Rastreio:** FN-6-service_role
- **Onda / ordem:** onda 3 · depois de E044 · paralelizável com E041, E042, E048, E049
- **Objetivo de negócio:** acabar com isto: enquanto não trocar, a pendência de segurança pública segue aberta.
- **Tipo:** segredo · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FN-6-`service_role` (`_auditoria-implementacao-2026-11-28.md`): PR #411 já preparou as funções próprias. Falta o kit aceitar a chave nova, trocar a chave e o token de acesso, provar e fechar a issue. Evidência: issue #264 aberta (conferida); `docs/pendencias/_master.md:169`.
- **Escopo — fazer:**
  1. Criar a chave nova, gravar nos segredos das funções e no Vault usado pelos agendamentos, provar, e só então desligar a antiga.
- **Escopo — NÃO fazer:** Não escrever chave em arquivo, PR, issue ou conversa. Só com o sim do dono.
- **Arquivos/objetos esperados:** `docs/pendencias/_master.md`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] 14 funções respondem ao teste de saúde com a chave nova
  - [ ] agendamentos rodam por 1 hora sem erro 401
  - [ ] chamada com a chave antiga devolve 401
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** leitura antes e depois, sem o valor · **Rollback:** manter a chave anterior válida até provar a nova · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E046 — Trocar o token de acesso do deploy e fechar a issue

- **Rastreio:** FN-6-service_role
- **Onda / ordem:** onda 3 · depois de E045 · paralelizável com E049–E052
- **Objetivo de negócio:** acabar com isto: enquanto não trocar, a pendência de segurança pública segue aberta.
- **Tipo:** segredo · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FN-6-`service_role` (`_auditoria-implementacao-2026-11-28.md`): PR #411 já preparou as funções próprias. Falta o kit aceitar a chave nova, trocar a chave e o token de acesso, provar e fechar a issue. Evidência: issue #264 aberta (conferida); `docs/pendencias/_master.md:169`.
- **Escopo — fazer:**
  1. Gerar token novo, atualizar o segredo no GitHub, revogar o antigo, rodar um deploy e fechar a #264.
- **Escopo — NÃO fazer:** Não colar o token em comentário.
- **Arquivos/objetos esperados:** `docs/prod-readiness.md`, `docs/pendencias/_master.md`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `deploy-supabase.yml` conclui verde após a troca
  - [ ] issue #264 fechada com data
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FN-6-`service_role` → resolvido (E046)
- **Evidência a anexar:** leitura antes e depois, sem o valor · **Rollback:** manter a chave anterior válida até provar a nova · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E047 — Criar o roteiro trimestral

- **Rastreio:** ENT-trimestral
- **Onda / ordem:** onda 3 · depois de E046 · paralelizável com E048–E051
- **Objetivo de negócio:** acabar com isto: controle prometido e não feito.
- **Tipo:** docs · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D46
- **Contexto mínimo:** ENT-trimestral (`enterprise-audit-report.md`): Definir responsável e data; a primeira troca é a da issue #264. Evidência: `docs/enterprise-audit-report.md:116` (caixa vazia)
- **Escopo — fazer:**
  1. Roteiro de uma página com as chaves a trocar (só nomes), a revisão de membros e a data da próxima.
- **Escopo — NÃO fazer:** Não escrever valor de chave.
- **Arquivos/objetos esperados:** `docs/enterprise-audit-report.md`, `docs/roteiro-trimestral.md` (novo)
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] roteiro lista nomes de segredo sem nenhum valor
  - [ ] próxima data definida
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: ENT-trimestral → resolvido (E047)
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E048 — Conferir a conta de teste de produção

- **Rastreio:** PRD-17
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E045, E047, E049, E051
- **Objetivo de negócio:** acabar com isto: acesso sem dono conhecido.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D45
- **Contexto mínimo:** PRD-17 (`prod-readiness.md`): Conferir se existe, que papel tem e se ainda é necessária. Evidência: `docs/prod-readiness.md:67`
- **Escopo — fazer:**
  1. Consultar situação e papel; aplicar a decisão (desativar ou rebaixar).
- **Escopo — NÃO fazer:** Não apagar a conta nem escrever o e-mail no repositório.
- **Arquivos/objetos esperados:** `docs/prod-readiness.md`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] existe no máximo 1 conta de teste ativa, com papel registrado
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PRD-17 → resolvido (E048)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E049 — Testar e decidir a entrada com Google e Apple

- **Rastreio:** FEAT-login-social
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E045–E048
- **Objetivo de negócio:** acabar com isto: botão de entrada que dá erro logo na primeira tela.
- **Tipo:** front · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D44
- **Contexto mínimo:** FEAT-login-social (`FEATURES.md`): Testar no endereço de produção. Evidência: `src/pages/Auth.tsx:337`,369 (lovable.auth.signInWithOAuth)
- **Escopo — fazer:**
  1. Clicar nos dois botões no endereço de produção; se falhar, retirar os botões e a dependência.
- **Escopo — NÃO fazer:** Não abrir cadastro a qualquer conta Google.
- **Arquivos/objetos esperados:** `src/pages/Auth.tsx`, `src/integrations/lovable/index.ts`, `package.json`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] resultado de cada botão registrado na PR
  - [ ] se retirado, `grep -c 'signInWithOAuth' src/pages/Auth.tsx` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FEAT-login-social → resolvido (E049)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E050 — Provar OS e verificação em duas etapas com um segundo usuário

- **Rastreio:** GAR-E085, GAR-E086
- **Onda / ordem:** onda 3 · depois de E014, E048 · paralelizável com E046, E047, E051, E052
- **Objetivo de negócio:** acabar com isto: permissões entre pessoas nunca foram provadas na prática.
- **Tipo:** verificação · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D45
- **Contexto mínimo:** GAR-E085 (`garimpo/INVENTARIO.md`): Precisa de uma conta de teste fornecida pelo dono. Evidência: `docs/garimpo/INVENTARIO.md` (E085 e E086 do garimpo; não são as etapas de mesmo número do PLANO-150) · GAR-E086 (`garimpo/INVENTARIO.md`): Feito no passo de GAR-E085. Evidência: `docs/garimpo/INVENTARIO.md` (E086 do garimpo)
- **Escopo — fazer:**
  1. Com as duas contas: criar OS com uma, aprovar com a outra, tentar editar ao mesmo tempo, ativar duas etapas e entrar.
- **Escopo — NÃO fazer:** Não usar dado de cliente real.
- **Arquivos/objetos esperados:** `docs/garimpo/INVENTARIO.md`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] aprovação por outra pessoa registrada na linha do tempo
  - [ ] edição simultânea avisa conflito
  - [ ] entrada exige o código
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou fechar o item)
  - [ ] Inventário atualizado: GAR-E085, GAR-E086 → resolvido (E050)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E051 — Devolver o número de rastreio nas três funções

- **Rastreio:** FN-4.1-requestid
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E046–E048, E050
- **Objetivo de negócio:** acabar com isto: achar a causa de um erro relatado leva mais tempo.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FN-4.1-requestid (`_auditoria-implementacao-2026-11-28.md`): Três funções próprias não devolvem x-request-id e a tela só o envia em mockup-ai e asset-ocr. Evidência: `supabase/functions/admin-maintenance/index.ts:109` (gera, mas não devolve nem aproveita o recebido).
- **Escopo — fazer:**
  1. Usar o mesmo auxiliar de _shared das demais: aceitar o x-request-id recebido, registrar e devolver no cabeçalho, inclusive em erro.
- **Escopo — NÃO fazer:** Não editar as cópias do kit (eventos-inbox e eventos-despachante).
- **Arquivos/objetos esperados:** `supabase/functions/admin-maintenance/index.ts`, `supabase/functions/brand-guidelines-infer/index.ts`, `supabase/functions/cleanup-expired-data/index.ts`, `supabase/functions/consistency_test.ts`
- **Checklist de conclusão:**
  - [ ] teste de consistência falha se uma função própria responder sem x-request-id e passa hoje
  - [ ] resposta 4xx também traz o cabeçalho
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FN-4.1-requestid → resolvido (E051)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E052 — Atualizar o mapa do banco e conferir o formato das respostas administrativas

- **Rastreio:** MST-tipos, BK-4.4
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E046, E050, E053, E054
- **Objetivo de negócio:** acabar com isto: erro de nome de coluna passa sem aviso.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** MST-tipos (`_master.md`): Regenerar os tipos e tirar os contornos. Evidência: `src/integrations/supabase/types.ts` sem `evento_destinos`, plataforma e `arquivado_em`; `docs/pendencias/_master.md:378` afirma 1:1 · BK-4.4 (`BACKEND_AUDIT_REPORT.md`): Validar as respostas das consultas administrativas, onde já houve tela quebrada. Evidência: 54 ocorrências de `as unknown as` em src; o lado do servidor está coberto por `supabase/functions/contratos_inventario_test.ts`
- **Escopo — fazer:**
  1. (MST-tipos) Regenerar `types.ts` a partir das migrations aplicadas em banco vazio e trocar os casts que existiam só por falta de tipo (ex.: `eh_teste` em `use-service-orders.ts:142`).
  2. (BK-4.4) Criar um auxiliar único que valida listas e números e usar nos hooks de src/features/organization/hooks que ainda fazem cast, com teste de resposta vazia.
- **Escopo — NÃO fazer:** Não editar o arquivo à mão. Não trocar as 54 de uma vez; só organização.
- **Arquivos/objetos esperados:** `src/integrations/supabase/types.ts`, `src/features/service-orders/hooks/use-service-orders.ts`, `src/features/organization/hooks/` (⚠️ confirmar o arquivo)
- **Checklist de conclusão:**
  - [ ] `grep -cE 'evento_destinos|plataforma|arquivado_em' src/integrations/supabase/types.ts` ≥ 3
  - [ ] typecheck verde
  - [ ] `grep -rn 'as unknown as' src/features/organization/hooks | wc -l` cai para 0
  - [ ] testes com {} e null passam em cada hook alterado
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: MST-tipos, BK-4.4 → resolvido (E052)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E053 — Teste de redefinir senha confere o comportamento certo e não oscila

- **Rastreio:** EX-24
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E052, E054, E055
- **Objetivo de negócio:** acabar com isto: verificação vermelha sem defeito atrasa a entrega de correções.
- **Tipo:** teste · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-24 (`AUDITORIA-COMPLETA.md` §1.5): O teste abre /reset-password sem link e espera continuar no endereço, mas a tela manda para /auth logo ao montar: passa ou falha conforme a velocidade. O E492 dá como corrigido, porém nem o teste nem a tela mudaram nesse ponto. Evidência: `e2e/navigation.spec.ts:9-12` · `src/pages/ResetPassword.tsx:21-29`
- **Escopo — fazer:**
  1. Em `e2e/navigation.spec.ts`, trocar por dois casos: sem link → espera /auth e o aviso 'Link inválido ou vencido'; com #type=recovery → espera o título Redefinir senha e o endereço /reset-password.
- **Escopo — NÃO fazer:** Não pôr espera fixa (waitForTimeout) nem mudar a tela para o teste passar.
- **Arquivos/objetos esperados:** `e2e/navigation.spec.ts`
- **Checklist de conclusão:**
  - [ ] `npx playwright test e2e/navigation.spec.ts --repeat-each=10` → 0 falhas
  - [ ] `grep -c 'type=recovery' e2e/navigation.spec.ts` → 1 ou mais
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Inventário atualizado: EX-24 → resolvido (E053)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E054 — Aplicar a decisão sobre senha vazada: ligar a proteção ou exigir duas etapas

- **Rastreio:** FN-4.1-HIBP
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E052, E053, E055
- **Objetivo de negócio:** acabar com isto: conta com senha vazada é mais fácil de invadir.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D43
- **Contexto mínimo:** FN-4.1-HIBP (`_auditoria-implementacao-2026-11-28.md`): Ligar a proteção depende do plano Pro. Evidência: `docs/audit/BACKEND_AUDIT_REPORT.md` §2.4; `README.md:236` (Manual); recurso exige plano pago do Supabase
- **Escopo — fazer:**
  1. Com o plano Pro ativo, ligar em Auth e atualizar os documentos.
- **Escopo — NÃO fazer:** Não assinar plano sem o sim do dono.
- **Arquivos/objetos esperados:** `README.md`, `docs/audit/BACKEND_AUDIT_REPORT.md`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] trocar a senha por uma conhecida como vazada é recusado
  - [ ] README e BACKEND_AUDIT dizem ligado
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FN-4.1-HIBP → resolvido (E054)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E055 — Fechar o repositório sem parar a publicação

- **Rastreio:** EX-12
- **Onda / ordem:** onda 3 · depois de E001 · paralelizável com E053, E054
- **Objetivo de negócio:** acabar com isto: concorrente ou curioso lê regras internas, estrutura do banco e falhas listadas nos relatórios.
- **Tipo:** config · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim
- **Decisão pendente:** D42
- **Contexto mínimo:** EX-12 (`AUDITORIA-COMPLETA.md` §1.5): O `AGENTS.md` já diz a verdade (público). Falta só a decisão do dono sobre a visibilidade e, se for fechar, a troca com conferência de CI e publicação. Evidência: `AGENTS.md:25`
- **Escopo — fazer:**
  1. Com o sim do dono: medir os minutos de Actions dos últimos 30 dias e o plano da conta; mudar a visibilidade para privada; conferir se a Vercel e o CI seguem ligados; trocar `AGENTS.md:25` para privado.
- **Escopo — NÃO fazer:** Não mudar a visibilidade sem a resposta do dono; não apagar histórico nem relatórios.
- **Arquivos/objetos esperados:** `AGENTS.md`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] `gh api repos/adm01-debug/Promo_Design_V2 --jq .private` → true
  - [ ] O próximo push na main gera um deploy READY na Vercel e um CI concluído com success
  - [ ] `grep -c 'Visibilidade:\*\* privado' AGENTS.md` → 1
  - [ ] Mudança aplicada e lida de volta, com data
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: EX-12 → resolvido (E055)
- **Evidência a anexar:** leitura antes e depois, com data · **Rollback:** voltar ao valor anterior registrado · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E056 — Verificar a onda 3 em produção

- **Rastreio:** IDs de E040–E055
- **Onda / ordem:** onda 3 · depois de E040–E055 · paralelizável com nenhuma
- **Objetivo de negócio:** erro em produção avisa alguém, publicação sai na ordem certa e as chaves expostas deixam de valer.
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
  - [ ] E040–E055: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
