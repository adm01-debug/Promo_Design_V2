import { useState, useRef, useCallback, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  GripVertical,
  Grid3X3,
  Crosshair,
  FlipHorizontal,
  FlipVertical,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Check,
  Undo2,
  Redo2,
  Trash2,
  Square,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { ErrorLogger } from "@/lib/error-logger";
import { useIsMobile } from "@/hooks/use-mobile";
import { useAuth } from "@/hooks/use-auth";
import { useOrganizations } from "@/hooks/use-organization";

import { countUniqueColors, calculateAutoFit, type SurfaceType } from "@/features/mockup";
import { clearWarpCache } from "@/features/mockup";

import { gravarRascunho, useMockupDraft } from "../hooks/use-mockup-drafts";
import { assinaturaDoRascunho } from "../lib/assinatura-do-rascunho";
import { invokeFunction } from "@/lib/functions-client";
import { useMockupEditorState, type Placement } from "../hooks/use-mockup-editor-state";
import { EDITOR_CANVAS_SIZE, MOCKUP_VIEWS } from "../lib/mockup-views";
import { useMockupEditorAI } from "../hooks/use-mockup-editor-ai";
import { useMockupEditorExports } from "../hooks/use-mockup-editor-exports";
import { useMockupEditorShortcuts } from "../hooks/use-mockup-editor-shortcuts";
import { useMockupWarpEffect } from "../hooks/use-mockup-warp-effect";

import EditorTopBar from "@/features/mockup/components/EditorTopBar";
import EditorViewThumbnails from "@/features/mockup/components/EditorViewThumbnails";
import EditorRightPanel from "@/features/mockup/components/EditorRightPanel";
import { MockupEditorProvider } from "@/features/mockup/context/mockup-editor-context";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  ContextMenuShortcut,
} from "@/components/ui/context-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, CheckCircle2 } from "lucide-react";

/**
 * MockupEditor Component
 *
 * A high-performance, accessible product mockup studio.
 * Features Web Worker based warping, memory-safe asset management,
 * and keyboard-friendly UI.
 */

const VIEWS = MOCKUP_VIEWS;

type BlendMode = "normal" | "multiply" | "screen" | "overlay" | "darken" | "color-burn";
type ExportFormat = "png" | "jpeg" | "webp";
const INITIAL_PLACEMENT: Placement = {
  x: 50,
  y: 50,
  scale: 0.6,
  rotation: 0,
  flipH: false,
  flipV: false,
};
const VIRTUAL_CANVAS_SIZE = EDITOR_CANVAS_SIZE;

const MockupEditor = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { currentOrgId } = useOrganizations();
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const isMobile = useIsMobile();

  const draftIdFromUrl = searchParams.get("id") || searchParams.get("edit");
  // Guardado em estado para o primeiro autosave fixar o id criado; sem isso
  // cada edicao seguinte criava outro rascunho.
  const [createdDraftId, setCreatedDraftId] = useState<string | null>(null);
  // Ultimo estado gravado: evita reenviar o mesmo conteudo a cada 2s.
  const ultimoSalvoRef = useRef<string | null>(null);
  // Rascunho antigo: só ganha `canvas` quando a pessoa mexe na arte ou a envia.
  const posicaoAConferirRef = useRef(false);
  const draftId = draftIdFromUrl ?? createdDraftId;
  const contextoDoUsuario = useCallback(() => {
    if (!user) throw new Error("Not authenticated");
    return { userId: user.id, organizationId: currentOrgId };
  }, [user, currentOrgId]);
  // Rascunho aberto pelo endereco: o conteudo vem do servidor, porque a lista
  // nao baixa `editor_state`. Sem ele o autosave gravava o estado vazio por
  // cima do trabalho antigo.
  const rascunhoCompleto = useMockupDraft(draftIdFromUrl);
  const podeGravar = !draftIdFromUrl || !!rascunhoCompleto.data;

  // Aberto só pelo id (fila de integração), o endereço não traz o produto: vale o gravado.
  const gravado = rascunhoCompleto.data;
  const productName = searchParams.get("product") || gravado?.productName || "Produto";
  const productSku = searchParams.get("sku") || gravado?.productSku || "";
  // `undefined` quando não há foto: o placeholder nunca vai para o banco.
  const fotoDoProduto = searchParams.get("image") || gravado?.thumbnailUrl || undefined;
  const productImage = fotoDoProduto ?? "/placeholder.svg";
  const areaName = searchParams.get("area") || "Área";
  const areaW = Number(searchParams.get("aw")) || 15;
  const areaH = Number(searchParams.get("ah")) || 15;
  const technique = searchParams.get("technique") || "";

  const [activeView, setActiveView] = useState("front");
  const [zoom, setZoom] = useState(100);
  const [showGrid, setShowGrid] = useState(false);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoColors, setLogoColors] = useState<string[]>([]);
  const [showLogo, setShowLogo] = useState(true);

  // isWarping/warpedLogoUrl fornecidos por useMockupWarpEffect (após currentPlacement)
  const [isPreviewingAI, setIsPreviewingAI] = useState(false);

  const [approvedViews, setApprovedViews] = useState<Set<string>>(new Set());
  const [blendMode, setBlendMode] = useState<BlendMode>("normal");
  const [showTexture, setShowTexture] = useState(true);
  const [logoOpacity, setLogoOpacity] = useState(100);
  const [surfaceType, setSurfaceType] = useState<SurfaceType>("flat");
  // warpedLogoUrl gerido por useMockupWarpEffect (declarado após currentPlacement)
  const [shadowEnabled, setShadowEnabled] = useState(true);
  const [shadowIntensity, setShadowIntensity] = useState(40);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("png");
  const [exportQuality, setExportQuality] = useState(0.92);
  const [exportScale, setExportScale] = useState(2); // 1 = 1200px, 2 = 2400px (HD)
  const [watermarkConfig, setWatermarkConfig] = useState<{
    include: boolean;
    opacity: number;
    scale: number;
    position: "center" | "top-left" | "top-right" | "bottom-left" | "bottom-right";
  }>({
    include: false,
    opacity: 0.1,
    scale: 0.8,
    position: "center",
  });
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [approvalLink, setApprovalLink] = useState<string | null>(null);
  const [approvalClientName, setApprovalClientName] = useState("");
  const [isCreatingApproval, setIsCreatingApproval] = useState(false);
  const [approvalDialogOpen, setApprovalDialogOpen] = useState(false);
  const [copiedApproval, setCopiedApproval] = useState(false);

  const {
    placements,
    history,
    historyIndex,
    updatePlacement: updatePlacementCore,
    undo: undoCore,
    redo: redoCore,
    setPlacements,
    resetAllHistory,
    logoPreview,
    undoLogo,
    redoLogo,
    pushLogoToHistory,
    aiSuggestions,
    pushAISuggestion,
    clearAISuggestions,
  } = useMockupEditorState(VIEWS);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showRightPanel, setShowRightPanel] = useState(!isMobile);
  const [imageLoaded, setImageLoaded] = useState(false);

  // Sync panel visibility with mobile state
  useEffect(() => {
    setShowRightPanel(!isMobile);
  }, [isMobile]);

  // Load draft if draftId is present
  const draftLoadedRef = useRef(false);
  useEffect(() => {
    if (draftLoadedRef.current) return;
    if (draftId && rascunhoCompleto.data) {
      const draft = rascunhoCompleto.data;
      if (draft && draft.editorState) {
        const state = draft.editorState as {
          placements?: Record<string, Placement>;
          logoPreview?: string;
          logoOpacity?: number;
          blendMode?: BlendMode;
          surfaceType?: SurfaceType;
          shadowEnabled?: boolean;
          shadowIntensity?: number;
          approvedViews?: string[];
          watermarkConfig?: typeof watermarkConfig;
          selectedClientId?: string | null;
          canvas?: number;
        };
        if (state.placements) {
          setPlacements(state.placements);
          resetAllHistory();
        }
        if (state.logoPreview) pushLogoToHistory(state.logoPreview);
        if (state.logoOpacity) setLogoOpacity(state.logoOpacity);
        if (state.blendMode) setBlendMode(state.blendMode);
        if (state.surfaceType) setSurfaceType(state.surfaceType);
        if (state.shadowEnabled !== undefined) setShadowEnabled(state.shadowEnabled);
        if (state.shadowIntensity) setShadowIntensity(state.shadowIntensity);
        if (state.approvedViews) setApprovedViews(new Set(state.approvedViews));
        if (state.watermarkConfig) setWatermarkConfig(state.watermarkConfig);
        if (state.selectedClientId !== undefined) setSelectedClientId(state.selectedClientId);

        draftLoadedRef.current = true;
        // Sem `canvas`, a arte foi posicionada quando o quadro encolhia em tela menor.
        if (state.logoPreview && !state.canvas) {
          posicaoAConferirRef.current = true;
          toast.warning("Confira a posição da arte antes de enviar para aprovação.", {
            duration: 8000,
          });
        } else {
          toast.success("Rascunho carregado", { position: "bottom-left", duration: 2000 });
        }
      }
    }
    // Callbacks abaixo são omitidas propositalmente: são estáveis do hook e
    // usar draftLoadedRef garante execução única.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftId, rascunhoCompleto.data]);

  const [displayScale, setDisplayScale] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry.contentRect) {
        const availableWidth = entry.contentRect.width - 48;
        const availableHeight = entry.contentRect.height - 48;
        const scale = Math.min(
          availableWidth / VIRTUAL_CANVAS_SIZE,
          availableHeight / VIRTUAL_CANVAS_SIZE,
          1,
        );
        setDisplayScale(scale > 0 ? scale : 1);
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const currentPlacement = placements[activeView] || INITIAL_PLACEMENT;
  const currentView = VIEWS.find((v) => v.id === activeView) ?? VIEWS[0];
  const viewAreaW = (currentView.areaPercent.w / 100) * VIRTUAL_CANVAS_SIZE;
  const viewAreaH = (currentView.areaPercent.h / 100) * VIRTUAL_CANVAS_SIZE;

  const undo = useCallback(() => {
    undoCore(activeView);
    undoLogo();
  }, [activeView, undoCore, undoLogo]);
  const redo = useCallback(() => {
    redoCore(activeView);
    redoLogo();
  }, [activeView, redoCore, redoLogo]);

  const updatePlacement = useCallback(
    (update: Partial<Placement>) => {
      const isHistoryChange = Object.keys(update).some((k) =>
        ["rotation", "flipH", "flipV", "scale"].includes(k),
      );
      posicaoAConferirRef.current = false;
      updatePlacementCore(activeView, update, isHistoryChange);
    },
    [activeView, updatePlacementCore],
  );

  // Keyboard shortcuts (undo/redo, nudge, center) — extraído para hook dedicado.
  // centerLogo é declarado abaixo com useCallback; passamos como referência estável.

  // Mesh-warp preview extraído para hook dedicado — controla debounce, cancelamento,
  // revogação de object URLs e reset em unmount/logo change.
  const { warpedLogoUrl, setWarpedLogoUrl, isWarping } = useMockupWarpEffect({
    logoPreview,
    surfaceType,
    rotation: currentPlacement.rotation,
    flipH: currentPlacement.flipH,
    flipV: currentPlacement.flipV,
    scale: currentPlacement.scale,
    viewAreaW,
    viewAreaH,
  });

  const autoFitLogo = useCallback(
    (dataUrl: string) => {
      const img = new window.Image();
      img.onload = () => {
        const fit = calculateAutoFit(img, viewAreaW, viewAreaH);
        updatePlacement({ x: fit.x, y: fit.y, scale: fit.scale });
        toast.success("Logo auto-encaixado");
      };
      img.src = dataUrl;
      // updatePlacement vem de um reducer estável do hook.
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewAreaW, viewAreaH],
  );

  const handleLogoUpload = useCallback(
    (file: File) => {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        clearWarpCache();
        setWarpedLogoUrl(null);
        pushLogoToHistory(dataUrl);
        const img = new window.Image();
        img.onload = () => {
          setLogoColors(countUniqueColors(img));
          const fit = calculateAutoFit(img, viewAreaW, viewAreaH);
          updatePlacement({ x: fit.x, y: fit.y, scale: fit.scale });
          toast.success("Logo auto-encaixado na área de gravação");
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
      // updatePlacement vem de reducer estável.
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [viewAreaW, viewAreaH, pushLogoToHistory],
  );

  const {
    isSuggestingPlacement,
    isRemovingBg,
    suggestedPlacement,
    setSuggestedPlacement,
    isCancelConfirmOpen,
    setIsCancelConfirmOpen,
    handleSuggestPlacement,
    handleRemoveBg,
    cancelAIRequest,
    confirmCancelAIRequest,
  } = useMockupEditorAI({
    logoPreview,
    productName,
    productSku,
    areaW,
    areaH,
    virtualCanvasSize: VIRTUAL_CANVAS_SIZE,
    pushLogoToHistory,
    pushAISuggestion,
    setBlendMode,
    setSurfaceType,
    setLogoOpacity,
  });

  const applySuggestedPlacement = useCallback(() => {
    if (!suggestedPlacement) return;
    updatePlacement(suggestedPlacement.placement);
    setSuggestedPlacement(null);
    toast.success("Posicionamento aplicado!");
  }, [suggestedPlacement, updatePlacement, setSuggestedPlacement]);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file?.type.startsWith("image/")) handleLogoUpload(file);
    },
    [handleLogoUpload],
  );
  const resizeStart = useRef<{ clientX: number; escala: number } | null>(null);
  const handleResizeStart = (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    resizeStart.current = { clientX: e.clientX, escala: currentPlacement.scale };
  };
  const handleResizeMove = (e: React.MouseEvent | React.PointerEvent) => {
    const inicio = resizeStart.current;
    if (!inicio) return;
    e.stopPropagation();
    const escala = Math.max(0.1, Math.min(1.5, inicio.escala + (e.clientX - inicio.clientX) / 240));
    updatePlacement({ scale: escala });
  };
  const handleResizeEnd = () => {
    if (!resizeStart.current) return;
    resizeStart.current = null;
    updatePlacement({ scale: currentPlacement.scale });
  };
  const handleResizeKeyDown = (e: React.KeyboardEvent) => {
    const passo = e.shiftKey ? 0.1 : 0.02;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      e.stopPropagation();
      updatePlacement({ scale: Math.min(1.5, currentPlacement.scale + passo) });
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      e.stopPropagation();
      updatePlacement({ scale: Math.max(0.1, currentPlacement.scale - passo) });
    }
  };

  const handleLogoMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    iniciarArraste(e.clientX, e.clientY);
  };

  /** Mesma lógica do mouse, usada também pelo toque (dedo não tem `clientX` de MouseEvent). */
  const iniciarArraste = (clientX: number, clientY: number) => {
    setIsDragging(true);
    const scaleFactor = displayScale * (zoom / 100);
    setDragStart({
      x: clientX / scaleFactor - currentPlacement.x,
      y: clientY / scaleFactor - currentPlacement.y,
    });
  };

  const moverArraste = (clientX: number, clientY: number) => {
    if (!isDragging) return;
    const scaleFactor = displayScale * (zoom / 100);
    let newX = clientX / scaleFactor - dragStart.x;
    let newY = clientY / scaleFactor - dragStart.y;

    // Snap to center logic (threshold of 5px)
    if (Math.abs(newX - 0) < 5) newX = 0; // Relative to area origin
    if (Math.abs(newY - 0) < 5) newY = 0;

    updatePlacement({ x: newX, y: newY });
  };

  const handleMouseMove = (e: React.MouseEvent) => moverArraste(e.clientX, e.clientY);

  const handleTouchStart = (e: React.TouchEvent) => {
    const toque = e.touches[0];
    if (!toque) return;
    e.stopPropagation();
    iniciarArraste(toque.clientX, toque.clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const toque = e.touches[0];
    if (!toque) return;
    // Sem isto o navegador rola a página em vez de mover a logo.
    if (isDragging) e.preventDefault();
    moverArraste(toque.clientX, toque.clientY);
  };

  const handleMouseUp = () => setIsDragging(false);
  const centerLogo = () => {
    if (!areaRef.current) return;
    const rect = areaRef.current.getBoundingClientRect();
    updatePlacement({ x: rect.width * 0.15, y: rect.height * 0.15 });
  };

  useMockupEditorShortcuts({
    undo,
    redo,
    logoPreview,
    showLogo,
    currentPlacement,
    updatePlacement,
    centerLogo,
  });

  const toggleApproval = (viewId: string) => {
    setApprovedViews((prev) => {
      const next = new Set(prev);
      if (next.has(viewId)) next.delete(viewId);
      else next.add(viewId);
      return next;
    });
  };
  const allApproved = VIEWS.every((v) => approvedViews.has(v.id));

  const { isExporting, handleExportPng, handleExportPdf, handleExportArt, handleOpenServiceOrder } =
    useMockupEditorExports({
      productImage,
      productSku,
      productName,
      technique,
      areaName,
      areaW,
      areaH,
      logoPreview,
      logoFile,
      logoColors,
      showLogo,
      placements,
      logoOpacity,
      blendMode,
      surfaceType,
      shadowEnabled,
      shadowIntensity,
      viewAreaW,
      viewAreaH,
      exportScale,
      exportQuality,
      exportFormat,
      approvedViews,
      views: VIEWS,
      watermarkConfig,
      navigate,
    });

  useEffect(() => {
    if (!logoPreview) return;
    // Enquanto o rascunho do endereco nao chegar, gravar apagaria o trabalho antigo.
    if (!podeGravar) return;

    const timer = setTimeout(async () => {
      const estadoAtual = assinaturaDoRascunho({
        placements,
        logoPreview,
        logoOpacity,
        blendMode,
        surfaceType,
        shadowEnabled,
        shadowIntensity,
        approvedViews,
        watermarkConfig,
        selectedClientId,
      });
      if (estadoAtual === ultimoSalvoRef.current) {
        setSaveState("saved");
        return;
      }
      setSaveState("saving");
      try {
        const saved = await gravarRascunho(
          {
            id: draftId || undefined,
            name: `Rascunho — ${productName}`,
            productName,
            productSku,
            thumbnailUrl: fotoDoProduto,
            editorState: {
              canvas: posicaoAConferirRef.current ? undefined : VIRTUAL_CANVAS_SIZE,
              placements,
              logoPreview,
              logoOpacity,
              blendMode,
              surfaceType,
              shadowEnabled,
              shadowIntensity,
              approvedViews: Array.from(approvedViews),
              watermarkConfig,
              selectedClientId,
            },
          },
          contextoDoUsuario(),
        );
        ultimoSalvoRef.current = estadoAtual;
        setCreatedDraftId(saved.id);
        setSaveState("saved");
        if (!draftId) {
          const proximos = new URLSearchParams(searchParams);
          proximos.set("id", saved.id);
          setSearchParams(proximos, { replace: true });
        }
      } catch (error) {
        setSaveState("error");
        ErrorLogger.error("Falha ao salvar o rascunho automaticamente", error);
        toast.error("Não foi possível salvar o rascunho.");
      }
    }, 2000); // 2s debounce

    return () => clearTimeout(timer);
  }, [
    podeGravar,
    placements,
    logoPreview,
    logoOpacity,
    blendMode,
    surfaceType,
    shadowEnabled,
    shadowIntensity,
    approvedViews,
    draftId,
    productName,
    productSku,
    fotoDoProduto,
    watermarkConfig,
    selectedClientId,
    searchParams,
    setSearchParams,
    contextoDoUsuario,
  ]);

  /** Persiste o draft atual, cria o token de aprovação via edge e mostra o link. */
  const handleCreateApproval = async () => {
    if (!logoPreview) {
      toast.error("Adicione a arte (logo) antes de enviar para aprovação.");
      return;
    }
    if (isCreatingApproval) return;
    setIsCreatingApproval(true);
    posicaoAConferirRef.current = false;
    try {
      const saved = await gravarRascunho(
        {
          id: draftId || undefined,
          name: `Rascunho — ${productName}`,
          productName,
          productSku,
          thumbnailUrl: fotoDoProduto,
          editorState: {
            canvas: posicaoAConferirRef.current ? undefined : VIRTUAL_CANVAS_SIZE,
            placements,
            logoPreview,
            logoOpacity,
            blendMode,
            surfaceType,
            shadowEnabled,
            shadowIntensity,
            approvedViews: Array.from(approvedViews),
            watermarkConfig,
            selectedClientId,
          },
        },
        contextoDoUsuario(),
      );
      const { data, error } = await invokeFunction<{ token: string; url: string }>(
        "mockup-approval",
        {
          action: "create",
          mockup_id: saved.id,
          client_name: approvalClientName.trim() || undefined,
          valid_days: 7,
        },
      );
      if (error || !data?.url) {
        toast.error(
          error
            ? typeof error === "object" && "message" in error
              ? String(error.message)
              : "Erro ao criar link de aprovação"
            : "Erro ao criar link de aprovação",
        );
        return;
      }
      setApprovalLink(data.url);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao criar link de aprovação";
      toast.error(msg);
    } finally {
      setIsCreatingApproval(false);
    }
  };

  return (
    <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
      <EditorTopBar
        productName={productName}
        saveState={saveState}
        allApproved={allApproved}
        onExportPdf={handleExportPdf}
        onExportPng={handleExportPng}
        onExportArt={handleExportArt}
        onOpenServiceOrder={handleOpenServiceOrder}
        onOpenApproval={() => {
          setApprovalLink(null);
          setApprovalClientName("");
          setCopiedApproval(false);
          setApprovalDialogOpen(true);
        }}
        onTogglePanel={() => setShowRightPanel(!showRightPanel)}
        isExporting={isExporting}
        isCreatingApproval={isCreatingApproval}
      />

      <div className="flex-1 flex overflow-hidden">
        {!isMobile && (
          <EditorViewThumbnails
            views={VIEWS}
            activeView={activeView}
            setActiveView={setActiveView}
            productImage={productImage}
            approvedViews={approvedViews}
          />
        )}

        <div className="flex-1 min-w-0 flex flex-col">
          <div
            className="h-10 bg-card border-b border-border flex items-center justify-between px-3"
            role="toolbar"
            aria-label="Ferramentas de edição"
          >
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={undo}
                title="Desfazer (Ctrl+Z)"
                aria-label="Desfazer"
                disabled={historyIndex[activeView] <= 0}
              >
                <Undo2 className="w-4 h-4 shrink-0" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={redo}
                title="Refazer (Ctrl+Y)"
                aria-label="Refazer"
                disabled={historyIndex[activeView] >= (history[activeView]?.length || 0) - 1}
              >
                <Redo2 className="w-4 h-4 shrink-0" />
              </Button>
              <div className="w-px h-5 bg-border xl:mx-1 shrink-0" />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowGrid(!showGrid)}
                className={`${showGrid ? "bg-primary/10 text-primary" : ""}`}
                title="Grade"
                aria-pressed={showGrid}
                aria-label="Alternar grade"
              >
                <Grid3X3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
              <div className="w-px h-5 bg-border xl:mx-1 shrink-0 max-xl:hidden" />
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={centerLogo}
                title="Centralizar"
                aria-label="Centralizar logo"
              >
                <Crosshair className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="max-xl:hidden"
                onClick={() => updatePlacement({ flipH: !currentPlacement.flipH })}
                title="Espelhar horizontal"
                aria-label="Espelhar horizontal"
                tabIndex={-1}
              >
                <FlipHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="max-xl:hidden"
                onClick={() => updatePlacement({ flipV: !currentPlacement.flipV })}
                title="Espelhar vertical"
                aria-label="Espelhar vertical"
                tabIndex={-1}
              >
                <FlipVertical className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="max-xl:hidden"
                onClick={() => updatePlacement({ rotation: currentPlacement.rotation + 15 })}
                title="Rotacionar"
                aria-label="Rotacionar logo"
                tabIndex={-1}
              >
                <RotateCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>

              <div className="w-px h-5 bg-border xl:mx-1 shrink-0 max-md:hidden" />
              <span className="text-caption text-primary max-md:hidden">{currentView.label}</span>
              <span className="text-caption text-muted-foreground ml-1 max-md:hidden">
                ({areaW}×{areaH}cm)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setZoom(Math.max(50, zoom - 25))}
                aria-label="Diminuir zoom"
              >
                <ZoomOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
              <span className="text-xs text-muted-foreground w-12 text-center" aria-live="polite">
                {zoom}%
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setZoom(Math.min(300, zoom + 25))}
                aria-label="Aumentar zoom"
              >
                <ZoomIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div
            ref={containerRef}
            className="flex-1 flex items-center justify-center overflow-hidden relative p-4 bg-checkerboard"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleMouseUp}
            onTouchCancel={handleMouseUp}
            style={{ touchAction: isDragging ? "none" : undefined }}
          >
            <div
              className="relative shrink-0 bg-white rounded-xl border border-border shadow-elevated select-none"
              style={{
                width: VIRTUAL_CANVAS_SIZE,
                height: VIRTUAL_CANVAS_SIZE,
                transform: `scale(${displayScale * (zoom / 100)})`,
                transformOrigin: "center",
              }}
            >
              {!imageLoaded && <Skeleton className="absolute inset-0 w-full h-full rounded-xl" />}
              <img
                src={productImage}
                alt={productName}
                className={`w-full h-full object-contain pointer-events-none transition-opacity duration-200 ${imageLoaded ? "opacity-100" : "opacity-0"}`}
                draggable={false}
                style={{
                  transform: currentView.bgRotation
                    ? `rotate(${currentView.bgRotation}deg)`
                    : undefined,
                }}
                onLoad={() => setImageLoaded(true)}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = "/placeholder.svg";
                  setImageLoaded(true);
                }}
              />
              {showGrid && (
                <div
                  className="absolute inset-0 pointer-events-none "
                  style={{
                    backgroundImage:
                      "linear-gradient(hsl(var(--primary) / 0.06) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary) / 0.06) 1px, transparent 1px)",
                    backgroundSize: "25px 25px",
                  }}
                />
              )}
              <div
                ref={areaRef}
                className="absolute border-2 border-dashed border-primary/40 rounded bg-primary/5"
                style={{
                  left: `${currentView.areaPercent.x}%`,
                  top: `${currentView.areaPercent.y}%`,
                  width: `${currentView.areaPercent.w}%`,
                  height: `${currentView.areaPercent.h}%`,
                }}
              >
                <span className="absolute -top-5 left-0 whitespace-nowrap text-primary bg-primary/10 px-2 .5 rounded">
                  {currentView.label}
                </span>
                <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-caption text-muted-foreground">
                  {areaW}cm
                </span>
                <span className="absolute -right-10 top-1/2 -translate-y-1/2 whitespace-nowrap text-caption text-muted-foreground rotate-90">
                  {areaH}cm
                </span>
                {logoPreview && showLogo && (
                  <ContextMenu>
                    <ContextMenuTrigger
                      className={`absolute cursor-move ${isDragging ? "opacity-80" : ""}`}
                      style={{
                        left: currentPlacement.x,
                        top: currentPlacement.y,
                        width: `${currentPlacement.scale * 100}%`,
                      }}
                      onMouseDown={handleLogoMouseDown}
                      onTouchStart={handleTouchStart}
                      role="button"
                      aria-label="Ajustar posição da logo"
                      tabIndex={0}
                    >
                      {isWarping ? (
                        <Skeleton className="w-full aspect-square rounded-sm bg-primary/10 animate-pulse" />
                      ) : (
                        <img
                          src={
                            warpedLogoUrl && surfaceType !== "flat" ? warpedLogoUrl : logoPreview
                          }
                          alt="Logo aplicada"
                          className="w-full h-full object-contain pointer-events-none"
                          draggable={false}
                          style={{
                            mixBlendMode: blendMode,
                            opacity: logoOpacity / 100,
                            filter: shadowEnabled
                              ? `drop-shadow(3px 3px ${Math.round(shadowIntensity / 5)}px rgba(0,0,0,${shadowIntensity / 100}))`
                              : undefined,
                            ...(surfaceType === "flat"
                              ? {
                                  transform: `rotate(${currentPlacement.rotation}deg) scaleX(${currentPlacement.flipH ? -1 : 1}) scaleY(${currentPlacement.flipV ? -1 : 1})`,
                                }
                              : {}),
                          }}
                        />
                      )}
                      <div
                        className="absolute -bottom-3 -right-3 flex h-11 w-11 cursor-se-resize items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                        role="button"
                        tabIndex={0}
                        aria-label={`Redimensionar logo (${Math.round(currentPlacement.scale * 100)}% da área)`}
                        onPointerDown={handleResizeStart}
                        onPointerMove={handleResizeMove}
                        onPointerUp={handleResizeEnd}
                        onPointerCancel={handleResizeEnd}
                        onKeyDown={handleResizeKeyDown}
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-sm border border-primary-foreground bg-primary pointer-events-none">
                          <GripVertical
                            className="w-4 h-4 text-primary-foreground rotate-[-45deg]"
                            aria-hidden="true"
                          />
                        </span>
                      </div>
                      <div
                        className="absolute inset-0 border border-primary/60 rounded-sm pointer-events-none"
                        aria-hidden="true"
                      />
                    </ContextMenuTrigger>

                    <ContextMenuContent className="w-56">
                      <ContextMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          undo();
                        }}
                        disabled={historyIndex[activeView] <= 0}
                      >
                        <Undo2 className=" h-4 w-4" /> <span>Desfazer</span>
                        <ContextMenuShortcut>Ctrl+Z</ContextMenuShortcut>
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          redo();
                        }}
                        disabled={
                          historyIndex[activeView] >= (history[activeView]?.length || 0) - 1
                        }
                      >
                        <Redo2 className=" h-4 w-4" /> <span>Refazer</span>
                        <ContextMenuShortcut>Ctrl+Y</ContextMenuShortcut>
                      </ContextMenuItem>

                      <ContextMenuSeparator />
                      <ContextMenuItem onClick={centerLogo}>
                        <Crosshair className=" h-4 w-4" /> <span>Centralizar</span>
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => updatePlacement({ rotation: 0, flipH: false, flipV: false })}
                      >
                        <Square className=" h-4 w-4" /> <span>Resetar Transformação</span>
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        onClick={() => updatePlacement({ flipH: !currentPlacement.flipH })}
                      >
                        <FlipHorizontal className=" h-4 w-4" /> <span>Espelhar Horizontal</span>
                      </ContextMenuItem>
                      <ContextMenuItem
                        onClick={() => updatePlacement({ flipV: !currentPlacement.flipV })}
                      >
                        <FlipVertical className=" h-4 w-4" /> <span>Espelhar Vertical</span>
                      </ContextMenuItem>
                      <ContextMenuSeparator />
                      <ContextMenuItem
                        onClick={() => {
                          setLogoFile(null);
                          pushLogoToHistory("");
                        }}
                        className="text-destructive focus:text-destructive"
                      >
                        <Trash2 className=" h-4 w-4" /> <span>Remover Logo</span>
                        <ContextMenuShortcut>Del</ContextMenuShortcut>
                      </ContextMenuItem>
                    </ContextMenuContent>
                  </ContextMenu>
                )}

                {!logoPreview && (
                  <button
                    type="button"
                    className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer rounded transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Escolher logo"
                  >
                    <Upload className="w-5 h-5 text-primary mb-1" aria-hidden="true" />
                    <span className="text-caption text-primary">
                      Arraste a logo ou selecione um arquivo
                    </span>
                  </button>
                )}
              </div>
              <div className="absolute top-2 left-2 bg-card/80 backdrop-blur-sm px-2 py-1 rounded text-caption font-semibold text-foreground">
                {currentView.label}
              </div>
            </div>
          </div>

          <section
            className={`bg-card border-t border-border flex items-center px-4 shrink-0 ${
              isMobile ? "h-14 gap-2 overflow-x-auto" : "h-10 gap-2 text-xs"
            }`}
            aria-label={isMobile ? "Navegação rápida de vistas" : "Progresso de aprovação"}
          >
            {isMobile && (
              <nav className="flex items-center gap-2">
                {VIEWS.map((view) => (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => setActiveView(view.id)}
                    className={`shrink-0 h-11 px-3 text-xs rounded-lg border transition-colors inline-flex items-center gap-2 ${
                      activeView === view.id
                        ? "border-primary text-foreground"
                        : "border-border text-muted-foreground hover:border-primary/40"
                    }`}
                    aria-label={`Mudar para vista ${view.label}`}
                    aria-current={activeView === view.id ? "page" : undefined}
                  >
                    {view.label}
                    {approvedViews.has(view.id) && <Check className="h-4 w-4 text-success" />}
                  </button>
                ))}
              </nav>
            )}
            <div
              className={`shrink-0 flex items-center gap-2 ${
                isMobile ? "text-xs text-muted-foreground ml-auto" : "text-xs text-muted-foreground"
              }`}
              role="status"
              aria-label="Progresso de aprovação"
              aria-live="polite"
            >
              {allApproved && <Check className="h-4 w-4 text-success" aria-hidden="true" />}
              <span>
                Aprovação: {approvedViews.size} de {VIEWS.length} vistas
              </span>
            </div>
          </section>
        </div>

        <AnimatePresence>
          {showRightPanel && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="fixed inset-y-12 right-0 z-floating lg:relative lg:inset-y-0"
            >
              <MockupEditorProvider
                value={{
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
                  setLogoPreview: pushLogoToHistory,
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
                  currentViewLabel: currentView.label,
                  views: VIEWS,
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
                }}
              >
                <EditorRightPanel />
              </MockupEditorProvider>
            </motion.div>
          )}
        </AnimatePresence>

        <AlertDialog open={isCancelConfirmOpen} onOpenChange={setIsCancelConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancelar execução da IA?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação interromperá o processamento atual e você poderá perder a sugestão que
                está sendo gerada.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Continuar processando</AlertDialogCancel>
              <AlertDialogAction onClick={confirmCancelAIRequest} variant="destructive">
                Confirmar cancelamento
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <Dialog open={approvalDialogOpen} onOpenChange={setApprovalDialogOpen}>
          <DialogContent size="sm">
            <DialogHeader>
              <DialogTitle>Aprovação do cliente</DialogTitle>
              <DialogDescription>
                Crie um link público para o cliente aprovar ou rejeitar o mockup sem precisar de
                login. O link expira em 7 dias e só aceita uma resposta.
              </DialogDescription>
            </DialogHeader>
            {approvalLink ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
                  <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                  <span>Link criado! Envie ao cliente para ele aprovar ou rejeitar a arte.</span>
                </div>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={approvalLink}
                    aria-label="Link de aprovação"
                    className="font-mono"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(approvalLink);
                        setCopiedApproval(true);
                        toast.success("Link copiado!");
                        setTimeout(() => setCopiedApproval(false), 2000);
                      } catch {
                        toast.error("Não foi possível copiar o link.");
                      }
                    }}
                  >
                    {copiedApproval ? (
                      <Check className="w-4.5 h-4.5 text-success" aria-hidden="true" />
                    ) : (
                      <Copy className="w-4.5 h-4.5" aria-hidden="true" />
                    )}{" "}
                    {copiedApproval ? "Copiado" : "Copiar"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="approval-client-name">Nome do cliente (opcional)</Label>
                  <Input
                    id="approval-client-name"
                    value={approvalClientName}
                    onChange={(e) => setApprovalClientName(e.target.value)}
                    placeholder="Ex.: Loja Aurora"
                  />
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleCreateApproval}
                    disabled={isCreatingApproval}
                    className="w-full"
                  >
                    <Share2 className="w-4 h-4 " aria-hidden="true" />
                    Gerar link de aprovação
                  </Button>
                </DialogFooter>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default MockupEditor;
