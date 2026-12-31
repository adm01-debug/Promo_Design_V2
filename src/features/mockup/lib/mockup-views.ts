/**
 * Views canonicas do mockup: cada face do produto com a area onde a arte e aplicada.
 *
 * Compartilhado entre o editor (MockupEditor) e a pagina publica de aprovacao
 * (ClientApprovalPage): o cliente precisa ver a arte exatamente na mesma area e
 * posicao em que o designer posicionou.
 */
export interface MockupView {
  id: string;
  label: string;
  areaPercent: { x: number; y: number; w: number; h: number };
  bgRotation?: number;
}

/** Lado do quadro do editor, em px. `placement.x/y` são px deste quadro. */
export const EDITOR_CANVAS_SIZE = 800;

/** Medida da deformação em superfície curva: a mesma no editor e na aprovação. */
export function warpSize(viewAreaW: number, viewAreaH: number, scale: number) {
  const lado = (area: number) =>
    Math.max(64, Math.min(2048, Math.round(area * Math.max(0.01, scale) * 2)));
  return { width: lado(viewAreaW), height: lado(viewAreaH) };
}

export const MOCKUP_VIEWS: MockupView[] = [
  { id: "front", label: "Frente", areaPercent: { x: 30, y: 20, w: 40, h: 45 } },
  { id: "back", label: "Costas", areaPercent: { x: 25, y: 15, w: 50, h: 50 } },
  {
    id: "side-left",
    label: "Lateral Esq.",
    areaPercent: { x: 35, y: 30, w: 30, h: 40 },
  },
  {
    id: "side-right",
    label: "Lateral Dir.",
    areaPercent: { x: 35, y: 30, w: 30, h: 40 },
  },
];

/**
 * Faces que o cliente deve conferir na pagina publica de aprovacao.
 *
 * Usa as faces marcadas como aprovadas no editor; quando nao ha marcacao, cai para
 * as faces que tem placement salvo. Sempre devolve ao menos uma face para render.
 */
export function resolveApprovalViews(
  placements: Record<string, unknown> | null | undefined,
  approvedIds: unknown,
): MockupView[] {
  const approved = Array.isArray(approvedIds)
    ? approvedIds.filter((id): id is string => typeof id === "string")
    : [];
  const ids = approved.length ? approved : Object.keys(placements ?? {});
  const views = MOCKUP_VIEWS.filter((view) => ids.includes(view.id));
  return views.length ? views : [MOCKUP_VIEWS[0]];
}
