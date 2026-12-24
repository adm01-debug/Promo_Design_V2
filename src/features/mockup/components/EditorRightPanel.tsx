import { useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  Upload,
  Eye,
  EyeOff,
  Trash2,
  Maximize,
  Check,
  Printer,
  Download,
  Loader2,
  Library,
  Sparkles,
  XCircle,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { FormField } from "@/components/FormField";
import { Switch } from "@/components/ui/switch";
import { PERSPECTIVE_PRESETS, type SurfaceType } from "@/features/mockup";
import { clearWarpCache } from "@/features/mockup";
import { AssetPicker, downloadAssetAsFile } from "@/features/dam";
import { BrandAdherenceGauge } from "@/features/dam/components/BrandAdherenceGauge";
import { useBrandGuidelines } from "@/features/dam/hooks/use-brand-guidelines";
import { computeBrandAdherenceScore } from "@/features/dam/lib/brand-adherence";
import { toast } from "sonner";
import { useOrganizations } from "@/hooks/use-organization";
import {
  useClientDesignRecommendation,
  type DesignRecommendation,
} from "../hooks/use-client-design-recommendation";
import { ClientPatternBadge } from "./ClientPatternBadge";
import { ClientSelector } from "./ClientSelector";
import {
  useMockupEditorContext,
  type BlendMode,
  type ExportFormat,
} from "../context/mockup-editor-context";

// Re-export shared types so consumers importing them from this module keep working.
export type {
  BlendMode,
  ExportFormat,
  Placement,
  ViewDef,
  WatermarkConfig,
  MockupEditorContextValue as EditorRightPanelProps,
} from "../context/mockup-editor-context";

const BLEND_MODES: { id: BlendMode; label: string; desc: string }[] = [
  { id: "normal", label: "Normal", desc: "Sem efeito" },
  { id: "multiply", label: "Multiply", desc: "Escurece, ideal para tecidos" },
  { id: "screen", label: "Screen", desc: "Clareia, ideal para fundos escuros" },
  { id: "overlay", label: "Overlay", desc: "Contraste, realça texturas" },
  { id: "darken", label: "Darken", desc: "Mantém tons escuros" },
  { id: "color-burn", label: "Color Burn", desc: "Saturação intensa" },
];

const EditorRightPanel = () => {
  const [damPickerOpen, setDamPickerOpen] = useState(false);
  const [isLoadingFromDam, setIsLoadingFromDam] = useState(false);
  const { currentOrgId } = useOrganizations();
  const {
    productName,
    productSku,
    productImage,
    technique,
    logoFile,
    logoPreview,
    logoColors,
    showLogo,
    setShowLogo,
    fileInputRef,
    handleLogoUpload,
    setLogoPreview,
    setLogoFile,
    setLogoColors,
    setWarpedLogoUrl,
    blendMode,
    setBlendMode,
    logoOpacity,
    setLogoOpacity,
    showTexture,
    setShowTexture,
    shadowEnabled,
    setShadowEnabled,
    shadowIntensity,
    setShadowIntensity,
    autoFitLogo,
    surfaceType,
    setSurfaceType,
    currentPlacement,
    updatePlacement,
    currentViewLabel,
    views,
    approvedViews,
    toggleApproval,
    exportFormat,
    setExportFormat,
    exportQuality,
    setExportQuality,
    exportScale,
    setExportScale,
    handleExportPdf,
    handleExportPng,
    isExporting,
    watermarkConfig,
    setWatermarkConfig,
    isSuggestingPlacement,
    isRemovingBg,
    handleSuggestPlacement,
    handleRemoveBg,
    suggestedPlacement,
    applySuggestedPlacement,
    setSuggestedPlacement,
    cancelAIRequest,
    aiSuggestions,
    clearAISuggestions,
    isPreviewingAI,
    setIsPreviewingAI,
    selectedClientId,
    setSelectedClientId,
  } = useMockupEditorContext();

  // Recomendação de padrão do cliente (fallback: agregado da organização)
  const { data: designRecommendation } = useClientDesignRecommendation(
    currentOrgId,
    selectedClientId,
  );

  // Brand guidelines do cliente selecionado → alimenta o gauge de aderência
  const { guidelines: brandGuidelines } = useBrandGuidelines(currentOrgId, selectedClientId);

  const adherence = useMemo(() => {
    if (!brandGuidelines || logoColors.length === 0) return null;
    return computeBrandAdherenceScore(
      {
        dominantColors: logoColors,
        placement: {
          x: currentPlacement.x / 100,
          y: currentPlacement.y / 100,
          scale: currentPlacement.scale,
        },
        surfaceType,
        blendMode,
      },
      {
        primary_colors: brandGuidelines.primary_colors,
        secondary_colors: brandGuidelines.secondary_colors,
        do_rules: brandGuidelines.do_rules,
        dont_rules: brandGuidelines.dont_rules,
      },
    );
  }, [brandGuidelines, logoColors, currentPlacement, surfaceType, blendMode]);

  const applyPatternRecommendation = (rec: DesignRecommendation) => {
    if (rec.suggestedBlendMode) {
      setBlendMode(rec.suggestedBlendMode as BlendMode);
    }
    if (rec.suggestedSurfaceType) {
      setSurfaceType(rec.suggestedSurfaceType as SurfaceType);
    }
    if (rec.opacity !== undefined) {
      setLogoOpacity(Math.round(rec.opacity * 100));
    }
    // Telemetria: registra a aplicação da recomendação para análises futuras.
    void (async () => {
      try {
        const { data: userRes } = await supabase.auth.getUser();
        const userId = userRes.user?.id;
        if (!userId || !currentOrgId) return;
        await supabase.from("audit_log").insert({
          user_id: userId,
          organization_id: currentOrgId,
          table_name: "mockup_drafts",
          action: "brand.recommendation_applied",
          new_values: {
            source: rec.source,
            confidence: rec.confidence,
            sample_size: rec.sampleSize,
            client_id: selectedClientId ?? null,
            applied: {
              blend_mode: rec.suggestedBlendMode ?? null,
              surface_type: rec.suggestedSurfaceType ?? null,
              opacity: rec.opacity ?? null,
            },
          },
        });
      } catch {
        // telemetria não deve bloquear a UX
      }
    })();
    toast.success("Padrão aplicado", {
      description: `Baseado em ${rec.sampleSize} rascunhos (${rec.source === "client" ? "cliente" : "organização"}).`,
    });
  };

  return (
    <aside
      className="w-64 h-full bg-card border-l border-border flex flex-col overflow-y-auto"
      aria-label="Painel de propriedades"
    >
      {/* Product info */}
      <section className="p-4 border-b border-border" aria-labelledby="product-info-title">
        <h3
          id="product-info-title"
          className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
        >
          Produto
        </h3>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center p-1 shrink-0">
            <img
              src={productImage}
              alt=""
              className="w-full h-full object-contain"
              aria-hidden="true"
              onError={(e) => {
                (e.target as HTMLImageElement).src = "/placeholder.svg";
              }}
            />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{productName}</p>
            <p
              className="text-caption text-muted-foreground font-mono"
              aria-label={`SKU: ${productSku}`}
            >
              {productSku}
            </p>
          </div>
        </div>
        {technique && (
          <span
            className="inline-block text-primary mt-2 bg-primary/10 px-2 .5 rounded"
            aria-label={`Técnica: ${technique}`}
          >
            {technique}
          </span>
        )}
      </section>

      {/* Seletor de cliente + padrão de design recomendado */}
      <section
        className="p-4 border-b border-border space-y-3"
        aria-labelledby="pattern-recommendation-title"
      >
        <h3 id="pattern-recommendation-title" className="sr-only">
          Cliente e recomendação de padrão de design
        </h3>
        <ClientSelector
          organizationId={currentOrgId}
          value={selectedClientId}
          onChange={setSelectedClientId}
        />
        {designRecommendation && designRecommendation.source !== "none" && (
          <ClientPatternBadge
            recommendation={designRecommendation}
            onApply={applyPatternRecommendation}
          />
        )}
      </section>

      {/* Aderência à identidade da marca (só quando há guidelines do cliente) */}
      {adherence && (
        <section className="p-4 border-b border-border" aria-labelledby="brand-adherence-title">
          <h3
            id="brand-adherence-title"
            className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
          >
            Aderência à marca
          </h3>
          <BrandAdherenceGauge result={adherence} />
        </section>
      )}

      {/* Logo */}
      <section className="p-4 border-b border-border" aria-labelledby="logo-section-title">
        <h3
          id="logo-section-title"
          className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
        >
          Logo
        </h3>
        <input
          ref={fileInputRef}
          type="file"
          id="logo-upload-input"
          accept="image/*"
          className="hidden"
          aria-label="Enviar logo"
          onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Enviar imagem"
          >
            <Upload className="w-4.5 h-4.5 " aria-hidden="true" />{" "}
            {logoFile ? logoFile.name.slice(0, 10) : "Upload"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => setDamPickerOpen(true)}
            disabled={isLoadingFromDam}
            aria-label="Escolher da biblioteca DAM"
          >
            <Library className="w-4.5 h-4.5 " aria-hidden="true" />
            {isLoadingFromDam ? "Carregando..." : "DAM"}
          </Button>
        </div>
        {isLoadingFromDam && (
          <p className="text-caption text-primary mt-2 flex items-center gap-1">
            <Loader2 className="w-4 h-4 animate-spin" /> Baixando logo do DAM…
          </p>
        )}
        {logoPreview && (
          <div className="flex items-center gap-1 mt-2">
            <Button
              variant="ghost"
              size="xs"
              className="flex-1 gap-1"
              onClick={() => setShowLogo(!showLogo)}
            >
              {showLogo ? (
                <Eye className="w-4 h-4 shrink-0" />
              ) : (
                <EyeOff className="w-4 h-4 shrink-0" />
              )}{" "}
              {showLogo ? "Ocultar" : "Mostrar"}
            </Button>
            <Button
              variant="ghost"
              size="xs"
              className="text-destructive gap-1 flex-1"
              onClick={() => {
                setLogoPreview(null);
                setLogoFile(null);
                setLogoColors([]);
                setWarpedLogoUrl(null);
                clearWarpCache();
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              aria-label="Remover logo"
              title="Remover logo e voltar ao estado vazio"
            >
              <Trash2 className="w-4 h-4 shrink-0" /> Remover
            </Button>
          </div>
        )}
        {logoPreview && (
          <div className="space-y-2 mt-2">
            <div className="grid grid-cols-[2fr_3fr] gap-2">
              <Button
                variant="outline"
                size="xs"
                className="gap-2 bg-primary/5 hover:bg-primary/10 hover:text-foreground border-primary/20"
                onClick={handleSuggestPlacement}
                disabled={isSuggestingPlacement || isRemovingBg}
              >
                <Sparkles className="w-4 h-4 text-primary" /> Sugerir
              </Button>
              <Button
                variant="secondary"
                size="xs"
                className="gap-2 bg-primary/5 hover:bg-primary/10 hover:text-foreground border-primary/20"
                onClick={handleRemoveBg}
                disabled={isRemovingBg || isSuggestingPlacement}
              >
                <Sparkles className="w-4 h-4 text-primary" /> Limpar Fundo
              </Button>
            </div>
            {(isSuggestingPlacement || isRemovingBg) && (
              <Button
                variant="ghost"
                size="xs"
                className="w-full gap-2 text-destructive hover:bg-destructive/10"
                onClick={cancelAIRequest}
              >
                <XCircle className="w-4 h-4 shrink-0" /> Cancelar IA
              </Button>
            )}
          </div>
        )}

        {suggestedPlacement && (
          <div className="mt-3 p-3 bg-primary/5 border border-primary/20 rounded-lg space-y-2 animate-in fade-in slide-in-from-top-2">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2 text-primary">
                <Sparkles className="w-4.5 h-4.5" />
                <span className="text-caption font-semibold uppercase tracking-wider">
                  Sugestão de IA
                </span>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  setSuggestedPlacement(null);
                  setIsPreviewingAI(false);
                }}
                aria-label="Descartar sugestão de posicionamento da IA"
              >
                <XCircle className="w-4.5 h-4.5" aria-hidden="true" />
              </Button>
            </div>

            <p className="text-caption leading-[18px] text-muted-foreground flex gap-2">
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              {suggestedPlacement.reasoning}
            </p>

            <div className="space-y-2 py-1 border-y border-primary/10">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <span className="text-caption text-muted-foreground uppercase ">Posição</span>
                  <div className="flex flex-col text-caption leading-tight">
                    <span className="text-muted-foreground line-through">
                      {Math.round(currentPlacement.x)}, {Math.round(currentPlacement.y)}
                    </span>
                    <span className="text-primary font-semibold">
                      {Math.round(suggestedPlacement.placement.x)},{" "}
                      {Math.round(suggestedPlacement.placement.y)}
                    </span>
                  </div>
                </div>
                <div className="space-y-0.5">
                  <span className="text-caption text-muted-foreground uppercase ">
                    Escala / Rot
                  </span>
                  <div className="flex flex-col text-caption leading-tight">
                    <span className="text-muted-foreground line-through">
                      {Math.round(currentPlacement.scale * 100)}% / {currentPlacement.rotation}°
                    </span>
                    <span className="text-primary font-semibold">
                      {Math.round(suggestedPlacement.placement.scale * 100)}% /{" "}
                      {suggestedPlacement.placement.rotation}°
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                variant={isPreviewingAI ? "secondary" : "outline"}
                size="xs"
                className="flex-1 gap-2"
                onClick={() => setIsPreviewingAI(!isPreviewingAI)}
              >
                {isPreviewingAI ? (
                  <EyeOff className="w-4 h-4 shrink-0" />
                ) : (
                  <Eye className="w-4 h-4 shrink-0" />
                )}
                {isPreviewingAI ? "Ver Atual" : "Ver Sugestão"}
              </Button>
              <Button
                size="xs"
                className="flex-1 gap-2 bg-primary hover:bg-primary/90"
                onClick={applySuggestedPlacement}
              >
                <Check className="w-4 h-4 shrink-0" /> Aplicar
              </Button>
            </div>
          </div>
        )}
        {logoColors.length > 0 && (
          <FormField id="editor-cores-detectadas" label="Cores Detectadas">
            <div id="editor-cores-detectadas" className="flex gap-1 mt-2 flex-wrap">
              {logoColors.slice(0, 6).map((color, i) => (
                <div
                  key={i}
                  className="w-5 h-5 rounded border border-border"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </FormField>
        )}
        {aiSuggestions.length > 0 && (
          <div className="mt-4 pt-3 border-t border-border">
            <FormField id="editor-hist-rico-ia" label="Histórico IA">
              <Button
                id="editor-hist-rico-ia"
                variant="ghost"
                size="xs"

                onClick={clearAISuggestions}
              >
                Limpar
              </Button>
            </FormField>
            <div className="space-y-2 max-h-[120px] overflow-y-auto pr-1">
              {aiSuggestions
                .slice()
                .reverse()
                .map((s) => (
                  <Button
                    key={bm.id}
                    variant="outline"
                    size="xs"
                    onClick={() => setBlendMode(bm.id)}
                    aria-pressed={blendMode === bm.id}
                    title={bm.desc}
                    className={`px-2 ${blendMode === bm.id ? "border-primary bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                    key={s.id}
                    onClick={() => {
                      if (s.type === "placement" && s.data.placement) {
                        setSuggestedPlacement({
                          placement: s.data.placement,
                          reasoning: s.data.reasoning || "",
                        });
                      } else if (s.type === "remove-bg" && s.data.logoPreview) {
                        setLogoPreview(s.data.logoPreview);
                        toast.success("Versão da IA restaurada");
                      }
                    }}
                    className="w-full text-left p-2 rounded bg-muted/50 hover:bg-primary/5 border border-border hover:border-primary/20 transition-[color,background-color,border-color,box-shadow,transform,opacity] group"
                  >
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                      <span className="text-caption font-semibold text-primary flex items-center gap-1">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        {s.type === "placement" ? "Posição" : "Fundo"}
                      </span>
                      <span className="text-caption text-muted-foreground ">
                        {new Date(s.timestamp).toLocaleTimeString("pt-BR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-caption text-muted-foreground line-clamp-2 group-hover:text-foreground transition-colors leading-tight">
                      {s.data.reasoning || "Sugestão aplicada."}
                    </p>
                  </Button>
                ))}
            </div>
          </div>
        )}
      </section>

      {/* Appearance */}
      <section className="p-4 border-b border-border" aria-labelledby="appearance-section-title">
        <h3
          id="appearance-section-title"
          className="text-caption text-muted-foreground uppercase tracking-wider mb-3"
        >
          Aparência
        </h3>
        <div className="space-y-3">
          <FormField id="editor-blend-mode" label="Blend Mode">
            <div id="editor-blend-mode" className="grid grid-cols-2 gap-1">
              {BLEND_MODES.map((bm) => (
                <Button
                  key={bm.id}
                  variant="outline"
                  size="xs"
                  onClick={() => setBlendMode(bm.id)}
                  aria-pressed={blendMode === bm.id}
                  title={bm.desc}
                  className={`px-2 ${blendMode === bm.id ? "border-primary bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                  key={bm.id}
                  onClick={() => setBlendMode(bm.id)}
                  title={bm.desc}
                  className={`px-2 py-1 rounded text-caption transition-[color,background-color,border-color,box-shadow,transform,opacity] ${blendMode === bm.id ? "bg-primary/20 text-primary border border-primary/40" : "bg-muted text-muted-foreground border border-border hover:border-primary/30"}`}
                >
                  {bm.label}
                </Button>
              ))}
            </div>
          </FormField>
          <div>
            <span id="editor-opacidade" className="text-caption text-primary">
              {logoOpacity}%
            </span>
            <Slider
              aria-labelledby="editor-opacidade"
              value={[logoOpacity]}
              onValueChange={([v]) => setLogoOpacity(v)}
              min={10}
              max={100}
              step={5}
            />
          </div>
          <FormField id="editor-textura" label="Textura">
            <Switch
              aria-labelledby="editor-textura"
              checked={showTexture}
              onCheckedChange={setShowTexture}
              aria-label="Textura"
            />
          </FormField>
          <div>
            <div>
              <Switch
                aria-labelledby="editor-sombra"
                checked={shadowEnabled}
                onCheckedChange={setShadowEnabled}
                aria-label="Sombra"
              />
            </div>
            {shadowEnabled && (
              <div className="mt-2">
                <FormField id="editor-intensidade" label="Intensidade">
                  <span id="editor-intensidade" className="text-caption text-primary">
                    {shadowIntensity}%
                  </span>
                </FormField>
                <Slider
                  aria-labelledby="editor-intensidade"
                  value={[shadowIntensity]}
                  onValueChange={([v]) => setShadowIntensity(v)}
                  min={10}
                  max={80}
                  step={5}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Auto-Fit & Surface */}
      <section className="p-4 border-b border-border" aria-labelledby="autofit-section-title">
        <div className="flex items-center justify-between mb-3">
          <h3
            id="autofit-section-title"
            className="text-caption text-muted-foreground uppercase tracking-wider"
          >
            Auto-Fit
          </h3>
          <Button
            variant="outline"
            size="xs"
            className="gap-2"
            disabled={!logoPreview}
            onClick={() => logoPreview && autoFitLogo(logoPreview)}
          >
            <Maximize className="w-4 h-4 shrink-0" /> Encaixar
          </Button>
        </div>
        <FormField id="editor-superf-cie" label="Superfície">
          <div id="editor-superf-cie" className="grid grid-cols-2 gap-1">
            {PERSPECTIVE_PRESETS.map((preset) => (
              <Button
                key={preset.id}
                variant="outline"
                size="xs"
                onClick={() => setSurfaceType(preset.id)}
                aria-pressed={surfaceType === preset.id}
                title={preset.description}
                className={`px-2 ${surfaceType === preset.id ? "border-primary bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                key={preset.id}
                onClick={() => setSurfaceType(preset.id)}
                title={preset.description}
                className={`px-2 py-1 rounded text-caption transition-[color,background-color,border-color,box-shadow,transform,opacity] ${surfaceType === preset.id ? "bg-primary/20 text-primary border border-primary/40" : "bg-muted text-muted-foreground border border-border hover:border-primary/30"}`}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </FormField>
      </section>

      {/* Position */}
      <section className="p-4 border-b border-border" aria-labelledby="position-section-title">
        <h3
          id="position-section-title"
          className="text-caption text-muted-foreground uppercase tracking-wider mb-3"
        >
          Posição — {currentViewLabel}
        </h3>
        <div className="space-y-3">
          <div>
            <FormField id="editor-escala" label="Escala">
              <span id="editor-escala" className="text-caption text-primary">
                {Math.round(currentPlacement.scale * 100)}%
              </span>
            </FormField>
            <Slider
              aria-labelledby="editor-escala"
              value={[currentPlacement.scale * 100]}
              onValueChange={([v]) => updatePlacement({ scale: v / 100 })}
              min={10}
              max={200}
              step={5}
            />
          </div>
          <div>
            <FormField id="editor-rota-o" label="Rotação">
              <span id="editor-rota-o" className="text-caption text-primary">
                {currentPlacement.rotation}°
              </span>
            </FormField>
            <Slider
              aria-labelledby="editor-rota-o"
              value={[currentPlacement.rotation]}
              onValueChange={([v]) => updatePlacement({ rotation: v })}
              min={-180}
              max={180}
              step={5}
            />
          </div>
        </div>
      </section>

      {/* Per-view approval */}
      <section className="p-4 border-b border-border" aria-labelledby="approval-section-title">
        <h3
          id="approval-section-title"
          className="text-caption text-muted-foreground uppercase tracking-wider mb-3"
        >
          Aprovação por Vista
        </h3>
        <div className="space-y-2">
          {views.map((view) => (
            <Button
              key={s}
              variant="outline"
              onClick={() => setExportScale(s)}
              aria-pressed={exportScale === s}
              className={
                exportScale === s
                  ? "border-primary bg-primary/10 text-primary"
                  : "bg-muted text-muted-foreground"
              }
              key={view.id}
              onClick={() => toggleApproval(view.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border transition-[color,background-color,border-color,box-shadow,transform,opacity] text-xs ${approvedViews.has(view.id) ? "border-success/40 bg-success/10 text-success" : "border-border hover:border-primary/40 text-muted-foreground"}`}
            >
              <span className="flex items-center gap-2">
                <span>{view.icon}</span>
                <span className="font-medium">{view.label}</span>
              </span>
              {approvedViews.has(view.id) ? (
                <Check className="w-4 h-4 text-success" />
              ) : (
                <div className="w-4 h-4 rounded-full border border-muted-foreground/40" />
              )}
            </Button>
          ))}
        </div>
      </section>

      <section className="p-4 mt-auto space-y-4" aria-labelledby="export-section-title">
        <h2
          id="export-section-title"
          className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
        >
          Exportação
        </h2>

        <div className="space-y-3">
          <FormField id="editor-formato" label="Formato">
            <div id="editor-formato" className="grid grid-cols-3 gap-1">
              {(["png", "jpeg", "webp"] as ExportFormat[]).map((fmt) => (
                <Button
                  key={view.id}
                  variant="outline"
                  onClick={() => toggleApproval(view.id)}
                  aria-pressed={approvedViews.has(view.id)}
                  className={`h-auto w-full justify-between gap-2 px-3 py-2 text-xs font-normal ${approvedViews.has(view.id) ? "border-success/40 bg-success/10 text-success" : "border-border text-muted-foreground"}`}
                  key={fmt}
                  onClick={() => setExportFormat(fmt)}
                  className={`px-2 py-1 rounded text-caption uppercase transition-[color,background-color,border-color,box-shadow,transform,opacity] ${exportFormat === fmt ? "bg-primary/20 text-primary border border-primary/40" : "bg-muted text-muted-foreground border border-border hover:border-primary/30"}`}
                >
                  {fmt}
                </Button>
              ))}
            </div>
          </FormField>

          <div>
            <FormField id="editor-qualidade-tamanho" label="Qualidade / Tamanho">
              <span id="editor-qualidade-tamanho" className="text-caption text-primary">
                {exportScale}x ({1200 * exportScale}px)
              </span>
            </FormField>
            <div className="grid grid-cols-3 gap-1">
              {[1, 2, 3].map((s) => (
                <button
                  key={s}
                  onClick={() => setExportScale(s)}
                  className={`py-1 rounded transition-[color,background-color,border-color,box-shadow,transform,opacity] ${exportScale === s ? "bg-primary/20 text-primary border border-primary/40" : "bg-muted text-muted-foreground border border-border"}`}
                >
                  {s}x
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <FormField id="editor-marca-d-gua" label="Marca d'água">
              <Switch
                aria-labelledby="editor-marca-d-gua"
                checked={watermarkConfig.include}
                onCheckedChange={(v) => setWatermarkConfig({ ...watermarkConfig, include: v })}
                aria-label="Incluir marca-d'água"
              />
            </FormField>

            {watermarkConfig.include && (
              <div className="space-y-3 p-2 bg-muted/30 rounded-lg border border-border/50 animate-in fade-in slide-in-from-top-1">
                <div>
                  <span id="editor-opacidade" className="text-caption text-primary">
                    {Math.round(watermarkConfig.opacity * 100)}%
                  </span>
                  <Slider
                    aria-labelledby="editor-opacidade"
                    value={[watermarkConfig.opacity * 100]}
                    onValueChange={([v]) =>
                      setWatermarkConfig({ ...watermarkConfig, opacity: v / 100 })
                    }
                    min={5}
                    max={40}
                    step={5}
                  />
                </div>
                <div>
                  <span id="editor-escala" className="text-caption text-primary">
                    {Math.round(watermarkConfig.scale * 100)}%
                  </span>
                  <Slider
                    aria-labelledby="editor-escala"
                    value={[watermarkConfig.scale * 100]}
                    onValueChange={([v]) =>
                      setWatermarkConfig({ ...watermarkConfig, scale: v / 100 })
                    }
                    min={20}
                    max={150}
                    step={10}
                  />
                </div>
                <FormField id="editor-posi-o" label="Posição">
                  <div id="editor-posi-o" className="grid grid-cols-3 gap-1">
                    {(
                      ["center", "top-left", "top-right", "bottom-left", "bottom-right"] as const
                    ).map((pos) => (
                      <Button
                        key={fmt}
                        variant="outline"
                        size="xs"
                        onClick={() => setExportFormat(fmt)}
                        aria-pressed={exportFormat === fmt}
                        className={`px-2 uppercase ${exportFormat === fmt ? "border-primary bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                        key={pos}
                        onClick={() => setWatermarkConfig({ ...watermarkConfig, position: pos })}
                        className={`h-8 rounded uppercase border transition-[color,background-color,border-color,box-shadow,transform,opacity] ${watermarkConfig.position === pos ? "bg-primary/20 border-primary/40 text-primary" : "bg-card border-border text-muted-foreground"}`}
                      >
                        {pos.replace("-", " ")}
                      </Button>
                    ))}
                  </div>
                </FormField>
              </div>
            )}
          </div>

          {exportFormat !== "png" && (
            <div>
              <FormField id="editor-compress-o" label="Compressão">
                <span id="editor-compress-o" className="text-caption text-primary">
                  {Math.round(exportQuality * 100)}%
                </span>
              </FormField>
              <Slider
                aria-labelledby="editor-compress-o"
                value={[exportQuality * 100]}
                onValueChange={([v]) => setExportQuality(v / 100)}
                min={10}
                max={100}
                step={5}
              />
            </div>
          )}
        </div>

        <div className="space-y-2 pt-2">
          <Button variant="outline" className="w-full gap-2 text-xs" onClick={handleExportPdf}>
            <Printer className="w-4.5 h-4.5" /> PDF de aprovação
          </Button>
          <Button
            variant="outline"
            className="w-full gap-2 text-xs"
            onClick={handleExportPng}
            disabled={isExporting}
          >
            <Download className="w-4.5 h-4.5" /> Exportar {exportFormat.toUpperCase()}
          </Button>
        </div>
      </section>

      <AssetPicker
        open={damPickerOpen}
        onOpenChange={setDamPickerOpen}
        defaultAssetType="logo"
        title="Escolher logo da biblioteca"
        onSelect={async (asset) => {
          setIsLoadingFromDam(true);
          try {
            const file = await downloadAssetAsFile(asset.file_path, asset.name, asset.mime_type);
            handleLogoUpload(file);
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Não foi possível carregar o asset");
          } finally {
            setIsLoadingFromDam(false);
          }
        }}
      />
    </aside>
  );
};

export default EditorRightPanel;
