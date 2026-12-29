import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { useCinemaStore } from "@/hooks/use-cinema-preferences";
import {
  Check,
  Contrast,
  Download,
  Droplets,
  Eye,
  Film,
  Moon,
  Package,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Thermometer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useProducts, getProductImageUrl } from "@/features/mockup";
import {
  GRADING_PRESETS,
  LIGHTING_SETUPS,
  type GradingPreset,
} from "@/features/video/components/CinemaConstants";
import { mensagemErro } from "@/lib/mensagem-erro";
import { useRegistrarSaida } from "@/hooks/use-registrar-saida";
import { PageTitle } from "../../../components/PageHeader";

const VideoCinema = () => {
  const navigate = useNavigate();
  const registrarSaida = useRegistrarSaida();
  const location = useLocation();
  const volta = (location.state as { volta?: string } | null)?.volta;
  const setCinemaPrefs = useCinemaStore((s) => s.setPreferences);
  // Reabrir a tela devolve o que já foi escolhido, em vez de zerar.
  const salvo = useCinemaStore((s) => s.preferences);
  const [selectedPreset, setSelectedPreset] = useState<GradingPreset>(
    GRADING_PRESETS.find((p) => p.id === salvo?.presetId) ?? GRADING_PRESETS[0],
  );
  const [lighting, setLighting] = useState(salvo?.lighting ?? "three-point");
  const [temperature, setTemperature] = useState(
    salvo?.filters.temperature ?? selectedPreset.filters.temperature,
  );
  const [contrast, setContrast] = useState(
    salvo?.filters.contrast ?? selectedPreset.filters.contrast,
  );
  const [saturation, setSaturation] = useState(
    salvo?.filters.saturation ?? selectedPreset.filters.saturation,
  );
  const [brightness, setBrightness] = useState(
    salvo?.filters.brightness ?? selectedPreset.filters.brightness,
  );
  const [vignette, setVignette] = useState(
    salvo?.filters.vignette ?? selectedPreset.filters.vignette,
  );
  const [letterbox, setLetterbox] = useState(salvo?.letterbox ?? true);
  const [grain, setGrain] = useState(salvo?.grain ?? true);
  const [selectedProductIdx, setSelectedProductIdx] = useState(0);

  const { data: productsData } = useProducts({ page: 0, pageSize: 8, onlyWithImages: true });
  const products = productsData?.products || [];
  const selectedProduct = products[selectedProductIdx] || null;

  const applyPreset = (preset: GradingPreset) => {
    setSelectedPreset(preset);
    setTemperature(preset.filters.temperature);
    setContrast(preset.filters.contrast);
    setSaturation(preset.filters.saturation);
    setBrightness(preset.filters.brightness);
    setVignette(preset.filters.vignette);
  };
  const resetAll = () => {
    applyPreset(GRADING_PRESETS[0]);
    setLighting("three-point");
    setLetterbox(true);
    setGrain(true);
  };

  const tempHue = ((temperature - 50) * 0.6).toFixed(1);
  const filterStyle = {
    filter: `contrast(${(contrast / 50).toFixed(2)}) saturate(${(saturation / 50).toFixed(2)}) brightness(${(brightness / 50).toFixed(2)}) hue-rotate(${tempHue}deg)`,
  };
  const vignetteStyle = {
    background: `radial-gradient(ellipse at center, transparent ${100 - vignette}%, rgba(0,0,0,0.7) 100%)`,
  };

  // Exporta o frame atual como PNG aplicando os mesmos filtros do preview.
  const handleExportFrame = async () => {
    if (!selectedProduct) {
      toast.error("Selecione um produto para exportar o frame");
      return;
    }
    try {
      const { loadImageWithFallback } = await import("@/features/mockup/lib/canvas-utils");
      const img = await loadImageWithFallback(getProductImageUrl(selectedProduct));
      const W = 1920;
      const H = 1080;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D indisponível");

      ctx.filter = filterStyle.filter;
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, selectedPreset.colors[2]);
      grad.addColorStop(0.4, selectedPreset.colors[0]);
      grad.addColorStop(0.7, selectedPreset.colors[1]);
      grad.addColorStop(1, selectedPreset.colors[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      const maxW = W * 0.6;
      const maxH = H * 0.7;
      const ratio = Math.min(maxW / img.width, maxH / img.height, 1);
      const dw = img.width * ratio;
      const dh = img.height * ratio;
      ctx.filter = "none";
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);

      // Vinheta
      const vg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) / 2);
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(Math.max(0, Math.min(1, (100 - vignette) / 100)), "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,0.7)");
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      // Letterbox 2.39:1
      if (letterbox) {
        const barH = (H - W / 2.39) / 2;
        if (barH > 0) {
          ctx.fillStyle = "#000";
          ctx.fillRect(0, 0, W, barH);
          ctx.fillRect(0, H - barH, W, barH);
        }
      }

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Falha ao gerar PNG");
      if (!(await registrarSaida({ tipo: "mockup", detalhe: `quadro ${selectedPreset.id}` })))
        return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `cinema-${selectedPreset.id}-${Date.now()}.png`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Frame exportado em PNG");
    } catch (err) {
      toast.error(mensagemErro(err, "exportar o quadro"));
    }
  };

  return (
    <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
      <div className="h-12 bg-card border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <Film className="w-4 h-4 text-primary" />
          <PageTitle>Cinema Mode</PageTitle>
          <span className="text-muted-foreground bg-muted lg:px-2 lg:.5 leading-[14px] lg:leading-4 rounded border border-border">
            Correção de cor e iluminação
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={resetAll}>
            <RotateCcw className="w-4 h-4 shrink-0" /> Restaurar ajustes
          </Button>
          <Button variant="outline" size="sm" className="text-xs gap-2" onClick={handleExportFrame}>
            <Download className="w-4.5 h-4.5" /> Exportar
          </Button>
          <Button
            size="sm"
            className="text-xs gap-2"
            onClick={() => {
              const ls = LIGHTING_SETUPS.find((l) => l.id === lighting);
              setCinemaPrefs({
                presetId: selectedPreset.id,
                presetLabel: selectedPreset.label,
                lighting,
                lightingLabel: ls?.label || lighting,
                lightingNome: ls?.nome,
                letterbox,
                grain,
                filters: { temperature, contrast, saturation, brightness, vignette },
              });
              // Volta ao mesmo passo e produto de onde veio o Editar.
              navigate(`/video/new${volta ?? ""}`);
            }}
          >
            <Sparkles className="w-4.5 h-4.5" /> Aplicar ao Vídeo
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        {/* Preview */}
        <div className="flex-none min-h-[240px] bg-black flex items-center justify-center relative overflow-hidden isolate md:flex-1">
          <div className="relative w-full max-w-[calc((100dvh-14rem)*1.778)] aspect-video mx-auto">
            <div className="absolute inset-0 rounded-sm overflow-hidden" style={filterStyle}>
              <div
                className="w-full h-full relative"
                style={{
                  background: `linear-gradient(135deg, ${selectedPreset.colors[2]} 0%, ${selectedPreset.colors[0]} 40%, ${selectedPreset.colors[1]} 70%, ${selectedPreset.colors[2]} 100%)`,
                }}
              >
                {selectedProduct ? (
                  <div className="absolute inset-0 flex items-center justify-center z-base">
                    <motion.img
                      key={`${selectedProduct.id}-${selectedPreset.id}`}
                      src={getProductImageUrl(selectedProduct)}
                      alt={selectedProduct.name}
                      className="max-w-[60%] max-h-[70%] object-contain drop-shadow-elevated"
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.6 }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = "/placeholder.svg";
                      }}
                    />
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center z-base">
                      <motion.div
                        key={selectedPreset.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5 }}
                      >
                        <Film className="w-16 h-16 text-white/40 mx-auto mb-4" />
                        <p className="text-section font-semibold text-white/90 mb-1">
                          {selectedPreset.label}
                        </p>
                        <p className="text-sm text-white/50 ">Preview cinematográfico</p>
                      </motion.div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="absolute inset-0 pointer-events-none z-base" style={vignetteStyle} />
            {grain && (
              <div
                className="absolute inset-0 pointer-events-none z-base opacity-[0.08] mix-blend-overlay"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
                }}
              />
            )}
            {letterbox && (
              <>
                <div className="absolute top-0 left-0 right-0 h-[12.8%] bg-black pointer-events-none z-base" />
                <div className="absolute bottom-0 left-0 right-0 h-[12.8%] bg-black pointer-events-none z-base" />
              </>
            )}
            <div className="absolute bottom-4 left-4 z-sticky flex items-center gap-3">
              {selectedProduct && (
                <span className="rounded bg-black/70 px-2 py-1 text-xs text-white">
                  {selectedProduct.name}
                </span>
              )}
            </div>
          </div>
          {products.length > 0 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-floating flex items-center gap-2 bg-black/60 backdrop-blur-sm px-3 py-2 rounded-xl">
              <Package className="w-4 h-4 text-white/50 shrink-0" />
              {products.slice(0, 6).map((p, i) => (
                <button
                  key={p.id}
                  onClick={() => setSelectedProductIdx(i)}
                  aria-pressed={selectedProductIdx === i}
                  className={`w-10 h-10 rounded-lg border overflow-hidden transition-[color,background-color,border-color,box-shadow,transform,opacity] ${selectedProductIdx === i ? "border-primary scale-110" : "border-white/20 hover:border-white/50"}`}
                >
                  <img
                    src={getProductImageUrl(p)}
                    alt={p.name}
                    className="w-full h-full object-contain bg-white/10 p-0.5"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/placeholder.svg";
                    }}
                  />
                  {selectedProductIdx === i && (
                    <Check className="w-3 h-3 text-primary" aria-hidden="true" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Panel */}
        <div className="w-full border-t border-border overflow-y-auto shrink-0 bg-card md:w-[340px] md:border-l md:border-t-0">
          <div className="p-4 space-y-6">
            <section>
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4.5 h-4.5 text-primary" />
                <h2 className="text-caption text-muted-foreground uppercase tracking-wider">
                  Correção de cor
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {GRADING_PRESETS.map((preset) => (
                  <Button
                    variant="outline"
                    aria-pressed={selectedPreset.id === preset.id}
                    key={preset.id}
                    onClick={() => applyPreset(preset)}
                    className={`p-3 rounded-xl border-2 text-left transition-[color,background-color,border-color,box-shadow,transform,opacity] ${selectedPreset.id === preset.id ? "border-primary bg-primary/10 " : "border-border hover:border-primary/40"}`}
                  >
                    <div className="flex gap-1 mb-2">
                      {preset.colors.map((c, i) => (
                        <div
                          key={i}
                          className="w-4 h-4 rounded-full border border-border/30"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-semibold text-foreground block">
                      {preset.label}
                    </span>
                    <span className="text-caption text-muted-foreground leading-tight block mt-0.5">
                      {preset.desc}
                    </span>
                  </Button>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <SlidersHorizontal className="w-4.5 h-4.5 text-primary" />
                <h2 className="text-caption text-muted-foreground uppercase tracking-wider">
                  Ajustes Manuais
                </h2>
              </div>
              <div className="space-y-4">
                {[
                  {
                    icon: Thermometer,
                    label: "Temperatura",
                    value: temperature,
                    onChange: setTemperature,
                    leftLabel: "Frio",
                    rightLabel: "Quente",
                  },
                  {
                    icon: Contrast,
                    label: "Contraste",
                    value: contrast,
                    onChange: setContrast,
                    leftLabel: "Baixo",
                    rightLabel: "Alto",
                  },
                  {
                    icon: Droplets,
                    label: "Saturação",
                    value: saturation,
                    onChange: setSaturation,
                    leftLabel: "P&B",
                    rightLabel: "Vívido",
                  },
                  {
                    icon: Sun,
                    label: "Brilho",
                    value: brightness,
                    onChange: setBrightness,
                    leftLabel: "Escuro",
                    rightLabel: "Claro",
                  },
                  {
                    icon: Moon,
                    label: "Vinheta",
                    value: vignette,
                    onChange: setVignette,
                    leftLabel: "Nenhuma",
                    rightLabel: "Intensa",
                  },
                ].map((ctrl) => (
                  <div key={ctrl.label}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <ctrl.icon className="w-4 h-4 text-muted-foreground" />
                        <span className="text-caption text-foreground">{ctrl.label}</span>
                      </div>
                      <span className="text-caption text-primary">{ctrl.value}</span>
                    </div>
                    <Slider
                      aria-label={ctrl.label}
                      value={[ctrl.value]}
                      onValueChange={(v) => ctrl.onChange(v[0])}
                      min={0}
                      max={100}
                      step={1}
                      className="w-full"
                    />
                    <div className="flex justify-between mt-0.5">
                      <span className="text-caption text-muted-foreground">{ctrl.leftLabel}</span>
                      <span className="text-caption text-muted-foreground">{ctrl.rightLabel}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Sun className="w-4.5 h-4.5 text-primary" />
                <h2 className="text-caption text-muted-foreground uppercase tracking-wider">
                  Iluminação
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {LIGHTING_SETUPS.map((setup) => (
                  <button
                    key={setup.id}
                    onClick={() => setLighting(setup.id)}
                    aria-pressed={lighting === setup.id}
                    className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-[color,background-color,border-color,box-shadow,transform,opacity] ${lighting === setup.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                  >
                    <div className="min-w-0">
                      <span className="text-caption font-semibold text-foreground line-clamp-2">
                        {setup.nome ?? setup.label}
                      </span>
                      <span
                        className="text-caption text-muted-foreground block line-clamp-2"
                        title={setup.desc}
                      >
                        {setup.desc}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <div className="flex items-center gap-2 mb-3">
                <Eye className="w-4.5 h-4.5 text-primary" />
                <h2 className="text-caption text-muted-foreground uppercase tracking-wider">
                  Efeitos
                </h2>
              </div>
              <div className="space-y-2">
                <label className="flex items-center justify-between p-2 rounded-lg border border-border cursor-pointer hover:border-primary/40 transition-colors">
                  <div>
                    <span className="text-xs font-semibold text-foreground">
                      Letterbox (2.39:1)
                    </span>
                    <span className="text-caption text-muted-foreground block">
                      Barras cinematográficas
                    </span>
                  </div>
                  <Switch
                    checked={letterbox}
                    onCheckedChange={setLetterbox}
                    aria-label="Letterbox 2.39:1"
                  />
                </label>
                <label className="flex items-center justify-between p-2 rounded-lg border border-border cursor-pointer hover:border-primary/40 transition-colors">
                  <div>
                    <span className="text-xs font-semibold text-foreground">Granulado</span>
                    <span className="text-caption text-muted-foreground block">
                      Textura analógica sutil
                    </span>
                  </div>
                  <Switch checked={grain} onCheckedChange={setGrain} aria-label="Granulado" />
                </label>
              </div>
            </section>
            <p className="text-caption leading-[18px] text-muted-foreground text-center pb-4">
              Aplique este preset ao gerar seu vídeo no Video Studio
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoCinema;
