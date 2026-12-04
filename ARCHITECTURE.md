# Guia de Arquitetura — Promo Design V2

Este documento descreve a arquitetura técnica, o fluxo de dados e os contratos de integração do **Promo Design V2** — plataforma de criação de mockups de brindes com biblioteca de ativos (DAM), catálogo de produtos, ordens de serviço e automações de IA.

## 1. Stack

| Camada             | Tecnologia                                                               |
| ------------------ | ------------------------------------------------------------------------ |
| Front-end          | React 18 + TypeScript 5.8 + Vite 8                                       |
| Roteamento         | `react-router-dom` 7                                                     |
| UI                 | Tailwind CSS 3.4 + shadcn/ui + framer-motion                             |
| Estado de servidor | `@tanstack/react-query` 5                                                |
| Back-end           | Supabase (Postgres + Auth + Storage + Realtime + Edge Functions em Deno) |
| Deploy do front    | Vercel (SPA)                                                             |

## 2. Fluxo de dados

```
Navegador (React SPA)
   │
   ├── supabase-js ────────────► PostgREST (RLS por organização)   ─► Postgres
   ├── supabase-js .functions ─► Edge Function (Deno)             ─► Postgres / IA / Storage
   └── Realtime ───────────────► canais por organização           ◄─ Postgres
```

- **Leitura e escrita de dados de negócio** vão direto pelo PostgREST; a autorização é feita no banco (RLS), nunca no cliente.
- **Edge Functions** existem apenas para o que o banco não faz: chamadas de IA, geração de arte, disparo de webhooks e manutenção agendada.
- **Realtime** é usado para atualizar listas sem polling em telas colaborativas (OS, DAM, notificações).

## 3. Modelo de multi-tenancy

Toda entidade de negócio carrega `organization_id`. As policies usam `is_member_of(organization_id)` para leitura e escrita compartilhada e `auth.uid() = user_id` para linhas de autoria individual (rascunhos de mockup, preferências).

Papéis (`app_role`): `owner`, `admin` e `viewer` (enum vivo nas migrations; `manager` e `member` foram avaliados e não existem no schema atual). `organizations.mfa_required_roles` permite exigir segundo fator (AAL2) para papéis específicos — a checagem vive em `mfa_policy_satisfied(organization_id)`.

## 4. Funcionalidades (front)

| Feature           | Pasta                         | Responsabilidade                                                             |
| ----------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| Dashboard         | `src/features/dashboard`      | Métricas, widgets e visão do dia.                                            |
| Catálogo          | `src/features/catalog`        | Produtos, categorias, imagens com placeholder progressivo.                   |
| Clientes          | `src/features/clients`        | Cadastro de clientes e vínculo com assets/OS.                                |
| DAM               | `src/features/dam`            | Biblioteca de ativos com versões, coleções, lixeira, brand guidelines e OCR. |
| Mockup            | `src/features/mockup`         | Editor de mockup, templates, aprovação pública e comparador.                 |
| Ordens de serviço | `src/features/service-orders` | Ciclo de vida da OS, arte, PDF e webhooks.                                   |
| Magic Up          | `src/features/magic-up`       | Jobs de IA assíncronos (upscale, remoção de fundo, estilos).                 |
| Vídeo             | `src/features/video`          | Geração e listagem de vídeos promocionais.                                   |
| Integrações       | `src/features/integrations`   | Fila de integração, reprocessamento e diagnóstico.                           |
| Organização       | `src/features/organization`   | Membros, convites, política de IA e de MFA.                                  |
| Auditoria         | `src/features/audit`          | Leitura do audit log com filtros salvos.                                     |

## 5. Edge Functions

| Function                      | Papel                                                       | Auth                 |
| ----------------------------- | ----------------------------------------------------------- | -------------------- |
| `mockup-ai`                   | Remoção de fundo e sugestão de posicionamento da gravação.  | JWT + rate limit     |
| `asset-ocr`                   | Extração de texto de imagens para busca.                    | JWT + rate limit     |
| `brand-guidelines-infer`      | Infere cores e fontes a partir de um site/arquivo de marca. | JWT                  |
| `brand-share`                 | Entrega o guia de marca por token público.                  | token                |
| `mockup-approval`             | Aprovação de mockup por token público.                      | token                |
| `magic-up-jobs`               | Cria e processa jobs de IA.                                 | JWT                  |
| `video-generate`              | Geração de vídeo promocional.                               | JWT                  |
| `integration-dispatcher`      | Entrega eventos para ERPs configurados.                     | `ERP_WEBHOOK_SECRET` |
| `os-webhook-dispatcher`       | Notifica sistemas externos sobre mudança de OS.             | `ERP_WEBHOOK_SECRET` |
| `admin-maintenance`           | Rotinas administrativas (retenção, limpeza).                | service role / cron  |
| `cleanup-expired-data`        | Expurgo de dados vencidos.                                  | service role / cron  |
| `external-db-bridge-contract` | Contrato tipado do bridge externo (teste compartilhado).    | —                    |

Todas usam o helper `_shared/cors.ts` (allowlist de origens). `asset-ocr`, `magic-up-jobs`, `mockup-ai` e `video-generate` devolvem `X-Request-Id` para rastreio; as demais registram o id apenas no log (dívida conhecida do ADR-0007).

## 6. Máquina de estados da OS

```
aberta ──► aprovada ──► em_producao ──► pronta ──► entregue ──► concluida
   │           │             │
   ▼           ▼             ▼
cancelada   cancelada     cancelada ──► aberta (reabertura)
```

Fonte única: `STATUS_TRANSITIONS` em `src/features/service-orders/hooks/use-service-orders.ts`; o banco valida o mesmo conjunto por `CHECK` em `service_orders.status`.

## 7. Segurança

- **RLS obrigatória** em toda tabela de `public`; nenhuma policy para `anon` em dados de negócio.
- **Sessão**: o token fica em `sessionStorage` por padrão e só vai para `localStorage` com "lembrar neste dispositivo" (`src/integrations/supabase/session-storage.ts`).
- **MFA**: `mfa_policy_satisfied(organization_id)` aplicada nas policies de escrita de `assets`, `brand_guidelines` e `service_orders`.
- **Segredos**: apenas `Deno.env` nas edge functions; nenhum valor em código.
- **Storage**: buckets privados com URL assinada de curta duração.

## 8. Qualidade

- `tsc --noEmit`, `eslint`, `prettier` e `vitest` no CI; `npm run build` precisa passar.
- Migrations versionadas em `supabase/migrations` — DDL nasce como arquivo e sobe pelo caminho do repo.
- `QUALITY_GATE.md` descreve os jobs obrigatórios antes do merge.

## 9. Padrões de código

- Uma feature por pasta em `src/features/<feature>` com `components/`, `hooks/` e `pages/`. `catalog`, `dam`, `mockup`, `service-orders`, `magic-up`, `video` e `dashboard` têm `index.ts` como barrel; `audit`, `clients`, `integrations` e `organization` ainda não (ADR-0003).
- Hooks de dados sempre retornam `{ data, isLoading, error }` e tratam erro de RLS como vazio, não como quebra.
- Componentes de UI reutilizáveis ficam em `src/components`; nada de lógica de negócio ali.
- Textos em pt-BR; datas em `date-fns` com locale `ptBR`.
