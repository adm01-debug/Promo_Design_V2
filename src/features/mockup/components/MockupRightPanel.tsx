import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Upload,
  Eye,
  EyeOff,
  Trash2,
  Sparkles,
  ImageOff,
  Wand2,
  Maximize,
  FileText,
  Download,
  Layers,
  Library,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { FormField } from "@/components/FormField";
import { PERSPECTIVE_PRESETS } from "@/features/mockup";
import type {
  DbProduct,
  DbPrintAreaTechnique,
  DbProductVariant,
  SurfaceType,
} from "@/features/mockup";
import type { Placement, BlendMode, ExportFormat } from "@/features/mockup/hooks/use-mockup-editor";
import { BLEND_MODES } from "@/features/mockup/hooks/use-mockup-editor";
import { AssetPicker, downloadAssetAsFile } from "@/features/dam";
import { toast } from "sonner";
import { Spinner } from "@/components/ui/spinner";

interface MockupRightPanelProps {
  selectedProduct: DbProduct;
  selectedProductImage: string | null;
  selectedArea: DbPrintAreaTechnique;
  colorVariants: DbProductVariant[];
  selectedVariant: DbProductVariant | null;
  setSelectedVariant: (v: DbProductVariant | null) => void;
  logoFile: File | null;
  logoPreview: string | null;
  logoColors: string[];
  showLogo: boolean;
  setShowLogo: React.Dispatch<React.SetStateAction<boolean>>;
  clearLogo: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleLogoUpload: (file: File) => void;
  isRemovingBg: boolean;
  handleRemoveBg: () => void;
  isSuggestingPlacement: boolean;
  handleSuggestPlacement: () => void;
  aiReasoning: string | null;
  suggestedPlacement: { placement: Placement; reasoning: string } | null;
  applySuggestedPlacement: () => void;
  cancelAIRequest: () => void;
  blendMode: BlendMode;
  setBlendMode: (bm: BlendMode) => void;
  logoOpacity: number;
  setLogoOpacity: (v: number) => void;
  shadowEnabled: boolean;
  setShadowEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  shadowIntensity: number;
  setShadowIntensity: (v: number) => void;
  autoFitLogo: (dataUrl: string) => void;
  surfaceType: SurfaceType;
  setSurfaceType: (s: SurfaceType) => void;
  isWarping: boolean;
  warpedLogoUrl: string | null;
  placement: Placement;
  setPlacement: React.Dispatch<React.SetStateAction<Placement>>;
  exportFormat: ExportFormat;
  setExportFormat: (f: ExportFormat) => void;
  handleExportPdf: () => void;
  handleExportPng: () => void;
  isExporting: boolean;
}

const MockupRightPanel = (props: MockupRightPanelProps) => {
  const navigate = useNavigate();
  const [damPickerOpen, setDamPickerOpen] = useState(false);
  const [isLoadingFromDam, setIsLoadingFromDam] = useState(false);
  const {
    selectedProduct,
    selectedProductImage,
    selectedArea,
    colorVariants,
    selectedVariant,
    setSelectedVariant,
    logoFile,
    logoPreview,
    logoColors,
    showLogo,
    setShowLogo,
    clearLogo,
    fileInputRef,
    handleLogoUpload,
    isRemovingBg,
    handleRemoveBg,
    isSuggestingPlacement,
    handleSuggestPlacement,
    aiReasoning,
    suggestedPlacement,
    applySuggestedPlacement,
    cancelAIRequest,
    blendMode,
    setBlendMode,
    logoOpacity,
    setLogoOpacity,
    shadowEnabled,
    setShadowEnabled,
    shadowIntensity,
    setShadowIntensity,
    autoFitLogo,
    surfaceType,
    setSurfaceType,
    isWarping,
    warpedLogoUrl,
    placement,
    setPlacement,
    exportFormat,
    setExportFormat,
    handleExportPdf,
    handleExportPng,
    isExporting,
  } = props;

  return (
    <div className="w-64 bg-card border-l border-border flex flex-col overflow-y-auto">
      {/* Product info */}
      <div className="p-4 border-b border-border">
        <h3 className="text-caption text-muted-foreground uppercase tracking-wider mb-2">
          Produto
        </h3>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-lg bg-muted border border-border flex items-center justify-center p-1 shrink-0">
            {selectedProductImage && (
              <img src={selectedProductImage} alt="" className="w-full h-full object-contain" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">{selectedProduct.name}</p>
            <p className="text-caption text-muted-foreground">{selectedProduct.sku}</p>
          </div>
        </div>
        {selectedProduct.engraving_type && (
          <span className="inline-block text-primary mt-2 bg-primary/10 px-2 .5 rounded">
            {selectedProduct.engraving_type}
          </span>
        )}
        {colorVariants.length > 0 && (
          <FormField id="mockup-cor" label="Cor">
            <div id="mockup-cor" className="flex gap-2 mt-2 flex-wrap">
              {colorVariants.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setSelectedVariant(selectedVariant?.id === v.id ? null : v)}
                  className={`w-6 h-6 rounded-full border-2 transition-[color,background-color,border-color,box-shadow,transform,opacity] ${selectedVariant?.id === v.id ? "border-primary scale-110 ring-2 ring-primary/20" : "border-border hover:border-primary/40"}`}
                  style={{ backgroundColor: v.color_hex || "#ccc" }}
                  title={v.color_name || v.name}
                />
              ))}
            </div>
          </FormField>
        )}
      </div>

      {/* Logo */}
      <div className="p-4 border-b border-border">
        <h3 className="text-caption text-muted-foreground uppercase tracking-wider mb-2">Logo</h3>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && handleLogoUpload(e.target.files[0])}
        />
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4.5 h-4.5 " /> Upload
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-xs"
            onClick={() => setDamPickerOpen(true)}
            disabled={isLoadingFromDam}
          >
            <Library className="w-4.5 h-4.5 " />
            {isLoadingFromDam ? "Carregando..." : "DAM"}
          </Button>
        </div>
        {isLoadingFromDam ? (
          <p className="text-caption text-primary mt-2 flex items-center gap-1">
            <Spinner size="sm" /> Baixando logo do DAM…
          </p>
        ) : (
          logoFile && (
            <p className="text-caption text-muted-foreground break-words mt-2">{logoFile.name}</p>
          )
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
              className="text-destructive hover:bg-destructive/10 hover:text-destructive gap-1 flex-1"
              onClick={() => {
                clearLogo();
                if (fileInputRef.current) fileInputRef.current.value = "";
              }}
              aria-label="Remover logo"
              title="Remover logo e voltar ao estado vazio"
            >
              <Trash2 className="w-4 h-4 shrink-0" /> Remover
            </Button>
          </div>
        )}
        {logoColors.length > 0 && (
          <FormField id="mockup-cores-detectadas" label="Cores Detectadas">
            <div id="mockup-cores-detectadas" className="flex gap-1 mt-2 flex-wrap">
              {logoColors.slice(0, 6).map((color, i) => (
                <div
                  key={i}
                  className="w-5 h-5 rounded border border-border"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
              <span className="text-caption text-muted-foreground self-center ml-1">
                {logoColors.length} cores
              </span>
            </div>
          </FormField>
        )}
        {logoPreview && (
          <div className="mt-3 space-y-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs gap-2 border-primary/30 hover:bg-primary/10"
              disabled={isRemovingBg}
              onClick={handleRemoveBg}
            >
              <ImageOff className="w-4 h-4 shrink-0" />{" "}
              {isRemovingBg ? "Removendo fundo..." : "Remover Fundo"}
            </Button>
          </div>
        )}
      </div>

      {/* AI Placement */}
      <div className="p-4 border-b border-border">
        <div className="flex flex-wrap items-center justify-between gap-1 mb-2">
          <h3 className="text-caption text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Wand2 className="w-4 h-4 text-primary" /> IA Posicionamento
          </h3>
          {!suggestedPlacement ? (
            <Button
              variant="outline"
              size="xs"
              className="gap-2 border-primary/30 hover:bg-primary/10"
              disabled={isSuggestingPlacement}
              onClick={handleSuggestPlacement}
            >
              <Sparkles className="w-4 h-4 shrink-0" />{" "}
              {isSuggestingPlacement ? "Analisando..." : "Sugerir"}
            </Button>
          ) : (
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="xs"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => cancelAIRequest()}
              >
                Cancelar
              </Button>
              <Button
                variant="default"
                size="xs"
                className="bg-primary text-primary-foreground"
                onClick={applySuggestedPlacement}
              >
                Aplicar
              </Button>
            </div>
          )}
        </div>
        {isSuggestingPlacement && (
          <div className="flex items-center gap-2 text-caption text-primary animate-pulse mb-2">
            <Spinner size="sm" />
            <span>IA está analisando o produto e a logo...</span>
          </div>
        )}
        {aiReasoning && (
          <p className="text-caption text-muted-foreground bg-primary/5 border border-primary/10 rounded p-2 mt-2 leading-relaxed">
            💡 {aiReasoning}
          </p>
        )}
        {suggestedPlacement && !isSuggestingPlacement && (
          <div className="mt-2 p-2 rounded bg-primary/10 border border-primary/20">
            <p className="text-caption font-semibold text-primary mb-1">Sugestão pronta!</p>
            <p className="text-caption text-muted-foreground leading-tight">
              {suggestedPlacement.reasoning}
            </p>
          </div>
        )}
      </div>

      {/* Appearance */}
      <div className="p-4 border-b border-border">
        <h3 className="text-caption text-muted-foreground uppercase tracking-wider mb-3">
          Aparência
        </h3>
        <div className="space-y-3">
          <FormField id="mockup-blend-mode" label="Blend Mode">
            <div id="mockup-blend-mode" className="grid grid-cols-2 gap-1">
              {BLEND_MODES.map((bm) => (
                <Button
                  key={bm.id}
                  variant="outline"
                  size="xs"
                  onClick={() => setBlendMode(bm.id)}
                  aria-pressed={blendMode === bm.id}
                  className={`px-2 ${blendMode === bm.id ? "border-primary bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                  key={bm.id}
                  onClick={() => setBlendMode(bm.id)}
                  className={`px-2 py-1 rounded text-caption transition-[color,background-color,border-color,box-shadow,transform,opacity] ${blendMode === bm.id ? "bg-primary/20 text-primary border border-primary/40" : "bg-muted text-muted-foreground border border-border hover:border-primary/30"}`}
                >
                  {bm.label}
                </Button>
              ))}
            </div>
          </FormField>
          <div>
            <FormField id="mockup-opacidade" label="Opacidade">
              <span id="mockup-opacidade" className="text-caption text-primary">
                {logoOpacity}%
              </span>
            </FormField>
            <Slider
              aria-labelledby="mockup-opacidade"
              value={[logoOpacity]}
              onValueChange={([v]) => setLogoOpacity(v)}
              min={10}
              max={100}
              step={5}
            />
          </div>
          <div>
            <FormField id="mockup-sombra" label="Sombra">
              <Switch
                aria-labelledby="mockup-sombra"
                checked={shadowEnabled}
                onCheckedChange={setShadowEnabled}
                aria-label="Sombra"
              />
            </FormField>
            {shadowEnabled && (
              <div className="mt-2">
                <FormField id="mockup-intensidade" label="Intensidade">
                  <span id="mockup-intensidade" className="text-caption text-primary">
                    {shadowIntensity}%
                  </span>
                </FormField>
                <Slider
                  aria-labelledby="mockup-intensidade"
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
      </div>

      {/* Auto-Fit & Surface */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-caption text-muted-foreground uppercase tracking-wider">Auto-Fit</h3>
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
        <FormField id="mockup-superf-cie" label="Superfície">
          <div id="mockup-superf-cie" className="grid grid-cols-2 gap-1">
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
          {surfaceType !== "flat" && (
            <div className="mt-2 flex items-center gap-2">
              <div
                className={`w-1.5 h-1.5 rounded-full ${isWarping ? "bg-warning animate-pulse" : warpedLogoUrl ? "bg-success" : "bg-muted-foreground"}`}
              />
              <span className="text-caption text-muted-foreground">
                {isWarping
                  ? "Aplicando mesh warp..."
                  : warpedLogoUrl
                    ? "Mesh warp ativo"
                    : "Upload logo para ativar warp"}
              </span>
            </div>
          )}
        </FormField>
      </div>

      {/* Position */}
      <div className="p-4 border-b border-border">
        <h3 className="text-caption text-muted-foreground uppercase tracking-wider mb-3">
          Posição
        </h3>
        <div className="space-y-3">
          <div>
            <FormField id="mockup-escala" label="Escala">
              <span id="mockup-escala" className="text-caption text-primary">
                {Math.round(placement.scale * 100)}%
              </span>
            </FormField>
            <Slider
              aria-labelledby="mockup-escala"
              value={[placement.scale * 100]}
              onValueChange={([v]) => setPlacement((p) => ({ ...p, scale: v / 100 }))}
              min={10}
              max={200}
              step={5}
            />
          </div>
          <div>
            <FormField id="mockup-rota-o" label="Rotação">
              <span id="mockup-rota-o" className="text-caption text-primary">
                {placement.rotation}°
              </span>
            </FormField>
            <Slider
              aria-labelledby="mockup-rota-o"
              value={[placement.rotation]}
              onValueChange={([v]) => setPlacement((p) => ({ ...p, rotation: v }))}
              min={-180}
              max={180}
              step={5}
            />
          </div>
        </div>
      </div>

      {/* Area info */}
      <div className="p-4 border-b border-border">
        <h3 className="text-caption text-muted-foreground uppercase tracking-wider mb-2">
          Área de Gravação
        </h3>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="bg-muted rounded-md p-2">
            <span className="text-muted-foreground block text-caption">Largura</span>
            <span className="text-foreground ">{selectedArea.max_width}cm</span>
          </div>
          <div className="bg-muted rounded-md p-2">
            <span className="text-muted-foreground block text-caption">Altura</span>
            <span className="text-foreground ">{selectedArea.max_height}cm</span>
          </div>
        </div>
        <div className="mt-2 bg-muted rounded-md p-2 text-xs">
          <span className="text-muted-foreground block text-caption">Formato</span>
          <span className="text-foreground ">
            {selectedArea.shape} {selectedArea.is_curved ? "(curvo)" : ""}
          </span>
        </div>
      </div>

      {/* Shortcuts */}
      <div className="p-4 border-b border-border">
        <h3 className="text-caption text-muted-foreground uppercase tracking-wider mb-2">
          Atalhos
        </h3>
        <div className="space-y-1 text-caption text-muted-foreground">
          <div className="flex justify-between">
            <span>Undo / Redo</span>
            <span className="font-mono">⌘Z / ⌘Y</span>
          </div>
          <div className="flex justify-between">
            <span>Grid</span>
            <span className="font-mono">G</span>
          </div>
          <div className="flex justify-between">
            <span>Réguas</span>
            <span className="font-mono">R</span>
          </div>
          <div className="flex justify-between">
            <span>Zoom</span>
            <span className="font-mono">+ / -</span>
          </div>
          <div className="flex justify-between">
            <span>Excluir logo</span>
            <span className="font-mono">Del</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 mt-auto space-y-2">
        <Button
          className="w-full gap-2 text-xs"
          onClick={() => {
            const params = new URLSearchParams({
              product: selectedProduct.name,
              sku: selectedProduct.sku,
              material: selectedProduct.materials?.join(", ") || "",
              productColors: selectedProduct.colors?.join(", ") || "",
              technique: selectedProduct.engraving_type || "",
              area: selectedArea.location_name,
              aw: String(selectedArea.max_width),
              ah: String(selectedArea.max_height),
              shape: selectedArea.shape || "",
              artColors: logoColors.join(", "),
            });
            navigate(`/mockup/service-order?${params.toString()}`);
          }}
        >
          <FileText className="w-4.5 h-4.5" /> Gerar Ordem de Serviço
        </Button>
        <Button
          variant="secondary"
          className="w-full gap-2 text-xs"
          onClick={() => {
            const params = new URLSearchParams({
              product: selectedProduct.name,
              sku: selectedProduct.sku,
              image: selectedProductImage || "",
              area: selectedArea.location_name,
              aw: String(selectedArea.max_width),
              ah: String(selectedArea.max_height),
              technique: selectedProduct.engraving_type || "",
            });
            navigate(`/mockup/editor?${params.toString()}`);
          }}
        >
          <Layers className="w-4.5 h-4.5" /> Editor Multivistas
        </Button>
        <FormField id="mockup-formato" label="Formato">
          <div id="mockup-formato" className="grid grid-cols-3 gap-1">
            {(["png", "jpeg", "webp"] as ExportFormat[]).map((fmt) => (
              <Button
                key={fmt}
                variant="outline"
                size="xs"
                onClick={() => setExportFormat(fmt)}
                aria-pressed={exportFormat === fmt}
                className={`px-2 uppercase ${exportFormat === fmt ? "border-primary bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}
                key={fmt}
                onClick={() => setExportFormat(fmt)}
                className={`px-2 py-1 rounded text-caption uppercase transition-[color,background-color,border-color,box-shadow,transform,opacity] ${exportFormat === fmt ? "bg-primary/20 text-primary border border-primary/40" : "bg-muted text-muted-foreground border border-border hover:border-primary/30"}`}
              >
                {fmt}
              </Button>
            ))}
          </div>
        </FormField>
        <Button className="w-full gap-2 text-xs" onClick={handleExportPdf}>
          <FileText className="w-4.5 h-4.5" /> Layout Aprovação (PDF)
        </Button>
        <Button
          variant="outline"
          className="w-full gap-2 text-xs"
          onClick={handleExportPng}
          disabled={isExporting}
        >
          <Download className="w-4.5 h-4.5" /> {exportFormat.toUpperCase()} Alta Resolução
        </Button>
      </div>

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
            toast.error(err instanceof Error ? err.message : "Não foi possível carregar o logo.");
          } finally {
            setIsLoadingFromDam(false);
          }
        }}
      />
    </div>
  );
};

export default MockupRightPanel;
