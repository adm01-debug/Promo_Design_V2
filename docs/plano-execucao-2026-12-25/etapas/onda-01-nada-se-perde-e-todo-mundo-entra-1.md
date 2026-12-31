# Onda 1: Nada se perde e todo mundo entra e sai (parte 1 de 2) — E006–E014

Objetivo: o que a pessoa salvou volta a abrir, Sair encerra a conta e convite funciona. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E006 & E009 & E010 & E011 & E014 & E015 & E016 & E018 & E019 & E020 & E021 & E022
  E006 --> E007 & E008
  E011 --> E012
  E012 --> E013
  E016 --> E017
  subgraph fim [todas as etapas da onda]
    E023
  end
```

### E006 — Voltar a abrir os rascunhos salvos sem risco de sobrescrever

- **Rastreio:** FE-22
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E009–E012
- **Objetivo de negócio:** acabar com isto: nenhum mockup salvo pode ser continuado, e abrir para editar pode apagar o trabalho anterior.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-22 (`AUDITORIA.md` §8): Piorou em 27/12 (PR #420): a lista deixou de trazer `editor_state` e o hook devolve sempre nulo, então 'Editar' em Rascunhos, Histórico, Modelos e Dashboard abre o Studio vazio, com o id do rascunho preso. Evidência: `src/features/mockup/hooks/use-mockup-drafts.ts:47` (editorState = null).
- **Escopo — fazer:**
  1. use-mockup-drafts: criar fetchMockupDraft(id) com select('\*').eq('id', id).maybeSingle() e o hook useMockupDraft(id) (chave ['mockup-draft', id]); MockupDraft completo com editorState preenchido, lista com editorState ausente no tipo (não null), para o compilador apontar todo uso errado.
  2. use-mockup-editor.restoreDraft usa o rascunho completo.
  3. MockupEditor idem.
  4. Bloquear autosave e o botão Atualizar enquanto houver id na URL e o rascunho não estiver carregado; erro ou rascunho não encontrado mostra ErrorState com Tentar novamente e não salva.
  5. A gravação atualiza a chave ['mockup-draft', id].
- **Escopo — NÃO fazer:** Não voltar a pedir `editor_state` na lista; não apagar o rascunho que falhar ao abrir.
- **Arquivos/objetos esperados:** `src/features/mockup/hooks/use-mockup-drafts.ts`, `src/features/mockup/hooks/use-mockup-editor.ts`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/pages/MockupNew.tsx`, `src/features/mockup/hooks/__tests__/abrir-rascunho.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'editorState = null as' src/features/mockup/hooks/use-mockup-drafts.ts` devolve 0 (hoje 1)
  - [ ] Teste vitest do hook: /mockup/new?draft=X com `editor_state`.logoPreview 'data:...' chama setLogoPreview com esse valor
  - [ ] Teste: com a busca do rascunho pendente ou com erro, 60 s de relógio falso geram 0 chamadas de update
  - [ ] `npx vitest run src/features/mockup` passa, inclusive `selo-de-modelo-na-lista.test.ts`
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E007 — Medir quantos rascunhos foram esvaziados, se dá para recuperar e quanto o salvamento automático gravou

- **Rastreio:** FE-22, AF-08
- **Onda / ordem:** onda 1 · depois de E006 · paralelizável com E008–E011
- **Objetivo de negócio:** saber quantos trabalhos foram perdidos desde 27/12 e se ainda dá para trazê-los de volta.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-22 (`AUDITORIA.md` §8): Piorou em 27/12 (PR #420): a lista deixou de trazer `editor_state` e o hook devolve sempre nulo, então 'Editar' em Rascunhos, Histórico, Modelos e Dashboard abre o Studio (…) Evidência: `src/features/mockup/hooks/use-mockup-drafts.ts:47` (editorState = null). · AF-08 (`auditoria-front-2026-12-26.md`): Já não cria um rascunho novo a cada edição (o id do primeiro salvamento é reaproveitado), mas: (1) saveDraft muda a cada renderização e está na lista de dependências (…) Evidência: `src/features/mockup/pages/MockupEditor.tsx:502-552` (saveDraft em :549), :527 (guarda id) x :563-581 (não guarda).
- **Escopo — fazer:**
  1. (FE-22) Só leitura no Supabase fygxlswpkjtjpcefjfty: 1) SELECT count(*) FROM `mockup_drafts` WHERE `created_at` < '2026-12-27 19:38:22+00' AND `updated_at` >= '2026-12-27 19:38:22+00' AND coalesce(`editor_state`->>'logoPreview','')=''. 2) Para esses ids, conferir se `audit_log`.old_values ainda guarda a montagem anterior (`record_audit_event` grava a linha antiga inteira): SELECT count(DISTINCT `record_id`) FROM `audit_log` WHERE `table_name`='`mockup_drafts`' AND action='UPDATE' AND `created_at` >= '2026-12-27 19:38:22+00' AND coalesce(`old_values`->'`editor_state`'->>'logoPreview','')<>'' AND coalesce(`new_values`->'`editor_state`'->>'logoPreview','')=''. 3) Entregar ao dono a lista (nome, data, recuperável ou não) e só restaurar com o sim dele.
  2. (AF-08) Só leitura: SELECT count(*), `pg_size_pretty`(sum(`pg_column_size`(`old_values`)+`pg_column_size`(`new_values`)+coalesce(`pg_column_size`(`changed_fields`),0))) FROM `audit_log` WHERE `table_name`='`mockup_drafts`' AND action='UPDATE'. Se passar de 500 MB, propor ao dono que a auditoria de `mockup_drafts` guarde a logo como marcador (tamanho e hash) em vez do conteúdo, em migration própria.
- **Escopo — NÃO fazer:** Não executar UPDATE antes da autorização e não copiar a imagem das logos para documento ou PR. Não apagar linha da auditoria (regra do dono) e não mudar o gatilho sem autorização.
- **Arquivos/objetos esperados:** só o registro neste plano
- **Checklist de conclusão:**
  - [x] Os dois números estão registrados no plano com data e hora
  - [x] Se o primeiro for 0, a etapa termina aí; se for maior, existe a lista por rascunho com a coluna recuperável sim/não
  - [x] Número de linhas e tamanho registrados no plano, com data
  - [ ] 7 dias depois da correção, a contagem diária de UPDATE por rascunho é menor que a dos 7 dias anteriores
  - [x] Resultado registrado no plano + decisão de fluxo (seguir ou fechar o item)
  - [x] Matriz atualizada: parte desta etapa feita

- **Resultado da medição (31/12/2026, 03:20, leitura no Supabase `fygxlswpkjtjpcefjfty`):**

  | Pergunta                                                        | Resultado  |
  | --------------------------------------------------------------- | ---------- |
  | Rascunhos esvaziados desde 27/12 19:38 UTC                      | **0**      |
  | Recuperáveis pela auditoria (`old_values` ainda com a montagem) | **0**      |
  | Linhas de auditoria de `mockup_drafts`                          | **272**    |
  | Tamanho da auditoria de `mockup_drafts`                         | **658 kB** |
  | Rascunhos hoje / sem logo                                       | **1 / 1**  |

  **Decisão de fluxo:** o primeiro número é **0**, então a etapa termina aqui, como o próprio escopo previa. **Nenhum trabalho foi perdido.** O banco é o de demonstração e tem só 1 rascunho, por isso não houve o que esvaziar.
  **Auditoria:** 658 kB está 760 vezes abaixo do limite de 500 MB. **Não** se propõe trocar o conteúdo da logo por marcador — a migration não se justifica.
  **Pendente:** a contagem diária de gravações nos 7 dias seguintes à correção da E006 (PR #497), que só o tempo resolve. O autosave já não grava quando nada mudou (guardas `ultimoSalvoRef` no editor do Studio e `podeGravar` no editor legado), então a tendência é cair.

- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E008 — Salvar o rascunho só quando algo muda, sempre no mesmo registro

- **Rastreio:** AF-08
- **Onda / ordem:** onda 1 · depois de E006 · paralelizável com E007, E009–E011
- **Objetivo de negócio:** acabar com isto: cada gravação leva a logo inteira para o banco e mais duas cópias para a trilha de auditoria: banda, disco e custo do Supabase crescem com o editor só aberto.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-08 (`auditoria-front-2026-12-26.md`): Já não cria um rascunho novo a cada edição (o id do primeiro salvamento é reaproveitado), mas: (1) saveDraft muda a cada renderização e está na lista de dependências, então, com uma logo na tela, cada gravação agenda a próxima e o editor regrava a logo (…) Evidência: `src/features/mockup/pages/MockupEditor.tsx:502-552` (saveDraft em :549), :527 (guarda id) x :563-581 (não guarda).
- **Escopo — fazer:**
  1. use-mockup-drafts: basear os useCallback em mutateAsync (estável), não no objeto da mutation.
  2. MockupEditor: guardar o último estado salvo (JSON) e não agendar gravação se for igual; uma gravação por vez, com a última mudança em fila.
  3. handleCreateApproval usa a mesma função e chama setCreatedDraftId(saved.id); aguarda gravação em andamento.
  4. Depois do primeiro salvamento, pôr ?id= no endereço com replace, mantendo os outros parâmetros.
- **Escopo — NÃO fazer:** Não desligar o autosave nem a auditoria.
- **Arquivos/objetos esperados:** `src/features/mockup/hooks/use-mockup-drafts.ts`, `src/features/mockup/pages/MockupEditor.tsx`, `src/features/mockup/pages/__tests__/MockupEditor.autosave.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste vitest com relógio falso: colocar a logo e avançar 30 s gera exatamente 1 chamada de saveDraft
  - [ ] Teste: gerar o link 0,5 s após a primeira edição e avançar 10 s resulta em 1 INSERT, e o id do link é o id do autosave
  - [ ] Teste: gravação que demora 5 s com edição no meio gera 1 INSERT e 1 UPDATE
  - [ ] `grep -c '\[saveMutation\]' src/features/mockup/hooks/use-mockup-drafts.ts` devolve 0 (hoje 1)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-08 → resolvido (E008)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E009 — Fazer Sair pedir confirmação e encerrar a sessão

- **Rastreio:** P150-E123
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E006–E008, E010
- **Objetivo de negócio:** acabar com isto: não dá para sair da conta pelo menu.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E123 (`PLANO-150.md`): O botão Sair recebeu por engano o clique do "Reiniciar tour": além de abrir a confirmação, ele apaga o registro do tour e manda para a tela inicial, que recarrega antes de a pessoa confirmar. Vale no celular e no computador; não há outro Sair na área logada. Evidência: `src/components/AppSidebar.tsx:487-490` (igual a :374-377); a saída real está em :507
- **Escopo — fazer:**
  1. Remover o onClick do botão dentro de AlertDialogTrigger; só AlertDialogAction chama signOut.
- **Escopo — NÃO fazer:** Não tirar a confirmação nem o botão de reiniciar o tour.
- **Arquivos/objetos esperados:** `src/components/AppSidebar.tsx`, `src/components/__tests__/AppSidebar.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'promo-tour-completed' src/components/AppSidebar.tsx` → 1
  - [ ] `vitest run src/components/__tests__/AppSidebar.test.tsx` passa: clicar em Sair da conta mostra "Deseja sair?" sem mudar o endereço, e confirmar chama signOut 1 vez
  - [ ] Em /clients, Sair e confirmar leva para /auth
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E123 → resolvido (E009)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E010 — Devolver o espaço do menu no tema escuro

- **Rastreio:** P150-E138
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E006–E009
- **Objetivo de negócio:** acabar com isto: no tema padrão, cerca de 200 px de cada tela ficam cobertos pelo menu no computador; no celular as telas de estúdio perdem a altura certa.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E138 (`PLANO-150.md`): A largura do menu (--app-sidebar: 15rem) e a altura do topo no celular (--app-topbar: 3.5rem) foram declaradas só dentro do tema claro. No escuro, que é o padrão, com o menu aberto (a partir de 1280 px) o recuo do conteúdo fica sem valor e vira 0. Evidência: `src/index.css:185-186` (dentro de .light, aberto na linha 100); uso em `src/components/AppLayout.tsx:244` e `src/components/AppSidebar.tsx:211`
- **Escopo — fazer:**
  1. Mover --app-topbar: 3.5rem e --app-sidebar: 15rem do bloco .light para o :root. Em `e2e/layout-larguras.spec.ts`, acrescentar em 1366 e 1920 px, nos temas escuro e claro: a borda esquerda do main é maior ou igual à borda direita do menu.
- **Escopo — NÃO fazer:** Não fixar 240px nas telas; manter 4rem para o menu recolhido.
- **Arquivos/objetos esperados:** `src/index.css`, `e2e/layout-larguras.spec.ts`
- **Checklist de conclusão:**
  - [ ] `awk '/^  :root \{/{f=1} f&&/--app-sidebar: 15rem/{print "ok"} /^  \}/{f=0}' src/index.css` → ok
  - [ ] No console, em 1366 px no tema escuro com o menu aberto: getComputedStyle(document.getElementById('main-content')).marginLeft → 240px
  - [ ] `playwright test e2e/layout-larguras.spec.ts` passa com o caso novo nos 2 temas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E138 → resolvido (E010)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E011 — Corrigir o aceite de convite no banco

- **Rastreio:** AF-32
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E006–E008, E014
- **Objetivo de negócio:** acabar com isto: nenhuma pessoa nova consegue entrar na equipe por convite.
- **Tipo:** migration · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-32 (`auditoria-front-2026-12-26.md`): A função de aceitar convite falha sempre no banco; o link copiado é ignorado; pessoa sem conta não tem como entrar; cancelar convite não confirma nem avisa erro. O texto 'Convite registrado' e o aviso de que não há e-mail já estão certos. Evidência: `supabase/migrations/20261230120000_convite_da_organizacao.sql:112` (ON CONFLICT sem o filtro) x (…)
- **Escopo — fazer:**
  1. Migration que recria `accept_organization_invite` com ON CONFLICT (`organization_id`, `user_id`) WHERE `arquivado_em` IS NULL DO NOTHING e recusa convite arquivado ou vencido; teste SQL que aplica as migrations em banco vazio, convida, aceita e aceita de novo.
- **Escopo — NÃO fazer:** Não recriar a restrição antiga nem apagar membro arquivado.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>.sql` (novo), `supabase/migrations/ledger.json`
- **Checklist de conclusão:**
  - [ ] Estado anterior registrado
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] no teste, aceitar cria 1 linha em `organization_members`
  - [ ] aceitar duas vezes não dá erro nem duplica
  - [ ] convite arquivado é recusado
  - [ ] `supabase/migrations/ledger.json` tem a mesma contagem de arquivos .sql da pasta (gate de migrations verde)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** aplicar o arquivo de volta escrito na mesma PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E012 — Fazer o link do convite funcionar

- **Rastreio:** AF-32
- **Onda / ordem:** onda 1 · depois de E011 · paralelizável com E006, E016–E018
- **Objetivo de negócio:** quem recebe o link do convite chega à tela certa.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-32 (`auditoria-front-2026-12-26.md`): A função de aceitar convite falha sempre no banco; o link copiado é ignorado; pessoa sem conta não tem como entrar; cancelar convite não confirma nem avisa erro. O texto 'Convite registrado' e o aviso de que não há e-mail já estão certos. Evidência: `supabase/migrations/20261230120000_convite_da_organizacao.sql:112` (ON CONFLICT sem o filtro) x (…)
- **Escopo — fazer:**
  1. Em `Auth.tsx`, ler ?convite=, guardar durante a sessão e, depois do login, levar ao aceite no painel com o convite em destaque; trocar o botão para 'Gerar convite'; em `use-invites.ts`, avisar erro e pedir confirmação ao cancelar.
- **Escopo — NÃO fazer:** Não revelar no link nem na tela de login o e-mail ou o nome da organização.
- **Arquivos/objetos esperados:** `src/pages/Auth.tsx`, `src/pages/Dashboard.tsx`, `src/features/organization/pages/OrganizationPage.tsx`, `src/features/organization/hooks/use-invites.ts`
- **Checklist de conclusão:**
  - [ ] abrir /auth?convite=ID sem login mostra que há um convite
  - [ ] após login a pessoa vê o convite daquele ID
  - [ ] `grep -c 'Enviar Convite' src/features/organization/pages/OrganizationPage.tsx` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E013 — Permitir que quem não tem conta entre pelo convite

- **Rastreio:** AF-32
- **Onda / ordem:** onda 1 · depois de E012 · paralelizável com E014–E017
- **Objetivo de negócio:** pessoa nova entra na equipe sem depender de conta criada à mão.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D05
- **Contexto mínimo:** AF-32 (`auditoria-front-2026-12-26.md`): A função de aceitar convite falha sempre no banco; o link copiado é ignorado; pessoa sem conta não tem como entrar; cancelar convite não confirma nem avisa erro. O texto 'Convite registrado' e o aviso de que não há e-mail já estão certos. Evidência: `supabase/migrations/20261230120000_convite_da_organizacao.sql:112` (ON CONFLICT sem o filtro) x (…)
- **Escopo — fazer:**
  1. Se aprovada a opção (b): função no servidor, só para dono e administrador, que cria o acesso do e-mail convidado e envia o e-mail de primeiro acesso; limite por organização e registro na auditoria.
- **Escopo — NÃO fazer:** Não abrir cadastro público.
- **Arquivos/objetos esperados:** `supabase/functions/convidar-membro/index.ts` (novo), `src/features/organization/hooks/use-invites.ts`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] convite para e-mail novo gera acesso e a pessoa entra e aceita
  - [ ] quem não é administrador recebe 403
  - [ ] teste de contrato da função passa
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-32 → resolvido (E013)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E014 — Sessão pendente do segundo fator sempre mostra a tela do código

- **Rastreio:** AF-02
- **Onda / ordem:** onda 1 · depois de E001 · paralelizável com E011, E013, E016, E017
- **Objetivo de negócio:** acabar com isto: quem ligou a proteção extra volta para a tela de login sem saber o que fazer.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-02 (`auditoria-front-2026-12-26.md`): O vaivém entre painel e login acabou e a senha + código funciona. Mas o desafio só abre depois do envio da senha nesta mesma tela: com sessão pela metade (login social ou página recarregada) aparece o formulário de login comum. Evidência: `src/pages/Auth.tsx:30`, 60 e 76-79 · `src/contexts/AuthContext.tsx:30-49` (nível lido certo)
- **Escopo — fazer:**
  1. Em `Auth.tsx`, calcular a tela a mostrar: se há usuário, fator verificado e não isMfaStrong → mfa, qualquer que seja o modo; Sair da tela do código encerra a sessão, como hoje.
- **Escopo — NÃO fazer:** Não liberar o painel com sessão aal1.
- **Arquivos/objetos esperados:** `src/pages/Auth.tsx`, `src/pages/__tests__/Auth.mfa.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Novo teste `src/pages/__tests__/Auth.mfa.test.tsx`: usuário com fator verificado e aal1, sem enviar senha → aparece 'Digite o código de 6 dígitos'
  - [ ] aal2 → redireciona para /
  - [ ] Sem fator → redireciona para /
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-02 → resolvido (E014)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
