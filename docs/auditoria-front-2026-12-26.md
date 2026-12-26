# Auditoria front-end — Promo_Design_V2

Data: 26/12/2026 · Branch auditada: `claude_05/charming-euler-3h5zlk` (base `main`) · Método: leitura de código e migrações, com verificação adversarial de cada achado (12 achados foram refutados e não constam aqui).

**71 problemas confirmados**: 2 críticos, 12 altos, 35 médios, 22 baixos.

> Limite desta auditoria: tudo foi verificado **no código e nas migrações do repositório**. Esta sessão não tem acesso MCP ao projeto Supabase de produção (`fygxlswpkjtjpcefjfty`), então nada foi conferido contra o banco em produção, nem contra logs reais de runtime. Onde isso muda a conclusão, está marcado **NÃO VERIFICADO em produção**.

## Por onde começar

| #   | O quê                                            | Por quê                                                                                                                                                                            |
| --- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | OS sem organização (`use-service-orders.ts:264`) | É a entidade central da operação; pelas migrações, criar OS está recusado pelo banco. Antes de corrigir, consultar `pg_policies` e contar linhas com organização nula em produção. |
| 2   | 2FA tranca o usuário (`AuthContext.tsx:47`)      | Quem liga a verificação em 2 etapas perde o acesso e só volta pelo suporte.                                                                                                        |
| 3   | Os 12 "altos"                                    | Cada um quebra uma funcionalidade inteira (filtros do DAM, favoritos, rascunho do editor, ações em lote da OS) ou avisa sucesso quando falhou.                                     |

---

## Críticos — travam o uso do sistema

### Ordem de Serviço é criada sem organization_id — ou o banco rejeita o insert, ou a OS nasce sem dono organizacional

**Onde:** `src/features/service-orders/hooks/use-service-orders.ts:264-299` · _Lacunas de funcionalidade_

**NÃO VERIFICADO em produção:** o conjunto de policies vivas foi deduzido das migrações do repositório, não consultado no banco. O que está comprovado no código é que o insert não envia `organization_id`, que a coluna não tem DEFAULT, que nenhum trigger a preenche e que a policy de INSERT por dono foi derrubada. Qual dos dois cenários (criação recusada x OS órfã) está acontecendo depende de `pg_policies` em produção.

**Efeito no negócio:** A Ordem de Serviço é o centro da operação e hoje ela não funciona como documento da empresa: ou a criação falha no banco, ou cada pessoa só vê e mexe nas ordens que ela mesma digitou — produção, comercial e gerência não acompanham o mesmo pedido e cada dashboard mostra número diferente. Contraria a regra do próprio ARCHITECTURE.md (seção 3: "Toda entidade de negócio carrega organization_id").

**O que acontece:** Confirmado e PIOR do que o descrito. O único insert de OS do app não envia `organization_id`; a coluna foi criada sem DEFAULT (supabase/migrations/20260513165119:2) e nenhum trigger a preenche (os triggers BEFORE INSERT da tabela só validam quantidade/tamanho de texto e lock_version). Correção de fato do achado original: a única policy de INSERT viva na tabela é "Org designers+ can create service orders", com WITH CHECK `has_any_role(auth.uid(), organization_id, [...])` (a antiga policy por dono, `auth.uid() = user_id`, foi derrubada em 20260513165119:16). Com organization_id nulo, `has_any_role` retorna falso (ele faz `EXISTS (... organization_id = _org_id)`), então, pelo estado das migrações, o insert é recusado com violação de RLS — criar OS pelo app falha. Se o banco de produção ainda tiver alguma policy antiga por dono fora das migrações, cai no cenário descrito pelo revisor: a OS nasce órfã, só o autor enxerga, e nem o autor consegue salvar alteração depois, porque o WITH CHECK do UPDATE por dono exige `organization_id IS NOT NULL`. Nos dois caminhos o fluxo está quebrado. Comparação que reforça: o insert de mockup_drafts manda `organization_id: currentOrgId` (src/features/mockup/hooks/use-mockup-drafts.ts:110).

**Evidência:** insert (use-service-orders.ts:264-271): `.from("service_orders").insert({ user_id: user.id, os_number: order.osNumber, date: ..., ... })` — nenhum organization_id.
migração 20260513165119:2: `ALTER TABLE public.service_orders ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES public.organizations(id);` (sem DEFAULT)
migração 20260513165119:25-27: `CREATE POLICY "Org designers+ can create service orders" ON public.service_orders FOR INSERT WITH CHECK (has_any_role(auth.uid(), organization_id, ARRAY['owner'::app_role, 'admin'::app_role, 'designer'::app_role]));`
migração 20260513184438:28-29 (has_any_role): `SELECT EXISTS (SELECT 1 FROM public.organization_members WHERE user_id = _user_id AND organization_id = _org_id AND role = ANY(_roles));`
migração 20261204100000:85 (UPDATE por dono): `WITH CHECK ((auth.uid() = user_id) AND (organization_id IS NOT NULL) AND public.is_member_of(auth.uid(), organization_id) AND public.mfa_policy_satisfied(organization_id));`

**Correção:** Enviar a organização no insert e barrar o salvamento sem ela: `const { currentOrgId } = useOrganizations();` + `if (!currentOrgId) throw new Error("Selecione uma organização antes de criar a OS")` + `organization_id: currentOrgId` no objeto do insert. Antes de qualquer migração de backfill, medir no banco de produção quantas linhas estão com organization_id nulo e se a tabela realmente recusa inserts hoje (`SELECT count(*) FROM service_orders WHERE organization_id IS NULL` e `pg_policies` da tabela) — o diagnóstico decide se o caso é "criação quebrada" ou "OS órfã".

### Ativar a verificação em 2 etapas (2FA) tranca o usuário para fora do sistema (loop entre / e /auth)

**Onde:** `src/contexts/AuthContext.tsx:47` · _Segurança_

**Efeito no negócio:** Quem liga a verificação em 2 etapas perde o acesso na hora e não consegue voltar: a tela fica alternando entre painel e login sem parar, e no login seguinte a tela de código nem aparece. Só se resolve desativando o 2FA direto no painel do Supabase, uma conta por vez, pelo suporte. Atinge primeiro o cliente mais preocupado com segurança, normalmente o dono da conta. E como a tela nunca mostra o 2FA como ativo, ninguém consegue auditar quem está protegido.

**O que acontece:** O nível do segundo fator é lido de `session.user.app_metadata.aal`, campo que o Supabase nunca grava: o `aal` vive no payload do JWT (é de lá que o próprio auth-js lê, em `_getAuthenticatorAssuranceLevel`, via `decodeJWT(jwt)` → `payload.aal`). Logo `isMfaStrong` é sempre false. Consequências provadas no código: (a) ProtectedRoute.tsx:46-48 redireciona para /auth quando há fator verificado e `!isMfaStrong`; /settings está dentro desse ProtectedRoute (App.tsx:120-126); (b) Auth.tsx:49 faz `if (user) return <Navigate to="/" replace />` ANTES de qualquer tratamento de MFA → pingue-pongue infinito entre / e /auth. Correção de descrição em relação ao achado original: o loop não começa só "na hora" do enrollment — ele também impede a tela de desafio no login seguinte, porque o `Navigate to="/"` da linha 49 roda assim que `signInWithPassword` cria a sessão, antes de `setMode("mfa")` renderizar o MfaChallenge (Auth.tsx:68-72). Ou seja: nem o 2FA do login funciona. O selo em Configurações também fica eternamente em "Recomendado" (Settings.tsx:431) e o texto mostra `aal` = aal1 (Settings.tsx:442).

**Evidência:** AuthContext.tsx:46-47 → `const isMfaAuthenticated = session?.user?.factors?.some((f) => f.status === "verified") ?? false;` / `const aal = (session?.user?.app_metadata?.aal as string) || "aal1";` + `isMfaStrong: aal === "aal2"` (linha 56). ProtectedRoute.tsx:45-48 → `const hasVerifiedFactors = user?.factors?.some((f) => f.status === "verified"); if (hasVerifiedFactors && !isMfaStrong && user) { return <Navigate to="/auth" replace />; }`. Auth.tsx:48-49 → `if (authLoading) return null; if (user) return <Navigate to="/" replace />;`. node_modules/@supabase/auth-js/.../GoTrueClient.js, `_getAuthenticatorAssuranceLevel`: `const { payload } = decodeJWT(jwt); if (payload.aal) { currentLevel = payload.aal; }` — nunca lê app_metadata. use-mfa.ts:81 chama `supabase.auth.refreshSession()` depois do verify, o que atualiza o JWT (aal2) mas não app_metadata, então `isMfaStrong` segue false. App.tsx:120-126 + 226: /settings está sob `<ProtectedRoute><AppLayout/></ProtectedRoute>`.

**Correção:** Ler o nível real em vez de inventar o campo. Em src/contexts/AuthContext.tsx, substituir a linha 47 por estado assíncrono alimentado por `supabase.auth.mfa.getAuthenticatorAssuranceLevel()` recalculado a cada mudança de sessão (ou decodificar a claim `aal` de `session.access_token`), com um flag `aalResolved`. Enquanto o nível não estiver resolvido, ProtectedRoute deve renderizar LoadingScreen em vez de redirecionar. Corrigir também Auth.tsx:49 para não redirecionar quando `mode === "mfa"` ou quando a sessão tem fator verificado em AAL1 — senão o MfaChallenge continua inalcançável mesmo com o `aal` certo. Cobrir com teste: usuário com fator verificado + sessão AAL2 entra no app; usuário com fator verificado + AAL1 vê o desafio.

---

## Altos — quebram uma funcionalidade inteira ou enganam o usuário

### Subir asset no DAM é impossível só com o teclado

**Onde:** `src/features/dam/components/AssetUploadDialog.tsx:259` · _Acessibilidade_

**Efeito no negócio:** Quem navega por teclado não consegue cadastrar nenhum logo ou arte nova na biblioteca. Como a biblioteca é a origem das artes usadas nos mockups e nas OS, a pessoa fica travada na cadeia inteira a partir daí. Pré-existente.

**O que acontece:** Confirmado exatamente como descrito. A área de soltar é uma `<div>` (259) com `onClick={() => fileInputRef.current?.click()}` (272), sem `tabIndex`, sem `role` e sem handler de teclado; o `<input type="file">` está com `className="hidden"` (281-291), portanto fora da ordem de tabulação e invisível para leitor de tela. Verifiquei o restante do diálogo: não existe nenhum outro gatilho que abra o seletor de arquivos (o `AssetUploadList` abaixo só lida com arquivos já adicionados). Diferente da OS, aqui não há caminho alternativo.

**Correção:** Trocar a `<div>` da linha 259 por `<button type="button">` (mantendo os handlers de drag/drop) e `className="sr-only"` no lugar de `className="hidden"` no input da linha 281.

### Botões só com ícone sem nome acessível, inclusive os de excluir

**Onde:** `src/features/magic-up/pages/MagicUpFavorites.tsx:129` · _Acessibilidade_

**Efeito no negócio:** Quem usa leitor de tela precisa clicar para descobrir o que o botão faz, e vários deles apagam o item na hora, sem perguntar. Perda de dados por tentativa e erro. Pré-existente.

**O que acontece:** Confirmado em 13 das 14 posições citadas (uma correção: em MockupTopBar os botões Desfazer/Refazer estão nas linhas 75 e 84, não 74 e 83). Todos têm como único conteúdo um ícone lucide, sem `aria-label`, sem `title` e sem `<span className="sr-only">`: MagicUpFavorites:118 (favoritar) e :129 (excluir), MagicUpHistory:531 e :542, MockupTopBar:75 (Undo2) e :84 (Redo2), ServiceOrderList:663 (ChevronLeft) e :674 (ChevronRight), AssetPicker:273 (LayoutGrid) e :281 (List), BrandGuidelinesPage:593 (Trash2) e :620 (Plus), VideoHistory:197 (Trash2), AuditAlertsManager:210 (Trash2). Nos mesmos arquivos há botões que já têm `aria-label` (ex.: MagicUpFavorites:107 "Ver detalhes"), confirmando que a cobertura é parcial. Agravante verificado: nenhum desses deletes pede confirmação.

**Correção:** Adicionar `aria-label` descritivo em cada um (ex.: MagicUpFavorites:129 `aria-label="Excluir imagem"`, MockupTopBar:75 `aria-label="Desfazer"`, :84 `aria-label="Refazer"`, ServiceOrderList:663 `aria-label="Página anterior"`, :674 `aria-label="Próxima página"`).

### Filtro de tamanho de arquivo da Biblioteca (DAM) nunca é aplicado — o preset só volta a valer se o usuário reabrir o menu

**Onde:** `src/features/dam/hooks/use-dam-filters.ts:175` · _Estado e dados_

**Efeito no negócio:** O recorte por tamanho da biblioteca não funciona ao abrir a tela nem por link compartilhado: quem recebe "só os arquivos acima de 20 MB" vê a biblioteca inteira, sem nenhum aviso de que o filtro foi descartado, e o campo de tamanho aparece vazio no menu. A pessoa trabalha sobre a lista errada achando que filtrou.

**O que acontece:** `const minUrl = Number(params.get("sizeMin"))` devolve 0 quando o parâmetro não existe (Number(null) === 0), então `if (minUrl >= 0 || maxUrl >= 0)` é sempre verdadeiro e `customSize` nasce como `{minBytes: null, maxBytes: null, unit: "MB", minRaw: "", maxRaw: ""}`. Como esse bloco está dentro de um `useMemo(..., [])` que roda só na montagem, o estado inicial SEMPRE tem customSize não-nulo — não é só no link compartilhado. Em use-dam-library-results.ts:39-40 a regra `customSize ? (customSize.minBytes ??

**Correção:** Testar presença do parâmetro em vez do número: `const hasMin = params.has("sizeMin"); const hasMax = params.has("sizeMax"); if (hasMin || hasMax) { ... } else { /* localStorage */ }`. Com isso `customSize` volta a ser `null` sem faixa personalizada e o preset de `sizeRange` passa a valer.

### Filtro "Sem cliente" do DAM não filtra nada

**Onde:** `src/features/dam/hooks/use-assets.ts:149` · _Estado e dados_

**Efeito no negócio:** Quem precisa achar os arquivos ainda não vinculados a nenhum cliente (para organizar a biblioteca ou cobrar o vínculo) recebe a lista inteira, com a etiqueta "Cliente: Sem cliente" ligada. A separação precisa ser feita no olho, arquivo por arquivo.

**O que acontece:** A tela traduz "Sem cliente" para `clientId: null` (use-dam-library-results.ts:44 e DamPreviewPage.tsx:170-171), mas a consulta faz `if (filters.clientId) q = q.eq("client_id", filters.clientId)` — `null` é falsy, a cláusula nunca entra. O mesmo no ramo de relevância (linha 118: `if (filters.clientId) rpcArgs._client_id = ...`), e a RPC `search_assets_ranked` nem tem como receber "client_id is null" (types.ts:2779-2792, só `_client_id?: string`). Confirmado também que o chip engana: ActiveFiltersBar.tsx:85-91 acende `Cliente: Sem cliente` sempre que `clientId !== "all"`. O diagnóstico de filtros do próprio projeto (filter-diagnosis.ts:46) trata `clientId === "none"` como exclusão real, o que confirma a intenção.

**Correção:** Distinguir "sem filtro" de "sem cliente": `if (filters.clientId === null) q = q.is("client_id", null); else if (filters.clientId) q = q.eq("client_id", filters.clientId);` e expor argumento equivalente na RPC `search_assets_ranked`.

### Favoritar no histórico do Magic Up nunca é salvo (a estrela acende e volta)

**Onde:** `src/features/magic-up/hooks/use-magicup-history.ts:75` · _Estado e dados_

**Efeito no negócio:** O recurso de favoritos do Magic Up não existe na prática: o usuário marca as melhores artes, a estrela pisca e volta, e as referências que ele queria guardar não ficam em lugar nenhum.

**O que acontece:** No TanStack Query v5 (package.json: ^5.83.0) o `onMutate` (linha 83) roda e é aguardado ANTES da `mutationFn`. O `onMutate` inverte `favorite` no cache `["magicup-history", user?.id]`; a `mutationFn` então lê o item desse mesmo cache já invertido e grava `.update({ favorite: !item.favorite })`, ou seja, grava de volta o valor original. O `onSettled: invalidate` recarrega do banco e a estrela apaga. A página de Favoritos (MagicUpFavorites.tsx) nunca enche.

**Correção:** Passar o próximo valor pela variável da mutation: `mutationFn: async ({ id, nextFavorite }) => supabase.from("magicup_history").update({ favorite: nextFavorite }).eq("id", id)`, calculando `nextFavorite` no `toggleFavorite` a partir do item exibido — ou ler o estado anterior no `onMutate` e usá-lo.

### Editor de Mockup cria um rascunho novo a cada 2 segundos de edição

**Onde:** `src/features/mockup/pages/MockupEditor.tsx:451` · _Estado e dados_

**Efeito no negócio:** A tela de Rascunhos enche de cópias com o mesmo nome e ninguém sabe qual é a versão boa; a tabela cresce sem controle e cada gravação ainda recarrega a lista.

**O que acontece:** O auto-save (efeito da linha 445, debounce de 2s) chama `saveDraft({ id: draftId || undefined, ... })` e `draftId` vem só de `searchParams.get("id") || searchParams.get("edit")` (linha 101), nunca é atualizado com o id devolvido. Em use-mockup-drafts.ts:91 a ausência de `id` cai no ramo de INSERT. O caminho normal do catálogo não leva id: MockupRightPanel.tsx:569-583 ("Editor Multivistas") navega para `/mockup/editor?product=...&sku=...&area=...` sem `id`.

**Correção:** Guardar o id da primeira gravação e reusá-lo: `const [savedDraftId, setSavedDraftId] = useState(draftId);` … `const saved = await saveDraft({ id: savedDraftId || undefined, ... }); if (!savedDraftId) setSavedDraftId(saved.id);` (refletindo na URL com `setSearchParams`). Mesmo ajuste em `handleCreateApproval`.

### Troca de status e exclusão de OS confirmam "deu certo" antes de o servidor responder

**Onde:** `src/features/service-orders/hooks/use-service-orders.ts:426 e :433 (consumo em src/features/service-orders/pages/ServiceOrderList.tsx:178 e :186-187)` · _Integrações e erros_

**Efeito no negócio:** Quando duas pessoas mexem na mesma OS, ou quando o banco recusa a mudança, a tela mesmo assim diz que deu certo. A equipe segue adiante achando que a OS foi concluída ou excluída — libera produção, avisa o cliente — e só descobre o contrário quando alguém recarrega a lista e a OS reaparece no status antigo.

**O que acontece:** CONFIRMADO, com o exemplo corrigido. `updateStatus` chama `updateOrder(id, { status: newStatus })` sem `await` (linha 426) e `deleteOrder` usa `deleteMutation.mutate(id)` (linha 433, não 432); nenhuma das duas mutations tem `onError`. Na tela, `handleChangeStatus` dispara `toast.success` na linha seguinte à chamada e `handleDelete` faz `deleteOrder(id); toast.success("Ordem de Serviço excluída")`. O `try/catch` só pega o erro síncrono de transição inválida.

**Correção:** Tornar as duas ações assíncronas e confirmar só depois da resposta: `const updateStatus = useCallback(async (id, newStatus) => { ...; await updateOrder(id, { status: newStatus }); })` e `deleteOrder = (id) => deleteMutation.mutateAsync(id)`; em ServiceOrderList, `await updateStatus(...)`/`await deleteOrder(...)` dentro de `try/catch` com `toast.error`. O hook use-requeue-integration-event.ts já faz esse mapeamento de erro para frase em português e serve de modelo.

### Busca com vírgula ou parêntese derruba a lista de Ordens de Serviço

**Onde:** `src/features/service-orders/hooks/use-service-orders.ts:203-206 (variantes em src/features/video/hooks/use-videos.ts:38-42 e src/features/mockup/hooks/use-products.ts:458)` · _Integrações e erros_

**Efeito no negócio:** Razão social com vírgula é rotina no Brasil ("... Ltda, ME"). Quem busca assim vê a lista de OS virar tela de erro e conclui que o sistema caiu; no catálogo de produtos é pior de diagnosticar, porque aparece como "nenhum produto encontrado".

**O que acontece:** CONFIRMADO para OS e vídeos, PARCIALMENTE CORRIGIDO para produtos. O termo entra cru no `.or(...)` do PostgREST, onde a vírgula separa condições: buscar "Silva, João" ou "Promo Ltda (ME)" gera filtro malformado, o servidor responde 400, o `throw error` sobe e a tela cai no `ErrorState` "Não foi possível carregar as ordens de serviço" (ServiceOrderList.tsx:487-491); o mesmo vale para o histórico de vídeos, que também faz `if (error) throw error`. Em produtos (use-products.ts:458) a consequência é outra: o `catch` do próprio arquivo devolve `{ products: [], total: 0 }` e registra "[useProducts] Fallback also failed" — ou seja, catálogo vazio em silêncio, não tela de erro. Prova de que o projeto conhece o problema: duas linhas abaixo, o filtro de produto da MESMA consulta limpa o termo (`search.trim().replace(/[%(),]/g, "")`), e existem `escapeLike` (src/features/catalog/hooks/use-catalog.ts:76) e `sanitizeSearchTerm` (src/features/dam/hooks/use-assets.ts:78).

**Correção:** Extrair `sanitizeSearchTerm` para um módulo compartilhado (ex.: src/lib/postgrest-search.ts) e aplicá-lo antes de montar o `.or` nos três pontos — o padrão já está pronto a poucas linhas de distância, no filtro de produto do mesmo arquivo.

### jspdf + jspdf-autotable entram no pacote inicial via barrel importado pelo menu lateral

**Onde:** `src/components/AppSidebar.tsx:4 (causa) / src/features/service-orders/index.ts:22-27 / src/features/mockup/index.ts:18 / src/features/service-orders/lib/ServiceOrderPdf.ts:2` · _Performance_

**Efeito no negócio:** Todo usuario baixa, no primeiro acesso, cerca de um quarto do arquivo principal so com o gerador de PDF — codigo que a maioria das sessoes nunca usa. Em internet movel isso e mais de um segundo de tela branca antes de qualquer coisa aparecer, e o custo volta a cada publicacao nova (o arquivo muda de nome e sai do cache do navegador).

**O que acontece:** Cadeia confirmada lendo o codigo: App.tsx:15 importa AppLayout de forma estatica, AppLayout importa AppSidebar, e AppSidebar.tsx:4 importa do barrel `@/features/service-orders`, que reexporta os 3 modulos de PDF (index.ts:22-27); ServiceOrderPdf.ts:2 faz `import "jspdf-autotable"` (efeito colateral, nao tree-shakavel). Medi o bundle em disco (dist/assets/index-B_RtZN3L.js, 1.430.206 bytes): jsPDF aparece 117 vezes, a faixa com o codigo do jspdf/autotable vai de ~895.000 a ~1.257.000, ou seja ~362 kB brutos — cerca de 1/4 do arquivo. CORRECAO AO ACHADO ORIGINAL: (a) o inicio da faixa e ~895.000, nao ~820.000; (b) o conserto de 3 linhas e INSUFICIENTE — `src/features/mockup/index.ts:18` tambem reexporta `generateFinalArtPdf` de ServiceOrderPdf, e Dashboard.tsx:30 importa `useMockupDrafts` desse barrel; enquanto os dois barrels reexportarem PDF, qualquer tela que use um hook deles arrasta o jspdf junto.

**Correção:** Tirar os PDFs dos atalhos (barrels): remover as linhas 22-27 de `src/features/service-orders/index.ts` e a linha 18 de `src/features/mockup/index.ts`, e fazer quem gera PDF importar pelo caminho do arquivo (ServiceOrder.tsx, ClientsPage.tsx e o editor de mockup). Trocar tambem os imports dos 3 arquivos sempre carregados (AppSidebar.tsx:4, AppLayout.tsx:16, NotificationPanel.tsx:14) pelo caminho direto do hook. Conferir no build que surge um chunk `ServiceOrderPdf-*.js` separado e que o `index-*.js` cai para ~1.070 kB.

### Dashboard baixa todos os rascunhos de mockup com o logo em base64 dentro de editor_state

**Onde:** `src/features/mockup/hooks/use-mockup-drafts.ts:55-60` · _Performance_

**Efeito no negócio:** A primeira tela depois do login fica mais lenta justamente para quem mais usa o produto: quanto mais rascunhos o usuario tem, mais megabytes ele baixa para ver um numero e quatro miniaturas. Em celular/4G a espera e sentida, e a mesma carga se repete a cada troca de tela, queimando banda do Supabase sem necessidade.

**O que acontece:** A consulta e `.from("mockup_drafts").select("*").order("updated_at", { ascending: false })` — sem `.limit()`, sem paginacao, trazendo `editor_state`. E `editor_state` guarda o logo inteiro em base64: use-mockup-editor.ts:275-300 converte o arquivo com `reader.readAsDataURL(file)` e o grava em `logoPreview` dentro do editorState (linha 498). Nao achei nenhum limite de tamanho no upload do logo (nenhum `file.size` em src/features/mockup). O Dashboard (src/pages/Dashboard.tsx:30 e :75) chama esse hook e usa os rascunhos so para: contagem (`drafts?.length`, linha 146), datas do grafico semanal (linha 117) e os 4 mais recentes (`drafts.slice(0, 4)`, linha 199).

**Correção:** Na listagem, pedir so as colunas usadas e limitar: `.select("id,name,product_name,product_sku,thumbnail_url,created_at,updated_at,editor_state->meta").order("updated_at", { ascending: false }).limit(60)` — o `editor_state->meta` preserva a flag lida por `isDraftTemplate` (use-mockup-drafts.ts:21-24). O editor precisa do estado completo e hoje o le do cache da lista (`getDraft` em use-mockup-editor.ts:586), entao criar uma consulta propria de 1 rascunho (`.select("*").eq("id", draftId).single()`). Depois, o conserto estrutural: subir o logo ao Storage e salvar a URL em vez do base64.

### Biblioteca e Lixeira do DAM dizem "está vazia" quando a busca falhou

**Onde:** `src/features/dam/hooks/use-assets.ts:299-307 (consumido em src/features/dam/pages/DamLibraryPage.tsx:286-304 e src/features/dam/pages/DamTrashPage.tsx:152-167)` · _UX e responsividade_

**Efeito no negócio:** Quando o servidor de arquivos falha, o usuário lê que a biblioteca da agência está vazia em vez de ler que houve uma falha. Ele pode acreditar que perdeu o acervo, abrir chamado ou reenviar artes que já existem, criando arquivos duplicados. Na lixeira o efeito é o mesmo na hora em que ele foi tentar recuperar algo apagado por engano.

**O que acontece:** O hook retorna apenas `isLoading` e `isFetching`; `query.isError` e `query.refetch` não são expostos. Com a busca falhando (Supabase fora do ar, RLS negando, erro de rede), `assets` cai para `[]`, `isLoading` fica falso e as duas páginas entram direto no ramo de lista vazia: "A biblioteca está vazia" com botão de upload, e "A lixeira está vazia". Não há tratamento global de erro de query (src/App.tsx:87-89 define só `networkMode` e `refetchOnReconnect`, sem handler de erro), então nenhum aviso aparece. Correção do texto do revisor: não verifiquei o caso do "preview"; e a página de Coleções realmente trata isso certo (DamCollectionsPage.tsx:250-258, ramo `isError` com cartão de falha), o que prova que o padrão existe no projeto e só falta nestas duas telas.

**Correção:** Em use-assets.ts, devolver `isError: query.isError` e `refetch: query.refetch`. Em DamLibraryPage e DamTrashPage, inserir o ramo de erro antes do vazio, como já é feito em DamCollectionsPage.tsx:250 — de preferência com o componente ErrorState (src/components/ErrorState.tsx), cujo próprio comentário diz que ele "vem sempre antes do estado vazio e só quando não há dado guardado para mostrar".

### Remover membro da organização: um clique, sem confirmação, sem nome e sem aviso de falha

**Onde:** `src/features/organization/pages/OrganizationPage.tsx:276 e :305 (mutação em src/hooks/use-organization.ts:40-46)` · _UX e responsividade_

**Efeito no negócio:** Um toque errado tira o acesso de um colega a tudo da organização (clientes, ordens de serviço, biblioteca), sem perguntar nada e sem desfazer. Como a linha mostra só um código, o administrador nem sabe quem removeu e precisa reconvidar no escuro. No caso contrário — exclusão barrada pelo banco — ele acha que removeu alguém que continua com acesso.

**O que acontece:** O botão de lixeira chama `removeMember.mutate(m.id)` direto no onClick, sem AlertDialog — ao contrário do padrão do projeto (ex.: src/features/catalog/components/CatalogProductGrid.tsx:155-180). A linha identifica a pessoa apenas por `{m.user_id.slice(0, 8)}…` em fonte mono, sem nome nem e-mail (o select de `useOrgMembers` traz só `id, user_id, role, created_at`). A mutação faz DELETE definitivo em organization_members e tem apenas `onSuccess`; não há `onError` nem toast — o mesmo vale para `updateRole`. Se a exclusão for barrada pela política do banco, nada aparece na tela.

**Correção:** Envolver o botão em AlertDialog citando quem será removido; trazer `profiles(full_name, email)` no select de `useOrgMembers` e mostrar nome/e-mail no lugar do ID; adicionar `onError` com toast destrutivo em `removeMember` e em `updateRole`.

---

## Médios

### Acessibilidade

- **Upload de arte da OS não abre pelo teclado (mas há alternativa: botão "Escolher do DAM")** — `src/features/service-orders/components/ArtUploadField.tsx:141`
  - Efeito: Quem usa só teclado consegue anexar a arte, mas só se ela já estiver na biblioteca (DAM). Para subir um arquivo novo do computador, depende de alguém com mouse.
  - Correção: Trocar a `<div>` da linha 141 por `<button type="button">` mantendo os handlers de drag/drop, e trocar `className="hidden"` por `className="sr-only"` no input da linha 72.
- **Formulário da OS: nenhum campo tem rótulo ligado (sem id/htmlFor)** — `src/features/service-orders/pages/ServiceOrder.tsx:607`
  - Efeito: Quem revisa o que digitou perde a referência de qual campo está preenchendo, e quem usa mouse perde o atalho de clicar no rótulo. Não impede preencher a OS.
  - Correção: Dar `id` a cada campo, `htmlFor` ao rótulo correspondente e `aria-invalid={!!errors.<campo>}` nos inputs com erro.
- **Listas de seleção (Select) sem nome acessível** — `src/features/service-orders/pages/ServiceOrder.tsx:707`
  - Efeito: Em telas com vários selects lado a lado, quem usa leitor de tela não identifica qual campo está preenchendo sem contar a ordem na tela. Pré-existente.
  - Correção: `<SelectTrigger id="os-technique" aria-label="Técnica de Gravação">`, ou `<Label htmlFor="os-technique">` + `id` no trigger. Aplicar como regra nos demais 34 casos.
- **Manual de Marca público: regras "pode" e "não pode" sem título de grupo** — `src/features/dam/pages/BrandSharePublicPage.tsx:178`
  - Efeito: É a página que o cliente abre. Um cliente que usa leitor de tela ouve as regras proibidas no mesmo tom das recomendadas e pode aplicar a errada — peça fora do manual de marca e refação.
  - Correção: Pôr um `<h3>` antes de cada `<RuleChips>` na página pública ("Pode" / "Não pode") e, em RuleChips.tsx:64, `aria-hidden="true"` no ícone mais um `<span className="sr-only">` dizendo "Pode:" / "Não pode:".
- **Botões de ação invisíveis ao receber foco pelo teclado (falta focus-within)** — `src/features/dam/components/AssetCard.tsx:70`
  - Efeito: Quem navega sem mouse pode apagar um asset ou mockup sem ver o que está focado e sem confirmação. Pré-existente.
  - Correção: Acrescentar `focus-within:opacity-100` às quatro classes.
- **Cadastro de cliente: campos sem rótulo ligado e sem placeholder** — `src/features/clients/pages/ClientsPage.tsx:367`
  - Efeito: Quem usa leitor de tela cadastra cliente às cegas e pode trocar e-mail por telefone — dado sujo na base que depois quebra o envio do link de aprovação. Pré-existente.
  - Correção: Em cada bloco: `<Label htmlFor="cli-nome">Nome *</Label>` + `<Input id="cli-nome" ... />` (idem empresa/e-mail/telefone/observações).
- **No criador de mockup a logo recebe foco mas não se move pelo teclado** — `src/features/mockup/components/MockupCanvas.tsx:322`
  - Efeito: Posicionar a arte no produto, que é o passo que define o mockup, só funciona com mouse na tela de criação. Quem não usa mouse só consegue ajustar depois, no editor.
  - Correção: Chamar `useMockupEditorShortcuts` também em MockupNew.tsx, ou adicionar `onKeyDown` na div tratando as setas com `e.preventDefault()`.
- **Texto de 12px com opacidade /60 fica em ~2,6:1 de contraste (mínimo 4,5:1)** — `src/features/service-orders/pages/ServiceOrderList.tsx:559`
  - Efeito: Quem passa o dia na tela, e qualquer pessoa com baixa visão ou vista cansada, não lê a data e o cliente direto na listagem — abre OS por OS para conferir. Pré-existente.
  - Correção: Usar `text-muted-foreground` em vez de `text-muted-foreground/60` nessas ocorrências; onde for preciso hierarquia visual, variar tamanho ou peso em vez de contraste. Ícone decorativo pode manter o `/40`-`/60`.

### Estado e dados

- **Lista de OS avisa "Status atualizado" e "OS excluída" mesmo quando a gravação falha** — `src/features/service-orders/pages/ServiceOrderList.tsx:176`
  - Efeito: A equipe lê "Status atualizado para Pronta" (ou "OS excluída") e toca o processo adiante — produção, compra, entrega — sobre algo que não foi gravado. A divergência só salta aos olhos se alguém reparar que o selo da linha não mudou.
  - Correção: Tornar as ações assíncronas de verdade: `const handleChangeStatus = async (id, status) => { try { await updateStatus(id, status); toast.success(...) } catch (e) { toast.error(...) } }`, com `updateStatus`/`deleteOrder` retornando a promessa (`return updateOrder(...)`, `return deleteMutation.mutateAsync(id)`), ou mover os toasts para `onSuccess`/`onError` das mutations.
- **Trocar a arte da OS duas vezes seguidas pode gravar a arte antiga no PDF** — `src/features/service-orders/pages/ServiceOrder.tsx:271`
  - Efeito: Em uma troca rápida de arte, a ordem enviada para gravação pode sair com a arte anterior enquanto o nome do arquivo na OS é o novo — retrabalho de produção e peça perdida.
  - Correção: Cancelar o pedido anterior no cleanup: `let cancelado = false; resolveArtSignedUrl(value).then((signed) => { if (!cancelado) setArtPreviewUrl(signed ?? ""); }); return () => { cancelado = true; };` nos dois ramos.
- **Logo após salvar uma OS nova, o formulário é sobrescrito pelos dados do servidor e marcado como "salvo"** — `src/features/service-orders/pages/ServiceOrder.tsx:96`
  - Efeito: O que a pessoa digitar logo depois de salvar (tipicamente as Observações) some sem aviso, e o indicador passa a dizer que está tudo salvo. Ela só descobre ao reabrir a OS e achar o campo vazio.
  - Correção: Marcar o formulário como já carregado no momento da criação: `loadedRef.current = true` dentro do ramo de criação de `handleSave` (junto do `setAbertaId(newOrder.id)`), e/ou não sobrescrever o formulário quando houver edição pendente (`saved === false`).
- **Ordenar por relevância faz o filtro "modificado em" ser ignorado e erra o total de arquivados** — `src/features/dam/hooks/use-assets.ts:107`
  - Efeito: Quem procura "o que mudou hoje" dentro de uma busca por texto recebe resultados antigos misturados e pode pegar uma versão desatualizada de uma arte achando que é a mais recente; na visão de arquivados, a contagem e o número de páginas ficam errados.
  - Correção: Acrescentar `_updated_after` à RPC e passá-lo (`if (filters.updatedAfter) rpcArgs._updated_after = filters.updatedAfter;`); enquanto não existir, desabilitar "Relevância" quando houver recorte de data (ou filtrar no cliente e corrigir o total). Para arquivados, mandar o recorte para a RPC em vez de filtrar a página.

### Integrações e erros

- **Menu lateral baixa a tabela inteira de OS em toda carga do app só para pintar um contador** — `src/components/AppSidebar.tsx:148`
  - Efeito: Cada abertura do sistema puxa a base inteira de Ordens de Serviço, com observações e links de mockup, para mostrar um contador de duas casas no menu. Em celular ou internet fraca isso atrasa a primeira tela, e a conta de tráfego do banco cresce sem relação com o que a pessoa foi fazer.
  - Correção: Trocar o `fetchAll` do menu por contagem sem dados: `supabase.from("service_orders").select("id", { count: "exact", head: true }).in("status", ["aberta","em_producao"])`, em query própria com chave `["service-orders-badge", currentOrgId]`; e, no modo `fetchAll`, listar colunas explicitamente em vez de `*`, deixando de fora `art_file_data_url` e `mockup_image_url`.
- **Exclusão definitiva de asset ignora falha no armazenamento e não avisa o usuário quando dá erro** — `src/features/dam/hooks/use-assets.ts:250-251 (botão em src/features/dam/components/AssetDetailDrawer.tsx:314)`
  - Efeito: Quem exclui uma arte em definitivo não recebe confirmação nem erro quando algo falha — fica olhando a gaveta aberta sem saber se apagou. E, quando a remoção do arquivo falha, o sistema segue como se tivesse apagado, deixando arquivo pago no armazenamento sem nada que aponte para ele.
  - Correção: Inverter a ordem (apagar a linha primeiro, depois o arquivo), conferir o erro do `remove` do armazenamento como `purgeMany` já faz, adicionar `onError: (e) => toast.error(mensagemAmigavel(e))` na mutation e envolver o `await remove.mutateAsync(asset)` do botão em `try/catch`.
- **Texto do OCR some ao reabrir o asset porque o cache da biblioteca não é invalidado** — `src/features/dam/hooks/use-asset-ocr.ts:42-105`
  - Efeito: A pessoa roda a extração de texto, vê o resultado, fecha e reabre — e o texto sumiu. Parece recurso quebrado, então ela roda de novo e paga outra vez a chamada de IA.
  - Correção: Receber o `queryClient` no hook e invalidar ao fim de `runOcr` e de `clearOcr`: `qc.invalidateQueries({ queryKey: ["assets"] })`. O mesmo vale para o diálogo de OCR em lote (src/features/dam/components/BatchOcrDialog.tsx).
- **Tela de erro mostra mensagem técnica do React e o botão "Limpar Cache" desloga sempre** — `src/components/RouteErrorBoundary.tsx:36-39 e :53 (mesma exibição em src/components/ModuleErrorBoundary.tsx:60)`
  - Efeito: O cliente que ia aprovar um mockup recebe uma mensagem em inglês com termo de programação e abandona a aprovação. E quem clica em "Limpar Cache" tentando resolver é deslogado na hora, sem nenhum aviso de que isso ia acontecer.
  - Correção: Exibir texto fixo em português (o fallback já existe nos dois arquivos) e mandar o detalhe só para o log — o `componentDidCatch` já envia ao ErrorLogger/Sentry; se quiser rastreabilidade, mostrar um identificador curto do evento em vez de `error.name`. Renomear o botão para "Sair e limpar dados locais" ou pedir confirmação antes do clear.
- **Leitura de localStorage sem proteção nos provedores, e nada acima de <App/> para segurar a falha** — `src/components/ThemeProvider.tsx:22 e src/contexts/OrganizationContext.tsx:58 (cobertura em src/App.tsx:102 e src/main.tsx:32-36)`
  - Efeito: Num navegador com armazenamento bloqueado, a pessoa abre o link e vê página branca: sem erro, sem botão, sem explicação — inclusive na página pública de aprovação de mockup, que é justamente a que vai para o cliente final.
  - Correção: Duas correções pequenas e independentes: envolver as duas leituras em `try/catch` com valor padrão ("dark" no tema, `null` na organização), copiando o padrão de session-storage.ts; e envolver `<App/>` em main.tsx com o `RouteErrorBoundary`, para que falha de provedor mostre a tela de erro em vez de nada.

### Lacunas de funcionalidade

- **Convidar colaborador grava o convite e diz "enviado", mas nada sai do sistema** — `src/features/organization/hooks/use-invites.ts:59-85`
  - Efeito: Quem convida acha que a pessoa foi avisada, mas ninguém é avisado: alguém precisa combinar por fora (WhatsApp, e-mail manual) e explicar que a conta tem de ser criada com aquele e-mail exato. A entrada de gente nova na equipe depende de processo informal, enquanto a tela afirma que deu certo.
  - Correção: Curto prazo: trocar o texto para "Convite criado — envie o link para a pessoa" e mostrar o link copiável na lista de convites pendentes da tela Organização. Definitivo: uma edge function de envio de e-mail chamada no onSuccess do createInvite e uma rota pública `/convite/:token` que chame `accept_organization_invite` depois do cadastro.
- **Filtro de status da lista de OS cobre 4 dos 7 estados do fluxo** — `src/features/service-orders/pages/ServiceOrderList.tsx:70-76`
  - Efeito: As duas perguntas mais operacionais do dia — "o que já está pronto para entregar?" e "o que foi aprovado e ainda não entrou em produção?" — não têm botão na tela. O time rola a lista inteira ou mantém controle paralelo em planilha.
  - Correção: Gerar os botões a partir do `STATUS_CONFIG` em vez de uma lista manual, e acrescentar `aprovada`, `pronta` e `entregue` ao `statusCards` do Dashboard de OS.
- **Editar um produto reativa em silêncio um produto que estava desativado** — `src/features/catalog/pages/CatalogPage.tsx:85-95`
  - Efeito: Produto fora de linha volta a aparecer como ativo só por ter o SKU ou a foto corrigidos, sem nenhum aviso, e volta a ser oferecido em orçamentos e mockups. O usuário teria de lembrar de desativar de novo a cada edição.
  - Correção: Diff mínimo: na mutação, trocar `active: p.active ?? true` por `...(p.active !== undefined ?
- **Indicadores do catálogo contam só a página aberta e contradizem o total exibido logo abaixo** — `src/features/catalog/components/CatalogAnalytics.tsx:52-77`
  - Efeito: Dois números diferentes para a mesma coisa na mesma tela ("Total de Produtos: 24" sobre "310 produtos cadastrados"), e a divisão ativos/inativos e os gráficos por categoria/material ficam errados — quem usa deixa de confiar no painel.
  - Correção: Usar o `total` já disponível no cartão "Total de Produtos" e buscar os agregados no banco (`select("*", { count: "exact", head: true })` com `.eq("active", true/false)` e um agrupamento por categoria/material via view ou RPC). Enquanto isso não existir, rotular os cartões e gráficos como "nesta página".

### Performance

- **Tela de Colecoes do DAM faz uma requisicao por colecao so para contar itens (N+1), e uma falha derruba a tela inteira** — `src/features/dam/hooks/use-dam-collections.ts:38-48`
  - Efeito: A tela de Colecoes abre mais devagar do que precisaria e, se uma unica contagem falhar, o usuario ve uma tela de erro mesmo com todos os dados intactos no banco. O efeito piora conforme a empresa cria mais colecoes.
  - Correção: Trocar as N chamadas por uma: uma RPC/view que devolva colecao + contagem num unico retorno (`select dc.*, count(dca.asset_id) ... group by dc.id`) consumida com um `.rpc("list_collections_with_counts", { _org: currentOrgId })`.
- **Listagem de assets traz o texto de OCR de cada arquivo sem a grade usar** — `src/features/dam/hooks/use-assets.ts:139-141`
  - Efeito: A biblioteca de assets demora mais para abrir e paginar, e a conta de banda do Supabase e maior do que o necessario. Quanto mais a empresa usa o OCR — recurso que ela paga para ter — mais pesada fica a tela de listagem.
  - Correção: Listar colunas explicitas na listagem: `.select("id,name,asset_type,mime_type,file_path,thumbnail_path,file_size,width,height,tags,dominant_colors,is_archived,client_id,version,parent_asset_id,created_at,updated_at,ocr_status", ...)` e buscar `ocr_text` sob demanda no detalhe (use-asset-ocr.ts ja faz isso). Junto, ajustar `filter-diagnosis.ts:93-100` para nao afirmar nada sobre OCR quando `ocr_text` nao veio na linha (tratar como indeterminado em vez de "nao corresponde").
- **Historico do Magic Up renderiza tudo de uma vez, com atraso de animacao acumulado e imagens sem carregamento preguicoso** — `src/features/magic-up/pages/MagicUpHistory.tsx:503-514 (dados em src/features/magic-up/hooks/use-magicup-history.ts:45-48)`
  - Efeito: Quem mais gerou imagens espera meia tela piscando por dezenas de segundos e com o scroll travado, e no celular o navegador pode ficar sem memoria. O castigo cresce com o uso: quanto mais o usuario produz, pior fica a tela que mostra o que ele produziu.
  - Correção: Tres ajustes pequenos: (1) limitar a consulta com `.limit(60)` ou `useInfiniteQuery` com keyset, como ja e feito em `src/hooks/use-notifications.ts`; (2) travar o atraso nos primeiros cards: `delay: Math.min(i, 12) * 0.03` (vale tambem para MagicUpPrompts.tsx:336 e MagicUpStyles.tsx:255); (3) acrescentar `loading="lazy" decoding="async"` na `<img>` da linha 514 — exatamente o que o AssetThumbnail do DAM ja faz.
- **Autosave do editor de mockup reescreve o logo em base64 a cada 30 s mesmo sem mudanca, e ainda rebaixa a lista inteira de rascunhos** — `src/features/mockup/hooks/use-mockup-editor.ts:571-578 (+ src/features/mockup/hooks/use-mockup-drafts.ts:126)`
  - Efeito: Com o editor aberto e parado, o sistema fica subindo e baixando os mesmos megabytes a cada 30 segundos: banda do Supabase paga a toa e travadinhas periodicas no meio do trabalho do designer. Em conexao movel, consome o pacote de dados do usuario sem ele ter feito nada.
  - Correção: (1) Guardar a assinatura do ultimo estado salvo (`const lastSavedRef = useRef("")`) e, no intervalo, so chamar `handleSaveDraft` se `JSON.stringify(editorState) !== lastSavedRef.current`; (2) no `onSuccess` das mutations de use-mockup-drafts.ts, trocar o `invalidate` global por `qc.setQueryData(key, ...)` atualizando so a linha retornada — o servidor ja devolve o registro salvo no `.select().single()` (linhas 103-104 e 121-122).

### SEO, rotas e build

- **Link de aprovação/manual compartilhado mostra a marca da Lovable na prévia do WhatsApp** — `index.html:31-41`
  - Efeito: Quando a equipe manda uma aprovação de arte ou um manual de marca por WhatsApp, o cliente vê na prévia a imagem e o nome de outra empresa, e não o produto dele. Parece link errado, o que atrapalha justamente o momento em que se depende da resposta rápida do cliente.
  - Correção: Em index.html, trocar og:image/twitter:image por um ativo próprio (ex.: /og-cover.png, 1200x630), trocar ou remover twitter:site, e acrescentar og:url e og:site_name apontando para https://promo-design-v2.vercel.app (domínio usado pelas edge functions como SHARE_BASE). Para a prévia mostrar o mockup real seria preciso uma função na borda reescrevendo as meta por token — o payload da edge function já traz mockup.name e mockup.thumbnail_url (ClientApprovalPage.tsx:37,100).
- **Canonical de todas as páginas aponta para um domínio da Lovable** — `index.html:8`
  - Efeito: Os buscadores são instruídos a creditar todo o conteúdo a um endereço de terceiro que você não controla, então seu domínio não ranqueia. Rebaixado de ALTO para MÉDIO: o sistema é um app privado atrás de login, então busca orgânica quase não gera valor aqui — o problema real é depender de um domínio de preview de fornecedor.
  - Correção: index.html:8 → trocar para https://promo-design-v2.vercel.app/ ou simplesmente apagar a linha (sem canonical o buscador usa a própria URL, que é o certo quando a tag é idêntica em todas as rotas).

### UX e responsividade

- **Ações dos cartões só aparecem no hover: em aparelho de toque viram invisíveis até o primeiro toque às cegas** — `src/features/mockup/pages/MockupDrafts.tsx:190 (mesmo padrão em MockupTemplates.tsx:169, MockupHistory.tsx:94, src/features/catalog/components/CatalogProductGrid.tsx:133, src/features/video/pages/VideoHistory.tsx:179 e :202, src/features/magic-up/pages/MagicUpHistory.tsx:515, MagicUpFavorites.tsx:102, src/features/dam/components/AssetCard.tsx:70)`
  - Efeito: No celular e no tablet, rascunhos, templates, histórico de mockups, produtos do catálogo, vídeos e favoritos parecem não ter nenhuma ação. O vendedor em visita ao cliente não vê como abrir ou apagar o próprio rascunho e conclui que isso só funciona no computador.
  - Correção: Deixar as ações visíveis onde não há mouse e escondê-las só onde há: trocar por `opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100`, de preferência numa classe utilitária única aplicada nos 9 pontos. Onde o cartão inteiro é clicável, também garantir `stopPropagation` no botão (AssetCard.tsx já faz).
- **Esqueleto de carregamento da Lixeira do DAM é código morto: a tela mostra "vazia" durante toda a carga** — `src/features/dam/pages/DamTrashPage.tsx:152`
  - Efeito: Em conexão lenta, quem abre a lixeira para recuperar um arquivo apagado por engano lê "A lixeira está vazia" antes de os itens aparecerem, e pode sair da tela achando que não dá mais para recuperar.
  - Correção: Remover o `&& !isFetching`, ou seguir o padrão da biblioteca: `{isLoading || isPaginating ? (`.
- **Modal base sem teto de altura nem rolagem interna: listas que crescem ficam cortadas e inalcançáveis** — `src/components/ui/dialog.tsx:40 (casos concretos: src/features/catalog/components/CatalogDialogs.tsx:173 e src/features/clients/components/ClientContactsDialog.tsx:133)`
  - Efeito: Em telas pequenas, os modais que listam itens (categorias, contatos) passam a cortar o conteúdo em cima e embaixo sem nenhuma barra de rolagem, e o botão de ação fica fora de alcance. O usuário fica preso no modal, fecha, tenta de novo e desiste ou cadastra pelo caminho errado — e isso piora justamente nos clientes e catálogos maiores.
  - Correção: Resolver uma vez no componente base: acrescentar `max-h-[calc(100dvh-2rem)] overflow-y-auto` ao className padrão em dialog.tsx:40. Quem precisar de cabeçalho/rodapé fixos segue o padrão já usado em AssetPicker (`max-h-[85vh] flex flex-col` com o miolo em `overflow-y-auto`).
- **Cliente aprova ou rejeita o mockup sem confirmação, e a decisão é definitiva** — `src/features/mockup/pages/ClientApprovalPage.tsx:414-432`
  - Efeito: Um toque errado do cliente marca o mockup como rejeitado para sempre. O time precisa gerar um novo link, explicar o ocorrido e o cliente perde confiança no processo.
  - Correção: Passar as duas decisões por AlertDialog de confirmação nomeando a ação ("Confirmar rejeição deste mockup? Essa resposta é definitiva e o link não poderá ser usado de novo."), com o alert-dialog já disponível no projeto.
- **Excluir personagem do Character Studio sem confirmação e com botão sem texto acessível** — `src/features/video/pages/CharacterStudio.tsx:159-163 e :355-361`
  - Efeito: O perfil do personagem (nome, estilo, descrição montada) é trabalho acumulado e some num clique ao lado do botão de copiar prompt, sem pergunta e sem volta — precisa ser refeito do zero. Quem usa leitor de tela não tem como saber o que o botão faz.
  - Correção: Envolver em AlertDialog ("Excluir o personagem \"{nome}\"? Essa ação não pode ser desfeita.") e dar `aria-label={`Excluir ${selectedChar.name}`}` ao botão.
- **Botão "Salvar Ordem de Serviço" não trava durante o salvamento: dois toques geram erro técnico de banco na tela** — `src/features/service-orders/pages/ServiceOrder.tsx:889 (handleSave em :374-401; `onSave` do cabeçalho em :553)`
  - Efeito: O usuário acabou de salvar a ordem de serviço e vê ao mesmo tempo "salva!" e uma mensagem de erro em inglês com jargão de banco de dados. Não sabe se salvou, reabre para conferir, às vezes salva de novo, e abre chamado de suporte por um salvamento que deu certo.
  - Correção: Travar o botão durante a chamada (`isSaving` em estado, `setIsSaving(true)` no início de `handleSave` e `false` no finally, `disabled={saved || isSaving}` com rótulo "Salvando…"), aplicando o mesmo ao `onSave` do cabeçalho; e parar de concatenar `err.message` no toast, tratando o erro de chave duplicada como "Já existe uma OS com esse número".
- **Histórico de Brand Guidelines lê a primeira organização da lista, não a selecionada, e abre em branco sem explicar** — `src/features/dam/pages/BrandHistoryPage.tsx:63 e :153`
  - Efeito: O histórico de versões da marca do cliente — usado para provar o que foi acordado e para restaurar uma versão anterior — parece não existir. Atinge também o cliente novo, que vê uma tela branca em vez de "salve a primeira versão em Brand Guidelines".
  - Correção: Usar `const { currentOrgId } = useOrganizations();` e passá-lo a `useBrandGuidelinesHistory`; e tratar a lista vazia com EmptyState apontando para Brand Guidelines.
- **Linha da lista de OS estoura a largura no celular (produto e cliente passam da borda do cartão)** — `src/features/service-orders/pages/ServiceOrderList.tsx:543`
  - Efeito: Na tela mais consultada do dia a dia, o nome do cliente aparece atravessando a borda do cartão no celular. A lista perde a função de dar a visão rápida de quem é cada ordem de serviço e obriga a abrir cada uma.
  - Correção: `className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1"` e, nos `<span>` de produto e cliente, `min-w-0` com `truncate` no texto e `title` com o valor completo, como já é feito em ClientsPage.tsx:287.

---

## Baixos

### Acessibilidade

- **Campo de comentário da página pública de aprovação sem rótulo** — `src/features/mockup/pages/ClientApprovalPage.tsx:405`
  - Efeito: O cliente que usa leitor de tela perde a referência do campo ao revisar o que escreveu. Impacto pequeno: o campo é opcional.
  - Correção: `<Textarea id="aprovacao-comentario" aria-label="Comentário sobre sua decisão" ... />`.
- **Regra de marca duplicada: aviso só visual, some em 1s (efeito de negócio menor que o alegado)** — `src/features/dam/components/RuleChips.tsx:29`
  - Efeito: O designer repete uma regra, nada acontece e ele não entende por quê — alguns segundos perdidos. O manual do cliente não sai incompleto, porque a regra bloqueada é justamente uma que já estava na lista.
  - Correção: Expor a mensagem: `aria-invalid={invalid}` e `aria-describedby` no input da linha 87 apontando para um `<p role="alert" className="text-xs text-destructive">Esta regra já existe.</p>` renderizado quando `invalid` for true.
- **Hierarquia de títulos pulando níveis em 8 páginas** — `src/features/magic-up/pages/MagicUpGenerate.tsx:142`
  - Efeito: Quem navega por títulos pode achar que faltou conteúdo entre o título da página e o primeiro bloco. Incômodo, sem bloquear nada.
  - Correção: Trocar o primeiro nível depois do `<h1>` por `<h2>` (o tamanho visual continua vindo das classes Tailwind). Ex.: MockupHistory.tsx:109 `<h3 className="text-sm font-semibold ...">` vira `<h2 ...>`.

### Estado e dados

- **Diálogo "Adicionar a uma coleção" não marca o que já foi adicionado e deixa repetir a ação** — `src/features/dam/components/AddToCollectionDialog.tsx:29`
  - Efeito: Mensagem de erro em cima de uma operação que deu certo. O usuário repete a ação, desconfia da ferramenta e pode abrir chamado por um problema que não existe.
  - Correção: Incluir a chave na invalidação do hook (`qc.invalidateQueries({ queryKey: ["dam-collection-membership"] })` dentro de `invalidate()`), ou invalidar `["dam-collection-membership", asset.id]` no `onSuccess` do `addAsset`.
- **Notificações criadas no mesmo instante somem da caixa ao rolar a lista** — `src/hooks/use-notifications.ts:75`
  - Efeito: Avisos podem sumir em silêncio da caixa de notificações ao rolar: eles não aparecem nem recarregando, e o contador de não lidas (que é contado direto no banco) fica maior que a lista visível.
  - Correção: Usar cursor composto, coerente com a ordenação: guardar `{createdAt, id}` do último item e filtrar com `q.or(\`created_at.lt.${createdAt},and(created_at.eq.${createdAt},id.lt.${id})\`)`.

### Integrações e erros

- **Cadastro de contato principal desmarca o anterior antes de gravar o novo** — `src/features/clients/hooks/use-client-contacts.ts:62 e :84`
  - Efeito: Se o cadastro falhar na hora errada, o cliente fica momentaneamente sem contato principal marcado, e quem for mandar o mockup para aprovação não vê a quem recorrer até alguém remarcar.
  - Correção: Inverter a ordem (inserir/atualizar primeiro, depois desmarcar os outros) e, de preferência, mover a regra para o banco: índice único parcial `UNIQUE (client_id) WHERE is_primary` com gatilho que desmarca o anterior, ou uma função RPC que faça as duas operações na mesma transação.
- **Aviso de OS atualizada avança o marcador antes da consulta e descarta o erro** — `src/features/service-orders/hooks/use-service-order-realtime.ts:29-35`
  - Efeito: Durante uma instabilidade de rede, a equipe deixa de receber os avisos de mudança de status e ninguém percebe: os avisos daquele período não voltam nem quando a conexão normaliza. Os números na tela continuam certos; o que se perde é o aviso na hora.
  - Correção: Olhar o erro e só avançar o marcador em caso de sucesso: `const since = lastCheckRef.current; const { data, error } = await supabase...; if (error) { ErrorLogger.error("os_poll_failed", error); return; } lastCheckRef.current = novoTimestamp;`.
- **Upload que falha na gravação do registro deixa arquivo órfão no armazenamento** — `src/features/dam/hooks/use-asset-upload.ts:181-207`
  - Efeito: De vez em quando fica um arquivo pago no armazenamento que não aparece na biblioteca nem na lixeira, e portanto não dá para limpar pela aplicação. Com o tempo o espaço cobrado deixa de bater com o acervo que o cliente vê.
  - Correção: Envolver a gravação do registro e desfazer o upload em caso de falha: `try { await create.mutateAsync({...}) } catch (e) { await supabase.storage.from("assets").remove([filePath, ...(thumbnailPath ? [thumbnailPath] : [])]); throw e; }`.

### Lacunas de funcionalidade

- **Cards de status do Dashboard de OS parecem clicáveis mas levam à lista sem filtro** — `src/features/service-orders/pages/ServiceOrderDashboard.tsx:158-159`
  - Efeito: Ver o número não leva a ver os pedidos por trás dele: quem clica em "Canceladas: 7" cai na lista inteira e precisa filtrar de novo na mão. Incômodo de navegação, sem perda de dado nem bloqueio — por isso rebaixado de ALTO para BAIXO.
  - Correção: Passar o status na navegação do card: `onClick={() => navigate(`/mockup/service-orders?status=${key}`)}`. Os blocos de entregas do mês e atrasadas ficam como estão.
- **Cliente exibe selo "Inativo", mas nenhuma tela grava is_active (e metade dos campos do tipo nunca é usada)** — `src/features/clients/pages/ClientsPage.tsx:53`
  - Efeito: Cliente que parou de comprar ou continua poluindo a lista, ou é apagado junto com histórico e contatos. Dados de documento e endereço, esperados num cadastro de orçamentos, não podem ser guardados — sobra o campo livre de observações.
  - Correção: Incluir um interruptor ativo/inativo no diálogo de cliente (`updateClient.mutateAsync({ id, patch: { is_active: !c.is_active } })`) e um filtro "Mostrar inativos" na lista. Se documento/endereço/tags não forem para ser usados, tirar do tipo para não parecer que já funcionam.
- **"Clonar template" gera outro template, não um rascunho comum** — `src/features/mockup/pages/MockupTemplates.tsx:55-71`
  - Efeito: A biblioteca de modelos vai juntando duplicatas a cada variação criada, e o usuário tem de desmarcar "Template" na cópia depois. A cópia não some: fica visível em Rascunhos, com selo.
  - Correção: Passar o sinalizador explicitamente no clone: `await saveDraft({ ...campos, editorState: src.editorState ?? undefined, isTemplate: false });`
- **Convite vencido continua com o botão "Aceitar Convite", e o clique falha em silêncio** — `src/pages/Dashboard.tsx:85-90`
  - Efeito: Pessoa nova clica em aceitar, a tela não reage, ela clica de novo e acaba abrindo chamado de suporte — bastaria a tela dizer "convite expirado, peça um novo".
  - Correção: Incluir a validade no filtro (`!i.accepted_at && new Date(i.expires_at) > new Date()`) e mostrar os vencidos com o rótulo "Convite expirado — peça um novo" no lugar do botão. Independente disso, acrescentar `onError: (e) => toast.error(e.message)` em `acceptInvite`, para que qualquer recusa do RPC apareça.

### Performance

- **Filtro de tabelas do log de auditoria baixa ate 2.000 linhas e ainda assim pode vir incompleto** — `src/features/audit/hooks/use-audit-log.ts:113-122`
  - Efeito: Em organizacao com auditoria movimentada, o menu de filtro por tabela fica incompleto: o usuario nao consegue filtrar por tabelas cujo nome vem no fim do alfabeto, sem nenhum aviso de que faltam opcoes. O desperdicio de dados e pequeno, mas existe.
  - Correção: Uma RPC de uma linha resolve e fica exata: `create function audit_distinct_tables(_org uuid) returns setof text language sql stable as $$ select distinct table_name from audit_log where organization_id = _org order by 1 $$;` e no hook `await supabase.rpc("audit_distinct_tables", { _org: organizationId })`.

### SEO, rotas e build

- **robots.txt e sitemap.xml apontam para o domínio da Lovable** — `public/robots.txt:1`
  - Efeito: O mapa do site entregue ao Google está vazio na prática. Como o sistema é de uso interno/por link, isso não custa clientes; o custo real é a impressão de produto de terceiro.
  - Correção: Trocar o host nos dois arquivos para o domínio de produção (ou remover o sitemap e a linha Sitemap do robots.txt, já que o app não precisa de indexação).
- **Rotas públicas por token não têm noindex (robots libera tudo, sem X-Robots-Tag)** — `public/robots.txt:15-16`
  - Efeito: Se um cliente colar o link de aprovação num grupo ou fórum público, a URL pode ser coletada enquanto o link ainda está válido, e alguém que não é o cliente poderia responder no lugar dele. Depois de respondido ou vencido, o link não serve mais.
  - Correção: (1) Em public/robots.txt, antes do Allow: / do User-agent: _, acrescentar Disallow: /mockup/approve/ e Disallow: /brand/public/. (2) Em vercel.json, no array headers, acrescentar X-Robots-Tag: noindex, nofollow, noarchive para /mockup/approve/(._) e /brand/public/(.*) — Disallow sozinho não remove do índice uma URL descoberta por outro caminho.
- **Título da aba é o mesmo em todas as telas do sistema** — `index.html:24`
  - Efeito: Quem trabalha com várias abas abertas (comparar mockups, acompanhar ordens de serviço) precisa clicar aba por aba para achar a tela certa, e favoritos/histórico ficam todos com o mesmo nome.
  - Correção: Um efeito único em AppLayout mapeando location.pathname para rótulo (os rótulos já existem no guard("...") de src/App.tsx), ou um hook usePageTitle chamado por página. Não precisa de biblioteca nova.
- **Projeto ainda se identifica como gerado por template** — `index.html:29`
  - Efeito: Em auditoria técnica de cliente, o sistema se apresenta como feito por outra empresa. Efeito pequeno, correção de custo quase zero.
  - Correção: index.html:29 → author "Promo Design" (ou remover a linha). package.json:2 → "name": "promo-design-v2".
- **Sem apple-touch-icon; manifest reaproveita o PNG de 512 como se fosse 192** — `index.html:6`
  - Efeito: Designer ou cliente que fixa o app no iPhone fica com um ícone borrado ou aleatório na tela inicial em vez da marca.
  - Correção: Acrescentar em index.html <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" /> com um PNG 180x180 em public/, e gerar um favicon-192.png real para a entrada 192x192 do manifest.

### Segurança

- **CSP permite script inline (`'unsafe-inline'` em script-src) sem que nada use** — `vercel.json:17`
  - Efeito: Não existe brecha conhecida hoje; é rede de proteção furada. Se amanhã alguma tela devolver conteúdo digitado pelo usuário para a página, o navegador executa em vez de bloquear, e o estrago seria roubo da sessão do cliente logado.
  - Correção: Remover apenas `'unsafe-inline'` do trecho `script-src` da linha 17 do vercel.json, deixando `script-src 'self'`. Manter o de `style-src`.

### UX e responsividade

- **Cinco exclusões usam o confirm() do navegador em vez do AlertDialog do projeto** — `src/features/clients/pages/ClientsPage.tsx:189 (também src/features/clients/components/ClientContactsDialog.tsx:112, src/features/dam/components/AssetDetailDrawer.tsx:313, src/features/dam/pages/DamCollectionsPage.tsx:116, src/features/dam/hooks/use-asset-ocr.ts:89)`
  - Efeito: A exclusão sai do padrão visual do sistema e não diz o que será apagado. Nos casos em que o usuário tiver bloqueado as caixas do navegador naquela aba, o botão Excluir simplesmente deixa de responder, sem erro nem aviso.
  - Correção: Trocar pelo AlertDialog já usado em CatalogProductGrid.tsx:155-180, mantendo o nome do item no texto. Na ClientsPage, como a ação vem de um DropdownMenuItem, guardar o alvo em estado e renderizar um único AlertDialog controlado fora do menu.
- **"Adicionar à coleção" não atualiza o botão: o segundo clique devolve erro de falha num arquivo que já está lá** — `src/features/dam/components/AddToCollectionDialog.tsx:28-39 e :72-84`
  - Efeito: A pessoa adiciona o arquivo, nada muda no botão, clica de novo e recebe "Falha ao adicionar à coleção" — mensagem errada, porque o arquivo está lá. Ao reabrir o diálogo a informação aparece certa, o que faz o sistema parecer instável.
  - Correção: Invalidar a chave certa depois de adicionar: `await qc.invalidateQueries({ queryKey: ["dam-collection-membership", asset.id] })` no onClick, ou incluir essa chave no `onSuccess` de `addAsset` em use-dam-collections.ts:142.
- **Nome do produto cortado no catálogo sem `title` para ver o valor completo** — `src/features/catalog/components/CatalogProductGrid.tsx:108`
  - Efeito: Produtos com nomes parecidos no começo ficam difíceis de diferenciar na grade; quem procura uma variação de cor ou tamanho pode abrir o produto errado.
  - Correção: `<h3 className="font-semibold text-sm truncate" title={p.name}>{p.name}</h3>`

---

## Riscos identificados

1. **Risco de dado órfão (OS).** Se em produção houver alguma policy de INSERT por dono fora das migrações, já existem Ordens de Serviço gravadas sem organização. Antes de qualquer migração de backfill é preciso contar essas linhas e decidir a qual organização cada uma pertence — atribuir em massa é mudança de dado, não de código.

2. **Risco de contagem divergente.** Qualquer correção que passe a filtrar OS por organização muda o que cada dashboard mostra hoje. Quem está acostumado com o número atual vai ver o total cair.

3. **Risco de bloqueio de acesso ao corrigir o 2FA.** A correção de `AuthContext` muda a regra que decide se o usuário entra ou volta para o login. Um erro aqui tranca todo mundo, não só quem usa 2FA. Precisa de teste cobrindo os três estados (sem fator, fator + AAL1, fator + AAL2) antes do deploy.

4. **Risco de regressão silenciosa nos filtros.** Vários "altos" são filtros que hoje não filtram. Ao corrigi-los, listas que pareciam completas vão encolher — é o comportamento certo, mas parece bug para quem usa.

5. **Limite de verificação.** Nada aqui foi conferido contra o banco de produção, contra logs de runtime ou em navegador real. Os achados de acessibilidade e responsividade vêm de leitura de código, não de leitor de tela nem de dispositivo físico.

---

## O que não está aqui

- **12 achados refutados** na verificação adversarial (não constam no relatório).
- **Testes de contrato das Edge Functions**: entregues na PR https://github.com/adm01-debug/Promo_Design_V2/pull/392, escopo separado desta auditoria.
- Nenhuma destas 71 correções foi aplicada. Este documento é diagnóstico.
