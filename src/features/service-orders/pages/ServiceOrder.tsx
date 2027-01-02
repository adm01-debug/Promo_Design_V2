import { useState, useEffect, useRef, useCallback } from "react";
import { useSearchParams, useNavigate, useLocation } from "react-router-dom";

import {
  useFileUpload,
  artStoragePathFromValue,
  resolveArtSignedUrl,
  isInlineArt,
} from "@/hooks/use-file-upload";
import { motion } from "framer-motion";
import {
  STATUS_CONFIG,
  useServiceOrders,
  type OsStatus,
  type ValidationErrors,
} from "@/features/service-orders";
import { ProductPicker } from "@/features/catalog";
import {
  FileText,
  Package,
  Palette,
  Hash,
  User,
  MessageSquare,
  Image as ImageIcon,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { Button } from "@/components/ui/button";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { useRegistrarSaida } from "@/hooks/use-registrar-saida";
import {
  SectionTitle,
  ArtUploadField,
  PdfPreviewDialog,
  generateServiceOrderPdf,
  generateFinalArtPdf,
  getLogoDataUrl,
  ServiceOrderData,
  TECHNIQUES,
  EXECUCAO_LABELS,
  generateOsNumber,
  validateForm,
} from "@/features/service-orders";
import ServiceOrderTopBar from "@/features/service-orders/components/ServiceOrderTopBar";
import type {
  Execucao,
  StoredServiceOrder,
} from "@/features/service-orders/hooks/use-service-orders";
import { AssetPicker, downloadAssetAsFile } from "@/features/dam";
import type { Asset } from "@/features/dam";
import AssetVersionUpdateBanner from "@/features/service-orders/components/AssetVersionUpdateBanner";
import StatusHistoryPanel from "@/features/service-orders/components/StatusHistoryPanel";
import EnvioSupplyPanel from "@/features/service-orders/components/EnvioSupplyPanel";
import { ErrorLogger } from "@/lib/error-logger";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { usePageTitle } from "@/hooks/use-page-title";
import { maskPhone } from "@/lib/format";
import { mensagemErro } from "@/lib/mensagem-erro";
import { FormField } from "@/components/FormField";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";

const ORDEM_CAMPOS = [
  ["clientName", "os-nome-do-contato"],
  ["productName", "os-nome-do-produto"],
  ["technique", "os-t-cnica-de-grava-o"],
  ["quantity", "os-quantidade-pe-as"],
] as const;

interface FormularioProps {
  editId: string | null;
  onAlterado: (alterado: boolean) => void;
  onCriada: (id: string) => void;
}

const FormularioDaOs = ({ editId, onAlterado, onCriada }: FormularioProps) => {
  const registrarSaida = useRegistrarSaida();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const { addOrder, getOrder, updateOrder, updateStatus, isLoading, isError, isFetching, refetch } =
    useServiceOrders({ fetchAll: true });
  const { uploadFile } = useFileUpload();
  const [uploading, setUploading] = useState(false);
  const existingOrder = editId ? getOrder(editId) : null;
  const numeroDaOs = existingOrder?.osNumber?.trim();
  usePageTitle(numeroDaOs ? `${numeroDaOs} · Promo Design` : "Ordem de Serviço");
  // OS que já está no formulário: a recém-salva não passa por "não encontrada"
  // enquanto a lista se atualiza.
  const [abertaId, setAbertaId] = useState<string | null>(null);
  /** O endereço pede uma OS que ainda não temos: nada de formulário em branco editável. */
  const semOrdem = !!editId && !existingOrder && abertaId !== editId;
  const [saved, setSaved] = useState(!!existingOrder);
  // Dois toques rapidos disparavam dois INSERT/UPDATE e o segundo virava erro de banco.
  const [salvando, setSalvando] = useState(false);
  // Diferente de `saved`: a OS nova já nasce com saved = false, o que não é alteração.
  const [alterado, setAlterado] = useState(false);
  useEffect(() => onAlterado(alterado), [alterado, onAlterado]);
  // Salvamento que termina depois da troca de OS não pode mexer no endereço da outra.
  const montado = useRef(true);
  const pedidaRef = useRef<string | null>(null);
  useEffect(() => {
    pedidaRef.current = searchParams.get("edit");
  }, [searchParams]);
  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const { dialogo: dialogoSaida } = useUnsavedGuard({
    alterado,
    titulo: "Sair sem salvar esta ordem de serviço?",
    // Trocar só o `?edit=` é tratado por quem monta este formulário.
    ignorarVoltarNaMesmaTela: true,
  });
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [damPickerOpen, setDamPickerOpen] = useState(false);
  const logoRef = useRef<string | undefined>(undefined);
  // URL exibida (assinatura 1h ou base64 na abertura da OS). O formulario guarda o
  // CAMINHO no Storage (ou o base64 legado) e o PDF recebe esta URL resolvida.
  const [artPreviewUrl, setArtPreviewUrl] = useState("");
  // Caminho do Storage cuja assinatura ainda esta a caminho: o PDF espera em vez de sair sem arte.
  const [artResolvendo, setArtResolvendo] = useState("");

  useEffect(() => {
    getLogoDataUrl()
      .then((url) => {
        logoRef.current = url;
      })
      .catch(() => {});
  }, []);

  const loadedRef = useRef(false);
  useEffect(() => {
    if (existingOrder && !loadedRef.current) {
      loadedRef.current = true;
      setAbertaId(existingOrder.id);
      setForm({
        osNumber: existingOrder.osNumber,
        date: existingOrder.date,
        clientName: existingOrder.clientName,
        clientCompany: existingOrder.clientCompany,
        clientPhone: existingOrder.clientPhone,
        clientEmail: existingOrder.clientEmail,
        productName: existingOrder.productName,
        productSku: existingOrder.productSku,
        productMaterial: existingOrder.productMaterial,
        productColors: existingOrder.productColors,
        technique: existingOrder.technique,
        areaName: existingOrder.areaName,
        areaWidth: existingOrder.areaWidth,
        areaHeight: existingOrder.areaHeight,
        areaShape: existingOrder.areaShape,
        artColors: existingOrder.artColors,
        artDpi: existingOrder.artDpi,
        artFile: existingOrder.artFile,
        artFileDataUrl: artStoragePathFromValue(existingOrder.artFileDataUrl) ?? "",
        artAssetId: (existingOrder as { artAssetId?: string | null }).artAssetId ?? null,
        quantity: existingOrder.quantity,
        deliveryDate: existingOrder.deliveryDate,
        observations: existingOrder.observations,
        mockupImageUrl: existingOrder.mockupImageUrl || "",
        identificacaoCaixa: existingOrder.identificacaoCaixa || "",
        materialEvento: existingOrder.materialEvento || false,
        aprovarPrimeiraPeca: existingOrder.aprovarPrimeiraPeca || false,
        qtdCompra: existingOrder.qtdCompra || "",
        qtdLiberada: existingOrder.qtdLiberada || "",
        fazParteKit: existingOrder.fazParteKit || false,
        gravacaoDetalhe: existingOrder.gravacaoDetalhe || "",
        execucao: existingOrder.execucao ?? "",
      });
      setCurrentStatus(existingOrder.status);
      setSavedState({ situacao: existingOrder.status });
      setSaved(true);
    }
  }, [existingOrder]);

  useEffect(() => {
    if (location.state?.prefill && !editId) {
      const prefill = location.state.prefill;

      // Robust mapping with defaults and type coercion
      const mappedData: Partial<ServiceOrderData> = {
        productName: String(prefill.productName || "").trim(),
        productSku: String(prefill.productSku || "").trim(),
        technique: String(prefill.technique || "").trim(),
        areaWidth: prefill.areaWidth ? String(prefill.areaWidth).replace(",", ".").trim() : "",
        areaHeight: prefill.areaHeight ? String(prefill.areaHeight).replace(",", ".").trim() : "",
        areaName: String(prefill.areaName || "Personalização").trim(),
        artFileDataUrl: String(prefill.artFileDataUrl || ""),
        artFile: prefill.artFileDataUrl
          ? "mockup-editor-export.png"
          : String(prefill.artFile || ""),
        observations: prefill.observations
          ? String(prefill.observations)
          : "Importado do Editor de Mockups",
        artColors: String(prefill.artColors || "").trim(),
        mockupImageUrl: String(prefill.mockupImageUrl || "").trim(),
      };

      setForm((prev) => ({
        ...prev,
        ...mappedData,
        osNumber: prefill.osNumber || prev.osNumber,
      }));

      // Immediate validation after import to highlight missing required fields
      const importErrors = validateForm({ ...form, ...mappedData } as ServiceOrderData);
      setErrors(importErrors);

      toast.success("Dados importados com sucesso", {
        description: ` SKU ${mappedData.productSku} pronto para finalização.`,
      });

      window.history.replaceState({}, document.title);
    }
    // `form` é apenas mesclado; não deve triggerar re-run do import.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, editId]);

  const [form, setForm] = useState<ServiceOrderData>(() => {
    if (existingOrder) {
      return {
        osNumber: existingOrder.osNumber,
        date: existingOrder.date,
        clientName: existingOrder.clientName,
        clientCompany: existingOrder.clientCompany,
        clientPhone: existingOrder.clientPhone,
        clientEmail: existingOrder.clientEmail,
        productName: existingOrder.productName,
        productSku: existingOrder.productSku,
        productMaterial: existingOrder.productMaterial,
        productColors: existingOrder.productColors,
        technique: existingOrder.technique,
        areaName: existingOrder.areaName,
        areaWidth: existingOrder.areaWidth,
        areaHeight: existingOrder.areaHeight,
        areaShape: existingOrder.areaShape,
        artColors: existingOrder.artColors,
        artDpi: existingOrder.artDpi,
        artFile: existingOrder.artFile,
        artFileDataUrl: artStoragePathFromValue(existingOrder.artFileDataUrl) ?? "",
        artAssetId: (existingOrder as { artAssetId?: string | null }).artAssetId ?? null,
        quantity: existingOrder.quantity,
        deliveryDate: existingOrder.deliveryDate,
        observations: existingOrder.observations,
        mockupImageUrl: existingOrder.mockupImageUrl,
        identificacaoCaixa: existingOrder.identificacaoCaixa || "",
        materialEvento: existingOrder.materialEvento || false,
        aprovarPrimeiraPeca: existingOrder.aprovarPrimeiraPeca || false,
        qtdCompra: existingOrder.qtdCompra || "",
        qtdLiberada: existingOrder.qtdLiberada || "",
        fazParteKit: existingOrder.fazParteKit || false,
        gravacaoDetalhe: existingOrder.gravacaoDetalhe || "",
        execucao: existingOrder.execucao ?? "",
      };
    }
    return {
      osNumber: generateOsNumber(),
      date: new Date().toISOString().slice(0, 10),
      clientName: "",
      clientCompany: "",
      clientPhone: "",
      clientEmail: "",
      productName: searchParams.get("product") || "",
      productSku: searchParams.get("sku") || "",
      productMaterial: searchParams.get("material") || "",
      productColors: searchParams.get("productColors") || "",
      technique: searchParams.get("technique") || "",
      areaName: searchParams.get("area") || "",
      areaWidth: searchParams.get("aw") || "",
      areaHeight: searchParams.get("ah") || "",
      areaShape: searchParams.get("shape") || "",
      artColors: searchParams.get("artColors") || "",
      artDpi: "300",
      artFile: searchParams.get("artFile") || "",
      artFileDataUrl: "",
      artAssetId: null,
      quantity: "",
      deliveryDate: "",
      observations: "",
      mockupImageUrl: searchParams.get("mockup") || "",
      identificacaoCaixa: "",
      materialEvento: false,
      aprovarPrimeiraPeca: false,
      qtdCompra: "",
      qtdLiberada: "",
      fazParteKit: false,
      gravacaoDetalhe: "",
      execucao: "",
    };
  });

  const [currentStatus, setCurrentStatus] = useState<OsStatus>(existingOrder?.status || "aberta");
  /** Situação gravada no banco (base do seletor e do desfazer), atualizada junto com o estado do formulário. */
  const [savedState, setSavedState] = useState(() => ({
    situacao: existingOrder?.status || ("aberta" as OsStatus),
  }));
  const situacaoGravada = savedState.situacao;
  /** Situação que está no banco: base do último passo válido e do desfazer. */
  const [cancelandoStatus, setCancelandoStatus] = useState(false);

  // A assinatura do Storage expira em 1h: renova ao abrir a OS e ao trocar de arte.
  useEffect(() => {
    const value = form.artFileDataUrl;
    // A assinatura e assincrona: se a arte mudar (ou a tela desmontar) antes da resposta,
    // a URL antiga sobrescrevia a nova e o PDF saia com a arte anterior.
    let cancelled = false;
    if (!value || isInlineArt(value)) {
      setArtPreviewUrl(value);
      setArtResolvendo("");
      return;
    }
    setArtPreviewUrl("");
    const path = /^https?:\/\//i.test(value) ? artStoragePathFromValue(value) : value;
    // Sem assinar, o <img> recebe um caminho relativo e a arte nao aparece na OS.
    if (!path) {
      setArtResolvendo("");
      return;
    }
    setArtResolvendo(path);
    resolveArtSignedUrl(path).then((signed) => {
      if (cancelled) return;
      setArtPreviewUrl(signed ?? "");
      setArtResolvendo("");
    });
    return () => {
      cancelled = true;
    };
  }, [form.artFileDataUrl]);

  const update = (field: keyof ServiceOrderData, value: string | boolean) => {
    let finalValue = value;
    if (field === "clientPhone" && typeof value === "string") {
      finalValue = maskPhone(value);
    }
    setForm((prev) => ({ ...prev, [field]: finalValue }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setSaved(false);
    setAlterado(true);
  };

  const handleArtUpload = useCallback(
    async (file: File, opts?: { keepAssetId?: boolean }) => {
      setUploading(true);
      try {
        const storagePath = await uploadFile(file, "art-files");
        if (storagePath) {
          const isImage = file.type.startsWith("image/");
          // Preview imediato com blob local; no formulario fica o caminho do Storage.
          if (isImage) setArtPreviewUrl(URL.createObjectURL(file));
          setForm((prev) => ({
            ...prev,
            artFile: file.name,
            // PDF/AI/CDR tambem: e o arquivo final que vai ao Supply (E343).
            artFileDataUrl: isImage ? storagePath : "",
            ...(opts?.keepAssetId ? {} : { artAssetId: null }),
          }));
          setSaved(false);
          setAlterado(true);
          toast.success("Arte enviada para a nuvem!");
        } else {
          if (!file.type.startsWith("image/")) {
            setForm((prev) => ({
              ...prev,
              artFile: file.name,
              artFileDataUrl: "",
              ...(opts?.keepAssetId ? {} : { artAssetId: null }),
            }));
            setSaved(false);
            setAlterado(true);
            return;
          }
          const reader = new FileReader();
          reader.onload = (e) => {
            const dataUrl = e.target?.result;
            if (typeof dataUrl === "string") {
              setArtPreviewUrl(dataUrl);
              setForm((prev) => ({
                ...prev,
                artFile: file.name,
                artFileDataUrl: dataUrl,
                ...(opts?.keepAssetId ? {} : { artAssetId: null }),
              }));
              setSaved(false);
              setAlterado(true);
            }
          };
          reader.readAsDataURL(file);
          toast.warning("Upload na nuvem falhou. Arte salva localmente.");
        }
      } catch (err) {
        ErrorLogger.error("Art upload failed", err);
        toast.error("Não foi possível enviar a arte. Tente novamente.");
      } finally {
        setUploading(false);
      }
    },
    [uploadFile],
  );

  const removeArt = () => {
    setArtPreviewUrl("");
    setForm((prev) => ({ ...prev, artFile: "", artFileDataUrl: "", artAssetId: null }));
    setSaved(false);
    setAlterado(true);
  };

  const handlePickFromDam = useCallback(
    async (asset: Asset) => {
      try {
        const file = await downloadAssetAsFile(asset.file_path, asset.name, asset.mime_type);
        await handleArtUpload(file, { keepAssetId: true });
        setForm((prev) => ({ ...prev, artAssetId: asset.id }));
        toast.success("Arte vinculada à biblioteca");
      } catch (err) {
        toast.error(mensagemErro(err, "carregar a arte do DAM"));
      }
    },
    [handleArtUpload],
  );

  const handleVersionUpdate = useCallback(
    async (file: File, newAssetId: string) => {
      await handleArtUpload(file, { keepAssetId: true });
      setForm((prev) => ({ ...prev, artAssetId: newAssetId }));
      setSaved(false);
      setAlterado(true);
    },
    [handleArtUpload],
  );

  const mostrarErros = useCallback((validationErrors: ValidationErrors) => {
    const faltando = ORDEM_CAMPOS.filter(([campo]) => validationErrors[campo]);
    const n = Object.keys(validationErrors).length;
    toast.error(n === 1 ? "Falta 1 campo obrigatório" : `Faltam ${n} campos obrigatórios`);
    setErrors(validationErrors);
    const alvoId = faltando[0]?.[1];
    if (!alvoId) return;
    requestAnimationFrame(() => {
      const campo = document.getElementById(alvoId);
      campo?.scrollIntoView({ block: "center" });
      campo?.focus({ preventScroll: true });
    });
  }, []);

  /** O banco guarda o caminho no Storage (ou o base64 legado), nunca a URL assinada: ela expira em 1h. */
  const formParaSalvar = useCallback((): ServiceOrderData => {
    const base = artPreviewUrl ? form : { ...form, artFileDataUrl: "" };
    return { ...base, execucao: base.execucao || undefined };
  }, [form, artPreviewUrl]);

  /** E058/D12=A: trocar a situação grava na hora. Cancelar pede confirmação; falha volta o seletor. */
  const handleChangeStatus = async (novo: OsStatus) => {
    if (!editId || novo === situacaoGravada) return;
    try {
      await updateStatus(editId, novo);
      setSavedState({ situacao: novo });
      setCurrentStatus(novo);
      toast.success(`Situação atualizada para "${STATUS_CONFIG[novo].label}"`);
    } catch (err) {
      setCurrentStatus(situacaoGravada);
      toast.error(mensagemErro(err, "mudar a situação"));
    }
  };

  const pedirTrocaDeSituacao = (novo: OsStatus) => {
    if (novo === "cancelada") {
      setCancelandoStatus(true);
      return;
    }
    void handleChangeStatus(novo);
  };

  const handleSave = useCallback(async () => {
    if (salvando) return;
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      mostrarErros(validationErrors);
      return;
    }
    setSalvando(true);
    try {
      if (editId) {
        // E058: a situação é gravada no próprio seletor; o Salvar cuida do resto do formulário.
        await updateOrder(editId, {
          ...(formParaSalvar() as unknown as Partial<StoredServiceOrder>),
        });
        toast.success("Ordem de Serviço atualizada!");
        setSaved(true);
        setAlterado(false);
      } else {
        const {
          lockVersion: _lv,
          deletedAt: _da,
          ...formWithoutMeta
        } = formParaSalvar() as typeof form & { lockVersion?: number; deletedAt?: string | null };
        const newOrder = await addOrder(
          formWithoutMeta as unknown as Parameters<typeof addOrder>[0],
        );
        // Numa OS nova o endereço só tem `edit` se a pessoa já pediu outra: não puxar de volta.
        if (!montado.current || pedidaRef.current !== null) {
          setAlterado(false);
          toast.success("Ordem de Serviço salva!");
          return;
        }
        setAbertaId(newOrder.id);
        // A OS acabou de ser criada com o que esta no formulario: marcar como carregada
        // impede o efeito de hidratacao de sobrescrever o que o usuario digitar em seguida.
        loadedRef.current = true;
        onCriada(newOrder.id);
        navigate(`/mockup/service-order?edit=${newOrder.id}`, { replace: true });
        toast.success("Ordem de Serviço salva!");
        setSaved(true);
        setAlterado(false);
      }
    } catch (err) {
      ErrorLogger.error("Failed to save service order", err, { editId, osNumber: form.osNumber });
      toast.error(mensagemErro(err, "salvar a OS"));
    } finally {
      setSalvando(false);
    }
  }, [
    salvando,
    form,
    formParaSalvar,
    editId,
    updateOrder,
    addOrder,
    navigate,
    mostrarErros,
    onCriada,
  ]);

  // PDF recebe a URL resolvida (assinatura nova), nunca o caminho cru do Storage.
  const artResolvedForm = useCallback(
    (): ServiceOrderData => ({ ...form, artFileDataUrl: artPreviewUrl || form.artFileDataUrl }),
    [form, artPreviewUrl],
  );

  const getValidatedPdfBlob = useCallback(() => {
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      mostrarErros(validationErrors);
      return null;
    }
    if (artResolvendo === form.artFileDataUrl) {
      toast.info("Preparando a arte, tente em 1 segundo");
      return null;
    }
    return generateServiceOrderPdf(artResolvedForm(), logoRef.current).output("blob");
  }, [form, artResolvedForm, artResolvendo, mostrarErros]);

  const handlePreviewPdf = useCallback(() => {
    const blob = getValidatedPdfBlob();
    if (!blob) return;
    setPreviewBlob(blob);
    setPreviewOpen(true);
  }, [getValidatedPdfBlob]);

  const handleDownloadPdf = useCallback(() => {
    const blob = getValidatedPdfBlob();
    if (!blob) return;
    setPreviewBlob(blob);
    setPreviewOpen(true);
  }, [getValidatedPdfBlob]);

  const registrarOs = useCallback(
    (tipo: "os_pdf" | "os_impressao" | "arte_final") =>
      registrarSaida({ tipo, registro: editId, detalhe: form.osNumber }),
    [registrarSaida, editId, form],
  );

  const handleDownloadFinalArt = useCallback(async () => {
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      mostrarErros(validationErrors);
      return;
    }
    if (artResolvendo === form.artFileDataUrl) {
      toast.info("Preparando a arte, tente em 1 segundo");
      return;
    }
    if (!(await registrarOs("arte_final"))) return;
    const doc = generateFinalArtPdf(artResolvedForm());
    doc.save(`ARTE_FINAL_${form.osNumber}.pdf`);
    toast.success("Arte Final gerada com sucesso!");
  }, [form, artResolvedForm, artResolvendo, mostrarErros, registrarOs]);

  const handlePrint = useCallback(async () => {
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      mostrarErros(validationErrors);
      return;
    }
    if (artResolvendo === form.artFileDataUrl) {
      toast.info("Preparando a arte, tente em 1 segundo");
      return;
    }
    if (!(await registrarOs("os_impressao"))) return;
    const doc = generateServiceOrderPdf(artResolvedForm(), logoRef.current);
    const blob = doc.output("blob");
    const url = URL.createObjectURL(blob);
    const w = window.open(url);
    if (w) {
      w.onload = () => {
        w.print();
      };
      // Revoga o object URL quando a janela fechar, evitando memory leak em impressões repetidas
      const revoke = () => URL.revokeObjectURL(url);
      w.addEventListener("beforeunload", revoke, { once: true });
      // Fallback: revoga após 60s se a janela ficar aberta
      setTimeout(revoke, 60_000);
    } else {
      // Popup bloqueado: revoga imediatamente
      URL.revokeObjectURL(url);
      toast.error("Habilite popups para imprimir a OS");
    }
  }, [form, artResolvedForm, artResolvendo, mostrarErros, registrarOs]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "s") {
        e.preventDefault();
        if (!semOrdem && !saved) handleSave();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        e.preventDefault();
        if (!semOrdem) void handlePrint();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleSave, handlePrint, saved, semOrdem]);

  if (semOrdem) {
    return (
      <div className="bg-background">
        <div className="sticky top-14 md:top-0 z-sticky bg-card/80 backdrop-blur-sm border-b border-border px-6 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/mockup/service-orders")}
            aria-label="Voltar para a lista de ordens"
          >
            <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Button>
          <PageTitle>Ordem de Serviço</PageTitle>
        </div>
        <PageContainer variant="leitura">
          {isLoading || isFetching ? (
            <>
              <Skeleton className="h-48 rounded-lg" />
              <Skeleton className="h-48 rounded-lg" />
              <Skeleton className="h-48 rounded-lg" />
            </>
          ) : isError ? (
            <ErrorState
              size="page"
              title="Não foi possível abrir a OS"
              onRetry={() => void refetch()}
              retrying={isFetching}
            />
          ) : (
            <EmptyState
              icon={FileText}
              title="OS não encontrada"
              description="Ela pode ter sido excluída."
              actionLabel="Ver ordens de serviço"
              actionPath="/mockup/service-orders"
            />
          )}
        </PageContainer>
      </div>
    );
  }

  return (
    <>
      <div className="bg-background">
        <ServiceOrderTopBar
          osNumber={form.osNumber}
          editId={editId}
          clientName={form.clientName}
          productName={form.productName}
          currentStatus={currentStatus}
          savedStatus={situacaoGravada}
          onChangeStatus={pedirTrocaDeSituacao}
          saved={saved}
          onSave={handleSave}
          onPreviewPdf={handlePreviewPdf}
          onPrint={handlePrint}
          onDownloadPdf={handleDownloadPdf}
          onDownloadFinalArt={handleDownloadFinalArt}
        />

        <div className="max-w-4xl mx-auto p-6 space-y-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="space-y"
          >
            {/* OS Info */}
            <section className="bg-card rounded-xl border border-border p-6">
              <SectionTitle icon={FileText} title="Informações da OS" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <FormField id="os-n-da-os" label="Nº da OS">
                  <Input
                    id="os-n-da-os"
                    value={form.osNumber}
                    readOnly
                    className="font-mono bg-muted/50"
                  />
                </FormField>
                <FormField id="os-data-de-solicita-o" label="Data de solicitação">
                  <Input
                    id="os-data-de-solicita-o"
                    type="date"
                    value={form.date}
                    onChange={(e) => update("date", e.target.value)}
                  />
                </FormField>
                <FormField id="os-data-de-entrega" label="Data de entrega">
                  <Input
                    id="os-data-de-entrega"
                    type="date"
                    value={form.deliveryDate}
                    onChange={(e) => update("deliveryDate", e.target.value)}
                  />
                </FormField>
                <FormField id="os-identifica-o-caixa" label="Identificação Caixa">
                  <Input
                    id="os-identifica-o-caixa"
                    placeholder="___/___"
                    value={form.identificacaoCaixa}
                    onChange={(e) => update("identificacaoCaixa", e.target.value)}
                  />
                </FormField>
              </div>
            </section>

            {/* Client */}
            <section className="bg-card rounded-xl border border-border p-6">
              <SectionTitle icon={User} title="Dados do cliente" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  id="os-nome-do-contato"
                  label="Nome do contato"
                  required
                  error={errors.clientName}
                >
                  <Input
                    id="os-nome-do-contato"
                    placeholder="João Silva"
                    value={form.clientName}
                    onChange={(e) => update("clientName", e.target.value)}
                  />
                </FormField>
                <FormField id="os-empresa" label="Empresa">
                  <Input
                    id="os-empresa"
                    placeholder="Empresa LTDA"
                    value={form.clientCompany}
                    onChange={(e) => update("clientCompany", e.target.value)}
                  />
                </FormField>
                <FormField id="os-telefone" label="Telefone">
                  <Input
                    id="os-telefone"
                    placeholder="(11) 99999-9999"
                    value={form.clientPhone}
                    onChange={(e) => update("clientPhone", e.target.value)}
                  />
                </FormField>
                <FormField id="os-e-mail" label="E-mail">
                  <Input
                    id="os-e-mail"
                    type="email"
                    placeholder="contato@empresa.com"
                    value={form.clientEmail}
                    onChange={(e) => update("clientEmail", e.target.value)}
                  />
                </FormField>
              </div>
            </section>

            {/* Product */}
            <section className="bg-card rounded-xl border border-border p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <SectionTitle icon={Package} title="Dados do produto" />
                <ProductPicker
                  value={{
                    name: form.productName,
                    sku: form.productSku,
                    material: form.productMaterial,
                    colors: form.productColors,
                  }}
                  onChange={(p) => {
                    update("productName", p.name);
                    update("productSku", p.sku);
                    update("productMaterial", p.material);
                    update("productColors", p.colors);
                  }}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  id="os-nome-do-produto"
                  label="Nome do produto"
                  required
                  error={errors.productName}
                >
                  <Input
                    id="os-nome-do-produto"
                    value={form.productName}
                    onChange={(e) => update("productName", e.target.value)}
                  />
                </FormField>
                <FormField id="os-sku" label="SKU">
                  <Input
                    id="os-sku"
                    value={form.productSku}
                    onChange={(e) => update("productSku", e.target.value)}
                    className="font-mono"
                  />
                </FormField>
                <FormField id="os-material" label="Material">
                  <Input
                    id="os-material"
                    placeholder="Plástico, Metal, Tecido…"
                    value={form.productMaterial}
                    onChange={(e) => update("productMaterial", e.target.value)}
                  />
                </FormField>
                <FormField id="os-cor-do-produto" label="Cor do produto">
                  <Input
                    id="os-cor-do-produto"
                    placeholder="Branco, Preto, Azul…"
                    value={form.productColors}
                    onChange={(e) => update("productColors", e.target.value)}
                  />
                </FormField>
              </div>
            </section>

            {/* Print specs */}
            <section className="bg-card rounded-xl border border-border p-6">
              <SectionTitle icon={Palette} title="Especificações de gravação" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  id="os-t-cnica-de-grava-o"
                  label="Técnica de gravação"
                  required
                  error={errors.technique}
                >
                  <Select value={form.technique} onValueChange={(v) => update("technique", v)}>
                    <SelectTrigger id="os-t-cnica-de-grava-o">
                      <SelectValue placeholder="Selecione…" />
                    </SelectTrigger>
                    <SelectContent>
                      {TECHNIQUES.map((t) => (
                        <SelectItem key={t} value={t}>
                          {t}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>
                <FormField id="os-detalhe-da-grava-o" label="Detalhe da gravação">
                  <Input
                    id="os-detalhe-da-grava-o"
                    placeholder="Gravação Laser Escuro, Serigrafia 2 cores…"
                    value={form.gravacaoDetalhe}
                    onChange={(e) => update("gravacaoDetalhe", e.target.value)}
                  />
                </FormField>
                <FormField id="os-rea-de-grava-o" label="Área de gravação">
                  <Input
                    id="os-rea-de-grava-o"
                    placeholder="Lado A, Frente, Tampa…"
                    value={form.areaName}
                    onChange={(e) => update("areaName", e.target.value)}
                  />
                </FormField>
                <FormField id="os-formato-da-rea" label="Formato da Área">
                  <Input
                    id="os-formato-da-rea"
                    placeholder="Retangular, Circular…"
                    value={form.areaShape}
                    onChange={(e) => update("areaShape", e.target.value)}
                  />
                </FormField>
                <FormField id="os-largura-cm" label="Largura (cm)">
                  <Input
                    id="os-largura-cm"
                    type="number"
                    step="0.1"
                    value={form.areaWidth}
                    onChange={(e) => update("areaWidth", e.target.value)}
                    className="font-mono"
                  />
                </FormField>
                <FormField id="os-altura-cm" label="Altura (cm)">
                  <Input
                    id="os-altura-cm"
                    type="number"
                    step="0.1"
                    value={form.areaHeight}
                    onChange={(e) => update("areaHeight", e.target.value)}
                    className="font-mono"
                  />
                </FormField>
                <FormField id="os-cores-da-arte-pantone" label="Cores da Arte (Pantone)">
                  <Input
                    id="os-cores-da-arte-pantone"
                    placeholder="Pantone 186C, Pantone 300C…"
                    value={form.artColors}
                    onChange={(e) => update("artColors", e.target.value)}
                  />
                </FormField>
                <FormField id="os-resolu-o-dpi" label="Resolução (DPI)">
                  <Input
                    id="os-resolu-o-dpi"
                    type="number"
                    value={form.artDpi}
                    onChange={(e) => update("artDpi", e.target.value)}
                    className="font-mono"
                  />
                </FormField>
                <AssetVersionUpdateBanner
                  currentAssetId={form.artAssetId ?? null}
                  onUpdate={handleVersionUpdate}
                />
                <ArtUploadField
                  artFile={form.artFile}
                  artFileDataUrl={form.artFileDataUrl}
                  previewUrl={artPreviewUrl}
                  onUpload={handleArtUpload}
                  onRemove={removeArt}
                  uploading={uploading}
                  onPickFromDam={() => setDamPickerOpen(true)}
                />
              </div>
            </section>

            {/* Production */}
            <section className="bg-card rounded-xl border border-border p-6">
              <SectionTitle icon={Hash} title="Produção" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <FormField
                  id="os-quantidade-pe-as"
                  label="Quantidade (peças)"
                  required
                  error={errors.quantity}
                >
                  <Input
                    id="os-quantidade-pe-as"
                    type="number"
                    min="1"
                    placeholder="500"
                    value={form.quantity}
                    onChange={(e) => update("quantity", e.target.value)}
                    className="font-mono"
                  />
                </FormField>
                <FormField id="os-qtd-compra" label="Qtd. compra">
                  <Input
                    id="os-qtd-compra"
                    type="number"
                    min="1"
                    placeholder="Igual à quantidade"
                    value={form.qtdCompra}
                    onChange={(e) => update("qtdCompra", e.target.value)}
                    className="font-mono"
                  />
                </FormField>
                <FormField
                  id="os-qtd-liberada-para-personaliza-o"
                  label="Qtd. liberada para personalização"
                >
                  <Input
                    id="os-qtd-liberada-para-personaliza-o"
                    type="number"
                    min="1"
                    placeholder="Igual à quantidade"
                    value={form.qtdLiberada}
                    onChange={(e) => update("qtdLiberada", e.target.value)}
                    className="font-mono"
                  />
                </FormField>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-4 border-t border-border">
                <FormField id="os-material-de-evento" label="Material de Evento?">
                  <Switch
                    id="os-material-de-evento"
                    checked={form.materialEvento}
                    onCheckedChange={(v) => update("materialEvento", v)}
                  />
                </FormField>
                <FormField id="os-aprovar-1-pe-a" label="Aprovar 1ª Peça?">
                  <Switch
                    id="os-aprovar-1-pe-a"
                    checked={form.aprovarPrimeiraPeca}
                    onCheckedChange={(v) => update("aprovarPrimeiraPeca", v)}
                  />
                </FormField>
                <FormField id="os-faz-parte-de-kit" label="Faz Parte de Kit?">
                  <Switch
                    id="os-faz-parte-de-kit"
                    checked={form.fazParteKit}
                    onCheckedChange={(v) => update("fazParteKit", v)}
                  />
                </FormField>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-4 border-t border-border">
                <FormField
                  id="os-execu-o"
                  label="Execução"
                  hint="Define quem produz: o Fast grava ou a compra vai para o Supply."
                >
                  <Select
                    value={form.execucao || "nao-informada"}
                    onValueChange={(v) =>
                      update("execucao", v === "nao-informada" ? "" : (v as Execucao))
                    }
                  >
                    <SelectTrigger id="os-execu-o">
                      <SelectValue placeholder="Não informada" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="nao-informada">Não informada</SelectItem>
                      <SelectItem value="interna">{EXECUCAO_LABELS.interna}</SelectItem>
                      <SelectItem value="externa">{EXECUCAO_LABELS.externa}</SelectItem>
                    </SelectContent>
                  </Select>
                </FormField>
              </div>
            </section>

            {form.mockupImageUrl && (
              <section className="bg-card rounded-xl border border-border p-6">
                <SectionTitle icon={ImageIcon} title="Mockup aprovado" />
                <div className="rounded-lg overflow-hidden border border-border bg-muted/30">
                  <img
                    src={form.mockupImageUrl}
                    alt="Mockup aprovado"
                    className="w-full max-h-80 object-contain"
                  />
                </div>
              </section>
            )}

            <section className="bg-card rounded-xl border border-border p-6">
              <SectionTitle icon={MessageSquare} title="Observações técnicas" />
              <Textarea
                id="os-observacoes"
                aria-label="Observações"
                placeholder="Informações adicionais sobre acabamento, embalagem, tratamento de cores, cuidados especiais…"
                rows={4}
                value={form.observations}
                onChange={(e) => update("observations", e.target.value)}
              />
            </section>

            {editId && form.execucao === "externa" && (
              <EnvioSupplyPanel
                serviceOrderId={editId}
                execucao={form.execucao}
                marca={`${existingOrder?.updatedAt ?? ""}|${situacaoGravada}`}
              />
            )}

            {editId && <StatusHistoryPanel serviceOrderId={editId} />}

            <div className="flex justify-end pb-6">
              <Button
                className="gap-2"
                onClick={handleSave}
                disabled={saved || salvando}
                aria-busy={salvando}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />{" "}
                {salvando ? "Salvando…" : saved ? "Salvo" : "Salvar"}
              </Button>
            </div>
          </motion.div>
        </div>

        <PdfPreviewDialog
          open={previewOpen}
          onOpenChange={setPreviewOpen}
          pdfBlob={previewBlob}
          fileName={`${form.osNumber}.pdf`}
          aoSair={registrarOs}
        />
        <AssetPicker
          open={damPickerOpen}
          onOpenChange={setDamPickerOpen}
          defaultAssetType="art"
          onSelect={handlePickFromDam}
          title="Escolher arte da biblioteca"
        />
      </div>
      {dialogoSaida}
      <AlertDialog open={cancelandoStatus} onOpenChange={setCancelandoStatus}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar a OS {form.osNumber}?</AlertDialogTitle>
            <AlertDialogDescription>
              A ordem sai da produção. Você ainda poderá consultá-la na lista.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setCancelandoStatus(false);
                void handleChangeStatus("cancelada");
              }}
            >
              Cancelar OS
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

/**
 * Uma OS por formulário: trocar o `?edit=` monta outro. Reaproveitado, o formulário
 * mantinha os dados da OS anterior e salvava por cima da nova.
 */
const ServiceOrder = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const pedida = searchParams.get("edit");
  const [aberta, setAberta] = useState({ id: pedida, vez: 0 });
  const [alterado, setAlterado] = useState(false);
  // A OS que acabou de nascer neste formulário não é uma troca.
  const [criada, setCriada] = useState<string | null>(null);

  const mudou = pedida !== aberta.id;
  // Só o formulário em branco vira a OS criada; o de outra OS nunca é reaproveitado.
  const recemCriada = mudou && aberta.id === null && pedida !== null && pedida === criada;
  if (recemCriada) {
    // Vale uma vez: voltar depois para esta OS é uma troca como outra qualquer.
    setCriada(null);
    setAberta({ id: pedida, vez: aberta.vez });
  } else if (mudou && !alterado) setAberta({ id: pedida, vez: aberta.vez + 1 });

  return (
    <>
      <FormularioDaOs
        key={aberta.vez}
        editId={aberta.id}
        onAlterado={setAlterado}
        onCriada={setCriada}
      />
      {/* Busca rápida e notificação trocam de OS sem passar pela guarda de saída. */}
      <ConfirmDialog
        open={mudou && !recemCriada && alterado}
        onOpenChange={(abrir) => {
          if (abrir) return;
          const volta = aberta.id ? `?edit=${aberta.id}` : "";
          navigate(`/mockup/service-order${volta}`, { replace: true });
        }}
        title="Sair sem salvar esta ordem de serviço?"
        description="O que você alterou será perdido."
        confirmLabel="Descartar"
        cancelLabel="Continuar editando"
        variant="destructive"
        onConfirm={() => {
          setAlterado(false);
          setAberta({ id: pedida, vez: aberta.vez + 1 });
        }}
      />
    </>
  );
};

export default ServiceOrder;
