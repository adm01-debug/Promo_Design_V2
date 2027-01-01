# Matriz de rastreabilidade — Promo Design V2

251 IDs em aberto em 31/12/2026, no HEAD `820f1d8a`. Prefixos: EX, FE, DS, PR e P150 vêm de `docs/auditoria-design/`; AF, de `docs/auditoria-front-2026-12-26.md`; FN, de `docs/pendencias/_auditoria-implementacao-2026-11-28.md`; os demais levam o nome do documento de origem. A coluna Destino é preenchida na E198.

<!-- prettier-ignore-start -->
| ID | Item | Estado | Etapas | Decisão | Destino |
| --- | --- | --- | --- | --- | --- |
| EX-03 | Ir de uma OS para outra sem fechar a tela mantém os dados da primeira e Salvar grava na segunda | ❌ aberto | E016 | - | |
| EX-06 | O que se digita enquanto a OS está salvando fica marcado como salvo | 🟨 parcial | E017 | - | |
| EX-08 | OS já entregue e OS que vence hoje aparecem como atrasadas no painel e na lista | resolvido | E057 | D11 | E057
| EX-11 | Quando o servidor falha ao buscar a organização, as telas mandam criar uma ou parecem vazias | 🟨 parcial | E019 | - | |
| EX-15 | Com o servidor fora, o mapa de atividade mostra o mês apagado e total zero | 🟨 parcial | E089 | - | |
| EX-18 | Se as categorias falham em segundo plano, buscar no Catálogo não muda a lista e nada avisa | ❌ aberto | E085 | - | |
| EX-22 | Tentar novamente e Limpar filtros fazem o teclado perder o lugar em várias telas | 🟨 parcial | E161 | - | |
| EX-24 | O teste da tela de redefinir senha pode falhar ao acaso | ❌ aberto | E053 | - | |
| FE-01 | OS já entregue conta como atrasada | resolvido | E057 | D11 | E057
| FE-02 | OS com entrega hoje já aparece como atrasada | resolvido | E057 | - | E057
| FE-03 | Mudar a situação dentro da OS só vale depois de Salvar, e a tela não diz isso | ✅ resolvido | E058 | D12=A | ServiceOrder.tsx (grava na hora, com aviso; cancelar pede confirmação) |
| FE-04 | Dentro da OS dá para escolher qualquer situação, mesmo pulando etapas | 🟨 parcial | E059, E060 | - | E059: seletor só oferece a situação atual e os próximos passos válidos; falta E060 (trigger no banco) |
| FE-05 | OS duplicada sai com -COPY no número e a segunda cópia falha | ❌ aberto | E061 | D13 | |
| FE-11 | Ativos, inativos e gráficos do Catálogo contam só a página aberta | 🟨 parcial | E086, E087 | - | |
| DS-O79 | A escolha entre grade e lista nos Projetos Recentes some ao recarregar | 🟨 parcial | E183 | - | |
| DS-O66 | Mudar a situação dentro da OS não grava e não avisa | ✅ resolvido | E058 | D12=A | ServiceOrder.tsx, ServiceOrderTopBar.tsx |
| DS-O96 | O cartão da OS tem três caminhos para a mesma tela: o cartão, o lápis e o primeiro item do menu | ❌ aberto | E065 | - | |
| DS-O112 | O botão Testar cria um erro falso no registro de diagnóstico | 🟨 parcial | E183 | - | |
| DS-O114 | O nível de segurança ainda aparece com a sigla AAL2 em dois textos | 🟨 parcial | E183 | - | |
| DS-O119 | Clientes carrega e desenha todos os cadastros de uma vez | ❌ aberto | E078 | - | |
| DS-C68 | O desfoque de fundo ainda tem três intensidades | 🟨 parcial | E181 | - | |
| DS-K82 | Muitos blocos são cartões montados à mão, fora do componente Card | 🟨 parcial | E178 | - | |
| DS-K108 | Sinais digitados ainda fazem papel de ícone | 🟨 parcial | E183 | - | |
| DS-A31 | Parte dos gráficos não tem versão em texto | 🟨 parcial | E163 | - | |
| PR-10 | O Dashboard não mostra primeiro o que precisa de atenção | decisão | E067 | D15 | |
| PR-11 | A produção abre a OS no mesmo formulário editável do comercial | decisão | E071 | D17 | |
| PR-12 | Mudar a situação de várias ordens exige abrir uma a uma | decisão | E068 | D16 | |
| PR-13 | Não dá para filtrar ordens por prazo | decisão | E066 | D14 | |
| PR-14 | A lista de OS só tem cartões, sem visão de tabela | decisão | E069 | D19 | |
| PR-15 | OS nova não tem rascunho automático | decisão | E070 | D18 | |
| PR-16 | Na OS o cliente é digitado, mesmo já estando no cadastro | decisão | E082 | D03 | |
| PR-17 | O cliente não mostra as ordens que já teve | decisão | E083, E084 | D03 | |
| PR-25 | Gráficos do Catálogo e dos históricos ficam no meio das telas de trabalho | decisão | E088 | D24 | |
| PR-33 | Entregue e Concluída têm a mesma cor | decisão | E072 | D20 | |
| AF-02 | Quem tem verificação em 2 etapas e entra pelo Google, Apple ou recarrega a página não vê o (…) | 🟨 parcial | E014 | - | |
| AF-10 | Buscar com vírgula ou parêntese ainda falha no Catálogo e não acha o nome certo nas ordens | 🟨 parcial | E062 | - | |
| AF-16 | Campos da OS com erro não são marcados como inválidos | 🟨 parcial | E063 | - | |
| AF-17 | Cinco listas de seleção ainda não têm nome para leitor de tela | 🟨 parcial | E162 | - | |
| AF-25 | Digitação durante o salvamento da OS nova é marcada como salva | 🟨 parcial | E017 | - | |
| AF-35 | Indicadores do Catálogo contam só a página aberta | 🟨 parcial | E086, E087 | - | |
| AF-55 | Marcar outro contato como principal pode deixar o cliente sem principal | 🟨 parcial | E081 | - | |
| AF-59 | Clientes arquivados continuam misturados na lista e o cadastro não guarda documento nem (…) | 🟨 parcial | E079, E080 | D23 | |
| P150-E027 | O botão de voltar ao topo cobre parte do Salvar da OS em telas médias | 🟨 parcial | E064 | - | |
| P150-E068 | Configurações, lista e painel de OS e guia da marca não usam o recipiente único | 🟨 parcial | E178 | - | |
| P150-E113 | Clientes e o mapa de atividade não têm blocos de carregamento | 🟨 parcial | E078 | - | |
| P150-E115 | Voltar com alteração não salva sai da OS e do guia da marca sem segurar | 🟨 parcial | E018 | - | |
| P150-E118 | Os 4 campos obrigatórios da OS não ficam marcados como inválidos | 🟨 parcial | E063 | - | |
| P150-E121 | Botões de acesso perdem o texto enquanto carregam e a recuperação de senha tem volta que não (…) | 🟨 parcial | E015 | - | |
| P150-E144 | Restam uma data com ano de 2 dígitos e números com ponto decimal na Organização | 🟨 parcial | E136 | - | |
| EX-01 | O cliente vê a logo em lugar diferente do que a equipe montou | ❌ aberto | E027 | - | |
| EX-02 | O cliente recebe a arte sem a foto do produto | ❌ aberto | E024, E025 | - | |
| EX-05 | O comparador mostra a logo no lugar errado e diz que está tudo igual | ❌ aberto | E028 | - | |
| FE-06 | Abrir um rascunho no editor de vistas perde o produto e troca o nome salvo | ❌ aberto | E026 | - | |
| FE-07 | O comparador lê um campo que o editor não grava: posição e escala saem vazias | ❌ aberto | E028 | - | |
| FE-08 | O PDF de aprovação do Studio sai sem a imagem do mockup | ❌ aberto | E029 | - | |
| FE-09 | A página do cliente usa os pixels do editor sobre um quadro de outro tamanho | ❌ aberto | E027 | - | |
| FE-10 | Opacidade e sombra com valor zero não voltam do rascunho | ❌ aberto | E026 | - | |
| FE-22 | Rascunho reaberto no Studio não traz o produto nem a área (e hoje nem a logo) | ❌ aberto | E006, E007, E030 | - | |
| FE-23 | O cliente pode rejeitar a arte sem dizer o que mudar | decisão | E034 | D25 | |
| DS-M22 | A alça de redimensionar a logo é pequena demais no Studio | 🟨 parcial | E038 | - | |
| DS-C63 | As bordas azuis do módulo de mockup têm seis intensidades | ❌ aberto | E181 | - | |
| DS-K86 | O cartão de escolher produto é montado de novo em cada tela | ❌ aberto | E176 | - | |
| DS-K97 | O indicador de passos é copiado no Studio e no Novo Vídeo | 🟨 parcial | E177 | - | |
| DS-K99 | Os dois painéis de ajuste do mockup são códigos separados | ❌ aberto | E170 | - | |
| PR-01 | Existem dois editores de mockup para a mesma tarefa | decisão | E171–E173 | D01 | |
| PR-02 | Rascunhos e Histórico mostram a mesma lista em duas telas | decisão | E174 | D27 | |
| PR-03 | No celular o editor abre inteiro, sem uma versão para conferir e aprovar | decisão | E175 | D28 | |
| PR-04 | As páginas que o cliente abre não têm marca nem contato da empresa | decisão | E035 | D26 | |
| PR-06 | Não dá para mover a logo com o dedo no Mockup Studio | 🟨 parcial | E038 | - | |
| AF-08 | O salvamento automático do editor de vistas grava sem parar | 🟨 parcial | E007, E008 | - | |
| AF-12 | A lista de rascunhos baixava todas as logos; a correção quebrou a reabertura | 🟨 parcial | E032, E033 | - | |
| AF-60 | Duplicar um modelo cria uma cópia vazia | 🟨 parcial | E031 | - | |
| P150-E024 | O botão Limpar Fundo do editor continua ilegível no tema claro | 🟨 parcial | E036 | - | |
| P150-E085 | O trilho de vistas do editor virou botões cheios de 40 px que se sobrepõem | 🟨 parcial | E036 | - | |
| P150-E087 | Rascunhos voltou a ter três cartões de número antes da lista | 🟨 parcial | E036 | - | |
| P150-E131 | Os controles deslizantes do mockup são lidos só como número | 🟨 parcial | E037 | - | |
| EX-23 | O rodapé do cartão de imagem gerada não preenche até embaixo e deixa uma faixa de outra cor | ❌ aberto | E182 | - | |
| FE-12 | As imagens de referência enviadas no Moodboard são jogadas fora ao aplicar | ❌ aberto | E100, E101 | D09 | |
| FE-13 | O ajuste 'Consistência do personagem' não é gravado nem usado | ❌ aberto | E102 | D10 | |
| FE-14 | 'Usar no gerador' leva só o texto do estilo, e a imagem sai como Premium | ❌ aberto | E098 | - | |
| DS-I39 | O painel de Gerar Imagem mostra duas vezes o estilo padrão que a empresa substituiu | ❌ aberto | E099 | - | |
| DS-I61 | Listas longas não carregam em partes: só as 60 últimas imagens aparecem e as antigas ficam (…) | 🟨 parcial | E093, E094 | - | |
| DS-I93 | 'Total geradas' continua sem concordância no Histórico do Magic Up | 🟨 parcial | E111 | - | |
| DS-I94 | Parte das imagens geradas ainda não tem descrição para leitor de tela | 🟨 parcial | E163 | - | |
| DS-I66 | 'Slug' ainda aparece na mensagem de erro ao criar estilo | 🟨 parcial | E111 | - | |
| DS-I95 | Abrir a imagem pronta a partir da fila | 🟨 parcial | E095 | - | |
| DS-I34 | O Novo Vídeo leva ao histórico cedo demais, e o vídeo nunca termina | 🟨 parcial | E091 | - | |
| DS-I51 | A mesma ação aparece com dois nomes e dois botões de destaque | 🟨 parcial | E108 | - | |
| DS-I50 | O Moodboard ignora em silêncio a escolha acima do limite | 🟨 parcial | E108 | - | |
| DS-I45 | A contagem técnica continua no topo da Inspiração | ❌ aberto | E111 | - | |
| DS-I54 | O botão diz 'Gerar ficha', mas o aviso ainda fala em foto | 🟨 parcial | E103 | - | |
| DS-I101 | A busca de vídeos consulta o servidor a cada letra | ❌ aberto | E094 | - | |
| DS-T7 | O texto dos cartões de prompt, histórico e favoritos continua em 12 px | ❌ aberto | E179 | - | |
| DS-T28 | Parágrafos de 12 px do Magic Up seguem com entrelinha apertada (16 px) | ❌ aberto | E179 | - | |
| DS-C62 | Cartões de escolha do Moodboard e do Cinema ainda têm borda de 2 px | 🟨 parcial | E106 | - | |
| DS-K87 | As opções de escolha do vídeo não têm um cartão único, e em 4 telas ele está quebrado | ❌ aberto | E104, E106 | - | |
| DS-K106 | O Embaixador da Marca, no Novo Vídeo, ainda é escolhido por emoji | 🟨 parcial | E106 | - | |
| PR-19 | Juntar as duas filas de filtro na Fila de gerações | decisão | E097 | D30 | |
| PR-20 | Retirar os atalhos de estilo repetidos em Gerar Imagem | decisão | E099 | D30 | |
| PR-21 | Agrupar as opções do Novo Vídeo em seções recolhíveis | decisão | E107 | D31 | |
| PR-22 | Tentar de novo uma geração que falhou, direto na Fila | decisão | E096 | D29 | |
| PR-24 | Abrir o formulário de novo estilo em janela | decisão | E109 | D32 | |
| AF-04 | Ainda há botões só com ícone sem nome no Character Studio e no Moodboard | 🟨 parcial | E162 | - | |
| AF-38 | As listas do Magic Up ainda atrasam a aparição de cada cartão conforme a posição | 🟨 parcial | E160 | - | |
| AF-46 | Excluir personagem já pede confirmação, mas diz que é definitivo quando só arquiva | 🟨 parcial | E103 | - | |
| AF-52 | Quatro telas ainda pulam nível de título | 🟨 parcial | E164 | - | |
| P150-E016 | O botão Pré-visualizar não está no pé do painel: virou uma coluna entre o painel e a prévia | 🟨 parcial | E105 | - | |
| P150-E139 | No celular o passo 2 do Novo Vídeo passa da largura da tela | 🟨 parcial | E105 | - | |
| P150-E060 | Cada receita da Inspiração tem um botão de cor cheia | 🟨 parcial | E182 | - | |
| P150-E097 | O campo de prompt do estilo ficou fora da linha dos outros campos | 🟨 parcial | E109 | - | |
| P150-E111 | Com erro de carga, o Histórico de Vídeos mostra 'Total de vídeos 0' | 🟨 parcial | E092 | - | |
| P150-E132 | No teclado, os botões dentro do cartão abrem o detalhe em vez de fazer a própria ação | 🟨 parcial | E110 | - | |
| P150-E133 | No celular, os ícones brancos sobre a imagem somem em foto clara | 🟨 parcial | E110 | - | |
| P150-E146 | Alguns nomes de produto cortados não mostram o nome inteiro ao passar o mouse | 🟨 parcial | E176 | - | |
| EX-09 | Com a Prévia ligada, passar o mouse escurece a tela e o painel some antes de dar para usar | 🟨 parcial | E119 | - | |
| EX-10 | Arquivo de nome longo estoura a janela de envio | ❌ aberto | E116 | - | |
| EX-17 | Blocos de carregamento do seletor de arquivos têm altura diferente dos cartões | ❌ aberto | E122 | - | |
| FE-15 | Ao enviar arquivo não dá para dizer que é Logo ou Documento | ❌ aberto | E116 | - | |
| FE-16 | Na coleção só dá para escolher entre os 20 arquivos mais novos | ❌ aberto | E117 | - | |
| FE-17 | Link público da marca não pode ser cancelado pela tela | ❌ aberto | E126 | - | |
| DS-B68 | O botão Salvar do guia da marca some ao rolar | ❌ aberto | E124 | - | |
| DS-B34 | A Prévia rápida não funciona direito ao passar o mouse | 🟨 parcial | E119 | - | |
| DS-B39 | Faltam Logo e Documento no envio de arquivo | ❌ aberto | E116 | - | |
| DS-B55 | O botão do cartão da coleção cobre o número da versão | ❌ aberto | E122 | - | |
| DS-B56 | Não dá para achar um arquivo antigo e pôr na coleção | ❌ aberto | E117 | - | |
| PR-26 | Comparar arquivos exige sair da Biblioteca e escolher tudo de novo | decisão | E128 | D33 | |
| PR-27 | Não há lista nem cancelamento dos links públicos da marca | decisão | E125, E126 | D07 | |
| AF-06 | O filtro Sem cliente mostra todos os arquivos | 🟨 parcial | E115 | - | |
| AF-26 | Na busca por relevância, o total de arquivados sai errado | 🟨 parcial | E115 | - | |
| AF-37 | A Biblioteca baixa o texto inteiro extraído de cada imagem | ❌ aberto | E121, E123 | - | |
| P150-E063 | No iPhone, alguns campos ainda dão salto de zoom ao tocar | 🟨 parcial | E165 | - | |
| P150-E064 | A busca da Biblioteca não tem lupa nem botão de limpar | 🟨 parcial | E127 | - | |
| P150-E073 | Os filtros de tipo da Pré-visualização não funcionam pelo teclado | 🟨 parcial | E127 | - | |
| P150-E112 | As mensagens de erro da marca e da Auditoria saem com códigos no lugar dos acentos | 🟨 parcial | E118 | - | |
| EX-16 | As verificações automáticas podem ficar presas por horas porque nenhum trabalho do CI tem prazo | ❌ aberto | E041 | - | |
| EX-19 | A tela Organização quebra se o painel de uso das funções receber resposta sem as listas (…) | ❌ aberto | E135 | - | |
| EX-20 | No celular, o nome da função some na lista de uso porque os números ocupam a linha toda | 🟨 parcial | E135 | - | |
| FE-19 | O mesmo custo de IA aparece em reais numa tela e em dólar em outra | ❌ aberto | E136 | D35 | |
| FE-20 | O painel da última hora já aguenta resposta incompleta, mas o de uso das funções ainda não | 🟨 parcial | E135 | - | |
| DS-B81 | A lista de membros mostra um código no lugar do nome da pessoa | ❌ aberto | E133, E134 | - | |
| DS-B98 | Cada linha da Auditoria tem dois botões que levam ao mesmo lugar | ❌ aberto | E142 | - | |
| DS-B100 | A ajuda de atalhos da Auditoria só abre com o mouse | 🟨 parcial | E144 | - | |
| DS-C50 | No painel do banco, dois alertas ainda são avisados só pela cor | 🟨 parcial | E144 | - | |
| DS-C56 | A entrada suave da lista da Auditoria não acontece porque a animação usada não existe | ❌ aberto | E144 | - | |
| DS-A61 | Vários painéis de manutenção seguem em inglês e com siglas de banco de dados | ❌ aberto | E139 | - | |
| DS-A63 | Alguns avisos ainda dizem owner e admin em vez de dono e administrador | 🟨 parcial | E141 | - | |
| PR-28 | Ver o antes e o depois de cada alteração sem sair da lista da Auditoria | decisão | E143 | D36 | |
| PR-29 | Integrações abre na fila antiga, que está aposentada | decisão | E145 | D37 | |
| PR-30 | Os painéis técnicos do banco ocupam a tela Organização antes da lista de pessoas | decisão | E140 | D38 | |
| AF-14 | Remover ou mudar o papel de alguém já pede confirmação e avisa erro, mas ainda mostra um (…) | 🟨 parcial | E134 | - | |
| AF-32 | Convidar alguém não funciona até o fim: aceitar o convite dá erro e o link não leva a lugar (…) | ❌ aberto | E011–E013 | D05 | |
| P150-E141 | Ainda há palavras sem acento nos textos de integração | 🟨 parcial | E141 | - | |
| P150-E143 | Ainda há palavras em inglês e nomes internos do banco em telas de uso comum | 🟨 parcial | E141 | - | |
| FN-2.2 | O relatório da empresa aponta quatro arquivos que não existem | ❌ aberto | E191 | - | |
| FN-2.3 | O relatório aponta arquivo inexistente para curvatura da logo | ❌ aberto | E191 | - | |
| FN-2.4 | O relatório aponta arquivo inexistente para remoção de fundo | ❌ aberto | E191 | - | |
| FN-2.5 | O relatório aponta arquivo inexistente para encaixe automático | ❌ aberto | E191 | - | |
| FN-2.7 | O relatório promete visualização 3D que não existe | decisão | E191 | D52 | |
| FN-2.9 | Erros que acontecem com quem usa o sistema não chegam a ninguém | ❌ aberto | E040 | - | |
| FN-3.5 | A geração por IA nunca foi provada do começo ao fim | ⚠️ não verificável | E112, E113 | D04 | |
| FN-4.1-HIBP | O sistema não recusa senhas que já vazaram na internet | decisão | E054 | D43 | |
| FN-4.1-breaker | O corte automático de envios para destino fora do ar só existe na fila aposentada | 🟨 parcial | E146 | D40 | |
| FN-4.1-requestid | Nem toda função devolve o número de rastreio do pedido | 🟨 parcial | E051 | - | |
| FN-4.2-doc | O relatório de backend de julho está vazio, mas outros documentos mandam consultá-lo | ❌ aberto | E191 | - | |
| FN-4.3-grade | Em 18 lugares as colunas não se ajustam ao celular | 🟨 parcial | E165 | - | |
| FN-4.4-upload | Arquivos acima de 20 MB são recusados, embora o plano aceite até 50 MB | decisão | E120 | D34 | |
| FN-6-service_role | As chaves mestras do sistema precisam ser trocadas | ❌ aberto | E044–E046 | - | |
| FN-7-doc | A auditoria de 28/11 diz que todas as mentiras de documento foram corrigidas, e não foram | ❌ aberto | E191 | - | |
| BK-risco-residual | O relatório ainda pede uma decisão sobre administrador da plataforma que já foi aplicada | ❌ aberto | E191 | - | |
| BK-plataforma-prod | Falta confirmar que a produção reconhece o administrador da plataforma | ⚠️ não verificável | E043 | - | |
| BK-5.1 | O relatório diz que o corte automático está na integração viva, e não está | ❌ aberto | E191 | - | |
| BK-4.4 | As telas aceitam qualquer resposta do servidor sem conferir o formato | 🟨 parcial | E052 | - | |
| MST-numeros | O documento mestre se diz atual, mas tem números e caminhos vencidos | ❌ aberto | E192 | - | |
| MST-bitrix-call | Sobrou código do Bitrix que ninguém usa | decisão | E186 | D50 | |
| MST-tipos | O mapa do banco usado pelo código está desatualizado | ❌ aberto | E052 | - | |
| EXP-restaurar | Alguns itens arquivados não têm como voltar pela tela | 🟨 parcial | E148, E149 | - | |
| EXP-botao-arquivar | Categorias, contatos, coleções, prompts, estilos e imagens geradas não têm botão Arquivar | decisão | E150 | D08 | |
| EXP-58 | A tela de personagens diz que a exclusão não tem volta, mas tem | ❌ aberto | E103 | - | |
| EXP-63 | O registro diz que Remover membro saiu da tela, mas o botão existe e arquiva | ❌ aberto | E192 | - | |
| EXP-nota-saude | A nota de saúde do sistema cai porque guardamos dados antigos, que é justamente a regra | ❌ aberto | E137 | - | |
| EXP-cleanup | A função que apagava dados antigos segue publicada, embora já não apague nada | decisão | E189 | D51 | |
| ORF-exportacao | Nove arquivos de exportação seguem no código sem nenhuma tela | decisão | E187 | D50 | |
| ORF-utilitarios | Duas funções auxiliares do editor não são usadas | ❌ aberto | E185 | - | |
| ORF-bridge | A ponte de dados está publicada e ninguém a chama | decisão | E188 | D51 | |
| ORF-doc | A lista de órfãos cita componentes já removidos | ❌ aberto | E192 | - | |
| QG-doc | O documento do controle de qualidade descreve um CI que não existe mais | ❌ aberto | E193 | - | |
| QG-deploy | A publicação roda sem esperar o controle de qualidade e testa só 5 das 14 funções | ❌ aberto | E042 | - | |
| API-doc | O documento das funções está incompleto e com descrições vencidas | ❌ aberto | E193 | - | |
| SLO-doc | O documento de metas de tempo cita tabela, rotina e campo que não existem | ❌ aberto | E193 | - | |
| SLO-vacuum | Os botões de limpeza de tabela no painel do banco sempre dão erro | ❌ aberto | E138 | D39 | |
| SLO-saude | A nota de saúde nunca considera a lentidão, porque a tela e a função usam nomes diferentes | ❌ aberto | E137 | - | |
| CORS-doc | O guia de correção de acesso manda fazer à mão o que já é automático | ❌ aberto | E193 | - | |
| CORS-dominio | Falta confirmar que o endereço usado pela equipe está liberado nas funções | ⚠️ não verificável | E043 | - | |
| RV-doc | O registro de validação das funções cita versão antiga do kit e regra que não está no AGENTS.md | ❌ aberto | E193 | - | |
| PND10-doc | A ficha PND-10 se contradiz sobre o que o Supply recebe e sobre a chave de IA | ❌ aberto | E192 | - | |
| PND10-supply | O envio de OS ao Supply está programado, mas nada o aciona | decisão | E147 | D41 | |
| ENT-5-mensal | A conferência mensal de 5% das OS foi criada, mas não roda nem aparece em tela | decisão | E076 | D22 | |
| ENT-trimestral | A troca trimestral de chaves e revisão de permissões não tem dono nem lembrete | decisão | E047 | D46 | |
| SFE-doc | A auditoria de tela cita lugares e números que mudaram | ❌ aberto | E191 | - | |
| SFE-limpar-sessao | O botão de recuperar de um erro apaga também as preferências da pessoa | ❌ aberto | E021 | - | |
| FEAT-doc | A lista de funções promete exclusão definitiva, cadastro e leitura por outro provedor | ❌ aberto | E195 | - | |
| FEAT-login-social | Entrar com Google ou Apple depende da Lovable e pode não funcionar no endereço atual | ⚠️ não verificável | E049 | D44 | |
| ARQ-doc | A página Documentação do sistema descreve partes que não existem mais | ❌ aberto | E194 | - | |
| README-doc | O README traz versões, números e situações da OS vencidos | ❌ aberto | E194 | - | |
| README-pdf | O PDF de auditoria do repositório está parado em 4 de dezembro | ❌ aberto | E194 | - | |
| AGENTS-regras | As instruções para agentes têm comando quebrado e não trazem as regras principais da casa | ❌ aberto | E022 | - | |
| ADR-docs | Cinco decisões registradas descrevem o sistema como era antes | ❌ aberto | E195 | - | |
| PRD-doc | O quadro de prontidão foi medido em 14/12 e não vale para a versão atual | ❌ aberto | E196 | - | |
| PRD-17 | Uma conta de teste criada em novembro pode seguir ativa em produção | ⚠️ não verificável | E048 | D45 | |
| GAR-E292 | O envio de trabalhos ao Fast Gravações está pronto do lado do Design, mas sem destino ligado | ❌ aberto | E074, E075 | D02 | |
| GAR-E085 | Falta provar a OS e a verificação em duas etapas com uma segunda pessoa | ⚠️ não verificável | E050 | D45 | |
| GAR-E086 | Falta provar a verificação em duas etapas com uma segunda pessoa | ⚠️ não verificável | E050 | - | |
| GAR-demo | Clientes e OS de demonstração convivem com os reais e podem entrar nos números | decisão | E073 | D21 | |
| EX-04 | Salvar sem internet fica parado e grava tudo sozinho quando a conexão volta | 🟨 parcial | E020 | - | |
| EX-12 | O repositório está público: qualquer pessoa lê o código e os relatórios | decisão | E055 | D42 | |
| EX-13 | Com o celular deitado, Sair fica fora do menu e quase não sobra espaço para os módulos | ❌ aberto | E152 | - | |
| EX-14 | Sem internet, a tela fica cerca de meio minuto em Carregando antes de mostrar o erro | ❌ aberto | E020 | - | |
| EX-21 | Abrir um módulo do menu pelo teclado perde o foco | ❌ aberto | E153 | - | |
| FE-18 | A estrela de favorito nos projetos recentes não guarda nada | ❌ aberto | E157 | D49 | |
| DS-O78 | A estrela de favorito nos projetos recentes não guarda nada | ❌ aberto | E157 | D49 | |
| FE-21 | A leitura de texto das imagens em lote para se a aba for fechada | ❌ aberto | E129–E131 | - | |
| DS-C36 | Favorito tem cor e símbolo diferentes conforme a tela | ❌ aberto | E158 | - | |
| DS-C42 | Há cores e estilos declarados que nenhuma tela usa | 🟨 parcial | E185 | - | |
| DS-C64 | As divisórias usam várias transparências da mesma cor | 🟨 parcial | E181 | - | |
| DS-K107 | Restam símbolos soltos e palavras em inglês no PDF do manual da marca | 🟨 parcial | E183 | - | |
| DS-K121 | Há componentes de base que nenhuma tela usa | 🟨 parcial | E185 | - | |
| PR-07 | Clientes, Catálogo e Biblioteca ficam escondidos dentro de Mockup Studio | decisão | E154 | D06 | |
| PR-08 | Configurações, Organização, Integrações, Auditoria, Documentação e Sair ocupam o rodapé do menu | decisão | E155 | D06 | |
| PR-09 | Parte do menu ainda está em inglês | decisão | E156 | D06 | |
| PR-31 | A Documentação técnica aparece no menu para todo mundo | decisão | E155 | D06 | |
| PR-32 | Botões e listas ficam rosa quando o mouse passa | decisão | E180 | D47 | |
| PR-34 | O sistema carrega três famílias de letra | decisão | E184 | D48 | |
| PR-35 | As fontes vêm do servidor do Google a cada abertura | decisão | E184 | D48 | |
| AF-11 | O gerador de PDF ainda é baixado ao abrir o Painel | 🟨 parcial | E167 | - | |
| AF-65 | O título da aba repete o nome do sistema na tela da OS | 🟨 parcial | E168 | - | |
| AF-67 | O ícone do sistema na tela inicial do celular não está nos tamanhos pedidos | 🟨 parcial | E168 | - | |
| P150-E138 | No tema escuro, o conteúdo pode ficar embaixo do menu aberto | 🟨 parcial | E010 | - | |
| P150-E123 | Tocar em Sair recarrega o sistema em vez de sair da conta | 🟨 parcial | E009 | - | |
| P150-E124 | O menu recolhido volta aberto ao recarregar a página | 🟨 parcial | E153 | - | |
| P150-E054 | Ícones ao lado de texto usam um tamanho que não existe e aparecem grandes | 🟨 parcial | E159 | - | |
| P150-E041 | Listas grandes e números do painel ainda demoram a aparecer | 🟨 parcial | E160 | - | |
| P150-E056 | O rodapé do menu passou do limite de altura combinado | 🟨 parcial | E152 | - | |
| P150-E059 | Botões carregando ainda podem ser clicados e um botão tem 20 px | 🟨 parcial | E166 | - | |
| P150-E130 | Dois botões só com ícone no Moodboard não têm nome | 🟨 parcial | E162 | - | |
| P150-E129 | A tela Arquivados não aparece na busca rápida | 🟨 parcial | E153 | - | |
| P150-E072 | A etiqueta pequena foi criada mas não funciona | 🟨 parcial | E182 | - | |
| P150-E045 | Os contadores do menu e do sino perderam o tamanho pequeno | 🟨 parcial | E182 | - | |
| P150-E040 | Onze camadas voltaram a usar número solto | 🟨 parcial | E181 | - | |
| P150-E050 | Seis títulos de seção seguem com tamanho próprio | 🟨 parcial | E178 | - | |
| P150-E055 | Três links do Novo Vídeo perdem contraste com o mouse em cima | 🟨 parcial | E181 | - | |
| P150-E058 | Três espaços fora do padrão de 8 px voltaram | 🟨 parcial | E181 | - | |
<!-- prettier-ignore-end -->
