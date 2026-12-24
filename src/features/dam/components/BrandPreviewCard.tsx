import { Card } from "@/components/ui/card";
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip";
import { AssetThumbnail } from "./AssetThumbnail";
import type { Asset } from "../hooks/use-assets";
import type { ColorEntry, FontEntry } from "../hooks/use-brand-guidelines";
import { useGoogleFonts } from "../lib/google-fonts-loader";
import { wcagBoth, bestTextColor } from "../lib/color-contrast";
import { copyHexToClipboard } from "../lib/copy-hex";
import { formatNumberBr } from "@/lib/format";
import { Button } from "@/components/ui/button";

interface BrandPreviewCardProps {
  clientName: string;
  primary: ColorEntry[];
  secondary: ColorEntry[];
  fonts: FontEntry[];
  logo: Asset | null;
}

export function BrandPreviewCard({
  clientName,
  primary,
  secondary,
  fonts,
  logo,
}: BrandPreviewCardProps) {
  const heroColor = primary[0]?.hex ?? "#0f172a";
  const accentColor = primary[1]?.hex ?? secondary[0]?.hex ?? "#64748b";
  const headingFont = fonts[0]?.name ?? "Inter";
  const bodyFont = fonts[1]?.name ?? fonts[0]?.name ?? "Inter";
  const { allReady } = useGoogleFonts([headingFont, bodyFont]);

  const heroText = bestTextColor(heroColor);
  const accentText = bestTextColor(accentColor);

  const copyHex = (hex: string) => copyHexToClipboard(hex);

  const allColors = [...primary, ...secondary];

  return (
    <TooltipProvider delayDuration={150}>
      <Card className="overflow-hidden border-border">
        <div
          className="p-4 sm:p-8 flex items-center gap-4 sm:gap-6"
          style={{ backgroundColor: heroColor, color: heroText }}
        >
          {logo ? (
            <div className="w-20 h-20 rounded-lg bg-white/10 backdrop-blur overflow-hidden flex-shrink-0">
              <AssetThumbnail asset={logo} className="w-full h-full" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-lg bg-white/10 flex items-center justify-center text-2xl font-semibold flex-shrink-0">
              {clientName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div
              className="text-2xl font-semibold break-words"
              style={{
                fontFamily: `"${headingFont}", sans-serif`,
                visibility: allReady ? "visible" : "hidden",
              }}
            >
              {clientName}
            </div>
            <div
              className="text-sm opacity-80 mt-1"
              style={{ fontFamily: `"${bodyFont}", sans-serif` }}
            >
              Aplicação visual da identidade
            </div>
            <div className="mt-3 flex gap-4 pb-5">
              {primary.slice(0, 5).map((c, i) => {
                const w = wcagBoth(c.hex);
                return (
                  <Tooltip key={i}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        onClick={() => copyHex(c.hex)}
                        className="relative w-8 h-8 rounded-full border-2 border-white/30 hover:scale-110 transition-transform cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
                        style={{ backgroundColor: c.hex }}
                        aria-label={`Copiar cor ${c.name || c.hex.toUpperCase()}`}
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      {c.name || c.hex.toUpperCase()} · vs branco {formatNumberBr(w.ratioWhite, 2)}
                      :1 · vs preto {formatNumberBr(w.ratioBlack, 2)}:1
                      <span className="inline-flex items-center gap-1 rounded-sm bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground mt-1 gap-1 text-xs">
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${w.ratioWhite >= 4.5 ? "bg-success" : "bg-destructive"}`}
                          aria-hidden="true"
                        />
                        Contraste {formatNumberBr(w.ratioWhite, 2)}:1 com branco
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-sm bg-background/90 px-2 py-0.5 text-xs font-medium text-foreground mt-1 gap-1 text-xs">
                        <span
                          className={`inline-block h-2 w-2 rounded-full ${w.ratioBlack >= 4.5 ? "bg-success" : "bg-destructive"}`}
                          aria-hidden="true"
                        />
                        Contraste {formatNumberBr(w.ratioBlack, 2)}:1 com preto
                      </span>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </div>
        </div>
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-card">
          <div>
            <div className="text-xs uppercase text-muted-foreground mb-2">Tipografia</div>
            <div
              className="text-2xl font-semibold"
              style={{ fontFamily: `"${headingFont}", sans-serif` }}
            >
              {headingFont}
            </div>
            <div
              className="text-sm text-muted-foreground mt-1"
              style={{ fontFamily: `"${bodyFont}", sans-serif` }}
            >
              Um pequeno jabuti xereta viu dez cegonhas felizes — 0123456789
            </div>
          </div>
          <div>
            <div className="text-xs uppercase text-muted-foreground mb-2">Botão de marca</div>
            <div className="flex gap-2 flex-wrap">
              <span
                className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium"
                style={{
                  backgroundColor: heroColor,
                  color: heroText,
                  fontFamily: `"${bodyFont}", sans-serif`,
                }}
              >
                Primária
              </span>
              <span
                className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium"
                style={{
                  backgroundColor: accentColor,
                  color: accentText,
                  fontFamily: `"${bodyFont}", sans-serif`,
                }}
              >
                Secundária
              </span>
            </div>
          </div>
        </div>
        {allColors.length > 0 && (
          <div className="p-6 pt-0 bg-card">
            <div className="text-xs uppercase text-muted-foreground mb-3">Paleta completa</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {allColors.map((c, i) => {
                const w = wcagBoth(c.hex);
                return (
                  <div
                    key={`${c.hex}-${i}`}
                    className="flex items-center gap-3 p-2 rounded-md border border-border hover:bg-muted/40 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => copyHex(c.hex)}
                      className="w-10 h-10 rounded-md border border-border shrink-0 hover:scale-105 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                      style={{ backgroundColor: c.hex }}
                      aria-label={`Copiar swatch ${c.name || c.hex.toUpperCase()}`}
                    />
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => copyHex(c.hex)}
                        className="block text-left w-full truncate text-xs font-medium hover:text-primary rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        title="Clique para copiar"
                        aria-label={`Copiar nome de ${c.name || "Sem nome"} (${c.hex.toUpperCase()})`}
                      >
                        {c.name || "Sem nome"}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyHex(c.hex)}
                        className="block text-left w-full font-mono text-caption text-muted-foreground hover:text-foreground rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={`Copiar HEX ${c.hex.toUpperCase()}`}
                      >
                        {c.hex.toUpperCase()}
                      </button>
                      <button
                        type="button"
                        onClick={() => copyHex(c.hex)}
                        className="block w-full rounded text-left font-mono text-caption text-muted-foreground transition-colors hover:text-foreground"
                        aria-label={`Copiar HEX ${c.hex.toUpperCase()}`}
                        type="button"
                        onClick={() => copyHex(c.hex)}
                        className="block text-left w-full font-mono text-caption text-muted-foreground hover:text-foreground rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        aria-label={`Copiar HEX ${c.hex.toUpperCase()}`}
                      >
                        {c.hex.toUpperCase()}
                      </Button>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">
                      Texto {w.ratioWhite >= w.ratioBlack ? "branco" : "preto"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Card>
    </TooltipProvider>
  );
}
