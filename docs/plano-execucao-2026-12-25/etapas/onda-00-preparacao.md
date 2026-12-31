# Preparação — E001–E005

Objetivo: saber o que mudou, ter os acessos certos e as respostas do dono antes de mexer. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E002 & E003 & E005
  E003 --> E004
```

### E001 — Conferir o que mudou desde este plano

- **Rastreio:** FE-22, EX-08, FE-08
- **Onda / ordem:** preparação · depois de nenhuma · paralelizável com nenhuma
- **Objetivo de negócio:** ninguém refaz o que já foi feito nem mexe em arquivo de outra entrega.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** o plano foi conferido na `820f1d8a` (30/12). Estavam abertas a PR 491 (imagem do mockup na OS; toca `MockupNew.tsx`, `MockupRightPanel.tsx` e `export-service.ts`) e a PR 492 (acentos).
- **Escopo — fazer:**
  1. Listar os commits de `820f1d8a` até a `main` atual e marcar 🔄 na matriz os IDs cujo arquivo mudou.
  2. Listar as PRs abertas e anotar quais arquivos deste plano elas tocam (FE-08 e FE-22 dividem arquivos com a PR 491).
- **Escopo — NÃO fazer:** não corrigir nada nesta etapa.
- **Arquivos/objetos esperados:** só o registro neste plano
- **Checklist de conclusão:**
  - [ ] `git log --oneline 820f1d8a..origin/main` colado no registro
  - [ ] Lista de PRs abertas com data registrada
  - [ ] Todo ID com arquivo alterado marcado 🔄 na matriz
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou bloquear a etapa afetada)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E002 — Registrar a linha de base dos testes

- **Rastreio:** EX-24, EX-16, QG-doc
- **Onda / ordem:** preparação · depois de E001 · paralelizável com nenhuma
- **Objetivo de negócio:** erro antigo não é confundido com erro de uma etapa.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** EX-24: um teste de tela oscila. EX-16: os jobs do CI não têm prazo.
- **Escopo — fazer:**
  1. Rodar typecheck, lint, prettier, vitest e build na `main` e anotar o resultado e a duração.
  2. Anotar o último CI da `main` e o que nele já falha ou oscila.
- **Escopo — NÃO fazer:** não corrigir falha encontrada; ela tem etapa própria ou vai para Achados fora de escopo.
- **Arquivos/objetos esperados:** `.github/workflows/ci.yml`, `package.json`
- **Checklist de conclusão:**
  - [ ] `npm run build` e `npx vitest run` com saída e contagem registradas
  - [ ] Id do último run de CI da `main` e sua conclusão registrados
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou bloquear a etapa afetada)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E003 — Conseguir leitura do banco de produção

- **Rastreio:** BK-plataforma-prod, GAR-demo, FE-22, FE-19
- **Onda / ordem:** preparação · depois de E001 · paralelizável com nenhuma
- **Objetivo de negócio:** as etapas que dependem do banco partem de número real.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** em 25/12 o conector do banco respondeu 401 (token recusado); nada neste plano foi lido da produção.
- **Escopo — fazer:**
  1. Fazer uma consulta só de leitura pelo conector do projeto e registrar se responde.
  2. Se responder: contar rascunhos, OS, clientes e links de aprovação e guardar os números.
  3. Se recusar: registrar o erro exato e avisar o dono, sem procurar outro caminho.
- **Escopo — NÃO fazer:** não usar a chave mestra em computador, código ou resposta; não gravar nada.
- **Arquivos/objetos esperados:** só o registro neste plano
- **Checklist de conclusão:**
  - [ ] `select 1` pelo conector devolve 1, ou o erro exato está registrado
  - [ ] Quatro contagens com data registradas, ou marcadas `não verificado — motivo`
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou bloquear a etapa afetada)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E004 — Conferir cópia de segurança e volta das migrations

- **Rastreio:** FN-6-service_role, AF-12, FE-04
- **Onda / ordem:** preparação · depois de E003 · paralelizável com nenhuma
- **Objetivo de negócio:** qualquer mudança de banco deste plano pode ser desfeita.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** há etapas com migration (R3) e uma troca de chave mestra; o arquivo de volta fica em `supabase/rollbacks/`.
- **Escopo — fazer:**
  1. Registrar a data da última cópia do banco e o tempo de guarda do plano contratado.
  2. Conferir que `supabase/migrations/ledger.json` bate com o que está aplicado.
- **Escopo — NÃO fazer:** não restaurar nem gerar cópia nova; não publicar cópia em lugar nenhum.
- **Arquivos/objetos esperados:** `supabase/migrations/ledger.json`
- **Checklist de conclusão:**
  - [ ] Data da última cópia registrada
  - [ ] O gate do ledger passa no último CI da `main`
  - [ ] Pasta `supabase/rollbacks/` listada
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou bloquear a etapa afetada)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E005 — Registrar as respostas do dono

- **Rastreio:** EX-12, PR-01, GAR-E292
- **Onda / ordem:** preparação · depois de E001 · paralelizável com nenhuma
- **Objetivo de negócio:** cada etapa bloqueada fica livre ou é encerrada de uma vez.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** as decisões D01 a D52 estão na seção 3 do plano.
- **Escopo — fazer:**
  1. Anotar em cada decisão a resposta, quem respondeu e quando.
  2. Marcar no CSV as etapas liberadas e fechar como não se aplica as dispensadas pela resposta.
- **Escopo — NÃO fazer:** não decidir no lugar do dono; sem resposta, vale a última linha da decisão.
- **Arquivos/objetos esperados:** `docs/plano-execucao-2026-12-25/PLANO_200_ETAPAS.md` (novo), `docs/plano-execucao-2026-12-25/plano_200_etapas.csv` (novo)
- **Checklist de conclusão:**
  - [ ] Toda decisão com resposta, ou com a marca sem resposta e a data
  - [ ] CSV com o status das etapas atingidas atualizado
  - [ ] PR de documentos mergeada na `main`
- **Evidência a anexar:** link da PR · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
