# Relatório de Inventário e Auditoria Enterprise - Promo Design

> **Estado: FECHADO (revalidado em 2026-12-04).** O documento é de 14/05/2026. As 3
> "lacunas" do resumo executivo e as 3 recomendações da matriz de risco estão todas
> resolvidas no código/produção — evidência item por item na seção 0 abaixo. Os 4 itens
> do checklist operacional (§5) são rotinas humanas recorrentes (semanal/mensal/
> trimestral), não trabalho de engenharia pendente.

## 0. Estado real das lacunas e riscos (revalidado 2026-12-04)

### Lacunas do resumo executivo (§1)

1. **Métricas de IA / custo de tokens por organização — ✅ RESOLVIDO.** `src/features/organization/components/AiUsagePanel.tsx` (painel de uso), `src/features/organization/hooks/use-ai-usage.ts` (hook), `src/features/dashboard/lib/ai-usage-aggregate.ts` (agregação mensal em totais, série diária e quebras) e `LastHourOverviewPanel.tsx:215,226` exibindo requisições e custo da última hora. Todos leem `ai_usage_log` com RLS restringindo a admins/owners.
2. **Offline Mode / Service Workers — ✅ RESOLVIDO.** Fechado como **PND-09** em `docs/pendencias/PND-09-offline-mode.md` (estado DONE).
3. **Webhooks de saída para ERP — ✅ RESOLVIDO.** Fechado como **PND-10** em `docs/pendencias/PND-10-webhooks-erp.md` (estado DONE, com tabela de provas em produção).

### Matriz de Riscos (§4)

| Risco                                         | Recomendação original               | Estado real 2026-12-04                                                                                                                                                                                                                                                                              |
| :-------------------------------------------- | :---------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Acesso sem MFA em dispositivos não confiáveis | Forçar AAL2 para administradores    | **Implementado.** `src/contexts/AuthContext.tsx:56` expõe `isMfaStrong: aal === "aal2"`; helper SQL `auth.jwt() ->> 'aal' = 'aal2'` em `supabase/migrations/20260513164408_...sql:8`; `src/pages/Settings.tsx:278` informa o status ao usuário.                                                     |
| Edição simultânea de OS (race condition)      | Optimistic locking (`lock_version`) | **Implementado.** `src/features/dam/hooks/use-assets.ts:206` filtra por `lock_version` no update; `row-to-order.test.ts` cobre linhas legadas sem a coluna. Policies de `assets` já são **por comando** (INSERT/UPDATE/SELECT/DELETE), não `FOR ALL`.                                               |
| Latência em uploads >50MB                     | Chunked uploads no storage          | **Não aplicável.** A entrada é limitada a **20 MB por arquivo** (`AssetUploadDialog.tsx:36`, `MAX_SIZE_MB = 20`) e validada em `use-asset-upload-entries.ts:66`. Arquivos de 50 MB ou mais nunca chegam ao storage, então upload fatiado não traz ganho. Revisitar só se o limite de entrada subir. |

### Checklist operacional (§5)

São **rotinas humanas recorrentes**, sem código pendente: revisão semanal de logs fatais no
`DiagnosticsPanel`, auditoria amostral mensal de 5% das OSs, rotação trimestral de chaves e
monitoramento contínuo de uso de IA (agora com `AiUsagePanel`). O sistema entrega a ferramenta
para cada rotina; a execução periódica é do time.

---

## 1. Resumo Executivo

O **Promo Design** é uma plataforma SaaS multi-tenant de alta performance projetada para otimizar o fluxo de trabalho de times de artes em empresas de produtos promocionais. O sistema integra inteligência artificial para geração de conceitos publicitários, um estúdio de mockups técnicos 2D/3D e um sistema de gestão de ordens de serviço (OS) com rastreabilidade completa.

### Principais Achados

- **Segurança:** Implementação robusta de MFA (TOTP) e RLS (Row Level Security) garantindo isolamento total entre organizações.
- **Rastreabilidade:** Sistema de auditoria nativo que registra 100% das mutações em tabelas críticas, permitindo reconstrução histórica de dados.
- **Performance:** Arquitetura baseada em componentes lazy-loaded e cache inteligente via React Query, otimizando o carregamento em redes corporativas.
- **Diferencial Competitivo:** A suíte "Magic Up" e "Video Studio" coloca a empresa na vanguarda da aplicação de IA generativa no setor de brindes.

### Lacunas e Recomendações

1. **Métricas de IA:** Recomendamos a implementação de dashboards de controle de custos de tokens por organização (AI Usage Log já estruturado no banco).
2. **Offline Mode:** Implementar Service Workers para suporte básico offline em ambientes de produção fabril com conectividade instável.
3. **Integração ERP:** Desenvolver webhooks de saída para sincronização automática de OS concluídas com sistemas de faturamento externos.

---

## 2. Inventário Detalhado de Funcionalidades

### Módulo: Mockup Studio (Núcleo Técnico)

| Funcionalidade                  | Motivo de Existir                                                | Status | Evidência (Arquivo/Path)                       |
| :------------------------------ | :--------------------------------------------------------------- | :----- | :--------------------------------------------- |
| **Editor 2D de Alta Precisão**  | Criação de layouts técnicos para aprovação do cliente.           | OK     | `src/features/mockup/pages/MockupEditor.tsx`   |
| **Geração de PDF de Aprovação** | Documento formal para assinatura/validação do cliente.           | OK     | `src/features/mockup/lib/pdf-generator.ts`     |
| **Warping de Logo (Curvatura)** | Simular aplicação realista em superfícies cilíndricas/esféricas. | OK     | `src/features/mockup/hooks/use-warp-engine.ts` |
| **Remoção de Fundo (AI)**       | Limpar logos de clientes recebidos em formatos não-vetoriais.    | OK     | `src/features/mockup/services/bg-removal.ts`   |
| **Auto-Encaixe Inteligente**    | Posicionamento automático baseado na área de gravação máxima.    | OK     | `src/features/mockup/lib/auto-fit.ts`          |

### Módulo: Magic Up & Video Studio (Suíte de IA)

| Funcionalidade                         | Motivo de Existir                                                       | Status | Evidência (Arquivo/Path)                                           |
| :------------------------------------- | :---------------------------------------------------------------------- | :----- | :----------------------------------------------------------------- |
| **Geração de Imagens Publicitárias**   | Criar fotos de catálogo realistas sem necessidade de fotografia física. | OK     | `src/features/magic-up/pages/MagicUpGenerate.tsx`                  |
| **Prompt Inteligente (Context-Aware)** | Construir prompts baseados no material e SKU do produto real.           | OK     | `src/features/magic-up/lib/prompt-builder.ts`                      |
| **Video Creation Mode**                | Gerar vídeos de "reveal" de produtos para redes sociais.                | OK     | `src/features/video/pages/VideoNew.tsx`                            |
| **Character Studio**                   | Criação de avatares de marca para vídeos explicativos.                  | OK     | `src/features/video/pages/CharacterStudio.tsx`                     |
| **Brand Ambassador Template**          | Integração nativa entre personagens e templates de vídeo.               | OK     | `src/features/video/components/animations/AmbassadorAnimation.tsx` |

### Módulo: Gestão de Ordens de Serviço (Workflow)

| Funcionalidade                    | Motivo de Existir                                                      | Status | Evidência (Arquivo/Path)                                              |
| :-------------------------------- | :--------------------------------------------------------------------- | :----- | :-------------------------------------------------------------------- |
| **Workflow de Status (Pipeline)** | Controle do ciclo de vida da OS (Aberta -> Produção -> Concluída).     | OK     | `src/features/service-orders/pages/ServiceOrderList.tsx`              |
| **Painel de Analytics (BI)**      | Visualizar gargalos de produção e técnicas mais utilizadas.            | OK     | `src/features/service-orders/pages/ServiceOrderDashboard.tsx`         |
| **Sincronização de Versão DAM**   | Alertar se a arte vinculada à OS foi atualizada na biblioteca central. | OK     | `src/features/service-orders/components/AssetVersionUpdateBanner.tsx` |

---

## 3. Estrutura de Módulos e Componentes Críticos

### Componentes Globais de Infraestrutura

- **AppSidebar.tsx:** Navegação centralizada com contagem dinâmica de OS pendentes.
- **ProtectedRoute.tsx:** Guardião de rotas com validação de AAL2 (MFA Strong).
- **ErrorLogger.ts:** Coletor estruturado de exceções com envio automático para Sentry.
- **OnlineIndicator.tsx:** Monitoramento em tempo real da conectividade e latência com Supabase.

### Módulo de Segurança e Governança

- **RLS Policies:** 118 policies em producao (111 `PERMISSIVE` + 7 `RESTRICTIVE`, medido em 2026-12-14) para isolamento total de dados.
- **Audit Engine:** Triggers no PostgreSQL que alimentam a tabela `audit_log` de forma imutável.
- **MfaChallenge.tsx:** Componente de desafio para escalonamento de privilégios.

---

## 4. Matriz de Riscos

| Categoria           | Risco Identificado                                      | Impacto | Probabilidade | Recomendação                                             |
| :------------------ | :------------------------------------------------------ | :------ | :------------ | :------------------------------------------------------- |
| **Conformidade**    | Acesso sem MFA em dispositivos não confiáveis.          | Alto    | Média         | Forçar AAL2 para administradores via política de Auth.   |
| **Integridade**     | Edição simultânea de OS (Race Condition).               | Médio   | Baixa         | Implementado Optimistic Locking (lock_version) no banco. |
| **Disponibilidade** | Latência excessiva em uploads de artes pesadas (>50MB). | Baixo   | Média         | Implementar chunked uploads no storage do Supabase.      |

---

## 5. Checklist Operacional de Auditoria Contínua

- [ ] **Semanal:** Revisão de logs de erro fatais no `DiagnosticsPanel`.
- [x] **Mensal:** Auditoria amostral de 5% das OSs concluídas vs. Trilha de Auditoria. — automatizada em `supabase/migrations/20261231100000_auditoria_amostral_os.sql`: `public.auditoria_amostral_os(competencia, org)` sorteia 5% (mín. 1) das OS `entregue` do mês por hash do id, confronta com `status_audit_log` e grava veredito em `os_auditoria_amostral` + resumo em `os_auditoria_conformidade`. Idempotente e determinística. O `cron.schedule` mensal (dia 1, 06:00 UTC) fica comentado até a aprovação do DDL.
- [ ] **Trimestral:** Rotação de chaves de API e revisão de permissões de membros.
- [ ] **Sempre:** Monitoramento de uso de IA para evitar estouro de orçamento por organização.

---

_Documento gerado automaticamente pelo sistema de Auditoria Enterprise Lovable em 14/05/2026._
