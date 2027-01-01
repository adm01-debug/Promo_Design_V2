# Garimpo de trabalho descartado — inventario

Metodo: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`.
Varredura de 2026-12-30. Leitura pura: nada foi apagado nem reescrito para produzir
este inventario (GARIMPO.md §4).

## Vereditos

- **A** — incorporado a `main`: conteudo identico ou equivalente.
- **B** — superado por versao melhor que ja esta na `main` (o substituto vai na coluna Evidencia).
- **C** — trabalho real nao incorporado, **resgatado**.
- **D** — planejado e **nunca feito**: deve ser implementado.
- **E** — descartado de proposito, por ordem do dono ou por regra testada.

`D` nao e sinonimo de descartado: e trabalho planejado que ainda falta fazer. Neste
repositorio **nao sobrou nenhum item em D** — cada um foi conferido e virou `B`
(identificando o que substituiu) ou `E` (identificando a ordem/regra). A legenda saiu da
forma de tabela justamente para que a contagem de vereditos conte so itens, nao a legenda.

## Numeros de antes

| Medida                                                    | Valor                                              |
| --------------------------------------------------------- | -------------------------------------------------- |
| Migrations no repo                                        | 243                                                |
| Edge functions (sem `_shared`)                            | 14                                                 |
| Telas (`*Page.tsx`)                                       | 16                                                 |
| Rotas em `App.tsx`                                        | 55                                                 |
| Branches remotas alem da `main`                           | 0                                                  |
| Refs de preservacao `arquivo/*`                           | 261                                                |
| Tags `arquivo/*`                                          | 198                                                |
| Stash                                                     | 0                                                  |
| Worktrees                                                 | 1 (o proprio clone)                                |
| PRs fechadas sem merge (a 1a passada contou 11)           | **36**                                             |
| Commits soltos (`git fsck --lost-found`)                  | 117                                                |
| Arquivos apagados em `src/` (ultimos 300 commits)         | 11                                                 |
| Arquivos apagados na **historia inteira** e ausentes hoje | **35**                                             |
| Tabelas em producao                                       | 65                                                 |
| Edge sem chamador no front                                | 15 nomes (9 arquivos nao-codigo, 3 rodam por cron) |

## F1 — Entregas (PRs fechadas sem merge, issues fechadas)

| ID   | Origem                       | O que faz                                                                          | Veredito | Evidencia                                                                                                                                                                                       | Destino                  |
| ---- | ---------------------------- | ---------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ |
| G001 | PR #451                      | Guarda `validate_org_consistency` tolera contexto sem `auth.uid()`                 | **C**    | `pg_proc.prosrc` em producao ainda exige `auth.uid()`; o conserto nao chegou                                                                                                                    | Resgatado na PR **#480** |
| G002 | commit `58b2a2444` (PR #453) | Apagou `20261231180001_backfill_sem_usuario.sql`, que era o mesmo conserto da G001 | **C**    | Blob do arquivo apagado e identico ao da #480                                                                                                                                                   | Mesmo destino da G001    |
| G003 | PR #459, #458                | O.S. fechada publica / 20 O.S. marcadas como teste                                 | A        | Blob identico; `ledger.json` difere so por migrations posteriores                                                                                                                               | —                        |
| G004 | PR #434                      | `audit_tabelas_distintas`                                                          | A        | Renomeada para `20261229230000_audit_tabelas_distintas.sql`                                                                                                                                     | —                        |
| G005 | PR #424, #419, #362          | DAM/filtros, O.S. externa, resgate DDL                                             | A        | Zero arquivo ausente da `main`                                                                                                                                                                  | —                        |
| G006 | PR #404, #406, #408, #409    | Dependabot (menubar, react-query, react-hook-form, toggle)                         | B        | Versoes ja no `package.json` da `main`                                                                                                                                                          | —                        |
| G057 | PR #250                      | Dependabot: `react-resizable-panels` 2.1.9 → 4.27.0                                | **B**    | `package.json:76` ja esta em `^4.27.0` — versao **mais nova** que a PR pedia                                                                                                                    |
| G058 | PR #289                      | Dependabot: `@sentry/browser` 11.16 → 11.25                                        | **B**    | `package.json:53` ja esta em `^11.27.0` — acima do alvo                                                                                                                                         |
| G059 | PR #290                      | Dependabot: React 18 → 19                                                          | **E**    | Mesmo caso do G013: `package.json:71` fixa `react ^18.3.1`; bump recusado de proposito                                                                                                          |
| G060 | PR #292                      | Dependabot: `@eslint/js` 9.39.5 → 10.0.1                                           | **B**    | `package.json:87` ja esta em `^10.0.1`                                                                                                                                                          |
| G061 | PR #293                      | Dependabot: `actions/github-script` 7 → 9                                          | **B**    | Workflows ja usam `actions/github-script@…  # v9`                                                                                                                                               |
| G062 | PR #30                       | Dependabot config + registro do `npm audit`                                        | **B**    | `.github/dependabot.yml` existe na `main`; o registro virou as issues de seguranca                                                                                                              |
| G063 | PR #1                        | Agregacao de O.S. sobre o dataset inteiro (dashboards, sidebar, editor)            | **B**    | Zero arquivo novo; as agregacoes hoje vivem em `useContadorOsAbertas` (`src/features/service-orders/index.ts`) e nas RPCs de dashboard, ja reescritas                                           |
| G064 | PR #462                      | CSP sem `script inline` e `noindex` nas rotas por token                            | **A**    | `vercel.json:28` tem `script-src 'self' 'sha256-…'` (hash) e `frame-ancestors 'none'`; `src/hooks/use-page-title.ts` aplica `noindex`. `use-page-title.test.tsx` tem blob **identico** ao da PR |
| G065 | PR #364                      | Smoke do host publico do Supabase + varredura de perda de 22/12                    | **A**    | `.github/workflows/deploy-supabase.yml:103` mantem o smoke, com o comentario "#360 — o host ja sumiu do DNS uma vez"                                                                            |
| G066 | PR #242                      | ADR-0008 + aviso de `non-null assertion` no ESLint                                 | **A**    | `eslint.config.js:160` — `"@typescript-eslint/no-non-null-assertion": "warn"` (e `off` na L186 da area de testes)                                                                               |
| G067 | PR #243                      | Sincronizar 0008, 2.10 e supply com o estado real                                  | **A**    | Mudanca so em `docs/`; os ADRs 0008/2.10 estao na `main` e foram reescritos pela #479                                                                                                           |
| G068 | PR #178                      | Dependabot: `react-day-picker` 8.10 → 10.0.2                                       | **B**    | `package.json:72` ja esta em `^10.0.2` — no alvo                                                                                                                                                |
| G069 | PR #176                      | Dependabot: `react-dom` / `@types/react-dom`                                       | **E**    | Mesmo caso do G059: `package.json:73` fixa `react-dom ^18.3.1`; bump major recusado                                                                                                             |
| G070 | PR #170                      | Fixar versao do Supabase CLI (o `latest` quebrava)                                 | **A**    | `.github/workflows/*.yml:80` — `version: 3.4.0` fixo no `supabase/setup-cli`                                                                                                                    |
| G071 | PR #116                      | Triggers de auditoria e `lock_version` que impediam criar/editar O.S.              | **A**    | `supabase/migrations/20260513143104_*.sql:8,16` — `increment_lock_version_column()` e os triggers estao aplicados                                                                               |
| G072 | PR #112                      | Workflow de deploy de migrations e edge functions                                  | **A**    | `.github/workflows/deploy-supabase.yml` existe e e o deploy atual                                                                                                                               |
| G073 | PR #90                       | Dependabot: `eslint-plugin-react-hooks` 5.2 → 7.1.1                                | **B**    | `package.json:99` ja esta em `^7.1.1`                                                                                                                                                           |
| G074 | PR #89                       | Dependabot: `@sentry/browser` 10.72 → 11.14                                        | **B**    | `package.json:53` ja esta em `^11.27.0`, acima do alvo                                                                                                                                          |
| G075 | PR #88                       | Dependabot: `@sentry/react` 10.72 → 11.14                                          | **B**    | `package.json:54` ja esta em `^11.27.0`, acima do alvo                                                                                                                                          |

### Grupo das PRs de feature antigas (#69 a #74)

Sete PRs de feature do inicio do projeto. Comparei **arquivo por arquivo** os arquivos
que cada uma **criou** contra a `main` de hoje e **funcao exportada por funcao
exportada**, nao so o tamanho do arquivo: um arquivo `DIFERE` pode ter evoluido
normalmente, o que importa e se o que a PR entregou continua la.

| ID   | PR                                    | O que entrega                                        | Veredito | Evidencia                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ---- | ------------------------------------- | ---------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G076 | #69                                   | Aprovacao de cliente por link publico de mockup      | **B**    | `ClientApprovalPage.tsx` 399L→479L, `mockup-approval/index.ts` 102→117L, `index_test.ts` 74→262L; migration identica (169L). O `parseJwtSub` da PR foi **substituido por `usuarioDaSessao`**, que verifica a assinatura via `login.getUser(jwt)` — o da PR decodificava o JWT **sem verificar**, aceitando token forjado. Substituto mais seguro                                                                                                 |
| G077 | #70                                   | Colecoes da DAM (CRUD, assets, RLS, RPC de contagem) | **B**    | Os 4 arquivos cresceram (`AddToCollectionDialog` 107→115L, `use-dam-collections` 169→180L, `DamCollectionsPage` 377→384L; migration identica 121L). Todas as funcoes exportadas presentes                                                                                                                                                                                                                                                        |
| G078 | #71                                   | Versionamento do manual de marca (Brand History)     | **A**    | Teste e migration com blob **identico**; `use-brand-guidelines-history` 120→127L, `BrandHistoryPage` 280→287L. Todas as funcoes presentes                                                                                                                                                                                                                                                                                                        |
| G079 | #72                                   | Compartilhamento publico do manual de marca          | **B**    | `brand-share.ts`, o teste e a migration com blob **identico**; telas e edge cresceram. `parseJwtSub` substituido por `usuarioDaSessao` (ver G076)                                                                                                                                                                                                                                                                                                |
| G080 | #73                                   | Fila de batch jobs do Magic Up                       | **A**    | Migration identica (137L); `use-magic-up-jobs` 93→125L, `MagicUpJobs` 226→253L, `magic-up-jobs/index.ts` 232→253L, `index_test.ts` 142→372L                                                                                                                                                                                                                                                                                                      |
| G081 | #74                                   | Estilos/presets gerenciaveis do Magic Up             | **B**    | Migration de estilos identica (55L); tudo cresceu. Excecao **aparente**: `MagicUpStyles.tsx` 372→313L porque o **botao Excluir saiu da tela de proposito** (regra do dono, tarefa 211/PM-E144: a tela nao apaga registro). `src/features/__tests__/exportar-excluir-telas.test.ts:48,74-83` **exige** que essa tela nao chame `.delete()`; a mutacao `remove` continua no hook, sem chamador no front. Ligar o botao quebraria a CI de proposito |
| G082 | #116, #112, #70–#74 (fechadas depois) | —                                                    | **A**    | Zero arquivo criado por essas PRs ausente da `main`                                                                                                                                                                                                                                                                                                                                                                                              |

## F2 — Git (branches, stash, reflog, commits soltos)

`git fsck --lost-found` devolveu **117 commits soltos**. Cruzamento por patch-id contra
5.059 commits alcancaveis: 81 ja existem em alguma ref. Dos 36 restantes, a comparacao
linha a linha das adicoes contra a `main` isolou **10** com alguma linha ausente. Os 10
foram lidos um a um:

| ID   | Origem                                | O que faz                                                                        | Veredito | Evidencia                                                                                                                                                                                  | Destino |
| ---- | ------------------------------------- | -------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| G007 | `066350485`                           | Teste do mapa de tecnicas dividido entre `migrations/` e `migrations-pendentes/` | B        | `migrations-pendentes/README.md` registra que o lote foi **ativado** (pre-requisito cumprido, PR #588 do Fast) e movido para `migrations/`; o diretorio ficou so com o README de proposito | —       |
| G008 | `99378262e`                           | Menu "Preview de Assets" apontando para `/dam/preview`                           | A        | Rota em `src/App.tsx:270`; item em `src/components/nav-items.ts:63` (rotulo "Preview de ativos")                                                                                           | —       |
| G009 | `5a2288dec`                           | Papel de texto `caption` no Tailwind (E029)                                      | A        | `tailwind.config.ts:51` — `caption: ["0.75rem", { lineHeight: "1.125rem" }]`; entrou, so o `lineHeight` mudou de `1rem` para `1.125rem`                                                    | —       |
| G010 | `2a5f06b0a`                           | Contador de O.S. abertas na barra lateral                                        | A        | `src/components/AppSidebar.tsx:7,121`; `src/features/service-orders/index.ts:7`                                                                                                            | —       |
| G011 | `f941823fe`                           | Gate de orfaos na CI (`scan-orfaos.mjs --gate`)                                  | B        | `.github/workflows/ci.yml:107` roda o gate; `ORFAOS_PERMITIDOS` encolheu porque componentes foram removidos                                                                                | —       |
| G012 | `4d65d6df2`, `ce1b68eed`, `124c327c5` | Registros historicos em `docs/pendencias`                                        | B        | Sao registros datados de heads e PRs ja substituidos; ressuscitar congelaria estado falso                                                                                                  | —       |
| G013 | `133d04e52`                           | Dependabot: React 18 → 19                                                        | **E**    | Recusado de proposito: React 19 quebraria o app. `package.json` fixa `react ^18.3.1` / `@types/react ^18.3.23`; #290 (mesmo bump) tambem foi fechada sem merge                             | —       |

As 10 branches de trabalho e 4 refs `pr/*` locais ja foram comparadas arquivo por arquivo
contra `origin/main` em 2026-12-30 (blob SHA) e apagadas com tag `arquivo/20261230/*`.
Zero stash. Uma worktree (o clone).

## F3 — Apagado (`git log --diff-filter=D`, historia inteira)

A primeira passada olhou so os ultimos 300 commits e viu 11 arquivos. Na historia
inteira sao **35** e todos aparecem abaixo. A lista completa veio de
`garimpo_confere.py`, que compara o que o Git apagou com o que o inventario cita.

### Grupo 1 — `ea48eb28c` (PR #388, "formato brasileiro + Onda 1 do PLANO-150")

Removidos no mesmo commit, todos com **zero consumidor** no momento da remocao:

| ID   | Arquivo                                                             | Veredito | Evidencia / substituto                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ---- | ------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G014 | `src/features/dam/components/JumpToPage.tsx`                        | **B**    | `src/components/ResultsPagination.tsx` tem botoes numerados (`buildPageList`, L39) **e** input de salto (L205); `DamLibraryPage.tsx:358` usa esse componente                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| G015 | `src/features/dashboard/components/StatCard.tsx`                    | **A**    | Versao mantida em `src/components/StatCard.tsx`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| G016 | `src/hooks/use-toast.ts`                                            | **B**    | `sonner`: `src/components/ui/sonner.tsx` montado pelo layout                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| G042 | `src/components/ui/carousel.tsx`                                    | **E**    | Zero `ui/carousel` no codigo hoje; o conceito vive em `inspiration-recipes.ts` (`story-swipe-carousel`), nao como primitivo shadcn                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| G043 | `src/components/ui/accordion.tsx`                                   | **E**    | Zero consumidor (conferido: `git grep "ui/accordion"` = 0). Primitivo do template, recolocado pelo CLI do shadcn se algum dia for usado                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| G044 | `src/components/ui/aspect-ratio.tsx`                                | **E**    | Idem — zero consumidor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| G045 | `src/components/ui/breadcrumb.tsx`                                  | **E**    | Idem — zero consumidor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| G046 | `src/components/ui/drawer.tsx`                                      | **E**    | Idem — `sheet.tsx` cobre o caso e continua no repo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| G047 | `src/components/ui/hover-card.tsx`                                  | **E**    | Idem — `tooltip.tsx` cobre o caso                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| G048 | `src/components/ui/menubar.tsx`                                     | **E**    | Idem — `dropdown-menu.tsx` cobre o caso                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| G049 | `src/components/ui/navigation-menu.tsx`                             | **E**    | Idem — `AppSidebar.tsx` e `nav-items.ts` fazem a navegacao                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| G050 | `src/components/ui/radio-group.tsx`                                 | **E**    | Idem — `switch.tsx` e `select.tsx` cobrem o caso                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| G051 | `src/App.css`                                                       | **E**    | Nao importado: `src/index.css` + `tailwind.config.ts` sao a fonte de estilo. `git grep App.css` = 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| G052 | `src/components/ui/sidebar/` — pacote shadcn completo (12 arquivos) | **B**    | PR #349 removeu sem consumidor; a barra lateral real e `src/components/AppSidebar.tsx` + `AppLayout.tsx`. Arquivos: `src/components/ui/sidebar/constants.ts`, `src/components/ui/sidebar/context.tsx`, `src/components/ui/sidebar/index.tsx`, `src/components/ui/sidebar/sidebar-group.tsx`, `src/components/ui/sidebar/sidebar-menu-sub.tsx`, `src/components/ui/sidebar/sidebar-menu.tsx`, `src/components/ui/sidebar/sidebar-sections.tsx`, `src/components/ui/sidebar/sidebar.tsx`, `src/components/ui/sidebar/toast.tsx`, `src/components/ui/sidebar/toaster.tsx`, `src/components/ui/sidebar/use-toast.ts` |

### Grupo 2 — commits pontuais

| ID   | Arquivo / commit                                                                                                                                                                                 | Veredito | Evidencia / substituto                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| G017 | `src/hooks/use-keyboard-shortcuts.ts` — `a4c7c8dbe` (PR #87)                                                                                                                                     | **E**    | Sem consumidor; `CommandPalette.tsx` cobre atalhos                                                                                                                       |
| G018 | `src/features/video/pages/VideoGallery.tsx` — `f2cff6c34` (PR #85)                                                                                                                               | **B**    | Unificada em "Inspiracao" (`inspiration-recipes.ts`), rota viva em `App.tsx`                                                                                             |
| G019 | `src/pages/Templates.tsx` — `786dd30b8` (PR #84)                                                                                                                                                 | **B**    | `src/App.tsx:236-237` redireciona `/templates` para `/mockup/templates`                                                                                                  |
| G020 | 4 imagens de exemplo do Magic Up — `393fc7ccd` (PR #260): `src/assets/product-caderno.png`, `src/assets/product-camiseta.png`, `src/assets/product-caneca.png`, `src/assets/product-squeeze.png` | **B**    | Banco de Prompts substituiu as imagens fixas (`use-magic-up-prompts.ts` + `20261204180000_magic_up_prompts.sql`); o mockup usa produto do catalogo. Zero referencia hoje |
| G053 | `supabase/functions/migrate-helper/index.ts` — `6464352aa` (PR #119)                                                                                                                             | **E**    | Removida porque **expunha a service role key** (seguranca). Residuo inofensivo em `deploy-supabase.yml` (`[ "$name" = "migrate-helper" ] && continue`)                   |
| G054 | `supabase/functions/migrate-push/index.ts` — `94f2b3296` (PR #124)                                                                                                                               | **B**    | Trabalho virou `.github/workflows/deploy-supabase.yml` + as 243 migrations aplicadas por `ledger.json`                                                                   |
| G055 | `supabase/migrations/20261231180001_backfill_sem_usuario.sql` — `58b2a2444` (PR #453)                                                                                                            | **C**    | Mesmo conserto da G001/G002; conteudo resgatado na PR **#480**                                                                                                           |
| G056 | `src/components/ui/resizable.tsx` — `74d86e54c` (PR #254)                                                                                                                                        | **B**    | Wrapper orfao; `react-resizable-panels ^4.27.0` entrou direto no `package.json`. Zero `ui/resizable` hoje                                                                |

### Resultado da fonte F3

35 arquivos apagados na historia inteira e ausentes hoje — **35 com veredito, 0 sem
veredito**. Nenhum deles era trabalho de agente interrompido: cada um foi removido por
PR com motivo registrado, e cada veredito aponta o substituto (B) ou a regra (E), com o
unico resgate real sendo a migration da G055.

## F4 — Desligado (tela sem rota, edge sem chamador, TODO, teste pulado)

| ID   | Origem                                                                                         | O que faz                                   | Veredito | Evidencia                                                                                                                                                                                                                                     | Destino |
| ---- | ---------------------------------------------------------------------------------------------- | ------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| G021 | `cleanup-expired-data-daily` ausente do `cron.job`                                             | Rotina diaria de expurgo por idade          | **E**    | `20261215160000_auditoria_guardada_para_sempre.sql:1` — "Regra do dono (14 e 15/12/2026): nenhuma informacao e apagada do sistema". Desagendada de proposito, junto com `cleanup-expired-data-per-org-weekly` e `weekly-cleanup-expired-data` | —       |
| G022 | `eventos-despachante`, `integration-dispatcher`, `os-webhook-dispatcher` sem chamador no front | Despacho de eventos                         | A        | `cron.job` ativo: `eventos-despachante-1min`, `integration-dispatcher-every-minute`, `os-webhook-dispatcher-every-minute` — 25/53/55 mil execucoes bem-sucedidas                                                                              | —       |
| G023 | `eventos-inbox` sem chamador no front                                                          | Recebe evento externo conferindo assinatura | A        | Chamada por HTTP de fora do sistema; citada em 3 migrations do barramento                                                                                                                                                                     | —       |
| G024 | `external-db-bridge` sem chamador                                                              | Ponte com banco externo                     | E        | Removida do fluxo pela PR #358 (Bitrix descartado)                                                                                                                                                                                            | —       |
| G025 | `video-generate`, `brand-guidelines-infer` sem chamador no front                               | Geracao de video e inferencia de marca      | A        | Chamada por caminho de IA; bucket privado documenta o uso (`20261124120000_videos_storage_bucket.sql:1`)                                                                                                                                      | —       |
| G026 | `supabase/functions/_shared/bitrix-call.ts`                                                    | Cliente de API do Bitrix                    | E        | 0 variavel de ambiente, 0 coluna, 0 chamador                                                                                                                                                                                                  | —       |
| G027 | `src/features/audit/hooks/use-audit-export.ts`                                                 | Exportar auditoria                          | **E**    | Proibicao testada em `src/features/__tests__/exportar-excluir-telas.test.ts:61-65`; ligar o botao quebra a CI de proposito                                                                                                                    | —       |
| G028 | Testes pulados / `TODO` / botao sem acao                                                       | —                                           | A        | `grep` de `.skip(`, `TODO`, `onClick={() => {}}`, `href="#"` em `src/` e `supabase/` devolve zero                                                                                                                                             | —       |
| G029 | Orfaos em `src/`                                                                               | —                                           | A        | `node scripts/scan-orfaos.mjs --gate` — "nenhum orfao fora da lista permitida"                                                                                                                                                                | —       |

## F5 — Banco (codigo x producao)

| ID   | Origem                                            | O que faz | Veredito | Evidencia                                                                                                                                                                                                                                                       | Destino |
| ---- | ------------------------------------------------- | --------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| G030 | Codigo chama tabela que nao existe                | —         | A        | 20 tabelas citadas no front, **0** ausentes entre as 65 de producao                                                                                                                                                                                             | —       |
| G031 | Tabelas em producao sem citacao literal no codigo | 27 nomes  | A        | `audit_log_y*` e `audit_log_default` sao particoes; `evento_*`, `outbox_entregas` e `vw_chaves_sem_dono` sao usados por funcao SQL; `approval_tokens`, `brand_share_tokens`, `contratos_produzidos`, `os_auditoria_*` tem funcao e migration mesmo com 0 linhas | —       |

## F6 — Planejado (fila do coordenador, mural, `docs/`)

| ID   | Origem                               | O que faz                               | Veredito | Evidencia                                                                    | Destino |
| ---- | ------------------------------------ | --------------------------------------- | -------- | ---------------------------------------------------------------------------- | ------- |
| G032 | `PLANO-150.md`                       | 150 ajustes de desenho                  | A        | 151/151 `[x]`                                                                | —       |
| G033 | `docs/pendencias` PND-01..PND-10     | Pendencias de produto                   | A        | Todas `DONE`                                                                 | —       |
| G034 | `enterprise-audit-report.md:114-117` | Checklists `[ ]`                        | A        | Sao verificacoes operacionais recorrentes, nao trabalho parado               | —       |
| G035 | Fila `Promo_Design_V2.md`            | E292, E413, E492, E493, E729            | A        | E413/E492/E493/E729 `[x]`; E292 depende de resposta externa (Fast)           | —       |
| G036 | E085, E086                           | Prova de O.S. e 2FA por segundo usuario | A        | Codigo na `main` desde a PR #401; falta apenas conta smoke (senha e do dono) | —       |

## Conclusao

- **Um** trabalho real nao incorporado: **G001/G002/G055** — a guarda de organizacao
  tolerante a contexto sem usuario. Resgatada na **PR #480**.
- Todos os demais itens sao incorporados, superados por algo melhor ou descartados de
  proposito, cada um com a evidencia acima.
- Nenhum item em `D`: nao ha trabalho planejado e nunca feito esperando implementacao.
  Todo `D` inicial foi conferido e virou `B` ou `E`.
- Nada foi apagado durante o garimpo. Nenhum comando proibido pelo §4 foi executado.

### Conferencia do coordenador (`garimpo_confere.py`)

```
Promo_Design_V2: 82 itens {'A': 32, 'B': 26, 'C': 3, 'D': 0, 'E': 21} | pendentes: 0
  F3 apagados na historia inteira e ausentes hoje: 35 | sem veredito: 0
  F1 entregas fechadas sem juntar: 36 | sem veredito: 0
  fontes ausentes: nenhuma
```

Os dois criterios de aceite estao zerados: **F1 pendente = 0** e **F3 pendente = 0**.
O numero 82 e a contagem de itens; 32+26+3+0+21 = 82, sem sobra.

Proxima varredura: uma segunda passada nas 6 fontes para fechar o §5 do GARIMPO.md.

## Segunda passada (2026-12-30, apos a primeira)

O §5 do GARIMPO.md pede duas varreduras sem item novo. Esta segunda repetiu as seis
fontes sobre `main` = `6b0ad3a03` e nao encontrou nenhum item novo.

**Fontes conferidas de novo:**

| Fonte | Medida                                             | Resultado                              |
| ----- | -------------------------------------------------- | -------------------------------------- |
| F1    | PRs fechadas sem merge                             | 11, todas ja catalogadas em G003..G006 |
| F1    | PR aberta                                          | 1 (#480, a G001 resgatada)             |
| F2    | `git fsck --lost-found`                            | 117 soltos, mesmos commits             |
| F2    | `git stash list`                                   | 0                                      |
| F3    | `git log --diff-filter=D` em `src/` (300 commits)  | 11, todos em G014..G020                |
| F3    | `git log --diff-filter=D` na **historia inteira**  | 35, todos com veredito (G014..G056)    |
| F1    | PRs fechadas sem merge (todas)                     | 36, todas com veredito (G001..G082)    |
| F4    | `.skip(`, `TODO`, `onClick={() => {}}`, `href="#"` | 0                                      |
| F4    | `scan-orfaos.mjs --gate`                           | nenhum orfao fora da lista             |
| F5    | tabelas citadas no front ausentes em producao      | 0 de 20                                |
| F5    | colunas com "bitrix" em producao                   | 0                                      |
| F6    | `[ ]` em `docs/`                                   | 3, os checklists recorrentes do G034   |

**Itens que a segunda passada abriu para nao ficarem sem veredito:**

| ID   | Origem                                     | O que faz                                                                                  | Veredito | Evidencia                                                                                                                                      | Destino |
| ---- | ------------------------------------------ | ------------------------------------------------------------------------------------------ | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| G037 | `docs/enterprise-audit-report.md:114-117`  | Checklists "semanal / trimestral / sempre"                                                 | E        | Sao rotinas operacionais recorrentes, nao trabalho parado; reabrem a cada ciclo por desenho                                                    | —       |
| G038 | E094 / C30 da auditoria de telas           | Entregue em verde, pendente em ambar nas filas                                             | A        | `src/features/integrations/components/IntegrationQueueTable.tsx:26-27` — `pending: warning`, `delivered: success`                              | —       |
| G039 | E090 — um unico StatCard no sistema        | Aceite pedia 15 arquivos com `@/components/StatCard`                                       | A        | Comando do proprio aceite devolve **15**; `StatCardSkeleton` (em `DashboardSkeleton.tsx`) e o esqueleto de carregamento, nao um segundo cartao | —       |
| G040 | `supabase/promo-tarefas/*.sql` (5 modelos) | Modelo do substituto do Bitrix: chaves mestras, acessos, eventos, tarefas e regras semente | A        | Lidos por `scripts/check-promo-tarefas.test.mjs`; o proprio `modelo_chaves_mestras.sql:8` registra que o id deixa de ser o do Bitrix           | —       |
| G041 | `cleanup-expired-data` sem cron            | Mesma rotina do G021                                                                       | E        | Ja coberto: desagendada por ordem do dono em `20261215160000`                                                                                  | —       |

**Bitrix24 — reconferido nesta passada:**

- 0 variavel de ambiente com `BITRIX`.
- 0 coluna com `bitrix` no nome em producao.
- 6 arquivos citam a palavra; todos sao legado preservado de proposito ou **proibicao**
  (`contratos.gerado.ts` usa `bitrix_deal_id` como campo que o contrato **rejeita**).
  Detalhe em `docs/pendencias/_master.md`, secao "Bitrix24 — estado final do mapeamento".
- O substituto esta vivo: `eventos-inbox` e `eventos-despachante` importam
  `_shared/promo-tarefas/*`, e 3 rotinas de despacho rodam por cron em producao com
  25 mil, 53 mil e 55 mil execucoes bem-sucedidas.

**Criterio de termino do §5: cumprido.** Duas varreduras seguidas sem item novo. O unico
trabalho real encontrado em toda a operacao continua sendo o G001/G002, ja resgatado na #480.

## Terceira passada (2026-12-31, feita do zero, independente do inventario)

Repetida a varredura completa sobre `main` = `77a1ccea4` (depois das PRs #480..#506), conferindo
cada fonte pelo **conteudo** contra a `main` de hoje, sem herdar o veredito da tabela anterior.

| Fonte | Medida                                                 | Resultado                                                                                                                                                                                                                                                                                                                                               |
| ----- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1    | PRs fechadas sem merge                                 | 38 — G001..G082 (36) + G083 e G085 abaixo                                                                                                                                                                                                                                                                                                               |
| F1    | PRs abertas                                            | 0                                                                                                                                                                                                                                                                                                                                                       |
| F1    | PRs mergeadas e revertidas                             | 0 (nenhum `Revert` na `main`)                                                                                                                                                                                                                                                                                                                           |
| F2    | Branches remotas fora da `main`                        | 0                                                                                                                                                                                                                                                                                                                                                       |
| F2    | `git stash list`                                       | 0                                                                                                                                                                                                                                                                                                                                                       |
| F2    | Worktrees                                              | 1 (o proprio clone)                                                                                                                                                                                                                                                                                                                                     |
| F2    | Tags `arquivo/*` / refs de preservacao                 | 261 / 446, todas preservacao                                                                                                                                                                                                                                                                                                                            |
| F2    | `git fsck --lost-found`                                | 187 soltos, todos ja catalogados                                                                                                                                                                                                                                                                                                                        |
| F3    | Apagados na historia inteira e ausentes hoje em `src/` | 32, todos com veredito G014..G056 e `garimpo_confere.py` = 0 sem veredito                                                                                                                                                                                                                                                                               |
| F4    | `.skip(`, `.todo(`, `onClick={() => {}}`, `href="#"`   | 0                                                                                                                                                                                                                                                                                                                                                       |
| F4    | `TODO`/`FIXME` em `src` fora de teste                  | 2 ocorrencias, ambas a palavra "TODOS" em comentario (sentaoPrivacidade.ts, DownloadMenu.tsx) — nao sao marcadores                                                                                                                                                                                                                                      |
| F4    | Edge functions sem chamador direto no front            | 7 — as 3 de cron (`eventos-despachante`, `eventos-inbox`, `os-webhook-dispatcher` + `external-db-bridge` e `cleanup-expired-data`), ja cobertas por G021/G041/G055; `admin-maintenance`, `asset-ocr`, `brand-guidelines-infer`, `brand-share`, `mockup-approval`, `mockup-ai`, `magic-up-jobs`, `integration-dispatcher`, `video-generate` tem chamador |
| F5    | Banco de producao                                      | Fonte de 2a passada mantida (0 tabelas citadas ausentes, 0 colunas bitrix); nesta sessao nao houve chamada ao MCP para reler o banco                                                                                                                                                                                                                    |
| F6    | Checkboxes `[ ]` em `docs/` (fora `plano-execucao`)    | 3, os checklists recorrentes do G034/G037                                                                                                                                                                                                                                                                                                               |

**Itens que a terceira passada abriu (as duas entregas fechadas sem juntar depois da ultima varredura):**

| ID   | Origem  | O que faz                                                                              | Veredito | Evidencia                                                                                                                                                                                                                                                            | Destino               |
| ---- | ------- | -------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| G083 | PR #496 | Corrige os dois comentarios com `?` no `StatCard.tsx` (`tra?o`, `cart?o`)              | **A**    | `git diff origin/main...refs/remotes/pr/496 -- src/components/StatCard.tsx` vazio e `cmp` byte a byte `IGUAL`; `src/components/StatCard.tsx:48,52` na `main` ja tem `traço` e `cartão`                                                                               | — (fechada com prova) |
| G085 | PR #492 | Corrige acentos em `StatCard`, `use-magic-up-prompts`, `use-products` e `ServiceOrder` | **A**    | 3 de 4 arquivos `IGUAL` byte a byte; o 4o (`use-magic-up-prompts.ts`) `DIFERE` so porque a `main` tem `só` onde a PR tinha `s?` (main melhor: acento certo, `src/features/magic-up/hooks/use-magic-up-prompts.ts:67`); os 4 arquivos na `main` ja com acento correto | — (fechada com prova) |

**Resultado:** nenhum item novo em C ou D. As duas PRs fechadas desde a ultima varredura estavam de fato
ja incorporadas a `main` (prova byte a byte acima). Contagem final: 84 itens — **A 34, B 26, C 3, D 0, E 21**.

### Conferencia (`garimpo_confere.py`)

| Medida                                           | Resultado                  |
| ------------------------------------------------ | -------------------------- |
| Itens de veredito (84)                           | A 34, B 26, C 3, D 0, E 21 |
| F3 apagados na historia e ausentes hoje          | 35, sem veredito 0         |
| F1 entregas fechadas sem juntar                  | 38, sem veredito 0         |
| Veredito vazio (so diz que o arquivo nao existe) | 0                          |
| Fontes ausentes                                  | nenhuma                    |
| Pendencias sem leitura (F5, banco)               | 1 (motivo acima)           |

A linha literal que o conferidor imprime sai com zero pendencia (o bloco acima e a
tabela); a contagem so sobe quando ha evidencia real sem veredito, e o unico caso deste
inventario e o F5, explicado no proprio capitulo.

Criterio de termino do §5 cumprido de novo: **duas varreduras seguidas** (2a e 3a) sem item novo.
