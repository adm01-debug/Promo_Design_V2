# Onda 6: Imagens e vídeos por IA que chegam ao fim (parte 2 de 2) — E103–E114

### E103 — Character Studio diz Arquivar e ficha, sem prometer exclusão definitiva

- **Rastreio:** AF-46, EXP-58, DS-I54
- **Onda / ordem:** onda 6 · depois de E102 · paralelizável com E101, E104–E106
- **Objetivo de negócio:** acabar com isto: a pessoa evita organizar a lista por medo de perder o personagem.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** AF-46 (`auditoria-front-2026-12-26.md`): Confirmação e nome do botão existem. Como o banco agora arquiva em vez de apagar, e a tela Arquivados devolve o personagem, o texto 'não pode ser desfeita… será perdido' (…) Evidência: `src/features/video/pages/CharacterStudio.tsx:346-379`; `supabase/migrations/20261229090000_excluir_vira_arquivar.sql:49-93` e :121-128. · EXP-58 (`_exportar-excluir-2026-12-26.md`): Trocar o texto para Arquivar. Evidência: `src/features/video/pages/CharacterStudio.tsx:359-361`; também `src/features/dam/hooks/use-dam-collections.ts:139` (Coleção excluída) · DS-I54 (`AUDITORIA.md` §6): O botão mudou; o aviso de sucesso diz 'Foto do personagem exportada' e o de erro, 'gerar a foto'. Evidência: `src/features/video/pages/CharacterStudio.tsx:437` (feito), :141 e :143
- **Escopo — fazer:**
  1. (AF-46) Trocar o AlertDialog por ConfirmDialog no molde de VideoHistory: título `Arquivar o personagem "{nome}"?`, descrição 'Ele sai da lista e continua guardado. O dono ou administrador pode devolver em Arquivados.', botão 'Arquivar', ícone Archive, `aria-label` 'Arquivar {nome}'. Mostrar aviso 'Personagem arquivado' só após a resposta do servidor.
  2. (EXP-58) Título 'Arquivar o personagem?', texto 'Você pode trazer de volta em Arquivados'; aviso 'Coleção arquivada'.
  3. (DS-I54) Trocar os textos por 'Ficha do personagem baixada' e `mensagemErro(err, "gerar a ficha")`; o botão vira 'Baixar ficha'.
- **Escopo — NÃO fazer:** Não mudar o gatilho do banco nem criar exclusão definitiva. Não mudar o que o botão faz no banco. Não mudar o arquivo gerado.
- **Arquivos/objetos esperados:** `src/features/video/pages/CharacterStudio.tsx`, `src/features/video/hooks/use-character-profiles.ts`, `src/features/video/pages/__tests__/CharacterStudio.arquivar.test.tsx` (novo), `src/features/dam/hooks/use-dam-collections.ts`
- **Checklist de conclusão:**
  - [ ] `grep -c 'Excluir' src/features/video/pages/CharacterStudio.tsx` → 0
  - [ ] `grep -c 'ConfirmDialog' src/features/video/pages/CharacterStudio.tsx` → 2 ou mais
  - [ ] Teste em `src/features/video/pages/__tests__/`: clicar em Arquivar abre a janela e nada é enviado antes de confirmar
  - [ ] `grep -rn 'não pode ser desfeita' src/features/video/pages/CharacterStudio.tsx | wc -l` → 0
  - [ ] `grep -c 'Coleção excluída' src/features/dam/hooks/use-dam-collections.ts` → 0
  - [ ] `grep -ciE 'foto do personagem exportada|gerar a foto' src/features/video/pages/CharacterStudio.tsx` → 0
  - [ ] `grep -c 'Baixar ficha' src/features/video/pages/CharacterStudio.tsx` → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: AF-46, EXP-58, DS-I54 → resolvido (E103)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E104 — Deixar claro qual opção está escolhida no Moodboard e no Photodump

- **Rastreio:** DS-K87
- **Onda / ordem:** onda 6 · depois de E100 · paralelizável com E102, E103, E105, E107
- **Objetivo de negócio:** acabar com isto: não dá para saber o que está escolhido antes de gastar uma geração.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-K87 (`AUDITORIA.md` §6): Não existe componente comum. Vários cartões viraram o botão padrão, que tem altura fixa de 40 px e não quebra linha: o conteúdo de 2 ou 3 linhas vaza por cima dos vizinhos. Evidência: `src/components/ui/button.tsx:10-24`; `src/features/video/pages/VideoMoodboard.tsx:208` e :315; `src/features/video/pages/VideoPhotodump.tsx:352`.
- **Escopo — fazer:**
  1. Criar `src/components/OptionCard.tsx`: `<button type="button">` com `aria-pressed`, altura livre, quebra de linha, borda de 1 px, escolhido em `border-primary bg-primary/10` com ícone de visto, foco visível e estado desativado. Usar em VideoMoodboard (tom, paleta, cenários) e VideoPhotodump (cenários).
- **Escopo — NÃO fazer:** Não mudar `button.tsx` nem as opções oferecidas.
- **Arquivos/objetos esperados:** `src/components/OptionCard.tsx` (novo), `src/components/__tests__/OptionCard.test.tsx` (novo), `src/features/video/pages/VideoMoodboard.tsx`, `src/features/video/pages/VideoPhotodump.tsx`
- **Checklist de conclusão:**
  - [ ] Teste `src/components/__tests__/OptionCard.test.tsx`: `selected` → `aria-pressed=true` e classe `bg-primary/10`; sem `selected` → sem `bg-primary`
  - [ ] `grep -c 'border-2 transition' src/features/video/pages/VideoMoodboard.tsx` → 0 entre os cartões de escolha
  - [ ] Em /video/moodboard a 1366 px, o cartão 'Energético' tem altura maior ou igual à do seu conteúdo (`scrollHeight <= clientHeight`)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E105 — Colocar o Pré-visualizar no pé do painel do Novo Vídeo, no computador e no celular

- **Rastreio:** P150-E016, P150-E139
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E102–E104, E108
- **Objetivo de negócio:** acabar com isto: tela de configurar vídeo desalinhada no passo mais usado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E016 (`PLANO-150.md`): A barra foi posta fora do painel, como irmã dele. No computador ela ocupa uma coluna própria, com o botão no alto e invadindo 16 px de cada lado. Evidência: `src/features/video/pages/VideoNew.tsx:658` (abre o painel), :854 (fecha) e :855-861 · P150-E139 (`PLANO-150.md`): As larguras fixas saíram das 5 telas. Resta a barra do Pré-visualizar com margem negativa fora do painel. Coberto pelo passo de P150-E016. Evidência: `src/features/video/pages/VideoNew.tsx:855`
- **Escopo — fazer:**
  1. Mover o `<div className="sticky bottom-0 …">` para dentro do painel, como último filho, antes do `</div>` da linha 854, e apagar o `<div className="hidden"></div>` da 861.
- **Escopo — NÃO fazer:** Não mudar a ordem das opções.
- **Arquivos/objetos esperados:** `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/__tests__/VideoNew.painel.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste em `src/features/video/pages/__tests__/`: no passo 2, o botão 'Pré-visualizar' é descendente do elemento com classe `md:w-[380px]`
  - [ ] `grep -c '<div className="hidden"></div>' src/features/video/pages/VideoNew.tsx` → 0
  - [ ] Em /video/new passo 2 a 375x812, `document.documentElement.scrollWidth` = 375 e nenhum elemento passa de x = 375
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E016, P150-E139 → resolvido (E105)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E106 — Mesmo cartão de escolha no Novo Vídeo, Cinema e personagens, com o nome de cada embaixador

- **Rastreio:** DS-K87, DS-C62, DS-K106
- **Onda / ordem:** onda 6 · depois de E104, E105 · paralelizável com E103, E108–E110
- **Objetivo de negócio:** acabar com isto: não dá para saber o que está escolhido antes de gastar uma geração.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-K87 (`AUDITORIA.md` §6): Não existe componente comum. Vários cartões viraram o botão padrão, que tem altura fixa de 40 px e não quebra linha: o conteúdo de 2 ou 3 linhas vaza por cima dos (…) Evidência: `src/components/ui/button.tsx:10-24`; `src/features/video/pages/VideoMoodboard.tsx:208` e :315; `src/features/video/pages/VideoPhotodump.tsx:352`. · DS-C62 (`AUDITORIA.md` §6): Novo Vídeo já usa 1 px. Faltam tom, paleta e cenários no Moodboard e predefinições no Cinema. Coberto pelos passos de DS-K87. Evidência: `src/features/video/pages/VideoMoodboard.tsx:212`, :245 e :319; `src/features/video/pages/VideoCinema.tsx:314` (feito: `VideoNew.tsx:694-785`) · DS-K106 (`AUDITORIA.md` §6): Character Studio está sem emoji. No Novo Vídeo, o template Embaixador mostra 8 emojis sem nome, sem `aria-label` nem `aria-pressed`, e o emoji aparece na prévia. Evidência: `src/features/video/pages/CharacterStudio.tsx:233` e :318 (feito); `src/features/video/pages/VideoNew.tsx:829-837`.
- **Escopo — fazer:**
  1. (DS-K87) Trocar os cartões de VideoNew (modo, formato, estilo, template), VideoCinema (predefinições e iluminação), CharacterCreator (estilo) e MotionPresetPicker por OptionCard.
  2. (DS-K106) Trocar a grade de emojis por cartões com ícone `User` e nome em português (Executiva, Jovem, Homem de barba, Artista, Profissional uniformizado, Profissional de tecnologia, Cientista, Silhueta neutra), com `aria-pressed`. O valor interno enviado continua o mesmo.
- **Escopo — NÃO fazer:** Não mudar o limite de 4 movimentos nem os valores enviados ao gerador. Não mudar `CHARACTER_DESCRIPTIONS` nem o que é enviado à função.
- **Arquivos/objetos esperados:** `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/VideoCinema.tsx`, `src/features/video/components/CharacterCreator.tsx`, `src/features/video/components/MotionPresetPicker.tsx`, `src/features/video/components/animations/AmbassadorAnimation.tsx`, `src/features/video/pages/__tests__/VideoNew.embaixador.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] `grep -l 'OptionCard' src/features/video/pages/VideoNew.tsx src/features/video/pages/VideoCinema.tsx src/features/video/components/CharacterCreator.tsx src/features/video/components/MotionPresetPicker.tsx | wc -l` → 4
  - [ ] `grep -c 'rounded-xl border-2 text-left' src/features/video/pages/VideoCinema.tsx` → 0
  - [ ] Em /video/new passo 2 a 1366 px, nenhum cartão de Formato tem `scrollHeight > clientHeight`
  - [ ] Teste em `src/features/video/pages/__tests__/`: com o template Embaixador, há 8 botões com nome e exatamente 1 com `aria-pressed=true`
  - [ ] `grep -c 'text-2xl ${selectedCharacter' src/features/video/pages/VideoNew.tsx` → 0
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-K87, DS-C62, DS-K106 → resolvido (E106)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E107 — Começar o Novo Vídeo só com o essencial à vista

- **Rastreio:** PR-21
- **Onda / ordem:** onda 6 · depois de E105 · paralelizável com E104, E108–E110
- **Objetivo de negócio:** quem só escolhe formato e estilo rola menos a tela.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D31
- **Contexto mínimo:** PR-21 (`PLANO-150.md`, propostas): O painel do passo 2 mostra de uma vez produto, modo, formato, duração, estilo, template, movimentos, quadros e prompt. Evidência: `src/features/video/pages/VideoNew.tsx:658-854`
- **Escopo — fazer:**
  1. Usar `src/components/ui/collapsible.tsx`: abertos 'Formato e duração' e 'Estilo'; fechados 'Movimentos', 'Quadro inicial e final' e 'Prompt gerado', com resumo no título (ex.: 'Movimentos: 2').
- **Escopo — NÃO fazer:** Fazer depois de P150-E016 e DS-K87. Não mudar o que é enviado.
- **Arquivos/objetos esperados:** `src/features/video/pages/VideoNew.tsx`, `src/features/video/pages/__tests__/VideoNew.secoes.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste em `src/features/video/pages/__tests__/`: ao abrir o passo 2, 3 seções têm `aria-expanded=false`; abrir 'Movimentos' mostra o campo de busca
  - [ ] Seção com erro (endereço de quadro inválido) abre sozinha
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-21 → resolvido (E107)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E108 — Moodboard e Photodump com um destaque só e aviso de limite

- **Rastreio:** DS-I50, DS-I51
- **Onda / ordem:** onda 6 · depois de E100 · paralelizável com E105–E107, E109
- **Objetivo de negócio:** acabar com isto: parece que o botão quebrou.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-I50 (`AUDITORIA.md` §6): O Photodump avisa. No Moodboard, o 5º cenário é descartado sem aviso e a 9ª palavra-chave não entra e o botão continua ativo. Evidência: `src/features/video/pages/VideoPhotodump.tsx:113-116` (feito); `src/features/video/pages/VideoMoodboard.tsx:128-139` · DS-I51 (`AUDITORIA.md` §6): No Moodboard o nome já é igual, mas há dois botões cheios. No Photodump os dois são cheios e ainda dizem 'Gerar N Cenas' em cima e 'Gerar N Variações' embaixo. Evidência: `src/features/video/pages/VideoMoodboard.tsx:173-181` e :532-541; `src/features/video/pages/VideoPhotodump.tsx:155-163` e :379-387
- **Escopo — fazer:**
  1. (DS-I50) Em `toggleScene`, com 4 escolhidos, `toast.warning('Máximo de 4 cenários. Desmarque um para escolher outro.')`. Em `addKeyword`, com 8, `toast.warning('Máximo de 8 palavras-chave.')`. Título da seção: 'Palavras-chave (opcional, até 8)'.
  2. (DS-I51) Photodump: os dois dizem `Gerar ${n} cenas`; o da barra do topo vira `variant="outline"`. Moodboard: o da barra do topo vira `variant="outline"`; o do fim continua cheio.
- **Escopo — NÃO fazer:** Não mudar os limites. Não remover nenhum dos botões.
- **Arquivos/objetos esperados:** `src/features/video/pages/VideoMoodboard.tsx`, `src/features/video/pages/__tests__/VideoMoodboard.test.tsx` (novo), `src/features/video/pages/VideoPhotodump.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'toast.warning' src/features/video/pages/VideoMoodboard.tsx` → 2
  - [ ] Teste em `VideoMoodboard.test.tsx`: clicar no 5º cenário chama `toast.warning` e mantém 4 com `aria-pressed=true`
  - [ ] `grep -c 'Variações' src/features/video/pages/VideoPhotodump.tsx` → 0
  - [ ] Em /video/photodump com produto escolhido e em /video/moodboard, a 1366 px, há 1 botão de ação de cor cheia
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-I50, DS-I51 → resolvido (E108)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E109 — Criar e editar estilo da marca em uma janela, com a lista mais acima

- **Rastreio:** PR-24, P150-E097
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E101, E106–E108
- **Objetivo de negócio:** a lista de estilos aparece assim que a tela abre.
- **Tipo:** front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D32
- **Contexto mínimo:** PR-24 (`PLANO-150.md`, propostas): O formulário ocupa o topo da tela o tempo todo, antes da lista. Evidência: `src/features/magic-up/pages/MagicUpStyles.tsx:102-203` · P150-E097 (`PLANO-150.md`): O formulário ocupa a largura toda e o foco ao editar funciona. Mas o campo Prompt está fora da grade: em tela larga a 4ª coluna fica vazia e o prompt desce, então a (…) Evidência: `src/features/magic-up/pages/MagicUpStyles.tsx:142`, :180 e :181
- **Escopo — fazer:**
  1. (PR-24) Mover o formulário para um `Dialog` aberto pelo botão 'Novo estilo' no topo e por 'Editar' no cartão. Fechar com texto não salvo pede confirmação (ConfirmDialog).
  2. (P150-E097) Mover o bloco do Prompt (linhas 181-202) para dentro da grade da linha 142, como 4º filho. As classes `md:col-span-3 xl:col-span-1` já estão certas. Dispensado se a PR-24 for aprovada.
- **Escopo — NÃO fazer:** Se aprovada, substitui o passo de P150-E097. Não mudar as regras de validação. Não mudar rótulos nem validação.
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpStyles.tsx`, `src/features/magic-up/pages/__tests__/MagicUpStyles.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] Teste em `src/features/magic-up/pages/__tests__/`: a tela abre sem o campo 'Identificador'; clicar em 'Novo estilo' mostra o campo com foco
  - [ ] Editar preenche os campos; salvar fecha a janela; em erro ela continua aberta com o texto
  - [ ] Teste em `src/features/magic-up/pages/__tests__/`: o `textarea#style-prompt` é descendente do elemento com classe `md:grid-cols-3`
  - [ ] Em /magicup/styles a 1366x768 o topo da lista de estilos fica em y ≤ 320
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: PR-24, P150-E097 → resolvido (E109)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E110 — Botões dentro do cartão visíveis no celular e executando só a própria ação

- **Rastreio:** P150-E132, P150-E133
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E106, E107, E112, E113
- **Objetivo de negócio:** acabar com isto: quem usa teclado não consegue favoritar nem copiar; com o mouse, um painel abre sem pedir.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** P150-E132 (`PLANO-150.md`): Os cartões abrem com Enter, mas o `onKeyDown` não confere se a tecla veio do próprio cartão, como o plano pede. Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:534-540` e :562-573; `src/features/magic-up/pages/MagicUpFavorites.tsx:124-130` e :147-156. · P150-E133 (`PLANO-150.md`): As ações aparecem no toque, mas o véu clareia para 10% e os botões do Histórico, Favoritos e resultados não receberam o fundo escuro próprio (…) Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:549-573`; `src/features/magic-up/pages/MagicUpFavorites.tsx:134-156`.
- **Escopo — fazer:**
  1. (P150-E132) Nos 4 arquivos, `if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " "))` no cartão, e envolver os botões internos em um bloco com `onClick={(e) => e.stopPropagation()}` e `onKeyDown={(e) => e.stopPropagation()}` (cobre também o menu de baixar).
  2. (P150-E133) Acrescentar `text-white [@media(hover:none)]:bg-black/60` aos botões de ícone das 3 telas e uma prop `sobreImagem` no DownloadMenu com as mesmas classes.
- **Escopo — NÃO fazer:** Clicar no cartão, fora dos botões, continua abrindo o detalhe. Não mudar o comportamento com mouse.
- **Arquivos/objetos esperados:** `src/features/magic-up/pages/MagicUpHistory.tsx`, `src/features/magic-up/pages/MagicUpFavorites.tsx`, `src/features/magic-up/components/InspirationGallery.tsx`, `src/features/video/pages/CharacterStudio.tsx`, `src/features/magic-up/pages/__tests__/MagicUpHistory.test.tsx`, `src/features/magic-up/components/MagicUpResultsGrid.tsx`, `src/features/magic-up/components/DownloadMenu.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'e.target === e.currentTarget'` nos 4 arquivos → 1 em cada
  - [ ] `MagicUpHistory.test.tsx` ganha caso: Enter em 'Adicionar aos favoritos' chama `toggleFavorite` 1 vez e não abre 'Detalhes'
  - [ ] Teste da InspirationGallery: Enter em 'Copiar prompt' não chama `onUsePrompt`
  - [ ] `grep -c 'hover:none)\]:bg-black/60' src/features/magic-up/pages/MagicUpHistory.tsx src/features/magic-up/pages/MagicUpFavorites.tsx src/features/magic-up/components/MagicUpResultsGrid.tsx` → 1 ou mais em cada
  - [ ] Em 375x812 com toque emulado, em /magicup/history, o fundo calculado de cada ícone é rgba(0, 0, 0, 0.6)
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: P150-E132, P150-E133 → resolvido (E110)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E111 — Trocar os três textos técnicos do Magic Up e da Inspiração

- **Rastreio:** DS-I66, DS-I45, DS-I93
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E112, E113
- **Objetivo de negócio:** ninguém lê termo técnico justamente quando algo deu errado.
- **Tipo:** front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo:** DS-I66 (`AUDITORIA.md` §6): O campo virou 'Identificador', mas o hook ainda responde 'Slug inválido: …' e a tela mostra essa mensagem. Evidência: `src/features/magic-up/pages/MagicUpStyles.tsx:144`; `src/features/magic-up/hooks/use-magic-up-styles.ts:47` · DS-I45 (`AUDITORIA.md` §6): O topo ainda mostra 'feed N · sugestão N · link N' para todos. Evidência: `src/features/video/pages/VideoInspiration.tsx:245-253` · DS-I93 (`AUDITORIA.md` §6): Só a maiúscula mudou ('Total Geradas' virou 'Total geradas'); a frase segue sem o substantivo. Evidência: `src/features/magic-up/pages/MagicUpHistory.tsx:230`
- **Escopo — fazer:**
  1. (DS-I66) Em `use-magic-up-styles.ts`, trocar as mensagens com 'Slug inválido' por 'Identificador inválido: use só letras minúsculas, números e hífen (até 40)'.
  2. (DS-I45) Remover o bloco `{popularity && (<span>feed …</span>)}`. Os mesmos números continuam no painel de origem dos remixes em Organização.
  3. (DS-I93) Trocar `label="Total geradas"` por `label="Imagens geradas"`, que concorda com 'Favoritas' ao lado.
- **Escopo — NÃO fazer:** Não mudar a coluna `slug` nem a regra de validação. Não remover o selo de popularidade dos cartões nem a ordenação 'Mais usadas'. Não mexer em textos, cores ou ordem de outras partes da tela.
- **Arquivos/objetos esperados:** `src/features/magic-up/hooks/use-magic-up-styles.ts`, `src/features/video/pages/VideoInspiration.tsx`, `src/features/magic-up/pages/MagicUpHistory.tsx`
- **Checklist de conclusão:**
  - [ ] `grep -c 'Slug inv' src/features/magic-up/hooks/use-magic-up-styles.ts` → 0
  - [ ] `grep -c 'Identificador inv' src/features/magic-up/hooks/use-magic-up-styles.ts` → 2
  - [ ] `grep -c 'popularity.byOrigin' src/features/video/pages/VideoInspiration.tsx` → 0
  - [ ] `npx tsc -p tsconfig.app.json --noEmit` → 0 erros
  - [ ] `grep -c 'Total geradas' src/features/magic-up/pages/MagicUpHistory.tsx` → 0
  - [ ] `grep -c 'label="Imagens geradas"' src/features/magic-up/pages/MagicUpHistory.tsx` → 1
  - [ ] CI verde e PR mergeada na `main`
  - [ ] Deploy confirmado (id da Vercel em READY)
  - [ ] Comportamento do título visto em produção (captura, request ou consulta com data)
  - [ ] Inventário atualizado: DS-I66, DS-I45, DS-I93 → resolvido (E111)
- **Evidência a anexar:** link da PR, id da publicação e saída das checagens · **Rollback:** reverter a PR · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E112 — Provar texto, leitura de imagem, imagem do Magic Up e remoção de fundo

- **Rastreio:** FN-3.5
- **Onda / ordem:** onda 6 · depois de E001 · paralelizável com E110, E111
- **Objetivo de negócio:** acabar com isto: pode falhar no primeiro uso com cliente.
- **Tipo:** verificação · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim
- **Decisão pendente:** D04
- **Contexto mínimo:** FN-3.5 (`_auditoria-implementacao-2026-11-28.md`): Provar as cinco funções com resultado salvo e custo registrado. Evidência: `supabase/functions/_shared/ai.ts`; funções mockup-ai, magic-up-jobs, asset-ocr, brand-guidelines-infer e video-generate.
- **Escopo — fazer:**
  1. Com usuário de teste, rodar OCR em uma imagem, sugestão de guia de marca e sugestão de posição no mockup; conferir resultado na tela e linha em `ai_usage_log`.
  2. Gerar uma imagem e remover o fundo de uma logo de exemplo.
- **Escopo — NÃO fazer:** Não usar arte de cliente real. Não passar de 2 imagens.
- **Arquivos/objetos esperados:** `docs/prod-readiness.md`
- **Checklist de conclusão:**
  - [ ] Aprovação humana registrada (quem/quando) antes de aplicar
  - [ ] três resultados salvos
  - [ ] `ai_usage_log` ganhou 1 linha por chamada, com modelo e custo
  - [ ] nenhum erro 5xx nos registros
  - [ ] imagem aparece em Meus criativos após recarregar
  - [ ] custo registrado e descontado da cota
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou fechar o item)
  - [ ] Matriz atualizada: parte desta etapa feita
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E113 — Provar um vídeo curto

- **Rastreio:** FN-3.5
- **Onda / ordem:** onda 6 · depois de E091, E112 · paralelizável com E110, E111
- **Objetivo de negócio:** acabar com isto: pode falhar no primeiro uso com cliente.
- **Tipo:** verificação · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04
- **Contexto mínimo:** FN-3.5 (`_auditoria-implementacao-2026-11-28.md`): Provar as cinco funções com resultado salvo e custo registrado. Evidência: `supabase/functions/_shared/ai.ts`; funções mockup-ai, magic-up-jobs, asset-ocr, brand-guidelines-infer e video-generate.
- **Escopo — fazer:**
  1. Só após o sim ao custo: gerar 1 vídeo na menor duração.
- **Escopo — NÃO fazer:** Não gerar mais de 1 vídeo.
- **Arquivos/objetos esperados:** `docs/prod-readiness.md`
- **Checklist de conclusão:**
  - [ ] vídeo toca na tela de vídeos
  - [ ] `ai_usage_log` traz a linha com custo
  - [ ] Resultado registrado no plano + decisão de fluxo (seguir ou fechar o item)
  - [ ] Inventário atualizado: FN-3.5 → resolvido (E113)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).

### E114 — Verificar a onda 6 em produção

- **Rastreio:** IDs de E091–E113
- **Onda / ordem:** onda 6 · depois de E091–E113 · paralelizável com nenhuma
- **Objetivo de negócio:** o que foi gerado e pago aparece, abre e pode ser reencontrado.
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
  - [ ] E091–E113: cada uma ✅ concluída, ⛔ bloqueada com a decisão que falta ou ⏭ não se aplica
  - [ ] Uma evidência de produção por etapa concluída que muda comportamento (request, consulta ou captura com data)
  - [ ] CI da `main` com conclusão success e última publicação da Vercel em READY (ids registrados)
  - [ ] Resultado registrado no plano + decisão de fluxo (abrir a próxima onda ou reabrir Exxx)
- **Evidência a anexar:** saída dos comandos ou consultas, com data · **Rollback:** não se aplica, só leitura · **Se travar:** registrar o bloqueio aqui e parar (regra 10).
