import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Video,
  Package,
  Sparkles,
  Play,
  Clock,
  ChevronLeft,
  ChevronRight,
  Film,
  X,
  Palette,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { useProducts, getProductImageUrl } from "@/features/mockup";
import type { DbProduct } from "@/features/mockup";
import VideoPreviewAnimation from "@/features/video/components/VideoPreviewAnimation";
import {
  LABEL_MAX_LENGTH,
  clearSelectedCharacter,
  readSelectedCharacter,
} from "@/features/video/lib/selected-character";
import {
  useMoodboardStore,
  TONE_LABELS,
  PALETTE_LABELS,
  TONE_TO_STYLE,
} from "@/hooks/use-moodboard-preferences";
import { useCinemaStore } from "@/hooks/use-cinema-preferences";
import {
  ASPECT_RATIOS,
  VIDEO_STYLES,
  TEMPLATES,
  ASPECT_PREVIEW,
  type AspectRatio,
  type VideoStyle,
  type CreationMode,
} from "@/features/video/components/VideoNewConstants";
import MotionPresetPicker from "@/features/video/components/MotionPresetPicker";
import GeneratedPromptPanel from "@/features/video/components/GeneratedPromptPanel";
import FrameAnchorsPicker, {
  isValidFrameUrl,
} from "@/features/video/components/FrameAnchorsPicker";
import { buildVideoPrompt } from "@/features/video/lib/build-video-prompt";
import { useVideoGeneration } from "@/features/video/hooks/use-video-generation";
import { useProduct } from "@/features/mockup";
import { useOrganizations } from "@/hooks/use-organization";
import {
  parseRemixState,
  parseRemixFromSearch,
  getInspirationRecipe,
} from "@/features/video/lib/inspiration-recipes";
import { logRemixApplied } from "@/features/video/lib/remix-telemetry";
import { SearchField } from "@/components/SearchField";
import { Spinner } from "@/components/ui/spinner";
import { useSearchParams } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { PageTitle } from "../../../components/PageHeader";
import { useUrlFilters } from "@/hooks/use-url-filters";

const CHARACTER_DESCRIPTIONS: Record<string, string> = {
  "👩‍💼": "a professional female brand ambassador presenting the product",
  "🧑": "a young adult brand ambassador presenting the product",
  "🧔": "a bearded male brand ambassador presenting the product",
  "👩‍🎨": "a creative female artist presenting the product",
  "👮": "a uniformed officer presenting the product",
  "🧑‍💻": "a tech professional presenting the product",
  "👩‍🔬": "a female scientist presenting the product",
  "👤": "a neutral silhouette presenting the product",
};

/** Soul ID: rótulo estável por avatar, garante consistência entre gerações. */
const CHARACTER_SOUL_LABELS: Record<string, string> = {
  "👩‍💼": "Executive Ambassador",
  "🧑": "Young Ambassador",
  "🧔": "Bearded Ambassador",
  "👩‍🎨": "Creative Artist",
  "👮": "Uniformed Officer",
  "🧑‍💻": "Tech Professional",
  "👩‍🔬": "Lab Scientist",
  "👤": "Neutral Silhouette",
};

const JOB_STATUS_LABELS: Record<string, string> = {
  queued: "Na fila",
  generating: "Gerando…",
  ready: "Pronto",
  failed: "Falhou",
  cancelled: "Cancelado",
};

type Passo = "product" | "config" | "preview";

const PASSOS: Passo[] = ["product", "config", "preview"];

const DRAFT_KEY = "video-new-draft";

interface Draft {
  aspectRatio: AspectRatio;
  videoStyle: VideoStyle;
  selectedTemplate: string;
  creationMode: CreationMode;
  aiPrompt: string;
  duration: 5 | 10;
  selectedCharacter: string;
  motionPresetIds: string[];
  promptOverride: string | null;
  startFrameUrl: string;
  endFrameUrl: string;
}

/** Rascunho da tela: sobrevive a recarregar e a voltar de Cinema/Moodboard. */
function lerDraft(): Partial<Draft> {
  try {
    const bruto = sessionStorage.getItem(DRAFT_KEY);
    return bruto ? (JSON.parse(bruto) as Partial<Draft>) : {};
  } catch {
    return {};
  }
}

const FILTRO_DE_BUSCA_VIDEONEW = { q: "" };

const VideoNew = () => {
  const { currentOrgId } = useOrganizations();
  const location = useLocation();
  const navigate = useNavigate();
  /**
   * Remix vindo do Feed de Inspiração. `location.state` é controlado pelo
   * usuário (history API), por isso passa por validação estrita: só o id da
   * receita é aceito e todos os valores vêm do catálogo canônico.
   * Fallback para a query string (`?recipe=`) mantém o deep link funcional
   * após reload, em nova aba ou quando o link é compartilhado.
   */
  const remixFromState = useMemo(() => parseRemixState(location.state), [location.state]);
  const remixFromSearch = useMemo(() => parseRemixFromSearch(location.search), [location.search]);
  const remix = remixFromState ?? remixFromSearch;
  const remixRecipe = remix ? getInspirationRecipe(remix.remixRecipeId) : undefined;
  /** Origem `deep_link`: chegada via URL compartilhada, sem state do feed. */
  const isDeepLink = !remixFromState && !!remixFromSearch;

  const { job, isEnqueuing, isPolling, enqueue, cancel } = useVideoGeneration();
  const moodboard = useMoodboardStore((s) => s.preferences);
  const clearMoodboard = useMoodboardStore((s) => s.clearPreferences);
  const cinema = useCinemaStore((s) => s.preferences);
  const clearCinema = useCinemaStore((s) => s.clearPreferences);

  const [filtros, mudarFiltros] = useUrlFilters(FILTRO_DE_BUSCA_VIDEONEW);
  const search = filtros.q;
  const setSearch = (v: string) => mudarFiltros({ q: v });
  const [page, setPage] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<DbProduct | null>(null);
  /** O que já foi preenchido fica guardado ao recarregar ou sair e voltar. */
  const draft = useMemo(() => lerDraft(), []);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>(
    () => remix?.aspectRatio ?? draft.aspectRatio ?? "9:16",
  );
  const [videoStyle, setVideoStyle] = useState<VideoStyle>(
    () =>
      remix?.videoStyle ??
      (moodboard?.tone
        ? ((TONE_TO_STYLE[moodboard.tone] || "premium") as VideoStyle)
        : (draft.videoStyle ?? "premium")),
  );
  const [selectedTemplate, setSelectedTemplate] = useState<string>(
    () => remix?.templateId ?? draft.selectedTemplate ?? "reveal",
  );
  const [creationMode, setCreationMode] = useState<CreationMode>(
    () => draft.creationMode ?? "template",
  );
  const [aiPrompt, setAiPrompt] = useState(() => {
    const recipeText = remix?.extraInstructions;
    // Receita do Moodboard não pode ser sobrescrita por um rascunho antigo.
    if (recipeText) return recipeText;
    return draft.aiPrompt ?? "";
  });
  const [duration, setDuration] = useState<5 | 10>(
    () => remix?.durationSeconds ?? draft.duration ?? 5,
  );
  // Handoff do Character Studio: perfil completo (nome, traits, figurinos), não só o emoji.
  const studioCharacter = useMemo(() => readSelectedCharacter(), []);
  const [characterId, setCharacterId] = useState<string | null>(() => studioCharacter?.id ?? null);
  const [selectedCharacter, setSelectedCharacter] = useState<string>(() => {
    return studioCharacter?.avatar || draft.selectedCharacter || "👩‍💼";
  });
  const [motionPresetIds, setMotionPresetIds] = useState<string[]>(
    () => remix?.motionPresetIds ?? draft.motionPresetIds ?? [],
  );
  const [promptOverride, setPromptOverride] = useState<string | null>(
    () => draft.promptOverride ?? null,
  );
  const [startFrameUrl, setStartFrameUrl] = useState(() => draft.startFrameUrl ?? "");
  const [endFrameUrl, setEndFrameUrl] = useState(() => draft.endFrameUrl ?? "");

  // O passo vive no endereço: recarregar e o voltar do navegador respeitam a ordem.
  const [searchParams, setSearchParams] = useSearchParams();
  const produtoDaUrl = searchParams.get("produto");
  const passoDaUrl = searchParams.get("step") as Passo | null;
  const step: Passo =
    produtoDaUrl && passoDaUrl && PASSOS.includes(passoDaUrl) ? passoDaUrl : "product";
  const setStep = useCallback(
    (passo: Passo) => {
      setSearchParams(
        (atual) => {
          const proximo = new URLSearchParams(atual);
          proximo.set("step", passo);
          return proximo;
        },
        { state: location.state },
      );
    },
    [setSearchParams, location.state],
  );

  useEffect(() => {
    // Clear selection after consumption to avoid sticky states between sessions
    return () => clearSelectedCharacter();
  }, []);

  // Produto vindo do endereço: recarregar mantém a escolha e dá para compartilhar o link.
  const {
    data: produtoBuscado,
    isLoading: produtoBuscando,
    isError: produtoErro,
  } = useProduct(selectedProduct ? null : produtoDaUrl);

  useEffect(() => {
    if (!produtoDaUrl || selectedProduct) return;
    if (produtoBuscado) {
      setSelectedProduct(produtoBuscado);
      return;
    }
    if (produtoErro) {
      setSearchParams(
        (atual) => {
          const proximo = new URLSearchParams(atual);
          proximo.delete("produto");
          proximo.delete("step");
          return proximo;
        },
        { state: location.state },
      );
    }
  }, [produtoDaUrl, produtoBuscado, produtoErro, selectedProduct, setSearchParams, location.state]);

  // Guarda o preenchimento: recarregar ou voltar de Cinema/Moodboard não apaga nada.
  useEffect(() => {
    const guardado: Draft = {
      aspectRatio,
      videoStyle,
      selectedTemplate,
      creationMode,
      aiPrompt,
      duration,
      selectedCharacter,
      motionPresetIds,
      promptOverride,
      startFrameUrl,
      endFrameUrl,
    };
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(guardado));
    } catch {
      // Modo privado ou cota cheia: a tela continua funcionando sem o rascunho.
    }
  }, [
    aspectRatio,
    videoStyle,
    selectedTemplate,
    creationMode,
    aiPrompt,
    duration,
    selectedCharacter,
    motionPresetIds,
    promptOverride,
    startFrameUrl,
    endFrameUrl,
  ]);

  // Job na fila: o rascunho cumpriu o papel e sai de cena.
  useEffect(() => {
    if (job?.id) sessionStorage.removeItem(DRAFT_KEY);
  }, [job?.id]);

  // Escolher outro avatar no grid invalida o personagem do Studio.
  const handleSelectCharacter = useCallback((avatar: string) => {
    setSelectedCharacter(avatar);
    setCharacterId(null);
  }, []);

  // Telemetria de origem `deep_link` — uma vez por receita/organização.
  const loggedDeepLinkRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isDeepLink || !remixRecipe || !currentOrgId) return;
    const key = `${currentOrgId}:${remixRecipe.id}`;
    if (loggedDeepLinkRef.current === key) return;
    loggedDeepLinkRef.current = key;
    void logRemixApplied(remixRecipe, currentOrgId, { origin: "deep_link" });
  }, [isDeepLink, remixRecipe, currentOrgId]);

  const {
    data: productsData,
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
  } = useProducts({
    search,
    page,
    pageSize: 20,
    onlyWithImages: true,
  });
  const products = productsData?.products || [];
  const totalPages = Math.ceil((productsData?.total || 0) / 20);
  const filteredTemplates = useMemo(() => TEMPLATES.filter(() => true), []);
  const selectedTemplateMeta = TEMPLATES.find((t) => t.id === selectedTemplate);

  // Estado derivado — nunca useEffect. Só âncoras válidas entram no prompt/payload.
  const validStartFrame = isValidFrameUrl(startFrameUrl) ? startFrameUrl.trim() : null;
  const validEndFrame = isValidFrameUrl(endFrameUrl) ? endFrameUrl.trim() : null;
  const soulLabel =
    (studioCharacter ? studioCharacter.name.slice(0, LABEL_MAX_LENGTH) : null) ??
    CHARACTER_SOUL_LABELS[selectedCharacter] ??
    null;
  const characterDescription = studioCharacter
    ? studioCharacter.description
    : (CHARACTER_DESCRIPTIONS[selectedCharacter] ?? null);

  const generatedPrompt = useMemo(
    () =>
      selectedProduct
        ? buildVideoPrompt({
            productName: selectedProduct.name,
            productSku: selectedProduct.sku,
            motionPresetIds,
            aspectRatio,
            durationSeconds: duration,
            videoStyle,
            moodboard,
            cinema,
            characterDescription:
              selectedTemplate === "ambassador" && creationMode === "template"
                ? characterDescription
                : null,
            characterSoulLabel:
              selectedTemplate === "ambassador" && creationMode === "template" ? soulLabel : null,
            startFrameUrl: validStartFrame,
            endFrameUrl: validEndFrame,
            extraInstructions: creationMode === "ai" ? aiPrompt : null,
          })
        : "",
    [
      selectedProduct,
      motionPresetIds,
      aspectRatio,
      duration,
      videoStyle,
      moodboard,
      cinema,
      selectedTemplate,
      creationMode,
      aiPrompt,
      soulLabel,
      characterDescription,
      validStartFrame,
      validEndFrame,
    ],
  );
  const finalPrompt = promptOverride ?? generatedPrompt;

  return (
    <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
      {/* Top Bar */}
      <div className="h-12 bg-surface-1 border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
        <div className="flex items-center gap-3">
          <Video className="w-4 h-4 text-primary" />
          <PageTitle>Novo Vídeo</PageTitle>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            {(["product", "config", "preview"] as const).map((s, i) => (
              <span key={s} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="w-4 h-4 shrink-0" />}
                <Button
                  variant="ghost"
                  size="xs"
                  aria-current={step === s ? "step" : undefined}
                  aria-pressed={step === s}
                  disabled={s !== "product" && !selectedProduct}
                  title={
                    s !== "product" && !selectedProduct ? "Escolha um produto primeiro" : undefined
                  }
                  onClick={() => setStep(s)}
                  className={`px-2 py-1 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-muted-foreground ${step === s ? "bg-primary/20 text-primary font-medium" : "hover:text-foreground"}`}
                >
                  {i + 1}. {s === "product" ? "Produto" : s === "config" ? "Configurar" : "Preview"}
                </Button>
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground uppercase sm:px-2 .5 rounded bg-surface-2 border border-border">
            {aspectRatio}
          </span>
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Banners */}
        {remixRecipe && (
          <div className="shrink-0 mx-4 mt-3 mb-1 flex items-center gap-3 p-3 rounded-xl border border-accent/30 bg-accent/5">
            <Sparkles className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <div className="flex-1 flex items-center gap-2 flex-wrap">
              <span className="text-caption text-muted-foreground uppercase">Remix:</span>
              <span className="px-2 .5 rounded-full bg-accent/10 text-foreground font-medium">
                {remixRecipe.title}
              </span>
              <span className="text-caption text-muted-foreground">{remixRecipe.description}</span>
            </div>
            <Link
              to="/video/inspiration"
              className="shrink-0 text-caption text-primary underline underline-offset-2 hover:text-primary/80"
            >
              Ver feed
            </Link>
          </div>
        )}
        {moodboard && (
          <div className="shrink-0 mx-4 mt-3 mb-1 flex items-center gap-3 p-3 rounded-xl border border-primary/30 bg-primary/5">
            <Palette className="w-4 h-4 text-primary shrink-0" />
            <div className="flex-1 flex items-center gap-2 flex-wrap">
              <span className="text-caption text-muted-foreground uppercase">Moodboard:</span>
              {moodboard.tone && (
                <span className="px-2 .5 rounded-full bg-primary/10 text-primary font-medium">
                  {TONE_LABELS[moodboard.tone]}
                </span>
              )}
              {moodboard.palette && (
                <span className="px-2 .5 rounded-full bg-secondary/10 text-foreground font-medium">
                  {PALETTE_LABELS[moodboard.palette]}
                </span>
              )}
              {moodboard.scenes.length > 0 && (
                <span className="px-2 .5 rounded-full bg-accent/10 text-foreground font-medium">
                  {moodboard.scenes.length} cenário{moodboard.scenes.length > 1 ? "s" : ""}
                </span>
              )}
            </div>
            <Link
              to="/video/moodboard"
              state={{ volta: location.search }}
              className="shrink-0 text-caption text-primary underline underline-offset-2 hover:text-primary/80"
            >
              Editar
            </Link>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Remover moodboard"
              onClick={clearMoodboard}
              className="text-muted-foreground hover:text-destructive shrink-0"
            >
              <X className="w-4.5 h-4.5" />
            </Button>
          </div>
        )}
        {cinema && (
          <div className="shrink-0 mx-4 mt-2 mb-1 flex items-center gap-3 p-3 rounded-xl border border-secondary/30 bg-secondary/5">
            <Film className="w-4 h-4 text-secondary shrink-0" />
            <div className="flex-1 flex items-center gap-2 flex-wrap">
              <span className="text-caption text-muted-foreground uppercase">Cinema:</span>
              <span className="px-2 .5 rounded-full bg-secondary/10 text-foreground font-medium">
                {cinema.presetLabel}
              </span>
              <span className="px-2 .5 rounded-full bg-accent/10 text-foreground font-medium">
                {cinema.lightingNome ?? cinema.lightingLabel}
              </span>
              {cinema.letterbox && (
                <span className="text-caption text-muted-foreground">Letterbox</span>
              )}
              {cinema.grain && <span className="text-caption text-muted-foreground">Grain</span>}
            </div>
            <Link
              to="/video/cinema"
              state={{ volta: location.search }}
              className="shrink-0 text-caption text-primary underline underline-offset-2 hover:text-primary/80"
            >
              Editar
            </Link>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Remover cinema"
              onClick={clearCinema}
              className="text-muted-foreground hover:text-destructive shrink-0"
            >
              <X className="w-4.5 h-4.5" />
            </Button>
          </div>
        )}

        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:flex-row md:overflow-hidden">
          <AnimatePresence mode="wait">
            {step === "product" && (
              <motion.div
                key="product"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 flex flex-col overflow-hidden"
              >
                <div className="p-4 border-b border-border shrink-0">
                  <SearchField
                    value={search}
                    onValueChange={(v) => {
                      setSearch(v);
                      setPage(0);
                    }}
                    label="Buscar"
                    placeholder="Buscar produto por nome ou SKU…"
                  />
                </div>
                <div className="flex-1 overflow-auto p-4">
                  {productsLoading ? (
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4"
                      role="status"
                      aria-busy="true"
                    >
                      <span className="sr-only">Carregando</span>
                      {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="aspect-square rounded-lg" />
                      ))}
                    </div>
                  ) : productsError ? (
                    <ErrorState
                      title="Não foi possível carregar os produtos"
                      onRetry={() => void refetchProducts()}
                    />
                  ) : products.length === 0 ? (
                    search ? (
                      <EmptyState
                        icon={Package}
                        title="Nenhum produto com esse nome ou SKU"
                        actionLabel="Limpar filtros"
                        onAction={() => {
                          setSearch("");
                          setPage(0);
                        }}
                      />
                    ) : (
                      <EmptyState
                        icon={Package}
                        title="Nenhum produto com imagem no catálogo"
                        description="Adicione produtos no catálogo para começar."
                        actionLabel="Abrir catálogo"
                        actionPath="/catalog"
                      />
                    )
                  ) : (
                    <>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3">
                        {products.map((product) => (
                          <button
                            key={product.id}
                            aria-pressed={selectedProduct?.id === product.id}
                            onClick={() => {
                              setSelectedProduct(product);
                              // Produto e passo no mesmo ajuste: dois seguidos se apagam.
                              setSearchParams(
                                (atual) => {
                                  const proximo = new URLSearchParams(atual);
                                  proximo.set("produto", product.id);
                                  proximo.set("step", "config");
                                  return proximo;
                                },
                                { state: location.state },
                              );
                            }}
                            className="group rounded-lg border border-border hover:border-primary/40 transition-[color,background-color,border-color,box-shadow,transform,opacity] overflow-hidden text-left"
                          >
                            <div className="aspect-square bg-surface-2 flex items-center justify-center p-2">
                              <img
                                src={getProductImageUrl(product)}
                                alt={product.name}
                                className="w-full h-full object-contain"
                                loading="lazy"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                                }}
                              />
                            </div>
                            <div className="p-2 bg-card">
                              <h2
                                className="text-xs font-semibold text-foreground line-clamp-2"
                                title={product.name}
                              >
                                {product.name}
                              </h2>
                              <p
                                className="text-caption text-muted-foreground truncate"
                                title={product.sku}
                              >
                                {product.sku}
                              </p>
                            </div>
                          </button>
                        ))}
                      </div>
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-2 mt-4 pt-4 border-t border-border">
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={page === 0}
                            onClick={() => setPage((p) => p - 1)}
                            className="text-xs"
                          >
                            <ChevronLeft className="w-4 h-4 shrink-0" /> Anterior
                          </Button>
                          <span className="text-xs text-muted-foreground ">
                            {page + 1} / {totalPages}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={page >= totalPages - 1}
                            onClick={() => setPage((p) => p + 1)}
                            className="text-xs"
                          >
                            Próximo <ChevronRight className="w-4 h-4 shrink-0" />
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            )}

            {produtoBuscando && !selectedProduct && step !== "product" && (
              <div className="flex flex-none items-center justify-center p-4 md:flex-1 md:p-8">
                <Spinner size="lg" label="Carregando produto" />
              </div>
            )}

            {step === "config" && selectedProduct && !produtoBuscando && (
              <motion.div
                key="config"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-h-0 flex flex-col overflow-y-auto md:flex-row md:overflow-hidden"
              >
                <div className="w-full space-y-6 border-b border-border px-4 pt-4 shrink-0 md:w-[380px] md:overflow-y-auto md:border-b-0 md:border-r">
                  <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-2 border border-border">
                    <div className="w-14 h-14 rounded-lg bg-surface-1 border border-border flex items-center justify-center p-1 shrink-0">
                      <img
                        src={getProductImageUrl(selectedProduct)}
                        alt=""
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h2
                        className="text-sm font-semibold text-foreground line-clamp-2"
                        title={selectedProduct.name}
                      >
                        {selectedProduct.name}
                      </h2>
                      <p className="text-caption text-muted-foreground">{selectedProduct.sku}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs shrink-0"
                      onClick={() => setStep("product")}
                    >
                      Trocar
                    </Button>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                      Modo de Criação
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        aria-pressed={creationMode === "template"}
                        onClick={() => setCreationMode("template")}
                        className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-xl border transition-[color,background-color,border-color,box-shadow,transform,opacity] ${creationMode === "template" ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                      >
                        <Film className="w-5 h-5 text-primary" />
                        <span className="text-xs font-medium text-foreground">Template</span>
                      </Button>
                      <Button
                        variant="outline"
                        aria-pressed={creationMode === "ai"}
                        onClick={() => setCreationMode("ai")}
                        className={`flex-1 flex flex-col items-center gap-2 p-3 rounded-xl border transition-[color,background-color,border-color,box-shadow,transform,opacity] ${creationMode === "ai" ? "border-secondary bg-secondary/10" : "border-border hover:border-primary/40"}`}
                      >
                        <Sparkles className="w-5 h-5 text-secondary" />
                        <span className="text-xs font-medium text-foreground">IA</span>
                      </Button>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                      Formato
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {ASPECT_RATIOS.map((ar) => (
                        <Button
                          variant="outline"
                          aria-pressed={aspectRatio === ar.value}
                          key={ar.value}
                          onClick={() => setAspectRatio(ar.value)}
                          className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-[color,background-color,border-color,box-shadow,transform,opacity] ${aspectRatio === ar.value ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                        >
                          <ar.icon
                            className={`w-4 h-4 ${aspectRatio === ar.value ? "text-primary" : "text-muted-foreground"}`}
                          />
                          <span className="text-caption font-semibold text-foreground">
                            {ar.label}
                          </span>
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                      Duração
                    </p>
                    <div className="flex gap-2">
                      {([5, 10] as const).map((d) => (
                        <Button
                          variant="outline"
                          aria-pressed={duration === d}
                          key={d}
                          onClick={() => setDuration(d)}
                          className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg border transition-[color,background-color,border-color,box-shadow,transform,opacity] ${duration === d ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                        >
                          <Clock
                            className={`w-4.5 h-4.5 ${duration === d ? "text-primary" : "text-muted-foreground"}`}
                          />
                          <span className="text-xs font-medium text-foreground">{d}s</span>
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                      Estilo Visual
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {VIDEO_STYLES.map((vs) => (
                        <Button
                          variant="outline"
                          aria-pressed={videoStyle === vs.value}
                          key={vs.value}
                          onClick={() => setVideoStyle(vs.value)}
                          className={`flex flex-col items-center gap-1 p-2 rounded-lg border transition-[color,background-color,border-color,box-shadow,transform,opacity] ${videoStyle === vs.value ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                        >
                          <vs.icon className={`w-4 h-4 ${vs.color}`} />
                          <span className="text-caption font-medium text-foreground">
                            {vs.label}
                          </span>
                        </Button>
                      ))}
                    </div>
                  </div>
                  {creationMode === "template" ? (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                        Template
                      </p>
                      <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                        {filteredTemplates.map((t) => (
                          <button
                            key={t.id}
                            onClick={() => setSelectedTemplate(t.id)}
                            className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-[color,background-color,border-color,box-shadow,transform,opacity] text-left ${selectedTemplate === t.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                          >
                            <div className="w-10 h-10 rounded-lg bg-surface-2 flex items-center justify-center shrink-0">
                              <Film
                                className={`w-5 h-5 ${selectedTemplate === t.id ? "text-primary" : "text-muted-foreground"}`}
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-xs font-semibold text-foreground">{t.name}</h3>
                              <p className="text-caption leading-[18px] text-muted-foreground">
                                {t.desc}
                              </p>
                            </div>
                            <span className="text-caption text-muted-foreground shrink-0">
                              {t.duration}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                        Prompt IA
                      </p>
                      <Textarea
                        aria-label="Descrição do vídeo"
                        value={aiPrompt}
                        onChange={(e) => setAiPrompt(e.target.value)}
                        placeholder="Descreva o vídeo que deseja criar…"
                        className="h-28 resize-none"
                      />
                      <p className="text-caption leading-[18px] text-muted-foreground mt-1">
                        A IA gerará um vídeo de {duration}s no formato {aspectRatio} com estilo{" "}
                        {videoStyle}
                      </p>
                    </div>
                  )}
                  {selectedTemplate === "ambassador" && creationMode === "template" && (
                    <div className="animate-in fade-in slide-in-from-top-2">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-2">
                        Embaixador da Marca
                      </p>
                      <div className="grid grid-cols-4 gap-2">
                        {["👩‍💼", "🧑", "🧔", "👩‍🎨", "👮", "🧑‍💻", "👩‍🔬", "👤"].map((avatar) => (
                          <button
                            key={avatar}
                            onClick={() => handleSelectCharacter(avatar)}
                            className={`h-12 flex items-center justify-center rounded-xl border transition-[color,background-color,border-color,box-shadow,transform,opacity] text-2xl ${selectedCharacter === avatar ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
                          >
                            {avatar}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <MotionPresetPicker value={motionPresetIds} onChange={setMotionPresetIds} />
                  <FrameAnchorsPicker
                    startFrameUrl={startFrameUrl}
                    endFrameUrl={endFrameUrl}
                    onStartChange={setStartFrameUrl}
                    onEndChange={setEndFrameUrl}
                    suggestedUrl={getProductImageUrl(selectedProduct)}
                  />
                  <GeneratedPromptPanel
                    generated={generatedPrompt}
                    override={promptOverride}
                    onOverrideChange={setPromptOverride}
                  />
                </div>
                <div className="sticky bottom-0 z-base -mx-4 border-t border-border bg-background p-4">
                  <Button className="w-full" onClick={() => setStep("preview")}>
                    <Play className="w-4 h-4 shrink-0" />
                    Pré-visualizar
                  </Button>
                </div>
                <div className="hidden"></div>
                <div className="flex-1 flex items-center justify-center bg-surface-1 p-8">
                  <div
                    className={`${ASPECT_PREVIEW[aspectRatio]} max-w-full shrink-0 rounded-lg bg-card border border-border overflow-hidden relative isolate flex flex-col items-center justify-center`}
                  >
                    <VideoPreviewAnimation
                      templateId={creationMode === "template" ? selectedTemplate : "minimal"}
                      productImage={getProductImageUrl(selectedProduct)}
                      productName={selectedProduct.name}
                      characterAvatar={selectedCharacter}
                    />
                    <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-card via-card/80 to-transparent z-floating">
                      <p
                        className="text-xs font-semibold text-foreground line-clamp-2"
                        title={selectedProduct.name}
                      >
                        {selectedProduct.name}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-caption text-primary">{aspectRatio}</span>
                        <span className="text-caption text-muted-foreground">·</span>
                        <span className="text-caption text-muted-foreground">{duration}s</span>
                      </div>
                    </div>
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-floating">
                      <span className="text-muted-foreground bg-surface-1/80 px-2 .5 rounded">
                        {creationMode === "template" ? selectedTemplateMeta?.name : "Gerado por IA"}
                      </span>
                      <span className="text-primary bg-surface-1/80 px-2 .5 rounded">PREVIEW</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {step === "preview" && selectedProduct && !produtoBuscando && (
              <motion.div
                key="preview"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex-1 min-h-0 overflow-y-auto flex flex-col items-center p-6"
              >
                <div
                  className={`${ASPECT_PREVIEW[aspectRatio]} max-w-full shrink-0 mt-auto rounded-lg bg-card border border-border overflow-hidden relative flex items-center justify-center mb-6`}
                >
                  <VideoPreviewAnimation
                    templateId={creationMode === "template" ? selectedTemplate : "minimal"}
                    productImage={getProductImageUrl(selectedProduct)}
                    productName={selectedProduct.name}
                    characterAvatar={selectedCharacter}
                  />
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-card to-transparent z-floating">
                    <p className="text-sm font-semibold text-foreground">{selectedProduct.name}</p>
                    <p className="text-caption text-muted-foreground mt-1">
                      {aspectRatio} · {duration}s · {videoStyle} ·{" "}
                      {creationMode === "template" ? selectedTemplateMeta?.name : "IA"}
                    </p>
                  </div>
                </div>
                <div className="text-center space-y-3 max-w-md mb-auto shrink-0">
                  <h2 className="text-section font-display font-semibold text-foreground">
                    Pronto para gerar
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {creationMode === "template"
                      ? `O template "${selectedTemplateMeta?.name}" será aplicado com estilo ${videoStyle}.`
                      : `A IA irá gerar um vídeo com estilo ${videoStyle}.`}
                  </p>
                  <div className="rounded-lg border border-border bg-surface-2 p-3 text-left">
                    <p className="mb-1 text-caption uppercase tracking-wider text-muted-foreground">
                      Prompt final
                    </p>
                    <p className="max-h-28 overflow-y-auto text-caption leading-relaxed text-foreground">
                      {finalPrompt}
                    </p>
                  </div>
                  {job && (
                    <div
                      className="rounded-lg border border-border bg-surface-2 p-3 text-left"
                      role="status"
                      aria-live="polite"
                    >
                      <p className="text-caption uppercase tracking-wider text-muted-foreground">
                        Andamento do vídeo
                      </p>
                      <p className="text-xs font-semibold text-foreground">
                        {JOB_STATUS_LABELS[job.status]}
                      </p>
                      {job.error_message && (
                        <p className="mt-1 text-caption text-destructive">{job.error_message}</p>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <Button variant="outline" onClick={() => setStep("config")} className="gap-2">
                      <ChevronLeft className="w-4.5 h-4.5" /> Ajustar
                    </Button>
                    {isPolling && job ? (
                      <Button
                        variant="outline"
                        className="gap-2 px-6"
                        onClick={() => cancel(job.id)}
                      >
                        <Spinner size="sm" /> Cancelar geração
                      </Button>
                    ) : (
                      <Button
                        className="gap-2 px-6"
                        disabled={isEnqueuing || !currentOrgId || finalPrompt.length < 10}
                        onClick={() =>
                          currentOrgId &&
                          enqueue(
                            {
                              organizationId: currentOrgId,
                              name: selectedProduct.name,
                              productName: selectedProduct.name,
                              productSku: selectedProduct.sku ?? null,
                              prompt: finalPrompt,
                              aspectRatio,
                              duration,
                              style: videoStyle,
                              motionPresets: motionPresetIds,
                              startFrameUrl: validStartFrame,
                              endFrameUrl: validEndFrame,
                              characterRef:
                                selectedTemplate === "ambassador" && creationMode === "template"
                                  ? {
                                      id: characterId,
                                      label: soulLabel,
                                      avatar: selectedCharacter,
                                      description: characterDescription,
                                    }
                                  : null,
                            },
                            {
                              onSuccess: () => navigate("/video/history"),
                            },
                          )
                        }
                      >
                        <Sparkles className="w-4 h-4 shrink-0" />
                        Gerar Vídeo
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default VideoNew;
