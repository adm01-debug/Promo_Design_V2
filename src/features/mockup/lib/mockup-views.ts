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
  icon: string;
  areaPercent: { x: number; y: number; w: number; h: number };
  bgRotation?: number;
}

export const MOCKUP_VIEWS: MockupView[] = [
  { id: "front", label: "Frente", icon: "🟦", areaPercent: { x: 30, y: 20, w: 40, h: 45 } },
  { id: "back", label: "Costas", icon: "🟧", areaPercent: { x: 25, y: 15, w: 50, h: 50 } },
  {
    id: "side-left",
    label: "Lateral Esq.",
    icon: "◀",
    areaPercent: { x: 35, y: 30, w: 30, h: 40 },
  },
  {
    id: "side-right",
    label: "Lateral Dir.",
    icon: "▶",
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
