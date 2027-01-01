import { ASSET_TYPE_LABEL } from "@/features/dam/lib/dam-constants";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AssetThumbnail } from "./AssetThumbnail";
import type { Asset } from "../hooks/use-assets";
import { cn } from "@/lib/utils";
import { ScanText, ArchiveRestore, Archive } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AssetCardProps {
  asset: Asset;
  onClick?: () => void;
  onHover?: () => void;
  onHoverEnd?: () => void;
  isQuickActive?: boolean;
  onRestore?: (asset: Asset) => void;
  badgeClassName?: string;
  /** Mostra o texto OCR extraido no card (usado na lista/busca). */
  showOcr?: boolean;
}

export function AssetCard({
  asset,
  onClick,
  onHover,
  onHoverEnd,
  isQuickActive,
  onRestore,
  badgeClassName,
  showOcr,
}: AssetCardProps) {
  // A grade ja baixa `ocr_text` (preciso para diagnosticar busca); mostrar o trecho
  // em todo card gastava espaco a toa, entao so aparece quando pedido ou na busca.
  const showOcrSnippet =
    (showOcr && (asset.ocr_text ?? "").trim().length > 0) || Boolean(asset.ocr_match);
  return (
    <Card
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      aria-label={onClick ? `Abrir ${asset.name}` : undefined}
      data-asset-id={asset.id}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      onMouseEnter={onHover}
      onMouseLeave={onHoverEnd}
      className={cn(
        "overflow-hidden cursor-pointer hover:shadow-elevated transition-[color,background-color,border-color,box-shadow,transform,opacity] group",
        isQuickActive && "ring-2 ring-primary ring-offset-2 ring-offset-background",
        asset.is_archived && "opacity-75",
      )}
    >
      <div className="relative aspect-[4/3] bg-muted">
        <AssetThumbnail asset={asset} className="w-full h-full" />
        <Badge
          variant="secondary"
          className={cn("absolute top-2 left-2 capitalize", badgeClassName)}
        >
          {ASSET_TYPE_LABEL[asset.asset_type] ?? asset.asset_type}
        </Badge>
        {asset.version > 1 && (
          <Badge variant="outline" className="absolute top-2 right-2 bg-background/80">
            v{asset.version}
          </Badge>
        )}
        {asset.is_archived && (
          <Badge
            variant="outline"
            className="absolute bottom-2 right-2 gap-1 px-2 .5 bg-background/80 backdrop-blur-sm"
            title="Asset arquivado"
          >
            <Archive className="w-4 h-4 shrink-0" />
            Arquivado
          </Badge>
        )}
        {asset.ocr_match && (
          <Badge
            variant="default"
            className="absolute bottom-2 left-2 gap-1 px-2 .5 bg-primary/90 backdrop-blur-sm"
            title="Encontrado pelo texto interno (OCR)"
          >
            <ScanText className="w-4 h-4 shrink-0" />
            OCR
          </Badge>
        )}
        {onRestore && asset.is_archived && (
          <div className="absolute inset-x-2 bottom-2 flex justify-end opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity">
            <Button
              size="xs"
              variant="secondary"
              className="gap-1 shadow-card"
              onClick={(e) => {
                e.stopPropagation();
                onRestore(asset);
              }}
              title="Restaurar asset"
            >
              <ArchiveRestore className="w-4.5 h-4.5" />
              Restaurar
            </Button>
          </div>
        )}
      </div>
      <div className="p-4 space-y-2">
        <div className="font-medium text-sm truncate" title={asset.name}>
          {asset.name}
        </div>
        {showOcrSnippet && (
          <p className="text-caption text-muted-foreground line-clamp-2">
            <ScanText className="w-3 h-3 inline shrink-0 mr-1" aria-hidden />
            {asset.ocr_text}
          </p>
        )}
        {(asset.tags ?? []).length > 0 && (
          <div className="flex flex-wrap gap-1">
            {(asset.tags ?? []).slice(0, 3).map((t) => (
              <Badge key={t} variant="outline" className="px-2 .5">
                {t}
              </Badge>
            ))}
          </div>
        )}
        {(asset.dominant_colors ?? []).length > 0 && (
          <div className="flex gap-1">
            {(asset.dominant_colors ?? []).slice(0, 4).map((c, i) => (
              <div
                key={i}
                className="w-4 h-4 rounded border border-border"
                style={{ backgroundColor: c }}
                title={c}
              />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
