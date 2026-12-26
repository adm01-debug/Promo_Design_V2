# AUDITORIA DE DESIGN — Promo Design V2

Commit auditado: `d4ece96`, o mesmo que está no ar em `supply.gift.app.br` (Vercel). Data: 23/12/2026.
Plano: [PLANO-150.md](PLANO-150.md) · Padrão: [PADRAO-ALVO.md](PADRAO-ALVO.md) · Pedido original: [BRIEFING.md](BRIEFING.md)

**Índice:** 1 Resumo para o dono · 2 O que importa neste sistema · 3 Inventário em números · 4 Espaços vazios e quebras · 5 Na cadeira do usuário · 6 Achados e etapa de cada um · 7 Cobertura · 8 Fora de escopo · 9 Não verificado

**Como as telas foram vistas:** as telas internas pedem login e não há credencial de teste. Por isso o mesmo código foi montado localmente e aberto com dados simulados, sem tocar no banco real: 45 telas, 495 capturas, em 375×812, 1366×768 e 1920×1080, nos temas escuro e claro, com conteúdo normal, extremo, vazio, 1 item, erro e carregando.

---

## 1. Resumo para o dono

O sistema tem base boa: cor por token, um conjunto só de ícones, foco de teclado visível, espaçamento quase todo na grade. O que cansa quem usa é outra coisa: letra pequena demais, tela que corta botão no notebook, situação que não avisa quando algo deu errado e o mesmo elemento com tamanho diferente em cada tela.

### Notas (0 a 10)

A nota é conta, não opinião: média dos percentuais da dimensão, dividida por 10. As medidas estão na linha de base, logo abaixo.

| Dimensão                       | Nota    | O número que mais pesa                                         |
| ------------------------------ | ------- | -------------------------------------------------------------- |
| Texto: tamanho e fonte         | **5,6** | 44,4% de títulos de página entre 20 e 24 px (20 de 45)         |
| Proporção de controles e cards | **6,4** | 52,4% de botões na tela com 32, 36 ou 40 px (228 de 435)       |
| Espaçamento                    | **8,4** | 83,2% de espaços na escala (3.418 de 4.106)                    |
| Espaços vazios e largura       | **3,9** | 30,8% de rotas com o mesmo recipiente de página (12 de 39)     |
| Quebras de design              | **7,9** | 51,1% de telas sem rolagem lateral em 375 px (23 de 45)        |
| Cor e contraste                | **7,0** | 30,2% de pares de token legíveis, claro (16 de 53)             |
| Forma e movimento              | **5,4** | 19,0% de sombras no padrão (15 de 79)                          |
| Componentes únicos             | **6,3** | 43,8% de tabelas pelo componente (7 de 16)                     |
| Estados e retorno              | **2,2** | 0,0% de listas que avisam falha ao carregar (0 de 12 testadas) |
| Navegação                      | **3,1** | 0,0% de telas com título próprio na aba (0 de 45)              |
| Acessibilidade                 | **6,6** | 13,0% de controles com 44 px no celular (217 de 1.667)         |
| Textos e formatos              | **7,2** | 45,0% de números em formato brasileiro (50 de 111)             |
| **Média geral**                | **5,8** | média simples das 12 dimensões                                 |

### Os 10 piores problemas

1. **Quando o servidor falha, o sistema diz que não há nada.** Nas 12 listas testadas com falha, nenhuma avisou: Clientes diz "Nenhum cliente cadastrado", o Painel de OS afirma que não há entrega atrasada. `src/features/service-orders/pages/ServiceOrderDashboard.tsx:77`
2. **A tecla Esc fecha a janela e também sai da tela.** Na OS, o que foi digitado se perde sem aviso. `src/components/Breadcrumbs.tsx:36`
3. **No notebook de 1366 px, 5 telas cortam conteúdo à direita:** Biblioteca (o botão Novo asset fica fora da tela), Pré-visualização (a arte começa em x=1314), Prompts, Clientes e o editor de mockup. `src/components/AppLayout.tsx:152`
4. **No card de cliente, os botões invadem o card vizinho.** Clicar em Excluir de um cliente pode acionar outro. `src/features/clients/pages/ClientsPage.tsx:250`
5. **O painel direito do editor de mockup não rola.** Posição, Aprovação e Exportação ficam inalcançáveis. `src/features/mockup/components/EditorRightPanel.tsx:200`
6. **O cliente avalia uma arte diferente da real no celular:** a moldura deformada tira a logo do lugar e o zoom aumenta só a logo. `src/features/mockup/pages/ClientApprovalPage.tsx:334`
7. **30% dos textos têm menos de 12 px.** Na lista de OS, o prazo de entrega é o texto mais apagado da tela (10 px, contraste 2,64:1). `src/features/service-orders/pages/ServiceOrderList.tsx:523`
8. **O menu do celular fecha ao toque** em módulo, avisos ou Sair, sem fazer nada. Não dá para sair da conta pelo celular. `src/components/AppLayout.tsx:121`
9. **O menu lateral mostra 4 de 17 itens em 1366×768,** porque o rodapé fixo ocupa 496 px. `src/components/AppSidebar.tsx:250`
10. **No tema claro, a cor principal não tem leitura:** 2,85:1 em botões e links, quando o mínimo é 4,5:1. `src/index.css:100`

### O que o usuário vai perceber depois

- Nada muda de lugar no menu, no fluxo ou na marca. As telas ficam do tamanho certo.
- Tudo cabe no notebook: nenhum botão cortado, nenhuma rolagem para o lado.
- Mais trabalho à vista: 8 ordens na lista em vez de 4, produtos e imagens já na primeira tela.
- Letra legível nos dois temas, com prazo e atraso em destaque.
- O sistema fala: carregando, erro com "Tentar novamente", vazio com o próximo passo, confirmação antes de excluir.
- O celular passa a servir para consultar, aprovar e sair da conta.

### Linha de base

É este quadro que mede o progresso do plano.

| Dimensão                       | Medida                                           | Hoje   | Conta            |
| ------------------------------ | ------------------------------------------------ | ------ | ---------------- |
| Texto: tamanho e fonte         | usos de tamanho na escala de 12 a 30 px          | 65,0%  | 1.318 de 2.027   |
| Texto: tamanho e fonte         | textos na tela com 12 px ou mais                 | 70,3%  | 3.752 de 5.336   |
| Texto: tamanho e fonte         | títulos de página entre 20 e 24 px               | 44,4%  | 20 de 45         |
| Texto: tamanho e fonte         | textos em fonte de código que são mesmo código   | 46,2%  | 381 de 824       |
| Proporção de controles e cards | botões na tela com 32, 36 ou 40 px               | 52,4%  | 228 de 435       |
| Proporção de controles e cards | campos na tela com 32, 36 ou 40 px               | 79,2%  | 95 de 120        |
| Proporção de controles e cards | cards com respiro de 16 a 24 px                  | 64,5%  | 220 de 341       |
| Proporção de controles e cards | ícones de 16 a 20 px ao lado de texto            | 60,5%  | 602 de 995       |
| Espaçamento                    | espaços na escala                                | 83,2%  | 3.418 de 4.106   |
| Espaçamento                    | espaços na grade de 4 px                         | 85,2%  | 3.498 de 4.106   |
| Espaços vazios e largura       | rotas com o mesmo recipiente de página           | 30,8%  | 12 de 39         |
| Espaços vazios e largura       | rotas sem área morta em 1366 px                  | 50,0%  | 19 de 38         |
| Espaços vazios e largura       | rotas sem área morta em 1920 px                  | 36,8%  | 14 de 38         |
| Quebras de design              | telas sem rolagem lateral em 375 px              | 51,1%  | 23 de 45         |
| Quebras de design              | telas sem rolagem lateral em 1366 px             | 88,9%  | 40 de 45         |
| Quebras de design              | telas sem rolagem lateral em 1920 px             | 97,8%  | 44 de 45         |
| Cor e contraste                | cor por token                                    | 92,2%  | 3.848 de 4.173   |
| Cor e contraste                | pares de token legíveis, escuro                  | 66,0%  | 35 de 53         |
| Cor e contraste                | pares de token legíveis, claro                   | 30,2%  | 16 de 53         |
| Cor e contraste                | textos legíveis na tela, escuro                  | 86,1%  | 4.523 de 5.252   |
| Cor e contraste                | textos legíveis na tela, claro                   | 75,5%  | 3.963 de 5.252   |
| Forma e movimento              | cantos no padrão                                 | 75,2%  | 573 de 762       |
| Forma e movimento              | sombras no padrão                                | 19,0%  | 15 de 79         |
| Forma e movimento              | camadas na escala                                | 89,3%  | 67 de 75         |
| Forma e movimento              | durações de 150 a 250 ms                         | 34,1%  | 14 de 41         |
| Componentes únicos             | botões, campos e listas pelo componente          | 77,2%  | 625 de 810       |
| Componentes únicos             | botões sem altura trocada à mão                  | 56,4%  | 272 de 482       |
| Componentes únicos             | tabelas pelo componente                          | 43,8%  | 7 de 16          |
| Componentes únicos             | confirmações pelo diálogo do sistema             | 60,7%  | 17 de 28         |
| Componentes únicos             | arquivos no sistema de aviso principal           | 78,3%  | 72 de 92         |
| Estados e retorno              | listas que avisam falha ao carregar              | 0,0%   | 0 de 12 testadas |
| Estados e retorno              | listas que não dizem vazio enquanto carregam     | 66,7%  | 8 de 12          |
| Estados e retorno              | botões com hover, foco, pressionado e desativado | 0,2%   | 1 de 632         |
| Navegação                      | telas com trilha toda em português               | 48,7%  | 19 de 39         |
| Navegação                      | telas com título próprio na aba                  | 0,0%   | 0 de 45          |
| Navegação                      | item da tela atual visível no menu, 1366 px      | 17,2%  | 5 de 29          |
| Navegação                      | telas do menu achadas na busca rápida            | 58,8%  | 20 de 34         |
| Acessibilidade                 | botões de ícone com nome                         | 76,7%  | 122 de 159       |
| Acessibilidade                 | campos com rótulo ligado                         | 38,6%  | 80 de 207        |
| Acessibilidade                 | imagens com descrição                            | 100,0% | 73 de 73         |
| Acessibilidade                 | paradas de Tab com foco visível                  | 99,8%  | 1.604 de 1.607   |
| Acessibilidade                 | controles com 44 px no celular                   | 13,0%  | 217 de 1.667     |
| Textos e formatos              | textos em português correto                      | 88,8%  | 3.679 de 4.143   |
| Textos e formatos              | datas em formato brasileiro                      | 86,0%  | 86 de 100        |
| Textos e formatos              | números em formato brasileiro                    | 45,0%  | 50 de 111        |
| Textos e formatos              | botões com maiúscula só no início                | 66,7%  | 66 de 99         |

---

## 2. O que importa neste sistema

**Para que serve.** Suíte interna de criação de uma empresa de brindes: escolher o produto, aplicar a logo do cliente, mandar para aprovação, abrir a ordem de serviço de gravação e produzir imagem e vídeo de divulgação. Guarda clientes, marcas e arquivos.

**Quem usa.** Cinco papéis no código (`src/contexts/OrganizationContext.tsx:8`) e um externo:

| Perfil                 | Papel no código          | O que faz mais                                                  |
| ---------------------- | ------------------------ | --------------------------------------------------------------- |
| Designer               | `designer`               | mockup, arte, OS, imagem e vídeo; é quem passa o dia no sistema |
| Produção               | `viewer` ou `designer`   | consulta OS, prazo e técnica; muda situação                     |
| Atendimento / vendedor | `approver` ou `designer` | acha mockup, pede aprovação, cuida da marca do cliente          |
| Dono / administrador   | `owner`, `admin`         | acompanha o dia, custo de IA, pessoas e auditoria               |
| Cliente final          | link público, sem login  | aprova a arte e consulta a marca, muitas vezes no celular       |

A relação entre função e papel é leitura do código e das telas; o banco real não foi consultado.

**Onde é usado.** Notebook de escritório (1366 px) e monitor grande, uso contínuo. Celular é eventual para a equipe e provável para o cliente. A frequência de uso é inferida do código: o Web Analytics da Vercel está desligado neste projeto, então não há número real de acessos por tela.

**O que pesa mais nas etapas:** lista, formulário e painel de OS; Mockup Studio e editor; aprovação do cliente; clientes; catálogo; biblioteca; Gerar Imagem e Histórico. Pesa menos: Configurações, Organização, Integrações, Auditoria e Documentação.

**Reconhecimento técnico**

| Item        | Situação                                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Stack       | React 18, TypeScript, Vite, Tailwind 3, shadcn/ui (Radix), framer-motion, TanStack Query, Zustand, recharts, lucide-react                              |
| Tokens      | variáveis em `src/index.css` (`:root` é o tema escuro, `.light` é o claro) e `tailwind.config.ts`; não há token de tamanho de texto, camada ou gráfico |
| Fontes      | Google Fonts em `index.html:22`, com `display=swap`: Inter, Space Grotesk, JetBrains Mono                                                              |
| Rotas       | 44 telas e 6 redirecionamentos em `src/App.tsx`                                                                                                        |
| Componentes | 31 em `src/components` e 47 em `src/components/ui`; 150 botões e 29 campos feitos à mão nas telas                                                      |

**Referências de proporção** (Atlassian, Shopify Polaris e Linear, com link e número): ver o fim do [PADRAO-ALVO.md](PADRAO-ALVO.md#referências-de-proporção-não-de-cópia).

### Tarefas frequentes: ordens de serviço, clientes, catálogo e painel

| Perfil       | Tarefa                             | Tela → ação → tela                                                 | Procura primeiro               | Ação principal     |
| ------------ | ---------------------------------- | ------------------------------------------------------------------ | ------------------------------ | ------------------ |
| Designer     | Abrir uma OS                       | menu Nova OS → os-form → preencher 24 campos → Salvar → fica na OS | cliente e produto              | Salvar             |
| Designer     | Usar produto do catálogo na OS     | os-form → Buscar no catálogo → seletor → escolher → os-form        | foto e nome                    | escolher produto   |
| Designer     | Achar marca ou contato do cliente  | menu Clientes → buscar → Marca ou Contatos                         | nome do cliente                | Novo cliente       |
| Designer     | Cadastrar ou corrigir produto      | menu Catálogo → buscar → Editar → Salvar                           | nome ou SKU                    | Novo Produto       |
| Produção     | Achar a OS e mudar a situação      | menu Ordens → buscar ou filtrar → "..." → situação → os-list       | nº, produto, prazo             | mudar situação     |
| Produção     | Conferir a ficha antes de produzir | os-list → clicar na OS → os-edit → rolar 3024px → PDF              | situação, prazo, técnica, arte | baixar o PDF       |
| Produção     | Ver o que está atrasado            | menu Painel de OS → rolar → Entregas Atrasadas → os-edit           | quantas e quais atrasadas      | abrir a atrasada   |
| Dono / admin | Ver o dia                          | dashboard → indicador → os-list                                    | abertas e em produção          | ir para a lista    |
| Dono / admin | Acompanhar gasto com IA            | dashboard → Analytics → período → tabela por usuário               | custo no mês                   | nenhuma (consulta) |
| Dono / admin | Escolher blocos do dashboard       | dashboard → Personalizar → widgets → ligar ou mover → dashboard    | nome do bloco                  | ligar/desligar     |
| Todos        | Trocar tema ou ativar 2FA          | menu Configurações → Tema ou Configurar 2FA                        | tema atual                     | Configurar 2FA     |

| Tela      | Tipo                 | Uso      | Primários em 1366     | Salta primeiro              | Importa             |
| --------- | -------------------- | -------- | --------------------- | --------------------------- | ------------------- |
| dashboard | painel               | trabalho | 0                     | mapa de calor de 256px      | abertas e atrasadas |
| widgets   | configuração         | trabalho | 0                     | título 30px                 | interruptores       |
| analytics | painel               | trabalho | 0                     | barras coloridas            | custo do mês        |
| os-form   | formulário           | trabalho | 2: Download, Salvar   | Download ciano              | cliente e produto   |
| os-edit   | detalhe + formulário | trabalho | 2: Download, OS Salva | Download ciano              | situação e prazo    |
| os-list   | lista                | trabalho | 2: Nova OS, Todas     | filtro Todas e selos        | produto e prazo     |
| os-dash   | painel               | trabalho | 1: Ver Todas          | 4 totais de 30px            | atrasadas (y=898)   |
| clients   | lista em cards       | trabalho | 1: Novo cliente       | título 30px e contagem 24px | nome do cliente     |
| catalog   | catálogo             | trabalho | 1: Novo Produto       | 4 cards e 2 gráficos        | busca (y=552)       |
| settings  | configuração         | trabalho | 1: Configurar 2FA     | botão 2FA                   | tema e segurança    |

### Tarefas frequentes: mockup, páginas do cliente e acesso

| Perfil        | Tarefa                      | Passo a passo (tela -> ação -> tela)                                                                                        |
| ------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Designer      | Montar mockup novo          | mockup-new (Produto) -> escolher produto -> Área -> escolher área -> Canvas -> enviar logo, ajustar -> Salvar ou PNG HD     |
| Designer      | Montar as 4 vistas          | mockup-new (Canvas) -> Editor Multivistas -> mockup-editor -> trocar vista, posicionar, marcar vista aprovada -> ARTE FINAL |
| Designer      | Continuar um trabalho       | mockup-drafts -> passar o mouse no cartão -> Editar -> mockup-new?draft                                                     |
| Vendedor      | Pedir aprovação ao cliente  | mockup-editor -> APROVAR CLIENTE -> janela -> Gerar link -> copiar -> enviar fora do sistema                                |
| Vendedor      | Achar mockup antigo         | mockup-history -> buscar -> clicar no cartão -> mockup-new?draft                                                            |
| Vendedor      | Comparar versões            | mockup-compare -> Versão A -> Versão B -> ler tabela de diferenças                                                          |
| Designer      | Reusar modelo               | mockup-templates -> clicar no cartão ou Clonar -> mockup-new                                                                |
| Cliente final | Aprovar a arte (celular)    | link -> approve -> ver faces -> comentar -> Aprovar ou Rejeitar                                                             |
| Cliente final | Consultar o manual da marca | link -> brandpublic -> ler cores, fonte e regras                                                                            |
| Todos         | Entrar                      | auth -> e-mail e senha -> Entrar -> (código de 6 dígitos) -> início                                                         |
| Todos         | Recuperar senha             | auth -> Esqueceu a senha? -> Enviar link -> e-mail -> reset -> Salvar nova senha -> início                                  |

| Tela             | Tipo                          | Trabalho ou vitrine  | Informação procurada primeiro | Ação principal                                |
| ---------------- | ----------------------------- | -------------------- | ----------------------------- | --------------------------------------------- |
| mockup-new       | catálogo + editor em 3 etapas | trabalho             | o produto (nome, SKU)         | escolher produto; no canvas, enviar logo      |
| mockup-editor    | editor                        | trabalho             | a vista atual com a logo      | posicionar logo; depois enviar para aprovação |
| mockup-drafts    | lista em cartões              | trabalho             | nome do mockup e cliente      | abrir rascunho                                |
| mockup-templates | lista em cartões              | trabalho             | miniatura do modelo           | usar modelo                                   |
| mockup-history   | lista em cartões              | trabalho             | nome, cliente e data          | abrir mockup                                  |
| mockup-compare   | detalhe lado a lado           | trabalho             | o que mudou entre A e B       | escolher duas versões                         |
| approve          | detalhe com decisão           | vitrine (cliente)    | a arte aplicada               | Aprovar                                       |
| brandpublic      | detalhe                       | vitrine (cliente)    | nome, cores e regras da marca | copiar cor                                    |
| auth             | formulário                    | vitrine + formulário | campo de e-mail               | Entrar                                        |
| reset            | formulário                    | trabalho             | regra da senha                | Salvar nova senha                             |
| notfound         | aviso                         | vitrine              | como sair                     | voltar ao início                              |

### Tarefas frequentes: Magic Up e Video Studio

| Perfil          | Tarefa                             | Percurso (tela -> ação -> tela)                                                                    | Procura primeiro              | Ação principal                     |
| --------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------- | ----------------------------- | ---------------------------------- |
| Designer        | Gerar imagem de um produto         | Gerar Imagem -> Selecionar Produto -> janela de produtos -> escolher -> Gerar -> Fila -> Histórico | o produto                     | Gerar                              |
| Designer        | Gerar a partir de um prompt pronto | Prompts -> buscar -> Usar -> Gerar Imagem -> Gerar -> Fila                                         | o prompt pelo título          | Usar                               |
| Designer        | Achar e baixar imagem antiga       | Histórico -> filtrar -> cartão -> detalhe -> Baixar                                                | a miniatura e a data          | Baixar imagem                      |
| Designer        | Rever favoritos                    | Favoritos -> cartão -> detalhe -> Baixar                                                           | a miniatura                   | Baixar imagem                      |
| Designer        | Fazer vídeo de um produto          | Novo Vídeo: Produto -> Configurar -> Preview -> Gerar Vídeo -> Histórico                           | o produto                     | Pré-visualizar, depois Gerar Vídeo |
| Designer        | Fazer vídeo a partir de receita    | Inspiração -> filtrar -> Remixar -> Novo Vídeo                                                     | receita parecida com o pedido | Remixar no Studio                  |
| Designer        | Definir clima e cor do vídeo       | Moodboard ou Cinema -> escolher -> Aplicar ao Vídeo -> Novo Vídeo                                  | opções e prévia               | Aplicar ao Vídeo                   |
| Designer        | Variar cenário                     | Photodump -> produto -> cenários -> Gerar -> Baixar cada uma                                       | o cenário                     | Gerar cenas                        |
| Produção        | Ver se a geração terminou          | Fila -> filtrar -> (não abre a imagem) -> Histórico                                                | situação e hora               | abrir a imagem pronta (falta)      |
| Gestor de marca | Cadastrar estilo                   | Estilos -> preencher -> Criar estilo                                                               | estilos existentes            | Criar estilo                       |
| Gestor de marca | Cadastrar personagem               | Personagens -> Novo Personagem -> Criar -> Usar no Vídeo                                           | a lista                       | Novo Personagem                    |

| Tela              | Tipo                   | Trabalho ou vitrine | Salta aos olhos primeiro                        | O que importa              |
| ----------------- | ---------------------- | ------------------- | ----------------------------------------------- | -------------------------- |
| mu-generate       | formulário + painel    | trabalho            | parede de estilos à esquerda                    | produto e prompt           |
| mu-prompts        | catálogo               | trabalho            | 25 botões Usar com degradê                      | título do prompt           |
| mu-history        | lista em grade         | trabalho            | gráficos (65% da janela em 1366)                | imagens                    |
| mu-favorites      | lista em grade         | trabalho            | imagens                                         | imagens                    |
| mu-styles         | configuração           | trabalho            | formulário de criação                           | estilos existentes         |
| mu-jobs           | lista                  | trabalho            | 5 cartões de número + 6 filtros iguais          | situação da última geração |
| video-new         | formulário em 3 passos | trabalho            | fotos (passo 1), opções (passo 2)               | produto, prévia, avançar   |
| video-moodboard   | formulário             | trabalho            | Defina sua Direção Criativa, maior que o título | as 3 escolhas obrigatórias |
| video-photodump   | formulário + resultado | trabalho            | 2 botões de gerar                               | cenário e resultado        |
| video-cinema      | painel de ajuste       | trabalho            | faixa preta (39% do palco em 1366, 51% em 1920) | a prévia                   |
| video-inspiration | catálogo               | vitrine             | 12 botões com degradê                           | nome e efeito da receita   |
| video-characters  | lista + detalhe        | trabalho            | botão no meio da área vazia                     | a lista                    |
| video-history     | lista em grade         | trabalho            | gráfico inventado                               | os vídeos                  |

### Tarefas frequentes: biblioteca, marca e administração

| Perfil      | Tarefa                             | Passo a passo (tela -> ação -> tela)                                                                                                         | Cliques           |
| ----------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Designer    | Achar e baixar uma arte            | Qualquer tela -> menu Mockup Studio -> rolar o menu -> Biblioteca (DAM) -> buscar pelo nome -> clicar no cartão -> rolar o detalhe -> Baixar | 5 + 2 rolagens    |
| Designer    | Guardar arte nova                  | Biblioteca -> rolar para o lado (1366) -> Novo asset -> escolher tipo e arquivo -> Enviar -> Biblioteca                                      | 4 + 1 rolagem     |
| Designer    | Conferir a arte grande             | Biblioteca -> cartão -> Abrir no Preview -> rolar para o lado -> Preview                                                                     | 3 + 1 rolagem     |
| Designer    | Juntar artes de uma campanha       | Coleções -> Nova coleção -> abrir -> clicar no + entre os 20 mais novos                                                                      | 4 ou mais         |
| Atendimento | Cadastrar a marca do cliente       | Clientes -> cliente -> Guia da marca -> preencher -> rolar ao topo -> Salvar                                                                 | 4 + 1 rolagem     |
| Atendimento | Mandar a marca ao cliente          | Guia da marca -> Compartilhar -> copiar link                                                                                                 | 3                 |
| Atendimento | Voltar uma versão da marca         | Guia da marca -> Histórico -> versão -> Restaurar                                                                                            | 3                 |
| Produção    | Ver por que a OS não chegou ao ERP | Integrações -> situação Falhou -> ler erro -> Reprocessar                                                                                    | 3                 |
| Produção    | Abrir a OS do aviso                | Sino -> aviso -> Página não encontrada                                                                                                       | 2 (falha)         |
| Gestor      | Descobrir quem mudou uma OS        | Auditoria -> tabela e período -> Ver em cada linha -> Evento                                                                                 | 4 ou mais         |
| Gestor      | Convidar ou remover pessoa         | Organização -> rolar 5449 px -> Membros -> Convidar                                                                                          | 2 + rolagem longa |
| Gestor      | Recuperar arquivo apagado          | Lixeira -> marcar -> Restaurar                                                                                                               | 3                 |

#### Tipo, informação e ação principal de cada tela

| Tela                                            | Tipo       | Uso      | Procura primeiro            | Ação principal | Ação principal visível a 1366x768 |
| ----------------------------------------------- | ---------- | -------- | --------------------------- | -------------- | --------------------------------- |
| Biblioteca (/dam)                               | catálogo   | trabalho | miniatura e nome do arquivo | Novo asset     | não, fora da tela à direita       |
| Coleções (/dam/collections)                     | catálogo   | trabalho | nome da coleção             | Nova coleção   | sim                               |
| Lixeira (/dam/trash)                            | lista      | trabalho | arquivo apagado             | Restaurar      | sim, desligada                    |
| Preview (/dam/preview)                          | detalhe    | trabalho | a arte                      | ver e baixar   | não, imagem começa em x=1314      |
| Guia da marca (/clients/:id/brand)              | formulário | trabalho | cores e logo                | Salvar         | sim, só no topo                   |
| Histórico da marca (/clients/:id/brand/history) | detalhe    | trabalho | o que mudou                 | Restaurar      | depois de escolher a versão       |
| Organização (/organization)                     | painel     | trabalho | membros                     | Convidar       | não, em 5449 px                   |
| Integrações (/integrations)                     | lista      | trabalho | o que falhou                | Reprocessar    | sim, 3 linhas                     |
| Auditoria (/audit)                              | lista      | trabalho | quem fez o quê              | Ver            | sim, 4 linhas                     |
| Evento (/audit/event/:id)                       | detalhe    | trabalho | antes e depois              | ler            | sim                               |
| Documentação (/docs)                            | detalhe    | trabalho | tecnologia e regras         | ler            | sim                               |

## 3. Inventário em números

Contagens por script, sem testes, stories e tipos gerados. Os valores "corrigidos" citados nas tabelas de cor são o cálculo mínimo do auditor; o valor que vale é o do [PADRAO-ALVO.md](PADRAO-ALVO.md).

### 3.1 Tipografia e proporção

#### Linha de base de tipografia e proporção

| Dimensão                                                   | Hoje  | Conta     | Como contou                                                                             |
| ---------------------------------------------------------- | ----- | --------- | --------------------------------------------------------------------------------------- |
| Usos de tamanho na escala 12/14/16/18/20/24/30             | 65,0% | 1318/2027 | classes text-* e text-[..] por AST, 442 arquivos ts/tsx, sem testes, stories e types.ts |
| Usos de tamanho com 12px ou mais no código                 | 65,4% | 1325/2027 | mesma contagem                                                                          |
| Textos visíveis com 12px ou mais                           | 70,3% | 3752/5336 | elementos com texto próprio em 45 telas, 1366x768, dados simulados                      |
| Títulos de página (H1) entre 20 e 24px                     | 44,4% | 20/45     | primeiro H1 visível de cada uma das 45 telas                                            |
| Botões do componente em 32/36/40px                         | 72,6% | 350/482   | altura resolvida de variante + classe, AST, fora de ui/                                 |
| Botões visíveis em 32/36/40px                              | 52,4% | 228/435   | botões com caixa de até 60px de altura na área principal                                |
| Campos do componente (Input e SelectTrigger) em 32/36/40px | 91,8% | 123/134   | AST: Input 90 de 95, SelectTrigger 33 de 39                                             |
| Campos visíveis em 32/36/40px                              | 79,2% | 95/120    | input, select e combobox na área principal                                              |
| Botões e campos do código em 32/36/40px (soma)             | 76,8% | 473/616   | soma das linhas de componente                                                           |
| Campos com 16px ou mais no celular                         | 69,9% | 72/103    | 375x812, 45 telas                                                                       |
| Cards com espaçamento interno entre 16 e 24px              | 64,5% | 220/341   | cards visíveis em 1366x768                                                              |
| Ícones ao lado de texto entre 16 e 20px                    | 60,5% | 602/995   | svg vizinho de texto na mesma linha                                                     |

#### 30 maiores textos do sistema

| #   | px  | Onde                            | Arquivo:linha                                                       | Contexto                   |
| --- | --- | ------------------------------- | ------------------------------------------------------------------- | -------------------------- |
| 1   | 160 | 404 de erro                     | src/pages/NotFound.tsx:32                                           | vitrine                    |
| 2   | 72  | emoji da animação               | src/features/video/components/animations/AmbassadorAnimation.tsx:13 | animação de vídeo          |
| 3   | 48  | chamada do login                | src/components/AuthLeftPanel.tsx:64                                 | vitrine                    |
| 4   | 48  | emoji do personagem, detalhe    | src/features/video/pages/CharacterStudio.tsx:323                    | trabalho                   |
| 5   | 36  | # do markdown (prose), peso 800 | src/pages/ArchitectureDocs.tsx:25                                   | trabalho                   |
| 6   | 30  | H1 Trilha de auditoria          | src/features/audit/pages/AuditLogPage.tsx:182                       | trabalho                   |
| 7   | 30  | H1 Clientes                     | src/features/clients/pages/ClientsPage.tsx:206                      | trabalho                   |
| 8   | 30  | título de exemplo               | src/features/dam/components/BrandApplicationPreview.tsx:84          | prévia da marca do cliente |
| 9   | 30  | inicial do cliente              | src/features/dam/components/BrandPreviewCard.tsx:54                 | prévia da marca do cliente |
| 10  | 30  | nome do cliente                 | src/features/dam/components/BrandPreviewCard.tsx:60                 | prévia da marca do cliente |
| 11  | 30  | H1 Analytics de uso             | src/features/dashboard/pages/DashboardAnalyticsPage.tsx:109         | trabalho                   |
| 12  | 30  | emoji de erro                   | src/features/mockup/pages/ClientApprovalPage.tsx:222                | página pública do cliente  |
| 13  | 30  | emoji de vazio                  | src/features/mockup/pages/ClientApprovalPage.tsx:230                | página pública do cliente  |
| 14  | 30  | H1 Organizações                 | src/features/organization/pages/OrganizationPage.tsx:99             | trabalho                   |
| 15  | 30  | número por status               | src/features/service-orders/pages/ServiceOrderDashboard.tsx:126     | trabalho                   |
| 16  | 30  | emoji do personagem, lista      | src/features/video/pages/CharacterStudio.tsx:242                    | trabalho                   |
| 17  | 30  | H1 do login                     | src/pages/Auth.tsx:120                                              | vitrine                    |
| 18  | 30  | H1 Widgets                      | src/pages/DashboardWidgetsPage.tsx:94                               | trabalho                   |
| 19  | 24  | marca no menu                   | src/components/AppSidebar.tsx:240                                   | trabalho                   |
| 20  | 24  | CardTitle padrão                | src/components/ui/card.tsx:27                                       | trabalho                   |
| 21  | 24  | H1 Evento                       | src/features/audit/pages/AuditEventDetailPage.tsx:187               | trabalho                   |
| 22  | 24  | indicador                       | src/features/catalog/components/CatalogAnalytics.tsx:65             | trabalho                   |
| 23  | 24  | indicador                       | src/features/catalog/components/CatalogAnalytics.tsx:69             | trabalho                   |
| 24  | 24  | indicador                       | src/features/catalog/components/CatalogAnalytics.tsx:73             | trabalho                   |
| 25  | 24  | indicador                       | src/features/catalog/components/CatalogAnalytics.tsx:77             | trabalho                   |
| 26  | 24  | H1 Catálogo                     | src/features/catalog/pages/CatalogPage.tsx:158                      | trabalho                   |
| 27  | 24  | nota de aderência               | src/features/dam/components/BrandAdherenceGauge.tsx:61              | trabalho                   |
| 28  | 24  | amostra de fonte                | src/features/dam/components/BrandPreviewCard.tsx:118                | prévia da marca do cliente |
| 29  | 24  | H1 Biblioteca                   | src/features/dam/components/DamLibraryHeader.tsx:83                 | trabalho                   |
| 30  | 24  | H1 Brand Guidelines             | src/features/dam/pages/BrandGuidelinesPage.tsx:522                  | trabalho                   |

Total com 24px ou mais: 55 linhas de código (maior tamanho de cada linha, incluindo variantes sm/md/xl).

#### Textos de 30px ou mais em tela de trabalho

| px  | Onde                            | Arquivo:linha                                                   | Alvo        |
| --- | ------------------------------- | --------------------------------------------------------------- | ----------- |
| 48  | emoji do personagem, detalhe    | src/features/video/pages/CharacterStudio.tsx:323                | 32 ou menos |
| 36  | # do markdown (prose), peso 800 | src/pages/ArchitectureDocs.tsx:25                               | 24          |
| 30  | H1 Trilha de auditoria          | src/features/audit/pages/AuditLogPage.tsx:182                   | 24          |
| 30  | H1 Clientes                     | src/features/clients/pages/ClientsPage.tsx:206                  | 24          |
| 30  | H1 Analytics de uso             | src/features/dashboard/pages/DashboardAnalyticsPage.tsx:109     | 24          |
| 30  | H1 Organizações                 | src/features/organization/pages/OrganizationPage.tsx:99         | 24          |
| 30  | número por status               | src/features/service-orders/pages/ServiceOrderDashboard.tsx:126 | 24          |
| 30  | emoji do personagem, lista      | src/features/video/pages/CharacterStudio.tsx:242                | 32 ou menos |
| 30  | H1 Widgets                      | src/pages/DashboardWidgetsPage.tsx:94                           | 24          |

#### Rota, título, corpo e razão em 1366x768

| Rota                           | H1 px | Peso | Corpo px | Razão | Maior px | Tamanhos | Textos <12px | H1 20–24 |
| ------------------------------ | ----- | ---- | -------- | ----- | -------- | -------- | ------------ | -------- |
| /auth                          | 30    | 700  | 12       | 2,50  | 48       | 7        | 4%           | vitrine  |
| /mockup/approve/:token         | 24    | 700  | 12       | 2,00  | 24       | 4        | 7%           | ok       |
| /reset-password#type=recovery  | 20    | 700  | 14       | 1,43  | 20       | 2        | 0%           | ok       |
| /rota-inexistente              | 24    | 700  | 14       | 1,71  | 160      | 4        | 0%           | ok       |
| /brand/public/:token           | 24    | 700  | 12       | 2,00  | 30       | 8        | 45%          | ok       |
| /                              | 24    | 700  | 12       | 2,00  | 24       | 6        | 35%          | ok       |
| /dashboard/widgets             | 30    | 600  | 12       | 2,50  | 30       | 4        | 0%           | fora     |
| /dashboard/analytics           | 30    | 600  | 14       | 2,14  | 30       | 7        | 42%          | fora     |
| /mockup/new                    | 14    | 600  | 12       | 1,17  | 14       | 4        | 57%          | fora     |
| /mockup/drafts                 | 20    | 700  | 14       | 1,43  | 24       | 6        | 25%          | ok       |
| /mockup/templates              | 20    | 700  | 14       | 1,43  | 20       | 4        | 41%          | ok       |
| /mockup/compare                | 20    | 700  | 14       | 1,43  | 20       | 3        | 0%           | ok       |
| /mockup/history                | 20    | 700  | 14       | 1,43  | 20       | 4        | 47%          | ok       |
| /mockup/editor?id=:id          | 14    | 600  | 10       | 1,40  | 24       | 7        | 69%          | fora     |
| /mockup/service-order          | 16    | 700  | 12       | 1,33  | 16       | 4        | 2%           | fora     |
| /mockup/service-order?edit=:id | 16    | 700  | 12       | 1,33  | 16       | 4        | 1%           | fora     |
| /mockup/service-orders         | 18    | 700  | 12       | 1,50  | 18       | 4        | 46%          | fora     |
| /mockup/service-dashboard      | 20    | 700  | 10       | 2,00  | 30       | 6        | 57%          | ok       |
| /catalog                       | 24    | 700  | 12       | 2,00  | 24       | 5        | 20%          | ok       |
| /magicup/generate              | 14    | 600  | 9        | 1,56  | 24       | 6        | 59%          | fora     |
| /magicup/prompts               | 20    | 700  | 12       | 1,67  | 20       | 4        | 43%          | ok       |
| /magicup/favorites             | 14    | 600  | 12       | 1,17  | 14       | 4        | 70%          | fora     |
| /magicup/history               | 14    | 600  | 12       | 1,17  | 20       | 5        | 72%          | fora     |
| /magicup/styles                | 14    | 600  | 12       | 1,17  | 24       | 4        | 19%          | fora     |
| /magicup/jobs                  | 14    | 600  | 10       | 1,40  | 16       | 4        | 44%          | fora     |
| /video/new                     | 14    | 600  | 12       | 1,17  | 14       | 3        | 45%          | fora     |
| /video/moodboard               | 14    | 600  | 9        | 1,56  | 24       | 7        | 42%          | fora     |
| /video/photodump               | 14    | 600  | 12       | 1,17  | 14       | 3        | 48%          | fora     |
| /video/cinema                  | 14    | 600  | 8        | 1,75  | 18       | 6        | 69%          | fora     |
| /video/inspiration             | 14    | 600  | 12       | 1,17  | 14       | 4        | 70%          | fora     |
| /video/characters              | 14    | 600  | 14       | 1,00  | 30       | 6        | 42%          | fora     |
| /video/history                 | 24    | 700  | 14       | 1,71  | 24       | 4        | 44%          | ok       |
| /settings                      | 18    | 700  | 12       | 1,50  | 18       | 4        | 36%          | fora     |
| /clients                       | 30    | 700  | 14       | 2,14  | 30       | 5        | 0%           | fora     |
| /organization                  | 30    | 700  | 14       | 2,14  | 30       | 8        | 8%           | fora     |
| /clients/:id/brand             | 24    | 700  | 12       | 2,00  | 24       | 8        | 31%          | ok       |
| /clients/:id/brand/history     | 20    | 600  | 12       | 1,67  | 20       | 5        | 18%          | ok       |
| /dam/collections               | 24    | 700  | 12       | 2,00  | 24       | 4        | 0%           | ok       |
| /dam                           | 24    | 700  | 14       | 1,71  | 24       | 4        | 34%          | ok       |
| /dam/trash                     | 24    | 700  | 14       | 1,71  | 24       | 4        | 0%           | ok       |
| /dam/preview                   | 14    | 700  | 12       | 1,17  | 16       | 4        | 8%           | fora     |
| /integrations                  | 24    | 600  | 14       | 1,71  | 24       | 3        | 0%           | ok       |
| /audit/event/:id               | 24    | 700  | 12       | 2,00  | 24       | 4        | 0%           | ok       |
| /audit                         | 30    | 700  | 12       | 2,50  | 30       | 5        | 1%           | fora     |
| /docs                          | 18    | 600  | 16       | 1,13  | 36       | 7        | 0%           | fora     |

Corpo = tamanho com mais caracteres na área principal. Razão = H1 / corpo.
Distribuição do H1: 14px 14, 16px 2, 18px 3, 20px 8, 24px 12, 30px 6.

#### Todos os tamanhos em classe

| px   | Classe        | Usos | Arquivos | Na escala | Visíveis | Campeões                                                                            |
| ---- | ------------- | ---- | -------- | --------- | -------- | ----------------------------------------------------------------------------------- |
| 7    | text-[7px]    | 3    | 2        | não       | 6        | MockupCanvas.tsx 2, BrandPreviewCard.tsx 1                                          |
| 8    | text-[8px]    | 26   | 15       | não       | 137      | MockupCanvas.tsx 4, VideoCinema.tsx 4, MagicUpHistory.tsx 2                         |
| 9    | text-[9px]    | 76   | 32       | não       | 102      | EditorRightPanel.tsx 10, DbHealthPanel.tsx 8, MockupRightPanel.tsx 7                |
| 10   | text-[10px]   | 499  | 115      | não       | 932      | EditorRightPanel.tsx 48, MockupRightPanel.tsx 38, VideoNew.tsx 29                   |
| 11   | text-[11px]   | 98   | 49       | não       | 407      | AppSidebar.tsx 6, AssetAuditTrail.tsx 6, AssetVersionHistory.tsx 5                  |
| 12   | text-xs       | 760  | 165      | sim       | 1549     | ServiceOrder.tsx 26, Settings.tsx 24, VideoNew.tsx 19                               |
| 12,8 | text-[0.8rem] | 1    | 1        | não       | 0        | calendar.tsx 1                                                                      |
| 14   | text-sm       | 403  | 158      | sim       | 1850     | DbHealthPanel.tsx 11, Settings.tsx 11, AppSidebar.tsx 9                             |
| 16   | text-base     | 35   | 24       | sim       | 136      | AuditEventDetailPage.tsx 5, DashboardAnalyticsPage.tsx 3, AiUsagePanel.tsx 3        |
| 18   | text-lg       | 40   | 33       | sim       | 18       | BrandApplicationPreview.tsx 3, BrandSharePublicPage.tsx 2, DamCollectionsPage.tsx 2 |
| 20   | text-xl       | 27   | 22       | sim       | 13       | MagicUpHistory.tsx 3, EndpointTelemetryPanel.tsx 3, Dashboard.tsx 2                 |
| 24   | text-2xl      | 40   | 34       | sim       | 162      | CatalogAnalytics.tsx 4, DashboardAnalyticsPage.tsx 2, MockupDrafts.tsx 2            |
| 30   | text-3xl      | 13   | 11       | sim       | 18       | BrandPreviewCard.tsx 2, ClientApprovalPage.tsx 2, AuditLogPage.tsx 1                |
| 36   | text-4xl      | 1    | 1        | não       | 1        | AuthLeftPanel.tsx 1                                                                 |
| 48   | text-5xl      | 2    | 2        | não       | 2        | AuthLeftPanel.tsx 1, CharacterStudio.tsx 1                                          |
| 72   | text-7xl      | 1    | 1        | não       | 0        | AmbassadorAnimation.tsx 1                                                           |
| 120  | text-[120px]  | 1    | 1        | não       | 0        | NotFound.tsx 1                                                                      |
| 160  | text-[160px]  | 1    | 1        | não       | 1        | NotFound.tsx 1                                                                      |

Total: 2027 usos, 18 tamanhos distintos; 702 usos abaixo de 12px (34,6%). Visíveis: 5336 textos em 45 telas; 1584 abaixo de 12px (29,7%). 13px (1) vem do aviso toast, 21 e 36px do markdown.

#### Tamanho fixo em gráfico e PDF

| Arquivo                                                     | Linha = px                             |
| ----------------------------------------------------------- | -------------------------------------- |
| src/features/catalog/components/CatalogAnalytics.tsx        | 108 = 12, 139 = 11, 145 = 11, 152 = 12 |
| src/features/dashboard/components/DashboardWidgets.tsx      | 119 = 10, 125 = 10, 135 = 11           |
| src/features/dashboard/pages/DashboardAnalyticsPage.tsx     | 150 = 11, 151 = 11                     |
| src/features/magic-up/pages/MagicUpHistory.tsx              | 265 = 10, 271 = 10, 281 = 11, 321 = 11 |
| src/features/mockup/pages/MockupDrafts.tsx                  | 119 = 9                                |
| src/features/organization/components/RemixOriginPanel.tsx   | 127 = 11, 128 = 11, 134 = 12, 137 = 11 |
| src/features/service-orders/pages/ServiceOrderDashboard.tsx | 208 = 10, 214 = 10, 246 = 11, 250 = 11 |

22 valores na interface, 19 abaixo de 12px. PDF é impresso e ficou fora da linha de base: 8pt em ClientSummaryPdf.ts:289, ServiceOrderBatchPdf.ts:120, pdf-export.ts:84 e asset-pdf.ts:285.

#### Entrelinha, espaçamento e pesos no código

| Entrelinha      | Usos |
| --------------- | ---- |
| leading-relaxed | 18   |
| leading-tight   | 8    |
| leading-none    | 8    |
| leading-snug    | 5    |
| leading-[1.1]   | 1    |
| leading-3       | 1    |
| Total           | 41   |

| Espaçamento entre letras | Usos |
| ------------------------ | ---- |
| tracking-wider           | 82   |
| tracking-wide            | 26   |
| tracking-tight           | 10   |
| tracking-widest          | 6    |
| tracking-[0.3em]         | 1    |
| Total                    | 125  |

| Peso          | Usos |
| ------------- | ---- |
| font-semibold | 214  |
| font-medium   | 185  |
| font-bold     | 85   |
| font-normal   | 22   |
| Total         | 506  |

#### Entrelinha medida

| px  | Razão | Textos | Faixa alvo |
| --- | ----- | ------ | ---------- |
| 7   | 1,10  | 6      | 1,4–1,6    |
| 8   | 1,25  | 10     | 1,4–1,6    |
| 8   | 1,50  | 127    | 1,4–1,6    |
| 9   | 1,50  | 89     | 1,4–1,6    |
| 9   | 1,62  | 12     | 1,4–1,6    |
| 10  | 1,50  | 878    | 1,4–1,6    |
| 10  | 1,60  | 9      | 1,4–1,6    |
| 11  | 1,50  | 47     | 1,4–1,6    |
| 12  | 1,33  | 1342   | 1,4–1,6    |
| 12  | 1,62  | 46     | 1,4–1,6    |
| 14  | 1,00  | 12     | 1,4–1,6    |
| 14  | 1,43  | 867    | 1,4–1,6    |
| 14  | 1,71  | 5      | 1,4–1,6    |
| 14  | 1,75  | 118    | 1,4–1,6    |
| 16  | 1,50  | 88     | 1,4–1,6    |
| 16  | 1,75  | 48     | 1,4–1,6    |
| 18  | 1,56  | 18     | 1,1–1,3    |
| 20  | 1,40  | 13     | 1,1–1,3    |
| 24  | 1,00  | 4      | 1,1–1,3    |
| 24  | 1,33  | 77     | 1,1–1,3    |
| 30  | 1,20  | 18     | 1,1–1,3    |

Parágrafos com mais de uma linha: 136, sendo 45 abaixo de 1,4 (mu-history 28, mu-favorites 10).

#### Famílias declaradas, carregadas e usadas

| Família        | Token        | Usos da classe | Pesos em index.html:22  | Textos visíveis por peso                   | Peso carregado sem uso | Peso usado sem carga | Arquivo          |
| -------------- | ------------ | -------------- | ----------------------- | ------------------------------------------ | ---------------------- | -------------------- | ---------------- |
| Inter          | font-body    | 0              | 300, 400, 500, 600      | 400: 2442, 500: 870, 600: 601, 700: 145    | 300                    | 700 (145)            | 48,4 KB variável |
| Space Grotesk  | font-display | 63             | 300, 400, 500, 600, 700 | 400: 2, 500: 4, 600: 296, 700: 137, 800: 1 | 300                    | 800 (1)              | 22,3 KB variável |
| JetBrains Mono | font-mono    | 442            | 400, 500, 600           | 400: 656, 600: 167, 700: 1                 | 500                    | 700 (1)              | 31,4 KB variável |

Reserva: só genérica (src/index.css:61, 62 e 63; tailwind.config.ts:24, 25 e 26). font-display: swap no endereço do Google Fonts. Open Sans e Montserrat aparecem só em prévia de marca (dado do cliente).

| Peso 700 sem carga | Elemento | Textos | Exemplo                                                               |
| ------------------ | -------- | ------ | --------------------------------------------------------------------- |
| Inter              | span     | 123    | src/components/AppSidebar.tsx:319 (iniciais do usuário, em toda tela) |
| Inter              | p        | 19     | src/features/catalog/components/CatalogAnalytics.tsx:65               |
| Inter              | div      | 2      | src/features/mockup/pages/MockupEditor.tsx:938                        |
| Inter              | strong   | 1      | negrito padrão do navegador                                           |
| JetBrains Mono     | span     | 1      | src/features/audit/pages/AuditEventDetailPage.tsx:187 (dentro do H1)  |

| Prova de renderização (Chromium, fontes reais) | 600           | 700           | 800           |
| ---------------------------------------------- | ------------- | ------------- | ------------- |
| Inter: largura / tinta                         | 270,55 / 1676 | 270,55 / 1676 | 270,55 / 1676 |
| JetBrains Mono: largura / tinta                | 302,4 / 1563  | 302,4 / 1563  | 302,4 / 1563  |
| Space Grotesk: tinta                           | 1563          | 1693          | 1693          |

Resultado: 700 em Inter não gera negrito sintético no Chromium; sai igual ao 600. Safari e Firefox não foram testados.

#### Fonte mono fora de código

| Medida                                                   | Valor                                                                                                                        |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Classes font-mono                                        | 442 em 109 arquivos                                                                                                          |
| Textos visíveis em JetBrains Mono                        | 824                                                                                                                          |
| Classificados como prosa ou rótulo (regra de caracteres) | 443 (53,8%)                                                                                                                  |
| Campeões no código                                       | EditorRightPanel 41, MockupRightPanel 34, VideoNew 19, DbHealthPanel 16, SnapshotHistoryDialog 12                            |
| Campeões em tela                                         | /docs 81 (blocos de código, legítimo), histórico Magic Up 67, prompts 45, gerador 32, editor 27, inspiração 26, favoritos 21 |
| Rótulos em maiúsculas                                    | 196 usos, 25 receitas; maior: 10px mono tracking-wider, 49                                                                   |

#### Fonte de título em texto pequeno

| Elemento       | px  | Textos |
| -------------- | --- | ------ |
| h3             | 14  | 149    |
| h3             | 12  | 76     |
| h2             | 14  | 19     |
| h1             | 14  | 14     |
| h4             | 12  | 2      |
| h2             | 12  | 1      |
| div            | 12  | 1      |
| span           | 12  | 1      |
| Total até 14px |     | 263    |

Origem: src/index.css:186 aplica var(--font-display) a h1–h6.

#### Campos com menos de 16px no celular (375x812)

| Origem              | Arquivo:linha                                              | px  | Telas                                       |
| ------------------- | ---------------------------------------------------------- | --- | ------------------------------------------- |
| Componente Textarea | src/components/ui/textarea.tsx:12                          | 14  | approve, os-form, os-edit, mu-styles, brand |
| Input nativo        | src/features/magic-up/components/InspirationGallery.tsx:43 | 10  | mu-generate                                 |
| Textarea nativo     | src/features/magic-up/pages/MagicUpGenerate.tsx:190        | 14  | mu-generate                                 |
| Input nativo        | src/features/magic-up/pages/MagicUpHistory.tsx:356         | 14  | mu-history                                  |
| Input nativo        | src/features/mockup/components/MockupProductStep.tsx:48    | 14  | mockup-new                                  |
| Input nativo        | src/features/mockup/pages/MockupTemplates.tsx:93           | 14  | mockup-templates                            |
| Select nativo       | src/features/mockup/pages/MockupCompare.tsx:137            | 14  | mockup-compare                              |
| Select nativo       | src/features/video/pages/VideoInspiration.tsx:276          | 11  | video-inspiration                           |
| Input nativo        | src/features/video/pages/CharacterStudio.tsx:223           | 12  | video-characters                            |
| Input nativo        | src/features/video/pages/VideoNew.tsx:365                  | 14  | video-new                                   |
| Input com text-xs   | src/features/audit/components/AuditFilters.tsx:217         | 12  | audit (5 campos)                            |
| Input com text-xs   | src/features/service-orders/pages/ServiceOrderList.tsx:377 | 12  | os-list                                     |
| Input nativo        | src/features/dam/components/RuleChips.tsx:87               | 12  | brand                                       |

31 de 103 campos abaixo de 16px. O componente Input está correto (src/components/ui/input.tsx:11, text-base md:text-sm).

#### Ícone em relação ao texto (1366x768)

| Ícone / texto                  | Casos              |
| ------------------------------ | ------------------ |
| 16 / 14                        | 337                |
| 16 / 12                        | 235                |
| 12 / 12                        | 184                |
| 12 / 10                        | 131                |
| 14 / 14                        | 19                 |
| 10 / 9 e 10 / 10               | 24                 |
| Menos de 16px ao lado de texto | 383 de 995 (38,5%) |
| Menos de 12px                  | 24                 |
| Mais de 20px                   | 10                 |

| Ícone maior ou igual ao texto do título          | Ícone px | Texto px | Arquivo:linha                                                 |
| ------------------------------------------------ | -------- | -------- | ------------------------------------------------------------- |
| Clientes                                         | 32       | 30       | src/features/clients/pages/ClientsPage.tsx:207                |
| Trilha de auditoria                              | 32       | 30       | src/features/audit/pages/AuditLogPage.tsx:183                 |
| Organizações                                     | 32       | 30       | src/features/organization/pages/OrganizationPage.tsx:100      |
| Arquivo da OS                                    | 32       | 14       | src/features/service-orders/components/ArtUploadField.tsx:119 |
| Catálogo, Coleções, Lixeira, Integrações, Evento | 24       | 24       | src/features/catalog/pages/CatalogPage.tsx:159                |
| Analytics de uso                                 | 24       | 30       | src/features/dashboard/pages/DashboardAnalyticsPage.tsx:110   |

Ícones dentro de Button com tamanho declarado e ignorado por [&_svg]:size-4 (src/components/ui/button.tsx:8): 308 em 98 arquivos (w-3.5 194, w-3 108, w-5 6).

#### Altura de botões e campos

| Componente    | Usos | 16  | 20  | 24  | 28  | 32  | 36  | 40  | 44  | 48  | Em 32/36/40 |
| ------------- | ---- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ----------- |
| Button        | 482  | 1   | 3   | 25  | 94  | 76  | 173 | 101 | 6   | 3   | 72,6%       |
| Input         | 95   | 0   | 1   | 0   | 2   | 8   | 10  | 72  | 0   | 2   | 94,7%       |
| SelectTrigger | 39   | 0   | 0   | 0   | 6   | 6   | 11  | 16  | 0   | 0   | 84,6%       |

| Variante do código  | Altura     | Arquivo:linha                     |
| ------------------- | ---------- | --------------------------------- |
| Button default      | 40         | src/components/ui/button.tsx:20   |
| Button sm           | 36         | src/components/ui/button.tsx:21   |
| Button lg           | 44         | src/components/ui/button.tsx:22   |
| Button icon         | 40         | src/components/ui/button.tsx:23   |
| Input               | 40         | src/components/ui/input.tsx:11    |
| SelectTrigger       | 40         | src/components/ui/select.tsx:20   |
| Textarea            | mín. 80    | src/components/ui/textarea.tsx:12 |
| TabsList            | 40         | src/components/ui/tabs.tsx:15     |
| Toggle              | 36, 40, 44 | src/components/ui/toggle.tsx:16   |
| Cabeçalho de tabela | 48         | src/components/ui/table.tsx:63    |

Altura trocada à mão em 210 de 482 Button (sm+h-7 69, sm+h-8 65, icon+h-7 25, sm+h-6 14) e fonte trocada em 182. Tags nativas: 147 button, 29 input, 3 select, 3 textarea.

| Botões visíveis até 60px | 36  | 32  | 30  | 28  | 40  | 22  | 29  | 24  | 31  | 18  | 44  | outros |
| ------------------------ | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ------ |
| 435                      | 133 | 57  | 54  | 50  | 38  | 24  | 14  | 9   | 9   | 8   | 8   | 31     |

| Busca: altura px | Telas                                                                                              |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| 42               | mockup-new, mu-history, mu-favorites, video-new, video-photodump, video-inspiration, video-history |
| 40               | os-list, catalog, clients, dam                                                                     |
| 38               | mockup-templates, mockup-history, mu-prompts, video-moodboard                                      |
| 34               | video-characters                                                                                   |
| 29               | mu-generate (inspiração)                                                                           |

| Mesma linha com alturas diferentes                  | px      |
| --------------------------------------------------- | ------- |
| os-list: busca x filtros                            | 40 x 36 |
| dam: busca x Arquivados; Filtros salvos x seletores | 40 x 36 |
| mu-history: busca x Favoritos e Filtros             | 42 x 36 |
| video-moodboard: campo x botão                      | 38 x 36 |
| video-inspiration: busca x chips                    | 42 x 31 |

#### Espaçamento interno de card e de página

| Card: px             | 12  | 16  | 20  | 24  | 32  | 48  | 0   |
| -------------------- | --- | --- | --- | --- | --- | --- | --- |
| Cards visíveis (341) | 116 | 139 | 21  | 60  | 3   | 1   | 1   |

Base: src/components/ui/card.tsx:18 (24px) e :44. Cards de 12px: mu-history 33, dam 24, mockup-drafts 14, mockup-history 14, mu-favorites 10, mu-jobs 10, video-history 6, mockup-templates 5.

| Página                                                                                | Margem px (vertical horizontal) | Largura máxima px    | Arquivo:linha                                               |
| ------------------------------------------------------------------------------------- | ------------------------------- | -------------------- | ----------------------------------------------------------- |
| Catálogo                                                                              | 0                               | 1024                 | src/features/catalog/pages/CatalogPage.tsx:149              |
| Dashboard                                                                             | 24                              | 1152                 | src/pages/Dashboard.tsx:216                                 |
| Analytics                                                                             | 32 24                           | 1024                 | src/features/dashboard/pages/DashboardAnalyticsPage.tsx:107 |
| Widgets                                                                               | 40 24                           | 768                  | src/pages/DashboardWidgetsPage.tsx:92                       |
| Integrações                                                                           | 24 32                           | sem limite           | src/features/integrations/pages/IntegrationsPage.tsx:14     |
| Brand Guidelines                                                                      | 24                              | 896                  | src/features/dam/pages/BrandGuidelinesPage.tsx:496          |
| Comparador                                                                            | 24                              | 1152                 | src/features/mockup/pages/MockupCompare.tsx:160             |
| Vídeos, histórico                                                                     | 24                              | 1152                 | src/features/video/pages/VideoHistory.tsx:59                |
| Lista de OS                                                                           | 24 (barra 16 24)                | 1024                 | src/features/service-orders/pages/ServiceOrderList.tsx:454  |
| Barras de topo Magic Up, Vídeo e Mockup                                               | 0 16                            | sem limite           | src/features/magic-up/pages/MagicUpHistory.tsx:208          |
| Auditoria, Clientes, Organização, Biblioteca, Coleções, Lixeira, Rascunhos, Templates | 24                              | sem limite em 1366px | src/features/audit/pages/AuditLogPage.tsx:179               |

#### Números de destaque

| Arquivo:linha                                                         | px         | Peso     | Família        | tabular-nums |
| --------------------------------------------------------------------- | ---------- | -------- | -------------- | ------------ |
| src/features/dashboard/components/StatCard.tsx:34                     | 20 / 24 sm | bold     | Space Grotesk  | sim          |
| src/features/dashboard/pages/DashboardAnalyticsPage.tsx:126           | 24         | bold     | Space Grotesk  | sim          |
| src/features/catalog/components/CatalogAnalytics.tsx:65               | 24         | bold     | Inter          | não          |
| src/features/mockup/pages/MockupDrafts.tsx:96                         | 24         | bold     | Inter          | não          |
| src/features/mockup/pages/MockupEditor.tsx:938                        | 24         | bold     | Inter          | não          |
| src/features/video/pages/VideoHistory.tsx:71                          | 24         | bold     | Inter          | não          |
| src/features/integrations/components/IntegrationQueueTab.tsx:203      | 24         | semibold | Inter          | não          |
| src/features/integrations/components/OsWebhookQueueTab.tsx:73         | 24         | semibold | Inter          | não          |
| src/features/dam/components/BrandAdherenceGauge.tsx:61                | 24         | semibold | JetBrains Mono | sim          |
| src/features/organization/components/LastHourOverviewPanel.tsx:75     | 24         | bold     | Inter          | sim          |
| src/features/organization/components/HealthDashboardPanel.tsx:257     | 24         | bold     | JetBrains Mono | não          |
| src/features/organization/components/RecentIncidentsPanel.tsx:317     | 24         | semibold | Inter          | não          |
| src/features/organization/components/EndpointTelemetryPanel.tsx:178   | 20         | semibold | Inter          | não          |
| src/features/organization/components/MaintenanceFailuresPanel.tsx:362 | 20         | semibold | JetBrains Mono | não          |
| src/features/magic-up/pages/MagicUpHistory.tsx:233                    | 20         | bold     | Inter          | não          |
| src/features/organization/components/AiUsagePanel.tsx:96              | 18         | bold     | Space Grotesk  | sim          |
| src/features/organization/components/BrandRecommendationPanel.tsx:232 | 18         | semibold | JetBrains Mono | não          |
| src/features/magic-up/pages/MagicUpJobs.tsx:121                       | 16         | bold     | Inter          | não          |
| src/features/service-orders/pages/ServiceOrderDashboard.tsx:126       | 30         | bold     | Inter          | não          |

#### Logo, avatar, ilustração e menu lateral

| Elemento                                        | Medida                                                       | Arquivo:linha                                    |
| ----------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------ |
| Marca no menu                                   | 24px, peso 700; maior que o H1 de 26 das 40 telas com menu   | src/components/AppSidebar.tsx:240                |
| Símbolo no menu                                 | 32x32px                                                      | src/components/AppSidebar.tsx:231                |
| Avatar no menu                                  | 32x32px desenhado à mão; componente Avatar (40px) com 0 usos | src/components/AppSidebar.tsx:316                |
| Ilustração de vazio                             | caixa 64px com ícone 32px                                    | src/components/EmptyState.tsx:31                 |
| Avatar de personagem                            | emoji 30px na lista, 48px no detalhe                         | src/features/video/pages/CharacterStudio.tsx:323 |
| Menu aberto / recolhido                         | 240px / 64px                                                 | src/components/AppLayout.tsx:152                 |
| Navegação visível em 768 / 900 / 1080 de altura | 216 / 348 / 528 de 758px (28% / 46% / 70%)                   | src/components/AppSidebar.tsx:250                |
| Rodapé do menu                                  | 496px fixos                                                  | src/components/AppSidebar.tsx:312                |
| Item de grupo / subitem                         | 57px / 36px                                                  | src/components/AppSidebar.tsx:182                |
| Menu fixo em celular de 375px                   | aparece em 14 telas, 240px                                   | src/hooks/use-mobile.tsx:14                      |

#### Largura de modal e painel lateral

| Janela aberta em 1366x768 | Largura x altura | Margem interna | Título px / entrelinha | Menor texto px |
| ------------------------- | ---------------- | -------------- | ---------------------- | -------------- |
| Categorias                | 384 x 579        | 24px           | 18 / 18                | 14             |
| Notificações              | 384 x 407        | 0px            | 14 / 20                | 10             |
| Novo produto              | 448 x 524        | 24px           | 18 / 18                | 14             |
| Atalhos                   | 448 x 438        | 24px           | 18 / 18                | 12             |
| Alertas (painel)          | 448 x 768        | 24px           | 18 / 28                | 10             |
| Novo cliente              | 512 x 472        | 24px           | 18 / 18                | 14             |
| Nova coleção              | 512 x 348        | 24px           | 18 / 18                | 14             |
| Busca rápida              | 512 x 351        | 0px            | sem título visível     | 12             |
| Excluir OS                | 512 x 162        | 24px           | 18 / 28                | 14             |
| Novo asset                | 576 x 513        | 24px           | 18 / 18                | 9              |
| Detalhe do asset (painel) | 576 x 768        | 24px           | 18 / 28                | 10             |
| Contatos do cliente       | 672 x 692        | 24px           | 18 / 18                | 12             |
| Prévia do PDF da OS       | 896 x 691        | 0px            | 14 / 20                | 10             |
| Sugerir com IA            | 896 x 170        | 24px           | 18 / 18                | 14             |
| Diferença de auditoria    | 1024 x 252       | 24px           | 18 / 18                | 12             |
| Biblioteca, seletor       | 1024 x 565       | 24px           | 18 / 18                | 10             |

| Largura no código | px   | Exemplo                                                       |
| ----------------- | ---- | ------------------------------------------------------------- |
| max-w-sm          | 384  | src/features/catalog/components/CatalogDialogs.tsx:173        |
| max-w-md          | 448  | src/features/catalog/components/CatalogDialogs.tsx:68         |
| max-w-lg (padrão) | 512  | src/components/ui/dialog.tsx:39                               |
| max-w-xl          | 576  | src/features/dam/components/AssetUploadDialog.tsx:240         |
| max-w-2xl         | 672  | src/features/dam/components/BatchOcrDialog.tsx:216            |
| max-w-3xl         | 768  | src/features/dam/components/QuickVersionCompareDialog.tsx:107 |
| max-w-4xl         | 896  | src/features/dam/components/AssetMetadataDiffDialog.tsx:117   |
| max-w-5xl         | 1024 | src/features/audit/components/AuditDiffDialog.tsx:28          |

Altura máxima: 80, 85 e 90vh misturadas; 23 de 35 DialogContent/SheetContent sem limite nem rolagem.

#### Pixels até o primeiro dado e itens sem rolar

| Tela              | Topo px (1366x768) | % da janela | Altura do item | Inteiros em 1366x768 | Inteiros em 1920x1080 | Topo px (375x812) | Observação                                         |
| ----------------- | ------------------ | ----------- | -------------- | -------------------- | --------------------- | ----------------- | -------------------------------------------------- |
| catalog           | 616                | 80,2%       | 123            | 3 de 24              | 9 de 24               | 1152              | H1 só a 472px                                      |
| mu-history        | 500                | 65,1%       | 358            | 0 de 28              | 4 de 28               | 754               |                                                    |
| integrations      | 499                | 65,0%       | 73             | 3 de 28              | 8 de 28               | 949               |                                                    |
| mu-styles         | 454                | 59,1%       | 160            | 3 de 8               | 8 de 8                | 714               |                                                    |
| audit             | 429                | 55,9%       | 73             | 4 de 28              | 9 de 28               | 473               |                                                    |
| dam               | 406                | 52,9%       | 397            | 0 de 24              | 5 de 24               | 406               |                                                    |
| video-history     | 396                | 51,6%       | 215            | 4 de 12              | 8 de 12               | 720               |                                                    |
| brand             | 324                | 42,2%       | 166            | 3 de 9               | 4 de 9                | 324               |                                                    |
| mockup-drafts     | 322                | 41,9%       | 261            | 4 de 14              | 8 de 14               | 610               |                                                    |
| clients           | 309                | 40,2%       | 178            | 6 de 28              | 12 de 28              | 405               |                                                    |
| widgets           | 303                | 39,5%       | 60             | 5 de 5               | 5 de 5                | 379               |                                                    |
| os-list           | 284                | 37,0%       | 93             | 4 de 20              | 7 de 20               | 467               |                                                    |
| mu-prompts        | 276                | 35,9%       | 204            | 4 de 28              | n/m                   | n/m               |                                                    |
| video-moodboard   | 248                | 32,3%       | 119            | 6 de 6               | 6 de 6                | 340               |                                                    |
| mu-jobs           | 246                | 32,0%       | 106            | 4 de 10              | 7 de 10               | 478               |                                                    |
| approve           | 243                | 31,6%       | -              | -                    | -                     | -                 | mockup do cliente                                  |
| mockup-templates  | 222                | 28,9%       | 268            | 4 de 5               | 5 de 5                | 314               |                                                    |
| mockup-history    | 222                | 28,9%       | 232            | 8 de 14              | 8 de 14               | 294               |                                                    |
| os-form           | 222                | 28,9%       | -              | -                    | -                     | -                 | formulário                                         |
| os-edit           | 222                | 28,9%       | -              | -                    | -                     | -                 | formulário                                         |
| audit-event       | 221                | 28,8%       | 48             | 8 de 8               | 8 de 8                | 377               |                                                    |
| mockup-new        | 203                | 26,4%       | 256            | 10 de 24             | 12 de 24              | 203               |                                                    |
| mu-favorites      | 203                | 26,4%       | 358            | 4 de 10              | 4 de 10               | 275               |                                                    |
| video-new         | 203                | 26,4%       | 256            | 10 de 20             | 12 de 20              | 275               |                                                    |
| video-photodump   | 203                | 26,4%       | 219            | 12 de 20             | 12 de 20              | 275               |                                                    |
| video-inspiration | 203                | 26,4%       | 225            | 6 de 12              | 12 de 12              | 439               |                                                    |
| analytics         | 196                | 25,5%       | 120            | 4 de 4               | 4 de 4                | 288               |                                                    |
| video-characters  | 179                | 23,3%       | 68             | 6 de 6               | 6 de 6                | 179               |                                                    |
| docs              | 176                | 22,9%       | -              | -                    | -                     | -                 | texto corrido                                      |
| mockup-compare    | 172                | 22,4%       | 67             | 3 de 3               | 3 de 3                | 264               |                                                    |
| settings          | 165                | 21,5%       | 126            | 2 de 5               | 3 de 5                | 165               |                                                    |
| dam-collections   | 164                | 21,4%       | 180            | 12 de 12             | 12 de 12              | 256               |                                                    |
| os-dash           | 160                | 20,8%       | 126            | 4 de 4               | 4 de 4                | 276               |                                                    |
| video-cinema      | 155                | 20,2%       | 90             | 10 de 10             | 10 de 10              | 227               |                                                    |
| brandpublic       | 138                | 18,0%       | 164            | 3 de 3               | 3 de 3                | 170               |                                                    |
| dashboard         | 128                | 16,7%       | 105            | 4 de 4               | 4 de 4                | 176               |                                                    |
| mu-generate       | 128                | 16,7%       | -              | -                    | -                     | -                 | formulário                                         |
| auth              | n/m                | -           | -              | -                    | -                     | -                 | formulário                                         |
| reset             | n/m                | -           | -              | -                    | -                     | -                 | formulário                                         |
| notfound          | n/m                | -           | -              | -                    | -                     | -                 | página de erro                                     |
| mockup-editor     | n/m                | -           | -              | -                    | -                     | -                 | área de desenho, sem lista                         |
| organization      | n/m                | -           | -              | -                    | -                     | -                 | card da organização; página com 10.878px de altura |
| brand-history     | n/m                | -           | -              | -                    | -                     | -                 | primeira versão a 189px, 67px de altura            |
| dam-trash         | n/m                | -           | -              | -                    | -                     | -                 | lixeira vazia (mensagem a 248px)                   |
| dam-preview       | n/m                | -           | -              | -                    | -                     | -                 | imagem a 177px, 600px de altura                    |

Topo = distância do alto da janela ao primeiro registro ou indicador. n/m = não medido. Meta de 8 linhas em tabela: auditoria 4, integrações 3.

#### Achados desta frente

| #   | Achado                                                             | Tema       | Impacto | Esforço | Visto |
| --- | ------------------------------------------------------------------ | ---------- | ------- | ------- | ----- |
| 1   | Subir para 12px todo texto de 7, 8 e 9px                           | tipografia | A       | M       | sim   |
| 2   | Subir para 12px todo texto de 10px                                 | tipografia | A       | M       | sim   |
| 3   | Subir para 12px todo texto de 11px                                 | tipografia | M       | P       | sim   |
| 4   | Trocar o tamanho quebrado do calendário por text-xs                | tipografia | B       | P       | não   |
| 5   | Definir a escala de texto por papel no Tailwind                    | tipografia | A       | M       | sim   |
| 6   | Usar 14px no corpo da lista de ordens de serviço                   | tipografia | A       | P       | sim   |
| 7   | Usar 14px no corpo dos cartões de prompt e histórico do Magic Up   | tipografia | M       | P       | sim   |
| 8   | Usar 14px no corpo do painel de cliente na aprovação pública       | tipografia | A       | P       | sim   |
| 9   | Usar uma constante única de 12px nos eixos e legendas dos gráficos | tipografia | M       | P       | sim   |
| 10  | Subir para 20px os títulos de página de 14px                       | tipografia | A       | P       | sim   |
| 11  | Subir para 20px os títulos de 16 e 18px                            | tipografia | M       | P       | sim   |
| 12  | Reduzir para 24px os títulos de 30px                               | tipografia | M       | P       | sim   |
| 13  | Unificar o peso dos títulos de página                              | tipografia | M       | P       | sim   |
| 14  | Corrigir o segundo H1 de 36px na documentação                      | tipografia | M       | P       | sim   |
| 15  | Impedir que o cabeçalho da Biblioteca esprema o título             | proporcao  | A       | P       | sim   |
| 16  | Reduzir o título padrão de card de 24 para 16px                    | proporcao  | M       | P       | sim   |
| 17  | Unificar o tamanho dos títulos de seção                            | tipografia | M       | M       | sim   |
| 18  | Reduzir para 24px os números do painel de OS                       | tipografia | M       | P       | sim   |
| 19  | Padronizar o número de destaque em um componente                   | tipografia | M       | M       | sim   |
| 20  | Alinhar dígitos com tabular-nums nos indicadores e tabelas         | tipografia | B       | P       | sim   |
| 21  | Trocar a fonte mono por Inter em textos que não são código         | tipografia | A       | M       | sim   |
| 22  | Unificar os rótulos em maiúsculas em uma única receita             | tipografia | M       | M       | sim   |
| 23  | Usar Inter em títulos pequenos de card e lista                     | tipografia | M       | P       | sim   |
| 24  | Dar função clara a bold e semibold em Inter e JetBrains Mono       | tipografia | M       | P       | sim   |
| 25  | Remover o peso 300 e enxugar as fontes declaradas                  | tipografia | B       | P       | sim   |
| 26  | Definir fonte de reserva do sistema para Inter                     | tipografia | B       | P       | sim   |
| 27  | Eliminar a família font-body sem uso                               | tipografia | B       | P       | sim   |
| 28  | Abrir a entrelinha de parágrafos de 12px                           | tipografia | M       | P       | sim   |
| 29  | Usar 16px no componente Textarea no celular                        | responsivo | A       | P       | sim   |
| 30  | Trocar campos nativos por Input, Select e Textarea do sistema      | componente | A       | M       | sim   |
| 31  | Remover text-xs dos campos que usam o Input do sistema             | responsivo | M       | P       | sim   |
| 32  | Criar o tamanho de 32px no Button e aposentar 16 a 28px            | componente | A       | M       | sim   |
| 33  | Padronizar os seletores de 28px                                    | componente | B       | P       | sim   |
| 34  | Igualar a altura do campo de busca em 40px                         | proporcao  | M       | P       | sim   |
| 35  | Alinhar a altura de busca, filtros e botões na mesma linha         | proporcao  | M       | P       | sim   |
| 36  | Dar altura padrão aos botões nativos                               | componente | M       | G       | sim   |
| 37  | Reduzir os ícones de 32px dos títulos                              | icone      | M       | P       | sim   |
| 38  | Subir para 16px os ícones de 10 a 14px ao lado de texto            | icone      | M       | M       | sim   |
| 39  | Remover tamanhos de ícone que o Button ignora                      | icone      | B       | M       | sim   |
| 40  | Reduzir a miniatura de arquivo desproporcional na OS               | icone      | B       | P       | sim   |
| 41  | Reduzir os emojis de 48 e 30px no estúdio de personagens           | proporcao  | B       | P       | sim   |
| 42  | Reduzir a marca do menu para 18px                                  | proporcao  | M       | P       | sim   |
| 43  | Compactar o rodapé do menu para mostrar mais itens                 | navegacao  | A       | M       | sim   |
| 44  | Compactar os itens de grupo do menu                                | navegacao  | M       | P       | sim   |
| 45  | Manter o menu recolhido no celular                                 | responsivo | A       | P       | sim   |
| 46  | Usar o componente Avatar no rodapé do menu                         | proporcao  | B       | P       | sim   |
| 47  | Subir para 16px o espaçamento interno dos cards de 12px            | espaco     | M       | P       | sim   |
| 48  | Unificar margem e largura máxima das páginas                       | layout     | M       | M       | sim   |
| 49  | Dar margem lateral ao catálogo                                     | espaco     | M       | P       | sim   |
| 50  | Reduzir as larguras de modal a 4 tamanhos                          | componente | B       | M       | sim   |
| 51  | Limitar a altura do modal no componente base                       | componente | M       | P       | sim   |
| 52  | Abrir a entrelinha do título de modal                              | tipografia | B       | P       | sim   |
| 53  | Baixar a altura das linhas de tabela                               | proporcao  | A       | P       | sim   |
| 54  | Reduzir os gráficos do catálogo para mostrar produtos              | layout     | A       | P       | sim   |
| 55  | Compactar o topo do histórico do Magic Up                          | layout     | A       | P       | sim   |
| 56  | Compactar o topo da fila de integrações                            | layout     | A       | P       | sim   |
| 57  | Compactar cabeçalho e filtros da auditoria                         | layout     | M       | P       | sim   |
| 58  | Compactar o formulário acima da lista de estilos                   | layout     | M       | P       | sim   |
| 59  | Subir a grade da Biblioteca de assets                              | layout     | A       | P       | sim   |
| 60  | Baixar os indicadores do histórico de vídeos                       | layout     | M       | P       | sim   |
| 61  | Baixar os indicadores dos rascunhos                                | layout     | M       | P       | sim   |
| 62  | Mostrar 7 ordens de serviço sem rolar                              | layout     | A       | M       | sim   |
| 63  | Compactar a trilha de navegação no topo                            | layout     | M       | P       | sim   |
| 64  | Aproximar o topo da página no celular                              | responsivo | M       | P       | sim   |

### 3.2 Cor, forma, camada e movimento

#### Cor: como foi contado

| Item                          | Valor                                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------------- |
| Arquivos varridos             | 440 em `src/` (`.ts`, `.tsx`, `.css`), 71.552 linhas; fora testes, stories, tipos gerados e comentários |
| Contraste de token            | WCAG 2.x sobre o HSL lido de `src/index.css`, opacidade composta sobre o fundo; 53 pares por tema       |
| Contraste em tela             | estilo calculado nas capturas escura e clara, 1366x768; não mede texto sobre gradiente ou imagem        |
| Tema, aviso e controle nativo | execução local em 2 combinações: app claro + sistema escuro e app escuro + sistema claro                |

#### Cor: linha de base

| Dimensão                                           | Resultado | Conta                                                                                                    |
| -------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------- |
| Cor por token semântico                            | 92,2%     | 3.848 de 4.173 usos de classe (3.830 classes + 18 `hsl(var())`; 260 de paleta crua e 65 de branco/preto) |
| Pares de token aprovados, escuro                   | 66,0%     | 35 de 53                                                                                                 |
| Pares de token aprovados, claro                    | 30,2%     | 16 de 53                                                                                                 |
| Textos aprovados em tela, escuro                   | 86,1%     | 4.523 de 5.252 (729 reprovados, 31 pares)                                                                |
| Textos aprovados em tela, claro                    | 75,5%     | 3.963 de 5.252 (1.289 reprovados, 60 pares)                                                              |
| Situação da OS com a mesma matiz em selo e gráfico | 57,1%     | 4 de 7                                                                                                   |

#### Cor: contraste dos pares de token

| Grupo               | Par                                                | Escuro           | Claro            | Piso  |
| ------------------- | -------------------------------------------------- | ---------------- | ---------------- | ----- |
| texto               | `foreground` sobre `background`                    | 17,22            | 17,11            | 4,5:1 |
| texto               | `card-foreground` sobre `card`                     | 16,27            | 17,86            | 4,5:1 |
| texto               | `popover-foreground` sobre `popover`               | 16,27            | 17,86            | 4,5:1 |
| texto suave         | `muted-foreground` sobre `background`              | 5,42             | 4,90             | 4,5:1 |
| texto suave         | `muted-foreground` sobre `card`                    | 5,13             | 5,11             | 4,5:1 |
| texto suave         | `muted-foreground` sobre `surface-1`               | 5,13             | 4,77             | 4,5:1 |
| texto suave         | `muted-foreground` sobre `surface-2`               | 4,78             | 4,45 **reprova** | 4,5:1 |
| texto suave         | `muted-foreground` sobre `muted`                   | 4,46 **reprova** | 4,25 **reprova** | 4,5:1 |
| texto suave         | `muted-foreground` sobre `surface-3`               | 4,24 **reprova** | 4,03 **reprova** | 4,5:1 |
| primaria como texto | `primary` sobre `background`                       | 10,96            | 2,73 **reprova** | 4,5:1 |
| primaria como texto | `primary` sobre `card`                             | 10,36            | 2,85 **reprova** | 4,5:1 |
| primaria como texto | `primary` sobre `surface-2`                        | 9,65             | 2,48 **reprova** | 4,5:1 |
| primaria como texto | `primary` sobre `muted`                            | 9,02             | 2,38 **reprova** | 4,5:1 |
| sobre cor           | `primary-foreground` sobre `primary`               | 10,96            | 2,85 **reprova** | 4,5:1 |
| sobre cor           | `secondary-foreground` sobre `secondary`           | 4,47 **reprova** | 5,43             | 4,5:1 |
| sobre cor           | `accent-foreground` sobre `accent`                 | 3,41 **reprova** | 4,63             | 4,5:1 |
| sobre cor           | `destructive-foreground` sobre `destructive`       | 4,19 **reprova** | 4,90             | 4,5:1 |
| sobre cor           | `success-foreground` sobre `success`               | 2,44 **reprova** | 3,71 **reprova** | 4,5:1 |
| sobre cor           | `warning-foreground` sobre `warning`               | 8,64             | 7,00             | 4,5:1 |
| cor como texto      | `secondary` sobre `card`                           | 3,90 **reprova** | 5,43             | 4,5:1 |
| cor como texto      | `accent` sobre `card`                              | 5,11             | 4,63             | 4,5:1 |
| cor como texto      | `destructive` sobre `background`                   | 4,41 **reprova** | 4,69             | 4,5:1 |
| cor como texto      | `destructive` sobre `card`                         | 4,17 **reprova** | 4,90             | 4,5:1 |
| cor como texto      | `success` sobre `card`                             | 7,14             | 3,71 **reprova** | 4,5:1 |
| cor como texto      | `warning` sobre `card`                             | 8,54             | 2,63 **reprova** | 4,5:1 |
| menu                | `sidebar-foreground` sobre `sidebar-background`    | 7,41             | 5,97             | 4,5:1 |
| menu                | `sidebar-accent-foreground` sobre `sidebar-accent` | 14,16            | 15,54            | 4,5:1 |
| menu                | `sidebar-primary` sobre `sidebar-background`       | 10,80            | 2,78 **reprova** | 4,5:1 |
| borda de controle   | `input` sobre `background`                         | 1,37 **reprova** | 1,39 **reprova** | 3:1   |
| borda de controle   | `input` sobre `card`                               | 1,29 **reprova** | 1,45 **reprova** | 3:1   |
| borda de controle   | `input` sobre `surface-2`                          | 1,21 **reprova** | 1,26 **reprova** | 3:1   |
| anel de foco        | `ring` sobre `background`                          | 10,96            | 2,73 **reprova** | 3:1   |
| anel de foco        | `ring` sobre `card`                                | 10,36            | 2,85 **reprova** | 3:1   |
| anel de foco        | `sidebar-ring` sobre `sidebar-background`          | 10,80            | 2,78 **reprova** | 3:1   |
| situação da OS      | `status-aberta` sobre si a 15%                     | 4,19 **reprova** | 4,09 **reprova** | 4,5:1 |
| situação da OS      | `status-aprovada` sobre si a 15%                   | 3,81 **reprova** | 4,47 **reprova** | 4,5:1 |
| situação da OS      | `status-producao` sobre si a 15%                   | 6,57             | 2,30 **reprova** | 4,5:1 |
| situação da OS      | `status-pronta` sobre si a 15%                     | 6,44             | 2,47 **reprova** | 4,5:1 |
| situação da OS      | `status-entregue` sobre si a 15%                   | 5,67             | 3,13 **reprova** | 4,5:1 |
| situação da OS      | `status-concluida` sobre si a 15%                  | 5,67             | 3,13 **reprova** | 4,5:1 |
| situação da OS      | `status-cancelada` sobre si a 15%                  | 3,66 **reprova** | 3,86 **reprova** | 4,5:1 |
| fundo tingido       | `primary` sobre `primary/10`                       | 8,64             | 2,57 **reprova** | 4,5:1 |
| fundo tingido       | `primary` sobre `primary/15`                       | 7,70             | 2,44 **reprova** | 4,5:1 |
| fundo tingido       | `primary` sobre `primary/20`                       | 6,79             | 2,32 **reprova** | 4,5:1 |
| fundo tingido       | `destructive` sobre `destructive/10`               | 3,85 **reprova** | 4,19 **reprova** | 4,5:1 |
| fundo tingido       | `destructive` sobre `destructive/15`               | 3,66 **reprova** | 3,86 **reprova** | 4,5:1 |
| fundo tingido       | `destructive` sobre `destructive/20`               | 3,45 **reprova** | 3,56 **reprova** | 4,5:1 |
| fundo tingido       | `success` sobre `success/10`                       | 6,20             | 3,32 **reprova** | 4,5:1 |
| fundo tingido       | `success` sobre `success/15`                       | 5,67             | 3,13 **reprova** | 4,5:1 |
| fundo tingido       | `success` sobre `success/20`                       | 5,15             | 2,95 **reprova** | 4,5:1 |
| fundo tingido       | `warning` sobre `warning/10`                       | 7,26             | 2,41 **reprova** | 4,5:1 |
| fundo tingido       | `warning` sobre `warning/15`                       | 6,57             | 2,30 **reprova** | 4,5:1 |
| fundo tingido       | `warning` sobre `warning/20`                       | 5,88             | 2,19 **reprova** | 4,5:1 |

#### Cor: opacidade usada em texto

| Classe                       | Usos | Escuro           | Claro            |
| ---------------------------- | ---- | ---------------- | ---------------- |
| `text-muted-foreground/80`   | 1    | 3,73 **reprova** | 3,41 **reprova** |
| `text-muted-foreground/70`   | 3    | 3,15 **reprova** | 2,84 **reprova** |
| `text-muted-foreground/60`   | 10   | 2,64 **reprova** | 2,38 **reprova** |
| `text-muted-foreground/50`   | 2    | 2,21 **reprova** | 2,02 **reprova** |
| `text-muted-foreground/40`   | 4    | 1,84 **reprova** | 1,73 **reprova** |
| `text-muted-foreground/30`   | 5    | 1,55 **reprova** | 1,49 **reprova** |
| `text-primary/80`            | 1    | 6,96             | 2,33 **reprova** |
| `text-primary/70`            | 1    | 5,58             | 2,10 **reprova** |
| `text-primary/60`            | 5    | 4,41 **reprova** | 1,89 **reprova** |
| `text-primary/30`            | 1    | 2,00 **reprova** | 1,37 **reprova** |
| `text-foreground/90`         | 2    | 13,27            | 13,48            |
| `text-foreground/80`         | 4    | 10,65            | 9,48             |
| `text-foreground/60`         | 1    | 6,45             | 4,67             |
| `text-foreground/50`         | 1    | 4,85             | 3,40 **reprova** |
| `text-sidebar-foreground/60` | 3    | 3,38 **reprova** | 2,57 **reprova** |
| `text-sidebar-foreground/50` | 1    | 2,71 **reprova** | 2,14 **reprova** |
| `text-sidebar-foreground/40` | 1    | 2,16 **reprova** | 1,81 **reprova** |

#### Cor: correção mínima por token

Nas cores, matiz e saturação ficam iguais e só a luminosidade muda; em 4 pares o que muda é a cor do texto (`*-foreground`). Com os valores abaixo passam 53 de 53 pares no claro e 52 de 53 no escuro; o restante, `secondary` sobre `card` (3,90:1), fica só em ícones, onde o piso é 3:1, depois de trocar a cor do link em `src/features/video/pages/VideoNew.tsx:331`.

| Tema   | Token                       | Hoje        | Corrigido                                 | Cobre                                                                      |
| ------ | --------------------------- | ----------- | ----------------------------------------- | -------------------------------------------------------------------------- |
| escuro | `--muted-foreground`        | 240 5% 55%  | 240 5% 57%                                | até surface-3                                                              |
| escuro | `--input`                   | 240 6% 18%  | 240 6% 42,5%                              | 3:1 em fundo, card e surface-2; `--border` não muda                        |
| escuro | `--destructive`             | 0 72% 55%   | 0 72% 51,5%                               | só como fundo                                                              |
| escuro | `--secondary-foreground`    | 0 0% 98%    | 0 0% 100%                                 | selo roxo                                                                  |
| escuro | `--accent-foreground`       | 0 0% 98%    | 240 10% 6%                                | hover e foco de menus; depende de corrigir antes as etiquetas translúcidas |
| escuro | `--success-foreground`      | 0 0% 98%    | 240 10% 6%                                | botão Aprovar                                                              |
| escuro | `--status-aberta`           | 217 91% 60% | 217 91% 65,5%                             | selo em card e surface-2                                                   |
| escuro | `--status-aprovada`         | 280 70% 60% | 280 70% 68,5%                             | selo em card e surface-2                                                   |
| escuro | `--status-cancelada`        | 0 72% 55%   | 0 72% 67,5%                               | selo em card e surface-2                                                   |
| escuro | `--destructive-text` (novo) | não existe  | 0 72% 64,5%                               | texto em fundo, card e destructive/20                                      |
| claro  | `--muted-foreground`        | 240 5% 45%  | 240 5% 41,5%                              | até surface-3                                                              |
| claro  | `--input`                   | 240 6% 85%  | 240 6% 56,5%                              | 3:1 em fundo, card e surface-2; `--border` não muda                        |
| claro  | `--primary`                 | 190 95% 40% | 190 95% 25%                               | 31% botão, 30% texto, 25% cobre primary/20                                 |
| claro  | `--ring`                    | 190 95% 40% | 190 95% 25%                               | 38% já daria 3:1                                                           |
| claro  | `--sidebar-primary`         | 190 95% 40% | 190 95% 25%                               | igual à primária                                                           |
| claro  | `--sidebar-ring`            | 190 95% 40% | 190 95% 25%                               | igual ao anel                                                              |
| claro  | `--success`                 | 152 55% 38% | 152 55% 27%                               | 30,5% até success/15; 27% cobre /20                                        |
| claro  | `--warning`                 | 38 92% 45%  | 38 92% 26,5%                              | 30,5% até warning/15; 26,5% cobre /20                                      |
| claro  | `--warning-foreground`      | 0 0% 8%     | 0 0% 100%                                 | acompanha o âmbar mais escuro                                              |
| claro  | `--status-aberta`           | 217 91% 50% | 217 91% 42,5%                             | selo em card e surface-2                                                   |
| claro  | `--status-aprovada`         | 280 70% 50% | 280 70% 45%                               | selo em card e surface-2                                                   |
| claro  | `--status-producao`         | 38 92% 45%  | 38 92% 26,5%                              | selo em card e surface-2                                                   |
| claro  | `--status-pronta`           | 195 85% 45% | 195 85% 28%                               | selo em card e surface-2                                                   |
| claro  | `--status-entregue`         | 152 55% 38% | 152 55% 27%                               | selo em card e surface-2                                                   |
| claro  | `--status-concluida`        | 152 55% 38% | 152 55% 27%                               | selo em card e surface-2                                                   |
| claro  | `--status-cancelada`        | 0 72% 50%   | 0 72% 41%                                 | selo em card e surface-2                                                   |
| claro  | `--destructive-text` (novo) | não existe  | 0 72% 43%                                 | texto em fundo, card e destructive/20                                      |
| ambos  | `--info` (novo)             | não existe  | 217 91% 65,5% escuro; 217 91% 42,5% claro | substitui sky e blue                                                       |
| escuro | fim de `--gradient-primary` | 260 60% 60% | 260 60% 62%                               | texto na ponta roxa: 4,13 para 4,51                                        |

#### Cor: paleta crua e valores fixos

| Família | Usos | Arquivos | Destino                                   |
| ------- | ---- | -------- | ----------------------------------------- |
| amber   | 94   | 31       | `warning`                                 |
| emerald | 78   | 27       | `success`                                 |
| green   | 28   | 7        | `success`                                 |
| red     | 23   | 6        | `destructive`                             |
| yellow  | 14   | 4        | `warning` (favorito: `primary`)           |
| sky     | 8    | 5        | `info`                                    |
| orange  | 4    | 2        | `warning`                                 |
| blue    | 3    | 1        | `info`                                    |
| purple  | 3    | 1        | `warning` ou `destructive`, por gravidade |
| cyan    | 3    | 1        | `warning` ou `destructive`, por gravidade |
| rose    | 2    | 1        | `destructive`                             |

| Arquivos campeões de paleta crua                                   | Usos |
| ------------------------------------------------------------------ | ---- |
| `src/features/organization/components/RecentIncidentsPanel.tsx`    | 24   |
| `src/pages/Settings.tsx`                                           | 16   |
| `src/features/organization/components/LastHourOverviewPanel.tsx`   | 14   |
| `src/features/magic-up/pages/MagicUpJobs.tsx`                      | 13   |
| `src/features/organization/components/DbHealthPanel.tsx`           | 11   |
| `src/features/dam/components/BrandGuidelinesInferHistoryPanel.tsx` | 10   |

| Valor fixo | Tipo                                                  | Usos       | Onde                                                                                                                                                                                          |
| ---------- | ----------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| hex        | dado, canvas ou exportação (legítimo)                 | 169 de 189 | `photodump-scenes.ts` 82, `CinemaConstants.ts` 30, `VideoMoodboard.tsx` 18, `color-contrast.ts` 9, exportação e distorção do mockup, cores de marca                                           |
| hex        | logotipo do Google e seletores do recharts (legítimo) | 9          | `src/pages/Auth.tsx:314`, `src/components/ui/chart.tsx:51`                                                                                                                                    |
| hex        | interface                                             | 11         | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:27` (5), `src/features/dam/components/BrandPreviewCard.tsx:93` (3), `src/App.css:15` (3, arquivo morto)                              |
| hsl fixo   | interface                                             | 27         | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:34` (16), `src/features/catalog/components/CatalogAnalytics.tsx:18` (6), `src/features/magic-up/pages/MagicUpHistory.tsx:37` (5) |

#### Cor: tokens que existem, faltam e sobram

| Situação                       | Tokens                                                                                                                                                                                                 |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Existem e quase não são usados | `success` 12 usos em 6 arquivos; `warning` 17 em 5                                                                                                                                                     |
| Não existem                    | `info`, `chart-1` a `chart-6`, `overlay`, `destructive-text`, cores de situação no `tailwind.config.ts`                                                                                                |
| Sem nenhum uso em tela         | `gradient-surface`, `glow-primary`, `glow-secondary`, `glow-accent`, `text-gradient-accent`, `sidebar-primary-foreground`, `sidebar-ring`, `success-foreground`, `warning-foreground`, `animate-float` |
| Repetidos                      | 7 `status-*-bg` com valor igual ao `status-*`, por tema                                                                                                                                                |
| Classes que não geram CSS      | `z-5`, `shadow-elegant`, `animate-fade-in`, `animate-caret-blink`, `ring-dashed`, `bg-accent/3`, `w-4.5`, `h-4.5`                                                                                      |

#### Cor: mapa de situação da OS

| Situação    | Selo na lista, no histórico e no painel | Gráfico do painel | PDF do cliente                          |
| ----------- | --------------------------------------- | ----------------- | --------------------------------------- |
| Aberta      | azul 217                                | azul 210          | azul                                    |
| Aprovada    | roxo 280                                | **verde 155**     | **verde**                               |
| Em produção | âmbar 38                                | âmbar 40          | âmbar                                   |
| Pronta      | ciano 195                               | **laranja 25**    | **marrom (HSL do verde lido como RGB)** |
| Entregue    | verde 152                               | **ciano 190**     | **azul, igual a Aberta**                |
| Concluída   | verde 152                               | verde 155         | verde                                   |
| Cancelada   | vermelho 0                              | vermelho 0        | vermelho                                |

Evidência: `src/features/service-orders/hooks/use-service-orders.ts:453`, `src/features/service-orders/pages/ServiceOrderDashboard.tsx:44`, `src/features/service-orders/lib/ClientSummaryPdf.ts:19`. Nas filas de integração, Entregue é ciano e Pendente é roxo (`src/features/integrations/components/IntegrationQueueTable.tsx:26`).

#### Cor: comportamento do tema (medido em execução)

| Combinação                | `color-scheme`                                  | Tema do aviso (sonner) | Fundo na abertura                                   |
| ------------------------- | ----------------------------------------------- | ---------------------- | --------------------------------------------------- |
| App claro, sistema escuro | `normal`: ícone do calendário some              | `dark` (trocado)       | rgb(14, 14, 17) aos 271 ms, branco final aos 593 ms |
| App escuro, sistema claro | `normal`: ícone do calendário preto sobre preto | `light` (trocado)      | sem troca de cor                                    |

#### Forma: linha de base

| Dimensão                 | Resultado  | Conta                                | Padrão sugerido                            |
| ------------------------ | ---------- | ------------------------------------ | ------------------------------------------ |
| Raios                    | 75,2%      | 573 de 762 usos                      | 0, 4, 8, 12 e redondo                      |
| Sombras                  | 19,0%      | 15 de 79 usos                        | `card`, `elevated`, `glow`                 |
| Camadas (z-index)        | 89,3%      | 67 de 75 usos                        | 10, 20, 30, 40, 50 e 100; nenhuma tem nome |
| Durações                 | 34,1%      | 14 de 41 declarações                 | 150 a 250 ms                               |
| Bordas de 1 px em cartão | ver achado | 53 usos de `border-2` em 29 arquivos | 1 px                                       |

#### Forma: valores distintos

| Eixo                                     | Distintos   | Distribuição                                                                                                       |
| ---------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------ |
| Raio                                     | 9 + redondo | 12 px 270, 4 px 159, 10 px 152, redondo 98, 8 px 42, 16 px 25, 3 px 7, 0 4, 2 px 2, 24 px 1, 10 px avulso 1        |
| Sombra                                   | 12          | md 20, lg 18, sm 13, glow 11, xl 3, sem sufixo 3, primary/10 3, card 2, elevated 2, elegant 2, 2xl 1, primary/25 1 |
| Borda em primária                        | 7           | /40 73, cheia 67, /30 31, /20 10, /50 6, /60 3, /10 3                                                              |
| Borda neutra                             | 4           | cheia 387, /60 7, /50 6, /30 2                                                                                     |
| Borda destrutiva                         | 5           | /30 17, cheia 16, /40 7, /20 4, /50 2                                                                              |
| z-index                                  | 11          | 50 28, 10 18, 30 7, 20 6, 40 4, [100] 4, 5 3, [9998] 2, [9999] 1, [1] 1, [5] 1                                     |
| Opacidade de desativado                  | 4           | 50% 13, 30% 2, 60% 1, 70% 1                                                                                        |
| Desfoque                                 | 4           | sm 13, sem sufixo 4, xl 3, md 1                                                                                    |
| Duração em classe                        | 6           | 300 8, 500 7, 200 5, 150 1, 700 1, 1000 1                                                                          |
| Duração no framer-motion (disparo único) | 6           | 0,2 s 6, 0,3 s 3, 0,4 s 2, 0,5 s 2, 0,6 s 1, 1 s 1                                                                 |
| Mola                                     | 6 em 8 usos | rigidez 200, 300, 350 e 400; amortecimento 15, 20, 25 e 30                                                         |
| Transição                                | 2           | `transition-colors` 113, `transition-all` 83                                                                       |
| Véu de janela                            | 5           | preto 80%, 60% e 50%; fundo do tema 80% e 70%                                                                      |

#### Forma: conflitos de camada

| Elementos                                                                       | Camada      | Evidência                                                                                                                                                            |
| ------------------------------------------------------------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Botão do menu no celular, voltar ao topo, janelas, menus e painel de exportação | todos em 50 | `src/components/AppLayout.tsx:99`, `src/components/ScrollToTop.tsx:22`, `src/components/ui/dialog.tsx:22`, `src/features/dam/components/ExportProgressPanel.tsx:124` |
| Voltar ao topo e painel de exportação no mesmo canto                            | 50 e 50     | `src/components/ScrollToTop.tsx:22`, `src/features/dam/components/ExportProgressPanel.tsx:124`                                                                       |
| Barra lateral, véu do menu e painel do editor                                   | 40          | `src/components/AppSidebar.tsx:221`, `src/components/AppLayout.tsx:111`, `src/features/mockup/pages/MockupEditor.tsx:956`                                            |
| Aviso de sem conexão, toast e atalho de pular                                   | 100         | `src/components/OnlineIndicator.tsx:20`, `src/components/ui/toast.tsx:17`, `src/components/AppLayout.tsx:84`                                                         |
| Tour                                                                            | 9998 e 9999 | `src/components/OnboardingTour.tsx:145`, `src/components/OnboardingTour.tsx:185`                                                                                     |

#### Movimento reduzido

| Camada        | Respeita `prefers-reduced-motion` | Evidência                      |
| ------------- | --------------------------------- | ------------------------------ |
| CSS           | sim                               | `src/index.css` (regra global) |
| framer-motion | sim                               | `src/App.tsx:94`               |

### 3.3 Espaço, largura e layout

#### Espaço, largura e layout: linha de base

| Medida                                         | Resultado | Conta                                                                          |
| ---------------------------------------------- | --------- | ------------------------------------------------------------------------------ |
| Espaçamentos na escala 0/4/8/12/16/24/32/48/64 | 83,2%     | 3.418 de 4.106 usos de p-, m-, gap- e space- em 440 arquivos                   |
| Espaçamentos na grade de 4px                   | 85,2%     | 3.498 de 4.106 (608 fora, em 150 arquivos)                                     |
| Rotas com o contêiner mais comum               | 30,8%     | 12 de 39 (total, altura cheia, 16px); 16 combinações no total                  |
| Rotas sem área morta em 1920                   | 36,8%     | 14 de 38: maior retângulo vazio < 15% da área útil (Organização fora da conta) |
| Rotas sem área morta em 1366                   | 50,0%     | 19 de 38, mesma regra                                                          |
| Rotas sem rolagem horizontal em 1366           | 87,2%     | 34 de 39; com rolagem: mockup-editor, mu-prompts, clients, dam, dam-preview    |
| Rotas do casco com menu de celular em 375      | 66,7%     | 26 de 39 telas (os-form e os-edit contam separadas, Organização fora)          |
| Telas sem altura cheia dentro do casco         | 64,1%     | 25 de 39 rotas; 14 com h-screen                                                |
| Item da tela atual visível no menu em 1366     | 17,2%     | 5 de 29 telas com item no menu                                                 |

Área útil = janela menos o menu (240px) e menos a faixa do breadcrumb (64px). Maior retângulo vazio = maior área sem texto, imagem, campo ou botão, em grade de 8px, com lados de pelo menos 96px.

#### Valores de espaçamento em uso

| Passo   | px  | Usos | Na escala     |
| ------- | --- | ---- | ------------- |
| 2       | 8   | 1266 | sim           |
| 1       | 4   | 659  | sim           |
| 3       | 12  | 635  | sim           |
| 4       | 16  | 452  | sim           |
| 1.5     | 6   | 394  | não           |
| 6       | 24  | 213  | sim           |
| 0.5     | 2   | 150  | não           |
| 8       | 32  | 84   | sim           |
| 0       | 0   | 80   | sim           |
| 2.5     | 10  | 62   | não           |
| 10      | 40  | 26   | só grade de 4 |
| 20      | 80  | 23   | só grade de 4 |
| 5       | 20  | 18   | só grade de 4 |
| 12      | 48  | 18   | sim           |
| 16      | 64  | 11   | sim           |
| 9       | 36  | 7    | só grade de 4 |
| 7       | 28  | 2    | só grade de 4 |
| 24      | 96  | 2    | só grade de 4 |
| [1px]   | 1   | 2    | não           |
| 14      | 56  | 1    | só grade de 4 |
| [240px] | 240 | 1    | arbitrário    |

| Família | Usos | Na escala | Na grade de 4 |
| ------- | ---- | --------- | ------------- |
| gap-*   | 1188 | 85,3%     | 85,5%         |
| p-*     | 1764 | 80,7%     | 84,8%         |
| m-*     | 796  | 86,9%     | 87,3%         |
| space-* | 358  | 80,7%     | 81,6%         |

#### Classes fora da grade de 4px

| Classe      | Usos | Arquivos |
| ----------- | ---- | -------- |
| gap-1.5     | 161  | 76       |
| py-0.5      | 64   | 37       |
| space-y-1.5 | 54   | 31       |
| py-1.5      | 52   | 26       |
| px-1.5      | 48   | 29       |
| mt-0.5      | 47   | 27       |
| p-1.5       | 33   | 9        |
| p-2.5       | 24   | 13       |
| py-2.5      | 22   | 12       |
| mt-1.5      | 19   | 12       |
| mb-1.5      | 13   | 9        |
| space-y-0.5 | 12   | 11       |
| px-2.5      | 11   | 9        |
| mr-1.5      | 11   | 8        |

Arbitrários: `ml-[240px]` em `src/components/AppLayout.tsx:152`; `p-[1px]` em `src/components/ui/scroll-area.tsx:33` e `:34`.

| Padding de card (bg-card + rounded + border) | Usos |
| -------------------------------------------- | ---- |
| p-4                                          | 27   |
| p-6                                          | 16   |
| p-3                                          | 12   |
| p-5                                          | 8    |
| outros                                       | 3    |

#### Pontos de quebra

| Prefixo         | Usos | Arquivos |
| --------------- | ---- | -------- |
| sm              | 133  | 65       |
| md              | 55   | 39       |
| lg              | 56   | 37       |
| xl              | 12   | 11       |
| 2xl             | 3    | 3        |
| container query | 0    | 0        |

| Largura da janela | Área de conteúdo | Telas com rolagem horizontal | Quais                                                                                                                                                                                   |
| ----------------- | ---------------- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 768               | 528              | 17                           | mockup-new, os-form, mockup-editor, os-edit, os-list, mu-prompts, video-inspiration, video-characters, settings, clients, brand, dam, dam-trash, dam-preview, integrations, audit, docs |
| 1024              | 784              | 9                            | mockup-editor, mu-prompts, clients, brand, dam, dam-trash, dam-preview, integrations, docs                                                                                              |
| 1280              | 1040             | 5                            | mockup-editor, mu-prompts, clients, dam, dam-preview                                                                                                                                    |
| 1366              | 1126             | 5                            | mockup-editor, mu-prompts, clients, dam, dam-preview                                                                                                                                    |
| 1920              | 1680             | 1                            | dam-preview                                                                                                                                                                             |

#### Contêiner, margem e sobra por rota

| Tela              | Largura (px)                         | Alinhamento | Padding | Sobra esq./dir. 1366 | Sobra esq./dir. 1920 | x do título 1366 / 1920 | y do título 1366 |
| ----------------- | ------------------------------------ | ----------- | ------- | -------------------- | -------------------- | ----------------------- | ---------------- |
| dashboard         | 1152                                 | esquerda    | 24      | 24 / 24              | 24 / 552             | 24 / 24                 | 40               |
| widgets           | 768                                  | centro      | 24      | 20 / 203             | 20 / 480             | 203 / 480               | 102              |
| analytics         | 1024                                 | centro      | 24      | 20 / 75              | 20 / 352             | 75 / 352                | 94               |
| mockup-new        | total, altura cheia                  | -           | 16      | 16 / 16              | 16 / 16              | 16 / 16                 | 79               |
| mockup-drafts     | total                                | -           | 24      | 20 / -61             | 20 / 24              | 24 / 24                 | 89               |
| mockup-templates  | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 89               |
| mockup-history    | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 89               |
| mockup-compare    | 1152                                 | centro      | 24      | 20 / 24              | 20 / 288             | 52 / 316                | 89               |
| mockup-editor     | total, altura cheia                  | -           | 16      | 8 / 16               | 8 / 16               | 119 / 119               | 79               |
| os-form           | 896 (cabeçalho total)                | centro      | 24      | 20 / 24              | 20 / 24              | 76 / 76                 | 77               |
| os-list           | 1024 (cabeçalho total)               | centro      | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 82               |
| os-dash           | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 89               |
| catalog           | 1024                                 | centro      | 0       | 20 / 51              | 20 / 328             | 51 / 328                | 472              |
| mu-generate       | total, altura cheia                  | -           | 16      | 12 / 16              | 12 / 16              | 40 / 40                 | 79               |
| mu-prompts        | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 89               |
| mu-history        | total, altura cheia                  | -           | 16      | 16 / 16              | 16 / 16              | 40 / 40                 | 79               |
| mu-favorites      | total, altura cheia                  | -           | 16      | 16 / 17              | 16 / 17              | 40 / 40                 | 79               |
| mu-styles         | total, altura cheia                  | -           | 16      | 16 / 17              | 16 / 17              | 40 / 40                 | 79               |
| mu-jobs           | total, altura cheia                  | -           | 16      | 16 / 16              | 16 / 16              | 40 / 40                 | 79               |
| video-new         | total, altura cheia                  | -           | 16      | 16 / 16              | 16 / 16              | 44 / 44                 | 79               |
| video-moodboard   | 1024 (cabeçalho total, altura cheia) | centro      | 24      | 16 / 16              | 16 / 16              | 44 / 44                 | 79               |
| video-photodump   | total, altura cheia                  | -           | 16      | 16 / 16              | 16 / 16              | 44 / 44                 | 79               |
| video-cinema      | total, altura cheia                  | -           | 16      | 16 / 16              | 16 / 16              | 44 / 44                 | 79               |
| video-inspiration | total, altura cheia                  | -           | 16      | 16 / 16              | 16 / 16              | 44 / 44                 | 79               |
| video-characters  | total, altura cheia                  | -           | 16      | 12 / 16              | 12 / 16              | 48 / 48                 | 79               |
| video-history     | 1152                                 | esquerda    | 24      | 20 / 24              | 20 / 552             | 24 / 24                 | 88               |
| settings          | 672 (cabeçalho total)                | centro      | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 82               |
| organization      | 1400                                 | centro      | 24      | -                    | -                    | -                       | -                |
| clients           | 1400                                 | centro      | 24      | 20 / -194            | 20 / 37              | 24 / 164                | 86               |
| brand             | 896                                  | centro      | 24      | 20 / 139             | 20 / 416             | 139 / 416               | 176              |
| brand-history     | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 117              |
| dam               | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 88               |
| dam-collections   | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 88               |
| dam-trash         | total                                | -           | 24      | 20 / 24              | 20 / 24              | 24 / 24                 | 88               |
| dam-preview       | total, altura mínima cheia           | -           | 16      | 12 / 8               | 12 / 8               | 112 / 112               | 79               |
| integrations      | 1400                                 | centro      | 32      | 20 / 32              | 20 / 172             | 32 / 172                | 88               |
| audit             | 1400                                 | centro      | 24      | 20 / 41              | 20 / 164             | 24 / 164                | 86               |
| audit-event       | 1400                                 | centro      | 24      | 20 / 49              | 20 / 189             | 124 / 264               | 88               |
| docs              | 896 (cabeçalho total, altura cheia)  | centro      | 24      | 20 / 139             | 20 / 416             | 108 / 108               | 84               |

Medido por script; sobras laterais da área principal, que incluem breadcrumb e cabeçalhos em largura total; valor negativo = elemento além da borda. Título em 17 posições x (1920) e 13 posições y (1366).

#### Área morta por rota

| Tela              | Maior vazio 1366 (%) | Maior vazio 1920 (%) | Sobra abaixo 1366 (px) | Sobra abaixo 1920 (px) |
| ----------------- | -------------------- | -------------------- | ---------------------- | ---------------------- |
| dam-trash         | 63,6                 | 76,4                 | 398                    | 730                    |
| mockup-compare    | 50                   | 65,4                 | 351                    | 663                    |
| mu-jobs           | 42,5                 | 58,6                 | 0                      | 0                      |
| brand-history     | 46,5                 | 52,9                 | 157                    | 469                    |
| dam-collections   | 21,6                 | 40,9                 | 53                     | 413                    |
| widgets           | 19,3                 | 38,6                 | 80                     | 392                    |
| dam-preview       | 54,3                 | 36,5                 | 0                      | 0                      |
| audit-event       | 32,5                 | 34,4                 | 0                      | 109                    |
| video-characters  | 26,2                 | 33,1                 | 165                    | 342                    |
| dashboard         | 12                   | 32,9                 | 0                      | 0                      |
| video-history     | 12,3                 | 32,9                 | 0                      | 10                     |
| settings          | 23,6                 | 32,9                 | 0                      | 0                      |
| mockup-templates  | 24,5                 | 31,8                 | 0                      | 58                     |
| video-cinema      | 20,6                 | 28,6                 | 0                      | 0                      |
| brand             | 17,7                 | 24,8                 | 0                      | 0                      |
| docs              | 16,7                 | 24,8                 | 0                      | 0                      |
| os-form           | 18,4                 | 24,7                 | 0                      | 0                      |
| video-inspiration | 1,4                  | 24,4                 | 0                      | 250                    |
| mu-styles         | 22,7                 | 23,6                 | 0                      | 108                    |
| analytics         | 13,9                 | 22,4                 | 0                      | 137                    |
| video-moodboard   | 11,5                 | 20,1                 | 0                      | 0                      |
| catalog           | 8,3                  | 19,5                 | 0                      | 0                      |
| os-list           | 19,8                 | 19,3                 | 0                      | 0                      |
| mockup-editor     | 15                   | 15,7                 | 0                      | 0                      |
| clients           | 16,1                 | 11,6                 | 0                      | 0                      |
| os-dash           | 8,9                  | 10,6                 | 0                      | 0                      |
| integrations      | 10,6                 | 10                   | 0                      | 0                      |
| mu-generate       | 5,3                  | 9,8                  | 0                      | 0                      |
| audit             | 10,6                 | 9,8                  | 0                      | 0                      |
| mu-favorites      | 11,3                 | 9,7                  | 0                      | 0                      |
| dam               | 9,1                  | 8,7                  | 0                      | 810                    |
| mockup-drafts     | 10,3                 | 8,4                  | 0                      | 0                      |
| mockup-history    | 10,2                 | 7,9                  | 0                      | 0                      |
| mu-prompts        | 11,7                 | 6,4                  | 0                      | 0                      |
| mu-history        | 6,6                  | 5                    | 0                      | 0                      |
| mockup-new        | 0                    | 0                    | 0                      | 0                      |
| video-new         | 0                    | 0                    | 0                      | 0                      |
| video-photodump   | 0                    | 0                    | 0                      | 0                      |

Em mockup-editor e video-cinema o vazio é o palco da arte.

#### Altura cheia dentro do casco

| Tela              | Evidência                                             | Altura do documento (768) | Altura do documento (1080) | Áreas roláveis internas em 1366 |
| ----------------- | ----------------------------------------------------- | ------------------------- | -------------------------- | ------------------------------- |
| mockup-new        | `src/features/mockup/pages/MockupNew.tsx:90`          | 832                       | 1144                       | 1                               |
| mockup-editor     | `src/features/mockup/pages/MockupEditor.tsx:547`      | 832                       | 1144                       | 0                               |
| mu-generate       | `src/features/magic-up/pages/MagicUpGenerate.tsx:139` | 832                       | 1144                       | 3                               |
| mu-styles         | `src/features/magic-up/pages/MagicUpStyles.tsx:106`   | 838                       | 1144                       | 1                               |
| mu-history        | `src/features/magic-up/pages/MagicUpHistory.tsx:207`  | 832                       | 1144                       | 1                               |
| mu-favorites      | `src/features/magic-up/pages/MagicUpFavorites.tsx:36` | 832                       | 1144                       | 1                               |
| mu-jobs           | `src/features/magic-up/pages/MagicUpJobs.tsx:95`      | 832                       | 1144                       | 1                               |
| video-new         | `src/features/video/pages/VideoNew.tsx:227`           | 832                       | 1144                       | 1                               |
| video-moodboard   | `src/features/video/pages/VideoMoodboard.tsx:143`     | 832                       | 1144                       | 1                               |
| video-photodump   | `src/features/video/pages/VideoPhotodump.tsx:123`     | 832                       | 1144                       | 1                               |
| video-cinema      | `src/features/video/pages/VideoCinema.tsx:132`        | 832                       | 1144                       | 1                               |
| video-inspiration | `src/features/video/pages/VideoInspiration.tsx:223`   | 832                       | 1144                       | 1                               |
| video-characters  | `src/features/video/pages/CharacterStudio.tsx:194`    | 832                       | 1144                       | 0                               |
| docs              | `src/pages/ArchitectureDocs.tsx:12`                   | 832                       | 1144                       | 1                               |

#### Rolagem horizontal e min-w-0

| Tela          | Janela | Hoje (px) | Com min-w-0 no main (px) |
| ------------- | ------ | --------- | ------------------------ |
| mu-prompts    | 1366   | 432       | 0                        |
| dam           | 1366   | 506       | 482                      |
| dam-preview   | 1366   | 1634      | 0                        |
| clients       | 1366   | 194       | 194                      |
| mockup-editor | 1366   | 62        | 0                        |
| dam-preview   | 1920   | 1080      | 0                        |
| mu-prompts    | 375    | 1423      | 106                      |
| dam           | 375    | 1497      | 1473                     |
| dam-preview   | 375    | 2625      | 468                      |

Evidência: `src/components/AppLayout.tsx:129` e `:152`. O que sobra em dam vem de `src/features/dam/components/DamLibraryHeader.tsx:91`; em clients, de `src/features/clients/pages/ClientsPage.tsx:250`.

#### Menu lateral

| Altura da janela | Área da navegação (px) | Rodapé fixo (px) | Itens inteiros visíveis (Mockup Studio) |
| ---------------- | ---------------------- | ---------------- | --------------------------------------- |
| 650              | 98                     | 496              | 1 de 17                                 |
| 768              | 216                    | 496              | 4 de 17                                 |
| 900              | 348                    | 496              | 7 de 17                                 |
| 1080             | 528                    | 496              | 12 de 17                                |

| Comportamento testado                    | Resultado                                                                                                                                                               | Evidência                           |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| Ir do Dashboard a Novo Vídeo pelo card   | Dashboard segue aberto; 0 itens marcados                                                                                                                                | `src/components/AppSidebar.tsx:133` |
| Clicar num módulo com o menu recolhido   | Nada acontece; 0 links                                                                                                                                                  | `src/components/AppSidebar.tsx:165` |
| Recarregar com o menu recolhido          | Volta a 240px                                                                                                                                                           | `src/components/AppSidebar.tsx:131` |
| Tocar num módulo no celular              | O menu fecha                                                                                                                                                            | `src/components/AppLayout.tsx:121`  |
| Módulo realçado em /settings             | Dashboard                                                                                                                                                               | `src/components/AppSidebar.tsx:161` |
| Abrir 39 telas em 375px (aparelho móvel) | 13 abrem com o menu de computador: mockup-new, mockup-editor, os-form, os-edit, mu-prompts, video-characters, settings, brand, dam, dam-trash, dam-preview, audit, docs | `src/hooks/use-mobile.tsx:11`       |
| Rótulos crus no breadcrumb               | 20 de 39 telas                                                                                                                                                          | `src/components/Breadcrumbs.tsx:70` |

#### Janelas (Dialog) em 1366x768

| Janela                    | Largura | Altura |
| ------------------------- | ------- | ------ |
| Novo cliente              | 512     | 472    |
| Contatos                  | 672     | 692    |
| Prévia do PDF             | 896     | 691    |
| Alertas (painel lateral)  | 448     | 768    |
| Ver registro de auditoria | 1024    | 252    |
| Novo asset                | 576     | 513    |
| Nova coleção              | 512     | 348    |
| Atividade da biblioteca   | 672     | 657    |
| Novo produto              | 448     | 524    |
| Categorias                | 384     | 579    |
| Escolher do DAM           | 1024    | 653    |
| Escolher do catálogo      | 512     | 614    |
| Compartilhar marca        | 512     | 220    |

### 3.4 Componentes, ícones e estados

#### Componentes: como foi contado

| Item                 | Valor                                                                                                                  |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Base                 | 438 arquivos de `src/` (273 `.tsx`), sem testes, stories e `src/integrations/supabase/types.ts`                        |
| Método               | leitura da árvore do código (parser do TypeScript), 1 linha por elemento JSX; "fora de ui" exclui `src/components/ui/` |
| Navegador            | app local com dados simulados, 1366x768 e 375x812; itens marcados "medido" vieram daí                                  |
| Achados desta frente | 123 (60 vistos na captura ou execução; os demais NÃO VERIFICADOS VISUALMENTE)                                          |

#### Linha de base

| Dimensão                                           | %     | Conta                                                                               |
| -------------------------------------------------- | ----- | ----------------------------------------------------------------------------------- |
| Botões pelo componente único                       | 76,3% | 482 `Button` / (482 + 147 `<button>` + 3 `motion.button`)                           |
| Botões do componente sem altura trocada na mão     | 56,4% | (482 − 210) / 482                                                                   |
| Campos de texto pelo componente único              | 83,3% | 95 `Input` / (95 + 19 `<input>` de texto); com arquivo, cor e caixa: 95/124 = 76,6% |
| Áreas de texto pelo componente                     | 75,0% | 9 `Textarea` / (9 + 3)                                                              |
| Selects pelo componente único                      | 92,9% | 39 `Select` / (39 + 3 `<select>`)                                                   |
| Botões + campos + áreas + selects                  | 77,2% | (482+95+9+39) / (632+124+12+42) = 625/810                                           |
| Tabelas pelo componente                            | 43,8% | 7 `Table` / (7 + 9 `<table>`)                                                       |
| Confirmações pelo diálogo do sistema               | 60,7% | 17 `AlertDialog` / (17 + 9 `confirm` + 2 modais à mão)                              |
| Avisos pelo sistema principal (sonner)             | 78,3% | 72 arquivos / (72 + 20 com use-toast)                                               |
| Ícones em 16 ou 20px, tamanho real                 | 71,4% | 787 / 1.102 (o `Button` força 16px)                                                 |
| Ícones em 16 ou 20px, tamanho escrito no código    | 44,0% | 485 / 1.102                                                                         |
| Botões com hover e foco próprios                   | 79,4% | (482 `Button` + 20 crus) / 632                                                      |
| Botões com hover, foco, pressionado e desabilitado | 0,2%  | 1 / 632 (`DashboardWidgetWrapper.tsx:28`); com carregando: 0                        |
| Listas que avisam falha de carregamento            | 0%    | 0 / 12 telas abertas em modo erro por 18 s                                          |

#### Elementos crus x componente (fora de ui)

| Elemento | Cru                                                                  | Arquivos | Componente | Arquivos | Onde se concentra o cru                                                                                                                                                                                                            |
| -------- | -------------------------------------------------------------------- | -------- | ---------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Botão    | 150                                                                  | 58       | 482        | 141      | MockupCanvas 11, VideoNew 11, EditorRightPanel 10, MockupEditor 10, BrandPreviewCard 6, VideoMoodboard 6                                                                                                                           |
| Input    | 29 (texto 16, arquivo 6, cor 2, caixa 2, url 1, busca 1, sem tipo 1) | 26       | 95         | 34       | Magic Up 5, Mockup 5, Vídeo 13, DAM 5, OS 1                                                                                                                                                                                        |
| Textarea | 3                                                                    | 3        | 9          | 7        | `MagicUpGenerate.tsx:182`, `GeneratedPromptPanel.tsx:69`, `VideoNew.tsx:590`                                                                                                                                                       |
| Select   | 3                                                                    | 3        | 39         | 26       | `MagicUpHistory.tsx:404`, `MockupCompare.tsx:134`, `VideoInspiration.tsx:272`                                                                                                                                                      |
| Tabela   | 9                                                                    | 8        | 7          | 7        | `MockupCompare.tsx:229`, `CacheHitPanel.tsx:95`, `LiveActivityPanel.tsx:197`, `ReplicationStatusPanel.tsx:153,198`, `TableBloatPanel.tsx:153`, `TopWritersPanel.tsx:75`, `UnusedIndexesPanel.tsx:107`, `VacuumHealthPanel.tsx:134` |
| Rótulo   | 73                                                                   | 20       | 102        | 30       | EditorRightPanel 17, MockupRightPanel 11, CharacterCreator 6                                                                                                                                                                       |

#### Componentes duplicados

| Função              | Do sistema            | Feitos à mão                                       | Arquivos da versão à mão                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | --------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Botão               | Button 482            | 150                                                | ver tabela anterior                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Campo de busca      | não existe            | 20 com lupa (14 `<input>`, 6 `Input`) + 2 sem lupa | `ProductPicker.tsx:82`, `CatalogPage.tsx:186`, `ClientsPage.tsx:219`, `AssetPicker.tsx:231`, `AssetVersionHistory.tsx:97`, `InspirationGallery.tsx:37`, `MagicUpProductPickerModal.tsx:62`, `MagicUpFavorites.tsx:59`, `MagicUpHistory.tsx:350`, `MagicUpPrompts.tsx:263`, `MockupProductStep.tsx:39`, `MockupHistory.tsx:38`, `MockupTemplates.tsx:87`, `ServiceOrderList.tsx:334`, `MotionPresetPicker.tsx:68`, `CharacterStudio.tsx:217`, `VideoHistory.tsx:123`, `VideoInspiration.tsx:243`, `VideoNew.tsx:356`, `VideoPhotodump.tsx:162`; sem lupa: `DamLibraryPage.tsx:153`, `DamTrashPage.tsx:142` |
| Modal               | Dialog 32, Sheet 3    | 4                                                  | `MagicUpProductPickerModal.tsx:34`, `MagicUpPrompts.tsx:408`, `MagicUpStyles.tsx:339`, `PdfProgressOverlay.tsx:42`; menu móvel `AppLayout.tsx:114`                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Confirmação         | AlertDialog 17        | 9 nativas + 2 à mão                                | `ClientContactsDialog.tsx:112`, `ClientsPage.tsx:175`, `AssetDetailDrawer.tsx:313`, `use-asset-ocr.ts:89`, `DamCollectionsPage.tsx:115`, `ExportMenu.tsx:182,249,255`, `DamTrashPage.tsx:73`                                                                                                                                                                                                                                                                                                                                                                                                              |
| Aviso               | sonner em 72 arquivos | use-toast em 20                                    | MfaChallenge, auditoria 7, clientes 2, QuickPreviewPanel, SavedSearchesMenu, integrações 3, LongRunningTxnsPanel, OrganizationPage, use-service-order-realtime, Auth, ResetPassword                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Cartão              | Card 85 em 44         | 114 blocos em 54                                   | rounded-xl p-4 24, rounded-lg p-3 17, rounded-xl p-6 13, rounded-xl p-5 9                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Cartão de número    | StatCard do painel    | 11 outras                                          | `StatCard.tsx:5` (dashboard), `ServiceOrderDashboard.tsx:114`, `LastHourOverviewPanel.tsx:67`, `RecentIncidentsPanel.tsx:291`, `CatalogAnalytics.tsx:65`, `MagicUpJobs.tsx:109`, `MagicUpHistory.tsx:233`, `MockupDrafts.tsx:96`, `OsWebhookQueueTab.tsx:73`/`IntegrationQueueTab.tsx:203`, `DbHealthPanel.tsx:142`, `VideoHistory.tsx:71`, `DashboardAnalyticsPage.tsx:126`                                                                                                                                                                                                                              |
| Cartão de produto   | não existe            | 5                                                  | `ProductPicker.tsx:124`, `MagicUpProductPickerModal.tsx:86`, `MockupProductStep.tsx:74`, `VideoNew.tsx:384`, `VideoPhotodump.tsx:192`                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Etiqueta            | Badge 170 em 80       | 59 `span` em 32                                    | MagicUpHistory, MagicUpFavorites, MagicUpJobs, MockupCompare, EditorTopBar, MockupDrafts...                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Chip de filtro      | ToggleGroup 6         | 5 desenhos                                         | `MagicUpJobs.tsx:130`, `MagicUpGenerate.tsx:271`, `VideoInspiration.tsx:258`, `ServiceOrderList.tsx` (Button), `DamLibraryPage.tsx:193` (Badge), `InspirationGallery.tsx:50`                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Remover chip (X)    | não existe            | 5                                                  | `AuditFilters.tsx:357`, `ActiveFiltersBar.tsx:146`, `TagFilter.tsx:97`, `TagChipsInput.tsx:136`, `VideoMoodboard.tsx:334`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Abas e passos       | Tabs 3                | 2 cópias de passos                                 | `MockupTopBar.tsx:56`, `VideoNew.tsx:237`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Paginação           | ResultsPagination 3   | 4 + carregar mais                                  | `CatalogPage.tsx:225`, `ProductPicker.tsx:170`, `ServiceOrderList.tsx:631`, `MockupProductStep.tsx:112`; `AssetAuditTrail.tsx:513`                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Estado vazio        | EmptyState 1          | cerca de 45                                        | ver achado "Usar um só estado vazio"                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Esqueleto           | Skeleton 50 em 18     | 4                                                  | `CatalogProductGrid.tsx:42`, `DashboardAnalyticsPage.tsx:44`, `AiUsagePanel.tsx:40`, `MockupListItem.tsx:50`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Giro de carregando  | não existe            | 155 em 92 (81 dentro de Button, 74 soltos)         | 16px 115, 12px 10, 32px 9, 20px 8, 24px 8, 14px 4, 28px 1                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Cabeçalho de página | não existe            | 46 h1 em 44                                        | 14px 14, 16px 1, 18px 5, 20px 8, 24px 12, 30px 6                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Trilha              | Breadcrumbs 1         | 2                                                  | `BrandGuidelinesPage.tsx`, `BrandHistoryPage.tsx` (ui/breadcrumb)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Tela de falha       | ModuleErrorBoundary   | 1 cópia                                            | `RouteErrorBoundary.tsx:45`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

#### Button: variantes, tamanhos e classes trocadas na mão

| Medida                         | Contagem (482 usos)                                                                                                              |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Variantes                      | ghost 186, outline 171, default 84, secondary 10, destructive 10, link 0, resto condicional                                      |
| Tamanhos                       | sm 322, default 91, icon 64, lg 4                                                                                                |
| Altura trocada                 | 210 (43,6%): 28px 94, 32px 78, 24px 25, 36px 4, 20px 3, 48px 3, 40px 2, 44px 2, 16px 1                                           |
| Texto trocado                  | 12px 160, 10px 16, 11px 5, 9px 1                                                                                                 |
| Fundo trocado                  | 30: bg-gradient-primary 13, bg-primary 3, bg-gradient-accent 3, bg-card 2, bg-background 4, green-600 1, emerald-600 1, outros 3 |
| Cor de texto trocada           | text-muted-foreground 20, text-destructive 17, text-primary-foreground 14, text-white 8, red-500 2, green-700 1, yellow-600 1    |
| Ícone com margem somada ao gap | 112 em 42 arquivos                                                                                                               |
| Ícone com tamanho sem efeito   | 308 de 472 (medido: 44 ícones w-3.5 desenhados com 16px em /mockup/service-orders)                                               |

| Outro componente  | Trocas na mão                                                          |
| ----------------- | ---------------------------------------------------------------------- |
| Input             | altura: 36px 10, 32px 8, 28px 2, 48px 2, 20px 1                        |
| SelectTrigger     | altura: 36px 11, 32px 6, 28px 6                                        |
| Badge             | 145 de 170 com classe; 10px 91, 9px 12, 8px 2                          |
| CardTitle         | 31 de 36 trocam o tamanho (16px 22, 14px 5, 18px 4)                    |
| Card              | 8 respiros: p-4 15, p-8 8, p-12 6, p-6 3, p-3 2, p-2.5 2, p-5 1, p-2 1 |
| DialogContent     | 24 de 32 trocam a largura (8 valores)                                  |
| AlertDialogAction | 5 de 17 trocam para vermelho; 6 exclusões ficam na cor principal       |

#### Estados por componente interativo

Lido nas classes do componente; "S" existe, "—" falta, "n/a" não se aplica.

| Componente                                        | hover      | focus-visible                                         | pressionado | desabilitado               | carregando       | erro             |
| ------------------------------------------------- | ---------- | ----------------------------------------------------- | ----------- | -------------------------- | ---------------- | ---------------- |
| Button (482)                                      | S          | S                                                     | —           | S                          | —                | n/a              |
| `<button>` cru (150)                              | 131 de 150 | 23 de 150 (resto usa o contorno do navegador, medido) | 1 de 150    | 6 usam a propriedade       | sem padrão       | n/a              |
| Botão da barra do canvas (18)                     | S          | —                                                     | —           | parcial (desfazer/refazer) | —                | n/a              |
| Botão-opção de painel (6 pontos)                  | —          | —                                                     | —           | —                          | —                | n/a              |
| Chip de filtro (7 telas)                          | S          | —                                                     | —           | —                          | —                | n/a              |
| Input                                             | —          | S                                                     | n/a         | S                          | —                | —                |
| Textarea                                          | —          | S                                                     | n/a         | S                          | —                | —                |
| SelectTrigger                                     | —          | usa focus:                                            | —           | S                          | —                | —                |
| Checkbox                                          | —          | S                                                     | —           | S                          | n/a              | —                |
| Switch                                            | —          | S                                                     | —           | S                          | —                | n/a              |
| Toggle / ToggleGroup                              | S          | S                                                     | —           | S                          | n/a              | n/a              |
| Tabs                                              | —          | S                                                     | —           | S                          | n/a              | n/a              |
| Slider                                            | —          | S                                                     | —           | S                          | n/a              | n/a              |
| Item de menu (dropdown, contexto)                 | por foco   | por foco                                              | —           | S                          | —                | n/a              |
| Link da paginação                                 | S          | S                                                     | —           | por classe                 | —                | n/a              |
| Badge clicável (4)                                | S          | usa focus:, mas não recebe foco (4 de 4 sem tabIndex) | —           | —                          | —                | n/a              |
| Linha de tabela clicável (`AssetListView.tsx:89`) | S          | —                                                     | —           | —                          | na tela          | —                |
| Cartão clicável (15 em 13 arquivos)               | 15 de 15   | — (sem tabIndex)                                      | —           | —                          | varia            | —                |
| Listas (12 telas)                                 | n/a        | n/a                                                   | n/a         | n/a                        | 8 de 12 (medido) | 0 de 12 (medido) |

#### Clique sem teclado e ações só no mouse

| Padrão                                                       | Onde                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `div`/`tr`/`Card` com clique, sem role, foco e tecla         | `MockupListItem.tsx:35`, `ProjectCard.tsx:40`, `AssetListView.tsx:89`, `AssetUploadAutoSuggestions.tsx:45`, `AssetUploadDialog.tsx:259`, `InspirationGallery.tsx:67`, `MagicUpFavorites.tsx:92`, `MagicUpHistory.tsx:510`, `MockupEditor.tsx:862`, `MockupHistory.tsx:83`, `ArtUploadField.tsx:141`, `ServiceOrderDashboard.tsx:114,299,348`, `ServiceOrderList.tsx:485`            |
| role=button sem tabIndex                                     | `AssetCard.tsx:27`, `DamLibraryHeader.tsx:93`, `PreviewSidebar.tsx:78`                                                                                                                                                                                                                                                                                                              |
| role=button com foco e sem Enter                             | `CharacterStudio.tsx:229`                                                                                                                                                                                                                                                                                                                                                           |
| Corretos (referência)                                        | `DamCollectionsPage.tsx:266`, `MockupTemplates.tsx:125`, `NotificationPanel.tsx:68`                                                                                                                                                                                                                                                                                                 |
| Ação invisível até passar o mouse (19 linhas em 14 arquivos) | `ProjectCard.tsx:64,72`, `MockupListItem.tsx:86`, `CatalogProductGrid.tsx:121`, `MagicUpResultsGrid.tsx:100`, `MagicUpHistory.tsx:520`, `MagicUpFavorites.tsx:102`, `MockupHistory.tsx:100`, `MockupDrafts.tsx:193`, `MockupTemplates.tsx:167`, `SavedSearchesMenu.tsx:384`, `AssetCard.tsx:70`, `VideoPhotodump.tsx:365`, `VideoMoodboard.tsx:246,360`, `VideoHistory.tsx:173,196` |

#### Estilo inline e !important

| Item                                      | Contagem           | Detalhe                                                                                                   |
| ----------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------- |
| `style=` fora de ui                       | 114 em 48 arquivos | necessários: posição e escala no canvas, cor vinda de dado, fonte da marca, largura de barra em %         |
| Evitáveis: fundo xadrez                   | 3                  | `MockupCanvas.tsx:222`, `ClientApprovalPage.tsx:329`, `MockupEditor.tsx:685`                              |
| Evitáveis: grade                          | 2                  | `MockupCanvas.tsx:287`, `MockupEditor.tsx:723`                                                            |
| Evitáveis: cor fixa                       | 4 cores            | `BrandPreviewCard.tsx:93` e vizinhas                                                                      |
| Evitáveis: tamanho fixo                   | 1                  | `ClientApprovalPage.tsx:334` (420x420; vira 291x420 a 375px)                                              |
| Evitáveis: filtros e animações constantes | 8                  | AmbassadorAnimation, CleanMinimal, Reveal, SpotlightAnimation, ColorSweep, ZoomPulse, GlitchAnimation (2) |
| `!important`                              | 4                  | `src/index.css:193-196`, dentro de prefers-reduced-motion: legítimos; 0 em `.tsx`                         |

#### Ícones

| Item                        | Contagem                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bibliotecas                 | 1 (lucide-react, 200 importações); SVG próprio em `ColumnSelector.tsx:35`, `MiniSparkline.tsx`, `BrandAdherenceGauge.tsx:44`, `Auth.tsx:311,348`                                                                                                                                                                                                                                                                                                                                                                                                            |
| Instâncias                  | 1.102 em 178 arquivos; `strokeWidth` alterado: 0                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Tamanho escrito             | 16px 412, 14px 278, 12px 221, 20px 73, 32px 39, 24px 28, 40px 14, 10px 12, 28px 11, 48px 8, 64px 4, 18px 1, 36px 1 (13 tamanhos)                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Tamanho real                | 16/20px 787; 14px 84; menor que 14px 125 (113 de 12px, 12 de 10px)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Classe inexistente          | `NotificationPanel.tsx:241` w-4.5: sino em 24px (medido)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Emoji como ícone            | `CatalogProductGrid.tsx:117-118`, `AuditAlertsManager.tsx:202-205`, `MagicUpLeftPanel.tsx:9-16`, `PromptGenerator.tsx:6-36`, `use-magic-up-styles.ts:58,83`, `mockup-views.ts:17-28`, `MockupRightPanel.tsx:331`, `ClientApprovalPage.tsx:222,230`, `FailureHeatmapPanel.tsx:74`, `OrganizationPage.tsx:362`, `ArtUploadField.tsx:150`, `CinemaConstants.ts:91-96`, `character-styles.ts:14-19`, `CharacterStudio.tsx:58-175`, `VideoNew.tsx:59-78,131`, `VideoMoodboard.tsx:73-80`, `VideoPhotodump.tsx:25-67`, `Dashboard.tsx:303`, `Settings.tsx:90,118` |
| Símbolo de texto como ícone | `ActiveFiltersSummaryPanel.tsx:200`, `MockupEditor.tsx:943`, `ServiceOrder.tsx:837`, `LongRunningTxnsPanel.tsx:174`, `RecentIncidentsPanel.tsx:282`, `ServiceOrderDashboard.tsx:343`, `BrandGuidelinesPage.tsx:85,690`, `MagicUpHistory.tsx:562`, `MockupAreaStep.tsx:161`, `VideoCinema.tsx:244`                                                                                                                                                                                                                                                           |

#### Comportamentos medidos no navegador

| Ação                                                      | Resultado                                                                                                           |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Esc com modal aberto em /clients (foco no botão do modal) | modal fecha e a tela volta para /catalog                                                                            |
| Esc com foco em campo de texto do modal                   | só fecha o modal (correto)                                                                                          |
| Esc com lista aberta em /catalog                          | lista fecha e a tela volta para /clients                                                                            |
| 375px: tocar em módulo do menu                            | menu some sem mostrar subitens                                                                                      |
| 375px: tocar em Sair                                      | menu some, 0 diálogo de confirmação                                                                                 |
| 375px: Esc com menu aberto                                | sai do app (about:blank)                                                                                            |
| Barra recolhida (64px): clicar nos 4 módulos              | nenhum efeito                                                                                                       |
| /mockup/service-orders: 20 cartões                        | 0 focáveis                                                                                                          |
| /magicup/generate: 45 Tabs                                | 21 com anel do sistema, 24 com contorno do navegador em 5 cores                                                     |
| /mockup/drafts > Excluir                                  | botão em rgb(31, 213, 249), 40px                                                                                    |
| /magicup/generate > Selecionar Produto > Esc              | janela continua aberta; sem role=dialog                                                                             |
| 12 listas em modo erro, 18 s                              | 12 mostram texto de vazio, 0 avisam falha                                                                           |
| Listas em modo loading                                    | 4 de 12 já mostram texto de vazio: /mockup/service-orders, /mockup/service-dashboard, /magicup/history e /dam/trash |

### 3.5 Acessibilidade e textos

#### Linha de base

| Dimensão                             | Percentual | Conta          | Como contou                                                                                         |
| ------------------------------------ | ---------- | -------------- | --------------------------------------------------------------------------------------------------- |
| Botões de ícone com nome             | 76,7%      | 122 de 159     | análise de sintaxe do código, fora de components/ui; com aria-label são 115 (72,3%), 7 só com title |
| Campos com rótulo reconhecido        | 38,6%      | 80 de 207      | AST: htmlFor 42, aria-label 29, label que envolve 9                                                 |
| Imagens com alt                      | 100%       | 73 de 73       | AST; 34 com alt vazio (decorativas)                                                                 |
| Textos em pt-BR correto              | 88,8%      | 3.679 de 4.143 | AST de textos visíveis menos 395 com termo inglês traduzível e 79 sem acento (textos.py)            |
| Datas em pt-BR                       | 86,0%      | 86 de 100      | formatos.py: chamadas de data, calendários e datas cruas                                            |
| Números em pt-BR                     | 45,0%      | 50 de 111      | formatos.py: toLocaleString/Intl contra toFixed e valor cru                                         |
| Datas e números somados              | 64,5%      | 136 de 211     | formatos.py                                                                                         |
| Botões em forma de frase             | 66,7%      | 66 de 99       | dados.py, só botões com 2+ palavras fixas                                                           |
| Títulos em forma de frase            | 56,3%      | 90 de 160      | dados.py, só títulos com 2+ palavras fixas                                                          |
| Paradas de Tab com foco visível      | 99,8%      | 1.604 de 1.607 | teste de Tab em 45 rotas, 1366x768                                                                  |
| Rotas com título de aba próprio      | 0%         | 0 de 45        | 1 título distinto nas 45 rotas                                                                      |
| Rotas com exatamente 1 `<main>`      | 88,9%      | 40 de 45       | leitura da página em 45 rotas                                                                       |
| Gráficos com alternativa em texto    | 0%         | 0 de 11        | leitura da página em 45 rotas                                                                       |
| Controles com 44 px ou mais a 375 px | 13,0%      | 217 de 1.667   | medido na tela em 45 rotas                                                                          |

#### Testes de teclado com dados simulados (1366x768; menu a 375x812)

| Fluxo                           | Abre pelo teclado | Esc fecha               | Foco volta ao gatilho | Foco visível       | Efeito colateral medido                                                              |
| ------------------------------- | ----------------- | ----------------------- | --------------------- | ------------------ | ------------------------------------------------------------------------------------ |
| Busca rápida (Ctrl+K)           | sim               | sim                     | não (BODY)            | sim                | janela sem título acessível; "client" devolve 0 resultados                           |
| Modal de Clientes               | sim               | sim                     | não (BODY)            | sim                | com foco em botão, Esc também volta de /clients para /; 5 campos com labels=0        |
| Detalhe de OS: lista de técnica | sim               | sim                     | —                     | sim                | o mesmo Esc sai do formulário e perde a edição                                       |
| Exclusão de OS                  | sim               | sim                     | não (BODY)            | sim, em Cancelar   | Esc também volta de página; texto "Excluir OS OS-2026-1200?"                         |
| Exclusão de cliente             | sim               | caixa nativa            | caixa nativa          | caixa nativa       | confirm() sem nome do cliente                                                        |
| Menu no celular                 | sim               | não                     | não                   | fica no hambúrguer | Esc volta de página; Sair, Notificações e abrir módulo não têm efeito                |
| Painel de notificações          | sim               | sim                     | —                     | sim                | Esc também volta de página; Enter no item abre `/service-orders/<id>` = 404          |
| Seletor de produto do Magic Up  | sim               | sim, junto com a página | não medido            | sim                | 0 role="dialog"                                                                      |
| Menu recolhido                  | —                 | —                       | —                     | sim                | clique no módulo não faz nada; 0 links                                               |
| Salvar OS vazia                 | sim               | —                       | foco fica no botão    | sim                | 4 erros, 0 aria-invalid, 0 aria-describedby                                          |
| Preferência por menos movimento | —                 | —                       | —                     | —                  | framer e CSS parados em /rota-x e /video/new; 3 rolagens suaves e o contador ignoram |

#### Botões de ícone sem nome (37)

| Arquivo                                             | Qtd. | Linhas             |
| --------------------------------------------------- | ---- | ------------------ |
| `video/pages/VideoMoodboard.tsx`                    | 4    | 240, 318, 334, 358 |
| `catalog/components/ProductPicker.tsx`              | 3    | 94, 165, 177       |
| `magic-up/components/MagicUpProductPickerModal.tsx` | 3    | 52, 116, 128       |
| `dam/components/AssetPicker.tsx`                    | 2    | 273, 281           |
| `dam/pages/BrandGuidelinesPage.tsx`                 | 2    | 593, 620           |
| `dam/pages/DamLibraryPage.tsx`                      | 2    | 178, 181           |
| `magic-up/pages/MagicUpFavorites.tsx`               | 2    | 118, 129           |
| `magic-up/pages/MagicUpHistory.tsx`                 | 2    | 536, 547           |
| `mockup/components/MockupTopBar.tsx`                | 2    | 75, 84             |
| `service-orders/pages/ServiceOrderList.tsx`         | 2    | 627, 638           |
| `video/pages/VideoNew.tsx`                          | 2    | 305, 335           |
| `audit/components/AuditAlertsManager.tsx`           | 1    | 210                |
| `audit/pages/AuditLogPage.tsx`                      | 1    | 396                |
| `magic-up/components/InspirationGallery.tsx`        | 1    | 89                 |
| `magic-up/components/MagicUpHistoryDetail.tsx`      | 1    | 32                 |
| `magic-up/components/MagicUpLeftPanel.tsx`          | 1    | 70                 |
| `organization/components/LongRunningTxnsPanel.tsx`  | 1    | 139                |
| `organization/components/RecentIncidentsPanel.tsx`  | 1    | 141                |
| `organization/components/TableBloatPanel.tsx`       | 1    | 108                |
| `organization/components/UnusedIndexesPanel.tsx`    | 1    | 63                 |
| `video/pages/CharacterStudio.tsx`                   | 1    | 355                |
| `video/pages/VideoHistory.tsx`                      | 1    | 191                |

#### Botões de ícone só com title (7)

| Arquivo                                            | Qtd. | Linhas   |
| -------------------------------------------------- | ---- | -------- |
| `organization/components/LiveActivityPanel.tsx`    | 2    | 234, 249 |
| `organization/components/VacuumHealthPanel.tsx`    | 2    | 168, 192 |
| `components/ThemeToggle.tsx`                       | 1    | 9        |
| `mockup/components/MockupRightPanel.tsx`           | 1    | 154      |
| `organization/components/LongRunningTxnsPanel.tsx` | 1    | 227      |

#### Campos sem rótulo reconhecido (127)

| Arquivo                                                | Rótulo visível, mas solto                                                                                                        | Só placeholder          | Sem nada      |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ------------- |
| `service-orders/pages/ServiceOrder.tsx`                | 519, 523, 531, 539, 554, 564, 572, 580, 612, 621, 629, 637, 653, 668, 676, 684, 692, 702, 712, 720, 749, 761, 774, 787, 794, 801 | 824                     | —             |
| `catalog/components/CatalogDialogs.tsx`                | 75, 84, 96, 112, 120, 128                                                                                                        | 223, 228                | —             |
| `mockup/components/EditorRightPanel.tsx`               | 587, 620, 687, 702                                                                                                               | —                       | 814, 831, 871 |
| `clients/pages/ClientsPage.tsx`                        | 295, 302, 310, 318, 326                                                                                                          | 220                     | —             |
| `dam/pages/BrandGuidelinesPage.tsx`                    | 768                                                                                                                              | 633, 644, 655, 713, 751 | —             |
| `audit/components/AuditAlertRuleForm.tsx`              | 184, 205, 288, 346                                                                                                               | —                       | —             |
| `mockup/components/MockupRightPanel.tsx`               | 371, 395, 470, 483                                                                                                               | —                       | —             |
| `dam/components/PreviewSidebar.tsx`                    | 59, 105, 123                                                                                                                     | —                       | —             |
| `organization/components/SnapshotHistoryDialog.tsx`    | 184, 200, 213                                                                                                                    | —                       | —             |
| `audit/components/AuditFilters.tsx`                    | —                                                                                                                                | 211                     | 179, 197      |
| `dam/components/AssetPicker.tsx`                       | —                                                                                                                                | 232                     | 246, 259      |
| `dam/components/AssetVersionHistory.tsx`               | —                                                                                                                                | 98                      | 110, 126      |
| `dam/components/AssetUploadDialog.tsx`                 | 313, 331                                                                                                                         | —                       | —             |
| `magic-up/pages/MagicUpHistory.tsx`                    | 404                                                                                                                              | 351                     | —             |
| `organization/components/LongRunningTxnsPanel.tsx`     | 128, 262                                                                                                                         | —                       | —             |
| `organization/components/SloBaselinePanel.tsx`         | 103, 113                                                                                                                         | —                       | —             |
| `organization/pages/OrganizationPage.tsx`              | 220                                                                                                                              | —                       | 282           |
| `service-orders/pages/ServiceOrderList.tsx`            | 373                                                                                                                              | 335                     | —             |
| `video/components/CharacterCreator.tsx`                | 68                                                                                                                               | —                       | 149           |
| `video/pages/VideoNew.tsx`                             | 590                                                                                                                              | 357                     | —             |
| `catalog/pages/CatalogPage.tsx`                        | —                                                                                                                                | 187                     | 195           |
| `dam/components/SavedSearchesMenu.tsx`                 | —                                                                                                                                | 451                     | 332           |
| `dam/components/AssetUploadList.tsx`                   | 127                                                                                                                              | —                       | —             |
| `dam/components/ColumnsDialog.tsx`                     | 136                                                                                                                              | —                       | —             |
| `dam/components/CsvColumnsDialog.tsx`                  | 109                                                                                                                              | —                       | —             |
| `organization/components/MaintenanceDurationPanel.tsx` | 127                                                                                                                              | —                       | —             |
| `organization/components/MaintenanceFailuresPanel.tsx` | 137                                                                                                                              | —                       | —             |
| `organization/components/RetentionSettingsPanel.tsx`   | 235                                                                                                                              | —                       | —             |
| `video/pages/VideoHistory.tsx`                         | 124                                                                                                                              | —                       | —             |
| `video/pages/VideoMoodboard.tsx`                       | 310                                                                                                                              | —                       | —             |
| `catalog/components/ProductPicker.tsx`                 | —                                                                                                                                | 83                      | —             |
| `dam/components/TagChipsInput.tsx`                     | —                                                                                                                                | 149                     | —             |
| `dam/pages/DamLibraryPage.tsx`                         | —                                                                                                                                | 152                     | —             |
| `dam/pages/DamTrashPage.tsx`                           | —                                                                                                                                | 141                     | —             |
| `magic-up/components/InspirationGallery.tsx`           | —                                                                                                                                | 38                      | —             |
| `magic-up/components/MagicUpProductPickerModal.tsx`    | —                                                                                                                                | 63                      | —             |
| `magic-up/pages/MagicUpFavorites.tsx`                  | —                                                                                                                                | 60                      | —             |
| `magic-up/pages/MagicUpGenerate.tsx`                   | —                                                                                                                                | 182                     | —             |
| `magic-up/pages/MagicUpPrompts.tsx`                    | —                                                                                                                                | 264                     | —             |
| `mockup/components/MockupProductStep.tsx`              | —                                                                                                                                | 40                      | —             |
| `mockup/pages/ClientApprovalPage.tsx`                  | —                                                                                                                                | 402                     | —             |
| `mockup/pages/MockupHistory.tsx`                       | —                                                                                                                                | 39                      | —             |
| `mockup/pages/MockupTemplates.tsx`                     | —                                                                                                                                | 88                      | —             |
| `video/pages/CharacterStudio.tsx`                      | —                                                                                                                                | 218                     | —             |
| `video/pages/VideoPhotodump.tsx`                       | —                                                                                                                                | 163                     | —             |
| `dam/components/AssetAuditTrail.tsx`                   | —                                                                                                                                | —                       | 305           |
| `mockup/pages/MockupCompare.tsx`                       | —                                                                                                                                | —                       | 134           |
| `organization/components/BrandRecommendationPanel.tsx` | —                                                                                                                                | —                       | 82            |
| `organization/components/LastHourOverviewPanel.tsx`    | —                                                                                                                                | —                       | 133           |
| `organization/components/RecentIncidentsPanel.tsx`     | —                                                                                                                                | —                       | 130           |
| `service-orders/components/ServiceOrderTopBar.tsx`     | —                                                                                                                                | —                       | 96            |
| `video/pages/VideoCinema.tsx`                          | —                                                                                                                                | —                       | 371           |

#### Campos sem rótulo por tipo

| Tipo          | Sem rótulo | Total | %     |
| ------------- | ---------- | ----- | ----- |
| input         | 70         | 117   | 59,8  |
| SelectTrigger | 29         | 39    | 74,4  |
| Checkbox      | 2          | 15    | 13,3  |
| Slider        | 13         | 13    | 100,0 |
| textarea      | 8          | 12    | 66,7  |
| Switch        | 3          | 8     | 37,5  |
| select        | 2          | 3     | 66,7  |

#### Elementos clicáveis sem teclado

| Tipo                          | Onde (arquivo:linha)                                                                                                                                                                                                                                                                                                                    |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cartões e linhas (14)         | MockupListItem.tsx:35; ProjectCard.tsx:40; AssetCard.tsx:27; AssetListView.tsx:89; PreviewStage.tsx:283; AssetUploadAutoSuggestions.tsx:45; InspirationGallery.tsx:67; MagicUpFavorites.tsx:92; MagicUpHistory.tsx:510; MockupHistory.tsx:83; ServiceOrderDashboard.tsx:114, 299, 348; ServiceOrderList.tsx:485 (tem botão alternativo) |
| Com foco, sem Enter (1)       | CharacterStudio.tsx:229                                                                                                                                                                                                                                                                                                                 |
| Etiquetas-filtro (3)          | DamLibraryPage.tsx:193; DamLibraryHeader.tsx:93; PreviewSidebar.tsx:78                                                                                                                                                                                                                                                                  |
| Áreas de envio (3)            | ArtUploadField.tsx:141; AssetUploadDialog.tsx:259; MockupEditor.tsx:862                                                                                                                                                                                                                                                                 |
| Em execução (141 em 10 telas) | dashboard 6; mockup-history 14; os-form 1; os-list 20; os-dash 31; mu-generate 12; mu-favorites 10; mu-history 28; video-history 12; dam 7                                                                                                                                                                                              |

#### Foco removido sem substituto

| Local                 | Evidência                                          |
| --------------------- | -------------------------------------------------- |
| RuleChips.tsx:87      | input com outline-none, contêiner sem focus-within |
| TagChipsInput.tsx:149 | input com outline-none, contêiner sem focus-within |

#### Ordem de títulos por rota

| Situação                                       | Rotas                                                                                                                                                                                                                                                                                 | Qtd. |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| Salto h1 > h3                                  | brandpublic, analytics, widgets, mockup-new, mockup-drafts, mockup-templates, mockup-history, os-form, mockup-editor, os-edit, mu-prompts, mu-history, video-new, video-photodump, video-cinema, video-characters, video-history, settings, clients, brand, integrations, audit-event | 22   |
| Título antes do h1                             | auth, catalog                                                                                                                                                                                                                                                                         | 2    |
| Dois h1                                        | docs                                                                                                                                                                                                                                                                                  | 1    |
| Não medida (tela de falha com dados simulados) | organization                                                                                                                                                                                                                                                                          | 1    |
| Sem problema                                   | approve, reset, notfound, dashboard, mockup-compare, os-list, os-dash, mu-generate, mu-favorites, mu-styles, mu-jobs, video-moodboard, video-inspiration, brand-history, dam, dam-collections, dam-trash, dam-preview, audit                                                          | 19   |

#### Alvos pequenos por tela (10 piores a 375 px)

| Tela             | menos de 24 px a 375 | menos de 24 px a 1366 | menos de 44 px / controles a 375 |
| ---------------- | -------------------- | --------------------- | -------------------------------- |
| mu-generate      | 38                   | 34                    | 90 / 91                          |
| audit            | 29                   | 29                    | 104 / 104                        |
| brand            | 20                   | 20                    | 79 / 80                          |
| brandpublic      | 10                   | 10                    | 20 / 20                          |
| video-characters | 8                    | 8                     | 12 / 18                          |
| dam-preview      | 8                    | 8                     | 26 / 54                          |
| os-form          | 7                    | 3                     | 40 / 41                          |
| os-edit          | 7                    | 3                     | 41 / 42                          |
| brand-history    | 6                    | 6                     | 12 / 19                          |
| video-cinema     | 4                    | 4                     | 13 / 30                          |
| Total (45 rotas) | 197                  | 184                   | 1.450 / 1.667                    |

#### Alvos abaixo de 24 px por componente (1366 px)

| Componente             | Medida         | Ocorrências | Evidência                                         |
| ---------------------- | -------------- | ----------- | ------------------------------------------------- |
| Início da trilha       | 14x14          | 39          | Breadcrumbs.tsx:65                                |
| Links da trilha        | altura 16      | 35          | Breadcrumbs.tsx:79                                |
| Copiar ID na Auditoria | altura 16      | 11          | AuditLogPage.tsx:374                              |
| Cores da marca         | altura 15 e 16 | 12          | telas brand e brandpublic                         |
| Estrela do personagem  | 18x18          | 6           | CharacterStudio.tsx:262                           |
| Remover regra          | 16x16          | 4           | RuleChips.tsx:73                                  |
| Copiar número da OS    | 12x12          | 2           | ServiceOrderTopBar.tsx:76                         |
| Caixas do Cinema       | 16x16          | 2           | VideoCinema.tsx:437, 451                          |
| Galeria de inspiração  | altura 18 e 22 | 34          | InspirationGallery.tsx:53, 85, 95 (total da tela) |

#### Estrutura e estado

| Item                         | Situação                                         | Evidência                                                                                                                                                                                               |
| ---------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| lang                         | pt-BR                                            | index.html:2                                                                                                                                                                                            |
| Link "pular para o conteúdo" | existe                                           | AppLayout.tsx:83                                                                                                                                                                                        |
| Título da aba                | igual em 45 de 45 rotas                          | index.html:24                                                                                                                                                                                           |
| Sem `<main>`                 | auth, reset, notfound, approve                   | focus3.json                                                                                                                                                                                             |
| Dois `<main>`                | dam-preview                                      | DamPreviewPage.tsx:435                                                                                                                                                                                  |
| Foco ao trocar de rota       | fica no link do menu                             | AppLayout.tsx:129                                                                                                                                                                                       |
| aria-current no menu         | subitens sim; 5 links do rodapé não              | AppSidebar.tsx:385, 394, 403, 412, 421                                                                                                                                                                  |
| Módulo ativo                 | Dashboard sempre ativo                           | AppSidebar.tsx:161                                                                                                                                                                                      |
| aria-current na trilha       | não                                              | Breadcrumbs.tsx:77                                                                                                                                                                                      |
| aria-expanded                | 3 pontos; falta no hambúrguer                    | AppLayout.tsx:96                                                                                                                                                                                        |
| aria-pressed                 | 20 linhas; falta em OS e Clientes                | ServiceOrderList.tsx:346; ClientsPage.tsx:356                                                                                                                                                           |
| Janelas                      | 52 no código, 14 com gatilho, 0 onCloseAutoFocus | grep                                                                                                                                                                                                    |
| Menos movimento              | CSS e MotionConfig cobrem                        | index.css:189; App.tsx:94                                                                                                                                                                               |
| Exceções                     | rolagem suave e contador                         | ScrollToTop.tsx:21; OnboardingTour.tsx:106; PreviewThumbStrip.tsx:30; use-count-up.ts:17                                                                                                                |
| Gráficos sem texto           | 11 de 11 vistos                                  | ServiceOrderDashboard.tsx:151, 199, 241; CatalogAnalytics.tsx:87, 134; MagicUpHistory.tsx:250, 300; MockupDrafts.tsx:109; VideoHistory.tsx:95; DashboardWidgets.tsx:114; DashboardAnalyticsPage.tsx:147 |
| confirm() nativo             | 9 chamadas em 7 arquivos                         | ver achado "Trocar a confirmação do navegador"                                                                                                                                                          |

#### Acentuação faltando (79 textos)

| Arquivo                                               | Qtd. | Exemplo                                                                  |
| ----------------------------------------------------- | ---- | ------------------------------------------------------------------------ |
| `integrations/components/IntegrationQueueTab.tsx`     | 21   | linha 157: "A fila nao esta sendo enviada"                               |
| `integrations/components/IntegrationQueueTable.tsx`   | 9    | linha 35: "Fast Gravacoes"                                               |
| `integrations/components/OsWebhookQueueTab.tsx`       | 8    | linha 54: "A fila nao esta sendo enviada"                                |
| `integrations/hooks/use-technique-map.ts`             | 7    | linha 29: "Informe a tecnica como ela aparece na ordem de servico."      |
| `integrations/components/TechniqueMapTable.tsx`       | 7    | linha 41: "Nenhuma tecnica mapeada"                                      |
| `integrations/components/OsWebhookQueueTable.tsx`     | 6    | linha 32: "OS excluida"                                                  |
| `integrations/hooks/use-requeue-os-webhook.ts`        | 5    | linha 16: "Este evento nao existe mais na fila."                         |
| `integrations/components/TechniqueMapFormDialog.tsx`  | 5    | linha 73: "A tecnica da ordem de servico e a tecnica correspondente no " |
| `integrations/hooks/use-requeue-integration-event.ts` | 5    | linha 17: "Este evento nao existe mais na fila."                         |
| `integrations/pages/IntegrationsPage.tsx`             | 3    | linha 18: "Integracoes"                                                  |
| `video/hooks/use-character-profiles.ts`               | 3    | linha 151: "Nao foi possivel salvar o personagem: ${e.message}"          |

#### Inglês traduzível

| Termo         | Textos | Arquivos | Sugestão                     | Evidência                                                                               |
| ------------- | ------ | -------- | ---------------------------- | --------------------------------------------------------------------------------------- |
| Asset         | 87     | 35       | Arquivo                      | AppSidebar.tsx:89; CommandPalette.tsx:119; ActiveFiltersSummaryPanel.tsx:145            |
| Template      | 32     | 10       | Modelo                       | AppSidebar.tsx:81; Breadcrumbs.tsx:26; MagicUpPrompts.tsx:163                           |
| Snapshot      | 25     | 9        | Registro                     | SavedSearchesMenu.tsx:133; HealthDashboardPanel.tsx:187; HealthDashboardPanel.tsx:308   |
| Preview       | 18     | 13       | Pré-visualização             | AppSidebar.tsx:89; AssetDetailDrawer.tsx:253; BrandPreviewCard.tsx:72                   |
| Job           | 17     | 9        | Geração                      | AppSidebar.tsx:106; CommandPalette.tsx:57; IntegrationQueueTab.tsx:174                  |
| Dashboard     | 16     | 9        | Painel                       | AppSidebar.tsx:62; AppSidebar.tsx:84; AppSidebar.tsx:229                                |
| Brand         | 13     | 7        | Marca                        | ClientsPage.tsx:253; BrandPreviewCard.tsx:72; BrandGuidelinesPage.tsx:403               |
| Upload        | 11     | 7        | Enviar                       | LibraryActivityDialog.tsx:49; EditorRightPanel.tsx:291; EditorRightPanel.tsx:300        |
| Vacuum        | 11     | 2        | Limpeza do banco             | TableBloatPanel.tsx:101; VacuumHealthPanel.tsx:86; VacuumHealthPanel.tsx:89             |
| Widget        | 9      | 4        | Bloco                        | AppSidebar.tsx:69; use-onboarding-tour.ts:51; Dashboard.tsx:344                         |
| Owner / admin | 9      | 8        | Proprietário / administrador | IntegrationQueueTab.tsx:294; use-technique-map.ts:32; use-technique-map.ts:34           |
| Baseline      | 9      | 2        | Referência                   | MonthlyGrowthPanel.tsx:59; SloBaselinePanel.tsx:107; SloBaselinePanel.tsx:108           |
| Reset         | 6      | 4        | Restaurar                    | CompareGrid.tsx:275; CompareGrid.tsx:279; SlowQueriesPanel.tsx:210                      |
| Frame         | 6      | 2        | Quadro                       | FrameAnchorsPicker.tsx:121; FrameAnchorsPicker.tsx:125; FrameAnchorsPicker.tsx:133      |
| Grid          | 3      | 3        | Grade                        | LayoutPopover.tsx:45; MockupCanvas.tsx:126; MockupRightPanel.tsx:528                    |
| Download      | 3      | 3        | Baixar                       | PdfProgressOverlay.tsx:80; use-mockup-editor-exports.ts:191; ServiceOrderTopBar.tsx:129 |
| Color grading | 3      | 2        | Correção de cor              | constants.ts:38; VideoCinema.tsx:138; VideoCinema.tsx:283                               |
| Blend mode    | 2      | 2        | Mesclagem                    | EditorRightPanel.tsx:567; MockupRightPanel.tsx:352                                      |
| Record        | 2      | 1        | Registro                     | AuditEventDetailPage.tsx:214; AuditEventDetailPage.tsx:223                              |
| Heatmap       | 2      | 1        | Mapa de calor                | FailureHeatmapPanel.tsx:59; FailureHeatmapPanel.tsx:71                                  |
| Top features  | 2      | 2        | Mais usados                  | DashboardAnalyticsPage.tsx:172; AiUsagePanel.tsx:145                                    |

#### Nomes de produto ou módulo mantidos

| Nome                                                                                       | Onde                                  |
| ------------------------------------------------------------------------------------------ | ------------------------------------- |
| Promo Design                                                                               | marca                                 |
| Mockup Studio, Magic Up, Video Studio, Character Studio, Cinema Mode, Photodump, Moodboard | AppSidebar.tsx:62-122                 |
| Fast Gravações, Champions, Supply                                                          | sistemas parceiros; só falta o acento |
| Kodak Portra 400, Fuji Velvia 50, CineStill 800T                                           | CinemaConstants.ts:60-81              |

#### Dois nomes para a mesma coisa

| Coisa                 | Nomes em uso                                            | Evidência                                                                           | Nome proposto                             |
| --------------------- | ------------------------------------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------- |
| Ordem de Serviço      | OS (47 textos), Ordem de Serviço (35), CRIAR O.S. (1)   | EditorTopBar.tsx:101                                                                | OS em botões, Ordem de Serviço em títulos |
| Rascunho              | Rascunho (20), Draft (2)                                | MockupEditor.tsx:452, 502                                                           | Rascunho                                  |
| Arquivo da biblioteca | Asset (87), Arquivo (27)                                | DamTrashPage.tsx:74                                                                 | Arquivo                                   |
| Marca do cliente      | Brand, Brand Guidelines, Brand Preview, Manual de Marca | ClientsPage.tsx:253; BrandGuidelinesPage.tsx:522, 848; BrandSharePublicPage.tsx:153 | Manual de marca                           |
| Pré-visualização      | Preview, Prévia, Pré-visualização                       | ServiceOrderTopBar.tsx:120; DamPreviewPage.tsx:363                                  | Pré-visualização                          |
| Baixar                | Baixar (13), Download (3)                               | ServiceOrderTopBar.tsx:129                                                          | Baixar                                    |
| Inspiração            | Inspiração (menu), Feed de Inspiração (busca e título)  | AppSidebar.tsx:118; CommandPalette.tsx:62                                           | Inspiração                                |
| Catálogo              | Catálogo (menu), Catálogo de Produtos (busca e título)  | AppSidebar.tsx:85                                                                   | Catálogo de produtos                      |
| Painel de OS          | Dashboard OS, Dashboard — Ordens de Serviço             | AppSidebar.tsx:84; ServiceOrderDashboard.tsx:96                                     | Painel de OS                              |
| Prompts               | Banco de Prompts (menu), Prompts (trilha)               | Breadcrumbs.tsx:18                                                                  | Banco de prompts                          |
| Gerar imagem          | Gerar Imagem (menu), Gerar Imagem IA (busca)            | CommandPalette.tsx                                                                  | Gerar imagem                              |
| Tipo do arquivo       | Artes (filtro), art (cartão)                            | AssetCard.tsx:42                                                                    | Arte                                      |
| Abertura de erro      | Erro (63), Falha (62), Não foi possível (23)            | textos.py                                                                           | Não foi possível                          |

#### Maiúsculas em botões e títulos (2+ palavras)

| Tipo    | Forma de frase | Iniciais Maiúsculas ou mistura | Exemplos divergentes                                                                                      |
| ------- | -------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------- |
| Botões  | 66             | 33                             | "Novo cliente" x "Novo Personagem" (CharacterStudio.tsx:208); "Enviar Convite" (OrganizationPage.tsx:250) |
| Títulos | 90             | 70                             | "Nova coleção" x "Entregas do Mês" (ServiceOrderDashboard.tsx:286)                                        |

#### Plural entre parênteses (44)

| Arquivo                                              | Qtd. | Linhas          |
| ---------------------------------------------------- | ---- | --------------- |
| `dam/pages/DamTrashPage.tsx`                         | 4    | 64, 74, 80, 103 |
| `dam/pages/DamCollectionsPage.tsx`                   | 3    | 149, 178, 314   |
| `organization/components/FailureHeatmapPanel.tsx`    | 3    | 62, 62, 92      |
| `service-orders/pages/ServiceOrderDashboard.tsx`     | 3    | 99, 323, 364    |
| `clients/pages/ClientsPage.tsx`                      | 2    | 122, 230        |
| `dam/components/AssetUploadDialog.tsx`               | 2    | 217, 385        |
| `dam/components/ExportMenu.tsx`                      | 2    | 222, 287        |
| `dam/components/SavedSearchesMenu.tsx`               | 2    | 286, 373        |
| `organization/components/LiveActivityPanel.tsx`      | 2    | 133, 170        |
| `organization/components/ReplicationStatusPanel.tsx` | 2    | 108, 108        |
| `service-orders/pages/ServiceOrderList.tsx`          | 2    | 248, 308        |
| `video/pages/VideoInspiration.tsx`                   | 2    | 77, 309         |
| `audit/components/AuditAlertRuleForm.tsx`            | 1    | 369             |
| `audit/components/AuditAlertsManager.tsx`            | 1    | 204             |
| `dam/components/ActiveFiltersSummaryPanel.tsx`       | 1    | 145             |
| `dam/components/AddToCollectionDialog.tsx`           | 1    | 66              |
| `dam/components/AssetUploadList.tsx`                 | 1    | 51              |
| `dam/components/ColumnsDialog.tsx`                   | 1    | 93              |
| `dam/components/CsvColumnsDialog.tsx`                | 1    | 67              |
| `dam/components/PdfPageSelectorDialog.tsx`           | 1    | 167             |
| `dam/hooks/use-asset-upload-entries.ts`              | 1    | 60              |
| `dam/pages/BrandGuidelinesPage.tsx`                  | 1    | 384             |
| `mockup/pages/MockupDrafts.tsx`                      | 1    | 78              |
| `organization/components/EndpointTelemetryPanel.tsx` | 1    | 212             |
| `organization/components/HealthDashboardPanel.tsx`   | 1    | 272             |
| `organization/components/MonthlyGrowthPanel.tsx`     | 1    | 59              |
| `organization/components/SnapshotHistoryDialog.tsx`  | 1    | 237             |

#### Trilha de navegação crua

| Caso                            | Qtd. | Lista                                                                                                                                                                                                        |
| ------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Segmentos sem nome em português | 20   | analytics, audit, brand, catalog, clients, collections, compare, dam, dashboard, docs, event, favorites, inspiration, integrations, jobs, organization, preview, styles, trash, widgets (Breadcrumbs.tsx:70) |
| Rotas com UUID na trilha        | 3    | brand, brand-history, audit-event                                                                                                                                                                            |
| Links para rota inexistente     | 3    | /dashboard, `/clients/<id>`, /audit/event (Breadcrumbs.tsx:79)                                                                                                                                               |

#### Busca rápida: telas do menu ausentes (14 de 34)

| Rotas                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| /audit, /clients, /dam, /dam/collections, /dam/preview, /dam/trash, /dashboard/analytics, /dashboard/widgets, /docs, /integrations, /magicup/favorites, /mockup/compare, /mockup/templates, /organization |

#### Datas fora do pt-BR (14)

| Local                         | Evidência                                                                          |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| MagicUpHistory.tsx:436        | `<CalendarComponent`                                                               |
| MagicUpHistory.tsx:465        | `<CalendarComponent`                                                               |
| AuditFilters.tsx:119          | `<Calendar`                                                                        |
| AuditFilters.tsx:142          | `<Calendar`                                                                        |
| ServiceOrderPdf.ts:138        | `doc.text(`Solicitação: ${val(form.date)}`, col1, y + 14);`                        |
| ServiceOrderPdf.ts:142        | `doc.text(`ENTREGA: ${val(form.deliveryDate)}`, pw - m - 4, y + 14, { align: "rig` |
| ServiceOrderBatchPdf.ts:116   | `o.deliveryDate \|\| "—",`                                                         |
| ServiceOrderBatchPdf.ts:171   | `order.deliveryDate \|\| "—",`                                                     |
| ServiceOrderDashboard.tsx:309 | `{o.clientName} • {o.deliveryDate}`                                                |
| ServiceOrderDashboard.tsx:356 | `{o.clientName} • Entrega: {o.deliveryDate}`                                       |
| ServiceOrderList.tsx:400      | `<CalendarComponent`                                                               |
| ServiceOrderList.tsx:429      | `<CalendarComponent`                                                               |
| ServiceOrderList.tsx:528      | `{order.deliveryDate && <span>Entrega: {order.deliveryDate}</span>}`               |
| EditorRightPanel.tsx:540      | `{new Date(s.timestamp).toLocaleTimeString([], {`                                  |

#### Números fora do pt-BR (61)

| Arquivo                                                | Qtd. | Linhas                         |
| ------------------------------------------------------ | ---- | ------------------------------ |
| `dam/lib/asset-pdf.ts`                                 | 8    | 19, 20, 21, 74, 75, 77, 78, 79 |
| `organization/components/DbHealthPanel.tsx`            | 6    | 30, 36, 38, 39, 179, 201       |
| `dam/components/BrandPreviewCard.tsx`                  | 4    | 105, 106, 208, 221             |
| `organization/components/ReplicationStatusPanel.tsx`   | 3    | 51, 52, 53                     |
| `organization/components/SlowQueriesPanel.tsx`         | 3    | 39, 40, 191                    |
| `dam/components/AssetListView.tsx`                     | 2    | 32, 33                         |
| `dam/components/SizeRangeFilter.tsx`                   | 2    | 35, 37                         |
| `dam/components/QuickPreviewPanel.tsx`                 | 2    | 42, 43                         |
| `dam/pages/BrandGuidelinesPage.tsx`                    | 2    | 204, 204                       |
| `organization/components/SloBaselinePanel.tsx`         | 2    | 60, 199                        |
| `organization/components/IndexBloatPanel.tsx`          | 2    | 31, 32                         |
| `organization/components/UnusedIndexesPanel.tsx`       | 2    | 29, 30                         |
| `organization/components/AiUsagePanel.tsx`             | 2    | 124, 130                       |
| `organization/components/SnapshotHistoryDialog.tsx`    | 2    | 67, 326                        |
| `organization/components/MonthlyGrowthPanel.tsx`       | 2    | 21, 100                        |
| `components/ui/chart.tsx`                              | 1    | 188                            |
| `service-orders/pages/ServiceOrderList.tsx`            | 1    | 529                            |
| `mockup/components/ClientPatternBadge.tsx`             | 1    | 52                             |
| `dam/components/PreviewStage.tsx`                      | 1    | 38                             |
| `dam/components/AssetUploadList.tsx`                   | 1    | 95                             |
| `dam/components/AssetDetailDrawer.tsx`                 | 1    | 74                             |
| `dam/lib/asset-export.ts`                              | 1    | 171                            |
| `organization/components/LastHourOverviewPanel.tsx`    | 1    | 226                            |
| `organization/components/LongRunningTxnsPanel.tsx`     | 1    | 62                             |
| `organization/components/EndpointTelemetryPanel.tsx`   | 1    | 192                            |
| `organization/components/LiveActivityPanel.tsx`        | 1    | 57                             |
| `organization/components/StorageProjectionPanel.tsx`   | 1    | 17                             |
| `organization/components/CacheHitPanel.tsx`            | 1    | 35                             |
| `organization/components/TableBloatPanel.tsx`          | 1    | 170                            |
| `organization/components/MaintenanceDurationPanel.tsx` | 1    | 46                             |
| `organization/lib/format-bytes.ts`                     | 1    | 7                              |
| `dashboard/pages/DashboardAnalyticsPage.tsx`           | 1    | 93                             |

#### Mensagens de erro (63 com texto cru)

| Arquivo                                                  | Qtd. | Linhas                       |
| -------------------------------------------------------- | ---- | ---------------------------- |
| `dam/components/SavedSearchesMenu.tsx`                   | 6    | 120, 137, 198, 214, 230, 259 |
| `hooks/use-mfa.ts`                                       | 3    | 61, 85, 106                  |
| `clients/components/ClientContactsDialog.tsx`            | 3    | 107, 118, 127                |
| `clients/pages/ClientsPage.tsx`                          | 3    | 124, 170, 180                |
| `dam/components/ExportMenu.tsx`                          | 3    | 172, 235, 299                |
| `video/hooks/use-character-profiles.ts`                  | 3    | 151, 162, 176                |
| `pages/Auth.tsx`                                         | 3    | 77, 306, 343                 |
| `audit/components/AuditSavedViewsMenu.tsx`               | 2    | 200, 215                     |
| `audit/components/AuditAlertsManager.tsx`                | 2    | 57, 70                       |
| `service-orders/pages/ServiceOrder.tsx`                  | 2    | 348, 388                     |
| `service-orders/pages/ServiceOrderList.tsx`              | 2    | 155, 250                     |
| `dam/components/LibraryExportMenu.tsx`                   | 2    | 258, 331                     |
| `dam/hooks/use-asset-ocr.ts`                             | 2    | 81, 102                      |
| `dam/pages/DamCollectionsPage.tsx`                       | 2    | 100, 110                     |
| `video/hooks/use-video-generation.ts`                    | 2    | 100, 140                     |
| `organization/components/RetentionSettingsPanel.tsx`     | 2    | 106, 134                     |
| `audit/components/AuditAlertRuleForm.tsx`                | 1    | 119                          |
| `audit/hooks/use-audit-export.ts`                        | 1    | 39                           |
| `service-orders/components/AssetVersionUpdateBanner.tsx` | 1    | 32                           |
| `mockup/components/EditorRightPanel.tsx`                 | 1    | 913                          |
| `mockup/components/MockupRightPanel.tsx`                 | 1    | 631                          |
| `dam/hooks/use-asset-tags.ts`                            | 1    | 47                           |
| `dam/pages/BrandHistoryPage.tsx`                         | 1    | 113                          |
| `video/hooks/use-videos.ts`                              | 1    | 61                           |
| `video/pages/CharacterStudio.tsx`                        | 1    | 152                          |
| `video/pages/VideoCinema.tsx`                            | 1    | 127                          |
| `video/pages/VideoPhotodump.tsx`                         | 1    | 116                          |
| `organization/components/MfaPolicyPanel.tsx`             | 1    | 67                           |
| `organization/components/LongRunningTxnsPanel.tsx`       | 1    | 98                           |
| `organization/components/TableBloatPanel.tsx`            | 1    | 85                           |
| `organization/components/ReplicationStatusPanel.tsx`     | 1    | 93                           |
| `organization/components/MaintenanceDurationPanel.tsx`   | 1    | 115                          |
| `organization/components/VacuumHealthPanel.tsx`          | 1    | 89                           |
| `organization/components/MaintenanceStorageSection.tsx`  | 1    | 84                           |
| `organization/hooks/use-maintenance-data.ts`             | 1    | 85                           |
| `organization/hooks/use-invites.ts`                      | 1    | 87                           |
| `organization/pages/OrganizationPage.tsx`                | 1    | 78                           |

#### Mensagens de erro, outros casos

| Caso                                 | Qtd.              | Evidência                                                                                                                                                                                   |
| ------------------------------------ | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Genéricas "Erro ao X" / "Falha ao X" | 81 em 49 arquivos | textos.py                                                                                                                                                                                   |
| Título só "Erro"                     | 14                | ClientContactsDialog.tsx:107, 118, 127; ClientsPage.tsx:124, 170, 180; SavedSearchesMenu.tsx:214, 230, 259; Auth.tsx:76, 305, 342; MaintenanceFailuresPanel.tsx:65; MaintenancePanel.tsx:61 |
| Tela de falha com error.message      | 2                 | RouteErrorBoundary.tsx:53; ModuleErrorBoundary.tsx:60                                                                                                                                       |
| Nome de variável de ambiente         | 2                 | IntegrationQueueTab.tsx:162; OsWebhookQueueTab.tsx:59                                                                                                                                       |

#### Máscaras e campos

| Campo               | Máscara            | Evidência                    |
| ------------------- | ------------------ | ---------------------------- |
| Telefone na OS      | sim                | ServiceOrder.tsx:263         |
| Telefone do cliente | não                | ClientsPage.tsx:318          |
| Telefone do contato | não                | ClientContactsDialog.tsx:180 |
| CNPJ e CEP          | não existem campos | grep em src = 0              |

#### Microtextos

| Padrão                                  | Contagem              | Evidência                                             |
| --------------------------------------- | --------------------- | ----------------------------------------------------- |
| Reticências "..." x "…"                 | 81 x 70               | textos.py                                             |
| "Ex.:" x "ex.:" x "Ex:"                 | 8 x 7 x 5             | textos.py                                             |
| ⌘ mostrado em qualquer sistema          | 5 atalhos + 2 menções | KeyboardShortcutsDialog.tsx:10-15; AppSidebar.tsx:353 |
| Ano com 2 dígitos                       | 10 usos               | AuditFilters.tsx:115; AuditLogPage.tsx:354            |
| Fonte menor que 16 px em campo a 375 px | 31 campos             | fonte calculada dos campos                            |

## 4. Espaços vazios e quebras

Medidas em px, por tela e largura. A causa de cada linha está na coluna de evidência ou no achado citado.

### Operação

Largura = `scrollWidth` medido; o ideal é igual à janela.

| Tela      | 375                                                                                                                                        | 1366                                                                                                                                                        | 1920                                                   | Conteúdo extremo                                                                                                        | Vazio / 1 item                                                                                      | Tema claro                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| dashboard | 375, sem estouro; altura 3650, recentes em y=1339                                                                                          | 1366; 2 de 8 células vazias nos recentes — `src/pages/Dashboard.tsx:189`; atalhos 127 × 114px — `src/features/dashboard/components/DashboardWidgets.tsx:79` | 552px vazios à direita — `src/pages/Dashboard.tsx:216` | 6 nomes cortados sem title — `src/components/ProjectCard.tsx:104`; "999999999" com olho — `src/pages/Dashboard.tsx:172` | todos os widgets ocultos: ~650px vazios                                                             | subtexto 2,10:1 — `src/features/dashboard/components/StatCard.tsx:42`                             |
| widgets   | **509** (+134), interruptores fora da tela — `src/components/AppLayout.tsx:129`                                                            | 1366, ok                                                                                                                                                    | 392px vazios embaixo (tela curta, sem quebra)          | não se aplica (5 itens fixos)                                                                                           | não se aplica                                                                                       | não verificado                                                                                    |
| analytics | 375, sem estouro                                                                                                                           | 1366, ok                                                                                                                                                    | 137px sob o cartão                                     | sem quebra registrada                                                                                                   | 1 dia: 1 barra ocupa toda a largura — `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:158` | ok; no escuro o tooltip tem 1,1:1 — `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:152` |
| os-form   | **830** (+455), barra lateral de 240px — `src/hooks/use-mobile.tsx:11`, `src/features/service-orders/components/ServiceOrderTopBar.tsx:87` | 2 de 6 células vazias (~527px) — `src/features/service-orders/pages/ServiceOrder.tsx:516`; 1 de 4 (391px) — `:746`                                          | mesmas células, maiores                                | sem quebra registrada                                                                                                   | é o estado inicial; ok                                                                              | ok; no escuro o ícone de data some — `src/index.css:8`                                            |
| os-edit   | **974** (+599), mesmas causas                                                                                                              | mesmas células da OS nova                                                                                                                                   | idem                                                   | sem quebra registrada                                                                                                   | OS não carregada abre em branco — `src/features/service-orders/pages/ServiceOrder.tsx:66`           | ok                                                                                                |
| os-list   | **545** (+170) — `src/features/service-orders/pages/ServiceOrderList.tsx:342`; cabeçalho fixo de 307px                                     | 4 linhas inteiras; cards deslocados 51px do título — `:454`                                                                                                 | cards deslocados 328px                                 | linha de 93 para 124px, ícone esmagado — `:508`                                                                         | 832px em janela de 768 — `:301`                                                                     | prazo 2,38:1 — `:523`; selo Em Produção 2,30:1 — `src/index.css:154`                              |
| os-dash   | 375, sem estouro; atrasadas em y=1781                                                                                                      | **390px vazios** em Evolução Mensal — `src/features/service-orders/pages/ServiceOrderDashboard.tsx:229`; legenda 7px fora do card                           | vazio também presente (~450px)                         | 3 de 240 entregas visíveis — `:295`; 14 nomes cortados — `:305`                                                         | 840px em 768 — `:90`                                                                                | atraso 3,74:1 — `:355`                                                                            |
| clients   | **627** (+252) — `src/features/clients/pages/ClientsPage.tsx:250`                                                                          | **1560** (+194), botões 243px além do card                                                                                                                  | Editar cortado e Excluir fora do card                  | 28.146px de altura com 300 clientes — `:239`; nomes em 6 linhas — `:240`                                                | 1 linha de texto e ~500px vazios — `:236`                                                           | sem quebra                                                                                        |
| catalog   | 375, mas 0px de margem — `src/features/catalog/pages/CatalogPage.tsx:149`; busca em y=1036                                                 | 3 de 24 produtos visíveis                                                                                                                                   | coluna limitada a max-w-5xl                            | 12 nomes cortados sem title — `src/features/catalog/components/CatalogProductGrid.tsx:96`                               | mensagem de cadastro vazio também na busca — `:53`                                                  | ok                                                                                                |
| settings  | **831** (+456), barra lateral de 240px — `src/hooks/use-mobile.tsx:11`                                                                     | 1366; 448 de 1090px são diagnóstico                                                                                                                         | coluna central com cabeçalho à esquerda                | não se aplica                                                                                                           | não verificado                                                                                      | ok                                                                                                |

### Mockup, páginas do cliente e acesso

Medidas em px na captura escura e em testes no navegador. E/D = sobra lateral dentro da área principal; fundo = faixa vazia até o fim da janela.

| Tela             | 375                                                                          | 1366                                                                                              | 1920                                                                       | Conteúdo extremo                                            | Vazio / 1 item                                                  | Tema claro                                 | Evidência                                                                                                                                                   |
| ---------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| mockup-new       | quebra: página com 814 de largura e menu de 240 aberto                       | 64 de rolagem extra (832/768); E16/D16                                                            | 64 extra (1144/1080)                                                       | 12 nomes cortados em até 311                                | vazio: fundo 381, sem botão; 1 item: 1 cartão de 210, fundo 309 | selo PERS 1,98:1                           | src/hooks/use-mobile.tsx:11; src/features/mockup/pages/MockupNew.tsx:90; src/features/mockup/components/MockupProductStep.tsx:94                            |
| mockup-drafts    | 2 colunas de 155; 1o rascunho em y 610; ações cortadas                       | ações passam 85 da borda; 1o rascunho em y 322; faixa morta de 36 por cartão                      | ok nas ações (1019 de 1072); cartões de número meio vazios (138 de altura) | 15 cortes, até 354; página 5864                             | vazio: fundo 408, sem botão nem moldura; 1 item: fundo 198      | igual ao escuro                            | src/features/mockup/pages/MockupDrafts.tsx:156, 193, 93, 145                                                                                                |
| mockup-templates | 1 coluna ok; faixa morta de 36 por cartão                                    | 5o cartão sozinho na linha; E20/D24                                                               | fundo 58                                                                   | 15 cortes, até 354                                          | vazio: fundo 169, sem botão; 1 item: fundo 185                  | produto em 10 px a 2,85:1                  | src/features/mockup/pages/MockupTemplates.tsx:167, 113, 159                                                                                                 |
| mockup-history   | página 4317 com 14 itens; ok sem quebra                                      | E20/D24; ok                                                                                       | ok                                                                         | cartão sobe de 232 para 262 com produto em 3 linhas         | vazio: fundo 292, com botão; 1 item: fundo 327                  | produto em 10 px a 2,85:1                  | src/features/mockup/pages/MockupHistory.tsx:117                                                                                                             |
| mockup-compare   | com 2 versões: página 423 (48 para fora)                                     | sem seleção: fundo 351; com 1 versão: caixa vazia 527x560                                         | sobra 264 a mais de cada lado; fundo 663                                   | sem corte na tela inicial                                   | vazio: 2 blocos de 284 e 236 empilhados                         | igual ao escuro                            | src/components/AppLayout.tsx:129; src/features/mockup/pages/MockupCompare.tsx:160, 194, 219                                                                 |
| mockup-editor    | quebra: página com 1282 de largura, menu de 240 aberto, 1187 vazios no fundo | 62 para fora: PNG HD e painel cortados; painel de 1557 sem rolagem; faixa de vistas cortada em 64 | painel sem rolagem; 64 extra; toast sobre o painel                         | igual ao normal (nome não vem do rascunho)                  | vazio: igual, com 'Salvo na nuvem'                              | Sugerir e Limpar Fundo invisíveis (1,05:1) | src/components/AppLayout.tsx:152; src/features/mockup/components/EditorRightPanel.tsx:200, 362; src/features/mockup/pages/MockupEditor.tsx:547              |
| approve          | moldura 293x420 com 2 faixas de 63                                           | decisão abaixo da dobra (950/768); E299/D299                                                      | fundo 102; E576/D576                                                       | título em 2 linhas (1366) e 4 (375), sem quebra             | sem mockup: 'Já respondido' sem explicação, fundo 274           | Aprovar 3,77:1                             | src/features/mockup/pages/ClientApprovalPage.tsx:334, 424                                                                                                   |
| brandpublic      | nome cortado em 105; título em 2 linhas                                      | 1 regra cortada em 18                                                                             | fundo 122                                                                  | nome cortado em 766 (1366) e 1159 (375); título em 3 linhas | vazio: título e texto iguais ('Manual indisponível'), fundo 298 | selos 2,85:1                               | src/features/dam/components/BrandPreviewCard.tsx:60; src/features/dam/components/RuleChips.tsx:65; src/features/dam/pages/BrandSharePublicPage.tsx:152, 127 |
| auth             | 830 em janela de 812                                                         | 34 de rolagem (802/768)                                                                           | E40/D256; sem quebra                                                       | não se aplica                                               | não se aplica                                                   | DESIGN SUITE 2,73:1                        | src/pages/Auth.tsx:148; src/components/AuthLeftPanel.tsx:53                                                                                                 |
| reset            | fundo 276; ok                                                                | fundo 254; conteúdo centralizado                                                                  | fundo 410; ok                                                              | não se aplica                                               | não se aplica                                                   | ok                                         | src/pages/ResetPassword.tsx:61                                                                                                                              |
| notfound         | logotipo sobre o 0 e o 4; rota longa quebra em 3 linhas, sem corte           | logotipo sobre o número                                                                           | logotipo sobre o número; fundo 359                                         | rota longa ok (346 de 375)                                  | não se aplica                                                   | rota 2,38:1                                | src/pages/NotFound.tsx:38, 61                                                                                                                               |

### Magic Up e Video Studio

| Tela              | 375                                                                                                | 1366                                                                                 | 1920                                            | Conteúdo extremo                                            | Vazio / 1 item                                        | Tema claro                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------- |
| mu-generate       | main 413 px; painel 288 + prompt ~80 px; botões sobre o painel (`MagicUpGenerate.tsx:147`, `:192`) | campanha com 24 px visíveis; +64 px de rolagem dupla (`:139`)                        | +64 px                                          | 15+ nomes cortados sem title (`MagicUpResultsGrid.tsx:120`) | vazio com botão: bom                                  | 96 textos < 4,5:1; estilo ativo 2,18                           |
| mu-prompts        | 298 px para o lado; main 1.558 px                                                                  | 432 px para o lado (`MagicUpPrompts.tsx:275`); 422 px ao lado do formulário (`:188`) | 0; 976 px ao lado do formulário                 | página 6.522 px                                             | rola 282 com 1 item, 200 vazio                        | 107 textos; categoria 2,57                                     |
| mu-history        | 1ª imagem y=754; busca 135 px; detalhe deixa 95 px (`MagicUpHistoryDetail.tsx:24`)                 | 1ª imagem y=500 (`MagicUpHistory.tsx:250`); +64 px                                   | +64 px; 1ª imagem y=500                         | 28.475 px (1366), 42.044 px (375)                           | 365 px mortos; 1 item: metade da linha vazia (`:245`) | 77 textos; data 2,38, estilo 2,42                              |
| mu-favorites      | detalhe embaixo da grade                                                                           | detalhe deixa 846 px pretos e 15 px de grade (`MagicUpFavorites.tsx:166`)            | +64 px                                          | 9.503 px (1366), 14.015 px (375)                            | 365 px; 1 item: 662 px à direita                      | 31 textos                                                      |
| mu-styles         | correto                                                                                            | 422 px ao lado do formulário (`MagicUpStyles.tsx:121`)                               | 976 px ao lado; 108 px embaixo                  | sem quebra                                                  | texto sem botão                                       | 1 texto                                                        |
| mu-jobs           | lista em y=478 de 812                                                                              | +64 px                                                                               | +64 px                                          | 7.279 px (1366), 8.483 px (375)                             | 197 px; 1 item: 444 px embaixo                        | 28 textos; Na fila 1,99, Concluído 2,31 (`MagicUpJobs.tsx:36`) |
| video-new         | main 410 px; passo 2: painel 380 px e prévia 4 px (`VideoNew.tsx:453`)                             | Pré-visualizar y=1960 (`:634`); Gerar Vídeo y=696 a 736 (`:680`)                     | +64 px                                          | nomes cortados 15 a 65 px (`:404`)                          | 417 px; 1 item: 309 px                                | selos 1,25 e 1,27 (`:289`)                                     |
| video-moodboard   | título em 2 linhas; quadros de 47 px (`VideoMoodboard.tsx:351`)                                    | +64 px                                                                               | margens de 328 px por lado                      | palavras quebram bem                                        | só botão apagado (`:153`)                             | 1 texto                                                        |
| video-photodump   | passo 2: painel 360, resultado 100 px (`VideoPhotodump.tsx:257`); Gerar cortado (`:134`)           | cena em 128 de 232 px (`:363`)                                                       | +64 px                                          | descrição cortada 27 a 77 px (`:317`)                       | 397 px; 1 item: 346 px                                | 1 texto                                                        |
| video-cinema      | palco 189 px, prévia 189x106, 329 px pretos em cima e embaixo (`VideoCinema.tsx:277`)              | 139 + 139 px pretos                                                                  | 264 + 264 px pretos, 222 por lado (`:184`)      | 6 nomes cortados                                            | sem produto mostra o nome do preset: bom              | 6 textos; valores 2,85 (`:369`)                                |
| video-inspiration | correto                                                                                            | busca 152 px (`VideoInspiration.tsx:241`)                                            | 250 px embaixo                                  | dados fixos                                                 | sem botão de limpar (`:318`)                          | 55 textos; Curadoria 1,41 (`:293`)                             |
| video-characters  | main 620 px, menu fixo aberto, lista cortada (`CharacterStudio.tsx:214`)                           | ~70% da tela vazia (`:422`)                                                          | 342 px embaixo                                  | sem quebra                                                  | 1 item: 186 px; 1 personagens (`:205`)                | 12 textos                                                      |
| video-history     | correto                                                                                            | sem quebra                                                                           | 552 px vazios à direita (`VideoHistory.tsx:59`) | 5.018 px (1366), 22.313 px (375)                            | 162 px; 1 item: 170 px                                | 12 textos                                                      |

Rolagem dupla: 64 px em 1366 e 1920 e 136 px em 375 nas 11 telas com `h-screen` (`MagicUpGenerate.tsx:139`, `MagicUpHistory.tsx:207`, `MagicUpFavorites.tsx:36`, `MagicUpStyles.tsx:106`, `MagicUpJobs.tsx:95`, `VideoNew.tsx:227`, `VideoMoodboard.tsx:143`, `VideoPhotodump.tsx:123`, `VideoCinema.tsx:132`, `VideoInspiration.tsx:223`, `CharacterStudio.tsx:194`).

Cartões invisíveis: com 300 imagens, 1,5 s depois de abrir, a opacidade dos cartões 50, 100 e 250 é 0,001 (`MagicUpHistory.tsx:514`).

### Biblioteca, marca, administração e casco

Medidas em px. "lado" = quanto a página rola na horizontal. "sobra" = vazio depois do conteúdo. Conteúdo extremo e claro medidos a 1366x768; vazio e 1 item a 1366x768.

| Tela                                            | 375                                                   | 1366                                                        | 1920                                              | Conteúdo extremo                    | Vazio / 1 item                              | Tema claro                | Evidência                                                       |
| ----------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------- | ----------------------------------- | ------------------------------------------- | ------------------------- | --------------------------------------------------------------- |
| Biblioteca (/dam)                               | lado 1497; título em 2 linhas, barra de 240 px aberta | lado 506; Novo asset fora da tela                           | lado 0; sem quebra; título em 2 linhas            | lado 506; 13 nomes cortados         | cartão de 122 px sem ação; 1 item: lado 506 | igual ao escuro, lado 506 | `src/features/dam/components/DamLibraryHeader.tsx:81`           |
| Coleções (/dam/collections)                     | lado 0; 12 nomes cortados                             | lado 0; 4 nomes cortados                                    | lado 0; sobra 413 embaixo                         | 7 nomes cortados                    | mensagem sem botão                          | igual, 4 cortes           | `src/features/dam/pages/DamCollectionsPage.tsx:308`             |
| Lixeira (/dam/trash)                            | lado 730; barra de 240 px aberta                      | lado 0; sobra 398; etiqueta em 2 linhas                     | lado 0; sobra 730                                 | caixa sobre a etiqueta em 24 de 24  | "A lixeira está vazia"                      | igual                     | `src/features/dam/pages/DamTrashPage.tsx:175`                   |
| Preview (/dam/preview)                          | lado 2625; filtros de 288 px                          | lado 1634; imagem começa em x=1314; altura 922              | lado 1080; rola 1080; altura 1144                 | lado 3570                           | fica sem imagem e sem ação                  | igual, lado 1634          | `src/features/dam/pages/DamPreviewPage.tsx:350`                 |
| Guia da marca (/clients/:id/brand)              | lado 756; 5 botões espremem o título                  | lado 0; título em 2 linhas (125 px); sobra 139 de cada lado | lado 0; sobra 416 de cada lado                    | 2507 de altura                      | formulário em branco com Salvar ligado      | igual                     | `src/features/dam/pages/BrandGuidelinesPage.tsx:515`            |
| Histórico da marca (/clients/:id/brand/history) | lado 31; ícone encolhe para 6 px                      | lado 0; sobra 157 embaixo                                   | lado 0; sobra 469 embaixo                         | título longo em 2 linhas            | caixa de 461 px em branco, sem mensagem     | igual                     | `src/features/dam/pages/BrandHistoryPage.tsx:151`               |
| Organização (/organization)                     | lado 90; só a tela de falha foi medida                | lado 0; Membros em 5449 de 6031 (modo de erro)              | lado 0; altura 6240 antes da falha                | 8859 de altura a 375                | tela de falha                               | tela de falha             | `src/components/ModuleErrorBoundary.tsx:60`                     |
| Integrações (/integrations)                     | lado 613; tabela de 988                               | lado 0; 1ª linha em 499; linhas de 73 a 89                  | lado 0; 8 linhas visíveis; sobra 172 de cada lado | 2 linhas visíveis de 200 (117 cada) | 1ª linha em 499                             | igual, 3 linhas           | `src/features/integrations/components/OsWebhookQueueTab.tsx:68` |
| Auditoria (/audit)                              | lado 629; filtros de 12 px; tabela de 1004            | lado 0; 1ª linha em 429; 4 visíveis                         | lado 0; 1ª linha em 373; 9 visíveis               | 1ª linha em 485; 3 visíveis         | vazio com sugestão de limpar filtro         | igual, 4 linhas           | `src/features/audit/components/AuditFilters.tsx:89`             |
| Evento (/audit/event/:id)                       | lado 0; título em 3 linhas (96)                       | lado 0; altura 1028                                         | lado 0; cabe em 1080                              | 3 cortes a 375                      | frase repetida 2 vezes                      | igual                     | `src/features/audit/pages/AuditEventDetailPage.tsx:160`         |
| Documentação (/docs)                            | lado 720; tabela corrida; largura 1095                | lado 0; 2 rolagens (832 em 768); sobra 139                  | lado 0; 2 rolagens (1144 em 1080); sobra 416      | não muda                            | não se aplica                               | igual                     | `src/pages/ArchitectureDocs.tsx:12`                             |

Partes comuns:

| Parte                                | Medida                                             | Quebra ou vazio                                   | Evidência                                                  |
| ------------------------------------ | -------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| Barra aberta a 1366x650 / 768 / 1080 | menu com 98 / 216 / 528 px para 758 px de conteúdo | 1 / 4 / 12 de 17 itens inteiros                   | `src/components/AppSidebar.tsx:250`                        |
| Barra recolhida                      | 64 px                                              | 4 módulos sem resposta; volta a 240 ao recarregar | `src/components/AppSidebar.tsx:165`                        |
| Gaveta no celular                    | 240 px, botão 40x40                                | sino, Sair e módulo fecham a gaveta               | `src/components/AppLayout.tsx:121`                         |
| Sino                                 | botão 72x40, ícone 24, contador em x=64            | 24 px entre ícone e contador                      | `src/components/NotificationPanel.tsx:241`                 |
| Faixa sem internet                   | 1366x28 no topo                                    | cobre o logo e o caminho                          | `src/components/OnlineIndicator.tsx:20`                    |
| Boas-vindas + tour                   | 2 janelas abertas juntas                           | balão cobre o título; 3 de 3 descrições cortadas  | `src/components/OnboardingDialog.tsx:48`                   |
| Detalhe do arquivo                   | 576x768 com 1074 de conteúdo                       | estrela invade 8x5 px do X                        | `src/features/dam/components/AssetDetailDrawer.tsx:89`     |
| Painel de alertas da auditoria       | 448x768                                            | 331 px de sobra com 2 regras; só o botão com 0    | `src/features/audit/components/AuditAlertsManager.tsx:159` |

## 5. Na cadeira do usuário

Quatro perguntas por passo: sabe o que fazer, enxerga onde clicar, entende o controle, vê que deu certo. São avaliação do auditor sobre capturas e testes, não teste com usuários.

### Percurso: operação

#### Designer abre uma OS

| Passo                          | Sabe o que fazer? | Enxerga onde clicar? | Entende o controle? | Vê que deu certo? | Causa visual do não                                   |
| ------------------------------ | ----------------- | -------------------- | ------------------- | ----------------- | ----------------------------------------------------- |
| 1. Abrir Nova OS               | sim               | sim                  | sim                 | sim               | —                                                     |
| 2. Escolher produto no seletor | sim               | sim                  | sim                 | **não**           | Esc fecha o seletor e também sai da OS O1             |
| 3. Preencher datas             | sim               | **não**              | sim                 | sim               | ícone de calendário preto sobre preto no escuro O99   |
| 4. Enviar arte                 | sim               | sim                  | **não**             | sim               | "DAM" sem tradução; área não aceita teclado O88       |
| 5. Salvar                      | sim               | **não**              | **não**             | sim               | Salvar em contorno, Download cheio O89                |
| 6. Corrigir erro ao salvar     | **não**           | **não**              | sim                 | **não**           | campos com erro até 1033px acima da tela, em 11px O67 |
| 7. Sair para outra tela        | **não**           | sim                  | sim                 | **não**           | nenhum aviso de alteração não salva O2                |

#### Designer procura cliente e produto

| Passo                        | Sabe o que fazer? | Enxerga onde clicar? | Entende o controle? | Vê que deu certo? | Causa visual do não                                    |
| ---------------------------- | ----------------- | -------------------- | ------------------- | ----------------- | ------------------------------------------------------ |
| 1. Buscar cliente            | sim               | sim                  | sim                 | **não**           | sem resultado diz "Nenhum cliente cadastrado." O60     |
| 2. Abrir Marca               | sim               | sim                  | **não**             | **não**           | botão "Brand"; ao voltar a busca sumiu O10             |
| 3. Editar ou excluir cliente | sim               | **não**              | sim                 | **não**           | botões fora do card, sob o vizinho ou fora da tela O12 |
| 4. Buscar produto            | sim               | **não**              | sim                 | sim               | busca em y=552, abaixo dos gráficos O45                |
| 5. Editar produto            | sim               | **não**              | sim                 | sim               | ações com opacidade 0 fora do mouse O81                |

#### Produção consulta e muda a situação

| Passo                             | Sabe o que fazer? | Enxerga onde clicar? | Entende o controle? | Vê que deu certo? | Causa visual do não                                 |
| --------------------------------- | ----------------- | -------------------- | ------------------- | ----------------- | --------------------------------------------------- |
| 1. Achar a OS na lista            | sim               | sim                  | sim                 | sim               | —                                                   |
| 2. Ver prazo e atraso             | **não**           | **não**              | **não**             | —                 | prazo em 10px a 2,64:1, sem marca de atraso O31 O32 |
| 3. Filtrar por Pronta ou Entregue | sim               | **não**              | —                   | —                 | não há filtro O39                                   |
| 4. Abrir "..." e mudar            | sim               | sim                  | **não**             | **não**           | item sem verbo; aviso sai antes da resposta O92 O65 |
| 5. Mudar dentro da OS             | sim               | sim                  | **não**             | **não**           | seletor cinza; não grava nem avisa O66              |
| 6. Voltar à lista                 | sim               | sim                  | sim                 | sim               | — (filtro e rolagem preservados pelo botão voltar)  |

#### Produção vê atrasadas

| Passo                      | Sabe o que fazer? | Enxerga onde clicar? | Entende o controle? | Vê que deu certo? | Causa visual do não                 |
| -------------------------- | ----------------- | -------------------- | ------------------- | ----------------- | ----------------------------------- |
| 1. Abrir o painel          | sim               | **não**              | sim                 | sim               | bloco em y=898, fora da 1ª tela O36 |
| 2. Clicar em "Em Produção" | sim               | sim                  | sim                 | **não**           | abre a lista sem filtro O11         |
| 3. Ver todas as atrasadas  | **não**           | **não**              | —                   | —                 | mostra 5 e não há link O37          |

#### Dono acompanha

| Passo                         | Sabe o que fazer? | Enxerga onde clicar? | Entende o controle? | Vê que deu certo? | Causa visual do não                                    |
| ----------------------------- | ----------------- | -------------------- | ------------------- | ----------------- | ------------------------------------------------------ |
| 1. Ler indicadores            | sim               | sim                  | **não**             | sim               | total histórico em destaque, abertas em 10px O42       |
| 2. Ir do indicador para as OS | sim               | **não**              | —                   | —                 | cards sem link O43                                     |
| 3. Ler o mapa de calor        | **não**           | —                    | **não**             | —                 | sem dia visível, rótulos em 9px O73                    |
| 4. Consultar custo de IA      | sim               | sim                  | **não**             | sim               | cost_estimate, in/out; tooltip 1,1:1 no escuro O72 O69 |
| 5. Voltar pelo breadcrumb     | sim               | sim                  | **não**             | **não**           | "dashboard" abre 404 O6                                |
| 6. Ocultar widgets            | sim               | sim                  | sim                 | **não**           | com tudo oculto o dashboard fica em branco O63         |
| 7. Trocar tema                | sim               | sim                  | **não**             | sim               | ícone sem estado escrito O115                          |

### Percurso: mockup, cliente e acesso

| Tarefa              | Passo               | Sabe o que fazer? | Enxerga onde clicar? | Entende o controle? | Vê que deu certo? | Causa visual do não (evidência)                                                                                                                                                                                                                             |
| ------------------- | ------------------- | ----------------- | -------------------- | ------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mockup novo         | Etapa Produto       | sim               | não                  | não                 | sim               | PNG HD ciano, ativo e sem efeito, é o elemento mais forte (src/features/mockup/components/MockupTopBar.tsx:141); etapas 2 e 3 bloqueadas sem aparência de bloqueio (src/features/mockup/components/MockupTopBar.tsx:56)                                     |
| Mockup novo         | Etapa Área          | não               | não                  | não                 | sim               | áreas reais do produto começam em y 913 na janela de 768 (src/features/mockup/components/MockupAreaStep.tsx:154); valor 'rectangle' (src/features/mockup/components/MockupAreaStep.tsx:180)                                                                 |
| Mockup novo         | Etapa Canvas        | sim               | não                  | não                 | sim               | instrução de 8 e 10 px sobre a foto (src/features/mockup/components/MockupCanvas.tsx:401); 4 botões cheios em 3 cores (src/features/mockup/components/MockupRightPanel.tsx:549); 6 modos em inglês (src/features/mockup/components/EditorRightPanel.tsx:52) |
| 4 vistas            | Trocar vista        | sim               | sim                  | não                 | sim               | dois seletores iguais (src/features/mockup/components/EditorViewThumbnails.tsx:27 e src/features/mockup/pages/MockupEditor.tsx:878)                                                                                                                         |
| 4 vistas            | Ajustar no painel   | sim               | não                  | não                 | sim               | painel não rola: Posição, Aprovação e Exportação ficam fora da janela (src/features/mockup/components/EditorRightPanel.tsx:200)                                                                                                                             |
| 4 vistas            | Exportar arte final | sim               | não                  | não                 | não               | PNG HD cortado em 1366 (62 px); dois botões 'Arte Final' com funções diferentes (src/features/mockup/components/EditorRightPanel.tsx:884 e src/features/mockup/components/EditorTopBar.tsx:149)                                                             |
| 4 vistas            | Salvar              | sim               | sim                  | sim                 | não               | 'Salvo na nuvem' também aparece quando a gravação falha (src/features/mockup/components/EditorTopBar.tsx:79)                                                                                                                                                |
| Continuar rascunho  | Achar o cartão      | sim               | sim                  | não                 | sim               | nome cortado antes do cliente em 14 de 14 cartões (src/features/mockup/pages/MockupDrafts.tsx:183)                                                                                                                                                          |
| Continuar rascunho  | Editar              | não               | não                  | sim                 | sim               | ações com opacidade 0 sem mouse (src/features/mockup/pages/MockupDrafts.tsx:193)                                                                                                                                                                            |
| Continuar rascunho  | Excluir             | sim               | não                  | não                 | sim               | botão fora do cartão em 1366 (src/features/mockup/pages/MockupDrafts.tsx:193); janela sem o nome e botão ciano (src/features/mockup/pages/MockupDrafts.tsx:234); Esc sai da tela (src/components/Breadcrumbs.tsx:44)                                        |
| Pedir aprovação     | Abrir a janela      | não               | sim                  | não                 | sim               | rótulo APROVAR CLIENTE (src/features/mockup/components/EditorTopBar.tsx:135)                                                                                                                                                                                |
| Pedir aprovação     | Gerar e copiar link | sim               | sim                  | sim                 | sim               | —                                                                                                                                                                                                                                                           |
| Achar mockup antigo | Buscar              | sim               | sim                  | sim                 | não               | busca some ao voltar ou recarregar (src/features/mockup/pages/MockupHistory.tsx:12)                                                                                                                                                                         |
| Comparar            | Escolher A e B      | sim               | sim                  | sim                 | não               | caixa vazia de 527x560 px após a primeira escolha (src/features/mockup/pages/MockupCompare.tsx:219)                                                                                                                                                         |
| Comparar            | Ler diferenças      | sim               | sim                  | não                 | sim               | 'flat', '—%' e escala crua (src/features/mockup/pages/MockupCompare.tsx:57)                                                                                                                                                                                 |
| Reusar modelo       | Usar                | sim               | sim                  | sim                 | sim               | —                                                                                                                                                                                                                                                           |
| Aprovar (celular)   | Conferir a arte     | sim               | sim                  | não                 | sim               | moldura 293x420 desloca a logo (src/features/mockup/pages/ClientApprovalPage.tsx:334); zoom só na logo (src/features/mockup/pages/ClientApprovalPage.tsx:359)                                                                                               |
| Aprovar (celular)   | Decidir             | sim               | não                  | sim                 | sim               | Rejeitar acima de Aprovar, fora da primeira dobra: y 905 e 953 (src/features/mockup/pages/ClientApprovalPage.tsx:409); sem confirmação (src/features/mockup/pages/ClientApprovalPage.tsx:425)                                                               |
| Manual da marca     | Ler                 | sim               | sim                  | não                 | sim               | nome cortado (src/features/dam/components/BrandPreviewCard.tsx:60); selos AAA e FAIL (src/features/dam/components/BrandPreviewCard.tsx:204)                                                                                                                 |
| Entrar              | Preencher e enviar  | sim               | sim                  | sim                 | não               | erro em inglês que some (src/pages/Auth.tsx:77)                                                                                                                                                                                                             |
| Recuperar senha     | Pedir link          | sim               | sim                  | sim                 | não               | volta ao login só com aviso (src/pages/Auth.tsx:64)                                                                                                                                                                                                         |
| Recuperar senha     | Criar senha         | não               | sim                  | sim                 | não               | regra de 10 caracteres só após erro (src/pages/ResetPassword.tsx:94)                                                                                                                                                                                        |

### Percurso: Magic Up e Video Studio

1 = sabe o que fazer; 2 = enxerga onde clicar; 3 = entende o controle; 4 = vê que deu certo.

| Passo                          | 1   | 2   | 3   | 4   | Causa visual de cada não                                                                                                      | Achado             |
| ------------------------------ | --- | --- | --- | --- | ----------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Gerar Imagem: abrir            | sim | sim | não | sim | 3: Gerar apagado sem dizer o que falta (`MagicUpGenerate.tsx:219`)                                                            | I40                |
| Gerar Imagem: escolher produto | sim | sim | não | não | 3: nome 10 px e SKU 9 px cortados (`MagicUpProductPickerModal.tsx:103`); 4: o texto digitado some (`MagicUpGenerate.tsx:345`) | I6, I85, I87, I37  |
| Gerar Imagem: usar a campanha  | não | não | sim | sim | 1 e 2: área com 24 px de altura para 1.245 px (`MagicUpLeftPanel.tsx:185`)                                                    | I35                |
| Gerar Imagem: Gerar            | sim | sim | não | sim | 3: botões sobre o texto do prompt (`:192`)                                                                                    | I36                |
| Fila: conferir                 | sim | sim | sim | não | 4: concluída não abre nem baixa; em espera não tem hora (`MagicUpJobs.tsx:181`, `:199`)                                       | I95, I96           |
| Prompts: achar                 | sim | não | sim | sim | 2: categorias empurram 432 px para fora (`MagicUpPrompts.tsx:275`, causa em `AppLayout.tsx:152`)                              | I1                 |
| Prompts: editar                | não | sim | sim | não | 1 e 4: formulário abre em y=-1072 (`:110`)                                                                                    | I63                |
| Histórico: achar               | não | sim | não | sim | 1: primeira imagem em y=500 (`MagicUpHistory.tsx:250`); 3: data do filtro volta um dia (`:57`)                                | I57, I59           |
| Histórico: baixar              | sim | não | não | não | 2: ação só com mouse (`:520`); 3: ícones sem nome (`:536`); 4: download sem aviso                                             | I17, I77, I98      |
| Histórico: excluir             | sim | não | não | não | 3: sem confirmação (`:553`); 4: 0 avisos                                                                                      | I18, I19           |
| Favoritos: abrir detalhe       | sim | sim | sim | não | 4: detalhe entra embaixo e a grade cai para 15 px (`MagicUpFavorites.tsx:168`)                                                | I55                |
| Estilos: criar                 | sim | sim | não | sim | 3: campo Slug (`MagicUpStyles.tsx:143`)                                                                                       | I66                |
| Novo Vídeo 1: produto          | sim | sim | não | sim | 3: passos 2 e 3 não reagem (`VideoNew.tsx:239`)                                                                               | I33                |
| Novo Vídeo 2: configurar       | sim | não | não | sim | 2: Pré-visualizar em y=1960 (`:634`); 3: 9:16 desenhado 340x480 (`:643`)                                                      | I29, I27           |
| Novo Vídeo 3: gerar            | sim | sim | não | não | 3: 9:16 vira quadrado 400x401 (`:683`), premium e prompt em inglês; 4: sem caminho para o vídeo pronto                        | I27, I28, I34, I41 |
| Inspiração: filtrar            | sim | não | não | sim | 2: busca com 152 px (`VideoInspiration.tsx:242`); 3: ordenação ativa a 1,41:1 no claro (`:293`)                               | I90, I14           |
| Moodboard: aplicar             | não | sim | não | não | 1: botão apagado sem motivo (`VideoMoodboard.tsx:153`); 3: 5º cenário ignorado (`:123`); 4: Editar volta zerado (`:86`)       | I40, I50, I31      |
| Cinema: ajustar                | sim | sim | não | não | 3: rótulos em inglês; 4: Letterbox não muda a imagem (`VideoCinema.tsx:180`)                                                  | I43, I47           |
| Photodump: gerar               | sim | não | não | sim | 2: dois botões principais (`VideoPhotodump.tsx:145`, `:337`); 3: cenas ou variações, local ou IA                              | I51, I53           |
| Photodump: avaliar             | sim | não | sim | sim | 2: imagem em 55% do cartão (`:363`), Baixar só com mouse (`:365`)                                                             | I52, I17           |
| Personagens: abrir             | não | sim | sim | sim | 1: com 6 personagens a tela pede para criar o primeiro (`CharacterStudio.tsx:435`)                                            | I74                |
| Personagens: excluir           | sim | sim | não | sim | 3: apaga no primeiro clique (`:359`)                                                                                          | I18                |
| Histórico de Vídeos: ver       | sim | não | não | não | 2 e 4: cartão com mãozinha não abre (`VideoHistory.tsx:161`); 3: rosca sem legenda (`:97`)                                    | I71, I70           |

### Percurso: biblioteca, marca e administração

| Passo                               | Sabe o que fazer? | Enxerga onde clicar? | Entende o controle? | Vê que deu certo? | Causa visual do não                                                       | Evidência                                                       |
| ----------------------------------- | ----------------- | -------------------- | ------------------- | ----------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Achar Biblioteca no menu (1366x768) | sim               | não                  | sim                 | não               | 4 de 17 itens visíveis; o módulo aceso é o Dashboard                      | `src/components/AppSidebar.tsx:250`                             |
| Achar Biblioteca pelo Ctrl+K        | sim               | não                  | sim                 | não               | texto de aviso com contraste 2,16 e resposta "Nenhum resultado"           | `src/components/CommandPalette.tsx:35`                          |
| Filtrar por tipo na Biblioteca      | sim               | sim                  | não                 | sim               | filtro diz Artes, cartão diz Art; botão de tamanho já nasce ciano         | `src/features/dam/components/AssetCard.tsx:42`                  |
| Enviar arquivo                      | sim               | não                  | não                 | sim               | Novo asset fora da tela; faltam os tipos Logo e Documento                 | `src/features/dam/components/AssetUploadDialog.tsx:317`         |
| Abrir o arquivo                     | sim               | sim                  | sim                 | sim               |                                                                           | `src/features/dam/components/AssetCard.tsx:28`                  |
| Baixar o arquivo                    | sim               | não                  | sim                 | sim               | Baixar em y=926, 7 ações com o mesmo peso                                 | `src/features/dam/components/AssetDetailDrawer.tsx:248`         |
| Fechar o detalhe com Esc            | sim               | sim                  | não                 | não               | fecha e troca de tela                                                     | `src/components/Breadcrumbs.tsx:36`                             |
| Ver a arte no Preview               | sim               | não                  | sim                 | não               | imagem fora da tela por rolagem de 1634 px                                | `src/components/AppLayout.tsx:152`                              |
| Criar coleção e juntar artes        | sim               | sim                  | sim                 | não               | sem aviso ao criar; botão cobre a versão; só 20 arquivos                  | `src/features/dam/pages/DamCollectionsPage.tsx:226`             |
| Restaurar da lixeira                | sim               | não                  | sim                 | sim               | caixa de 16 px sobre a etiqueta de tipo                                   | `src/features/dam/pages/DamTrashPage.tsx:175`                   |
| Preencher e salvar a marca          | sim               | não                  | não                 | não               | Salvar só no topo de 2427 px; FAIL ao lado da cor; sem sinal de não salvo | `src/features/dam/pages/BrandGuidelinesPage.tsx:562`            |
| Compartilhar a marca                | sim               | sim                  | sim                 | não               | em falha fica "Gerando link…"                                             | `src/features/dam/pages/BrandGuidelinesPage.tsx:818`            |
| Restaurar versão da marca           | sim               | sim                  | não                 | sim               | troca sem confirmar                                                       | `src/features/dam/pages/BrandHistoryPage.tsx:231`               |
| Ver o que falhou nas integrações    | sim               | sim                  | não                 | não               | texto sem acento; 0 enquanto carrega ou falha                             | `src/features/integrations/components/OsWebhookQueueTab.tsx:43` |
| Filtrar e limpar a auditoria        | sim               | sim                  | não                 | não               | Limpar não limpa; 4 de 5 dicas cortadas                                   | `src/features/audit/hooks/use-audit-filters.ts:79`              |
| Descobrir quem mudou                | não               | sim                  | não                 | sim               | código no lugar do nome, UPDATE e service_orders                          | `src/features/audit/pages/AuditLogPage.tsx:367`                 |
| Convidar membro                     | não               | não                  | sim                 | não               | Membros depois dos painéis de banco, em 5449 px                           | `src/features/organization/pages/OrganizationPage.tsx:137`      |
| Abrir aviso do sino                 | sim               | não                  | sim                 | não               | contador a 24 px do sino; aviso leva a página inexistente                 | `src/components/NotificationPanel.tsx:230`                      |
| Sair da conta no celular            | sim               | sim                  | sim                 | não               | toque fecha o menu e a confirmação não aparece                            | `src/components/AppLayout.tsx:121`                              |

### Leitura por tela: estados, hierarquia e heurísticas de Nielsen

| Tela      | Carregando                            | Vazio                      | Erro (9 s)                           | Sucesso                       |
| --------- | ------------------------------------- | -------------------------- | ------------------------------------ | ----------------------------- |
| dashboard | esqueletos                            | orienta                    | zeros e "primeiro mockup" O58        | —                             |
| widgets   | não se aplica                         | não se aplica              | não se aplica                        | sem aviso ao ocultar          |
| analytics | ok                                    | texto de período sem dados | 1 linha, sem tentar de novo O64      | —                             |
| os-form   | não se aplica                         | não se aplica              | —                                    | aviso e botão "Salvo": ok     |
| os-edit   | formulário em branco O57              | formulário em branco       | formulário em branco, nº novo        | ok                            |
| os-list   | parece vazio O54                      | aponta para mockup O62     | parece vazio O55                     | antes da resposta             |
| os-dash   | zeros O56                             | ok                         | zeros e "✓ Nenhuma entrega atrasada" | —                             |
| clients   | "Carregando…" com "0 cliente(s)" O122 | sem ação O61               | parece vazio O59                     | ok                            |
| catalog   | 3 esqueletos para 24 cards            | ok                         | parece vazio                         | ok                            |
| settings  | não se aplica                         | não se aplica              | não se aplica                        | "Testar" e "Limpar" sem aviso |

Heurísticas de Nielsen: 1 visibilidade do estado; 2 linguagem do usuário; 3 controle e liberdade; 4 consistência; 5 prevenção de erro; 6 reconhecer em vez de lembrar; 7 eficiência; 8 estética e minimalismo; 9 recuperação de erro; 10 ajuda.

Heurísticas de Nielsen: 1 estado visível, 2 linguagem do usuário, 3 controle e saída, 4 consistência, 5 prevenção de erro, 6 reconhecer em vez de lembrar, 7 eficiência, 8 mínimo necessário, 9 ajuda no erro, 10 documentação.

| Tela             | Salta primeiro                        | O que importa                    | Primárias              | Carregando             | Vazio            | Erro                         | Sucesso             | Navegação                               | Heurística ferida |
| ---------------- | ------------------------------------- | -------------------------------- | ---------------------- | ---------------------- | ---------------- | ---------------------------- | ------------------- | --------------------------------------- | ----------------- |
| mockup-new       | PNG HD ciano                          | busca de produto                 | 1 (4 cheias no canvas) | sim, com texto         | sim, sem ação    | igual ao vazio               | aviso               | etapa e busca fora da URL; Esc sai      | 1, 2, 5, 9        |
| mockup-editor    | quadro branco e PNG HD cortado        | logo na vista e vistas aprovadas | 2                      | não                    | não              | não (só console)             | 'Salvo' sempre      | 2 botões voltar; Esc sai sem aviso      | 1, 2, 3, 4, 8     |
| mockup-drafts    | números 14 e 14                       | lista de rascunhos               | 1                      | giro sem texto         | sim, sem ação    | cai no vazio                 | aviso               | sem busca; Esc no diálogo sai da tela   | 1, 3, 5, 6        |
| mockup-templates | miniaturas                            | modelo certo                     | 0                      | sim, com texto         | sim, sem ação    | cai no vazio                 | aviso               | busca não persiste                      | 3, 6, 9           |
| mockup-history   | miniaturas                            | nome, cliente e data             | 0                      | sim, com texto         | sim, com ação    | cai no vazio                 | não se aplica       | busca não persiste; cartão sem teclado  | 6, 7, 9           |
| mockup-compare   | miniaturas grandes                    | diferenças entre versões         | 0                      | sim, mas some o título | 2 ao mesmo tempo | cai no vazio                 | não se aplica       | trilha 'compare'; escolha fora da URL   | 2, 4, 9           |
| approve          | Rejeitar vermelho                     | arte e Aprovar                   | 2 cheias               | sim                    | sim              | mensagem única para 2 causas | sim                 | sem saída; resposta única               | 2, 5, 9           |
| brandpublic      | faixa da marca e selos vermelhos FAIL | nome, cores e regras             | 0                      | sim, sem role          | repete o título  | sem nova tentativa           | aviso ao copiar cor | 'Ir para o site' leva ao login          | 2, 8, 9           |
| auth             | título de 48 px à esquerda            | campos de login                  | 1                      | tela em branco         | não se aplica    | em inglês, some              | redireciona         | ok                                      | 1, 2, 9           |
| reset            | logotipo                              | campo e regra                    | 1                      | giro sem texto         | não se aplica    | aviso                        | sim                 | sem voltar; link inválido desvia calado | 3, 5, 9           |
| notfound         | 404 de 160 px coberto                 | saídas                           | 0                      | não se aplica          | não se aplica    | é o erro                     | não se aplica       | 2 saídas para o mesmo lugar             | 4, 8              |

| Medida (11 telas, tema escuro, 1366) | Dentro do padrão | Conta                                            |
| ------------------------------------ | ---------------- | ------------------------------------------------ |
| Textos com 12 px ou mais             | 63,7%            | 460 de 722                                       |
| Contraste mínimo, escuro             | 86,0%            | 621 de 722                                       |
| Contraste mínimo, claro              | 77,8%            | 562 de 722                                       |
| Altura de controle 32/36/40          | 23,8%            | 55 de 231                                        |
| Alvo de 44 px no celular (375)       | 19,0%            | 44 de 232                                        |
| Título da página entre 20 e 24 px    | 72,7%            | 8 de 11                                          |
| Página que cabe na largura           | 90,9%            | 30 de 33 (11 telas x 3 larguras, estado inicial) |

Heurísticas de Nielsen: 1 visibilidade, 2 linguagem do usuário, 3 controle, 4 consistência, 5 prevenção de erro, 6 reconhecer, 7 eficiência, 8 enxuto, 9 recuperar erro, 10 ajuda. "Principais" = botões com fundo cheio ou degradê visíveis em 1366.

| Tela              | Principais                 | Carregando                | Vazio                                  | Erro                            | Sucesso                     | Navegação                                  | Heurísticas      | Achados                                      |
| ----------------- | -------------------------- | ------------------------- | -------------------------------------- | ------------------------------- | --------------------------- | ------------------------------------------ | ---------------- | -------------------------------------------- |
| mu-generate       | 2                          | roda na janela de produto | com botão                              | aviso sem ação + texto de vazio | aviso e vai para a Fila     | nada na URL                                | 1, 3, 4, 5, 8    | I1, I17, I20, I23 a I25, I35 a I41, I87, I89 |
| mu-prompts        | 25                         | só no subtítulo           | texto                                  | aviso sem ação                  | aviso                       | busca não fica na URL                      | 1, 3, 4, 8       | I1, I8, I62, I63, I80, I88                   |
| mu-history        | 0                          | mostra vazio              | texto; Limpar filtros quando há filtro | mostra vazio                    | excluir sem aviso           | filtros na URL: bom                        | 1, 5, 6, 8, 9    | I15 a I21, I56 a I61, I76, I77, I93, I94     |
| mu-favorites      | 0                          | mostra vazio              | texto sem link                         | mostra vazio                    | excluir sem aviso           | busca não fica na URL                      | 1, 4, 5, 9       | I18 a I21, I55, I56, I72, I91, I92           |
| mu-styles         | 1                          | roda                      | texto                                  | aviso sem ação                  | aviso                       | trilha mostra styles                       | 2, 3, 4, 5       | I4, I23, I63 a I67, I88, I100                |
| mu-jobs           | 0                          | roda                      | texto                                  | aviso sem ação                  | cancelar sem aviso          | filtro não fica na URL; trilha mostra jobs | 1, 2, 4, 8       | I4, I10, I23, I42, I72, I95 a I97            |
| video-new         | 1 por passo, 2 desenhos    | roda                      | texto                                  | mostra vazio                    | aviso; sem link ao vídeo    | passo se perde ao recarregar; Esc sai      | 1, 2, 3, 4, 5, 7 | I3, I20, I25 a I34, I41, I86                 |
| video-moodboard   | 2                          | não carrega dados         | botão apagado sem motivo               | não se aplica                   | leva ao Novo Vídeo com selo | Editar volta zerado                        | 1, 2, 3, 5, 6    | I31, I40, I43, I44, I50, I51                 |
| video-photodump   | 1 no passo 1, 2 no passo 2 | roda sem texto            | texto sem link                         | mostra vazio                    | aviso                       | produto não fica na URL                    | 1, 2, 4, 8       | I20, I25, I26, I50 a I53, I81                |
| video-cinema      | 1                          | sem espera                | mostra preset                          | silencioso                      | leva ao Novo Vídeo com selo | Editar volta zerado                        | 1, 2, 3, 8       | I25, I31, I43, I46 a I49                     |
| video-inspiration | 12                         | dados fixos               | texto sem limpar                       | silencioso                      | leva ao Novo Vídeo com selo | filtro se perde ao voltar (5 -> 12)        | 4, 6, 8          | I4, I8, I14, I45, I62, I90                   |
| video-characters  | 2                          | mostra 3 exemplos falsos  | pede o primeiro mesmo com 6            | mostra 3 exemplos falsos        | aviso                       | busca não fica na URL                      | 1, 2, 5, 9       | I18, I22, I54, I73 a I76, I81                |
| video-history     | 0                          | roda com texto            | texto sem botão                        | mostra vazio                    | aviso                       | busca não fica na URL                      | 1, 4, 5, 6       | I18, I20, I68 a I73, I101                    |

| Tela                                            | Salta primeiro                             | Deveria saltar          | Ações em destaque | Carregando                       | Vazio                     | Erro                             | Sucesso                      | Heurísticas feridas |
| ----------------------------------------------- | ------------------------------------------ | ----------------------- | ----------------- | -------------------------------- | ------------------------- | -------------------------------- | ---------------------------- | ------------------- |
| Biblioteca (/dam)                               | botão ciano "custom" e botão rosa da grade | miniaturas e Novo asset | 2                 | esqueleto                        | sem ação                  | vazio falso                      | aviso                        | 1, 2, 4, 7, 8, 9    |
| Coleções (/dam/collections)                     | Nova coleção                               | nomes das coleções      | 1                 | esqueleto                        | sem ação                  | mensagem sem botão               | só ao adicionar arquivo      | 1, 3, 8, 9          |
| Lixeira (/dam/trash)                            | botão vermelho desligado                   | arquivos                | 2                 | diz vazia                        | sem ação                  | vazio falso                      | aviso                        | 1, 5, 8, 9          |
| Preview (/dam/preview)                          | coluna de filtros                          | a arte                  | 1                 | sim                              | sem ação                  | vazio falso                      | não se aplica                | 2, 4, 8, 9          |
| Guia da marca (/clients/:id/brand)              | selos FAIL vermelhos                       | cores e logo            | 1                 | formulário em branco             | aviso acima do formulário | vazio falso, Salvar ligado       | aviso                        | 1, 2, 3, 5, 9       |
| Histórico da marca (/clients/:id/brand/history) | linha rosa sob o mouse                     | o que mudou             | 0                 | sim                              | sem mensagem              | vazio falso                      | aviso                        | 1, 5, 9             |
| Organização (/organization)                     | títulos de 24 px do banco                  | membros                 | 1 (4 a 375)       | painéis carregam sem fim no erro | só tela de falha          | texto técnico em inglês          | sem aviso em papel e remoção | 1, 2, 5, 8, 9       |
| Integrações (/integrations)                     | 4 números grandes                          | evento que falhou       | 0                 | mostra 0                         | mensagem                  | mensagem sem botão, números em 0 | aviso                        | 1, 2, 8, 9          |
| Auditoria (/audit)                              | etiquetas INSERT/UPDATE/DELETE             | quem e o quê            | 0                 | esqueleto                        | sugere limpar filtro      | vazio falso                      | não se aplica                | 1, 2, 3, 5, 6, 9    |
| Evento (/audit/event/:id)                       | linha rosa da versão atual                 | antes e depois          | 0                 | sim                              | "não encontrado" repetido | título errado                    | não se aplica                | 2, 9                |
| Documentação (/docs)                            | título de 36 px                            | o assunto procurado     | 0                 | não se aplica                    | não se aplica             | não se aplica                    | não se aplica                | 4, 8                |

## 6. Achados e a etapa que resolve cada um

851 achados com evidência conferida por script. Letra do código: O operação, M mockup e cliente, I Magic Up e vídeo, B biblioteca e administração, T tipografia, C cor e forma, L layout, K componentes, A acessibilidade e textos. "Visto" = observado na tela; "código" = NÃO VERIFICADO VISUALMENTE. O mesmo problema pode aparecer em mais de uma frente; nesse caso aponta para a mesma etapa.

### auth (`/auth`)

| Cód. | Achado                                                       | Evidência                                | Impacto | Como   | Etapa   |
| ---- | ------------------------------------------------------------ | ---------------------------------------- | ------- | ------ | ------- |
| M89  | Traduzir o erro de login e mostrá-lo no formulário           | `src/pages/Auth.tsx:76` +1               | A       | visto  | E117    |
| M90  | Mostrar o carregamento em vez de tela em branco              | `src/pages/Auth.tsx:48`                  | M       | código | E113    |
| M91  | Escrever E-mail de um só jeito                               | `src/pages/Auth.tsx:153` +2              | B       | visto  | E145    |
| M92  | Retirar o ícone de IA do botão Entrar                        | `src/pages/Auth.tsx:273` +1              | B       | visto  | E107    |
| M93  | Fazer a caixa de seleção parecer caixa                       | `src/components/ui/checkbox.tsx:14` +1   | M       | visto  | E107    |
| M94  | Aumentar os alvos pequenos do login                          | `src/pages/Auth.tsx:225` +1              | M       | visto  | E140    |
| M95  | Mostrar o selo de segurança uma vez                          | `src/pages/Auth.tsx:383` +1              | B       | visto  | E107    |
| M96  | Fazer o login caber em 1366x768                              | `src/pages/Auth.tsx:148` +1              | B       | visto  | E107    |
| M97  | Retirar o efeito de clique dos cartões informativos          | `src/components/AuthLeftPanel.tsx:82` +1 | B       | visto  | E107    |
| M98  | Trocar o ícone do Catálogo no login                          | `src/components/AuthLeftPanel.tsx:11`    | B       | visto  | backlog |
| M99  | Dizer o que está acontecendo ao enviar formulários de acesso | `src/pages/Auth.tsx:270` +2              | M       | código | E121    |
| M100 | Manter a confirmação do link de recuperação na tela          | `src/pages/Auth.tsx:61` +1               | M       | código | E121    |
| M101 | Traduzir e anunciar o erro do código de verificação          | `src/components/MfaChallenge.tsx:51` +2  | A       | código | E117    |
| M102 | Usar palavras comuns na verificação em duas etapas           | `src/components/MfaChallenge.tsx:71` +3  | B       | código | E121    |
| M113 | Encurtar as animações das telas de acesso e de lista         | `src/components/AuthLeftPanel.tsx:33` +4 | B       | visto  | E041    |

### reset (`/reset-password`)

| Cód. | Achado                                            | Evidência                           | Impacto | Como  | Etapa |
| ---- | ------------------------------------------------- | ----------------------------------- | ------- | ----- | ----- |
| M103 | Permitir ver a nova senha                         | `src/pages/ResetPassword.tsx:88` +1 | M       | visto | E121  |
| M104 | Dizer a regra da senha antes do erro              | `src/pages/ResetPassword.tsx:94` +1 | A       | visto | E117  |
| M105 | Avisar quando o link de redefinição não vale mais | `src/pages/ResetPassword.tsx:21` +1 | M       | visto | E121  |
| M106 | Oferecer saída na redefinição de senha            | `src/pages/ResetPassword.tsx:106`   | B       | visto | E121  |

### notfound (`* (404)`)

| Cód. | Achado                                      | Evidência                      | Impacto | Como  | Etapa   |
| ---- | ------------------------------------------- | ------------------------------ | ------- | ----- | ------- |
| M107 | Tirar o logotipo de cima do número 404      | `src/pages/NotFound.tsx:38` +2 | M       | visto | E028    |
| M108 | Reduzir o número 404 e dar destaque à saída | `src/pages/NotFound.tsx:32` +1 | B       | visto | E028    |
| M109 | Unir Dashboard e Voltar ao início           | `src/pages/NotFound.tsx:7` +2  | B       | visto | backlog |

### approve (`/mockup/approve/:token`)

| Cód. | Achado                                        | Evidência                                                 | Impacto | Como   | Etapa |
| ---- | --------------------------------------------- | --------------------------------------------------------- | ------- | ------ | ----- |
| M68  | Manter o quadro do mockup quadrado no celular | `src/features/mockup/pages/ClientApprovalPage.tsx:334` +2 | A       | visto  | E011  |
| M69  | Fazer o zoom ampliar o mockup inteiro         | `src/features/mockup/pages/ClientApprovalPage.tsx:359` +1 | A       | visto  | E011  |
| M70  | Pôr Aprovar primeiro e em destaque no celular | `src/features/mockup/pages/ClientApprovalPage.tsx:409` +2 | A       | visto  | E093  |
| M71  | Confirmar a resposta antes de enviá-la        | `src/features/mockup/pages/ClientApprovalPage.tsx:413` +1 | A       | visto  | E114  |
| M72  | Aumentar os alvos de toque da aprovação       | `src/features/mockup/pages/ClientApprovalPage.tsx:279` +3 | A       | visto  | E140  |
| M73  | Dar rótulo e 16 px ao comentário do cliente   | `src/features/mockup/pages/ClientApprovalPage.tsx:402` +2 | M       | visto  | E093  |
| M74  | Tirar a validade de cima da arte              | `src/features/mockup/pages/ClientApprovalPage.tsx:391` +1 | M       | visto  | E093  |
| M75  | Separar falha de conexão de link vencido      | `src/features/mockup/pages/ClientApprovalPage.tsx:223` +1 | A       | visto  | E110  |
| M76  | Trocar os emojis do sistema por ícones        | `src/features/mockup/pages/ClientApprovalPage.tsx:222` +6 | M       | visto  | E093  |
| M77  | Dizer quem enviou o mockup                    | `src/features/mockup/pages/ClientApprovalPage.tsx:194` +1 | A       | visto  | E093  |
| M78  | Explicar o que fazer quando o link venceu     | `src/features/mockup/pages/ClientApprovalPage.tsx:250` +1 | M       | visto  | E110  |
| M79  | Ajustar o contraste dos botões de decisão     | `src/features/mockup/pages/ClientApprovalPage.tsx:424` +1 | M       | visto  | E060  |
| M110 | Centralizar o carregamento em página inteira  | `src/components/LoadingScreen.tsx:6` +2                   | B       | código | E113  |

### brandpublic (`/brand/public/:token`)

| Cód. | Achado                                                         | Evidência                                                 | Impacto | Como  | Etapa |
| ---- | -------------------------------------------------------------- | --------------------------------------------------------- | ------- | ----- | ----- |
| M80  | Mostrar o nome inteiro do cliente no manual                    | `src/features/dam/components/BrandPreviewCard.tsx:60` +1  | A       | visto | E105  |
| M81  | Traduzir o cartão da marca                                     | `src/features/dam/components/BrandPreviewCard.tsx:72` +1  | M       | visto | E142  |
| M82  | Trocar os códigos de contraste por texto que o cliente entenda | `src/features/dam/components/BrandPreviewCard.tsx:100` +4 | A       | visto | E105  |
| M83  | Mostrar as regras por inteiro                                  | `src/features/dam/components/RuleChips.tsx:65`            | A       | visto | E105  |
| M84  | Acomodar o nome do cliente no cabeçalho do manual              | `src/features/dam/pages/BrandSharePublicPage.tsx:152` +1  | M       | visto | E105  |
| M85  | Oferecer nova tentativa e retirar o link do sistema interno    | `src/features/dam/pages/BrandSharePublicPage.tsx:109` +2  | A       | visto | E110  |
| M86  | Anunciar o carregamento do manual                              | `src/features/dam/pages/BrandSharePublicPage.tsx:93` +1   | B       | visto | E113  |
| M87  | Trocar os botões de amostra por amostras                       | `src/features/dam/components/BrandPreviewCard.tsx:133` +1 | B       | visto | E105  |
| M88  | Corrigir o salto de títulos do manual                          | `src/features/dam/pages/BrandSharePublicPage.tsx:153` +1  | B       | visto | E137  |

### dashboard (`/`)

| Cód. | Achado                                                                            | Evidência                                                             | Impacto | Como   | Etapa          |
| ---- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------- | ------ | -------------- |
| O21  | Nomes cortados no painel, no catálogo e em projetos recentes sem como ler inteiro | `src/components/ProjectCard.tsx:104` +2                               | M       | visto  | E146           |
| O24  | Dashboard colado à esquerda deixa 552px vazios à direita em 1920                  | `src/pages/Dashboard.tsx:216`                                         | M       | visto  | E088           |
| O25  | Projetos recentes terminam com meia fileira vazia                                 | `src/pages/Dashboard.tsx:189` +1                                      | B       | visto  | E088           |
| O42  | Número de destaque do dashboard não é o que pede ação                             | `src/pages/Dashboard.tsx:112` +1                                      | M       | visto  | E089           |
| O43  | Indicadores do dashboard não são clicáveis                                        | `src/features/dashboard/components/StatCard.tsx:26`                   | M       | visto  | E089           |
| O44  | Linha de tendência de "Em Produção" repete a do total                             | `src/pages/Dashboard.tsx:118` +1                                      | M       | visto  | E089           |
| O49  | Títulos de página de 16 a 30px conforme a tela                                    | `src/features/service-orders/components/ServiceOrderTopBar.tsx:70` +7 | M       | visto  | E047           |
| O50  | Títulos de seção do dashboard em 12px caixa alta                                  | `src/features/dashboard/components/DashboardWidgets.tsx:64` +3        | M       | visto  | E050           |
| O51  | Dados e rótulos com 9 a 11px nas telas de operação                                | `src/features/service-orders/pages/ServiceOrderList.tsx:368` +10      | A       | visto  | E044           |
| O52  | Subtexto dos indicadores em 9–10px ciano a 70%                                    | `src/features/dashboard/components/StatCard.tsx:42` +1                | M       | visto  | E055           |
| O58  | Dashboard em erro mostra tudo zerado e convida a criar o primeiro mockup          | `src/pages/Dashboard.tsx:54` +1                                       | A       | visto  | E109           |
| O63  | Ocultar todos os widgets deixa o dashboard em branco                              | `src/pages/Dashboard.tsx:57` +1                                       | B       | visto  | E070           |
| O68  | Números do dashboard contam por até 1,5s antes do valor certo                     | `src/features/dashboard/components/StatCard.tsx:20`                   | M       | visto  | E041           |
| O73  | Mapa de calor domina o dashboard sem dizer o que conta                            | `src/features/dashboard/components/DashboardWidgets.tsx:206` +2       | M       | visto  | E089           |
| O74  | Atividade semanal sem legenda das 3 cores                                         | `src/features/dashboard/components/DashboardWidgets.tsx:139` +2       | M       | visto  | E089           |
| O75  | Atalhos rápidos com alturas diferentes                                            | `src/features/dashboard/components/DashboardWidgets.tsx:79`           | B       | visto  | E088           |
| O76  | Quantidade da OS aparece como visualizações                                       | `src/pages/Dashboard.tsx:172` +1                                      | M       | visto  | E089           |
| O77  | Título "OS OS-2026-1200" repetido e cortado                                       | `src/pages/Dashboard.tsx:168` +1                                      | B       | visto  | E142           |
| O78  | Favoritar em projetos recentes não guarda nada                                    | `src/components/ProjectCard.tsx:32` +1                                | M       | visto  | fora de escopo |
| O79  | Preferência de layout do dashboard some ao recarregar                             | `src/pages/Dashboard.tsx:51` +1                                       | B       | código | fora de escopo |
| O80  | Cards e linhas clicáveis fora do alcance do teclado                               | `src/components/ProjectCard.tsx:45` +3                                | A       | visto  | E132           |

### widgets (`/dashboard/widgets`)

| Cód. | Achado                                                         | Evidência                                  | Impacto | Como  | Etapa |
| ---- | -------------------------------------------------------------- | ------------------------------------------ | ------- | ----- | ----- |
| O6   | Caminho "dashboard" do breadcrumb leva a página 404            | `src/components/Breadcrumbs.tsx:69` +1     | A       | visto | E126  |
| O7   | Breadcrumb mostra a palavra crua da URL em inglês              | `src/components/Breadcrumbs.tsx:70` +1     | M       | visto | E126  |
| O17  | Tela Widgets estoura 134px no celular e corta os interruptores | `src/components/AppLayout.tsx:129` +1      | A       | visto | E021  |
| O116 | Descrição do Mapa de calor não corresponde ao widget           | `src/pages/DashboardWidgetsPage.tsx:40` +1 | B       | visto | E089  |

### analytics (`/dashboard/analytics`)

| Cód. | Achado                                                             | Evidência                                                        | Impacto | Como  | Etapa   |
| ---- | ------------------------------------------------------------------ | ---------------------------------------------------------------- | ------- | ----- | ------- |
| O64  | Erro do Analytics sem título, sem causa certa e sem nova tentativa | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:55` +1  | M       | visto | E109    |
| O69  | Tooltip do Analytics ilegível no tema escuro                       | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:152` +1 | M       | visto | E053    |
| O70  | Eixos do Analytics em cinza fixo #666                              | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:150` +1 | M       | visto | E053    |
| O71  | Título promete custo por dia e o gráfico só mostra chamadas        | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:138` +1 | M       | visto | backlog |
| O72  | Termos de banco e inglês nos indicadores de IA                     | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:72` +4  | M       | visto | E143    |
| O123 | Com um dia de uso, a barra do Analytics ocupa todo o gráfico       | `src/features/dashboard/pages/DashboardAnalyticsPage.tsx:158`    | B       | visto | backlog |

### mockup-new (`/mockup/new`)

| Cód. | Achado                                                    | Evidência                                                    | Impacto | Como  | Etapa   |
| ---- | --------------------------------------------------------- | ------------------------------------------------------------ | ------- | ----- | ------- |
| M4   | Decidir celular pela media query e não por innerWidth     | `src/hooks/use-mobile.tsx:11` +1                             | A       | visto | E002    |
| M6   | Quebrar a barra do Mockup Studio em linhas no celular     | `src/features/mockup/components/MockupTopBar.tsx:49`         | M       | visto | E005    |
| M17  | Traduzir os atalhos do painel do Studio                   | `src/features/mockup/components/MockupRightPanel.tsx:524` +3 | B       | visto | E143    |
| M18  | Mostrar a forma da área em português                      | `src/features/mockup/components/MockupAreaStep.tsx:180` +1   | B       | visto | E143    |
| M27  | Igualar os títulos das telas do Studio                    | `src/features/mockup/components/MockupTopBar.tsx:51` +2      | B       | visto | E046    |
| M33  | Desativar Salvar, PDF e PNG HD até haver mockup           | `src/features/mockup/components/MockupTopBar.tsx:141` +4     | A       | visto | E119    |
| M34  | Mostrar quais etapas ainda não estão liberadas            | `src/features/mockup/components/MockupTopBar.tsx:56` +2      | M       | visto | E119    |
| M35  | Dar nome aos botões desfazer e refazer do Studio          | `src/features/mockup/components/MockupTopBar.tsx:82` +1      | M       | visto | E130    |
| M36  | Trocar o selo PERS por texto legível                      | `src/features/mockup/components/MockupProductStep.tsx:94` +1 | M       | visto | E146    |
| M37  | Mostrar o nome completo do produto na grade               | `src/features/mockup/components/MockupProductStep.tsx:100`   | M       | visto | E146    |
| M38  | Dar rótulo às buscas do módulo                            | `src/features/mockup/components/MockupProductStep.tsx:42` +2 | M       | visto | E131    |
| M39  | Retirar o número fixo de produtos da busca                | `src/features/mockup/components/MockupProductStep.tsx:42`    | B       | visto | backlog |
| M40  | Oferecer nova tentativa quando o catálogo falha           | `src/features/mockup/components/MockupProductStep.tsx:61` +1 | A       | visto | E110    |
| M41  | Guardar a busca na URL                                    | `src/features/mockup/pages/MockupHistory.tsx:12` +2          | M       | visto | E135    |
| M42  | Colocar as áreas do produto antes dos templates genéricos | `src/features/mockup/components/MockupAreaStep.tsx:110` +1   | A       | visto | E084    |
| M43  | Reduzir as ações coloridas do fim do painel do Studio     | `src/features/mockup/components/MockupRightPanel.tsx:549` +3 | M       | visto | E084    |

### mockup-drafts (`/mockup/drafts`)

| Cód. | Achado                                             | Evidência                                              | Impacto | Como  | Etapa   |
| ---- | -------------------------------------------------- | ------------------------------------------------------ | ------- | ----- | ------- |
| M30  | Não sair da tela ao fechar janela com Esc          | `src/components/Breadcrumbs.tsx:36` +1                 | A       | visto | E122    |
| M44  | Caber as três ações dentro do cartão de rascunho   | `src/features/mockup/pages/MockupDrafts.tsx:193` +2    | A       | visto | E010    |
| M45  | Mostrar as ações dos cartões sem depender do mouse | `src/features/mockup/pages/MockupDrafts.tsx:193` +2    | A       | visto | E133    |
| M46  | Citar o item ao confirmar exclusão                 | `src/features/mockup/pages/MockupDrafts.tsx:234` +2    | M       | visto | E067    |
| M47  | Pintar de vermelho o botão que confirma exclusão   | `src/features/mockup/pages/MockupDrafts.tsx:239` +2    | M       | visto | E067    |
| M48  | Tirar os cartões de números do topo de Rascunhos   | `src/features/mockup/pages/MockupDrafts.tsx:93` +3     | M       | visto | E087    |
| M49  | Dar uma ação ao vazio de Rascunhos e de Templates  | `src/features/mockup/pages/MockupDrafts.tsx:150` +3    | M       | visto | E070    |
| M51  | Mostrar erro quando rascunhos não carregam         | `src/features/mockup/hooks/use-mockup-drafts.ts:48` +2 | A       | visto | E110    |
| M52  | Escrever a contagem de rascunhos no plural certo   | `src/features/mockup/pages/MockupDrafts.tsx:78`        | B       | visto | E145    |
| M53  | Usar uma coluna nos rascunhos do celular           | `src/features/mockup/pages/MockupDrafts.tsx:156` +1    | M       | visto | E139    |
| M54  | Mostrar o fim do nome do mockup nos cartões        | `src/features/mockup/pages/MockupDrafts.tsx:183` +2    | A       | visto | E146    |
| M55  | Usar o mesmo formato de data nas três listas       | `src/features/mockup/pages/MockupDrafts.tsx:191` +2    | B       | visto | E144    |
| M56  | Acrescentar busca em Rascunhos                     | `src/features/mockup/pages/MockupDrafts.tsx:158` +1    | M       | visto | feito   |
| M57  | Desfazer botão dentro de link                      | `src/features/mockup/pages/MockupDrafts.tsx:81` +3     | B       | visto | backlog |

### mockup-templates (`/mockup/templates`)

| Cód. | Achado                                     | Evidência                                              | Impacto | Como  | Etapa |
| ---- | ------------------------------------------ | ------------------------------------------------------ | ------- | ----- | ----- |
| M50  | Corrigir a instrução do vazio de Templates | `src/features/mockup/pages/MockupTemplates.tsx:118` +2 | B       | visto | E070  |

### mockup-compare (`/mockup/compare`)

| Cód. | Achado                                               | Evidência                                            | Impacto | Como  | Etapa |
| ---- | ---------------------------------------------------- | ---------------------------------------------------- | ------- | ----- | ----- |
| M32  | Dar nome em português à trilha do Comparador         | `src/components/Breadcrumbs.tsx:6` +1                | M       | visto | E126  |
| M61  | Mostrar um só vazio no Comparador                    | `src/features/mockup/pages/MockupCompare.tsx:180` +1 | M       | visto | E096  |
| M62  | Orientar a segunda escolha no Comparador             | `src/features/mockup/pages/MockupCompare.tsx:211` +1 | M       | visto | E096  |
| M63  | Ligar os rótulos aos seletores do Comparador         | `src/features/mockup/pages/MockupCompare.tsx:171` +2 | M       | visto | E065  |
| M64  | Traduzir e formatar os valores comparados            | `src/features/mockup/pages/MockupCompare.tsx:57` +3  | M       | visto | E143  |
| M65  | Guardar as versões comparadas na URL                 | `src/features/mockup/pages/MockupCompare.tsx:44` +1  | M       | visto | E135  |
| M66  | Manter o título do Comparador durante o carregamento | `src/features/mockup/pages/MockupCompare.tsx:150` +1 | B       | visto | E113  |
| M67  | Alinhar o Comparador à largura das telas irmãs       | `src/features/mockup/pages/MockupCompare.tsx:160` +1 | B       | visto | E096  |

### mockup-history (`/mockup/history`)

| Cód. | Achado                                            | Evidência                                            | Impacto | Como  | Etapa   |
| ---- | ------------------------------------------------- | ---------------------------------------------------- | ------- | ----- | ------- |
| M58  | Permitir abrir o cartão do Histórico pelo teclado | `src/features/mockup/pages/MockupHistory.tsx:88` +1  | M       | visto | E132    |
| M59  | Trocar o olho pelo lápis no Editar do Histórico   | `src/features/mockup/pages/MockupHistory.tsx:110` +1 | B       | visto | backlog |
| M60  | Limitar o nome do produto no cartão do Histórico  | `src/features/mockup/pages/MockupHistory.tsx:117` +1 | M       | visto | E146    |

### mockup-editor (`/mockup/editor`)

| Cód. | Achado                                                           | Evidência                                                       | Impacto | Como   | Etapa   |
| ---- | ---------------------------------------------------------------- | --------------------------------------------------------------- | ------- | ------ | ------- |
| M1   | Fazer o painel direito do editor rolar                           | `src/features/mockup/components/EditorRightPanel.tsx:200` +2    | A       | visto  | E004    |
| M2   | Impedir que o conteúdo alargue a área principal além da janela   | `src/components/AppLayout.tsx:152` +2                           | A       | visto  | E001    |
| M3   | Descontar a trilha da altura do Studio e do editor               | `src/features/mockup/pages/MockupEditor.tsx:547` +2             | A       | visto  | E003    |
| M5   | Quebrar a barra do editor em linhas no celular                   | `src/features/mockup/components/EditorTopBar.tsx:48` +1         | M       | visto  | E005    |
| M7   | Remover a faixa inferior de vistas repetida                      | `src/features/mockup/components/EditorViewThumbnails.tsx:27` +2 | M       | visto  | E085    |
| M8   | Escrever as ações do editor sem caixa alta e pelo que fazem      | `src/features/mockup/components/EditorTopBar.tsx:101` +3        | M       | visto  | E086    |
| M9   | Dar nomes diferentes às duas 'Arte Final'                        | `src/features/mockup/components/EditorRightPanel.tsx:883` +2    | A       | visto  | E086    |
| M10  | Deixar uma só ação primária no editor                            | `src/features/mockup/components/EditorTopBar.tsx:158` +1        | M       | visto  | E085    |
| M11  | Mostrar o estado real do salvamento automático                   | `src/features/mockup/components/EditorTopBar.tsx:79` +2         | A       | visto  | E116    |
| M12  | Tornar legíveis Sugerir e Limpar Fundo no tema claro             | `src/features/mockup/components/EditorRightPanel.tsx:362` +1    | A       | visto  | E024    |
| M13  | Usar os tokens de sucesso no lugar de verdes e âmbares fixos     | `src/features/mockup/components/EditorTopBar.tsx:98` +8         | M       | visto  | E072    |
| M14  | Levar os textos menores que 12 px ao piso                        | `src/features/mockup/components/EditorRightPanel.tsx:207` +11   | A       | visto  | E044    |
| M15  | Traduzir os controles de aparência e as posições                 | `src/features/mockup/components/EditorRightPanel.tsx:567` +9    | M       | visto  | E143    |
| M16  | Traduzir o cartão de padrão do cliente                           | `src/features/mockup/components/ClientPatternBadge.tsx:50` +2   | B       | código | E143    |
| M19  | Informar estado nos botões de escolha do painel                  | `src/features/mockup/components/EditorRightPanel.tsx:571` +7    | M       | visto  | E131    |
| M20  | Dar nome aos controles deslizantes                               | `src/features/mockup/components/EditorRightPanel.tsx:584` +4    | M       | visto  | E131    |
| M21  | Trocar a área de soltar logo por botão legível                   | `src/features/mockup/pages/MockupEditor.tsx:862` +2             | M       | visto  | backlog |
| M22  | Aumentar a alça de redimensionar a logo                          | `src/features/mockup/pages/MockupEditor.tsx:787` +1             | M       | visto  | backlog |
| M23  | Aceitar toque para mover a logo                                  | `src/features/mockup/pages/MockupEditor.tsx:689` +3             | M       | código | feito   |
| M24  | Encurtar a opção padrão do seletor de cliente                    | `src/features/mockup/components/ClientSelector.tsx:56`          | B       | visto  | E086    |
| M25  | Trocar o ícone de Centralizar logo                               | `src/features/mockup/components/MockupCanvas.tsx:157` +2        | B       | visto  | E086    |
| M26  | Retirar o botão Voltar repetido do editor                        | `src/features/mockup/components/EditorTopBar.tsx:56` +2         | B       | visto  | E086    |
| M28  | Corrigir a ordem dos títulos do painel do editor                 | `src/features/mockup/components/EditorRightPanel.tsx:743` +2    | B       | visto  | E137    |
| M29  | Identificar os painéis de aviso para não cobrir o painel direito | `src/features/mockup/pages/MockupEditor.tsx:213`                | B       | visto  | E027    |
| M31  | Não abandonar o editor com um toque em Esc                       | `src/components/Breadcrumbs.tsx:44` +1                          | A       | visto  | E122    |
| M111 | Permitir cancelar a geração de PDF                               | `src/components/PdfProgressOverlay.tsx:51` +2                   | M       | código | backlog |
| M112 | Dar margem à janela de PDF no celular                            | `src/components/PdfProgressOverlay.tsx:54`                      | B       | código | backlog |

### os-form (`/mockup/service-order`)

| Cód. | Achado                                                                      | Evidência                                                              | Impacto | Como   | Etapa   |
| ---- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------- | ------ | ------- |
| O2   | Formulário de OS descarta o que foi digitado sem avisar                     | `src/features/service-orders/pages/ServiceOrder.tsx:67` +1             | A       | visto  | E115    |
| O8   | Breadcrumb da OS pula a lista de ordens                                     | `src/components/Breadcrumbs.tsx:13` +1                                 | M       | visto  | E126    |
| O9   | Dois botões de voltar na mesma tela de OS                                   | `src/features/service-orders/components/ServiceOrderTopBar.tsx:64` +2  | B       | visto  | E127    |
| O13  | No celular, OS e Configurações abrem com o menu de desktop ocupando 240px   | `src/hooks/use-mobile.tsx:11` +2                                       | A       | visto  | E002    |
| O14  | Barra de ações da OS não quebra e estoura o celular                         | `src/features/service-orders/components/ServiceOrderTopBar.tsx:59` +2  | A       | visto  | E019    |
| O18  | Upload de arte e aviso de versão criam 2ª coluna no celular                 | `src/features/service-orders/components/ArtUploadField.tsx:58` +1      | M       | visto  | E021    |
| O26  | Campo "Identificação Caixa" sozinho numa fileira de 3                       | `src/features/service-orders/pages/ServiceOrder.tsx:516` +1            | B       | visto  | E081    |
| O27  | Seção Produção com célula vazia ao lado de "Qtd. Liberada"                  | `src/features/service-orders/pages/ServiceOrder.tsx:746`               | B       | visto  | E081    |
| O67  | Salvar OS com erro não leva ao campo                                        | `src/features/service-orders/pages/ServiceOrder.tsx:367` +1            | A       | visto  | E118    |
| O82  | Campos da OS, da busca e dos filtros sem rótulo associado                   | `src/features/service-orders/pages/ServiceOrder.tsx:518` +7            | A       | visto  | E065    |
| O87  | Interruptores de Produção sem nome acessível                                | `src/features/service-orders/pages/ServiceOrder.tsx:786` +3            | M       | visto  | E131    |
| O88  | Área de upload da arte não funciona pelo teclado                            | `src/features/service-orders/components/ArtUploadField.tsx:141` +1     | M       | código | backlog |
| O89  | Download é o botão principal da OS e Salvar é secundário                    | `src/features/service-orders/components/ServiceOrderTopBar.tsx:111` +2 | A       | visto  | E079    |
| O90  | Rodapé da OS repete as ações da barra fixa                                  | `src/features/service-orders/pages/ServiceOrder.tsx:835` +3            | M       | visto  | E079    |
| O99  | Ícone de calendário dos campos de data some no tema escuro                  | `src/index.css:8` +3                                                   | M       | visto  | E026    |
| O100 | "Dashboard", "Preview", "Download", "DAM" e "Brand" misturados ao português | `src/features/service-orders/components/ServiceOrderTopBar.tsx:120` +4 | M       | visto  | E142    |
| O104 | Copiar número da OS com alvo de 12px                                        | `src/features/service-orders/components/ServiceOrderTopBar.tsx:75` +1  | M       | visto  | E140    |
| O105 | Título da seção Produto fora da linha do botão                              | `src/features/service-orders/pages/ServiceOrder.tsx:592` +1            | B       | visto  | E081    |
| O108 | Botão flutuante "voltar ao topo" cobre avisos e ações                       | `src/components/ScrollToTop.tsx:22` +1                                 | B       | visto  | E027    |

### os-edit (`/mockup/service-order?edit=:id`)

| Cód. | Achado                                                          | Evidência                                                             | Impacto | Como  | Etapa          |
| ---- | --------------------------------------------------------------- | --------------------------------------------------------------------- | ------- | ----- | -------------- |
| O57  | OS que não carregou abre como formulário novo em branco         | `src/features/service-orders/pages/ServiceOrder.tsx:62` +1            | A       | visto | E108           |
| O66  | Situação alterada dentro da OS não grava e não avisa            | `src/features/service-orders/components/ServiceOrderTopBar.tsx:92` +2 | A       | visto | fora de escopo |
| O102 | OS aberta não mostra de quem é nem qual produto no topo         | `src/features/service-orders/components/ServiceOrderTopBar.tsx:70` +1 | A       | visto | E080           |
| O103 | Situação da OS sem cor e em fonte menor no lugar onde se altera | `src/features/service-orders/components/ServiceOrderTopBar.tsx:96` +1 | M       | visto | E080           |

### os-list (`/mockup/service-orders`)

| Cód. | Achado                                                                   | Evidência                                                        | Impacto | Como   | Etapa   |
| ---- | ------------------------------------------------------------------------ | ---------------------------------------------------------------- | ------- | ------ | ------- |
| O1   | Esc que fecha menu, calendário ou diálogo também volta de página         | `src/components/Breadcrumbs.tsx:36` +2                           | A       | visto  | E122    |
| O3   | Filtro de data da lista de OS perde 1 dia ao recarregar                  | `src/features/service-orders/lib/list-url-state.ts:57` +1        | A       | visto  | E135    |
| O4   | Abrir uma OS a partir da lista rolada cai no meio do formulário          | `src/components/AppLayout.tsx:142` +1                            | A       | visto  | E134    |
| O5   | Trocar de página da lista de OS mantém a rolagem no rodapé               | `src/features/service-orders/pages/ServiceOrderList.tsx:642` +1  | M       | visto  | E134    |
| O15  | Filtros de situação da lista de OS estouram o celular                    | `src/features/service-orders/pages/ServiceOrderList.tsx:342`     | A       | visto  | E020    |
| O20  | Nome longo quebra a linha da OS em 3 e esmaga o ícone                    | `src/features/service-orders/pages/ServiceOrderList.tsx:508` +2  | M       | visto  | E077    |
| O28  | Lista e painel vazios ainda rolam 64–72px                                | `src/features/service-orders/pages/ServiceOrderList.tsx:301` +3  | B       | visto  | E003    |
| O29  | Cabeçalho da lista ocupa a largura toda e os cards não                   | `src/features/service-orders/pages/ServiceOrderList.tsx:303` +1  | M       | visto  | E077    |
| O30  | Só 4 ordens inteiras cabem na primeira tela em 1366×768                  | `src/features/service-orders/pages/ServiceOrderList.tsx:303` +4  | A       | visto  | E077    |
| O31  | Prazo de entrega é o texto mais apagado da lista                         | `src/features/service-orders/pages/ServiceOrderList.tsx:523` +1  | A       | visto  | E078    |
| O32  | Lista de OS não sinaliza ordem atrasada                                  | `src/features/service-orders/pages/ServiceOrderList.tsx:528` +1  | A       | visto  | E078    |
| O33  | Datas de entrega em formato de banco (2026-12-29)                        | `src/features/service-orders/pages/ServiceOrderList.tsx:528` +2  | M       | visto  | E144    |
| O34  | Quantidade da OS sem separador de milhar                                 | `src/features/service-orders/pages/ServiceOrderList.tsx:529`     | M       | visto  | E144    |
| O35  | Produto da OS menor e mais fraco que o número                            | `src/features/service-orders/pages/ServiceOrderList.tsx:507` +1  | M       | visto  | E077    |
| O54  | Lista de OS diz "nenhuma ordem criada" enquanto carrega                  | `src/features/service-orders/pages/ServiceOrderList.tsx:455` +2  | A       | visto  | E113    |
| O55  | Falha ao buscar OS aparece como lista vazia                              | `src/features/service-orders/hooks/use-service-orders.ts:178` +1 | A       | visto  | E108    |
| O62  | Vazio da lista de OS manda criar mockup, não OS                          | `src/features/service-orders/pages/ServiceOrderList.tsx:471` +2  | M       | visto  | E070    |
| O65  | Mudar situação e excluir OS avisam sucesso antes de o servidor responder | `src/features/service-orders/pages/ServiceOrderList.tsx:152` +2  | A       | código | E116    |
| O85  | Setas de página só com ícone e sem nome                                  | `src/features/service-orders/pages/ServiceOrderList.tsx:633` +3  | M       | visto  | E071    |
| O86  | Paginação feita à mão em 3 formatos                                      | `src/features/service-orders/pages/ServiceOrderList.tsx:636` +2  | M       | visto  | E071    |
| O91  | Filtro "Todas" compete com "Nova OS"                                     | `src/features/service-orders/pages/ServiceOrderList.tsx:346` +1  | M       | visto  | E073    |
| O92  | Menu "..." da OS mostra situação sem dizer que vai mudar                 | `src/features/service-orders/pages/ServiceOrderList.tsx:575` +1  | A       | visto  | E080    |
| O93  | Botão "Excluir" da confirmação em ciano                                  | `src/features/service-orders/pages/ServiceOrderList.tsx:608` +2  | M       | visto  | E067    |
| O96  | Botões de ação do card de OS repetem o clique do card                    | `src/features/service-orders/pages/ServiceOrderList.tsx:534` +2  | B       | visto  | backlog |
| O97  | Calendário do filtro em inglês                                           | `src/features/service-orders/pages/ServiceOrderList.tsx:400` +1  | M       | visto  | E076    |
| O98  | Hoje no calendário parece data escolhida                                 | `src/components/ui/calendar.tsx:41` +1                           | M       | visto  | E076    |
| O101 | Textos com "(s)" no lugar do plural                                      | `src/features/service-orders/pages/ServiceOrderList.tsx:308` +4  | B       | visto  | E145    |
| O106 | Cabeçalho da lista ocupa 307px fixos no celular                          | `src/features/service-orders/pages/ServiceOrderList.tsx:303`     | A       | visto  | E020    |
| O107 | Botão de menu do celular cobre o título das barras fixas                 | `src/components/AppLayout.tsx:99` +2                             | M       | visto  | E027    |
| O118 | Entregue e Concluída com o mesmo verde no selo                           | `src/index.css:82` +1                                            | M       | visto  | E036    |
| O120 | Selos de situação abaixo do contraste mínimo                             | `src/index.css:154` +4                                           | A       | visto  | E036    |
| O121 | Ao fechar diálogo aberto por menu ou estado, o foco se perde             | `src/features/clients/pages/ClientsPage.tsx:288` +1              | M       | visto  | E136    |
| O124 | Alvos de toque da lista de OS menores que 44px                           | `src/features/service-orders/pages/ServiceOrderList.tsx:549` +1  | M       | visto  | E140    |

### os-dash (`/mockup/service-dashboard`)

| Cód. | Achado                                                                           | Evidência                                                            | Impacto | Como  | Etapa |
| ---- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------- | ----- | ----- |
| O11  | Cards de situação do painel de OS levam à lista sem filtrar                      | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:120`    | A       | visto | E135  |
| O19  | Legenda da rosca de situações sai do card                                        | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:173` +1 | M       | visto | E022  |
| O23  | Card "Evolução Mensal" com 390px vazios embaixo do gráfico                       | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:229` +1 | M       | visto | E082  |
| O36  | Atrasadas é o último bloco do painel de OS                                       | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:279` +1 | A       | visto | E082  |
| O37  | Painel mostra 5 atrasadas e não diz como ver as outras                           | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:347` +1 | M       | visto | E082  |
| O38  | Entregas do Mês rola dentro de uma caixa de 160px                                | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:295`    | M       | visto | E082  |
| O39  | Cards de situação cobrem 4 de 7 situações                                        | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:82` +3  | A       | visto | E083  |
| O40  | Aprovada e Concluída com a mesma cor no gráfico                                  | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:46` +2  | M       | visto | E083  |
| O41  | Barras coloridas sem significado nos gráficos                                    | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:219` +2 | M       | visto | E083  |
| O53  | Datas de atraso em vermelho de 10px abaixo do contraste                          | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:355`    | M       | visto | E078  |
| O56  | Painel de OS mostra zeros e "✓ Nenhuma entrega atrasada" quando falha ou carrega | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:77` +2  | A       | visto | E108  |

### catalog (`/catalog`)

| Cód. | Achado                                                         | Evidência                                                       | Impacto | Como   | Etapa   |
| ---- | -------------------------------------------------------------- | --------------------------------------------------------------- | ------- | ------ | ------- |
| O45  | Gráficos do catálogo empurram a busca e os produtos para baixo | `src/features/catalog/pages/CatalogPage.tsx:150` +1             | A       | visto  | E090    |
| O46  | Catálogo sem margem: conteúdo encosta na borda da tela         | `src/features/catalog/pages/CatalogPage.tsx:149`                | A       | visto  | E023    |
| O47  | Produto do catálogo com foto de 56px                           | `src/features/catalog/components/CatalogProductGrid.tsx:87` +2  | M       | visto  | E090    |
| O81  | Ações do produto invisíveis no toque e no foco                 | `src/features/catalog/components/CatalogProductGrid.tsx:121`    | A       | visto  | E133    |
| O95  | Excluir categoria não diz qual                                 | `src/features/catalog/components/CatalogDialogs.tsx:206`        | M       | código | E067    |
| O109 | Contagem do catálogo mostra a página, não o catálogo           | `src/features/catalog/components/CatalogAnalytics.tsx:65` +2    | A       | visto  | E090    |
| O110 | Emojis usados como ícone no catálogo e no diagnóstico          | `src/features/catalog/components/CatalogProductGrid.tsx:117` +3 | B       | visto  | backlog |

### mu-generate (`/magicup/generate`)

| Cód. | Achado                                                              | Evidência                                                                | Impacto | Como   | Etapa          |
| ---- | ------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------- | ------ | -------------- |
| I2   | Descontar o cabeçalho da altura das telas de painel                 | `src/features/magic-up/pages/MagicUpGenerate.tsx:139` +10                | A       | visto  | E003           |
| I3   | Parar de sair da tela ao apertar Esc                                | `src/components/Breadcrumbs.tsx:36` +2                                   | A       | visto  | E122           |
| I5   | Dar tamanho de título ao nome de cada tela                          | `src/features/magic-up/pages/MagicUpGenerate.tsx:142` +13                | M       | visto  | E046           |
| I6   | Subir para 12 px todo texto menor que isso                          | `src/features/magic-up/pages/MagicUpHistory.tsx:566` +13                 | A       | visto  | E044           |
| I7   | Trocar rótulo de máquina de escrever em caixa alta por texto normal | `src/features/magic-up/components/MagicUpLeftPanel.tsx:51` +8            | M       | visto  | E051           |
| I9   | Usar um único desenho para o botão principal                        | `src/features/magic-up/pages/MagicUpGenerate.tsx:217` +7                 | M       | visto  | E060           |
| I11  | Escurecer a cor primária e o cinza do tema claro                    | `src/index.css:100` +6                                                   | A       | visto  | E030           |
| I16  | Limitar o atraso de entrada dos cartões                             | `src/features/magic-up/pages/MagicUpHistory.tsx:514` +7                  | A       | visto  | E041           |
| I17  | Mostrar as ações do cartão também no teclado e no toque             | `src/features/magic-up/pages/MagicUpHistory.tsx:520` +6                  | A       | visto  | E133           |
| I23  | Incluir Tentar novamente nos avisos de erro                         | `src/features/magic-up/pages/MagicUpGenerate.tsx:168` +3                 | M       | visto  | E111           |
| I24  | Dar margem ao aviso de erro de Gerar Imagem                         | `src/features/magic-up/pages/MagicUpGenerate.tsx:168`                    | B       | visto  | E111           |
| I25  | Empilhar os painéis fixos no celular                                | `src/features/magic-up/components/MagicUpLeftPanel.tsx:49` +8            | A       | visto  | E139           |
| I35  | Liberar o painel esquerdo de Gerar Imagem para rolar inteiro        | `src/features/magic-up/components/MagicUpLeftPanel.tsx:49` +2            | A       | visto  | E012           |
| I36  | Tirar os botões de cima do texto do prompt                          | `src/features/magic-up/pages/MagicUpGenerate.tsx:190` +1                 | A       | visto  | E013           |
| I37  | Não apagar o prompt digitado ao trocar ou remover o produto         | `src/features/magic-up/pages/MagicUpGenerate.tsx:345` +1                 | A       | visto  | E120           |
| I38  | Mostrar qual estilo está escolhido nos atalhos do prompt            | `src/features/magic-up/pages/MagicUpGenerate.tsx:240` +1                 | M       | visto  | E131           |
| I39  | Não repetir no painel o estilo padrão que a empresa substituiu      | `src/features/magic-up/components/MagicUpLeftPanel.tsx:130` +1           | B       | código | fora de escopo |
| I40  | Explicar por que o botão está desativado                            | `src/features/magic-up/pages/MagicUpGenerate.tsx:206` +4                 | M       | visto  | E119           |
| I41  | Trocar slug e código interno pelo nome em português                 | `src/features/magic-up/components/MagicUpResultsGrid.tsx:118` +5         | M       | visto  | E143           |
| I77  | Dar nome aos botões que só têm ícone                                | `src/features/magic-up/pages/MagicUpHistory.tsx:536` +15                 | A       | visto  | E130           |
| I78  | Dar nome aos campos de busca, texto e controles deslizantes         | `src/features/magic-up/pages/MagicUpGenerate.tsx:182` +15                | M       | visto  | E131           |
| I80  | Informar quais opções estão marcadas                                | `src/features/magic-up/components/MagicUpLeftPanel.tsx:132` +11          | M       | visto  | E131           |
| I81  | Aumentar os alvos menores que 24 px                                 | `src/features/magic-up/components/InspirationGallery.tsx:53` +6          | A       | visto  | E140           |
| I82  | Dar 44 px de altura aos controles no toque                          | `src/features/magic-up/pages/MagicUpPrompts.tsx:290` +5                  | M       | visto  | E140           |
| I83  | Padronizar a altura dos botões                                      | `src/features/magic-up/pages/MagicUpGenerate.tsx:196` +8                 | M       | visto  | E059           |
| I84  | Evitar o zoom automático ao tocar nos campos                        | `src/features/magic-up/pages/MagicUpHistory.tsx:356` +11                 | M       | visto  | E063           |
| I85  | Mostrar nomes de produto inteiros                                   | `src/features/magic-up/components/MagicUpProductPickerModal.tsx:103` +11 | M       | visto  | E146           |
| I87  | Abrir a escolha de produto com a janela padrão                      | `src/features/magic-up/components/MagicUpProductPickerModal.tsx:38` +2   | A       | visto  | E136           |
| I89  | Dizer que a busca de produto não achou nada                         | `src/features/magic-up/components/MagicUpProductPickerModal.tsx:84` +1   | M       | código | E070           |
| I98  | Avisar o andamento do download                                      | `src/features/magic-up/components/DownloadMenu.tsx:72` +2                | M       | código | E116           |

### mu-prompts (`/magicup/prompts`)

| Cód. | Achado                                                                    | Evidência                                               | Impacto | Como  | Etapa |
| ---- | ------------------------------------------------------------------------- | ------------------------------------------------------- | ------- | ----- | ----- |
| I1   | Impedir que o conteúdo empurre a tela para o lado                         | `src/components/AppLayout.tsx:129` +2                   | A       | visto | E001  |
| I8   | Deixar uma só ação principal por tela no Banco de Prompts e na Inspiração | `src/features/magic-up/pages/MagicUpPrompts.tsx:373` +2 | M       | visto | E060  |
| I62  | Guardar busca e filtro na URL                                             | `src/features/magic-up/pages/MagicUpPrompts.tsx:268` +7 | M       | visto | E135  |
| I63  | Levar a tela até o formulário ao editar                                   | `src/features/magic-up/pages/MagicUpPrompts.tsx:110` +1 | A       | visto | E097  |
| I88  | Usar o diálogo de confirmação padrão em Prompts e Estilos                 | `src/features/magic-up/pages/MagicUpPrompts.tsx:409` +3 | M       | visto | E067  |

### mu-history (`/magicup/history`)

| Cód. | Achado                                                     | Evidência                                                          | Impacto | Como  | Etapa          |
| ---- | ---------------------------------------------------------- | ------------------------------------------------------------------ | ------- | ----- | -------------- |
| I13  | Tirar a transparência de texto que já é cinza              | `src/features/magic-up/pages/MagicUpHistory.tsx:579` +4            | M       | visto | E055           |
| I15  | Trocar as etiquetas sobre a foto por fundo do sistema      | `src/features/magic-up/pages/MagicUpHistory.tsx:561` +3            | M       | visto | E072           |
| I18  | Pedir confirmação com o nome do item antes de excluir      | `src/features/magic-up/pages/MagicUpHistory.tsx:553` +5            | A       | visto | E114           |
| I19  | Avisar o resultado de excluir imagem                       | `src/features/magic-up/hooks/use-magicup-history.ts:102`           | M       | visto | E116           |
| I20  | Mostrar erro em vez de lista vazia                         | `src/features/magic-up/hooks/use-magicup-history.ts:36` +8         | A       | visto | E111           |
| I21  | Mostrar carregamento no Histórico e em Favoritos           | `src/features/magic-up/hooks/use-magicup-history.ts:36` +2         | A       | visto | E113           |
| I56  | Abrir o detalhe em tela cheia no celular                   | `src/features/magic-up/components/MagicUpHistoryDetail.tsx:24` +1  | A       | visto | E092           |
| I57  | Subir as imagens do Histórico para a primeira dobra        | `src/features/magic-up/pages/MagicUpHistory.tsx:232` +4            | A       | visto | E091           |
| I58  | Não deixar metade da linha vazia nos gráficos do Histórico | `src/features/magic-up/pages/MagicUpHistory.tsx:245` +1            | M       | visto | E091           |
| I59  | Corrigir a data do filtro que volta um dia                 | `src/features/magic-up/pages/MagicUpHistory.tsx:57` +4             | A       | visto | E135           |
| I60  | Alinhar busca e botões de filtro do Histórico              | `src/features/magic-up/pages/MagicUpHistory.tsx:348` +1            | M       | visto | E064           |
| I61  | Carregar listas longas em partes                           | `src/features/magic-up/pages/MagicUpHistory.tsx:509` +4            | M       | visto | fora de escopo |
| I72  | Dar uma saída a cada tela vazia                            | `src/features/magic-up/pages/MagicUpHistory.tsx:498` +7            | A       | visto | E070           |
| I79  | Usar texto comum onde não há campo                         | `src/features/magic-up/components/MagicUpHistoryDetail.tsx:43` +10 | B       | visto | E061           |
| I92  | Escrever por extenso Remover favorito                      | `src/features/magic-up/components/MagicUpHistoryDetail.tsx:95`     | B       | visto | backlog        |
| I93  | Corrigir a concordância de Total Geradas                   | `src/features/magic-up/pages/MagicUpHistory.tsx:234`               | B       | visto | backlog        |
| I94  | Descrever as imagens geradas                               | `src/features/magic-up/pages/MagicUpHistory.tsx:519` +3            | M       | visto | backlog        |

### mu-favorites (`/magicup/favorites`)

| Cód. | Achado                                                  | Evidência                                                | Impacto | Como  | Etapa |
| ---- | ------------------------------------------------------- | -------------------------------------------------------- | ------- | ----- | ----- |
| I4   | Traduzir os quatro nomes que faltam na trilha           | `src/components/Breadcrumbs.tsx:70` +1                   | M       | visto | E126  |
| I55  | Abrir o detalhe de Favoritos ao lado, não embaixo       | `src/features/magic-up/pages/MagicUpFavorites.tsx:70` +2 | A       | visto | E092  |
| I91  | Trocar o ícone de parar pelo coração em Favoritos vazio | `src/features/magic-up/pages/MagicUpFavorites.tsx:78`    | B       | visto | E070  |

### mu-styles (`/magicup/styles`)

| Cód. | Achado                                                       | Evidência                                              | Impacto | Como   | Etapa   |
| ---- | ------------------------------------------------------------ | ------------------------------------------------------ | ------- | ------ | ------- |
| I64  | Limpar o formulário de estilo depois de salvar               | `src/features/magic-up/pages/MagicUpStyles.tsx:72` +1  | M       | código | E097    |
| I65  | Tirar os espaços dentro das aspas de Editando                | `src/features/magic-up/pages/MagicUpStyles.tsx:125`    | B       | visto  | backlog |
| I66  | Trocar Slug por um nome que a pessoa entenda                 | `src/features/magic-up/pages/MagicUpStyles.tsx:143` +1 | B       | visto  | backlog |
| I67  | Usar a largura disponível nos formulários de prompt e estilo | `src/features/magic-up/pages/MagicUpStyles.tsx:121` +1 | M       | visto  | E097    |
| I99  | Trocar a roda de espera por blocos no lugar do conteúdo      | `src/features/magic-up/pages/MagicUpStyles.tsx:222` +6 | M       | visto  | E113    |
| I100 | Dizer se a lista de estilos do sistema está aberta           | `src/features/magic-up/pages/MagicUpStyles.tsx:310` +1 | B       | visto  | backlog |

### mu-jobs (`/magicup/jobs`)

| Cód. | Achado                                                     | Evidência                                              | Impacto | Como   | Etapa   |
| ---- | ---------------------------------------------------------- | ------------------------------------------------------ | ------- | ------ | ------- |
| I10  | Trocar cores cruas pelas cores do sistema                  | `src/features/magic-up/pages/MagicUpJobs.tsx:36` +10   | A       | visto  | E037    |
| I12  | Clarear o cinza de apoio no tema escuro                    | `src/index.css:25` +2                                  | M       | visto  | E032    |
| I42  | Dizer Fila de gerações em vez de job, batch e lote técnico | `src/features/magic-up/pages/MagicUpJobs.tsx:100` +8   | M       | visto  | E142    |
| I95  | Abrir a imagem pronta a partir da fila                     | `src/features/magic-up/pages/MagicUpJobs.tsx:181` +2   | M       | visto  | backlog |
| I96  | Mostrar desde quando a geração espera                      | `src/features/magic-up/pages/MagicUpJobs.tsx:199`      | M       | visto  | E098    |
| I97  | Avisar que a geração foi cancelada                         | `src/features/magic-up/hooks/use-magic-up-jobs.ts:103` | B       | código | E116    |

### video-new (`/video/new`)

| Cód. | Achado                                                  | Evidência                                                   | Impacto | Como   | Etapa   |
| ---- | ------------------------------------------------------- | ----------------------------------------------------------- | ------- | ------ | ------- |
| I14  | Tornar legível a etiqueta sobre fundo rosa e roxo claro | `src/features/video/pages/VideoInspiration.tsx:293` +6      | A       | visto  | E025    |
| I26  | Deixar a barra do topo quebrar linha no celular         | `src/features/video/pages/VideoNew.tsx:229` +4              | M       | visto  | E139    |
| I27  | Corrigir a prévia que não respeita o formato do vídeo   | `src/features/video/components/VideoNewConstants.ts:195` +2 | A       | visto  | E014    |
| I28  | Fazer o passo 3 rolar em vez de cortar                  | `src/features/video/pages/VideoNew.tsx:680` +1              | A       | visto  | E015    |
| I29  | Fixar o botão Pré-visualizar no pé do painel            | `src/features/video/pages/VideoNew.tsx:634` +1              | A       | visto  | E016    |
| I30  | Guardar o passo e a configuração do vídeo               | `src/features/video/pages/VideoNew.tsx:239` +1              | A       | visto  | E120    |
| I32  | Trocar o ícone de imagem pelo X de remover              | `src/features/video/pages/VideoNew.tsx:15` +2               | M       | visto  | backlog |
| I33  | Desativar os passos 2 e 3 enquanto não há produto       | `src/features/video/pages/VideoNew.tsx:239` +1              | M       | visto  | E119    |
| I34  | Levar ao histórico quando o vídeo termina               | `src/features/video/pages/VideoNew.tsx:725` +1              | M       | código | backlog |
| I86  | Reduzir as colunas de produto no celular                | `src/features/video/pages/VideoNew.tsx:382` +5              | M       | visto  | E139    |

### video-moodboard (`/video/moodboard`)

| Cód. | Achado                                            | Evidência                                            | Impacto | Como  | Etapa   |
| ---- | ------------------------------------------------- | ---------------------------------------------------- | ------- | ----- | ------- |
| I44  | Remover a citação a outro produto no Moodboard    | `src/features/video/pages/VideoMoodboard.tsx:150`    | M       | visto | backlog |
| I51  | Dar o mesmo nome e um só destaque à ação repetida | `src/features/video/pages/VideoMoodboard.tsx:154` +3 | M       | visto | backlog |

### video-photodump (`/video/photodump`)

| Cód. | Achado                                          | Evidência                                            | Impacto | Como  | Etapa   |
| ---- | ----------------------------------------------- | ---------------------------------------------------- | ------- | ----- | ------- |
| I50  | Avisar quando o limite de escolhas foi atingido | `src/features/video/pages/VideoPhotodump.tsx:96` +1  | M       | visto | backlog |
| I52  | Mostrar a cena gerada no cartão inteiro         | `src/features/video/pages/VideoPhotodump.tsx:359` +1 | A       | visto | E017    |
| I53  | Corrigir o texto que promete IA no Photodump    | `src/features/video/pages/VideoPhotodump.tsx:341` +1 | M       | visto | backlog |

### video-cinema (`/video/cinema`)

| Cód. | Achado                                                       | Evidência                                          | Impacto | Como   | Etapa |
| ---- | ------------------------------------------------------------ | -------------------------------------------------- | ------- | ------ | ----- |
| I31  | Reabrir Cinema e Moodboard com o que já foi escolhido        | `src/features/video/pages/VideoCinema.tsx:32` +4   | A       | visto  | E120  |
| I43  | Traduzir os textos comuns que ficaram em inglês              | `src/features/video/pages/VideoCinema.tsx:138` +12 | M       | visto  | E143  |
| I46  | Remover os dados fixos que não valem para a prévia do Cinema | `src/features/video/pages/VideoCinema.tsx:238` +3  | M       | visto  | E018  |
| I47  | Fazer as barras de cinema aparecerem sobre a imagem          | `src/features/video/pages/VideoCinema.tsx:180` +2  | A       | visto  | E018  |
| I48  | Aproveitar o palco preto do Cinema em monitor grande         | `src/features/video/pages/VideoCinema.tsx:184` +1  | M       | visto  | E018  |
| I49  | Restaurar tudo ao clicar em Reset no Cinema                  | `src/features/video/pages/VideoCinema.tsx:55`      | M       | código | E018  |

### video-inspiration (`/video/inspiration`)

| Cód. | Achado                                         | Evidência                                              | Impacto | Como  | Etapa   |
| ---- | ---------------------------------------------- | ------------------------------------------------------ | ------- | ----- | ------- |
| I45  | Tirar a contagem técnica do topo da Inspiração | `src/features/video/pages/VideoInspiration.tsx:232` +1 | B       | visto | backlog |
| I90  | Alargar a busca da Inspiração                  | `src/features/video/pages/VideoInspiration.tsx:241` +1 | M       | visto | backlog |

### video-characters (`/video/characters`)

| Cód. | Achado                                                          | Evidência                                             | Impacto | Como  | Etapa   |
| ---- | --------------------------------------------------------------- | ----------------------------------------------------- | ------- | ----- | ------- |
| I22  | Parar de mostrar personagens de exemplo quando a consulta falha | `src/features/video/pages/CharacterStudio.tsx:97`     | A       | visto | E111    |
| I54  | Chamar de ficha o que Gerar Foto baixa                          | `src/features/video/pages/CharacterStudio.tsx:411` +2 | M       | visto | backlog |
| I74  | Convidar a escolher um personagem quando já existem             | `src/features/video/pages/CharacterStudio.tsx:435` +2 | M       | visto | E100    |
| I75  | Acertar o singular de personagens                               | `src/features/video/pages/CharacterStudio.tsx:205`    | B       | visto | E100    |
| I76  | Abrir personagem e imagem pelo teclado                          | `src/features/video/pages/CharacterStudio.tsx:237` +4 | A       | visto | E132    |

### video-history (`/video/history`)

| Cód. | Achado                                               | Evidência                                          | Impacto | Como   | Etapa          |
| ---- | ---------------------------------------------------- | -------------------------------------------------- | ------- | ------ | -------------- |
| I68  | Usar a largura toda no Histórico de Vídeos           | `src/features/video/pages/VideoHistory.tsx:59` +1  | M       | visto  | E099           |
| I69  | Substituir o gráfico inventado de Atividade          | `src/features/video/pages/VideoHistory.tsx:79` +1  | A       | visto  | E099           |
| I70  | Explicar as cores do gráfico Por Formato             | `src/features/video/pages/VideoHistory.tsx:97` +1  | M       | visto  | E099           |
| I71  | Fazer o cartão de vídeo abrir o vídeo                | `src/features/video/pages/VideoHistory.tsx:161` +1 | M       | visto  | E132           |
| I73  | Separar busca sem resultado de lista vazia           | `src/features/video/pages/VideoHistory.tsx:139` +1 | M       | visto  | E111           |
| I101 | Esperar a pessoa parar de digitar para buscar vídeos | `src/features/video/pages/VideoHistory.tsx:25` +1  | B       | código | fora de escopo |

### settings (`/settings`)

| Cód. | Achado                                                    | Evidência                       | Impacto | Como  | Etapa          |
| ---- | --------------------------------------------------------- | ------------------------------- | ------- | ----- | -------------- |
| O16  | Cabeçalho do Diagnóstico estoura Configurações no celular | `src/pages/Settings.tsx:70` +1  | M       | visto | E021           |
| O111 | Configurações mostra métricas internas a qualquer usuário | `src/pages/Settings.tsx:185` +2 | M       | visto | backlog        |
| O112 | Botão "Testar" cria erro falso no registro do usuário     | `src/pages/Settings.tsx:83` +1  | M       | visto | fora de escopo |
| O113 | Limpar diagnóstico apaga sem confirmar                    | `src/pages/Settings.tsx:54` +1  | B       | visto | E114           |
| O114 | Nível de segurança exibido como código "aal1"             | `src/pages/Settings.tsx:442` +1 | B       | visto | backlog        |
| O115 | Tema: ícone solto de 36px no canto como único controle    | `src/pages/Settings.tsx:396` +1 | B       | visto | E125           |

### organization (`/organization`)

| Cód. | Achado                                                      | Evidência                                                                | Impacto | Como   | Etapa          |
| ---- | ----------------------------------------------------------- | ------------------------------------------------------------------------ | ------- | ------ | -------------- |
| B9   | Marcar a página atual nos links do rodapé do menu           | `src/components/AppSidebar.tsx:412` +3                                   | M       | visto  | E125           |
| B26  | Remover da tela de erro a mensagem técnica em inglês        | `src/components/ModuleErrorBoundary.tsx:60` +2                           | M       | visto  | E117           |
| B80  | Usar o mesmo tamanho nos títulos dos cartões da Organização | `src/features/organization/components/ReplicationStatusPanel.tsx:103` +3 | M       | visto  | E049           |
| B81  | Mostrar nome e e-mail dos membros                           | `src/features/organization/pages/OrganizationPage.tsx:271` +2            | A       | visto  | fora de escopo |
| B82  | Confirmar a remoção de pessoas, convites, regras e vistas   | `src/features/organization/pages/OrganizationPage.tsx:300` +3            | A       | código | E114           |
| B83  | Avisar quando o papel ou o membro muda                      | `src/hooks/use-organization.ts:37` +1                                    | M       | código | E116           |
| B84  | Nomear o botão de remover membro com a pessoa               | `src/features/organization/pages/OrganizationPage.tsx:301` +2            | B       | código | E130           |

### clients (`/clients`)

| Cód. | Achado                                                                      | Evidência                                                      | Impacto | Como   | Etapa          |
| ---- | --------------------------------------------------------------------------- | -------------------------------------------------------------- | ------- | ------ | -------------- |
| O10  | Busca e filtros de clientes e catálogo somem ao voltar ou recarregar        | `src/features/clients/pages/ClientsPage.tsx:49` +3             | A       | visto  | E135           |
| O12  | Botões dos cards de cliente invadem o card vizinho e abrem o cliente errado | `src/features/clients/pages/ClientsPage.tsx:250` +2            | A       | visto  | E006           |
| O22  | Card de cliente com nome longo muda de altura e desalinha os botões         | `src/features/clients/pages/ClientsPage.tsx:240` +2            | M       | visto  | E006           |
| O48  | Contagem de clientes é o 2º maior texto da tela                             | `src/features/clients/pages/ClientsPage.tsx:230`               | B       | visto  | E049           |
| O59  | Clientes e catálogo em erro dizem que não há cadastro                       | `src/features/clients/pages/ClientsPage.tsx:236` +3            | A       | visto  | E109           |
| O60  | Busca sem resultado é tratada como cadastro vazio                           | `src/features/clients/pages/ClientsPage.tsx:235` +3            | A       | visto  | E109           |
| O61  | Vazio de clientes sem orientação nem ação                                   | `src/features/clients/pages/ClientsPage.tsx:236`               | M       | visto  | E070           |
| O83  | Rótulos dos diálogos de cliente e produto sem associação                    | `src/features/clients/pages/ClientsPage.tsx:294` +2            | M       | código | E065           |
| O84  | Rótulo colado no campo nos diálogos de cliente                              | `src/features/clients/pages/ClientsPage.tsx:292` +1            | B       | visto  | E058           |
| O94  | Excluir cliente e contato usa janela do navegador sem citar o nome          | `src/features/clients/pages/ClientsPage.tsx:175` +1            | A       | visto  | E067           |
| O117 | Diálogo de contatos põe o formulário antes dos contatos                     | `src/features/clients/components/ClientContactsDialog.tsx:133` | M       | visto  | feito          |
| O119 | Clientes carrega todos de uma vez numa página de 28 mil px                  | `src/features/clients/pages/ClientsPage.tsx:239`               | M       | visto  | fora de escopo |
| O122 | Clientes e catálogo carregando não reservam o espaço real                   | `src/features/clients/pages/ClientsPage.tsx:234` +2            | M       | visto  | E113           |

### brand (`/clients/:clientId/brand`)

| Cód. | Achado                                                  | Evidência                                               | Impacto | Como   | Etapa   |
| ---- | ------------------------------------------------------- | ------------------------------------------------------- | ------- | ------ | ------- |
| B13  | Tirar do caminho os links que dão em página inexistente | `src/components/Breadcrumbs.tsx:79`                     | M       | visto  | E126    |
| B14  | Deixar um só caminho e um só botão de voltar por tela   | `src/features/dam/pages/BrandGuidelinesPage.tsx:497` +4 | M       | visto  | E127    |
| B64  | Não abrir guia da marca vazio quando a carga falha      | `src/features/dam/pages/BrandGuidelinesPage.tsx:569` +2 | A       | visto  | E112    |
| B65  | Mostrar esqueleto enquanto o guia da marca carrega      | `src/features/dam/pages/BrandGuidelinesPage.tsx:489`    | M       | visto  | E113    |
| B66  | Avisar antes de sair com o guia da marca sem salvar     | `src/features/dam/pages/BrandGuidelinesPage.tsx:563` +1 | A       | visto  | E115    |
| B67  | Quebrar o cabeçalho do guia da marca                    | `src/features/dam/pages/BrandGuidelinesPage.tsx:515` +1 | A       | visto  | E008    |
| B68  | Manter Salvar à vista no guia da marca                  | `src/features/dam/pages/BrandGuidelinesPage.tsx:562`    | M       | visto  | backlog |
| B69  | Traduzir o guia da marca                                | `src/features/dam/pages/BrandGuidelinesPage.tsx:522` +5 | M       | visto  | E142    |
| B70  | Explicar o selo de contraste das cores                  | `src/features/dam/pages/BrandGuidelinesPage.tsx:197` +2 | M       | visto  | E105    |
| B71  | Impedir que a amostra de cor encolha                    | `src/features/dam/pages/BrandGuidelinesPage.tsx:160`    | M       | visto  | backlog |
| B72  | Dar nome aos botões de adicionar e remover da marca     | `src/features/dam/pages/BrandGuidelinesPage.tsx:623` +1 | M       | código | E130    |
| B73  | Empilhar as fontes no celular                           | `src/features/dam/pages/BrandGuidelinesPage.tsx:632`    | M       | código | E139    |
| B74  | Encerrar a espera quando o link da marca falha          | `src/features/dam/pages/BrandGuidelinesPage.tsx:818` +1 | M       | visto  | backlog |
| B75  | Tirar a promessa de revogar o link da marca             | `src/features/dam/pages/BrandGuidelinesPage.tsx:808`    | M       | visto  | backlog |
| B110 | Alinhar o texto do guia e da Documentação à esquerda    | `src/features/dam/pages/BrandGuidelinesPage.tsx:496` +1 | M       | visto  | E106    |

### brand-history (`/clients/:clientId/brand/history`)

| Cód. | Achado                                               | Evidência                                            | Impacto | Como   | Etapa |
| ---- | ---------------------------------------------------- | ---------------------------------------------------- | ------- | ------ | ----- |
| B76  | Pedir confirmação antes de restaurar versão da marca | `src/features/dam/pages/BrandHistoryPage.tsx:231`    | M       | código | E114  |
| B77  | Abrir o Histórico com a versão atual selecionada     | `src/features/dam/pages/BrandHistoryPage.tsx:71` +1  | M       | visto  | E103  |
| B78  | Tirar a altura fixa da lista de versões              | `src/features/dam/pages/BrandHistoryPage.tsx:151` +1 | M       | visto  | E103  |
| B79  | Separar o botão Comparar da linha clicável           | `src/features/dam/pages/BrandHistoryPage.tsx:193` +1 | M       | visto  | E103  |

### dam (`/dam`)

| Cód. | Achado                                                      | Evidência                                                     | Impacto | Como   | Etapa          |
| ---- | ----------------------------------------------------------- | ------------------------------------------------------------- | ------- | ------ | -------------- |
| B1   | Tirar da tecla Esc a função de voltar de página             | `src/components/Breadcrumbs.tsx:36` +3                        | A       | visto  | E122           |
| B2   | Impedir que o conteúdo empurre a página para o lado         | `src/components/AppLayout.tsx:152` +2                         | A       | visto  | E001           |
| B3   | Detectar celular pela media query, não pela largura inflada | `src/hooks/use-mobile.tsx:11` +1                              | A       | visto  | E002           |
| B4   | Impedir que qualquer toque feche o menu do celular          | `src/components/AppLayout.tsx:121`                            | A       | visto  | E123           |
| B5   | Trocar a gaveta feita à mão pelo Sheet no celular           | `src/components/AppLayout.tsx:119` +1                         | M       | visto  | E123           |
| B6   | Dar altura à lista de módulos da barra lateral              | `src/components/AppSidebar.tsx:250` +2                        | A       | visto  | E056           |
| B7   | Levar o menu até o item da tela aberta                      | `src/components/AppSidebar.tsx:290`                           | M       | visto  | E125           |
| B8   | Marcar no menu só o módulo da tela aberta                   | `src/components/AppSidebar.tsx:161`                           | A       | visto  | E125           |
| B10  | Fazer o módulo responder com a barra recolhida              | `src/components/AppSidebar.tsx:165`                           | M       | visto  | E124           |
| B11  | Lembrar a barra lateral recolhida                           | `src/components/AppSidebar.tsx:131` +1                        | M       | visto  | E124           |
| B12  | Traduzir o caminho no topo da página                        | `src/components/Breadcrumbs.tsx:70`                           | A       | visto  | E126           |
| B15  | Incluir na busca rápida todas as páginas do menu            | `src/components/CommandPalette.tsx:35`                        | A       | visto  | E129           |
| B16  | Transformar o aviso de busca rápida em botão                | `src/components/AppSidebar.tsx:351` +2                        | M       | visto  | E129           |
| B17  | Colar o contador de avisos no sino                          | `src/components/NotificationPanel.tsx:241` +2                 | M       | visto  | E128           |
| B18  | Abrir a OS certa ao clicar na notificação                   | `src/components/NotificationPanel.tsx:230`                    | A       | visto  | E128           |
| B19  | Pedir confirmação antes de limpar os avisos                 | `src/components/NotificationPanel.tsx:279` +1                 | M       | código | E114           |
| B21  | Tirar a faixa de conexão de cima do logo e do menu          | `src/components/OnlineIndicator.tsx:20`                       | M       | visto  | E027           |
| B22  | Separar cor e texto de conexão lenta e sem conexão          | `src/components/OnlineIndicator.tsx:25` +1                    | M       | código | backlog        |
| B23  | Mostrar o tour só depois de fechar as boas-vindas           | `src/components/OnboardingDialog.tsx:48` +1                   | M       | visto  | backlog        |
| B24  | Mostrar a descrição inteira dos módulos nas boas-vindas     | `src/components/OnboardingDialog.tsx:96`                      | B       | visto  | backlog        |
| B25  | Dar título acessível às boas-vindas                         | `src/components/OnboardingDialog.tsx:68`                      | B       | código | E136           |
| B27  | Levar a página nova para o topo                             | `src/components/AppLayout.tsx:160`                            | M       | visto  | E134           |
| B28  | Quebrar em linhas o cabeçalho da Biblioteca                 | `src/features/dam/components/DamLibraryHeader.tsx:81` +1      | A       | visto  | E007           |
| B29  | Levar os filtros da Biblioteca para a linha da busca        | `src/features/dam/components/DamLibraryHeader.tsx:104` +3     | A       | visto  | E064           |
| B30  | Não mostrar filtro de tamanho ligado sem ninguém ligar      | `src/features/dam/hooks/use-dam-filters.ts:175` +2            | A       | visto  | E101           |
| B31  | Mostrar o tamanho personalizado no seletor                  | `src/features/dam/components/DamLibraryHeader.tsx:144` +1     | M       | visto  | E101           |
| B32  | Mostrar erro com nova tentativa na Biblioteca               | `src/features/dam/pages/DamLibraryPage.tsx:261` +2            | A       | visto  | E112           |
| B33  | Dar próximo passo quando a Biblioteca está vazia            | `src/features/dam/pages/DamLibraryPage.tsx:261` +1            | M       | visto  | E070           |
| B34  | Fazer a Prévia rápida funcionar ao passar o mouse           | `src/features/dam/pages/DamLibraryPage.tsx:281` +1            | M       | visto  | backlog        |
| B35  | Abrir arquivo pelo teclado                                  | `src/features/dam/components/AssetCard.tsx:28` +1             | A       | visto  | E132           |
| B36  | Transformar os filtros de tipo em botões de verdade         | `src/features/dam/pages/DamLibraryPage.tsx:196` +1            | A       | visto  | E073           |
| B37  | Mostrar o tipo do arquivo em português                      | `src/features/dam/components/AssetCard.tsx:42` +5             | M       | visto  | E142           |
| B38  | Trocar "asset" por "arquivo" nos textos da Biblioteca       | `src/features/dam/components/DamLibraryHeader.tsx:85` +4      | M       | visto  | E142           |
| B39  | Oferecer Logo e Documento ao enviar arquivo                 | `src/features/dam/components/AssetUploadDialog.tsx:317` +2    | A       | visto  | fora de escopo |
| B40  | Nomear os botões de grade e lista                           | `src/features/dam/pages/DamLibraryPage.tsx:178` +1            | M       | visto  | E130           |
| B41  | Impedir que ícone de título encolha                         | `src/features/dam/components/DamLibraryHeader.tsx:84` +1      | M       | visto  | E008           |
| B42  | Unificar a altura dos botões do cabeçalho da Biblioteca     | `src/features/dam/components/SavedSearchesMenu.tsx:274` +2    | B       | visto  | E007           |
| B43  | Subir para 12 px os textos miúdos dos cartões de arquivo    | `src/features/dam/components/AssetCard.tsx:94` +2             | M       | visto  | E044           |
| B44  | Afastar o favorito do X no detalhe do arquivo               | `src/features/dam/components/AssetDetailDrawer.tsx:89` +1     | M       | visto  | E102           |
| B45  | Trazer Baixar para o alto do detalhe                        | `src/features/dam/components/AssetDetailDrawer.tsx:248` +2    | A       | visto  | E102           |
| B46  | Traduzir a situação da leitura de texto                     | `src/features/dam/components/AssetDetailOcrSection.tsx:56` +1 | B       | visto  | E143           |
| B47  | Trocar a confirmação do navegador pela do sistema           | `src/features/dam/components/AssetDetailDrawer.tsx:313` +2    | A       | visto  | E067           |
| B52  | Traduzir Previous e Next da paginação                       | `src/components/ui/pagination.tsx:60` +2                      | M       | visto  | E071           |
| B53  | Tirar o segundo "ir para página" da Biblioteca              | `src/features/dam/pages/DamLibraryPage.tsx:317` +1            | B       | código | E071           |
| B111 | Usar 16 px nos campos no celular                            | `src/features/audit/components/AuditFilters.tsx:217` +1       | M       | visto  | E063           |

### dam-collections (`/dam/collections`)

| Cód. | Achado                                                 | Evidência                                              | Impacto | Como   | Etapa          |
| ---- | ------------------------------------------------------ | ------------------------------------------------------ | ------- | ------ | -------------- |
| B54  | Pôr a coleção aberta no endereço                       | `src/features/dam/pages/DamCollectionsPage.tsx:56`     | A       | visto  | E135           |
| B55  | Tirar o botão de cima da versão nos cartões da coleção | `src/features/dam/pages/DamCollectionsPage.tsx:187` +2 | M       | visto  | backlog        |
| B56  | Permitir achar qualquer arquivo para pôr na coleção    | `src/features/dam/pages/DamCollectionsPage.tsx:226` +1 | A       | código | fora de escopo |
| B57  | Remover o título repetido na coleção aberta            | `src/features/dam/pages/DamCollectionsPage.tsx:149` +1 | B       | visto  | backlog        |
| B58  | Avisar que a coleção foi criada, renomeada ou excluída | `src/features/dam/pages/DamCollectionsPage.tsx:117`    | M       | código | E116           |
| B59  | Dar botão de nova tentativa onde a lista falha         | `src/features/dam/pages/DamCollectionsPage.tsx:256` +2 | M       | visto  | E112           |
| B113 | Mostrar o nome inteiro da coleção ao passar o mouse    | `src/features/dam/pages/DamCollectionsPage.tsx:308`    | M       | visto  | E146           |

### dam-trash (`/dam/trash`)

| Cód. | Achado                                           | Evidência                                        | Impacto | Como   | Etapa |
| ---- | ------------------------------------------------ | ------------------------------------------------ | ------- | ------ | ----- |
| B48  | Mostrar carregamento na Lixeira                  | `src/features/dam/pages/DamTrashPage.tsx:151`    | M       | visto  | E113  |
| B49  | Separar a caixa de seleção da etiqueta de tipo   | `src/features/dam/pages/DamTrashPage.tsx:175` +1 | M       | visto  | E104  |
| B50  | Trazer as ações da Lixeira para junto da seleção | `src/features/dam/pages/DamTrashPage.tsx:92` +2  | M       | visto  | E104  |
| B51  | Usar a mesma paginação na Lixeira                | `src/features/dam/pages/DamTrashPage.tsx:186` +1 | B       | código | E071  |

### dam-preview (`/dam/preview`)

| Cód. | Achado                                           | Evidência                                             | Impacto | Como  | Etapa |
| ---- | ------------------------------------------------ | ----------------------------------------------------- | ------- | ----- | ----- |
| B60  | Encaixar o Preview na altura da janela           | `src/features/dam/pages/DamPreviewPage.tsx:350` +2    | A       | visto | E009  |
| B61  | Tirar a ficha do arquivo de cima da imagem       | `src/features/dam/components/PreviewStage.tsx:164` +1 | M       | visto | E009  |
| B62  | Empilhar os filtros do Preview no celular        | `src/features/dam/components/PreviewSidebar.tsx:55`   | M       | visto | E139  |
| B63  | Usar o mesmo nome e tamanho de título no Preview | `src/features/dam/pages/DamPreviewPage.tsx:363` +2    | M       | visto | E046  |

### integrations (`/integrations`)

| Cód. | Achado                                           | Evidência                                                             | Impacto | Como   | Etapa |
| ---- | ------------------------------------------------ | --------------------------------------------------------------------- | ------- | ------ | ----- |
| B20  | Tirar a repetição "OS OS-" dos números de ordem  | `src/features/integrations/components/OsWebhookQueueTable.tsx:90`     | M       | visto  | E142  |
| B85  | Pôr os acentos na tela de Integrações            | `src/features/integrations/pages/IntegrationsPage.tsx:18` +4          | A       | visto  | E141  |
| B86  | Não mostrar zero enquanto carrega ou falha       | `src/features/integrations/components/OsWebhookQueueTab.tsx:43` +2    | A       | visto  | E112  |
| B87  | Encurtar o topo de Integrações                   | `src/features/integrations/components/OsWebhookQueueTab.tsx:68` +2    | M       | visto  | E094  |
| B88  | Fazer cada evento caber em uma linha             | `src/features/integrations/components/OsWebhookQueueTable.tsx:108` +3 | M       | visto  | E094  |
| B89  | Alinhar as margens laterais de Integrações       | `src/features/integrations/pages/IntegrationsPage.tsx:14` +1          | B       | visto  | E094  |
| B90  | Avisar o que fazer sem citar nome de variável    | `src/features/integrations/components/OsWebhookQueueTab.tsx:59` +1    | M       | código | E117  |
| B91  | Guardar aba e filtros de Integrações no endereço | `src/features/integrations/pages/IntegrationsPage.tsx:25` +1          | M       | código | E135  |

### audit (`/audit`)

| Cód. | Achado                                                 | Evidência                                                     | Impacto | Como   | Etapa   |
| ---- | ------------------------------------------------------ | ------------------------------------------------------------- | ------- | ------ | ------- |
| B92  | Consertar o limpar filtros da Auditoria                | `src/features/audit/hooks/use-audit-filters.ts:79` +1         | A       | visto  | E135    |
| B93  | Mostrar erro na Auditoria em vez de "Nenhum resultado" | `src/features/audit/pages/AuditLogPage.tsx:123` +1            | A       | visto  | E112    |
| B94  | Recolher os filtros técnicos da Auditoria              | `src/features/audit/components/AuditFilters.tsx:89` +3        | M       | visto  | E095    |
| B95  | Caber o texto dentro dos filtros da Auditoria          | `src/features/audit/components/AuditFilters.tsx:214` +2       | M       | visto  | E095    |
| B96  | Traduzir ação e tabela na Auditoria                    | `src/features/audit/pages/AuditLogPage.tsx:367` +6            | A       | visto  | E143    |
| B97  | Mostrar o que mudou na lista da Auditoria              | `src/features/audit/pages/AuditLogPage.tsx:343` +1            | A       | visto  | feito   |
| B98  | Deixar uma só forma de abrir o evento                  | `src/features/audit/pages/AuditLogPage.tsx:386` +1            | M       | visto  | backlog |
| B99  | Reduzir o título da Auditoria e da Organização         | `src/features/audit/pages/AuditLogPage.tsx:182` +3            | M       | visto  | E048    |
| B100 | Dizer em palavras os atalhos da Auditoria              | `src/features/audit/pages/AuditLogPage.tsx:197` +2            | B       | visto  | backlog |
| B101 | Ligar "a partir dos filtros" só quando houver filtro   | `src/features/audit/components/AuditAlertsManager.tsx:101`    | B       | visto  | backlog |
| B102 | Explicar quando não há regras de alerta                | `src/features/audit/components/AuditAlertsManager.tsx:159`    | B       | código | backlog |
| B103 | Compactar o cartão de regra de alerta                  | `src/features/audit/components/AuditAlertsManager.tsx:209` +1 | B       | visto  | backlog |
| B106 | Voltar da Auditoria na mesma página da lista           | `src/features/audit/hooks/use-audit-filters.ts:60`            | M       | código | E135    |
| B112 | Aumentar os alvos menores que 24 px                    | `src/features/audit/pages/AuditLogPage.tsx:374` +2            | M       | visto  | E140    |

### audit-event (`/audit/event/:eventId`)

| Cód. | Achado                                               | Evidência                                                  | Impacto | Como  | Etapa |
| ---- | ---------------------------------------------------- | ---------------------------------------------------------- | ------- | ----- | ----- |
| B104 | Tirar o fundo rosa da linha atual do evento          | `src/features/audit/pages/AuditEventDetailPage.tsx:309` +1 | M       | visto | E101  |
| B105 | Separar "não encontrado" de falha de carga no evento | `src/features/audit/pages/AuditEventDetailPage.tsx:160` +1 | M       | visto | E112  |

### docs (`/docs`)

| Cód. | Achado                                         | Evidência                              | Impacto | Como  | Etapa |
| ---- | ---------------------------------------------- | -------------------------------------- | ------- | ----- | ----- |
| B107 | Desenhar as tabelas da Documentação            | `src/pages/ArchitectureDocs.tsx:26`    | M       | visto | E106  |
| B108 | Tirar as crases do código na Documentação      | `src/pages/ArchitectureDocs.tsx:25`    | B       | visto | E106  |
| B109 | Deixar um título e uma rolagem na Documentação | `src/pages/ArchitectureDocs.tsx:12` +2 | M       | visto | E106  |

### Transversais: Tipografia e proporção

| Cód. | Achado                                                             | Evidência                                                             | Impacto | Como   | Etapa   |
| ---- | ------------------------------------------------------------------ | --------------------------------------------------------------------- | ------- | ------ | ------- |
| T1   | Subir para 12px todo texto de 7, 8 e 9px                           | `src/features/dam/components/BrandPreviewCard.tsx:89` +5              | A       | visto  | E043    |
| T2   | Subir para 12px todo texto de 10px                                 | `src/features/mockup/components/EditorRightPanel.tsx:207` +5          | A       | visto  | E044    |
| T3   | Subir para 12px todo texto de 11px                                 | `src/components/AppSidebar.tsx:183` +4                                | M       | visto  | E045    |
| T4   | Trocar o tamanho quebrado do calendário por text-xs                | `src/components/ui/calendar.tsx:31`                                   | B       | código | E076    |
| T5   | Definir a escala de texto por papel no Tailwind                    | `tailwind.config.ts:23` +2                                            | A       | visto  | E029    |
| T6   | Usar 14px no corpo da lista de ordens de serviço                   | `src/features/service-orders/pages/ServiceOrderList.tsx:507` +1       | A       | visto  | E077    |
| T7   | Usar 14px no corpo dos cartões de prompt e histórico do Magic Up   | `src/features/magic-up/pages/MagicUpHistory.tsx:578` +2               | M       | visto  | backlog |
| T8   | Usar 14px no corpo do painel de cliente na aprovação pública       | `src/features/mockup/pages/ClientApprovalPage.tsx:206` +1             | A       | visto  | E093    |
| T9   | Usar uma constante única de 12px nos eixos e legendas dos gráficos | `src/features/catalog/components/CatalogAnalytics.tsx:139` +6         | M       | visto  | E053    |
| T10  | Subir para 20px os títulos de página de 14px                       | `src/features/magic-up/pages/MagicUpGenerate.tsx:142` +8              | A       | visto  | E046    |
| T11  | Subir para 20px os títulos de 16 e 18px                            | `src/features/service-orders/components/ServiceOrderTopBar.tsx:70` +3 | M       | visto  | E047    |
| T12  | Reduzir para 24px os títulos de 30px                               | `src/features/clients/pages/ClientsPage.tsx:206` +4                   | M       | visto  | E048    |
| T13  | Unificar o peso dos títulos de página                              | `src/features/catalog/pages/CatalogPage.tsx:158` +3                   | M       | visto  | E048    |
| T14  | Corrigir o segundo H1 de 36px na documentação                      | `src/pages/ArchitectureDocs.tsx:25` +2                                | M       | visto  | E106    |
| T15  | Impedir que o cabeçalho da Biblioteca esprema o título             | `src/features/dam/components/DamLibraryHeader.tsx:81` +2              | A       | visto  | E007    |
| T16  | Reduzir o título padrão de card de 24 para 16px                    | `src/components/ui/card.tsx:27` +3                                    | M       | visto  | E049    |
| T17  | Unificar o tamanho dos títulos de seção                            | `src/features/mockup/components/EditorRightPanel.tsx:207` +3          | M       | visto  | E050    |
| T18  | Reduzir para 24px os números do painel de OS                       | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:126` +1  | M       | visto  | E069    |
| T19  | Padronizar o número de destaque em um componente                   | `src/features/dashboard/components/StatCard.tsx:34` +6                | M       | visto  | E069    |
| T20  | Alinhar dígitos com tabular-nums nos indicadores e tabelas         | `src/features/catalog/components/CatalogAnalytics.tsx:65` +4          | B       | visto  | E069    |
| T21  | Trocar a fonte mono por Inter em textos que não são código         | `src/features/magic-up/pages/MagicUpPrompts.tsx:367` +4               | A       | visto  | E051    |
| T22  | Unificar os rótulos em maiúsculas em uma única receita             | `src/features/mockup/components/EditorRightPanel.tsx:207` +4          | M       | visto  | E050    |
| T23  | Usar Inter em títulos pequenos de card e lista                     | `src/index.css:186`                                                   | M       | visto  | E049    |
| T24  | Dar função clara a bold e semibold em Inter e JetBrains Mono       | `index.html:22` +3                                                    | M       | visto  | E052    |
| T25  | Remover o peso 300 e enxugar as fontes declaradas                  | `index.html:18` +1                                                    | B       | visto  | E052    |
| T26  | Definir fonte de reserva do sistema para Inter                     | `src/index.css:61` +3                                                 | B       | visto  | E052    |
| T27  | Eliminar a família font-body sem uso                               | `tailwind.config.ts:26` +2                                            | B       | visto  | E052    |
| T28  | Abrir a entrelinha de parágrafos de 12px                           | `src/features/magic-up/pages/MagicUpHistory.tsx:578` +2               | M       | visto  | backlog |
| T29  | Usar 16px no componente Textarea no celular                        | `src/components/ui/textarea.tsx:12` +2                                | A       | visto  | E063    |
| T30  | Trocar campos nativos por Input, Select e Textarea do sistema      | `src/features/magic-up/pages/MagicUpHistory.tsx:356` +7               | A       | visto  | E062    |
| T31  | Remover text-xs dos campos que usam o Input do sistema             | `src/features/audit/components/AuditFilters.tsx:217` +4               | M       | visto  | E063    |
| T32  | Criar o tamanho de 32px no Button e aposentar 16 a 28px            | `src/components/ui/button.tsx:21` +5                                  | A       | visto  | E059    |
| T33  | Padronizar os seletores de 28px                                    | `src/features/dam/components/AssetAuditTrail.tsx:305` +5              | B       | visto  | backlog |
| T34  | Igualar a altura do campo de busca em 40px                         | `src/features/magic-up/pages/MagicUpHistory.tsx:356` +3               | M       | visto  | E064    |
| T35  | Alinhar a altura de busca, filtros e botões na mesma linha         | `src/features/service-orders/pages/ServiceOrderList.tsx:339` +3       | M       | visto  | E064    |
| T36  | Dar altura padrão aos botões nativos                               | `src/features/video/pages/VideoInspiration.tsx:262` +3                | M       | visto  | E061    |
| T37  | Reduzir os ícones de 32px dos títulos                              | `src/features/clients/pages/ClientsPage.tsx:207` +2                   | M       | visto  | E048    |
| T38  | Subir para 16px os ícones de 10 a 14px ao lado de texto            | `src/features/service-orders/pages/ServiceOrderList.tsx:509` +4       | M       | visto  | E054    |
| T39  | Remover tamanhos de ícone que o Button ignora                      | `src/components/ui/button.tsx:8` +3                                   | B       | visto  | E054    |
| T40  | Reduzir a miniatura de arquivo desproporcional na OS               | `src/features/service-orders/components/ArtUploadField.tsx:119`       | B       | visto  | E081    |
| T41  | Reduzir os emojis de 48 e 30px no estúdio de personagens           | `src/features/video/pages/CharacterStudio.tsx:323` +1                 | B       | visto  | E100    |
| T42  | Reduzir a marca do menu para 18px                                  | `src/components/AppSidebar.tsx:240` +1                                | M       | visto  | E056    |
| T43  | Compactar o rodapé do menu para mostrar mais itens                 | `src/components/AppSidebar.tsx:312` +2                                | A       | visto  | E056    |
| T44  | Compactar os itens de grupo do menu                                | `src/components/AppSidebar.tsx:182` +1                                | M       | visto  | E056    |
| T45  | Manter o menu recolhido no celular                                 | `src/hooks/use-mobile.tsx:11` +2                                      | A       | visto  | E002    |
| T46  | Usar o componente Avatar no rodapé do menu                         | `src/components/AppSidebar.tsx:316` +1                                | B       | visto  | E056    |
| T47  | Subir para 16px o espaçamento interno dos cards de 12px            | `src/features/magic-up/pages/MagicUpHistory.tsx:232` +5               | M       | visto  | E049    |
| T48  | Unificar margem e largura máxima das páginas                       | `src/features/catalog/pages/CatalogPage.tsx:149` +6                   | M       | visto  | E068    |
| T49  | Dar margem lateral ao catálogo                                     | `src/features/catalog/pages/CatalogPage.tsx:149`                      | M       | visto  | E023    |
| T50  | Reduzir as larguras de modal a 4 tamanhos                          | `src/features/dam/components/AssetUploadDialog.tsx:240` +6            | B       | visto  | E066    |
| T51  | Limitar a altura do modal no componente base                       | `src/components/ui/dialog.tsx:39` +4                                  | M       | visto  | E066    |
| T52  | Abrir a entrelinha do título de modal                              | `src/components/ui/dialog.tsx:73` +1                                  | B       | visto  | E066    |
| T53  | Baixar a altura das linhas de tabela                               | `src/components/ui/table.tsx:77` +2                                   | A       | visto  | E075    |
| T54  | Reduzir os gráficos do catálogo para mostrar produtos              | `src/features/catalog/pages/CatalogPage.tsx:150` +2                   | A       | visto  | E090    |
| T55  | Compactar o topo do histórico do Magic Up                          | `src/features/magic-up/pages/MagicUpHistory.tsx:232` +2               | A       | visto  | E091    |
| T56  | Compactar o topo da fila de integrações                            | `src/features/integrations/components/IntegrationQueueTab.tsx:203` +2 | A       | visto  | E094    |
| T57  | Compactar cabeçalho e filtros da auditoria                         | `src/features/audit/pages/AuditLogPage.tsx:182` +2                    | M       | visto  | E095    |
| T58  | Compactar o formulário acima da lista de estilos                   | `src/features/magic-up/pages/MagicUpStyles.tsx:121` +1                | M       | visto  | E097    |
| T59  | Subir a grade da Biblioteca de assets                              | `src/features/dam/pages/DamLibraryPage.tsx:133` +1                    | A       | visto  | E007    |
| T60  | Baixar os indicadores do histórico de vídeos                       | `src/features/video/pages/VideoHistory.tsx:78` +1                     | M       | visto  | E099    |
| T61  | Baixar os indicadores dos rascunhos                                | `src/features/mockup/pages/MockupDrafts.tsx:109` +1                   | M       | visto  | E087    |
| T62  | Mostrar 7 ordens de serviço sem rolar                              | `src/features/service-orders/pages/ServiceOrderList.tsx:491` +2       | A       | visto  | E077    |
| T63  | Compactar a trilha de navegação no topo                            | `src/components/AppLayout.tsx:154` +1                                 | M       | visto  | E057    |
| T64  | Aproximar o topo da página no celular                              | `src/components/AppLayout.tsx:129` +2                                 | M       | visto  | E057    |

### Transversais: Cor e forma

| Cód. | Achado                                                          | Evidência                                                               | Impacto | Como   | Etapa   |
| ---- | --------------------------------------------------------------- | ----------------------------------------------------------------------- | ------- | ------ | ------- |
| C1   | Escurecer a cor primária do tema claro                          | `src/index.css:100` +3                                                  | A       | visto  | E030    |
| C2   | Fazer gradientes e brilho herdarem os tokens de cor             | `src/index.css:133` +3                                                  | A       | visto  | E031    |
| C3   | Clarear a ponta roxa do gradiente primário no escuro            | `src/index.css:53` +1                                                   | B       | código | E031    |
| C4   | Subir o contraste do anel de foco no tema claro                 | `src/index.css:123` +2                                                  | M       | código | E030    |
| C5   | Escurecer o texto suave do tema claro                           | `src/index.css:107` +1                                                  | A       | visto  | E032    |
| C6   | Clarear o texto suave do tema escuro                            | `src/index.css:25` +1                                                   | M       | visto  | E032    |
| C7   | Escurecer o fundo destrutivo do tema escuro                     | `src/index.css:30` +2                                                   | M       | visto  | E033    |
| C8   | Separar o vermelho de texto do vermelho de fundo                | `src/components/AppSidebar.tsx:433` +3                                  | A       | visto  | E033    |
| C9   | Clarear o texto do selo secundário no escuro                    | `src/index.css:22` +1                                                   | M       | visto  | E033    |
| C10  | Trocar o texto claro sobre rosa por texto escuro no tema escuro | `src/index.css:28` +3                                                   | A       | visto  | E033    |
| C11  | Alinhar o verde de sucesso do tema claro                        | `src/index.css:115` +2                                                  | M       | visto  | E034    |
| C12  | Alinhar o âmbar de alerta do tema claro                         | `src/index.css:118` +3                                                  | M       | código | E034    |
| C13  | Corrigir o texto sobre verde cheio no tema escuro               | `src/index.css:34` +1                                                   | M       | código | E034    |
| C14  | Dar contraste à borda dos campos                                | `src/index.css:40` +4                                                   | A       | visto  | E035    |
| C15  | Corrigir o contraste dos selos de situação da OS                | `src/features/service-orders/hooks/use-service-orders.ts:466` +3        | A       | visto  | E036    |
| C16  | Tirar a opacidade dos textos do menu lateral                    | `src/components/AppSidebar.tsx:183` +3                                  | A       | visto  | E055    |
| C17  | Tirar a opacidade do texto suave                                | `src/features/service-orders/pages/ServiceOrderList.tsx:523` +2         | A       | visto  | E055    |
| C18  | Tirar a opacidade do texto em primária                          | `src/features/dashboard/components/StatCard.tsx:42`                     | M       | visto  | E055    |
| C19  | Trocar o texto das etiquetas em rosa e roxo translúcidos        | `src/features/video/pages/VideoInspiration.tsx:293` +3                  | A       | visto  | E025    |
| C20  | Devolver o texto dos botões Sugerir e Limpar Fundo              | `src/features/mockup/components/EditorRightPanel.tsx:362` +1            | A       | visto  | E024    |
| C21  | Corrigir o botão Criar O.S. no tema escuro                      | `src/features/mockup/components/EditorTopBar.tsx:98`                    | A       | visto  | E024    |
| C22  | Usar o verde oficial no estado de vista aprovada                | `src/features/mockup/components/EditorRightPanel.tsx:726` +4            | M       | visto  | E072    |
| C23  | Unificar o verde do botão Aprovar                               | `src/features/mockup/pages/ClientApprovalPage.tsx:424` +1               | A       | visto  | E060    |
| C24  | Aumentar o contraste do selo de nota nas cores da marca         | `src/features/dam/components/BrandPreviewCard.tsx:95` +2                | B       | visto  | E072    |
| C25  | Tirar o rosa cheio do item atual e selecionado                  | `src/features/audit/pages/AuditEventDetailPage.tsx:309` +3              | M       | visto  | E101    |
| C26  | Corrigir o botão em gradiente com texto branco                  | `src/features/video/pages/CharacterStudio.tsx:414`                      | M       | código | E060    |
| C27  | Usar a cor de link nos atalhos dos avisos do vídeo              | `src/features/video/pages/VideoNew.tsx:331` +2                          | B       | código | backlog |
| C28  | Dar às situações da OS as mesmas cores no gráfico e nos selos   | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:46` +3     | A       | visto  | E083    |
| C29  | Corrigir as cores de situação no PDF do cliente                 | `src/features/service-orders/lib/ClientSummaryPdf.ts:23` +2             | M       | código | E083    |
| C30  | Pintar Entregue de verde e Pendente de âmbar nas filas          | `src/features/integrations/components/IntegrationQueueTable.tsx:27` +2  | M       | visto  | E094    |
| C31  | Trocar o verde cru pelo token de sucesso                        | `src/features/organization/components/DbHealthPanel.tsx:62` +4          | A       | visto  | E072    |
| C32  | Trocar o âmbar e o amarelo crus pelo token de alerta            | `src/features/organization/components/DbHealthPanel.tsx:66` +3          | A       | visto  | E072    |
| C33  | Trocar o vermelho cru pelo token destrutivo                     | `src/features/magic-up/pages/MagicUpStyles.tsx:154` +3                  | M       | visto  | E072    |
| C34  | Criar o token de informação                                     | `src/features/organization/components/DbHealthPanel.tsx:64` +2          | M       | visto  | E034    |
| C35  | Reduzir as cores dos tipos de incidente à gravidade             | `src/features/organization/components/RecentIncidentsPanel.tsx:75` +2   | M       | código | E072    |
| C36  | Usar uma cor só para favorito                                   | `src/components/ProjectCard.tsx:67` +3                                  | B       | código | backlog |
| C37  | Tirar os vermelhos crus do aviso de erro                        | `src/components/ui/toast.tsx:77`                                        | B       | código | E072    |
| C38  | Padronizar o véu escuro atrás de janelas                        | `src/components/ui/dialog.tsx:22` +4                                    | B       | código | backlog |
| C39  | Criar os tokens de cor de gráfico                               | `src/features/catalog/components/CatalogAnalytics.tsx:18` +3            | M       | visto  | E037    |
| C40  | Tornar visível a quarta fatia do gráfico de formatos            | `src/features/video/pages/VideoHistory.tsx:55`                          | B       | código | E037    |
| C41  | Registrar as cores de situação no Tailwind                      | `src/features/service-orders/hooks/use-service-orders.ts:457` +2        | B       | código | E036    |
| C42  | Apagar tokens e utilitários sem uso                             | `src/index.css:55` +5                                                   | B       | código | backlog |
| C43  | Apagar o App.css do modelo inicial                              | `src/App.css:1`                                                         | B       | código | backlog |
| C44  | Fazer os controles nativos seguirem o tema do app               | `index.html:10` +1                                                      | A       | visto  | E026    |
| C45  | Aplicar o tema antes da primeira pintura                        | `src/components/ThemeProvider.tsx:25` +1                                | M       | visto  | E042    |
| C46  | Ligar os avisos ao tema do app                                  | `src/components/ui/sonner.tsx:1` +1                                     | M       | visto  | E074    |
| C47  | Atualizar a cor da barra do navegador com o tema                | `index.html:9`                                                          | B       | código | E042    |
| C48  | Dizer em texto a saúde das rotinas                              | `src/features/organization/components/MaintenanceFailuresPanel.tsx:229` | M       | código | backlog |
| C49  | Identificar avisos não lidos sem depender da cor                | `src/components/NotificationPanel.tsx:141` +1                           | M       | código | E128    |
| C50  | Marcar com ícone os números fora do limite                      | `src/features/organization/components/DbHealthPanel.tsx:186` +1         | B       | código | backlog |
| C51  | Fechar a escala de cantos em 4, 8 e 12                          | `tailwind.config.ts:93` +2                                              | M       | visto  | E038    |
| C52  | Trocar os cantos de 16 e 24 por 12                              | `src/components/RouteErrorBoundary.tsx:45` +2                           | B       | visto  | E038    |
| C53  | Trocar os raios avulsos pela escala                             | `src/features/dashboard/components/DashboardWidgets.tsx:186` +2         | B       | código | E038    |
| C54  | Reduzir as sombras aos 3 tokens do projeto                      | `src/components/ui/card.tsx:9` +4                                       | M       | visto  | E039    |
| C55  | Substituir a sombra que não existe nos cartões de arquivo       | `src/features/dam/components/AssetCard.tsx:34` +1                       | B       | código | backlog |
| C56  | Ligar a animação de entrada da auditoria ou removê-la           | `src/features/audit/pages/AuditLogPage.tsx:297`                         | B       | código | backlog |
| C57  | Dar ao sino o tamanho dos outros ícones                         | `src/components/NotificationPanel.tsx:241`                              | M       | visto  | E128    |
| C58  | Fazer o cursor do código de verificação piscar                  | `src/components/ui/input-otp.tsx:51`                                    | B       | código | backlog |
| C59  | Corrigir a camada das áreas de gravação no canvas               | `src/features/mockup/components/MockupCanvas.tsx:285` +1                | B       | código | backlog |
| C60  | Trocar o contorno tracejado que não existe no modo de edição    | `src/components/DashboardWidgetWrapper.tsx:39`                          | B       | código | backlog |
| C61  | Remover o brilho de fundo que não aparece no login              | `src/components/AuthLeftPanel.tsx:40`                                   | B       | código | backlog |
| C62  | Usar borda de 1 px nos cartões de escolha                       | `src/features/video/pages/VideoNew.tsx:484` +2                          | B       | visto  | backlog |
| C63  | Reduzir as bordas em primária a dois valores                    | `src/features/mockup/components/EditorRightPanel.tsx:726` +2            | B       | código | backlog |
| C64  | Usar uma só cor de divisória                                    | `src/components/MockupListItem.tsx:40`                                  | B       | código | backlog |
| C65  | Criar a escala nomeada de camadas                               | `src/components/AppLayout.tsx:99` +4                                    | M       | código | E040    |
| C66  | Separar o botão de voltar ao topo do painel de exportação       | `src/components/ScrollToTop.tsx:22` +1                                  | B       | código | E027    |
| C67  | Usar uma só opacidade para desativado                           | `src/components/ui/button.tsx:8` +3                                     | B       | código | backlog |
| C68  | Reduzir o desfoque de fundo a um valor                          | `src/features/service-orders/pages/ServiceOrderList.tsx:303` +2         | B       | código | backlog |
| C69  | Trazer as durações para 200 ms                                  | `src/components/MockupListItem.tsx:55` +4                               | M       | código | E041    |
| C70  | Usar uma só curva de movimento                                  | `src/components/ColumnSelector.tsx:135` +3                              | B       | código | E041    |
| C71  | Encurtar a entrada em cascata das listas                        | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:330` +3    | M       | código | E041    |
| C72  | Parar a animação contínua dos estados vazios                    | `src/components/EmptyState.tsx:30` +2                                   | B       | código | E070    |
| C73  | Animar só a propriedade que muda                                | `src/components/AppLayout.tsx:152` +2                                   | B       | código | E041    |

### Transversais: Espaço e layout

| Cód. | Achado                                                        | Evidência                                                             | Impacto | Como   | Etapa |
| ---- | ------------------------------------------------------------- | --------------------------------------------------------------------- | ------- | ------ | ----- |
| L1   | Permitir que a área principal encolha (min-w-0)               | `src/components/AppLayout.tsx:152` +2                                 | A       | visto  | E001  |
| L2   | Decidir celular pela media query, não por innerWidth          | `src/hooks/use-mobile.tsx:11` +2                                      | A       | visto  | E002  |
| L3   | Descontar a faixa do breadcrumb nas telas de altura cheia     | `src/features/mockup/pages/MockupNew.tsx:90` +13                      | A       | visto  | E003  |
| L4   | Tirar min-h-screen das páginas dentro do casco                | `src/features/service-orders/pages/ServiceOrderList.tsx:301` +4       | M       | visto  | E003  |
| L5   | Reduzir a faixa do breadcrumb de 64 para 40px                 | `src/components/Breadcrumbs.tsx:55` +1                                | M       | visto  | E057  |
| L6   | Alinhar o breadcrumb à margem do conteúdo                     | `src/components/Breadcrumbs.tsx:55` +2                                | M       | visto  | E057  |
| L7   | Não desenhar a faixa vazia no Dashboard                       | `src/components/AppLayout.tsx:154` +1                                 | B       | visto  | E057  |
| L8   | Compactar o rodapé fixo do menu lateral                       | `src/components/AppSidebar.tsx:312` +4                                | A       | visto  | E056  |
| L9   | Rolar o menu até o item da tela atual                         | `src/components/AppSidebar.tsx:250` +1                                | M       | visto  | E125  |
| L10  | Abrir o módulo certo ao navegar por fora do menu              | `src/components/AppSidebar.tsx:133` +1                                | A       | visto  | E125  |
| L11  | Parar de marcar o Dashboard em todas as telas                 | `src/components/AppSidebar.tsx:161`                                   | M       | visto  | E125  |
| L12  | Fazer o menu recolhido navegar                                | `src/components/AppSidebar.tsx:165` +1                                | A       | visto  | E124  |
| L13  | Lembrar o menu recolhido entre visitas                        | `src/components/AppSidebar.tsx:131`                                   | M       | visto  | E124  |
| L14  | Manter o menu do celular aberto ao tocar num módulo           | `src/components/AppLayout.tsx:121`                                    | A       | visto  | E123  |
| L15  | Tirar o botão de menu de cima do cabeçalho fixo no celular    | `src/components/AppLayout.tsx:99` +1                                  | M       | visto  | E027  |
| L16  | Encurtar o topo no celular                                    | `src/components/AppLayout.tsx:129` +2                                 | M       | visto  | E057  |
| L17  | Criar um contêiner de página único                            | `src/pages/Dashboard.tsx:216` +6                                      | A       | visto  | E068  |
| L18  | Centralizar ou alargar Dashboard e histórico de vídeo         | `src/pages/Dashboard.tsx:216` +1                                      | M       | visto  | E088  |
| L19  | Alinhar o cabeçalho ao corpo da tela                          | `src/pages/Settings.tsx:387` +5                                       | M       | visto  | E068  |
| L20  | Usar a largura da tela na lista de Ordens de Serviço          | `src/features/service-orders/pages/ServiceOrderList.tsx:454`          | M       | visto  | E077  |
| L21  | Dar margem lateral ao Catálogo                                | `src/features/catalog/pages/CatalogPage.tsx:149`                      | M       | visto  | E023  |
| L22  | Colocar o título do Catálogo antes dos gráficos               | `src/features/catalog/pages/CatalogPage.tsx:150` +1                   | A       | visto  | E090  |
| L23  | Igualar a margem lateral de Integrações                       | `src/features/integrations/pages/IntegrationsPage.tsx:14` +1          | B       | visto  | E094  |
| L24  | Igualar a altura do título entre as telas                     | `src/pages/DashboardWidgetsPage.tsx:92` +3                            | M       | visto  | E068  |
| L25  | Quebrar a linha de botões do card de cliente                  | `src/features/clients/pages/ClientsPage.tsx:250` +1                   | A       | visto  | E006  |
| L26  | Deixar a barra de ações da Biblioteca quebrar linha           | `src/features/dam/components/DamLibraryHeader.tsx:81` +2              | A       | visto  | E007  |
| L27  | Impedir que ações espremam o título da página                 | `src/features/dam/components/DamLibraryHeader.tsx:83` +1              | M       | visto  | E008  |
| L28  | Descontar o menu de 240px nos pontos de quebra                | `src/components/AppLayout.tsx:152` +3                                 | A       | visto  | E138  |
| L29  | Aumentar as colunas das grades em telas largas                | `src/features/mockup/pages/MockupDrafts.tsx:156` +7                   | M       | visto  | E138  |
| L30  | Encurtar o card Evolução Mensal ao gráfico                    | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:229` +1  | M       | visto  | E082  |
| L31  | Equilibrar as colunas do histórico da marca                   | `src/features/dam/pages/BrandHistoryPage.tsx:148` +2                  | M       | visto  | E103  |
| L32  | Aproveitar a largura no formulário de estilo                  | `src/features/magic-up/pages/MagicUpStyles.tsx:121`                   | M       | visto  | E097  |
| L33  | Compactar os cartões da fila de jobs                          | `src/features/magic-up/pages/MagicUpJobs.tsx:180` +1                  | M       | visto  | E098  |
| L34  | Preencher o Comparador antes da escolha                       | `src/features/mockup/pages/MockupCompare.tsx:198`                     | M       | visto  | E096  |
| L35  | Mostrar um só aviso no Comparador vazio                       | `src/features/mockup/pages/MockupCompare.tsx:180` +1                  | M       | visto  | E096  |
| L36  | Trocar o convite do Character Studio quando já há personagens | `src/features/video/pages/CharacterStudio.tsx:435` +1                 | M       | visto  | E100  |
| L37  | Tirar o segundo breadcrumb das telas de marca                 | `src/features/dam/pages/BrandGuidelinesPage.tsx:497` +2               | M       | visto  | E127  |
| L38  | Traduzir os rótulos do breadcrumb                             | `src/components/Breadcrumbs.tsx:70` +1                                | A       | visto  | E126  |
| L39  | Deixar um só botão Voltar por tela                            | `src/components/BackButton.tsx:16` +6                                 | M       | visto  | E127  |
| L40  | Trocar gap-1.5 por gap-2 em botões e linhas com ícone         | `src/features/catalog/pages/CatalogPage.tsx:172` +2                   | M       | visto  | E058  |
| L41  | Unificar o recuo das etiquetas                                | `src/features/service-orders/components/StatusHistoryPanel.tsx:63` +2 | M       | visto  | E058  |
| L42  | Trocar o espaço rótulo–campo de 6 para 8px                    | `src/features/mockup/pages/MockupCompare.tsx:170` +2                  | B       | visto  | E058  |
| L43  | Trocar recuos de 10px por 8 ou 12px                           | `src/components/AppSidebar.tsx:169` +2                                | B       | visto  | E058  |
| L44  | Padronizar o padding dos cards                                | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:188` +2  | M       | visto  | E049  |
| L45  | Padronizar o respiro dos estados vazios                       | `src/components/EmptyState.tsx:24` +2                                 | M       | visto  | E070  |
| L46  | Usar um token para a largura do menu                          | `src/components/AppLayout.tsx:152` +1                                 | B       | visto  | E003  |
| L47  | Tirar a rolagem dentro de rolagem na galeria do gerador       | `src/features/magic-up/components/InspirationGallery.tsx:65`          | M       | visto  | E012  |
| L48  | Aumentar a janela de Entregas do Mês                          | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:295`     | M       | visto  | E082  |
| L49  | Reduzir os tamanhos de janela a três                          | `src/components/ui/dialog.tsx:39` +6                                  | M       | visto  | E066  |
| L50  | Ajustar a janela de auditoria ao conteúdo                     | `src/features/audit/components/AuditDiffDialog.tsx:28`                | B       | visto  | E066  |
| L51  | Usar uma só região principal por página                       | `src/features/dam/pages/DamPreviewPage.tsx:435` +1                    | B       | código | E137  |

### Transversais: Componentes e estados

| Cód. | Achado                                                           | Evidência                                                               | Impacto | Como   | Etapa   |
| ---- | ---------------------------------------------------------------- | ----------------------------------------------------------------------- | ------- | ------ | ------- |
| K1   | Fazer o Esc fechar só o modal, sem sair da tela                  | `src/components/Breadcrumbs.tsx:36` +1                                  | A       | visto  | E122    |
| K2   | Manter o menu do celular aberto ao tocar num módulo              | `src/components/AppLayout.tsx:121` +1                                   | A       | visto  | E123    |
| K3   | Permitir sair da conta pelo celular                              | `src/components/AppLayout.tsx:121` +1                                   | A       | visto  | E123    |
| K4   | Fechar o menu do celular com Esc e prender o foco nele           | `src/components/AppLayout.tsx:119` +1                                   | M       | visto  | E123    |
| K5   | Dar função aos módulos com a barra recolhida                     | `src/components/AppSidebar.tsx:165`                                     | A       | visto  | E124    |
| K6   | Destacar no menu só o módulo da tela atual                       | `src/components/AppSidebar.tsx:161`                                     | M       | visto  | E125    |
| K7   | Traduzir a trilha de navegação em todas as rotas                 | `src/components/Breadcrumbs.tsx:6` +1                                   | M       | visto  | E126    |
| K8   | Não mostrar código interno na trilha                             | `src/components/Breadcrumbs.tsx:70` +2                                  | M       | código | E126    |
| K9   | Tirar da trilha os links que levam a página inexistente          | `src/components/Breadcrumbs.tsx:69` +2                                  | M       | código | E126    |
| K10  | Abrir a OS certa a partir da notificação                         | `src/components/NotificationPanel.tsx:230` +1                           | A       | código | E128    |
| K11  | Pedir confirmação antes de limpar todas as notificações          | `src/components/NotificationPanel.tsx:279` +1                           | M       | código | E114    |
| K12  | Corrigir o tamanho do sino de notificações                       | `src/components/NotificationPanel.tsx:241`                              | B       | visto  | E128    |
| K13  | Completar a busca rápida com as telas que faltam                 | `src/components/CommandPalette.tsx:70` +1                               | M       | código | E129    |
| K14  | Criar o tamanho pequeno que falta no botão                       | `src/components/ui/button.tsx:21` +2                                    | A       | visto  | E059    |
| K15  | Criar o botão de ícone pequeno que falta                         | `src/features/catalog/components/CatalogProductGrid.tsx:125` +2         | M       | visto  | E059    |
| K16  | Eliminar botões com 24px ou menos de altura                      | `src/features/integrations/components/IntegrationQueueTable.tsx:134` +1 | M       | código | E059    |
| K17  | Remover tamanho de ícone que não tem efeito dentro do botão      | `src/components/ui/button.tsx:8` +2                                     | B       | visto  | E054    |
| K18  | Tirar a margem dobrada entre ícone e texto dos botões            | `src/components/ui/button.tsx:8` +2                                     | M       | visto  | E058    |
| K19  | Dar resposta visual ao pressionar o botão                        | `src/components/ui/button.tsx:12`                                       | M       | código | E059    |
| K20  | Colocar o estado de carregando dentro do botão                   | `src/components/ui/button.tsx:39` +2                                    | M       | código | E059    |
| K21  | Manter o texto do botão de verificação durante o carregamento    | `src/components/MfaChallenge.tsx:103`                                   | B       | código | E059    |
| K22  | Unificar a cor do botão principal                                | `src/features/mockup/pages/MockupDrafts.tsx:82` +3                      | M       | visto  | E060    |
| K23  | Criar a variante de sucesso do botão                             | `src/features/mockup/components/MockupRightPanel.tsx:549` +2            | M       | visto  | E060    |
| K24  | Usar a variante certa nos botões de excluir                      | `src/features/catalog/components/CatalogProductGrid.tsx:150` +1         | M       | código | E067    |
| K25  | Não deixar o texto do botão abaixo de 12px                       | `src/features/dam/components/AssetUploadList.tsx:140`                   | M       | código | E044    |
| K26  | Trocar botões feitos à mão pelo componente único                 | `src/features/mockup/components/MockupCanvas.tsx:124` +2                | A       | visto  | E061    |
| K27  | Dar o mesmo anel de foco aos botões feitos à mão                 | `src/features/magic-up/pages/MagicUpGenerate.tsx:252` +1                | A       | visto  | E061    |
| K28  | Informar qual opção está selecionada aos leitores de tela        | `src/features/mockup/components/EditorRightPanel.tsx:573` +2            | M       | código | E131    |
| K29  | Dar nome ao botão de excluir vídeo                               | `src/features/video/pages/VideoHistory.tsx:194`                         | M       | código | E130    |
| K30  | Pedir confirmação antes de excluir vídeo                         | `src/features/video/pages/VideoHistory.tsx:194`                         | A       | código | E114    |
| K31  | Pedir confirmação antes de remover membro ou convite             | `src/features/organization/pages/OrganizationPage.tsx:300` +1           | A       | código | E114    |
| K32  | Impedir clique repetido ao arquivar ou excluir asset             | `src/features/dam/components/AssetDetailDrawer.tsx:284` +1              | M       | código | backlog |
| K33  | Trocar campos de texto feitos à mão pelo componente              | `src/features/magic-up/pages/MagicUpHistory.tsx:356` +2                 | A       | visto  | E062    |
| K34  | Criar um único campo de busca                                    | `src/features/catalog/pages/CatalogPage.tsx:186` +2                     | M       | visto  | E064    |
| K35  | Pôr a lupa nas buscas que não têm                                | `src/features/dam/pages/DamLibraryPage.tsx:153` +1                      | B       | visto  | E064    |
| K36  | Trocar o campo de busca de inspiração de 10px                    | `src/features/magic-up/components/InspirationGallery.tsx:43`            | M       | código | E062    |
| K37  | Trocar as listas nativas pelo Select do sistema                  | `src/features/magic-up/pages/MagicUpHistory.tsx:407` +2                 | M       | visto  | E062    |
| K38  | Trocar as áreas de texto feitas à mão pelo Textarea              | `src/features/magic-up/pages/MagicUpGenerate.tsx:190` +2                | M       | visto  | E062    |
| K39  | Trocar as caixas de seleção nativas pelo componente              | `src/features/video/pages/VideoCinema.tsx:437`                          | B       | código | E062    |
| K40  | Trocar os botões On/Off por chave do sistema                     | `src/features/mockup/components/MockupRightPanel.tsx:386` +1            | M       | código | E062    |
| K41  | Mostrar borda de erro em todos os campos                         | `src/components/ui/input.tsx:11` +2                                     | A       | código | E065    |
| K42  | Evitar o zoom do iPhone em áreas de texto e listas               | `src/components/ui/textarea.tsx:12` +1                                  | M       | visto  | E063    |
| K43  | Usar foco de teclado também no Select e no Badge                 | `src/components/ui/select.tsx:20` +1                                    | B       | código | E065    |
| K44  | Dar hover aos campos e às abas                                   | `src/components/ui/input.tsx:11` +2                                     | B       | código | E065    |
| K45  | Aumentar a área de clique da caixa de seleção                    | `src/components/ui/checkbox.tsx:14`                                     | M       | código | E140    |
| K46  | Ligar os rótulos aos campos                                      | `src/features/service-orders/pages/ServiceOrderList.tsx:368` +1         | M       | código | E065    |
| K47  | Usar um só rótulo de campo                                       | `src/features/mockup/components/MockupRightPanel.tsx:381` +2            | M       | visto  | E065    |
| K48  | Permitir abrir cartões e linhas pelo teclado                     | `src/features/service-orders/pages/ServiceOrderList.tsx:492` +3         | A       | visto  | E132    |
| K49  | Fazer o cartão de asset responder ao teclado                     | `src/features/dam/components/AssetCard.tsx:28`                          | A       | código | E132    |
| K50  | Transformar os filtros em etiqueta clicável em botões            | `src/features/dam/pages/DamLibraryPage.tsx:196` +2                      | M       | visto  | E073    |
| K51  | Fazer o cartão de personagem abrir com Enter                     | `src/features/video/pages/CharacterStudio.tsx:234`                      | M       | código | E132    |
| K52  | Mostrar no toque as ações que só aparecem ao passar o mouse      | `src/features/catalog/components/CatalogProductGrid.tsx:121` +2         | A       | visto  | E133    |
| K53  | Usar o diálogo do sistema na escolha de produto do Magic Up      | `src/features/magic-up/components/MagicUpProductPickerModal.tsx:38` +1  | A       | visto  | E136    |
| K54  | Usar o diálogo de confirmação do sistema no Magic Up             | `src/features/magic-up/pages/MagicUpPrompts.tsx:409` +1                 | M       | código | E067    |
| K55  | Trocar as confirmações do navegador pelo diálogo do sistema      | `src/features/clients/pages/ClientsPage.tsx:175` +6                     | A       | código | E067    |
| K56  | Dizer qual item será excluído na confirmação                     | `src/features/clients/pages/ClientsPage.tsx:175` +3                     | M       | visto  | E067    |
| K57  | Pintar de vermelho o botão que exclui                            | `src/features/mockup/pages/MockupDrafts.tsx:239` +5                     | A       | visto  | E067    |
| K58  | Dar cor de alerta às ações perigosas de banco                    | `src/features/organization/components/VacuumHealthPanel.tsx:212` +2     | M       | código | E067    |
| K59  | Traduzir o botão fechar de modais e gavetas                      | `src/components/ui/dialog.tsx:47` +1                                    | M       | código | E066    |
| K60  | Aumentar o botão fechar de modais e gavetas                      | `src/components/ui/dialog.tsx:45` +1                                    | M       | código | E066    |
| K61  | Definir larguras padrão de modal                                 | `src/features/dam/components/AssetPicker.tsx:211` +2                    | M       | código | E066    |
| K62  | Permitir cancelar a geração de PDF                               | `src/components/PdfProgressOverlay.tsx:76` +1                           | M       | código | backlog |
| K63  | Usar um só tipo de aviso na tela                                 | `src/App.tsx:96` +3                                                     | A       | código | E074    |
| K64  | Fazer o aviso seguir o tema do app                               | `src/components/ui/sonner.tsx:1` +2                                     | M       | código | E074    |
| K65  | Mostrar sempre o botão de fechar do aviso                        | `src/components/ui/toast.tsx:77`                                        | B       | código | E074    |
| K66  | Usar a tabela do sistema nos painéis de banco e no comparador    | `src/features/organization/components/CacheHitPanel.tsx:95` +2          | M       | código | E075    |
| K67  | Reduzir a altura das linhas de tabela                            | `src/components/ui/table.tsx:77` +1                                     | M       | visto  | E075    |
| K68  | Manter o cabeçalho da tabela visível ao rolar                    | `src/components/ui/table.tsx:63`                                        | M       | visto  | E075    |
| K69  | Usar a mesma paginação em todas as listas                        | `src/features/catalog/pages/CatalogPage.tsx:225` +4                     | M       | visto  | E071    |
| K70  | Traduzir Previous e Next da paginação                            | `src/components/ui/pagination.tsx:60` +2                                | M       | código | E071    |
| K71  | Dar nome às setas da paginação de OS                             | `src/features/service-orders/pages/ServiceOrderList.tsx:631` +1         | M       | código | E071    |
| K72  | Usar botão de verdade na paginação                               | `src/components/ResultsPagination.tsx:131`                              | B       | código | E071    |
| K73  | Avisar quando a lista falhou em carregar                         | `src/features/clients/pages/ClientsPage.tsx:47` +4                      | A       | visto  | E108    |
| K74  | Não dizer que a lista está vazia enquanto carrega                | `src/features/service-orders/pages/ServiceOrderList.tsx:455` +2         | A       | visto  | E113    |
| K75  | Não mostrar zero enquanto os dados carregam                      | `src/features/catalog/pages/CatalogPage.tsx:163` +1                     | M       | visto  | E113    |
| K76  | Usar um só estado vazio                                          | `src/components/EmptyState.tsx:24` +3                                   | A       | visto  | E070    |
| K77  | Permitir ação por clique no estado vazio                         | `src/components/EmptyState.tsx:39`                                      | M       | código | E070    |
| K78  | Usar o esqueleto do sistema em todo carregamento de lista        | `src/features/catalog/components/CatalogProductGrid.tsx:42` +3          | M       | visto  | E113    |
| K79  | Definir 3 tamanhos para o giro de carregando                     | `src/features/mockup/components/EditorTopBar.tsx:73` +2                 | B       | código | E113    |
| K80  | Diminuir a animação da tela de carregamento                      | `src/components/LoadingScreen.tsx:20` +1                                | B       | código | E113    |
| K81  | Reduzir o título padrão do Card                                  | `src/components/ui/card.tsx:27` +1                                      | M       | visto  | E049    |
| K82  | Trocar cartões feitos à mão pelo Card                            | `src/features/dashboard/components/StatCard.tsx:26` +2                  | M       | visto  | backlog |
| K83  | Usar 2 respiros internos de cartão                               | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:140` +1    | M       | código | E049    |
| K84  | Unificar os cartões de número                                    | `src/features/dashboard/components/StatCard.tsx:34` +9                  | A       | visto  | E069    |
| K85  | Aumentar os textos de apoio do cartão de número                  | `src/features/dashboard/components/StatCard.tsx:39` +1                  | M       | visto  | E069    |
| K86  | Usar um só cartão de produto                                     | `src/features/mockup/components/MockupProductStep.tsx:77` +4            | M       | visto  | backlog |
| K87  | Usar um só cartão de opção selecionável                          | `src/features/video/components/MotionPresetPicker.tsx:119` +1           | M       | código | backlog |
| K88  | Criar o tamanho pequeno da etiqueta                              | `src/components/ui/badge.tsx:7` +2                                      | A       | visto  | E072    |
| K89  | Criar etiquetas de sucesso e de atenção                          | `src/pages/Settings.tsx:429` +2                                         | M       | código | E072    |
| K90  | Tirar o hover da etiqueta que não é clicável                     | `src/components/ui/badge.tsx:11` +2                                     | B       | código | E072    |
| K91  | Trocar as etiquetas em span pelo Badge                           | `src/features/magic-up/pages/MagicUpHistory.tsx:212` +2                 | M       | visto  | E072    |
| K92  | Usar um só chip de filtro                                        | `src/features/magic-up/pages/MagicUpJobs.tsx:133` +4                    | A       | visto  | E073    |
| K93  | Aumentar as pílulas de categoria de 9px                          | `src/features/magic-up/components/InspirationGallery.tsx:53`            | M       | código | E043    |
| K94  | Aumentar o X de remover filtro ou etiqueta                       | `src/features/dam/components/TagFilter.tsx:100` +3                      | M       | código | E073    |
| K95  | Dar nome ao botão que remove palavra do moodboard                | `src/features/video/pages/VideoMoodboard.tsx:334`                       | M       | código | E130    |
| K96  | Criar um cabeçalho de página único                               | `src/features/clients/pages/ClientsPage.tsx:206` +3                     | A       | visto  | E068    |
| K97  | Usar um só indicador de passos                                   | `src/features/mockup/components/MockupTopBar.tsx:55` +2                 | M       | visto  | backlog |
| K98  | Usar um só botão de ferramenta do canvas                         | `src/features/mockup/components/MockupCanvas.tsx:125` +1                | M       | visto  | backlog |
| K99  | Unificar os painéis de ajuste do mockup                          | `src/features/mockup/components/EditorRightPanel.tsx:570` +1            | M       | código | backlog |
| K100 | Usar a trilha compartilhada nas telas de marca                   | `src/features/dam/pages/BrandGuidelinesPage.tsx:497` +1                 | M       | código | E127    |
| K101 | Restringir os ícones a 16 e 20px junto de texto                  | `src/components/Breadcrumbs.tsx:75` +2                                  | M       | visto  | E054    |
| K102 | Aumentar os ícones de 10 e 12px                                  | `src/features/dam/components/ActiveFiltersSummaryPanel.tsx:147` +2      | M       | código | E054    |
| K103 | Definir um tamanho de ícone para estado vazio                    | `src/features/catalog/components/CatalogProductGrid.tsx:51` +3          | B       | visto  | E070    |
| K104 | Trocar emoji por ícone na página que o cliente vê                | `src/features/mockup/pages/ClientApprovalPage.tsx:222` +2               | M       | visto  | E093    |
| K105 | Trocar emoji por ícone nos estilos, objetivos e tons do Magic Up | `src/features/magic-up/components/MagicUpLeftPanel.tsx:9` +1            | M       | visto  | backlog |
| K106 | Trocar emoji por ícone nos estúdios de vídeo                     | `src/features/video/pages/CharacterStudio.tsx:58`                       | B       | visto  | backlog |
| K107 | Trocar emoji solto em textos por ícone ou nada                   | `src/features/catalog/components/CatalogProductGrid.tsx:117` +8         | B       | visto  | backlog |
| K108 | Trocar símbolos de texto por ícones                              | `src/features/service-orders/pages/ServiceOrder.tsx:837` +5             | B       | código | backlog |
| K109 | Mover o fundo xadrez do canvas para uma classe única             | `src/features/mockup/pages/ClientApprovalPage.tsx:329` +2               | B       | visto  | backlog |
| K110 | Manter o mockup da página de aprovação quadrado no celular       | `src/features/mockup/pages/ClientApprovalPage.tsx:334`                  | A       | visto  | E011    |
| K111 | Usar os tokens de cor no selo de contraste da marca              | `src/features/dam/components/BrandPreviewCard.tsx:93` +1                | M       | código | E072    |
| K112 | Não mostrar mensagem técnica de erro                             | `src/components/ModuleErrorBoundary.tsx:60` +1                          | A       | visto  | E117    |
| K113 | Unificar as duas telas de falha                                  | `src/components/RouteErrorBoundary.tsx:45` +1                           | M       | visto  | E117    |
| K114 | Explicar o que o botão Limpar Cache apaga                        | `src/components/RouteErrorBoundary.tsx:61` +1                           | M       | código | backlog |
| K115 | Diferenciar conexão lenta de offline                             | `src/components/OnlineIndicator.tsx:20` +1                              | M       | código | backlog |
| K116 | Dizer a força da senha também no cadastro                        | `src/components/PasswordStrength.tsx:47`                                | M       | código | E121    |
| K117 | Informar o modo de exibição escolhido                            | `src/components/LayoutPopover.tsx:42` +1                                | B       | código | E131    |
| K118 | Dar hover e foco ao botão do menu no celular                     | `src/components/AppLayout.tsx:99`                                       | M       | visto  | E123    |
| K119 | Usar o botão do sistema na tela de sessão expirada               | `src/components/ProtectedRoute.tsx:37`                                  | B       | código | backlog |
| K120 | Aumentar os textos de 10 e 11px do painel de avisos e do tour    | `src/components/NotificationPanel.tsx:134` +2                           | M       | código | E045    |
| K121 | Excluir os componentes de base que ninguém usa                   | `src/components/ui/radio-group.tsx:2` +2                                | B       | código | backlog |
| K122 | Dar título de diálogo à janela de boas-vindas                    | `src/components/OnboardingDialog.tsx:68` +1                             | B       | código | E136    |
| K123 | Tirar o gráfico de atividade inventado do histórico de vídeos    | `src/features/video/pages/VideoHistory.tsx:80`                          | M       | visto  | E099    |

### Transversais: Acessibilidade e textos

| Cód. | Achado                                                                  | Evidência                                                              | Impacto | Como   | Etapa   |
| ---- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------- | ------ | ------- |
| A1   | Fazer o Esc fechar só a camada aberta, sem voltar de página             | `src/components/Breadcrumbs.tsx:36` +2                                 | A       | visto  | E122    |
| A2   | Manter o menu do celular aberto ao abrir módulo, notificações ou sair   | `src/components/AppLayout.tsx:121` +1                                  | A       | visto  | E123    |
| A3   | Tratar o menu do celular como janela: foco, Esc e estado do botão       | `src/components/AppLayout.tsx:98` +1                                   | M       | visto  | E123    |
| A4   | Abrir a OS certa ao clicar numa notificação                             | `src/components/NotificationPanel.tsx:230`                             | A       | visto  | E128    |
| A5   | Fazer o menu recolhido navegar pelos módulos                            | `src/components/AppSidebar.tsx:165`                                    | A       | visto  | E124    |
| A6   | Devolver o foco ao botão que abriu cada janela                          | `src/features/clients/pages/ClientsPage.tsx:344` +2                    | M       | visto  | E136    |
| A7   | Dar papel de janela ao seletor de produto do Magic Up                   | `src/features/magic-up/components/MagicUpProductPickerModal.tsx:38` +1 | M       | visto  | E136    |
| A8   | Dar título acessível à busca rápida                                     | `src/components/ui/command.tsx:26`                                     | B       | visto  | E129    |
| A9   | Incluir todas as telas do menu na busca rápida                          | `src/components/CommandPalette.tsx:35` +3                              | M       | visto  | E129    |
| A10  | Dar nome aos botões que só têm ícone                                    | `src/features/audit/components/AuditAlertsManager.tsx:210` +36         | A       | visto  | E130    |
| A11  | Trocar title por aria-label nos botões de ícone                         | `src/components/ThemeToggle.tsx:9` +6                                  | B       | código | E130    |
| A12  | Ligar o rótulo visível ao campo                                         | `src/features/audit/components/AuditAlertRuleForm.tsx:184` +66         | A       | visto  | E065    |
| A13  | Dar rótulo aos campos que só têm texto de exemplo                       | `src/features/audit/components/AuditFilters.tsx:214` +31               | A       | visto  | E131    |
| A14  | Nomear filtros e seletores sem rótulo                                   | `src/features/audit/components/AuditFilters.tsx:179` +14               | M       | visto  | E131    |
| A15  | Nomear os controles deslizantes                                         | `src/features/mockup/components/EditorRightPanel.tsx:587` +12          | M       | visto  | E131    |
| A16  | Permitir abrir cartões e linhas pelo teclado                            | `src/components/MockupListItem.tsx:44` +13                             | A       | visto  | E132    |
| A17  | Responder a Enter no cartão de personagem                               | `src/features/video/pages/CharacterStudio.tsx:234` +1                  | M       | código | E132    |
| A18  | Tornar os filtros em etiqueta acessíveis pelo teclado                   | `src/features/dam/pages/DamLibraryPage.tsx:196` +2                     | M       | visto  | E073    |
| A19  | Permitir enviar arquivo pelo teclado nas áreas de arraste               | `src/features/service-orders/components/ArtUploadField.tsx:144` +2     | M       | código | backlog |
| A20  | Mostrar foco nos campos de regra e de tag                               | `src/features/dam/components/RuleChips.tsx:87` +1                      | B       | visto  | backlog |
| A21  | Sinalizar o filtro ativo além da cor                                    | `src/features/service-orders/pages/ServiceOrderList.tsx:346` +1        | B       | visto  | backlog |
| A22  | Ligar cada erro ao campo e levar o foco ao primeiro                     | `src/features/service-orders/pages/ServiceOrder.tsx:558` +2            | M       | visto  | E118    |
| A23  | Trocar a confirmação do navegador pela janela do sistema                | `src/features/clients/components/ClientContactsDialog.tsx:112` +8      | M       | visto  | E067    |
| A24  | Dizer qual item será excluído na confirmação                            | `src/features/clients/pages/ClientsPage.tsx:175` +2                    | M       | visto  | E067    |
| A25  | Dar título próprio à aba de cada tela                                   | `index.html:24` +1                                                     | M       | visto  | E134    |
| A26  | Levar o foco ao conteúdo ao trocar de tela                              | `src/components/AppLayout.tsx:129`                                     | M       | visto  | E134    |
| A27  | Corrigir o salto de título h1 para h3                                   | `src/features/mockup/pages/MockupDrafts.tsx:106` +3                    | B       | visto  | E137    |
| A28  | Ordenar o título principal nas telas fora do padrão                     | `src/pages/ArchitectureDocs.tsx:19` +2                                 | B       | visto  | E137    |
| A29  | Marcar a região principal nas telas sem menu                            | `src/features/mockup/pages/ClientApprovalPage.tsx:401` +2              | B       | visto  | E137    |
| A30  | Remover a segunda região principal da pré-visualização                  | `src/features/dam/pages/DamPreviewPage.tsx:435`                        | B       | visto  | E137    |
| A31  | Dar alternativa em texto aos gráficos                                   | `src/features/service-orders/pages/ServiceOrderDashboard.tsx:151` +11  | M       | visto  | backlog |
| A32  | Respeitar a preferência por menos movimento na rolagem e nos contadores | `src/components/ScrollToTop.tsx:21` +3                                 | B       | código | backlog |
| A33  | Tirar o papel de item de lista das notificações clicáveis               | `src/components/NotificationPanel.tsx:72` +1                           | B       | visto  | E128    |
| A34  | Traduzir os nomes crus da trilha de navegação                           | `src/components/Breadcrumbs.tsx:70` +1                                 | A       | visto  | E126    |
| A35  | Mostrar o nome do registro no lugar do UUID na trilha                   | `src/components/Breadcrumbs.tsx:70`                                    | M       | visto  | E126    |
| A36  | Não criar link na trilha para rota inexistente                          | `src/components/Breadcrumbs.tsx:79`                                    | M       | visto  | E126    |
| A37  | Indicar a página atual na trilha                                        | `src/components/Breadcrumbs.tsx:77` +1                                 | B       | visto  | E126    |
| A38  | Parar de marcar Dashboard como ativo em toda tela                       | `src/components/AppSidebar.tsx:161`                                    | M       | visto  | E125    |
| A39  | Marcar a tela atual nos links do rodapé do menu                         | `src/components/AppSidebar.tsx:385` +4                                 | B       | visto  | E125    |
| A40  | Aumentar a área clicável da trilha de navegação                         | `src/components/Breadcrumbs.tsx:65` +1                                 | M       | visto  | E140    |
| A41  | Aumentar os filtros e botões da galeria de inspiração                   | `src/features/magic-up/components/InspirationGallery.tsx:53` +2        | M       | visto  | E140    |
| A42  | Levar os demais alvos minúsculos ao mínimo de 24 px                     | `src/features/audit/pages/AuditLogPage.tsx:374` +4                     | M       | visto  | E140    |
| A43  | Garantir alvo de 44 px no toque                                         | `src/components/ui/button.tsx:20` +1                                   | M       | visto  | E140    |
| A44  | Usar fonte de 16 px nos campos no celular                               | `src/components/ui/textarea.tsx:12` +1                                 | M       | visto  | E063    |
| A45  | Corrigir a acentuação da tela de Integrações e dos avisos de personagem | `src/features/integrations/components/IntegrationQueueTab.tsx:157` +55 | A       | visto  | E141    |
| A46  | Mostrar o calendário em português                                       | `src/components/ui/calendar.tsx:12` +6                                 | A       | visto  | E076    |
| A47  | Traduzir os textos dos componentes base                                 | `src/components/ui/pagination.tsx:60` +7                               | M       | visto  | E143    |
| A48  | Trocar "asset" por "arquivo" na Biblioteca                              | `src/components/AppSidebar.tsx:89` +16                                 | M       | visto  | E142    |
| A49  | Usar um só nome para a marca do cliente                                 | `src/features/clients/pages/ClientsPage.tsx:253` +7                    | M       | visto  | E142    |
| A50  | Trocar "Preview" por "Pré-visualização"                                 | `src/components/AppSidebar.tsx:89` +16                                 | M       | visto  | E142    |
| A51  | Trocar "Upload" e "Download" por "Enviar" e "Baixar"                    | `src/features/dam/components/LibraryActivityDialog.tsx:49` +12         | M       | visto  | E142    |
| A52  | Traduzir os rótulos técnicos dos editores de mockup                     | `src/features/mockup/components/EditorRightPanel.tsx:567` +8           | M       | visto  | E143    |
| A53  | Traduzir "Reset" nos botões                                             | `src/features/dam/components/CompareGrid.tsx:279` +1                   | B       | visto  | E143    |
| A54  | Trocar "custom" no filtro de tamanho da Biblioteca                      | `src/features/dam/components/SizeRangeFilter.tsx:136`                  | B       | visto  | E101    |
| A55  | Mostrar o tipo do arquivo em português nos cartões                      | `src/features/dam/components/AssetCard.tsx:42` +4                      | M       | visto  | E142    |
| A56  | Traduzir ação e tabela na Auditoria                                     | `src/features/audit/pages/AuditLogPage.tsx:367` +1                     | M       | visto  | E143    |
| A57  | Traduzir "Record ID" no evento de auditoria                             | `src/features/audit/pages/AuditEventDetailPage.tsx:214` +1             | B       | visto  | E143    |
| A58  | Traduzir a tela de Configurações                                        | `src/pages/Settings.tsx:185` +2                                        | M       | visto  | E143    |
| A59  | Traduzir os títulos em inglês do Video Studio                           | `src/features/video/pages/VideoMoodboard.tsx:148` +5                   | M       | visto  | E143    |
| A60  | Dar nome em português aos estilos e movimentos de vídeo                 | `src/features/video/components/VideoNewConstants.ts:47` +17            | M       | visto  | E143    |
| A61  | Traduzir os painéis técnicos da Organização                             | `src/features/organization/components/TableBloatPanel.tsx:157` +11     | B       | código | backlog |
| A62  | Trocar "Fila de Jobs" por "Fila de gerações"                            | `src/components/AppSidebar.tsx:106` +3                                 | B       | visto  | E142    |
| A63  | Traduzir os papéis owner e admin                                        | `src/features/organization/components/MfaPolicyPanel.tsx:15` +4        | B       | código | backlog |
| A64  | Gravar rascunho com nome em português                                   | `src/features/mockup/pages/MockupEditor.tsx:452` +1                    | B       | código | backlog |
| A65  | Escrever OS e Ordem de Serviço sempre do mesmo jeito                    | `src/features/mockup/components/EditorTopBar.tsx:101` +2               | M       | visto  | E142    |
| A66  | Usar o mesmo nome no menu, na busca e no título da tela                 | `src/components/AppSidebar.tsx:118` +9                                 | M       | visto  | E126    |
| A67  | Trocar "Template" por "Modelo"                                          | `src/components/AppSidebar.tsx:81` +14                                 | B       | visto  | E142    |
| A68  | Traduzir Analytics, Widgets e Dashboard no menu                         | `src/components/AppSidebar.tsx:62` +3                                  | M       | visto  | feito   |
| A69  | Trocar a frase de amostra em inglês do cartão de marca                  | `src/features/dam/components/BrandPreviewCard.tsx:127`                 | B       | código | backlog |
| A70  | Escrever botões com maiúscula só na primeira palavra                    | `src/components/MfaChallenge.tsx:103` +29                              | M       | visto  | E145    |
| A71  | Escrever títulos com maiúscula só na primeira palavra                   | `src/components/KeyboardShortcutsDialog.tsx:28` +66                    | M       | visto  | E145    |
| A72  | Flexionar o plural em vez de escrever "(s)"                             | `src/features/audit/components/AuditAlertRuleForm.tsx:369` +41         | M       | visto  | E145    |
| A73  | Mostrar a data de entrega em dia/mês/ano                                | `src/features/service-orders/pages/ServiceOrderList.tsx:528` +6        | A       | visto  | E144    |
| A74  | Usar vírgula decimal e ponto de milhar em tamanhos e percentuais        | `src/features/mockup/components/ClientPatternBadge.tsx:52` +35         | M       | código | E144    |
| A75  | Reunir as funções de tamanho de arquivo numa só                         | `src/features/dam/components/AssetListView.tsx:32` +10                 | B       | código | E144    |
| A76  | Separar milhar na quantidade da OS                                      | `src/features/service-orders/pages/ServiceOrderList.tsx:529`           | B       | visto  | E144    |
| A77  | Fixar o idioma na hora das sugestões e nas dicas dos gráficos           | `src/features/mockup/components/EditorRightPanel.tsx:540` +1           | B       | código | E144    |
| A78  | Usar ano com 4 dígitos em todas as datas                                | `src/features/audit/components/AuditFilters.tsx:115` +4                | B       | visto  | E144    |
| A79  | Não mostrar mensagem técnica crua ao usuário                            | `src/hooks/use-mfa.ts:61` +36                                          | A       | código | E117    |
| A80  | Traduzir as mensagens de erro do login                                  | `src/pages/Auth.tsx:77` +2                                             | A       | código | E117    |
| A81  | Trocar o erro técnico da tela de falha por orientação                   | `src/components/RouteErrorBoundary.tsx:53` +3                          | M       | visto  | E117    |
| A82  | Dizer o que falhou e o que fazer nos avisos de erro                     | `src/features/clients/components/ClientContactsDialog.tsx:107` +10     | M       | código | E117    |
| A83  | Tirar nomes de variáveis do aviso de Integrações                        | `src/features/integrations/components/IntegrationQueueTab.tsx:162` +2  | M       | visto  | E117    |
| A84  | Trocar siglas e termos internos nos avisos                              | `src/hooks/use-mfa.ts:61` +6                                           | B       | código | E117    |
| A85  | Aplicar a máscara de telefone em Clientes e Contatos                    | `src/features/clients/pages/ClientsPage.tsx:318` +2                    | M       | visto  | E144    |
| A86  | Mostrar Ctrl nos atalhos para quem usa Windows                          | `src/components/KeyboardShortcutsDialog.tsx:10` +3                     | M       | visto  | E129    |
| A87  | Remover a repetição "Excluir OS OS-2026"                                | `src/features/service-orders/pages/ServiceOrderList.tsx:600`           | B       | visto  | E142    |
| A88  | Usar um só sinal de reticências                                         | `src/features/mockup/pages/MockupTemplates.tsx:90` +3                  | B       | código | E145    |
| A89  | Padronizar a abreviação de exemplo nos campos                           | `src/features/audit/components/AuditSavedViewsMenu.tsx:314` +5         | B       | código | E145    |

Achado cuja primeira tela não aparece acima está na tela em que foi visto primeiro.

## 7. Cobertura

### Rotas

Capturas: 375, 1366 e 1920 px no tema escuro, com conteúdo normal e extremo; 1366 px no claro, vazio, 1 item, erro e carregando.

| Rota                               | Tela              | Auditada | Achados que a citam | Etapas |
| ---------------------------------- | ----------------- | -------- | ------------------- | ------ |
| `/auth`                            | auth              | sim      | 34                  | 17     |
| `/reset-password`                  | reset             | sim      | 10                  | 6      |
| `* (404)`                          | notfound          | sim      | 11                  | 7      |
| `/mockup/approve/:token`           | approve           | sim      | 30                  | 15     |
| `/brand/public/:token`             | brandpublic       | sim      | 21                  | 13     |
| `/`                                | dashboard         | sim      | 96                  | 45     |
| `/dashboard/widgets`               | widgets           | sim      | 46                  | 23     |
| `/dashboard/analytics`             | analytics         | sim      | 57                  | 28     |
| `/mockup/new`                      | mockup-new        | sim      | 96                  | 41     |
| `/mockup/drafts`                   | mockup-drafts     | sim      | 74                  | 39     |
| `/mockup/templates`                | mockup-templates  | sim      | 57                  | 35     |
| `/mockup/compare`                  | mockup-compare    | sim      | 54                  | 29     |
| `/mockup/history`                  | mockup-history    | sim      | 56                  | 34     |
| `/mockup/editor`                   | mockup-editor     | sim      | 111                 | 49     |
| `/mockup/service-order`            | os-form           | sim      | 90                  | 44     |
| `/mockup/service-order?edit=:id`   | os-edit           | sim      | 72                  | 39     |
| `/mockup/service-orders`           | os-list           | sim      | 134                 | 56     |
| `/mockup/service-dashboard`        | os-dash           | sim      | 84                  | 40     |
| `/catalog`                         | catalog           | sim      | 96                  | 43     |
| `/magicup/generate`                | mu-generate       | sim      | 99                  | 50     |
| `/magicup/prompts`                 | mu-prompts        | sim      | 77                  | 41     |
| `/magicup/history`                 | mu-history        | sim      | 107                 | 52     |
| `/magicup/favorites`               | mu-favorites      | sim      | 82                  | 43     |
| `/magicup/styles`                  | mu-styles         | sim      | 66                  | 31     |
| `/magicup/jobs`                    | mu-jobs           | sim      | 71                  | 38     |
| `/video/new`                       | video-new         | sim      | 95                  | 48     |
| `/video/moodboard`                 | video-moodboard   | sim      | 72                  | 38     |
| `/video/photodump`                 | video-photodump   | sim      | 72                  | 40     |
| `/video/cinema`                    | video-cinema      | sim      | 65                  | 35     |
| `/video/inspiration`               | video-inspiration | sim      | 66                  | 36     |
| `/video/characters`                | video-characters  | sim      | 83                  | 45     |
| `/video/history`                   | video-history     | sim      | 82                  | 41     |
| `/settings`                        | settings          | sim      | 70                  | 33     |
| `/organization`                    | organization      | sim      | 116                 | 42     |
| `/clients`                         | clients           | sim      | 101                 | 43     |
| `/clients/:clientId/brand`         | brand             | sim      | 115                 | 46     |
| `/clients/:clientId/brand/history` | brand-history     | sim      | 69                  | 30     |
| `/dam`                             | dam               | sim      | 160                 | 53     |
| `/dam/collections`                 | dam-collections   | sim      | 74                  | 35     |
| `/dam/trash`                       | dam-trash         | sim      | 79                  | 38     |
| `/dam/preview`                     | dam-preview       | sim      | 85                  | 40     |
| `/integrations`                    | integrations      | sim      | 93                  | 38     |
| `/audit`                           | audit             | sim      | 115                 | 45     |
| `/audit/event/:eventId`            | audit-event       | sim      | 74                  | 31     |
| `/docs`                            | docs              | sim      | 69                  | 30     |

Redirecionamentos, sem tela própria: `/mockup`, `/magicup`, `/video`, `/video/gallery`, `/templates`, `/editor`.

### Cobertura: src/components/*.tsx (31)

| Componente              | Onde é usado (arquivos / usos) | Situação                                                                                            |
| ----------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------- |
| AppLayout               | 1 / 1                          | defeito: `:121` toque no menu móvel fecha tudo; `:96` botão sem hover e foco; `:114` camada sem Esc |
| AppSidebar              | 1 / 2                          | defeito: `:165` módulos inertes recolhida; `:161` Dashboard sempre aceso; textos de 11px            |
| AuthLeftPanel           | 1 / 1                          | defeito leve: `:53` texto de 11px; animação contínua decorativa                                     |
| BackButton              | 1 / 1                          | defeito leve: `:19` ícone h-5 desenhado com 16px                                                    |
| Breadcrumbs             | 1 / 2                          | defeito: Esc global `:36-45`; mapa de nomes incompleto `:6`; links sem rota                         |
| ColumnSelector          | 3 / 1                          | defeito leve: `:35,49` ícones de 24px desenhados com 16px; tem aria-pressed                         |
| CommandPalette          | 1 / 1                          | defeito: faltam Clientes, Biblioteca, Integrações e Auditoria no índice                             |
| DashboardSkeleton       | 1 / 3                          | ok                                                                                                  |
| DashboardWidgetWrapper  | 1 / 1                          | ok (único botão com os 4 estados)                                                                   |
| EmptyState              | 1 / 1                          | defeito: `:39` ação só por link; botão em degradê na mão; subutilizado                              |
| KeyboardShortcutsDialog | 1 / 1                          | ok na forma; o texto "Esc: Fechar modal" não corresponde ao que acontece (Esc volta tela)           |
| LayoutPopover           | 1 / 1                          | defeito: `:42,54` sem aria-pressed; "Grid" em inglês                                                |
| LoadingScreen           | 2 / 3                          | defeito leve: 3 animações infinitas                                                                 |
| MfaChallenge            | 1 / 1                          | defeito: `:103` texto some ao carregar; usa use-toast                                               |
| MiniSparkline           | 2 / 2                          | defeito de cálculo com 1 ponto (`:20`, fora de escopo)                                              |
| MockupListItem          | 1 / 1                          | defeito: `:44` clique sem teclado; `:75` ícone de 12px                                              |
| ModuleErrorBoundary     | 1 / 1                          | defeito: `:60` mostra erro técnico (visto em /organization); `:71` 10px                             |
| NotificationPanel       | 1 / 1                          | defeito: `:230` rota inexistente; `:241` sino 24px; `:279` limpa sem confirmar; 5 textos de 10–11px |
| OnboardingDialog        | 1 / 1                          | defeito leve: `:107` degradê na mão; modal sem DialogTitle (usa h2)                                 |
| OnboardingTour          | 1 / 1                          | defeito: `:217,240` 11px; botões sem foco próprio                                                   |
| OnlineIndicator         | 1 / 1                          | defeito: `:20` lento e offline com o mesmo vermelho                                                 |
| PasswordStrength        | 1 / 1                          | defeito: `:47` 10px; falta no cadastro                                                              |
| PdfProgressOverlay      | 2 / 2                          | defeito: segundo modal fora do Dialog; sem cancelar; `:83` 10px                                     |
| ProgressiveImage        | 1 / 1                          | ok; só 1 uso contra 55 `<img>` cruas                                                                |
| ProjectCard             | 1 / 1                          | defeito: `:45` clique sem teclado; `:64,72` ações só no mouse; favorito não grava                   |
| ProtectedRoute          | 1 / 1                          | defeito: `:35` botão cru sem estados                                                                |
| ResultsPagination       | 3 / 3                          | defeito: `:131,150,166` links "#" como botão; textos Previous/Next herdados                         |
| RouteErrorBoundary      | 1 / 1                          | defeito: `:53` erro técnico; `:34` apaga dados sem avisar; duplica ModuleErrorBoundary              |
| ScrollToTop             | 1 / 1                          | defeito leve: `:22` sem focus-visible próprio                                                       |
| ThemeProvider           | 1 / 1 (+ ThemeToggle)          | ok; não é lido pelo sonner (ver ui/sonner)                                                          |
| ThemeToggle             | 2 / 2                          | ok (nome vem do title)                                                                              |

### Cobertura: src/components/ui/*.tsx (47)

| Componente      | Onde é usado (arquivos / usos, com subcomponentes) | Situação                                                                                        |
| --------------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| accordion       | 0                                                  | sem uso                                                                                         |
| alert-dialog    | 17 / 146                                           | defeito: `:87` ação sempre na cor principal                                                     |
| alert           | 6 / 33                                             | ok; sem variante de atenção e sucesso                                                           |
| aspect-ratio    | 0                                                  | sem uso                                                                                         |
| avatar          | 0                                                  | sem uso (há avatar à mão em `AppSidebar.tsx:316`)                                               |
| badge           | 80 / 170                                           | defeito: `:7` usa focus:; `:11-15` hover em etiqueta parada; falta tamanho sm e success/warning |
| breadcrumb      | 2 / 20                                             | defeito: segunda trilha nas telas de marca; `:88` "More" em inglês                              |
| button          | 141 / 482                                          | defeito: `:8` força ícone 16px; sem active e loading; `:21` falta tamanho de 32px               |
| calendar        | 3 / 6                                              | defeito leve: `:31` 12,8px nos dias da semana; `:23` setas a 50% de opacidade                   |
| card            | 44 / 205                                           | defeito: `:27` título de 24px                                                                   |
| carousel        | 0                                                  | sem uso                                                                                         |
| chart           | 0                                                  | sem uso                                                                                         |
| checkbox        | 8 / 15                                             | defeito: 16px de alvo; sem hover e erro                                                         |
| collapsible     | 7 / 24                                             | ok                                                                                              |
| command         | 2 / 16                                             | ok                                                                                              |
| context-menu    | 1 / 16                                             | ok                                                                                              |
| dialog          | 28 / 168                                           | defeito: `:47` "Close" em inglês; `:45` X com 16px; sem tamanhos                                |
| drawer          | 0                                                  | sem uso                                                                                         |
| dropdown-menu   | 11 / 97                                            | ok                                                                                              |
| form            | 0                                                  | sem uso (é o único que liga erro ao campo)                                                      |
| hover-card      | 0                                                  | sem uso                                                                                         |
| input-otp       | 1 / 8                                              | ok                                                                                              |
| input           | 34 / 95                                            | defeito: sem erro e hover; altura única de 40px (23 usos trocam)                                |
| label           | 30 / 102                                           | ok; 60 usos sem htmlFor                                                                         |
| menubar         | 0                                                  | sem uso                                                                                         |
| navigation-menu | 0                                                  | sem uso                                                                                         |
| pagination      | 2 / 22                                             | defeito: Previous, Next e More pages em inglês                                                  |
| popover         | 7 / 30                                             | ok                                                                                              |
| progress        | 6 / 6                                              | ok; padrão de 16px reduzido no uso                                                              |
| radio-group     | 0                                                  | sem uso                                                                                         |
| scroll-area     | 7 / 7                                              | ok                                                                                              |
| select          | 26 / 243                                           | defeito: `:20` 14px no celular (medido); usa focus:; sem erro                                   |
| separator       | 7 / 12                                             | ok                                                                                              |
| sheet           | 3 / 13                                             | defeito: `:65` "Close" em inglês; X com 16px                                                    |
| skeleton        | 18 / 50                                            | ok                                                                                              |
| slider          | 4 / 13                                             | ok; sem hover                                                                                   |
| sonner          | 1 / 1                                              | defeito: `:1` tema vem de next-themes, não do app                                               |
| switch          | 6 / 8                                              | ok; sem hover                                                                                   |
| table           | 7 / 133                                            | defeito: `:63,77` linha alta; cabeçalho não fixo; sem foco em linha clicável                    |
| tabs            | 3 / 18                                             | defeito leve: sem hover                                                                         |
| tag-counter     | 3 / 3                                              | defeito leve: texto de 11px                                                                     |
| textarea        | 7 / 9                                              | defeito: `:12` 14px no celular; sem erro                                                        |
| toast           | 2 (hook e toaster)                                 | defeito: X com opacity-0; segundo sistema de aviso                                              |
| toaster         | 1 / 1                                              | defeito: montado junto com o sonner (`App.tsx:96-97`)                                           |
| toggle-group    | 5 / 25                                             | ok                                                                                              |
| toggle          | 2 / 3                                              | ok                                                                                              |
| tooltip         | 21 / 107                                           | ok                                                                                              |

## 8. Fora de escopo

Regra de negócio, dado ou configuração. Não viraram etapa; ficam para decisão ou correção à parte.

| Item                                                                                                 | Evidência                                                            |
| ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| OS já entregue conta como atrasada no painel                                                         | `src/features/service-orders/lib/dashboard-metrics.ts:80`            |
| OS com entrega hoje já aparece como atrasada (data lida como meia-noite UTC)                         | `src/features/service-orders/lib/dashboard-metrics.ts:81`            |
| Situação alterada dentro da OS não grava sem salvar e não avisa (O66)                                | `src/features/service-orders/components/ServiceOrderTopBar.tsx:100`  |
| Seletor da OS oferece as 7 situações, mesmo as inválidas para o momento                              | `src/features/service-orders/components/ServiceOrderTopBar.tsx:100`  |
| OS duplicada recebe "-COPY" no número                                                                | `src/features/service-orders/pages/ServiceOrderList.tsx:178`         |
| Abrir rascunho pelo editor perde nome, SKU e imagem do produto e regrava o nome como "Draft Produto" | `src/features/mockup/pages/MockupEditor.tsx:103`                     |
| Comparador lê um campo que o editor não grava: posição e escala saem vazias                          | `src/features/mockup/pages/MockupCompare.tsx:66`                     |
| PDF de aprovação do Studio sai sem a imagem do mockup                                                | `src/features/mockup/hooks/use-mockup-editor.ts:470`                 |
| Página do cliente usa a posição da logo em pixels do editor sobre moldura de outra escala            | `src/features/mockup/pages/ClientApprovalPage.tsx:356`               |
| Opacidade e sombra com valor 0 não voltam do rascunho                                                | `src/features/mockup/pages/MockupEditor.tsx:203`                     |
| Total e Ativos do Catálogo contam só a página atual                                                  | `src/features/catalog/pages/CatalogPage.tsx:150`                     |
| Imagens de referência do Moodboard são descartadas                                                   | `src/features/video/pages/VideoMoodboard.tsx:111`                    |
| Consistência do personagem não é gravada                                                             | `src/features/video/pages/CharacterStudio.tsx:106`                   |
| "Usar no gerador" envia só o texto do estilo; a geração sai como Premium                             | `src/features/magic-up/pages/MagicUpStyles.tsx:299`                  |
| Envio de arquivo não oferece os tipos Logo e Documento (B39)                                         | `src/features/dam/components/AssetUploadDialog.tsx:317`              |
| Coleção só permite escolher entre os 20 arquivos mais novos (B56)                                    | `src/features/dam/pages/DamCollectionsPage.tsx:226`                  |
| Link público da marca não pode ser revogado pela tela                                                | `src/features/dam/pages/BrandGuidelinesPage.tsx:413`                 |
| Favorito em projetos recentes não é gravado (O78)                                                    | `src/components/ProjectCard.tsx:32`                                  |
| Custo de IA aparece em R$ num painel e em US$ em outros dois                                         | `src/features/organization/components/AiUsagePanel.tsx:14`           |
| Organização quebra quando uma resposta vem sem lista; visto só com dado simulado                     | `src/features/organization/components/LastHourOverviewPanel.tsx:102` |
| Leitura de texto em lote roda no navegador e para se a aba fechar                                    | `src/components/CommandPalette.tsx:143`                              |
| Rascunho reaberto em Mockup Studio não traz de volta o produto e a área                              | `src/features/mockup/hooks/use-mockup-editor.ts:581`                 |
| Comentário ao rejeitar a arte é opcional: decidir se passa a ser obrigatório                         | `src/features/mockup/pages/ClientApprovalPage.tsx:413`               |
| Endereço canônico e imagem de compartilhamento apontam para o domínio antigo do Lovable              | `index.html:8`                                                       |

## 9. Não verificado

- **Dados reais:** contagens, nomes e tamanhos vêm de simulação. O acesso de leitura ao banco não estava disponível (credencial recusada).
- **Uso real por tela:** Web Analytics da Vercel desligado.
- **Aparelho físico:** celular emulado em 375 px. O zoom automático do iPhone em campo menor que 16 px é regra conhecida, não teste.
- **Leitor de tela:** foram medidos nomes, papéis e foco, não a experiência com NVDA ou VoiceOver.
- **Efeito das correções:** nada foi aplicado. Só foram simulados no navegador a rolagem do painel do editor, o encolhimento da área principal, a altura descontada da trilha e o modo celular.
- **Cores novas:** contraste calculado (150 de 150 pares), sem renderizar.
- **Organização:** a tela normal quebrou com o dado simulado em parte dos testes. A largura foi medida; a área morta e o topo do primeiro dado, não.
- **Vídeo pronto, verificação em duas etapas, PDF gerado e link de aprovação de ponta a ponta:** lidos no código, sem execução completa.
- **Achados marcados "código" na seção 6:** NÃO VERIFICADO VISUALMENTE.
