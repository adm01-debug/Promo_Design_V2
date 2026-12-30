# Garimpo de trabalho descartado — inventario

Metodo: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`.
Varredura de 2026-12-30. Leitura pura: nada foi apagado nem reescrito para produzir
este inventario (GARIMPO.md §4).

## Vereditos

| Letra | Significado                                                    |
| ----- | -------------------------------------------------------------- |
| A     | Incorporado a `main` — conteudo identico ou equivalente        |
| B     | Superado por versao melhor que ja esta na `main`               |
| C     | Trabalho real nao incorporado — **resgatado**                  |
| D     | Obsoleto por decisao de produto                                |
| E     | Descartado de proposito por ordem do dono ou por regra testada |

## Numeros de antes

| Medida                                            | Valor                                              |
| ------------------------------------------------- | -------------------------------------------------- |
| Migrations no repo                                | 243                                                |
| Edge functions (sem `_shared`)                    | 14                                                 |
| Telas (`*Page.tsx`)                               | 16                                                 |
| Rotas em `App.tsx`                                | 55                                                 |
| Branches remotas alem da `main`                   | 0                                                  |
| Refs de preservacao `arquivo/*`                   | 261                                                |
| Tags `arquivo/*`                                  | 198                                                |
| Stash                                             | 0                                                  |
| Worktrees                                         | 1 (o proprio clone)                                |
| PRs fechadas sem merge                            | 11                                                 |
| Commits soltos (`git fsck --lost-found`)          | 117                                                |
| Arquivos apagados em `src/` (ultimos 300 commits) | 11                                                 |
| Tabelas em producao                               | 65                                                 |
| Edge sem chamador no front                        | 15 nomes (9 arquivos nao-codigo, 3 rodam por cron) |

## F1 — Entregas (PRs fechadas sem merge, issues fechadas)

| ID   | Origem                       | O que faz                                                                          | Veredito | Evidencia                                                                    | Destino                  |
| ---- | ---------------------------- | ---------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------- | ------------------------ |
| G001 | PR #451                      | Guarda `validate_org_consistency` tolera contexto sem `auth.uid()`                 | **C**    | `pg_proc.prosrc` em producao ainda exige `auth.uid()`; o conserto nao chegou | Resgatado na PR **#480** |
| G002 | commit `58b2a2444` (PR #453) | Apagou `20261231180001_backfill_sem_usuario.sql`, que era o mesmo conserto da G001 | **C**    | Blob do arquivo apagado e identico ao da #480                                | Mesmo destino da G001    |
| G003 | PR #459, #458                | O.S. fechada publica / 20 O.S. marcadas como teste                                 | A        | Blob identico; `ledger.json` difere so por migrations posteriores            | —                        |
| G004 | PR #434                      | `audit_tabelas_distintas`                                                          | A        | Renomeada para `20261229230000_audit_tabelas_distintas.sql`                  | —                        |
| G005 | PR #424, #419, #362          | DAM/filtros, O.S. externa, resgate DDL                                             | A        | Zero arquivo ausente da `main`                                               | —                        |
| G006 | PR #404, #406, #408, #409    | Dependabot (menubar, react-query, react-hook-form, toggle)                         | B        | Versoes ja no `package.json` da `main`                                       | —                        |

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
| G013 | `133d04e52`                           | Dependabot: React 18 → 19                                                        | D        | React 19 quebraria o app; `package.json` segue em `react ^18.3.1` e `@types/react ^18.3.23` de proposito                                                                                   | —       |

As 10 branches de trabalho e 4 refs `pr/*` locais ja foram comparadas arquivo por arquivo
contra `origin/main` em 2026-12-30 (blob SHA) e apagadas com tag `arquivo/20261230/*`.
Zero stash. Uma worktree (o clone).

## F3 — Apagado (`git log --diff-filter=D`, ultimos 300 commits)

| ID   | Origem                                         | O que faz                                         | Veredito | Evidencia                                                                                                                                                              | Destino |
| ---- | ---------------------------------------------- | ------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| G014 | `ea48eb28c` apagou `JumpToPage.tsx`            | Salto direto para uma pagina da Biblioteca da DAM | B        | `src/components/ResultsPagination.tsx` tem botoes numerados (`buildPageList`, linha 39) **e** input de salto (linha 205); `DamLibraryPage.tsx:358` usa esse componente | —       |
| G015 | `ea48eb28c` apagou `StatCard.tsx` (dashboard)  | Cartao de numero do dashboard                     | A        | Versao mantida em `src/components/StatCard.tsx`                                                                                                                        | —       |
| G016 | `ea48eb28c` apagou `use-toast.ts`              | Shim do toast do shadcn                           | D        | Nenhum consumidor; `sonner` cobre o caso                                                                                                                               | —       |
| G017 | `a4c7c8dbe` apagou `use-keyboard-shortcuts.ts` | Atalhos de teclado                                | D        | PR #87 declara "hook sem nenhum consumidor"                                                                                                                            | —       |
| G018 | `f2cff6c34` apagou `VideoGallery.tsx`          | Tela `/video/gallery`                             | D        | PR #85 unifica com "Inspiracao"; rota viva em `App.tsx`                                                                                                                | —       |
| G019 | `786dd30b8` apagou `Templates.tsx`             | Pagina morta de `/templates`                      | D        | PR #84 troca por redirecionamento                                                                                                                                      | —       |
| G020 | `393fc7ccd` apagou 4 `product-*.png`           | Imagens de exemplo do Magic Up                    | D        | Banco de Prompts (PR #260) passou a usar imagens reais do catalogo                                                                                                     | —       |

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

- **Um** trabalho real nao incorporado: **G001/G002** — a guarda de organizacao tolerante a
  contexto sem usuario. Resgatada na **PR #480**.
- Os outros 35 itens sao incorporados, superados, obsoletos ou descartados de proposito,
  cada um com a evidencia acima.
- Nada foi apagado durante o garimpo. Nenhum comando proibido pelo §4 foi executado.

Proxima varredura: uma segunda passada nas 6 fontes para fechar o §5 do GARIMPO.md.
