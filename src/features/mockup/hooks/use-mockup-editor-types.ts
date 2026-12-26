/**
 * Tipos compartilhados entre o hook principal `useMockupEditor`
 * e seus hooks satélite (`useMockupAIActions`, etc).
 */
export type Placement = {
  x: number;
  y: number;
  scale: number;
  rotation: number;
  flipH: boolean;
  flipV: boolean;
};

export type HistoryEntry = { placement: Placement; logoPreview: string | null };

export type BlendMode = "normal" | "multiply" | "screen" | "overlay" | "darken" | "color-burn";

export type ExportFormat = "png" | "jpeg" | "webp";

export const INITIAL_PLACEMENT: Placement = {
  x: 10,
  y: 10,
  scale: 0.8,
  rotation: 0,
  flipH: false,
  flipV: false,
};

export const BLEND_MODES: { id: BlendMode; label: string; desc: string }[] = [
  { id: "normal", label: "Normal", desc: "Sem efeito" },
  { id: "multiply", label: "Multiplicar", desc: "Escurece, ideal para tecidos" },
  { id: "screen", label: "Clarear", desc: "Clareia, ideal para fundos escuros" },
  { id: "overlay", label: "Sobrepor", desc: "Contraste, realça texturas" },
  { id: "darken", label: "Escurecer", desc: "Mantém tons escuros" },
  { id: "color-burn", label: "Superexposição de cor", desc: "Saturação intensa" },
];

/** Rótulo em português do modo de mistura; cai no próprio valor se não houver. */
export const blendModeLabel = (id: unknown): string =>
  BLEND_MODES.find((b) => b.id === id)?.label ?? String(id ?? "—");
