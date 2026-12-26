import { Sparkles, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DesignRecommendation } from "@/features/mockup/hooks/use-client-design-recommendation";
import { formatNumberBr } from "@/lib/format";
import { blendModeLabel } from "@/features/mockup/hooks/use-mockup-editor-types";

export interface ClientPatternBadgeProps {
  recommendation: DesignRecommendation | undefined;
  onApply: (rec: DesignRecommendation) => void;
  onDismiss?: () => void;
  className?: string;
}

/**
 * Badge que exibe a recomendação de padrão de design derivada do
 * histórico do cliente (ou da organização como fallback), com um botão
 * para aplicar direto no editor.
 */
export function ClientPatternBadge({
  recommendation,
  onApply,
  onDismiss,
  className,
}: ClientPatternBadgeProps) {
  if (!recommendation || recommendation.source === "none" || recommendation.sampleSize < 3) {
    return null;
  }

  const pct = Math.round(recommendation.confidence * 100);
  const sourceLabel = recommendation.source === "client" ? "cliente" : "organização";

  return (
    <div
      className={cn("rounded-lg border border-primary/30 bg-primary/5 p-3 space-y-2", className)}
      role="region"
      aria-label="Recomendação de padrão de design"
    >
      <div className="flex items-center gap-2">
        <Sparkles className="h-4.5 w-4.5 text-primary" aria-hidden="true" />
        <span className="text-caption font-medium text-foreground">Padrão do {sourceLabel}</span>
        <Badge variant="secondary" className="ml-auto gap-1 text-caption">
          <TrendingUp className="h-4 w-4 shrink-0" aria-hidden="true" />
          {pct}%
        </Badge>
      </div>

      <ul className="space-y-0.5 text-caption text-muted-foreground">
        {recommendation.placement && (
          <li>
            Posição: {formatNumberBr(recommendation.placement.x * 100)}% ×{" "}
            {formatNumberBr(recommendation.placement.y * 100)}% · escala{" "}
            {formatNumberBr(recommendation.placement.scale, 2)}
          </li>
        )}
        {recommendation.suggestedBlendMode && (
          <li>Mistura sugerida: {blendModeLabel(recommendation.suggestedBlendMode)}</li>
        )}
        {recommendation.suggestedSurfaceType && (
          <li>Superfície comum: {recommendation.suggestedSurfaceType}</li>
        )}
        {recommendation.opacity !== undefined && (
          <li>Opacidade: {Math.round(recommendation.opacity * 100)}%</li>
        )}
        <li className="text-muted-foreground">Baseado em {recommendation.sampleSize} rascunhos</li>
      </ul>

      <div className="flex gap-2">
        <Button
          size="xs"
          variant="default"
          className="flex-1"
          onClick={() => onApply(recommendation)}
        >
          Usar padrão
        </Button>
        {onDismiss && (
          <Button size="xs" variant="ghost" onClick={onDismiss}>
            Ignorar
          </Button>
        )}
      </div>
    </div>
  );
}
