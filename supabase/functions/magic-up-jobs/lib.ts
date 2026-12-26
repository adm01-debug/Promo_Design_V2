// Schemas do magic-up-jobs em arquivo proprio: o index.ts chama `serve()` no
// topo, entao o teste nao pode importa-lo sem subir porta — e enquanto os
// schemas moravam la, o teste redeclarava uma COPIA e passava verde mesmo com
// o schema de producao afrouxado.
import { z } from "https://esm.sh/zod@3.23.8";

// Estilos padrão do sistema + slugs customizados da organização
// (Feature 8 — presets gerenciáveis em magic_up_styles). Slug custom
// segue o mesmo formato da migration: ^[a-z0-9][a-z0-9-]{0,39}$.
export const STYLE_ENUM = z.union([
  z.enum([
    "premium",
    "lifestyle",
    "flatlay",
    "minimal",
    "corporate",
    "ecommerce",
    "social",
    "outdoor",
  ]),
  z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, "slug inválido"),
]);
export const ALLOWED_STYLES = 8;

export const EnqueueSchema = z.object({
  action: z.literal("enqueue"),
  organizationId: z.string().uuid(),
  prompt: z.string().trim().min(5).max(4000),
  // Prompt pedido pelo usuário para UM estilo especifico (o que o campo da tela
  // mostra quando o estilo troca). Ausente = o mesmo `prompt` para todo o lote.
  stylePrompts: z.record(STYLE_ENUM, z.string().trim().min(5).max(4000)).optional(),
  productName: z.string().trim().max(300).nullable().optional(),
  productSku: z.string().trim().max(120).nullable().optional(),
  styles: z.array(STYLE_ENUM).min(1).max(ALLOWED_STYLES),
});

export const ListSchema = z.object({
  action: z.literal("list"),
  organizationId: z.string().uuid(),
});

export const CancelSchema = z.object({
  action: z.literal("cancel"),
  jobId: z.string().uuid(),
});

export const BodySchema = z.discriminatedUnion("action", [EnqueueSchema, ListSchema, CancelSchema]);
