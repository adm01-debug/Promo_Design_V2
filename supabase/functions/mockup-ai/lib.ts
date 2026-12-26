// Schemas do mockup-ai em arquivo proprio: o index.ts chama `serve()` no topo,
// entao o teste nao pode importa-lo sem subir porta — e enquanto os schemas
// moravam la, o teste redeclarava uma COPIA deles e passava verde mesmo quando
// o schema de producao afrouxava.
import { z } from "https://esm.sh/zod@3.23.8";

export const RemoveBgSchema = z.object({
  action: z.literal("remove-bg"),
  imageBase64: z.string().min(10).max(10_000_000),
});

export const SuggestPlacementSchema = z.object({
  action: z.literal("suggest-placement"),
  productName: z.string().max(500).optional(),
  templateId: z.string().max(100).optional(),
  areaWidth: z.number().min(0.1).max(200).optional(),
  areaHeight: z.number().min(0.1).max(200).optional(),
});

export const RequestSchema = z.discriminatedUnion("action", [
  RemoveBgSchema,
  SuggestPlacementSchema,
]);
