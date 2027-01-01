# Plano de execução em 200 etapas — Promo Design V2

## 1. Cabeçalho

- **Sistema:** Promo Design V2, repositório `adm01-debug/Promo_Design_V2`, branch base `main`.
- **Auditoria usada:** `docs/pendencias/_auditoria-implementacao-2026-11-28.md` (planejado × implementado, HEAD auditado `14dfe1e`) e seus complementos (`_master.md`, `_orfaos-2026-12-17.md`, `_exportar-excluir-2026-12-26.md`, PND-01 a PND-10, `BACKEND_AUDIT_REPORT.md`, `prod-readiness.md`, `enterprise-audit-report.md`, `FEATURES.md` e demais documentos de estado); `docs/auditoria-front-2026-12-26.md` (71 achados); e, em `docs/auditoria-design/`, tudo que nenhum plano cobria: `AUDITORIA-COMPLETA.md` §1.5, `AUDITORIA.md` §6 (backlog) e §8, e as propostas do `PLANO-150.md`.
- **HEAD atual:** `820f1d8a` (30/12/2026), já publicado na Vercel. Mais de 300 commits entraram depois do HEAD auditado; por isso cada item foi reconferido lendo o código desse HEAD, sem confiar em marca de feito.
- **Data do plano:** 25/12/2026, refeito em 31/12/2026 sobre o HEAD novo.
- **Itens examinados:** 493 · **em aberto:** 251, todos com etapa · **excluídos:** 242 · **Etapas:** 200 · **Ondas:** 10, mais preparação e fechamento · **Decisões do dono:** 52 · **Etapas R3:** 29.
- **Marcados como feitos que não estão:** 40 das 150 etapas do `PLANO-150.md` e parte do `E492-LISTA.md`. Eles entram aqui com os IDs `P150-Exxx`.
- **Não verificado:** o banco de produção (o conector recusou o acesso em 25/12) e as telas em navegador. Onde isso muda a conclusão, a etapa começa medindo.
- **Numeração:** `E001` a `E200` são deste plano. Em branch e PR use `P200-Exxx`, porque o `PLANO-150.md` também usa `Exxx`.
- **Arquivos:** as etapas ficam em `etapas/`, por onda, com o diagrama de dependências; a matriz, em [`MATRIZ_RASTREABILIDADE.md`](MATRIZ_RASTREABILIDADE.md); o andamento, em [`plano_200_etapas.csv`](plano_200_etapas.csv).

## 2. Resumo para o dono

1. **Nada se perde e todo mundo entra e sai:** o que a pessoa salvou volta a abrir, Sair encerra a conta e convite funciona.
2. **O cliente aprova exatamente a arte montada:** a arte que o cliente vê, compara e recebe em PDF é a mesma que a equipe montou.
3. **Falha avisa, publicação confere e chaves trocadas:** erro em produção avisa alguém, publicação sai na ordem certa e as chaves expostas deixam de valer.
4. **Ordens de serviço confiáveis:** prazo, situação e número da OS batem com a realidade, e a equipe acha a ordem que procura.
5. **Clientes e Catálogo inteiros:** a busca acha qualquer cadastro, os números valem para tudo e o cliente fica ligado às suas ordens.
6. **Imagens e vídeos por IA que chegam ao fim:** o que foi gerado e pago aparece, abre e pode ser reencontrado.
7. **Biblioteca e marca fáceis de usar:** cada arquivo é achado, classificado e compartilhado sem retrabalho.
8. **Organização, auditoria e integrações que o dono entende:** a tela mostra pessoas pelo nome, números verdadeiros e só a integração que está viva.
9. **Menu, celular e leitura para todos:** achar a tela, ler e tocar funciona no celular, no teclado e no leitor de tela.
10. **Um só padrão e nada sobrando:** a mesma coisa tem a mesma cara em todas as telas e o que morreu sai do sistema.

Depende de você: as 52 decisões abaixo, cada uma com recomendação, e o sim antes de aplicar cada uma das 29 etapas R3. O mais urgente é a etapa E006: hoje um rascunho de mockup salvo abre vazio, e continuar a edição pode gravar por cima do trabalho antigo.

## 3. Decisões pendentes

Responda pelo número, por exemplo "D01 A, D02 B". Sem resposta, vale a última linha de cada decisão. Se a resposta dispensar uma etapa, ela fecha como não se aplica.

### D01 — Unir os dois editores de mockup em um só?

- **Itens afetados:** PR-01
- **Opções:** (A) Sim, em etapas: primeiro o formato salvo, depois a tela. Prazo maior, um só lugar para corrigir. (B) Manter os dois e corrigir só os defeitos. Mais barato agora, cada melhoria custa em dobro.
- **Recomendação:** A, depois de resolvidos os defeitos que o cliente vê.
- **Etapas bloqueadas:** E171–E173
- **Se não houver resposta:** os dois editores continuam, com os defeitos corrigidos nas ondas 1 e 2.

### D02 — Como o Fast Gravações acessa a arte de cada trabalho?

- **Itens afetados:** GAR-E292
- **Opções:** (A) O Design manda um endereço temporário junto com o envio. Simples, mas o endereço pode vencer na fila. (B) O Fast pede o endereço na hora de usar. Exige um ajuste no Fast, e o endereço nunca vence.
- **Recomendação:** B, porque o trabalho parado na fila não perde a arte.
- **Etapas bloqueadas:** E074, E075
- **Se não houver resposta:** o envio ao Fast continua sem destino ligado e a equipe segue mandando por fora.

### D03 — Ligar a ordem de serviço ao cadastro do cliente e mostrar o histórico dele?

- **Itens afetados:** PR-17, PR-16
- **Opções:** (A) Sim: escolher o cliente preenche a ordem, e o cadastro mostra as últimas. As antigas só são ligadas quando o nome bate com um único cliente. (B) Não: continuar digitando o cliente em cada ordem.
- **Recomendação:** A, porque evita nome digitado de três jeitos.
- **Etapas bloqueadas:** E082–E084
- **Se não houver resposta:** a ordem continua com o cliente digitado à mão.

### D04 — Autoriza gastar um valor pequeno e limitado para provar a geração por IA?

- **Itens afetados:** FN-3.5
- **Opções:** (A) Texto, leitura de imagem e uma imagem agora; vídeo depois. (B) Tudo de uma vez, vídeo incluído.
- **Recomendação:** A, com teto combinado antes.
- **Etapas bloqueadas:** E112, E113
- **Se não houver resposta:** a geração por IA segue sem prova de ponta a ponta e o quadro de prontidão diz isso.

### D05 — Como a pessoa convidada que ainda não tem conta entra?

- **Itens afetados:** AF-32
- **Opções:** (A) O administrador cria a conta à mão, e ela aceita pelo link. Sem custo, depende de alguém. (B) O próprio convite cria a conta e manda o e-mail de acesso. Uma função nova, sem trabalho manual.
- **Recomendação:** B, depois de corrigir o aceite.
- **Etapas bloqueadas:** E013
- **Se não houver resposta:** o aceite e o link são corrigidos, e a conta nova continua sendo criada à mão.

### D06 — Reorganizar o menu?

- **Itens afetados:** PR-07, PR-08, PR-09, PR-31
- **Opções:** (A) Sim: módulo Arquivos (Biblioteca, Coleções, Catálogo, Clientes), menu da conta com as telas administrativas e Sair, Documentação só para dono e administrador, e nomes em português. (B) Deixar a ordem e os nomes atuais e só fazer o menu rolar no celular.
- **Recomendação:** A: os endereços não mudam, só o lugar no menu.
- **Etapas bloqueadas:** E154–E156
- **Se não houver resposta:** só o menu que rola e o Sair são entregues.

### D07 — Quer ver e cancelar os links públicos da marca?

- **Itens afetados:** PR-27
- **Opções:** (A) Sim, na janela Compartilhar, com validade e quem criou. (B) Não, só baixar a validade de 30 para 7 dias.
- **Recomendação:** A: um link mandado errado fecha na hora, e o registro fica guardado.
- **Etapas bloqueadas:** E125, E126
- **Se não houver resposta:** link enviado por engano segue aberto até vencer.

### D08 — Onde pôr o botão Arquivar que falta?

- **Itens afetados:** EXP-botao-arquivar
- **Opções:** (A) Em todas as listas: contatos, categorias, coleções, prompts, estilos e imagens geradas. (B) Só em contatos, categorias e coleções.
- **Recomendação:** B primeiro, o resto se alguém pedir.
- **Etapas bloqueadas:** E150
- **Se não houver resposta:** as listas continuam sem Arquivar; o que já foi arquivado passa a poder voltar.

### D09 — As imagens de referência do Moodboard devem influenciar o vídeo?

- **Itens afetados:** FE-12
- **Opções:** (A) Sim: gravar e enviar ao gerador, se o modelo contratado aceitar. Pode mudar o custo por vídeo. (B) Por enquanto não: esconder o campo.
- **Recomendação:** B já, e A só depois de confirmar que o modelo aceita.
- **Etapas bloqueadas:** E101
- **Se não houver resposta:** o campo sai da tela, porque hoje promete o que não entrega.

### D10 — O controle de consistência do personagem deve existir?

- **Itens afetados:** FE-13
- **Opções:** (A) Sim: gravar e virar instrução no texto do vídeo. (B) Não: tirar o controle.
- **Recomendação:** B: é honesto e não precisa mexer no banco.
- **Etapas bloqueadas:** E102 (outra depende delas)
- **Se não houver resposta:** a etapa espera; o controle segue sem efeito.

### D11 — Ordem Entregue, com a peça já no cliente, conta como atrasada?

- **Itens afetados:** EX-08, FE-01
- **Opções:** (A) Não: o atraso vale só até a entrega. (B) Sim, até alguém marcar Concluída.
- **Recomendação:** A.
- **Etapas bloqueadas:** E057 (outras 4 dependem delas)
- **Se não houver resposta:** corrige-se só a ordem que vence hoje, que não é atraso em nenhuma das opções.
- **Decidido em 31/12/2026 (recomendação, sem outra resposta do dono):** A — a ordem Entregue não conta como atrasada; e a que vence hoje só passa a contar amanhã (dia local). Entregue em E057.

### D12 — Trocar a situação dentro da ordem deve gravar na hora?

- **Itens afetados:** FE-03, DS-O66
- **Opções:** (A) Sim, como já acontece na lista, com aviso de sucesso ou erro. (B) Não: espera o Salvar, com o aviso Alterações não salvas.
- **Decisão:** A (aplicada na E058: grava na hora, com aviso; cancelar pede confirmação).
- **Etapas bloqueadas:** E058 (outras 4 dependem delas)
- **Se não houver resposta:** fica o Salvar, com o aviso escrito (opção B, que não muda a regra).

### D13 — Que número recebe a ordem duplicada?

- **Itens afetados:** FE-05
- **Opções:** (A) Um número novo no padrão da casa, com Cópia da OS X nas observações. (B) O mesmo número com sufixo -2, -3.
- **Recomendação:** A.
- **Etapas bloqueadas:** E061
- **Se não houver resposta:** duplicar duas vezes a mesma ordem continua dando erro.

### D14 — Filtrar ordens por prazo (atrasadas, hoje, esta semana)?

- **Itens afetados:** PR-13
- **Opções:** (A) Sim, na própria lista. (B) Não, usar o painel.
- **Recomendação:** A.
- **Etapas bloqueadas:** E066 (outras 2 dependem delas)
- **Se não houver resposta:** a lista fica sem o filtro.

### D15 — Mostrar no topo do Dashboard as ordens atrasadas, as de hoje e as paradas?

- **Itens afetados:** PR-10
- **Opções:** (A) Sim. (B) Não, manter só no painel de ordens.
- **Recomendação:** A.
- **Etapas bloqueadas:** E067
- **Se não houver resposta:** o Dashboard fica como está.

### D16 — Mudar a situação de várias ordens de uma vez?

- **Itens afetados:** PR-12
- **Opções:** (A) Sim, só para o próximo passo comum a todas e nunca cancelar em lote. (B) Não.
- **Recomendação:** A.
- **Etapas bloqueadas:** E068
- **Se não houver resposta:** cada ordem continua sendo aberta uma a uma.

### D17 — Criar uma visão só de leitura da ordem para a produção?

- **Itens afetados:** PR-11
- **Opções:** (A) Sim, com letra grande, arte e situação. (B) Não.
- **Recomendação:** A.
- **Etapas bloqueadas:** E071
- **Se não houver resposta:** a produção continua abrindo o formulário editável.

### D18 — Guardar rascunho da ordem que está sendo digitada?

- **Itens afetados:** PR-15
- **Opções:** (A) No próprio navegador, por 7 dias. (B) No banco, visível à equipe. (C) Não guardar.
- **Recomendação:** A.
- **Etapas bloqueadas:** E070
- **Se não houver resposta:** fechar o navegador continua perdendo a ordem não salva.

### D19 — Oferecer a lista de ordens em tabela?

- **Itens afetados:** PR-14
- **Opções:** (A) Sim, como opção no computador. (B) Não: os cartões já mostram 8 por tela.
- **Recomendação:** B por enquanto; o filtro de prazo rende mais.
- **Etapas bloqueadas:** E069
- **Se não houver resposta:** nada muda.

### D20 — Dar uma cor própria à situação Entregue?

- **Itens afetados:** PR-33
- **Opções:** (A) Sim, verde-azulado, e Concluída fica no verde atual. (B) Manter a mesma cor e usar só o ícone.
- **Recomendação:** A.
- **Etapas bloqueadas:** E072
- **Se não houver resposta:** as duas seguem iguais.

### D21 — O que fazer com os 8 clientes e as 20 ordens de demonstração?

- **Itens afetados:** GAR-demo
- **Opções:** (A) Arquivar os 28. (B) Manter e tirar dos números dos painéis.
- **Recomendação:** B até o fim do treinamento, depois A.
- **Etapas bloqueadas:** E073
- **Se não houver resposta:** eles seguem contando nos painéis.

### D22 — Ligar a conferência mensal de 5% das ordens?

- **Itens afetados:** ENT-5-mensal
- **Opções:** (A) Sim, e mostrar o resultado na Auditoria. (B) Deixar desligada e corrigir o documento.
- **Recomendação:** A.
- **Etapas bloqueadas:** E076
- **Se não houver resposta:** fica desligada, e o documento passa a dizer isso.

### D23 — Que dados a mais guardar no cadastro do cliente?

- **Itens afetados:** AF-59
- **Opções:** (A) Só CNPJ e cidade/UF. (B) CNPJ, endereço completo e CEP. (C) Nenhum.
- **Recomendação:** A.
- **Etapas bloqueadas:** E080
- **Se não houver resposta:** o cadastro fica como está; separar ativos de arquivados não depende disto.

### D24 — Levar os gráficos do Catálogo e dos históricos para o Analytics?

- **Itens afetados:** PR-25
- **Opções:** (A) Sim, tirando das telas de trabalho. (B) Deixar onde estão.
- **Recomendação:** B até o Analytics abrir para mais gente que o administrador.
- **Etapas bloqueadas:** E088
- **Se não houver resposta:** nada muda.

### D25 — O cliente deve ser obrigado a dizer o motivo ao rejeitar a arte?

- **Itens afetados:** FE-23
- **Opções:** (A) Sim, com um texto curto. (B) Não, manter só o aviso.
- **Recomendação:** A: a rejeição é definitiva e sem motivo não serve para refazer.
- **Etapas bloqueadas:** E034
- **Se não houver resposta:** continua opcional.

### D26 — Pôr marca e contato da empresa nas páginas que o cliente abre?

- **Itens afetados:** PR-04
- **Opções:** (A) Logo e WhatsApp, que você informa. (B) Só a logo.
- **Recomendação:** A.
- **Etapas bloqueadas:** E035
- **Se não houver resposta:** as páginas seguem sem identificação.

### D27 — Juntar Rascunhos e Histórico de mockups em uma tela só?

- **Itens afetados:** PR-02
- **Opções:** (A) Sim: Meus mockups, com busca e filtro. (B) Manter as duas.
- **Recomendação:** A: hoje o conteúdo é idêntico.
- **Etapas bloqueadas:** E174
- **Se não houver resposta:** as duas continuam.

### D28 — Criar uma tela de conferência do mockup para o celular?

- **Itens afetados:** PR-03
- **Opções:** (A) Sim: arte, faces, situação e link, com Editar mesmo assim. (B) Manter o editor completo no celular.
- **Recomendação:** A.
- **Etapas bloqueadas:** E175
- **Se não houver resposta:** o editor completo continua abrindo no celular.

### D29 — Permitir tentar de novo, pela Fila, uma geração que falhou?

- **Itens afetados:** PR-22
- **Opções:** (A) Sim, com botão que gasta uma nova geração. (B) Não.
- **Recomendação:** A.
- **Etapas bloqueadas:** E096
- **Se não houver resposta:** a pessoa refaz o pedido do zero.

### D30 — Tirar as repetições de Gerar Imagem e da Fila?

- **Itens afetados:** PR-19, PR-20
- **Opções:** (A) Sim: estilo só no painel da esquerda, e um filtro só na Fila. (B) Manter os dois caminhos.
- **Recomendação:** A.
- **Etapas bloqueadas:** E097, E099
- **Se não houver resposta:** só o estilo repetido por engano é corrigido.

### D31 — Recolher as opções avançadas do Novo Vídeo?

- **Itens afetados:** PR-21
- **Opções:** (A) Sim: Movimentos, Quadros e Prompt gerado começam fechados. (B) Manter tudo aberto.
- **Recomendação:** A.
- **Etapas bloqueadas:** E107
- **Se não houver resposta:** fica tudo aberto.

### D32 — Onde fica o formulário de estilo da marca?

- **Itens afetados:** PR-24
- **Opções:** (A) Em janela, aberta por Novo estilo e Editar. (B) Fixo no topo, mais compacto.
- **Recomendação:** A.
- **Etapas bloqueadas:** E109
- **Se não houver resposta:** faz-se só a versão compacta (opção B).

### D33 — Como comparar arquivos da Biblioteca?

- **Itens afetados:** PR-26
- **Opções:** (A) Marcar de 2 a 4 na Biblioteca e abrir a comparação que já existe. (B) Juntar Biblioteca e Pré-visualização em uma tela.
- **Recomendação:** A: pouca mudança e nenhum link quebrado.
- **Etapas bloqueadas:** E128
- **Se não houver resposta:** é preciso sair da Biblioteca e escolher de novo.

### D34 — Qual o tamanho máximo de arquivo?

- **Itens afetados:** FN-4.4-upload
- **Opções:** (A) Manter 20 MB. (B) Subir para 50 MB, teto do plano atual.
- **Recomendação:** A até aparecer pedido real; acima de 50 MB exige plano pago.
- **Etapas bloqueadas:** E120
- **Se não houver resposta:** fica em 20 MB.

### D35 — O custo de IA aparece em que moeda?

- **Itens afetados:** FE-19
- **Opções:** (A) Dólar, rotulado US$ em todas as telas. (B) Real, com câmbio e data definidos por você.
- **Recomendação:** A, porque não inventa câmbio.
- **Etapas bloqueadas:** E136
- **Se não houver resposta:** usa-se US$, que é a moeda da cobrança a confirmar no banco.

### D36 — Ver o antes e o depois de cada alteração sem sair da lista da Auditoria?

- **Itens afetados:** PR-28
- **Opções:** (A) Sim, usando a janela que já existe. (B) Não, só na página do evento.
- **Recomendação:** A.
- **Etapas bloqueadas:** E143
- **Se não houver resposta:** fica só a página do evento.

### D37 — A tela Integrações deve abrir na fila que está em uso?

- **Itens afetados:** PR-29
- **Opções:** (A) Sim, e a antiga vira Histórico. (B) Uma tela única com as duas filas.
- **Recomendação:** A.
- **Etapas bloqueadas:** E145 (outra depende delas)
- **Se não houver resposta:** ela continua abrindo na fila aposentada.

### D38 — Mover os painéis técnicos do banco para uma tela Sistema?

- **Itens afetados:** PR-30
- **Opções:** (A) Sim, só para o administrador da plataforma. (B) Uma aba Sistema na mesma tela.
- **Recomendação:** A.
- **Etapas bloqueadas:** E140
- **Se não houver resposta:** os painéis são só traduzidos onde estão.

### D39 — Tirar os botões de limpeza de tabela, que sempre dão erro?

- **Itens afetados:** SLO-vacuum
- **Opções:** (A) Tirar: o banco já faz isso sozinho. (B) Fazer funcionar por agendamento.
- **Recomendação:** A.
- **Etapas bloqueadas:** E138 (outras 3 dependem delas)
- **Se não houver resposta:** os botões continuam dando erro.

### D40 — Cortar sozinho o envio para um sistema que está fora do ar?

- **Itens afetados:** FN-4.1-breaker
- **Opções:** (A) Não por enquanto: prazo e novas tentativas bastam para o volume atual. (B) Sim, no envio que está em uso.
- **Recomendação:** A, e corrigir o documento.
- **Etapas bloqueadas:** E146
- **Se não houver resposta:** vale a opção A.

### D41 — O Design deve avisar o Supply quando nasce uma ordem?

- **Itens afetados:** PND10-supply
- **Opções:** (A) Não: retirar o que ficou pronto e nunca é acionado. (B) Sim: definir em que momento avisar.
- **Recomendação:** A.
- **Etapas bloqueadas:** E147
- **Se não houver resposta:** o código fica parado como está.

### D42 — O repositório deve continuar público?

- **Itens afetados:** EX-12
- **Opções:** (A) Tornar privado. Os testes passam a gastar a cota de minutos do GitHub. (B) Manter público e tirar os relatórios de auditoria.
- **Recomendação:** A: o sistema é interno.
- **Etapas bloqueadas:** E055
- **Se não houver resposta:** continua público, e nada novo sobre falhas abertas é escrito nele.

### D43 — Assinar o plano pago do banco para recusar senhas já vazadas?

- **Itens afetados:** FN-4.1-HIBP
- **Opções:** (A) Assinar e ligar. (B) Não assinar e exigir verificação em duas etapas de todos.
- **Recomendação:** B já; A quando o plano for assinado por outro motivo.
- **Etapas bloqueadas:** E054
- **Se não houver resposta:** nada muda e o item segue aberto.

### D44 — Se entrar com Google ou Apple não funcionar, o que fazer?

- **Itens afetados:** FEAT-login-social
- **Opções:** (A) Tirar os botões. (B) Ligar direto no provedor do banco.
- **Recomendação:** A, já que só entra quem o administrador libera.
- **Etapas bloqueadas:** E049
- **Se não houver resposta:** a etapa só mede e registra se funciona.

### D45 — Pode haver uma conta oficial de teste?

- **Itens afetados:** PRD-17, GAR-E085
- **Opções:** (A) Sim: uma só, com papel mínimo e dono definido, usada também na prova com segunda pessoa. (B) Não: desativar a que existe e usar alguém da equipe por 15 minutos.
- **Recomendação:** A.
- **Etapas bloqueadas:** E048, E050
- **Se não houver resposta:** a prova com segunda pessoa não acontece.

### D46 — Quem revisa chaves e permissões a cada três meses?

- **Itens afetados:** ENT-trimestral
- **Opções:** (A) Você, com lembrete e roteiro pronto. (B) Ninguém: tirar a promessa do documento.
- **Recomendação:** A.
- **Etapas bloqueadas:** E047
- **Se não houver resposta:** fica sem dono.

### D47 — Trocar o rosa que aparece ao passar o mouse por um cinza?

- **Itens afetados:** PR-32
- **Opções:** (A) Sim, e o rosa fica só para favorito e destaque. (B) Manter.
- **Recomendação:** A.
- **Etapas bloqueadas:** E180
- **Se não houver resposta:** nada muda.

### D48 — Ficar com duas famílias de letra, guardadas no próprio site?

- **Itens afetados:** PR-34, PR-35
- **Opções:** (A) Sim: abre mais rápido e não depende do Google. (B) Manter três famílias vindas do Google.
- **Recomendação:** A.
- **Etapas bloqueadas:** E184
- **Se não houver resposta:** nada muda.

### D49 — A estrela dos projetos recentes, que não guarda nada, deve existir?

- **Itens afetados:** FE-18, DS-O78
- **Opções:** (A) Não: tirar do cartão. (B) Sim: gravar por pessoa, com filtro de favoritos.
- **Recomendação:** A.
- **Etapas bloqueadas:** E157 (outra depende delas)
- **Se não houver resposta:** a estrela continua sem efeito.

### D50 — Remover o código do Bitrix e das exportações que nenhuma tela usa?

- **Itens afetados:** MST-bitrix-call, ORF-exportacao
- **Opções:** (A) Remover; o histórico do Git guarda. (B) Manter na lista de permitidos.
- **Recomendação:** A: não é dado de cliente.
- **Etapas bloqueadas:** E186, E187
- **Se não houver resposta:** fica como está.

### D51 — Tirar do ar a ponte de dados e a limpeza que já não limpa?

- **Itens afetados:** ORF-bridge, EXP-cleanup
- **Opções:** (A) Tirar as duas, sem apagar nenhum dado, depois de confirmar que nenhum sistema irmão chama. (B) Manter publicadas.
- **Recomendação:** A.
- **Etapas bloqueadas:** E188, E189
- **Se não houver resposta:** continuam no ar sem uso.

### D52 — O relatório da empresa promete visualização 3D. Construir ou tirar do texto?

- **Itens afetados:** FN-2.7
- **Opções:** (A) Tirar do texto. (B) Planejar o 3D, que é grande e tem custo.
- **Recomendação:** A.
- **Etapas bloqueadas:** E191
- **Se não houver resposta:** tira-se a promessa do texto, porque hoje ela é falsa.

## 4. Regras globais de execução

1. Uma etapa por vez por agente. Marque no CSV "em andamento — agente — data/hora" antes de começar; não pegue etapa já marcada.
2. Antes de começar, liste as PRs abertas. Se alguma toca os mesmos arquivos, pare e reporte.
3. Branch nova a partir da `main` atualizada: `<prefixo>/<tipo>-P200-E<NNN>-<slug>-<AAMMDD-HHMM>`. Nunca commit na `main` nem em branch de outro agente.
4. Diff mínimo: só o que a etapa pede. Outro problema vai para a seção 8, sem correção.
5. Commit curto em português com prefixo. A PR traz a etapa (`P200-E<NNN>`), os IDs, a causa e o que foi verificado de verdade.
6. R3 (migration, dado, permissão, chave, CI, custo, arquitetura): abra a PR e não faça merge sem aprovação humana registrada.
7. Nunca afirme que testou o que não rodou. Sem prova, escreva `não verificado — motivo`.
8. Ao concluir: marque o checklist, anexe a evidência, atualize CSV e matriz (`✅ concluída`, `⛔ bloqueada — motivo`, `↩️ revertida`, `⏭ não se aplica — Dxx`).
9. Primeira ação de toda etapa: abrir o arquivo citado e confirmar que o problema ainda existe. Se sumiu, feche como resolvido por terceiros, com a prova.
10. Travou: registre o erro exato na etapa e pare. Não pule para outra nem contorne a regra.
11. Regras fixas do dono, que prevalecem sobre o plano: nada é apagado do sistema (excluir é arquivar); lista ou relatório com dado de cliente não é exportado pelas telas; nada novo depende do Bitrix24; merge na `main` publica em produção; segredo nunca entra em código, commit ou resposta; o repositório é público, então não descreva nele falha de segurança aberta.
12. Checagem que diz "tela" se faz na produção, com um usuário de teste, e a captura vai na PR sem dado de cliente.

## 5. Mapa de ondas

Uma onda abre quando a etapa de verificação da anterior fechou. Etapa sem dependência pode ser adiantada se não dividir arquivo com outra em andamento.

<!-- prettier-ignore-start -->
| Onda | Objetivo | Etapas | R3 | Esperam decisão | Arquivos |
| --- | --- | --- | --- | --- | --- |
| Preparação | saber o que mudou, ter os acessos certos e as respostas do dono antes de mexer | E001–E005 | 0 | 0 | [E001–E005](etapas/onda-00-preparacao.md) |
| 1. Nada se perde e todo mundo entra e sai | o que a pessoa salvou volta a abrir, Sair encerra a conta e convite funciona | E006–E023 | 2 | 1 | [E006–E014](etapas/onda-01-nada-se-perde-e-todo-mundo-entra-1.md), [E015–E023](etapas/onda-01-nada-se-perde-e-todo-mundo-entra-2.md) |
| 2. O cliente aprova exatamente a arte montada | a arte que o cliente vê, compara e recebe em PDF é a mesma que a equipe montou | E024–E039 | 2 | 2 | [E024–E030](etapas/onda-02-o-cliente-aprova-exatamente-a-ar-1.md), [E031–E039](etapas/onda-02-o-cliente-aprova-exatamente-a-ar-2.md) |
| 3. Falha avisa, publicação confere e chaves trocadas | erro em produção avisa alguém, publicação sai na ordem certa e as chaves expostas deixam de valer | E040–E056 | 12 | 6 | [E040–E056](etapas/onda-03-falha-avisa-publicacao-confere-e.md) |
| 4. Ordens de serviço confiáveis | prazo, situação e número da OS batem com a realidade, e a equipe acha a ordem que procura | E057–E077 | 3 | 14 | [E057–E065](etapas/onda-04-ordens-de-servico-confiaveis-1.md), [E066–E077](etapas/onda-04-ordens-de-servico-confiaveis-2.md) |
| 5. Clientes e Catálogo inteiros | a busca acha qualquer cadastro, os números valem para tudo e o cliente fica ligado às suas ordens | E078–E090 | 3 | 5 | [E078–E090](etapas/onda-05-clientes-e-catalogo-inteiros.md) |
| 6. Imagens e vídeos por IA que chegam ao fim | o que foi gerado e pago aparece, abre e pode ser reencontrado | E091–E114 | 1 | 9 | [E091–E102](etapas/onda-06-imagens-e-videos-por-ia-que-cheg-1.md), [E103–E114](etapas/onda-06-imagens-e-videos-por-ia-que-cheg-2.md) |
| 7. Biblioteca e marca fáceis de usar | cada arquivo é achado, classificado e compartilhado sem retrabalho | E115–E132 | 3 | 4 | [E115–E122](etapas/onda-07-biblioteca-e-marca-faceis-de-usa-1.md), [E123–E132](etapas/onda-07-biblioteca-e-marca-faceis-de-usa-2.md) |
| 8. Organização, auditoria e integrações que o dono entende | a tela mostra pessoas pelo nome, números verdadeiros e só a integração que está viva | E133–E151 | 3 | 8 | [E133–E140](etapas/onda-08-organizacao-auditoria-e-integrac-1.md), [E141–E150](etapas/onda-08-organizacao-auditoria-e-integrac-2.md), [E151](etapas/onda-08-organizacao-auditoria-e-integrac-3.md) |
| 9. Menu, celular e leitura para todos | achar a tela, ler e tocar funciona no celular, no teclado e no leitor de tela | E152–E169 | 0 | 4 | [E152–E160](etapas/onda-09-menu-celular-e-leitura-para-todo-1.md), [E161–E169](etapas/onda-09-menu-celular-e-leitura-para-todo-2.md) |
| 10. Um só padrão e nada sobrando | a mesma coisa tem a mesma cara em todas as telas e o que morreu sai do sistema | E170–E190 | 0 | 11 | [E170–E180](etapas/onda-10-um-so-padrao-e-nada-sobrando-1.md), [E181–E190](etapas/onda-10-um-so-padrao-e-nada-sobrando-2.md) |
| Fechamento | documentos dizem a verdade e todo item da auditoria tem um fim registrado | E191–E200 | 0 | 1 | [E191–E200](etapas/onda-11-fechamento.md) |
<!-- prettier-ignore-end -->

Paralelismo e sequência de cada etapa estão na linha "Onda / ordem" e no diagrama do arquivo da onda.

## 6. Matriz de rastreabilidade

Os 251 IDs em aberto, com etapa e decisão, estão em [`MATRIZ_RASTREABILIDADE.md`](MATRIZ_RASTREABILIDADE.md). Todo ID tem etapa.

## 7. Apêndice: excluídos

132 itens conferidos no código como resolvidos ou sem efeito, e 110 etapas do `PLANO-150.md` confirmadas no código (sem medir em navegador). O `PLANO-150.md` é plano próprio e não é repetido aqui.

**Etapas do PLANO-150 confirmadas:** E001–E015, E017–E023, E025, E026, E028–E039, E042–E044, E046–E049, E051–E053, E057, E061, E062, E065–E067, E069–E071, E074–E084, E086, E088–E096, E098–E110, E114, E116, E117, E119, E120, E122, E125–E128, E134–E137, E140, E142, E145, E147–E150.

<!-- prettier-ignore-start -->
| ID | Item | Por que saiu |
| --- | --- | --- |
| EX-07 | Exportar PDF da lista dizia que não havia OS quando a busca tinha falhado | sem efeito: Nada: o botão Exportar PDF da lista saiu da tela pela regra do dono (exportar lista com (…) |
| DS-M109 | Dashboard e Voltar ao início repetidos na página não encontrada | resolvido: src/pages/NotFound.tsx:7-10 e 85-91 (só o link Ir para o início leva (…) |
| DS-O71 | Título prometia custo por dia e o gráfico só mostrava chamadas | resolvido: src/features/dashboard/pages/DashboardAnalyticsPage.tsx:167 e 182-188 (…) |
| DS-O123 | Com um dia de uso, a barra do Analytics ocupava o gráfico todo | resolvido: src/features/dashboard/pages/DashboardAnalyticsPage.tsx:116-119 e 178 (…) |
| DS-O88 | Área de envio da arte não funcionava pelo teclado | resolvido: src/features/service-orders/components/ArtUploadField.tsx:136-150 |
| DS-O110 | Emojis usados como ícone no Catálogo e no Diagnóstico | resolvido: src/features/catalog/components/CatalogProductGrid.tsx:152-162 e (…) |
| DS-O111 | Configurações mostrava métricas internas a qualquer usuário | resolvido: src/pages/Settings.tsx:397, 491 e 493 (só dono e administrador) |
| DS-A19 | Áreas de arrastar arquivo não aceitavam teclado | resolvido: src/features/service-orders/components/ArtUploadField.tsx:136-150. |
| DS-A21 | Filtro ativo só se diferenciava pela cor | resolvido: src/components/FilterChip.tsx:44 e 56 (sinal ✓ e aria-pressed) usado (…) |
| PR-18 | Janela de contatos põe a lista antes do formulário | resolvido: src/features/clients/components/ClientContactsDialog.tsx:139-194 (…) |
| AF-01 | OS era criada sem a organização | resolvido: src/features/service-orders/hooks/use-service-orders.ts:325-333 |
| AF-09 | Troca de situação e arquivamento confirmavam antes da resposta | resolvido: src/features/service-orders/hooks/use-service-orders.ts:483-501. |
| AF-15 | Envio de arte da OS não abria pelo teclado | resolvido: src/features/service-orders/components/ArtUploadField.tsx:67-74 e (…) |
| AF-20 | Cadastro de cliente sem rótulo ligado aos campos | resolvido: src/features/clients/pages/ClientsPage.tsx:431-473 |
| AF-22 | Texto pequeno com pouca opacidade era difícil de ler | resolvido: src/features/service-orders/pages/ServiceOrderList.tsx:481-525 (…) |
| AF-23 | Lista de OS avisava sucesso mesmo quando a gravação falhava | resolvido: src/features/service-orders/pages/ServiceOrderList.tsx:171-188 |
| AF-24 | Trocar a arte duas vezes seguidas podia levar a arte antiga ao PDF | resolvido: src/features/service-orders/pages/ServiceOrder.tsx:287-314 |
| AF-33 | Filtro da lista de OS não cobria todas as situações | resolvido: src/features/service-orders/pages/ServiceOrderList.tsx:75-84. |
| AF-34 | Editar um produto reativava produto desativado | resolvido: src/features/catalog/hooks/use-catalog.ts:160-170. |
| AF-47 | Dois toques em Salvar geravam erro técnico na OS | resolvido: src/features/service-orders/pages/ServiceOrder.tsx:99, 437 e 1029 |
| AF-49 | Linha da lista de OS passava da borda no celular | resolvido: src/features/service-orders/pages/ServiceOrderList.tsx:451-535 |
| AF-56 | Aviso de OS atualizada perdia mudanças quando a consulta falhava | resolvido: src/features/service-orders/hooks/use-service-order-realtime.ts:29-47 |
| AF-58 | Cartões de situação do painel de OS abriam a lista sem filtro | resolvido: src/features/service-orders/pages/ServiceOrderDashboard.tsx:166-170 |
| AF-61 | Convite vencido tinha botão que não fazia nada | resolvido: src/pages/Dashboard.tsx:86-94 e 321-336. |
| AF-69 | Exclusões usavam a janela do navegador | resolvido: src/components/ConfirmDialog.tsx:31 (nenhum confirm( em src; clientes (…) |
| AF-71 | Nome cortado do produto não podia ser lido inteiro | resolvido: src/features/catalog/components/CatalogProductGrid.tsx:102 |
| DS-M39 | A busca de produtos do Studio mostrava um número fixo de produtos | resolvido: src/features/mockup/components/MockupProductStep.tsx:57 |
| DS-M57 | Havia botão dentro de link | resolvido: src/features/mockup/pages/MockupDrafts.tsx:85 (Button asChild). |
| DS-M59 | O Editar do Histórico usava um olho | resolvido: src/features/mockup/pages/MockupHistory.tsx:119 (Pencil) |
| DS-M21 | A área de soltar a logo não parecia clicável | resolvido: src/features/mockup/pages/MockupEditor.tsx:943-955 e (…) |
| DS-M111 | A geração de PDF não podia ser cancelada | resolvido: src/components/PdfProgressOverlay.tsx:90-94 + (…) |
| DS-M112 | A janela de PDF encostava nas bordas no celular | resolvido: src/components/PdfProgressOverlay.tsx:59 (w-[calc(100%-2rem)]) |
| DS-C59 | A camada das áreas de gravação no canvas usava valor inexistente | resolvido: src/features/mockup/components/MockupCanvas.tsx:234 (isolate) e :304 (…) |
| DS-K62 | A geração de PDF não podia ser cancelada | resolvido: src/components/PdfProgressOverlay.tsx:90-94. |
| DS-K98 | Os botões de ferramenta do canvas tinham desenhos diferentes | resolvido: src/features/mockup/components/MockupCanvas.tsx:125-216 e (…) |
| DS-K109 | O fundo xadrez do canvas era repetido em cada tela | resolvido: src/index.css:285; usado em ClientApprovalPage.tsx:353 (…) |
| DS-A64 | O rascunho era gravado com nome em inglês | resolvido: src/features/mockup/pages/MockupEditor.tsx:511 e :565 ('Rascunho — …') |
| PR-05 | Rascunhos não tinha busca | resolvido: src/features/mockup/pages/MockupDrafts.tsx:33-41 e :133-145 |
| AF-21 | No Studio a logo recebia foco mas não se movia pelo teclado | resolvido: src/features/mockup/components/MockupCanvas.tsx:345-348 + (…) |
| AF-39 | O Studio regravava a logo a cada 30 s mesmo sem mudança | resolvido: src/features/mockup/hooks/use-mockup-editor.ts:598-632 (compara com o (…) |
| AF-42 | As ações dos cartões só apareciam ao passar o mouse | resolvido: src/features/mockup/pages/MockupDrafts.tsx:207. |
| AF-45 | O cliente aprovava ou rejeitava sem confirmação | resolvido: src/features/mockup/pages/ClientApprovalPage.tsx:432, :442 e :452-473 (…) |
| AF-50 | O comentário da página do cliente não tinha rótulo | resolvido: src/features/mockup/pages/ClientApprovalPage.tsx:418-420 (Label (…) |
| DS-I92 | O botão do detalhe diz 'Remover favorito' por extenso | resolvido: src/features/magic-up/components/MagicUpHistoryDetail.tsx:106 |
| DS-I65 | O título 'Editando' não tem mais espaço dentro das aspas | resolvido: src/features/magic-up/pages/MagicUpStyles.tsx:109 |
| DS-I100 | A lista de estilos do sistema informa se está aberta | resolvido: src/features/magic-up/pages/MagicUpStyles.tsx:282-283 |
| DS-I32 | Os avisos do Novo Vídeo usam o X para remover | resolvido: src/features/video/pages/VideoNew.tsx:466 e :500 |
| DS-I44 | O Moodboard não cita mais outro produto | resolvido: src/features/video/pages/VideoMoodboard.tsx:159-195 (busca por (…) |
| DS-I53 | O Photodump não promete mais IA | resolvido: src/features/video/pages/VideoPhotodump.tsx:390 e :443-446 |
| DS-I90 | A busca da Inspiração tem largura mínima de 240 px | resolvido: src/features/video/pages/VideoInspiration.tsx:262 (largura toda (…) |
| DS-C27 | Os atalhos dos avisos do vídeo usam a cor de link | resolvido: src/features/video/pages/VideoNew.tsx:425, :455 e :489 |
| DS-K105 | Estilos, objetivos e tons do Magic Up não usam mais emoji | resolvido: src/features/magic-up/components/MagicUpLeftPanel.tsx:8-17. |
| PR-23 | Baixar todas as cenas do Photodump em um arquivo | sem efeito: Contraria a regra do dono registrada no teste: 'nada de exportar, baixar ou copiar em (…) |
| AF-07 | Favoritar no histórico do Magic Up grava de verdade | resolvido: src/features/magic-up/hooks/use-magicup-history.ts:88-91 e :129-137 |
| DS-B71 | A amostra de cor encolhia ao lado dos campos | resolvido: src/features/dam/pages/BrandGuidelinesPage.tsx:156 (shrink-0) |
| DS-B74 | A janela do link da marca ficava esperando para sempre quando falhava | resolvido: src/features/dam/pages/BrandGuidelinesPage.tsx:443-449 (fecha e avisa (…) |
| DS-B75 | A tela prometia cancelar o link da marca sem ter como | resolvido: src/features/dam/pages/BrandGuidelinesPage.tsx:845-848 (texto não (…) |
| DS-B57 | O nome da coleção aparecia duas vezes ao abrir | resolvido: src/features/dam/pages/DamCollectionsPage.tsx:143-151 (um só título (…) |
| DS-T33 | Seletores de 28 px fora do padrão | resolvido: src/features/dam/components/AssetAuditTrail.tsx:309 (h-9). |
| DS-C55 | Cartões de arquivo usavam uma sombra que não existia | resolvido: src/features/dam/components/AssetCard.tsx:56 e (…) |
| DS-K32 | Dava para clicar duas vezes em Arquivar ou Excluir | resolvido: src/features/dam/components/AssetDetailDrawer.tsx:288 e :303 (desliga (…) |
| DS-A20 | Campos de regra e de tag não mostravam o foco | resolvido: src/features/dam/components/RuleChips.tsx:108 e (…) |
| DS-A69 | Cartão da marca tinha frase de amostra em inglês | resolvido: src/features/dam/components/BrandPreviewCard.tsx:122 |
| AF-03 | Não dava para enviar arquivo só com o teclado | resolvido: src/features/dam/components/AssetUploadDialog.tsx:274-283 (Enter e (…) |
| AF-05 | O filtro de tamanho da Biblioteca não era aplicado | resolvido: src/features/dam/hooks/use-dam-filters.ts:175. |
| AF-13 | Biblioteca e Lixeira diziam que estavam vazias quando a busca falhava | resolvido: src/features/dam/pages/DamLibraryPage.tsx:283-288. |
| AF-18 | Manual público listava regras sem dizer o que pode e o que não pode | resolvido: src/features/dam/pages/BrandSharePublicPage.tsx:190 e :196. |
| AF-19 | Botões dos cartões ficavam invisíveis ao navegar pelo teclado | resolvido: src/features/dam/components/AssetCard.tsx:95 (group-focus-within e (…) |
| AF-28 | Excluir arquivo em definitivo falhava sem avisar | sem efeito: A exclusão definitiva saiu das telas: regra do dono, excluir virou arquivar. |
| AF-29 | O texto extraído da imagem sumia ao reabrir o arquivo | resolvido: src/features/dam/hooks/use-asset-ocr.ts:75 e :113. |
| AF-36 | Coleções fazia uma consulta por coleção e uma falha derrubava a tela | resolvido: src/features/dam/hooks/use-dam-collections.ts:43-60 (uma consulta só (…) |
| AF-43 | A Lixeira dizia que estava vazia enquanto carregava | resolvido: src/features/dam/pages/DamTrashPage.tsx:116-126 |
| AF-48 | O histórico da marca lia a organização errada e abria em branco | resolvido: src/features/dam/pages/BrandHistoryPage.tsx:59-60 (organização atual) (…) |
| AF-51 | Regra de marca repetida sumia sem aviso claro | resolvido: src/features/dam/components/RuleChips.tsx:31-33 e :115-119 (Esta (…) |
| AF-53 | Adicionar a uma coleção não mostrava onde o arquivo já estava | resolvido: src/features/dam/components/AddToCollectionDialog.tsx:32-46 e :73-103 (…) |
| AF-57 | Envio que falhava no registro deixava arquivo perdido no armazenamento | resolvido: src/features/dam/hooks/use-asset-upload.ts:226-234 |
| AF-70 | Segundo clique em Adicionar à coleção dava erro | resolvido: src/features/dam/components/AddToCollectionDialog.tsx:82-85 (atualiza (…) |
| DS-B101 | Nova regra de alerta avisa quando herda os filtros da tela | resolvido: src/features/audit/components/AuditAlertsManager.tsx:50,90 |
| DS-B102 | Lista de alertas vazia explica o que fazer | resolvido: src/features/audit/components/AuditAlertsManager.tsx:100 |
| DS-B103 | Regras de alerta aparecem em cartão compacto | resolvido: src/features/audit/components/AuditAlertsManager.tsx:164 (restam (…) |
| DS-C48 | Situação das rotinas aparece em palavras, não só em cor | resolvido: src/features/organization/components/MaintenanceFailuresPanel.tsx:213 |
| AF-62 | Filtro de tabelas da Auditoria não busca mais mil eventos | resolvido: src/features/audit/hooks/use-audit-log.ts:118 (audit_distinct_tables) |
| FN-1.1 | Histórico e favoritos do Magic Up estão gravados no banco | resolvido: src/features/magic-up/hooks/use-magicup-history.ts |
| FN-1.2 | Ações de IA do mockup estão ligadas à função real | resolvido: src/features/mockup/hooks/use-mockup-ai-actions.ts:75,113 |
| FN-1.3 | Leitura de texto em imagens tem botão individual e em lote | resolvido: src/features/dam/components/BatchOcrDialog.tsx:69 |
| FN-1.4 | Arte da OS abre por endereço temporário seguro | resolvido: src/features/service-orders/pages/ServiceOrder.tsx:306 |
| FN-1.5 | Envio da fila de OS trata falhas e novas tentativas | resolvido: supabase/functions/os-webhook-dispatcher/index.ts:83-89 |
| FN-1.6 | As OS são enviadas à gravação pelo destino Fast, como decidido | resolvido: supabase/migrations/20261203160000 (linhas 28,31) |
| FN-2.1 | Ponte de dados tem função e contrato no código | resolvido: supabase/functions/external-db-bridge/contract.ts:15 (sem uso hoje (…) |
| FN-2.6 | Montagem do pedido de imagem do Magic Up existe no código | resolvido: src/features/magic-up/lib/prompt-builder.ts |
| FN-2.8 | Aviso de sem conexão existe | resolvido: src/components/OnlineIndicator.tsx:4 |
| FN-2.10 | Personagens de vídeo têm tabela própria | resolvido: supabase/migrations/20261204160000_character_profiles.sql |
| FN-3.1 | Catálogo consulta o banco com filtros | resolvido: src/features/catalog/hooks/use-catalog.ts:100-102 |
| FN-3.2 | Painel de uso de IA está na tela Organização | resolvido: src/features/organization/pages/OrganizationPage.tsx:180 |
| FN-3.3 | Lista de OS se atualiza sozinha a cada 10 segundos | resolvido: src/features/service-orders/hooks/use-service-order-realtime.ts:10 |
| FN-3.4 | A trilha de auditoria cobre as tabelas que faltavam | resolvido: supabase/migrations/20261212170000 |
| FN-3.6 | Um erro em uma tela não derruba as outras | resolvido: src/App.tsx:19-21 |
| FN-4.1-seguranca | Limite de uso da IA, cabeçalhos de segurança e mensagens de erro seguras existem | resolvido: supabase/functions/mockup-ai/index.ts:141; vercel.json |
| FN-4.2-rotinas | Rotinas do banco rodam em minutos diferentes, sem se atropelar | resolvido: supabase/migrations/20261203220000 |
| FN-4.3-itens | Prévia leve de imagem e sessão por aba estão no código | resolvido: src/integrations/supabase/session-storage.ts |
| FN-4.4-2fa | Ações sensíveis exigem verificação em duas etapas no banco | resolvido: supabase/migrations/20261204100000 |
| FN-5 | Decisões 0003, 0006 e 0008 estão aplicadas | resolvido: eslint.config.js:160-161 |
| FN-6-OPENROUTER | Chaves de IA cadastradas (issue #233 fechada); a prova de uso está em FN-3.5 | resolvido: issue #233 fechada, conferida em 31/12. |
| FN-6-ERP_WEBHOOK | A fila antiga de ERP foi aposentada, mas ainda roda a cada minuto e tem envios (…) | sem efeito: Configurar ERP_WEBHOOK_* contraria a decisão atual. |
| FN-6-export_public_schema | A função que exportava o desenho do banco já foi removida, mas a auditoria diz (…) | resolvido: supabase/migrations/20261204170000_drop_export_public_schema.sql:7 |
| PND-01a09 | As fichas PND-01 a PND-09 conferem com o código | resolvido: src/features/mockup/lib/mesh-warp.ts:322. |
| FE-24 | Endereço canônico e imagem de compartilhamento apontavam para o domínio antigo | resolvido: index.html:8 e index.html:52 (promo-design-v2.vercel.app). |
| DS-M98 | Ícone do Catálogo no login era o de pessoas | resolvido: src/components/AuthLeftPanel.tsx:11 (Package) |
| DS-B22 | Conexão lenta e sem conexão tinham a mesma cor e texto | resolvido: src/components/OnlineIndicator.tsx:20-24 e :27-36 |
| DS-B23 | O tour abria por cima das boas-vindas | resolvido: src/hooks/use-onboarding-tour.ts:79 (só abre depois do onboarding) e (…) |
| DS-B24 | A descrição dos módulos aparecia cortada nas boas-vindas | resolvido: src/components/OnboardingDialog.tsx:98 (sem truncate) |
| DS-C38 | O véu escuro atrás das janelas variava | resolvido: bg-black/60 em src/components/ui/dialog.tsx:23, sheet.tsx:23 (…) |
| DS-C43 | Sobrava o App.css do modelo inicial | resolvido: src/App.css não existe; 0 importação |
| DS-C58 | O cursor do código de verificação não piscava | resolvido: src/components/ui/input-otp.tsx:51 (animate-pulse) |
| DS-C60 | O contorno tracejado do modo de edição não existia | resolvido: src/components/DashboardWidgetWrapper.tsx:45 (border border-dashed (…) |
| DS-C61 | Um brilho de fundo do login usava uma opacidade que não existe | resolvido: src/components/AuthLeftPanel.tsx:40 (accent/3 virou accent/5, classe (…) |
| DS-C67 | Desativado tinha opacidades diferentes | resolvido: src/components/ui/button.tsx:9 e demais bases: 23 de 23 usos em (…) |
| DS-K114 | O botão Limpar Cache não dizia o que apagava | resolvido: src/components/RouteErrorBoundary.tsx:59-65 |
| DS-K115 | Conexão lenta aparecia igual a offline | resolvido: src/components/OnlineIndicator.tsx:27-36 |
| DS-K119 | A tela de sessão expirada usava botão próprio | resolvido: src/components/ProtectedRoute.tsx:36 |
| DS-A32 | Rolagem e contadores ignoravam a preferência por menos movimento | resolvido: src/components/ScrollToTop.tsx:39, src/hooks/use-count-up.ts:4 e :13 (…) |
| AF-27 | O menu baixava a tabela inteira de OS para mostrar um contador | resolvido: src/features/service-orders/hooks/use-service-orders.ts:193-201 (…) |
| AF-30 | A tela de erro mostrava texto técnico e o Limpar Cache deslogava sem avisar | resolvido: src/components/RouteErrorBoundary.tsx:48-69. |
| AF-31 | Navegador com armazenamento bloqueado abria página branca | resolvido: src/components/ThemeProvider.tsx:24-28. |
| AF-40 | A prévia do link no WhatsApp mostrava a marca da Lovable | resolvido: index.html:44-56 (nome e logo próprios; a imagem é o ícone quadrado (…) |
| AF-41 | O endereço canônico apontava para a Lovable | resolvido: index.html:8 |
| AF-44 | Janelas com lista grande ficavam cortadas | resolvido: src/components/ui/dialog.tsx:51 (max-h-[85vh] overflow-y-auto). |
| AF-54 | Avisos criados no mesmo instante sumiam da caixa | resolvido: src/hooks/use-notifications.ts:83-87 e :95 |
| AF-63 | robots.txt e sitemap apontavam para a Lovable | resolvido: public/robots.txt:1-21; public/sitemap.xml:4 e :9 |
| AF-64 | Links de aprovação e de marca podiam ser achados em buscadores | resolvido: vercel.json:33-38; public/robots.txt:2-3. |
| AF-66 | O projeto se identificava como feito por template | resolvido: index.html:42 (Promo Brindes); package.json:2 (promo-design-v2) |
| AF-68 | A política de segurança do site aceitava qualquer script na página | resolvido: vercel.json:28 (script-src 'self' + sha256; o hash confere com o (…) |
<!-- prettier-ignore-end -->

## 8. Achados fora de escopo

Espaço dos executores: um achado por linha, com `arquivo:linha`, sem corrigir. As linhas abaixo apareceram na reconferência de 31/12, só pela leitura do código, não vêm da auditoria e por isso não têm etapa.

<!-- prettier-ignore-start -->
| Achado | Onde | Quem anotou |
| --- | --- | --- |
| Salvar uma OS enquanto a arte ainda carrega, ou depois que ela falha, grava a arte como vazia | `src/features/service-orders/pages/ServiceOrder.tsx:432` | reconferência 31/12 |
| Mudar a data de solicitação de uma OS existente mostra atualizada e não grava | `src/features/service-orders/hooks/use-service-orders.ts:371` | reconferência 31/12 |
| Data de solicitação padrão sai com o dia seguinte depois das 21 h | `src/features/service-orders/pages/ServiceOrder.tsx:251` | reconferência 31/12 |
| Resposta do cliente ao link de aprovação não aparece em nenhuma tela | `supabase/migrations/20261121110000_approval_tokens.sql:134` | reconferência 31/12 |
| O cliente aprova o rascunho vivo: mudar depois do envio muda o que ele vê | `supabase/migrations/20261121110000_approval_tokens.sql:101` | reconferência 31/12 |
| Usar no Vídeo não leva o personagem escolhido | `src/features/video/lib/selected-character.ts:25` | reconferência 31/12 |
| Usar um modelo de mockup edita o próprio modelo | `src/features/mockup/pages/MockupTemplates.tsx:63` | reconferência 31/12 |
| PDF do editor de vistas imprime a área em pixels como se fosse cm | `src/features/mockup/lib/export-service.ts:264` | reconferência 31/12 |
| Logo sai deslocada no PNG, no PDF e na OS quando a foto não é quadrada | `src/features/mockup/lib/export-service.ts:120` | reconferência 31/12 |
| Centralizar põe a logo a 15% da borda | `src/features/mockup/pages/MockupEditor.tsx:447` | reconferência 31/12 |
| Apagar com Backspace em um campo do Studio remove a logo | `src/features/mockup/hooks/use-mockup-editor.ts:197` | reconferência 31/12 |
| Falha do salvamento automático do Studio não avisa | `src/features/mockup/hooks/use-mockup-editor.ts:630` | reconferência 31/12 |
| Limpar notificações apaga do banco, contra a regra de nada ser apagado | `src/hooks/use-notifications.ts:162` | reconferência 31/12 |
| Personagem criado aparece como sucesso antes da resposta do servidor | `src/features/video/pages/CharacterStudio.tsx:171` | reconferência 31/12 |
| Escolher estilo com produto selecionado apaga o texto digitado | `src/features/magic-up/pages/MagicUpGenerate.tsx:256` | reconferência 31/12 |
| Botão Só OCR da Biblioteca não filtra | `src/features/dam/components/DamLibraryHeader.tsx:203` | reconferência 31/12 |
| Janela de criar ou renomear coleção não fecha depois de dar certo | `src/features/dam/pages/DamCollectionsPage.tsx:103` | reconferência 31/12 |
| Manual público da marca nunca mostra a logo | `src/features/dam/pages/BrandSharePublicPage.tsx:179` | reconferência 31/12 |
| Pré-visualização ignora os filtros de tamanho e data da Biblioteca | `src/features/dam/pages/DamPreviewPage.tsx:182` | reconferência 31/12 |
| Erro ao gerar o resumo em PDF diz salvar o cliente | `src/features/clients/pages/ClientsPage.tsx:173` | reconferência 31/12 |
| Contador de OS do menu soma só Aberta e Em produção | `src/features/service-orders/hooks/use-service-orders.ts:176` | reconferência 31/12 |
| Classes de estilo quebradas por troca automática | `src/features/service-orders/pages/ServiceOrder.tsx:659` | reconferência 31/12 |
<!-- prettier-ignore-end -->
