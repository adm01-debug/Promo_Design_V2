/**
 * brand-guidelines-infer — contratos testaveis.
 *
 * Os schemas moram aqui (e nao no index.ts) pelo mesmo motivo de brand-share,
 * mockup-approval e video-generate: o index.ts importa
 * `npm:@supabase/supabase-js`, e um teste que o importasse quebraria no CI
 * ("Could not find a matching package for 'npm:@supabase/supabase-js@2.112.4'
 * in the node_modules directory"). Aqui o teste importa so o contrato.
 */
import { z } from "https://esm.sh/zod@3.23.8";

/** Resposta da IA que nao bate com o ProposalSchema (nao e erro do chamador). */
export const AI_CONTRACT_MISMATCH = "AI_CONTRACT_MISMATCH";

export const RequestSchema = z.object({
  client_id: z.string().uuid(),
  asset_urls: z.array(z.string().url()).max(10).optional(),
});

export const ProposalSchema = z.object({
  primary_colors: z
    .array(
      z.object({ name: z.string().min(1).max(60), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) }),
    )
    .max(6)
    .default([]),
  secondary_colors: z
    .array(
      z.object({ name: z.string().min(1).max(60), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/) }),
    )
    .max(6)
    .default([]),
  fonts: z
    .array(z.object({ name: z.string().min(1).max(80), usage: z.string().max(120).optional() }))
    .max(4)
    .default([]),
  do_rules: z.array(z.string().min(3).max(200)).max(8).default([]),
  dont_rules: z.array(z.string().min(3).max(200)).max(8).default([]),
});
