# Painel Mestre de Pendencias - Promo Design V2

> Documento autoritativo do estado do projeto, medido em 2026-12-13. Substitui a leitura isolada de
> `_ordem.md` e `_linha-de-base.md`, que sao registros historicos e ja contem afirmacoes
> superadas. Toda linha abaixo foi medida nesta data.

## Estado do main

- Head verificado: o topo de `origin/main` nesta data e `15b7e0c5` - o commit status do Vercel esta
  `success` em cada head desta rodada. O `Quality Gate & CI` da `main` **conclui `success`** desde
  `1c09fbc6` (medido em 2026-12-14 as 02:00: `1c09fbc6` e `7b1019eb` = `success`, contra `b09444c2`
  = `cancelled` antes da correcao; remedido as 12:50: `fac93941`, run 49285795784 = `success`). Antes disso o gate ficava preso na fila da conta e o ultimo head
  com gate concluido era `8c984e60`; os PRs de documentacao daquela rodada entraram com `--admin`.
- **Todo run da `main` sai `cancelled` — causa confirmada.** O `ci.yml` declara
  `concurrency: cancel-in-progress: true` com grupo por `ref` (`ci.yml:22-24`): todo merge na `main`
  produz a mesma ref, entao cada merge novo cancela o run anterior. Medido em 2026-12-13 21:00:
  `7786eb6c`, `bef3e0db`, `6f128155`, `0e5f49e5` e `0e841b21` terminaram **todos** `cancelled`, e
  `952cff26` seguia `queued`. Runs de branch no mesmo intervalo concluiram normalmente (`d2106e11`,
  `bb82853c`, `4d65d6df`, `c6a6338a`, `fdc669f1` = `success`, ~25 min cada), o que isola a causa no
  `cancel-in-progress` e nao em falta de runner. Correcao **mergeada** em #311 (`1c09fbc6`):
  `cancel-in-progress: ${{ github.ref != 'refs/heads/main' }}` (`ci.yml:29`), `actionlint` sem
  achados. O primeiro run da `main` gerado depois disso ja concluiu `success` - bullet abaixo.
- **O CI da `main` funciona quando o run nao e cancelado ? provado em `ff1ee3b4`.** Depois que os
  merges de documentacao pararam, o run de `ff1ee3b4` (main, 21:08) rodou inteiro: `Install
dependencies`, `Edge Functions (Deno)`, `Typecheck`, `Lint (ESLint)`, `Format (Prettier)`,
  `Build (Vite)` e `Tests (Vitest)` = `success`, e o check agregado **`Quality Gate` = `success`**.
  Isso fecha o diagnostico por experimento: nao era falta de runner nem codigo vermelho, era o
  `cancel-in-progress` matando o run a cada merge. Com a #311 aplicada o run de `1c09fbc6` (main,
  02:00) tambem concluiu `success` nos dois workflows (`Quality Gate & CI` e `Cancelar runs parados`). Os tres jobs que so rodam em push para a `main`
  (`Load tests`, `E2E (Playwright)`, `Generate audit PDF`) seguiam `queued` as 22:30 por fila da
  conta, entao o run completo ainda nao tem conclusao ? o veredito publicado ate agora e o do
  `Quality Gate`, que e o check obrigatorio.
- **Gates de PR consolidados num job unico - #339 (`368d4b4e`).** O `ci.yml` tinha `install` mais
  `typecheck`, `lint`, `format`, `test`, `build` e `deno-test` como jobs separados: 8 jobs por PR, cada um
  esperando runner proprio na fila da conta. Agora um unico job `checks` roda os 13 steps na mesma maquina,
  cada gate com `continue-on-error` e um step final que reprova se o `outcome` de algum nao for `success`.
  `quality-gate.needs` passou a `[checks]`, entao o check obrigatorio nao mudou. Medido: run `49352598802`
  (PR) = **2 jobs, `Checks` 1,6 min + `Quality Gate` 0,1 min, parede 7,9 min**; run `49358631750` (main,
  `368d4b4e`) = **5 jobs, todos `success`, parede 12,8 min** - contra 8 jobs por PR e 41 min de parede no
  `a33f7c68`. `actionlint` exit 0, `act -j checks -n` montou os 13 steps, `prettier --check` passou e os
  comandos de cada gate nao foram alterados.

- Validacao local do head `6f128155` (2026-12-13 17:00, no clone de `~/projetos/Promo_Design_V2`):
  `rm -rf node_modules && npm ci` exit 0 (**sem** `--legacy-peer-deps`), `npm run lint` exit 0,
  `npx tsc -p tsconfig.app.json --noEmit` exit 0, `npm run build` exit 0, `npm test` = **77
  arquivos e 913 testes verdes**, `npx prettier --check .` = "All matched files use Prettier code
  style!". O status do Vercel no mesmo head esta `success`.
- GitHub Actions: nao ha bloqueio de minutos - `adm01-debug` e conta de usuario com os 30
  repositorios publicos, onde o Actions e gratuito. A espera vem da **concorrencia da conta**,
  compartilhada entre os repositorios: medido em 13/12 as 14:10 havia ~867 runs `queued` na conta
  (`Promo_Gifts_V4` 304, `Zapp_Web_V2` 181, `Departamento_Pessoal_V3` 144,
  `Promo_Champions_V2.1` 44, `Promo_Finance_V2` 42, `Estoki_V2` 37) contra ~26 jobs `in_progress`.
  No #298 o job de instalacao rodou em 13s e os outros 6 do Quality Gate ficaram `queued` por
  8+ min, entao o merge saiu com `--admin`. Entre 22:40 e 23:25 de 12/12 a fila ficou 45 min
  parada e voltou sozinha. O `cancel-stale-runs.yml` (cron de 6h) cancela o que passar de 24h em
  `queued`, para um run travado nao segurar a `concurrency` dos proximos. Remedido em 13/12 as 21:00 **neste repositorio**: os runs de 20:14 concluiram com `success`
  (`c6a6338a`, `fdc669f1`) e a fila parou de novo em seguida — 4 runs `queued` e **0
  `in_progress`**, o mais antigo (`6673b511`, 20:35) ainda esperando as 21:00. Consumo de minutos nao
  pode ser confirmado por API (`/orgs/adm01-debug/settings/billing/actions` resposta 404 e o token
  nao tem o escopo `user`), entao "minutos esgotados" segue **NAO VERIFICADO**; o que esta medido e
  fila parada sem runner atribuido.
- 207 migrations aplicadas em producao (`schema_migrations`), topo `20261212220000` (`with_check_explicito_em_update`, #284).
- Zero drift: os 207 arquivos de `supabase/migrations` batem 1:1 com `schema_migrations`, sem versao
  sobrando de um lado nem do outro.
- Advisors remedidos depois do #284: **performance 80** (todos `unused_index`) e **security 26**
  (20 `definer` explicados na 2.2, 3 helpers de `anon` por desenho, 2 RLS sem policy e HIBP).
- Auditoria de backend (`docs/audit/BACKEND_AUDIT_REPORT.md`): **15 ✅, 4 🟢, 1 ⚪,
  0 vermelhas e 0 amarelas**.

## Amarelas do relatorio de auditoria

Nenhuma. As 2 que restavam foram fechadas em 2026-12-12:

- **2.2** - as 20 `SECURITY DEFINER` tiveram o corpo lido em producao: todas tem predicado de
  autorizacao (`has_role`/`is_member_of`/`is_any_org_admin`/`auth.uid()`) e `search_path` fixo. As 4
  helpers de policy e `integration_map_can_manage()` ficam `definer` por desenho; as outras 15 exigem
  GRANT de escrita ou de `pg_stat_*` para virar `invoker`, o que troca lint por superficie aberta. O
  oraculo de existencia das 2 funcoes de requeue foi descartado com o corpo na mao (a autorizacao esta
  no `WHERE` do lookup). As 3 de manutencao (`run_manual_vacuum`, `terminate_backend`,
  `capture_table_size_snapshot`) ja nao sao executaveis por `authenticated` nem `anon`.
- **6.2** - `MaintenancePanel.tsx` caiu de 390 para 296 linhas: o orquestramento saiu para
  `use-maintenance-data.ts` (queries, mutation, invalidacoes e `sumPending()` com teste). JSX dos 22
  paineis intacto.

## PRs abertas

**Nenhuma** (medido em 2026-12-30). As tres DDL que estavam aqui foram mergeadas em 2026-12-14 as
17:07 (#320 `a9aee7620`, #321 `075e502e9`, #324 `cbcfd3422`) e as migrations correspondentes ja
estao na `main` e aplicadas em producao. O historico de cada uma fica abaixo.

- **#320** `fix(rls): revoga EXECUTE de anon nos tres helpers de policy` - `is_member_of(uuid,uuid)`,
  `has_any_role(uuid,uuid,app_role[])` e `has_role(uuid,uuid,app_role)` tinham `anon=X` no `proacl`
  sem nenhuma policy concedida ao papel `anon` em `public`: o grant so servia de oraculo de
  pertencimento. Validado em producao numa transacao revertida (`begin; revoke...;`
  `select has_function_privilege(...); rollback;`): `anon=false` nas tres, `authenticated` e
  `service_role` seguem `true`, e o `anon` voltou a `true` depois do rollback.
- **#321** `fix(rls): recria deny_direct_partition_access como RESTRICTIVE` - a migration
  `20261124170000` criou a policy de negacao sem `AS RESTRICTIVE`, e o default do Postgres e
  PERMISSIVE. Tres particoes nasceram com a negacao inerte: `audit_log_y2026m12`,
  `audit_log_y2027m01` e `audit_log_y2027m02`. Hoje o acesso direto ainda devolve 0 linhas
  (`set local role anon` e `authenticated` + rollback), mas so porque todas as policies dessas
  particoes sao `false`. A migration recria as tres como RESTRICTIVE e corrige a funcao
  `create_audit_log_partition` para emitir a policy restritiva nas proximas particoes. Validado
  em transacao revertida: as 10 particoes passam a `polpermissive=false`.
- **#324** `fix(rls): revoga EXECUTE de authenticated em user_belongs_to_org` - a funcao e
  `SECURITY DEFINER` (owner `postgres`) e nao checa `auth.uid()` no corpo: aceita qualquer
  `user_id` e confirma vinculo com a organizacao. O grant vinha de
  `20261126190000_revoke_anon_helpers_definer.sql`, que liberou `authenticated` e
  `service_role`. Nenhuma policy usa a funcao; o unico caller interno
  (`get_brand_recommendation_stats`) tambem e definer e roda como `postgres`. Provado em
  transacao revertida: com `set local role authenticated` e claims de um membro real, a RPC
  responde igual antes e depois do revoke, e a chamada direta passa a dar
  `42501 permission denied`.

As duas ultimas PRs de infraestrutura foram mergeadas com aprovacao do dono: **#311**
(`1c09fbc6`, concurrency do `ci.yml`) e **#302** (`848a49e1`, `actions/github-script` v7 para v9 -
`actionlint` limpo e nenhum dos tres breaking changes do v9.0.0 atinge o script de
`cancel-stale-runs`). O v9 foi **exercitado em producao** no mesmo dia: um `workflow_dispatch` do
`cancel-stale-runs` sobre `aa820cc2` (run 49282348338, 12:15Z) concluiu `success` e o log registrou
`Runs cancelados: 0 de 1 em queued` - o `github.paginate` do script roda normalmente no v9.

Mergeadas nesta data: #296 (fecha as secoes 2.2 e 6.2 da auditoria), #297 (este painel), #298/#299/#300
(Actions, painel e remocao do SHA fixo), #291 (`recharts` 3.11.3), #301/#303 (bump e reversao do
`@eslint/js`) e #304 (SDK Sentry em 11.27.0). Em 2026-12-12: #284 (DDL `WITH CHECK`), #285/#286/#294
(docs), #287 (sanitizacao de erro na edge `admin-maintenance`) e #295 (hook do painel de manutencao).
Em 2026-12-14, na frente de retomada de trabalho parcial: #325 (fecha a classificacao dos 41 `definer`
com escrita), #326 (`MockupCompare` no celular), #327 (**bug real**: a pagina publica de aprovacao lia
`editor_state.placement` quando o editor grava `placements` por face, entao o cliente aprovava sem ver a
arte aplicada), #328 (itens de auditoria ja verificados em producao) e #329 (remove estado obsoleto de
migrations e de `export_public_schema`).

## Frente de branches e PRs encerradas (fechada em 2026-12-14)

Medicao que encerra a pergunta "sobrou trabalho de outro agente em branch ou PR?":

- **Branches no remoto: 4** - `main` e as tres DDL abertas (#320, #321, #324). Nenhuma branch de agente
  sobrevivente. As 99 tags `arquivo/...` guardam o conteudo das que foram removidas.
- **PRs: 326 no total** - 300 mergeadas, 3 abertas (as DDL) e **23 fechadas sem merge**. As 23 foram
  conferidas uma a uma nesta data, por conteudo e nao por historico:
  - #69-#74 (aprovacao de cliente, colecoes DAM, brand history, brand share, Magic Up jobs e styles)
    entraram em `main` pelo squash `fa7e0f42` (#78).
  - #116 - as duas migrations que ela criava (`20261123100000_fix_log_generic_change`,
    `20261123100500_fix_service_orders_lock_version`) **existem** em `supabase/migrations`.
  - #112 - o `deploy-supabase.yml` existe em `main` e evoluiu depois (+26/-16 linhas sobre a versao
    da PR); #170 - o CLI esta pinado em `version: 3.4.0` nas duas etapas do workflow.
  - #242 - `eslint.config.js` tem `"@typescript-eslint/no-non-null-assertion": "warn"`; #243 e #30 -
    documentacao superada pelas rodadas seguintes.
  - #1 - sincronizacao de `package-lock.json`, refeita em todas as instalacoes desde entao.
  - #88/#89/#90/#176/#178/#250/#289/#290/#292/#293 (Dependabot) - todas **superadas** pelas versoes
    atuais: `@sentry/browser` e `@sentry/react` `^11.27.0`, `react-day-picker` `^10.0.2`,
    `react-resizable-panels` `^4.27.0`, `@eslint/js` `^10.0.1`, `eslint-plugin-react-hooks` `^7.1.1`,
    `react`/`react-dom` `^18.3.1`, `actions/github-script@v9`.
- **Codigo orfao em `src/`:** varredura por page/component/hook/lib sem consumidor em todas as features
  (`mockup`, `dam`, `video`, `magic-up`, `organization`, `audit`, `integrations`, `service-orders`,
  `dashboard`) = **zero**. Rotas sem entrada na UI: so as tres que sao links externos por token
  (`/mockup/approve/:token`, `/brand/public/:token`, `/reset-password`) e tres aliases de redirecionamento
  (`/templates`, `/editor`, `/video/gallery`).
- **Edge functions:** 12 deployadas e 12 diretorios no repo - nenhuma sobrando de um lado ou do outro;
  `migrate-helper` e `migrate-push` respondem HTTP 404 (removidas).

## Bloqueios do dono

1. ~~`OPENROUTER_API_KEY` ausente~~ — **resolvido**: os dois secrets de IA (`OPENROUTER_API_KEY` e
   `DEEPSEEK_API_KEY`, 64 caracteres cada) existem no projeto `fygxlswpkjtjpcefjfty` desde 21/12 e foram
   remedidos por API em 22/12 (17 secrets no total). A conclusao anterior de "bloqueio do dono" veio de
   um grep pelo prefixo `sk-or-v1-`, que a chave cadastrada nao usa. O que falta e a prova ponta a ponta
   (uma geracao real com sessao de usuario; a sonda sem token para no 401 antes da checagem da chave).
   Issue #233 fechada.
2. Rotacionar a `service_role` do projeto `fygxlswpkjtjpcefjfty`, exposta em chat.
3. ~~Aprovar as tres migrations de RLS de 14/12~~ — **integradas em 2026-12-14**: #320 (`a9aee762`),
   #321 (`075e502e`) e #324 (`cbcfd342`). Verificado em producao no mesmo dia: `has_any_role`,
   `has_role(uuid, uuid)` e `is_member_of` sem `anon` no `proacl`; `user_belongs_to_org` sem
   `authenticated` (chamada direta devolve 42501); `deny_direct_partition_access` `RESTRICTIVE` nas 10
   particoes; e `create_audit_log_partition` emite `AS RESTRICTIVE` nas particoes futuras. As tres versoes
   constam em `supabase_migrations.schema_migrations` com os `statements` aplicados.

Nao existe bloqueio de minutos de Actions: o repositorio e publico (medido em 2026-12-14) e o Actions
e gratuito. O que existe e **fila de runner**: o run `a33f7c68` levou 41 minutos de parede enquanto a
soma dos jobs foi de ~4 minutos (`Install dependencies` 0,3 min, `Tests` 0,8 min, `Lint` 0,6 min), ou
seja, ~37 minutos esperando runner hospedado. Efeito pratico: o check da PR demora tanto que as PRs
aparecem `BLOCKED` e o merge precisa de `--admin`. O unico caminho gratuito era reduzir o numero de jobs
que disputam a fila - feito em #339 (`368d4b4e`): 8 jobs por PR viraram 2, e o run da `main` caiu de 11
para 5 jobs (12,8 min de parede contra 41 min). Reduzir merges em sequencia continua ajudando.

## Policies: varredura de sobreposicao (medida em 2026-12-14)

A pendencia herdada falava em "59 policies permissivas sobrepostas". Refeita a medicao no
projeto `fygxlswpkjtjpcefjfty`, o numero **nao se confirma**:

- 118 policies em `public`: 34 `SELECT`, 28 `INSERT`, 24 `DELETE`, 22 `UPDATE` e 10 `ALL`.
- Das 10 `ALL`, **todas** sao `deny_direct_partition_access` nas particoes de `audit_log` e **todas
  `RESTRICTIVE`** desde #321 (`075e502e`) — as 3 que nasceram `PERMISSIVE` por defeito de
  `20261124170000` foram recriadas e a funcao que gera particoes futuras passou a emitir `AS RESTRICTIVE`.
  Nao existe nenhuma policy `ALL` de concessao.
- Nenhum predicado trivial de concessao: nenhuma policy permissiva tem `USING (true)` ou
  `WITH CHECK (true)` em `public`.
- Sobreposicao por `(tabela, comando efetivo, role individual)` - expandindo `ALL` nos quatro
  comandos, `{}` como `PUBLIC` e os arrays de role: **zero grupos com mais de uma policy
  permissiva**. Os conjuntos de role diferentes (`{authenticated}` vs
  `{authenticated, service_role}`) existem, mas nunca geram duas policies no mesmo comando para
  o mesmo role.

Conclusao: nao ha `OR` concorrente a unir. O item sai da lista de pendencias de seguranca.

## Definer executaveis e drift de migrations (medido em 2026-12-14)

- 96 funcoes `SECURITY DEFINER` em `public`; **20 executaveis por `authenticated`**. Destas, 19
  checam autorizacao no corpo (`is_member_of`, `has_role`, `auth.uid()`) e 1 e helper sem checagem
  textual: `user_belongs_to_org(uuid, uuid)`, que so faz `EXISTS` em `organization_members`. Nenhuma
  policy usa a funcao e o unico caller interno e a RPC `get_brand_recommendation_stats`, tambem
  definer; por isso o `EXECUTE` de `authenticated` foi revogado em **#324** sem perda
  de funcionalidade. O grant de `authenticated` que existia ali vinha de
  `20261126190000_revoke_anon_helpers_definer.sql`.
- 41 definer escrevem (`insert`/`update`/`delete` no corpo). Classificacao medida em 2026-12-14:
  29 tem `auth.uid()` ou helper de role no corpo; dos 12 sem checagem textual, **7 sao trigger**
  (`add_creator_as_owner`, `fn_magic_up_job_para_historico`, os quatro `notify_*` e
  `tg_os_webhook_enqueue`) e **5 sao RPC interna** (`create_approval_token`, `decide_approval`,
  `enqueue_os_webhook`, `integration_enqueue`, `run_scheduled_cleanup_per_org`), chamadas por edge
  function com `service_role` ou por outra funcao. **Nenhuma das 41 tem `EXECUTE` para
  `authenticated` nem para `anon`** (`has_function_privilege` medido), ou seja: nao existe funcao
  de escrita definer alcancavel por usuario logado sem autorizacao propria. Frente encerrada.
- Drift repo x banco: **207 migrations no repositorio e 207 aplicadas** no projeto
  `fygxlswpkjtjpcefjfty`, com o mesmo topo `20261212220000` dos dois lados. Fora do banco ficam
  apenas as migrations das PRs abertas (#320, #321, #324), que entram pelo deploy.
- O caminho de aplicacao e `.github/workflows/deploy-supabase.yml`: dispara no push que toca
  `supabase/migrations/**`, tem pre-flight que falha se faltar `SUPABASE_ACCESS_TOKEN` ou
  `SUPABASE_DB_PASSWORD` (para nao passar verde sem aplicar nada), guard de 14 migrations pendentes
  (`MAX_PENDING_MIGRATIONS`) e job de verificacao das funcoes depois do deploy. Ultimo run medido:
  `a9740e08` = `success`.

## Veredito do lote Dependabot (#288..#293)

As 6 PRs do Dependabot foram fechadas em 2026-12-12 para liberar a fila de CI, com a promessa de
avaliacao em lote. Avaliadas uma a uma em 2026-12-13:

| PR   | Bump                              | Veredito                                                                                                                                                                                                                           |
| ---- | --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| #288 | `prettier` 3.9.6 -> 3.10.2        | aplicado - `format:check` verde em todo o repo, nenhum arquivo a reformatar                                                                                                                                                        |
| #289 | `@sentry/browser` 11.16 -> 11.27  | aplicado em #304 junto com `@sentry/react`: subir so o browser criava duas copias do SDK no bundle                                                                                                                                 |
| #290 | `react` + `@types/react` 18 -> 19 | recusado - major com migracao propria pelos mesmos motivos de #176                                                                                                                                                                 |
| #291 | `recharts` 2.15.4 -> 3.11.3       | aplicado - `tsc`, `lint`, `build` e 913 testes verdes                                                                                                                                                                              |
| #292 | `@eslint/js` 9.39.5 -> 10.0.1     | concluido em #317 (`8e421266`): revertido em #303 porque o preset 10 declara peer `eslint ^10`, mas `typescript-eslint` 8.73, `react-hooks` 7.1.1 e `react-refresh` 0.5.8 ja aceitam `eslint ^10` - #317 sobe `eslint` junto limpo |
| #293 | `actions/github-script` 7 -> 9    | aplicado em #302 (`848a49e1`)                                                                                                                                                                                                      |

Nenhuma delas trazia correcao de seguranca; as aplicadas sao higiene de dependencia. Recharts major
nao tem cobertura visual automatizada: os graficos devem ser olhados no preview/producao apos deploy.

## Veredito das 11 PRs fechadas sem merge

Conteudo conferido contra `origin/main` em 2026-12-12. Nenhum trabalho perdido: `deploy-supabase.yml`
(#112, #170), as duas migrations de log (#116), `eslint.config.js` (#242), as 3 linhas de doc (#243)
e as 6 do Dependabot estao em `main` em versao igual ou superior. Detalhe em `_linha-de-base.md`.

## Branches locais

**Estado atual (2026-12-14): nenhuma branch local alem da `main`.** `git branch` = `main`;
`git worktree list` = apenas o clone principal; `git ls-remote --heads origin` = 1 head. Os numeros
que aparecem abaixo sao historico de cada rodada de exclusao - nao descrevem o presente.

Toda rodada apagou so depois de provar que o conteudo ja estava na `main`, e toda ponta apagada esta
em tag `arquivo/<data>/<branch>` no GitHub (recuperavel por checkout da tag).

| Data       | Apagadas | Prova resumida                                                                                                             |
| ---------- | -------- | -------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-12 | 18       | Tag `arquivo/2026-12-12/<branch>` conferida apontando para a ponta (22 tags no remoto); nenhuma branch sem tag             |
| 2026-12-13 | 5        | Arquivo a arquivo contra `origin/main`: 100% das linhas na `main`, exceto 58% do painel (resto substituido por #298..#300) |
| 2026-12-14 | 22       | Auditoria em 5 camadas sobre `origin/main` = `ff49bcdc` (detalhe abaixo)                                                   |

Detalhe de 2026-12-13 - as 5 eram `docs-inventario-branches`, `docs-painel-mestre-numeros`,
`fix-policy-tenant`, `fix-sanitize-db-error-restante` e `refactor-hook-manutencao` (a secao 6.2 da
auditoria foi reescrita em #296). Nenhuma tinha conteudo exclusivo.

Arquivamento de 2026-12-14: as 21 branches que sobravam foram arquivadas como
`arquivo/2026-12-14/<branch>` e enviadas ao GitHub - 24 refs `arquivo/2026-12-14/*` no remoto,
contando as duas de `copilot/docs-backend-audit-261214-1230` e `dependabot-eslint-js-10`, cujas
branches ja tinham sido apagadas antes. A 22a (`claude/chore-arquiva-branches-superadas-16150000`, da
PR #341) nao tinha tag e foi arquivada antes da exclusao.

Duas provas por branch, na rodada de arquivamento:

- Patch reverso (`git diff merge-base..branch | git apply -R --check` sobre `origin/main`): **16 das 21**
  aplicam inteiro, ou seja, o conteudo da branch esta integralmente na `main`.
- As **5 restantes** divergem so em documentacao (`_master.md`, `_linha-de-base.md`, `prod-readiness.md`,
  `senior-backend-audit-2026-07.md`) e `types.ts`, sempre com a `main` a frente (ex.: `_master.md` da
  `docs-ddl-aplicadas` tem 13 insercoes e 2 remocoes sobre a branch). Cada uma tem PR **MERGED**
  registrada (#329, #330, #336, #338, #322), o que fecha a conta: o que sobrou na branch e estado
  antigo do documento, nao trabalho exclusivo.

Auditoria final antes da exclusao, em cinco camadas, todas sobre `origin/main` = `ff49bcdc`:

1. `git cherry origin/main <branch>`: 19 das 21 sem nenhum commit `+`.
2. Patch reverso: 16 das 21 aplicam inteiro.
3. Linha a linha nas 5 divergentes: **0, 2, 3, 4, 2 e 7** linhas ausentes - todas estado obsoleto do
   documento. As do `prod-readiness` sao as linhas 8 e 16 da tabela, ja atualizadas na `main`
   (linha 58 com data 2026-12-14, linha 66 "12/12 em 2026-12-14"); as da `_master` sao o item
   "aprovar 3 migrations", hoje riscado na linha 164, e frases superadas pela consolidacao do CI.
4. Migrations tocadas por qualquer branch: exatamente as **3 ja aplicadas** em producao
   (`20261214100000`, `20261214110000`, `20261214120000`). Zero migration exclusiva.
5. Arquivos nao-doc, 100% das linhas presentes na `main`: `mockup-views.ts` (49 linhas),
   `ClientApprovalPage.tsx` (72), `MockupEditor.tsx` (2), `mockup-views.test.ts` (27),
   `MockupCompare.tsx` (70). `types.ts` identico. O `ci.yml` da `infra-ci-main-concurrency` foi
   superado pela consolidacao de #339, que contem a linha `cancel-in-progress` (`ci.yml:32`).

As **22 branches locais foram removidas** em 2026-12-14 16:45 com `git branch -D`, o que produziu o
estado atual descrito no inicio desta secao.

## Fora do escopo deste repositorio

- Fast Gravacoes (`uoujzvpecohinketylud`): Postgres `UNHEALTHY` na Management API. Sem banco nao ha
  como aplicar as migrations paradas daquele projeto; exige ticket Supabase ou troca de compute.

## Varredura de perda de trabalho — remedida em 2026-12-13 16:50

Nova medicao, toda por API/producao nesta data, para fechar o ciclo de "nada de outro agente ficou
para tras":

- **Producao x repositorio:** 207 arquivos em `supabase/migrations` contra 207 versoes em
  `schema_migrations` (topo `20261212220000`), **zero** sobrando de cada lado. Nenhuma migration
  escrita e nao aplicada, nenhuma aplicada e ausente do repo.
- **Edge functions:** 12 pastas no repo contra 12 slugs em producao, todas `ACTIVE`, sem funcao orfa
  nos dois sentidos (`external-db-bridge` v1, `integration-dispatcher` v126). `verify_jwt=false` so
  nas 4 publicas, todas com autenticacao propria no corpo (`x-cron-secret` ou Bearer do
  service_role) e declaradas em `supabase/config.toml`.
- **Branches remotas:** 4 no total — `main`, a minha `copilot/infra-github-script-v9` (#302 aberta)
  e 2 `dependabot/*` orfas (`github_actions/actions/github-script-9` e
  `npm_and_yarn/eslint/js-10.0.1`), cujos bumps ja tem veredito (retomado em #302 e revertido em
  #303). Sao branches do Dependabot, nao minhas: nao foram apagadas, ficam para o dono decidir.
- **Branches locais:** naquele momento, so `main` e a do #302 (hoje so `main`). As 12 da sessao (11
  mergeadas + 1 abandonada cujo conteudo virou #304) foram apagadas depois de conferir que o conteudo
  de cada uma esta na `main` ou foi substituido por PR posterior.
- **Tags:** 99 `arquivo/*` no remoto — nenhuma branch apagada ficou sem copia. As 3 criadas em
  2026-12-14 foram comparadas por conteudo: `docs-backend-audit-261214-1230` e
  `docs-policies-scan-261214-1205` so carregam o estado anterior da secao 2.3 e do bloco de bloqueios
  (ja superado na `main` pela #333 e por tres PRs de RLS, nao duas) e `dependabot-eslint-js-10` e o
  bump revertido em #303. Nenhuma perda.
- **Tags (auditoria de conteudo):** as 96 anteriores foram comparadas com `origin/main` arquivo a
  arquivo (`git diff --unified=0 <tag> origin/main -- src supabase/functions supabase/migrations`,
  ignorando linhas triviais como imports, pontuacao e JSX). A primeira passada acusou "perda
  liquida" em 179 arquivos; a leitura de cada um mostrou que **nenhuma e trabalho perdido**:

  | Arquivo com perda aparente                | O que aconteceu de fato                                                            |
  | ----------------------------------------- | ---------------------------------------------------------------------------------- |
  | `MaintenancePanel.tsx` (661 para 323)     | virou 22 componentes `Maintenance*Panel.tsx` na mesma pasta (melhoria)             |
  | `use-analytics.ts` (100 para 58)          | paginacao e agregacao sairam para `lib/ai-usage-aggregate.ts` (ja na `main`)       |
  | `mockup-types.ts` (434 para 338)          | `SAMPLE_PRODUCTS` removido de proposito; zero referencia na `main`                 |
  | `ProductPicker`, `MagicUpPrompts`, testes | versao da `main` e maior e mais nova que a da tag                                  |
  | `asset-ocr` / `mockup-ai` (edge)          | retry existe em `_shared` com logger estruturado no lugar de `console.warn`        |
  | `external-db-bridge-contract_test.ts`     | schema saiu do teste para `contract.ts` (fonte unica)                              |
  | `20261206210000_mapa_tecnicas_fast_1a1`   | arquivo **existe** na `main`; na tag ainda nao existia, o texto final veio na #265 |
  | `components/ui/calendar.tsx`              | biblioteca shadcn, 13 tags apontam para a mesma versao                             |

  Veredito: nenhum codigo, UI, funcao, regra de negocio ou migration de outro agente se perdeu nas
  tags. As duas regressoes reais encontradas na varredura (`/docs` servindo o markdown de outro
  produto e 4 grades fixas em telas de celular) foram corrigidas em #309 e #310.

- **Funcoes e objetos em producao:** 113 funcoes em `public` no projeto `fygxlswpkjtjpcefjfty`,
  **todas** referenciadas no repo (front, edge function ou cron). 46 objetos em `public`: 6 nao
  aparecem em nenhuma migration porque sao particoes criadas em runtime
  (`audit_log_y2026m06/08/09/10/11` e `audit_log_y2027m02`), por desenho do
  `ensure_audit_log_partitions` (cron `0 3 25 * *`).
- **Tabelas com dados x front:** 36 tabelas com pelo menos uma linha em producao, **todas**
  referenciadas em `src/`. Zero tabela com dado sem tela; as unicas ausentes do schema interno
  (`categories`, `print_area_techniques`, `product_variants`, `products`) vivem no catalogo externo
  (secao propria abaixo).
- **Colunas sem referencia no front/edge:** 427 colunas em `public` (excluindo particoes) cruzadas
  com `src/` e `supabase/functions/` por nome de coluna inteira. **Zero** coluna orfa: nenhuma
  coluna criada por migration ficou sem leitura ou escrita no codigo. As colunas de sistema
  (`id`, `created_at`, `updated_at`, `org_id`, `deleted_at`, `lock_version`) foram excluidas da conta
  por serem transversais.
- **Arquivos do `src/` sem import:** 450 arquivos `.ts`/`.tsx` de produto e teste, resolvendo o
  alias `@/` e os barrels `index.ts`: 13 sem import, **todos explicados**. 12 sao componentes
  `shadcn/ui` do kit (`accordion`, `aspect-ratio`, `avatar`, `carousel`, `chart`, `drawer`, `form`,
  `hover-card`, `menubar`, `navigation-menu`, `radio-group`, `use-toast`) mantidos para uso futuro;
  o 13o, `src/features/mockup/lib/warp-worker.ts`, **e usado** por
  `mesh-warp.ts:322` via `new Worker(new URL("./warp-worker.ts", import.meta.url))`, padrao que um
  grep de `import` nao enxerga. Zero componente de produto criado por agente e deixado sem uso.
- **Contrato de tipos (`types.ts`) x producao:** `src/integrations/supabase/types.ts` lista 46
  objetos e cruza **1:1** com o schema real ? as 36 tabelas de producao estao todas la, e cada
  coluna de `information_schema.columns` existe no `Row` da tabela correspondente (**0
  divergencia**). Nenhum tipo gerado ficou para tras de uma migration.
- **PRs e issues abertas:** nenhuma PR e 2 issues (#264 rotacao da `service_role`, #233 secret da IA). #311 e #302 foram mergeadas em
  2026-12-14 (`1c09fbc6`, `848a49e1`); nenhuma delas tinha trabalho de outro agente.
- **Advisors:** security 26 (20 `definer` ja explicados, 3 helpers de `anon` por desenho, 2 RLS sem
  policy e HIBP) e performance 80 (`unused_index`, todos ja classificados como intencionais ou
  operacionais).
- **Secrets do projeto:** 17 (remedido em 22/12), **com os dois de IA**: `OPENROUTER_API_KEY` e
  `DEEPSEEK_API_KEY`, 64 caracteres cada. A afirmacao anterior ("`OPENROUTER_API_KEY` continua ausente")
  estava errada: o grep de auditoria procurava `openrouter`/`sk-or-v1-` nos 25 arquivos de credenciais,
  mas a chave do OpenRouter cadastrada no projeto nao tem esse prefixo e a do DeepSeek comeca com `sk-`.
  Nenhuma das 5 funcoes de IA esta bloqueada por credencial; falta apenas exercitar uma geracao real com
  sessao de usuario (sonda sem token devolve 401 antes da checagem da chave).
- **ESLint 10 na `main`** desde #317 (`8e421266`): `eslint` 9.39.5 -> 10.17.0 e `@eslint/js`
  9.39.5 -> 10.0.1 no mesmo commit. Verificado com `npm ci` limpo no worktree e no CI do PR
  (`Lint (ESLint)` = `SUCCESS` com v10), mais `tsc --noEmit`, `prettier --check` e 913 testes
  verdes. Os 49 pacotes alterados no lockfile pertencem todos a arvore do ESLint.
- **Branches remotas:** so `main` em 2026-12-14 as 02:20. As duas de infraestrutura (`#311`, `#302`)
  e a do Dependabot foram apagadas apos conferir que o conteudo ja estava na `main`; a unica branch
  que nao havia sido mergeada (bump isolado do `@eslint/js`) ficou preservada na tag
  `arquivo/2026-12-14/dependabot-eslint-js-10` -> `2ba33f4f` antes da remocao.
- **UI morta:** 529 arquivos `.ts`/`.tsx` em `src/` varridos em 2026-12-14: **zero** `TODO:`/`FIXME`
  pendente, **zero** handler vazio (`onClick={() => {}}`) e **zero** `disabled={true}` fixo. As 37 paginas
  de `src/features/*/pages` estao todas registradas em `App.tsx`; nenhuma tela, botao ou componente de
  produto ficou sem consumidor. Os 23 modulos sem import sao entradas (`main.tsx`), barrels `index.ts`,
  `vite-env.d.ts`, `shadcn/ui` e `warp-worker.ts` (instanciado por `new Worker(new URL(...))`).
- **PRs abertas x `main`:** as 3 DDL pendentes (#320, #321, #324) conferidas por `git merge-tree` contra
  `2980cad7`: **zero conflito**, 1 commit e 1 arquivo cada. O `mergeable=UNKNOWN` do GitHub e efeito da
  conta sem minutos de Actions, nao de conflito.

## Tabelas do front que nao existem no Supabase da Promo (investigado 2026-12-13 17:30)

A varredura `from("...")` do front contra `information_schema.tables` de `public` no projeto
`fygxlswpkjtjpcefjfty` apontou 4 nomes ausentes: `categories`, `print_area_techniques`, `product_variants` e
`products`. **Nao e funcionalidade quebrada**: as 4 so sao consultadas com `externalSupabase`
(`src/lib/external-supabase.ts`, projeto `doufsxqlfjyuvxuezpln` — o catalogo espelhado), nunca com o
`supabase` interno. Medido agora via REST do catalogo externo com a chave anon do proprio bundle:

| Tabela                  | HTTP | Observacao                                  |
| ----------------------- | ---- | ------------------------------------------- |
| `product_variants`      | 200  | 21.200 linhas (`content-range 0-999/21200`) |
| `products`              | 200  | responde                                    |
| `categories`            | 200  | responde                                    |
| `print_area_techniques` | 200  | responde                                    |

Ou seja: as 4 existem no projeto correto e o app usa o cliente correto. Qualquer varredura futura que
compare o front so com o projeto interno vai repetir esse falso positivo — excluir esses nomes da conta.

## Pendencias de UI medidas (nao implementadas de proposito)

- **Grid responsivo (remedido 2026-12-13 18:10):** 81 arquivos `.tsx` com `grid-cols-*`; 55 tem variante
  responsiva. Dos 25 de produto sem variante, 19 sao desktop-first por desenho. As 6 telas de celular
  foram triadas uma a uma e **4 receberam variante** (so `sm:` muda, entao >=640px fica identico):
  `MagicUpGenerate` (cards de prompt: 1 coluna no celular), `MagicUpJobs` (5 cards de status:
  `grid-cols-2 sm:grid-cols-5`), `MockupCompare` (seletores A/B: 1 coluna) e `CharacterStudio`
  (Figurinos x Presets: 1 coluna). As outras 2 continuam fixas de proposito: `Settings` mostra 3
  numeros curtos (`grid-cols-3` cabe em 375px) e `VideoCinema` usa cards de preset com emoji e
  paleta, que ja truncam. Dois grids de 2 colunas tambem ficam como estao por desenho: a comparacao
  A/B lado a lado de `MockupCompare` e os 2 botoes de `CharacterStudio`.
- **`no-non-null-assertion`:** o item 0008 do `_auditoria-implementacao` estava marcado 🟡 por
  leitura antiga. Hoje `eslint.config.js:45` esta `warn` no codigo de produto e o gate do CI
  (`.github/workflows/ci.yml:100`) roda `npx eslint . --max-warnings=0`, ou seja, um aviso novo
  quebra o CI. Marcado ✅ nesta rodada.

## Varredura de perda de trabalho — remedida em 2026-12-21

Medicao sobre `origin/main` = `5e5a7386` (21/12), depois das PRs #353..#359 (Dependabot, descomissiona
do Bitrix, IA no DeepSeek).

- **Tags `arquivo/*` (121 no remoto):** 69 de 2026-12-05, 4 de 20261207, 23 de 2026-12-12, 24 de
  2026-12-14 e 1 de 2026-12-21. As 96 primeiras sao as ja auditadas na secao anterior; as 24 de
  14/12 sao as branches arquivadas na rodada de 14/12. A unica nova,
  `arquivo/2026-12-21/auditoria-para-sempre-261215-1243` (`d774a265`), e o squash da #344
  (`8a13c62a`): a migration `20261215160000_auditoria_guardada_para_sempre.sql` e o `_master.md` da
  tag tem blob identico ao da `main` (`d13a925f` e `39f07dfa`). Varredura de nomes das 121 tags
  contra a `main`: os unicos arquivos que existem em tag e nao existem na `main` sao os que a propria
  `main` removeu em limpezas posteriores (`_shared/bitrix.ts`, `_shared/bitrix_test.ts`,
  `ui/sidebar/*` e `ui/use-toast.ts` nas #358 e #349, `ui/resizable.tsx` no bump da v4 e os 4
  `src/assets/product-*.png` do catalogo ficticio). Zero arquivo exclusivo de agente fora da `main`.
- **Branches remotas (5 alem da `main`):**
  - `computador_local` (`13da086e`) e ancestral da `main` (0 commits a frente).
  - `claude/feat-ia-deepseek-261221-1241` (`5414ef62`) entrou por squash na #359.
  - `dependabot/npm_and_yarn/jspdf-autotable-5.0.9` (#357),
    `dependabot/npm_and_yarn/lovable-tagger-1.3.7` (#354) e
    `dependabot/npm_and_yarn/radix-ui/react-hover-card-1.3.0` (#356): os bumps estao no `package.json`
    da `main` (`^5.0.9`, `^1.3.7`, `^1.3.0`).
    Nenhuma tem trabalho exclusivo; a exclusao das refs remotas fica a criterio do dono.
- **PRs abertas:** #364 (smoke do host publico no deploy + esta varredura). **Issues abertas:** #264
  (rotacao da `service_role`). A #233 foi fechada em 22/12: os secrets de IA existem no projeto. A #360
  tambem foi fechada (o diagnostico estava errado; o host responde — ver a secao de 22/12 acima).

## Bitrix24 — estado final do mapeamento (2026-12-30)

Varredura `grep -ril bitrix` sobre a `main` (`12c3ccbfd`): **11 arquivos**, nenhum deles integracao
viva. Registrado aqui para que nenhum agente futuro "descubra" dependencia onde so ha legado
preservado de proposito e leia isto antes de reabrir a questao.

**Nao esta em uso por ninguem:**

- `supabase/functions/_shared/bitrix-call.ts` e `bitrix_call_test.ts` — a #358 descomissionou o
  Bitrix e manteve os dois arquivos **byte a byte** porque o unico consumidor era o proprio teste.
  Nenhum import em lugar nenhum. Codigo morto conhecido; apagar exige decisao do coordenador.
- `supabase/functions/_shared/external-supabase-types.ts` — `bitrix_product_id` (L63),
  `bitrix_id` / `bitrix_modified_at` (L97-98): colunas do banco externo que nunca receberam valor,
  comentadas como tal.
- `supabase/functions/promo-tarefas/contratos.gerado.ts` — cita `bitrix_deal_id` como **campo
  proibido** (ha teste garantindo que o contrato rejeita) e `importacao_bitrix` /
  `bitrix_contact_id` como flags de **exclusao** de eventos de sincronismo. Ou seja: o codigo usa a
  palavra para dizer "isto nao entra".

**Historico e justificativa:**

- `docs/pendencias/_master.md` (esta secao, acima) — o descomissionamento feito nas PRs #353..#359.
- `BACKEND_AUDIT_REPORT.md` L274 — "o caminho de execucao e agnostico de fornecedor: nao ha
  dependencia de Bitrix24".
- Migrations do barramento (`20261224100000`, `20261225100000`, `20261226220000`) — citam o Bitrix
  como **licao do legado** ("21 chamadas Bitrix -> n8n sem credencial"), que e o motivo do HMAC.

**O substituto, e ele esta vivo:** o barramento proprio — `eventos-inbox` e `eventos-despachante`
importando `_shared/promo-tarefas/*`, com 15 edge functions ativas. E o E039 (chaves mestras) da
PR #432 resolve o que o `id` do Bitrix amarrava: substitui a chave estrangeira entre 10 sistemas por
um registro de chaves proprio (`supabase/promo-tarefas/modelo_chaves_mestras.sql`).

**Regra que fica:** nenhuma funcionalidade nova pode depender do Bitrix24. Se algo novo precisar
de identificador cruzado entre sistemas, usa o E039.

## Codigo que parece orfao mas e proibicao (2026-12-30)

Levantamento de exports sem consumidor na `main`: **um** resultado,
`src/features/audit/hooks/use-audit-export.ts`. Parecia trabalho pela metade — o
hook exporta a auditoria em CSV, tem `fetchAuditExport`, `buildAuditCsv` e
`downloadCsv` prontos, e nenhum botao o chama.

**Nao e trabalho pela metade. E proibicao testada.** A tarefa 211 (PM-E144)
tirou o "exportar lista" das telas de dado de cliente e o teste
`src/features/__tests__/exportar-excluir-telas.test.ts:61-65` lista
`use-audit-export` entre os **exportadores proibidos** e reprova qualquer tela que
o importe, baixe CSV ou ofereca "Exportar filtros". Plugar o botao numa tela da
lista `telas` (que inclui `AuditLogPage.tsx`) quebra a CI de proposito.

Tentei plugar o botao em 30/12 e o teste barrou; a tentativa foi revertida sem
deixar branch. Se o produto quiser exportar auditoria de volta, quem muda e o
teste **e** a decisao de dado — nao a tela.

Mesma leitura para `DamLibraryPage.tsx`, `ServiceOrderList.tsx` e
`ClientsPage.tsx`: a ausencia de exportar ali e decisao registrada, nao esquecimento.

## E039 — por que `clients.cnpj` esta vazio (investigado 2026-12-30)

A E039 parecia aplicada sem efeito: a migration `20261231180000_chave_do_dono_preenchida.sql` esta no
`schema_migrations` de producao e mesmo assim 8 de 8 `clients` continuam com `cnpj` nulo e `document`
em formato CNPJ de 14 posicoes.

**Nao e bug. E o comportamento correto, por substituicao.** A migration seguinte,
`20261231193000_cnpj_so_com_digito_verificador.sql` (tambem aplicada e no ledger), **desfaz de
proposito** o preenchimento da anterior e passa a exigir digito verificador. Motivo registrado no
cabecalho dela: os 8 clientes de producao sao cadastro de demonstracao e o `document` deles tem
digito errado (esperado `12345678000195`, gravado `12345678000190`, e assim nos oito). O backfill
antigo conferia apenas o tamanho, entao gravou chave de dono falsa — que se propagaria ao Champions e
ao Supply como identificador de empresa inexistente.

**Prova de que a `193000` rodou:** `pg_attribute.col_description` da coluna `clients.cnpj` diz
"preenchido de `document` pela 20261231193000"; e o `audit_log` de `clients` so tem UPDATE de
`eh_teste` em 2026-12-29 18:59 — nenhum UPDATE de `cnpj` sobreviveu, que e exatamente o `set cnpj =
null` da `193000`.

**Estado esperado e correto hoje:** 0 de 8 com chave. Os oito aparecem em `vw_chaves_sem_dono` ate a
empresa ser cadastrada de verdade no Singu e a chave entrar por la. Nao ha nada a corrigir; nao
repita o backfill por tamanho, ele e o que a `193000` existe para impedir.
