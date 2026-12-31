# Onda 6: Imagens e vídeos por IA que chegam ao fim (parte 1 de 2) — E091–E102

Objetivo: o que foi gerado e pago aparece, abre e pode ser reencontrado. Leia antes as [regras globais](../PLANO_200_ETAPAS.md#4-regras-globais-de-execução).

```mermaid
graph LR
  E001 --> E091 & E093 & E095 & E098 & E100 & E102 & E105 & E109 & E110 & E111 & E112
  E091 --> E092 & E094 & E113
  E093 --> E094
  E094 --> E096 & E097
  E098 --> E099
  E100 --> E101 & E104 & E108
  E102 --> E103
  E104 --> E106
  E105 --> E106 & E107
  E112 --> E113
  subgraph fim [todas as etapas da onda]
    E114
  end
```

### E091 — Mostrar no Histórico a situação do vídeo, trazê-lo quando fica pronto e avisar

- **Rastreio:** DS-I34
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E093, E095, E098, E099
- **Objetivo de negócio:** acabar com isto: o vídeo é cobrado pelo provedor e a pessoa nunca o recebe.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-I34 (`AUDITORIA.md` §6): A tela vai para o Histórico assim que o pedido entra na fila, não quando termina. Isso desmonta quem consulta o provedor: só a ação `status` traz o vídeo pronto, e o Histórico não a chama nem mostra situação. Evidência: `src/features/video/pages/VideoNew.tsx:997`; `src/features/video/hooks/use-video-generation.ts:114-131`.
- **Escopo — fazer:**
  1. Em use-videos, incluir `status` e `error_message` no tipo `VideoEntry`. Em VideoHistory, para cada vídeo em `queued`/`generating`, chamar a ação `status` com o mesmo intervalo de `pollIntervalFor` e invalidar `['videos']` ao terminar. No cartão: selo 'Na fila', 'Gerando…', 'Falhou' (com o motivo) ou 'Cancelado'; Ver e Baixar só com `status = 'ready'`.
  2. Quando o acompanhamento detecta `ready`, mostrar aviso 'Vídeo pronto' com ação 'Abrir', e em `failed`, 'O vídeo falhou' com o motivo. Uma vez por vídeo.
- **Escopo — NÃO fazer:** Não mudar a função video-generate nem disparar nova geração. Não avisar de novo ao recarregar a página.
- **Arquivos/objetos esperados:** `src/features/video/hooks/use-videos.ts`, `src/features/video/hooks/use-video-generation.ts`, `src/features/video/pages/VideoHistory.tsx`, `src/features/video/pages/__tests__/VideoHistory.status.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste novo `src/features/video/pages/__tests__/VideoHistory.status.test.tsx`: vídeo `generating` mostra 'Gerando…', não mostra 'Baixar' e chama `video-generate` com `action: 'status'`
  - [ ] No mesmo teste, resposta `ready` faz a lista recarregar e 'Baixar' aparecer
  - [ ] `SELECT count(*) FROM videos WHERE status='generating' AND created_at < now() - interval '1 hour'` → 0 depois de abrir a tela com os casos antigos
  - [ ] No teste de VideoHistory, a passagem de `generating` para `ready` chama `toast.success` 1 vez com ação 'Abrir'
  - [ ] Passar para `failed` chama `toast.error` 1 vez com o `error_message`
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-I34 → resolvido (E091)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E092 — Não mostrar zero vídeos quando a consulta falhou

- **Rastreio:** P150-E111
- **Onda / ordem:** onda 6 · depois de E091 · paralelizável com E093, E095–E097
- **Objetivo de negócio:** acabar com isto: a pessoa acha que perdeu os vídeos.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E111 (`PLANO-150.md`): Os avisos de erro com 'Tentar novamente' existem nas 11 posições. Só falta o que o próprio plano pede: em erro, os números de VideoHistory mostrarem '—'. Hoje mostram 0 e 'Sem dados'. Evidência: `src/features/video/pages/VideoHistory.tsx:106`, :113 e :132 (feito na fila: `MagicUpJobs.tsx:112` e :124)
- **Escopo — fazer:**
  1. Em VideoHistory, `value={isLoading ? <Skeleton/> : isError ? "—" : stats.total}` e, nos 2 cartões ao lado, '—' no lugar de 'Sem dados' quando `isError`.
- **Escopo — NÃO fazer:** Não mudar a tela sem erro.
- **Arquivos/objetos esperados:** `src/features/video/pages/VideoHistory.tsx`, `src/features/video/pages/__tests__/VideoHistory.erro.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste em `src/features/video/pages/__tests__/`: com a consulta em erro, o cartão 'Total de vídeos' mostra '—' e não há texto 'Sem dados'
  - [ ] O botão 'Tentar novamente' continua na tela
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E111 → resolvido (E092)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E093 — Chegar a todas as imagens antigas em Favoritos e no Histórico

- **Rastreio:** DS-I61
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E091, E092, E095, E098
- **Objetivo de negócio:** acabar com isto: quem gerou mais de 60 imagens perde de vista as antigas e até as que marcou como favoritas.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-I61 (`AUDITORIA.md` §6): Entrou um teto fixo de 60 no histórico, sem 'carregar mais'. Favoritos é filtrado no navegador a partir dessas mesmas 60, então favorito antigo some; busca, filtros e 'Total geradas' também só enxergam 60. Evidência: `src/features/magic-up/hooks/use-magicup-history.ts:11` e :51-55; `src/features/magic-up/pages/MagicUpFavorites.tsx:25-36`.
- **Escopo — fazer:**
  1. Criar em `use-magicup-history.ts` uma consulta própria de favoritos (`.eq('favorite', true)`, ordenada por data, em páginas de 60) com chave `['magicup-history','favoritos', user.id]`, e usá-la em MagicUpFavorites. O favoritar passa a atualizar as duas listas.
  2. Trocar a consulta por `useInfiniteQuery` com cursor composto (`created_at` e `id`), 60 por vez, no padrão de `src/hooks/use-notifications.ts`, com botão 'Carregar mais'. Busca, favoritos e datas passam a filtrar no servidor. 'Total' vem de `count: 'exact'`.
- **Escopo — NÃO fazer:** Não tirar o limite do histórico carregando tudo de uma vez. Não mudar o formato dos filtros no endereço (?fav, ?q, ?product, ?from, ?to).
- **Arquivos/objetos esperados:** `src/features/magic-up/hooks/use-magicup-history.ts`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/hooks/__tests__/use-magicup-history.test.tsx` (novo), `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/__tests__/MagicUpHistory.test.tsx`
- **Checklist de conclusão:**
  - [ ] Teste novo `src/features/magic-up/hooks/__tests__/use-magicup-history.test.tsx`: com 61 imagens e só a mais antiga favorita, a consulta de favoritos devolve 1 item
  - [ ] `npx vitest run src/features/magic-up/hooks/__tests__/use-magicup-history.test.tsx` → 0 falhas
  - [ ] `grep -c 'useInfiniteQuery' src/features/magic-up/hooks/use-magicup-history.ts` → 1 ou mais
  - [ ] No teste do hook, com 130 imagens, 3 páginas somam 130 itens sem repetir id
  - [ ] Em /magicup/history com mais de 60 imagens, aparece 'Carregar mais' e o total mostrado é o total do banco
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E094 — Fila e histórico de vídeos por página, com busca só depois de parar de digitar

- **Rastreio:** DS-I61, DS-I101
- **Onda / ordem:** onda 6 · depois de E091, E093 · paralelizável com E095, E098–E100
- **Objetivo de negócio:** a fila e o histórico abrem rápido e a busca não trava.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-I61 (`AUDITORIA.md` §6): Entrou um teto fixo de 60 no histórico, sem 'carregar mais'. Favoritos é filtrado no navegador a partir dessas mesmas 60, então favorito antigo some. Evidência: `src/features/magic-up/hooks/use-magicup-history.ts:11` e :51-55; `src/features/magic-up/pages/MagicUpFavorites.tsx:25-36`. · DS-I101 (`AUDITORIA.md` §6): O texto vai direto para `useVideos({ search })`, sem espera; a chave da consulta muda a cada tecla e a grade volta a piscar carregando. Evidência: `src/features/video/pages/VideoHistory.tsx:27-30`; `src/features/video/hooks/use-videos.ts:29`
- **Escopo — fazer:**
  1. (DS-I61) Em magic-up-jobs, ação `list` com `.limit(60)` e cursor opcional; em use-magic-up-jobs, reler a cada 3 s só enquanto houver geração na fila ou processando; em use-videos, paginação de 24 com 'Carregar mais'.
  2. (DS-I101) `const buscaAdiada = useDebounce(search, 300)` (de `src/hooks/use-debounce.ts`) e `useVideos({ search: buscaAdiada })`; em use-videos, `placeholderData: keepPreviousData`.
- **Escopo — NÃO fazer:** Não mudar as ações `enqueue` e `cancel`. O campo e o endereço continuam mudando na hora.
- **Arquivos/objetos esperados:** `supabase/functions/magic-up-jobs/index.ts`, `supabase/functions/magic-up-jobs/lib.ts`, `src/features/magic-up/hooks/use-magic-up-jobs.ts`, `src/features/video/hooks/use-videos.ts`, `src/features/video/pages/VideoHistory.tsx`, `src/features/video/pages/__tests__/VideoHistory.busca.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `supabase/functions/magic-up-jobs/index_test.ts` ganha caso: `list` sem cursor pede no máximo 60 linhas
  - [ ] Teste do hook: com todas as gerações finalizadas, `refetchInterval` devolve false
  - [ ] Em /video/history com 25 vídeos aparecem 24 e o botão 'Carregar mais'
  - [ ] `grep -c 'useDebounce' src/features/video/pages/VideoHistory.tsx` → 2
  - [ ] Teste em `src/features/video/pages/__tests__/`: digitar 'caneca' (6 letras) em menos de 300 ms gera 1 consulta com `search` preenchido
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-I61, DS-I101 → resolvido (E094)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E095 — Abrir a imagem pronta em janela dentro da fila

- **Rastreio:** DS-I95
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E091–E094
- **Objetivo de negócio:** acabar com isto: a pessoa clica na imagem pronta e pode cair numa aba vazia.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-I95 (`AUDITORIA.md` §6): A miniatura virou link em nova aba, mas o endereço é o que o provedor devolve, sem cópia no armazenamento. Se ele vier embutido (`data:`), o navegador bloqueia abrir em nova aba. Evidência: `src/features/magic-up/pages/MagicUpJobs.tsx:185-201`; `supabase/functions/magic-up-jobs/index.ts:79-83` e :237-244
- **Escopo — fazer:**
  1. Conferir o formato gravado: `SELECT left(result_image_url,5), count(*) FROM magic_up_jobs WHERE status='done' GROUP BY 1`. Trocar o link por um botão que abre `Dialog` com a imagem grande e o DownloadMenu, que já funciona com os dois formatos.
- **Escopo — NÃO fazer:** Não mover imagens existentes nem mudar a função de geração nesta entrega.
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/magic-up/pages/__tests__/MagicUpJobs.abrir.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'target="_blank"' src/features/magic-up/pages/MagicUpJobs.tsx` → 0
  - [ ] Teste novo em `src/features/magic-up/pages/__tests__/`: com `result_image_url` começando em `data:image/png`, clicar na miniatura abre um diálogo com `img` de mesmo `src`
  - [ ] O resultado da consulta SQL fica escrito na descrição da PR
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-I95 → resolvido (E095)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E096 — Tentar de novo uma imagem que falhou sem refazer o pedido

- **Rastreio:** PR-22
- **Onda / ordem:** onda 6 · depois de E094 · paralelizável com E092, E098–E100
- **Objetivo de negócio:** recuperar uma falha em um clique; cada nova tentativa consome uma geração paga.
- **Tipo:** front · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D29
- **Contexto mínimo:** PR-22 (`PLANO-150.md`, propostas): O cartão com falha só mostra o erro; é preciso voltar ao gerador e refazer tudo. Evidência: `src/features/magic-up/pages/MagicUpJobs.tsx:219-243`
- **Escopo — fazer:**
  1. Botão 'Tentar de novo' nos cartões `failed`, chamando `enqueueBatch` com o mesmo prompt, produto e estilo do registro. O registro com falha continua na lista. Desativar durante o envio.
- **Escopo — NÃO fazer:** Não repetir sozinho nem apagar o registro com falha.
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/magic-up/pages/__tests__/MagicUpJobs.repetir.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste em `src/features/magic-up/pages/__tests__/`: cartão `failed` tem o botão, `done` e `cancelled` não
  - [ ] Clicar chama o envio 1 vez com o mesmo `prompt` e `styles: [job.style]`
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-22 → resolvido (E096)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E097 — Filtrar a Fila por uma linha só, com a contagem em cada filtro

- **Rastreio:** PR-19
- **Onda / ordem:** onda 6 · depois de E094 · paralelizável com E092, E099–E101
- **Objetivo de negócio:** mais gerações visíveis na tela, com um filtro só.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D30
- **Contexto mínimo:** PR-19 (`PLANO-150.md`, propostas): Os 5 cartões de número já filtram ao clicar e logo abaixo há 6 chips com o mesmo filtro. Evidência: `src/features/magic-up/pages/MagicUpJobs.tsx:119-141`
- **Escopo — fazer:**
  1. Remover a grade de StatCard e passar `count` a cada FilterChip (a prop já existe); 'Todos' mostra o total. Em erro, sem contagem.
- **Escopo — NÃO fazer:** Manter o filtro no endereço (?situacao=).
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpJobs.tsx`, `src/features/magic-up/pages/__tests__/MagicUpJobs.filtro.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -c 'StatCard' src/features/magic-up/pages/MagicUpJobs.tsx` → 0
  - [ ] Teste em `src/features/magic-up/pages/__tests__/`: com 2 falhas, o chip 'Falhas' mostra 2 e filtrar deixa 2 cartões
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-19 → resolvido (E097)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E098 — Abrir o gerador já com o estilo da marca escolhido

- **Rastreio:** FE-14
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E091, E093, E094, E096
- **Objetivo de negócio:** acabar com isto: o estilo da marca sai misturado com o Premium e aparece com nome errado na fila e no histórico.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** FE-14 (`AUDITORIA.md` §8): O botão navega com `{ prompt }`; o gerador lê só `prompt` e `selectedStyle` continua 'premium'. O pedido vai com estilo premium e a função soma a instrução do Premium ao texto do estilo da marca. Evidência: `src/features/magic-up/pages/MagicUpStyles.tsx:269`; `src/features/magic-up/pages/MagicUpGenerate.tsx:37`, :94-97 e :148-155.
- **Escopo — fazer:**
  1. Em MagicUpStyles, navegar com `state: { prompt: style.prompt, estilo: style.slug }`. Em MagicUpGenerate, ler `estilo` do state no mesmo efeito do prompt e chamar `setSelectedStyle(estilo)` antes de limpar o state. Prompts vindos do Banco de Prompts seguem sem estilo.
- **Escopo — NÃO fazer:** Não mudar a função magic-up-jobs nem o comportamento do Banco de Prompts.
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpStyles.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/magic-up/pages/__tests__/MagicUpGenerate.test.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'estilo: style.slug' src/features/magic-up/pages/MagicUpStyles.tsx` → 1
  - [ ] `MagicUpGenerate.test.tsx` ganha caso: abrir com `state { prompt, estilo: 'black-friday' }` e clicar em Gerar chama o envio com `styles: ['black-friday']`
  - [ ] `npx vitest run src/features/magic-up/pages/__tests__/MagicUpGenerate.test.tsx` → 0 falhas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-14 → resolvido (E098)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E099 — Mostrar cada estilo uma vez, em um lugar só, em Gerar Imagem

- **Rastreio:** DS-I39, PR-20
- **Onda / ordem:** onda 6 · depois de E098 · paralelizável com E091, E094, E096, E097
- **Objetivo de negócio:** acabar com isto: dois botões com o mesmo papel, e não dá para saber qual vale.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D30
- **Contexto mínimo:** DS-I39 (`AUDITORIA.md` §6): O painel junta `STYLE_OPTIONS` e `customStyles` sem tirar os de mesmo identificador. Evidência: `src/features/magic-up/components/MagicUpLeftPanel.tsx:132`; `src/features/magic-up/pages/MagicUpGenerate.tsx:59-75` e :179-184 · PR-20 (`PLANO-150.md`, propostas): Os 6 primeiros estilos aparecem embaixo do prompt e de novo no painel; os de cima ainda trocam o texto digitado. Evidência: `src/features/magic-up/pages/MagicUpGenerate.tsx:251-275`; `src/features/magic-up/components/MagicUpLeftPanel.tsx:131-169`
- **Escopo — fazer:**
  1. (DS-I39) Passar `allStyles` ao MagicUpLeftPanel (prop `styles`) no lugar de `customStyles` e desenhar só essa lista na grade 'Estilo Visual'. Manter o export `STYLE_OPTIONS`, usado por outras telas.
  2. (PR-20) Remover o `allStyles.slice(0, 6).map(...)`; ao clicar no estilo do painel, refazer só o texto automático (mesma regra de `selecionarProduto`), sem apagar o que a pessoa escreveu.
- **Escopo — NÃO fazer:** Não remover os atalhos de cima (isso é a PR-20). Fazer depois de DS-I39. Não remover o botão 'Prompt Inteligente'.
- **Arquivos/objetos esperados:** `src/features/magic-up/components/MagicUpLeftPanel.tsx`, `src/features/magic-up/pages/MagicUpGenerate.tsx`, `src/features/magic-up/pages/__tests__/MagicUpGenerate.test.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c '\.\.\.STYLE_OPTIONS, \.\.\.customStyles' src/features/magic-up/components/MagicUpLeftPanel.tsx` → 0
  - [ ] `MagicUpGenerate.test.tsx` ganha caso: com estilo da empresa de identificador `premium` e nome 'Premium da casa', o painel tem 1 botão 'Premium da casa' e 0 'Premium'
  - [ ] `grep -c 'allStyles.slice(0, 6)' src/features/magic-up/pages/MagicUpGenerate.tsx` → 0
  - [ ] `MagicUpGenerate.test.tsx` ganha caso: digitar um texto e trocar de estilo no painel mantém o texto
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-I39, PR-20 → resolvido (E099)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E100 — Parar de prometer no Moodboard o que o vídeo não usa

- **Rastreio:** FE-12
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E094, E096, E097, E102
- **Objetivo de negócio:** acabar com isto: a pessoa sobe até 6 imagens, paga a geração e o vídeo ignora todas.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma para esta etapa; D09 decide só a seguinte
- **Contexto mínimo:** FE-12 (`AUDITORIA.md` §8): `handleApply` não envia `referenceImages`; o tipo `MoodboardPreferences` não tem o campo; ao reabrir a tela elas somem; e a edge só aceita quadro inicial e final. Mesmo assim a tela promete que 'elas guiarão o estilo de geração'. Evidência: `src/features/video/pages/VideoMoodboard.tsx:99`, :116-124 e :421; `src/hooks/use-moodboard-preferences.ts:7-13`.
- **Escopo — fazer:**
  1. Não renderizar a seção 'Imagens de Referência (até 6)' (linhas 381-423) enquanto não houver uso real, controlada por uma constante `REFERENCIAS_ATIVAS = false` no próprio arquivo, com comentário do motivo. Manter o código do envio.
- **Escopo — NÃO fazer:** Não apagar a função de upload nem mudar tom, paleta, cenários e palavras-chave.
- **Arquivos/objetos esperados:** `src/features/video/pages/VideoMoodboard.tsx`, `src/features/video/pages/__tests__/VideoMoodboard.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste novo `src/features/video/pages/__tests__/VideoMoodboard.test.tsx`: a tela montada não contém o texto 'Imagens de Referência' → passa
  - [ ] `npx vitest run src/features/video/pages/__tests__/VideoMoodboard.test.tsx` → 0 falhas
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E101 — Fazer as imagens de referência chegarem ao gerador de vídeo

- **Rastreio:** FE-12
- **Onda / ordem:** onda 6 · depois de E100 · paralelizável com E097, E102, E103, E109
- **Objetivo de negócio:** acabar com isto: a pessoa sobe até 6 imagens, paga a geração e o vídeo ignora todas.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D09
- **Contexto mínimo:** FE-12 (`AUDITORIA.md` §8): `handleApply` não envia `referenceImages`; o tipo `MoodboardPreferences` não tem o campo; ao reabrir a tela elas somem; e a edge só aceita quadro inicial e final. Mesmo assim a tela promete que 'elas guiarão o estilo de geração'. Evidência: `src/features/video/pages/VideoMoodboard.tsx:99`, :116-124 e :421; `src/hooks/use-moodboard-preferences.ts:7-13`.
- **Escopo — fazer:**
  1. Só se a opção A for aprovada e a documentação do modelo em `AI_MODELS.video` confirmar entrada de referência: subir as imagens para um bucket privado, guardar os caminhos em `MoodboardPreferences.referenceImages`, enviar em `EnqueueVideoInput.referenceImageUrls`, validar no `EnqueueSchema` (máx. 6, http/https) e incluir em `buildVideoRequest`. Religar a seção.
- **Escopo — NÃO fazer:** Não gravar as imagens em base64 no banco nem trocar o modelo contratado.
- **Arquivos/objetos esperados:** `src/features/video/pages/VideoMoodboard.tsx`, `src/hooks/use-moodboard-preferences.ts`, `src/features/video/hooks/use-video-generation.ts`, `src/features/video/pages/VideoNew.tsx`, `supabase/functions/video-generate/lib.ts`, `supabase/functions/video-generate/index.ts`, `supabase/functions/video-generate/lib_test.ts`
- **Checklist de conclusão:**
  - [ ] `supabase/functions/video-generate/lib_test.ts` ganha caso: 2 referências → o corpo do pedido leva as 2; 0 referências → o campo é omitido
  - [ ] Payload com 7 referências → 422 com o campo apontado em `fields`
  - [ ] Reabrir /video/moodboard depois de aplicar mostra as mesmas imagens
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id do run de `deploy-supabase.yml`)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-12 → resolvido (E101)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR e publicar a versão anterior da função · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E102 — Consistência do personagem passa a valer no vídeo ou sai da tela

- **Rastreio:** FE-13
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E100, E101, E104, E105
- **Objetivo de negócio:** acabar com isto: a pessoa ajusta um controle que não faz nada e culpa a IA pelo resultado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D10
- **Contexto mínimo:** FE-13 (`AUDITORIA.md` §8): O controle existe (50 a 100%), mas `handleCreate` não o inclui, `CharacterProfile` e a tabela `character_profiles` não têm o campo e o texto enviado ao gerador não muda com ele. Evidência: `src/features/video/pages/CharacterStudio.tsx:95` e :160-170; `src/features/video/components/CharacterCreator.tsx:176-198`.
- **Escopo — fazer:**
  1. Se B: remover o bloco 'Consistência do Personagem' de CharacterCreator (linhas 176-198), as props `consistency`/`setConsistency` e o estado em CharacterStudio:95 e :298-299.
  2. Só se A for aprovada, no lugar do passo anterior: migration com `consistency smallint NOT NULL DEFAULT 80 CHECK (consistency BETWEEN 50 AND 100)`; incluir no select, insert, migração do navegador e tipo do hook; em `buildVideoPrompt`, trocar a frase fixa 'visually identical' por 3 faixas (90+, 70-89, abaixo de 70).
- **Escopo — NÃO fazer:** Não mexer em estilo, traços, figurinos e poses. Não alterar as permissões (RLS) da tabela.
- **Arquivos/objetos esperados:** `src/features/video/pages/CharacterStudio.tsx`, `src/features/video/components/CharacterCreator.tsx`, `supabase/migrations/` (⚠️ confirmar o arquivo), `src/features/video/hooks/use-character-profiles.ts`, `src/features/video/lib/build-video-prompt.ts`, `src/integrations/supabase/types.ts`
- **Checklist de conclusão:**
  - [ ] `grep -rciE 'consistency' src/features/video/pages/CharacterStudio.tsx src/features/video/components/CharacterCreator.tsx` → 0 nos dois
  - [ ] `npx tsc -p tsconfig.app.json --noEmit` → 0 erros
  - [ ] Em /video/characters, Novo Personagem não mostra 'Consistência do Personagem'
  - [ ] `SELECT count(*) FROM information_schema.columns WHERE table_name='character_profiles' AND column_name='consistency'` → 1
  - [ ] `use-character-profiles.test.tsx` ganha caso: criar com 65 envia `consistency: 65` no insert
  - [ ] `build-video-prompt.test.ts` ganha caso: 95 e 60 geram textos diferentes
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: FE-13 → resolvido (E102)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
