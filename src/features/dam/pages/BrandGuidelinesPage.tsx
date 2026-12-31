import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Trash2,
  Save,
  Sparkles,
  Download,
  Copy,
  History as HistoryIcon,
  Share2,
  Check,
  X,
  AlertTriangle,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
import { useOrganizations } from "@/hooks/use-organization";
import { useRegistrarSaida } from "@/hooks/use-registrar-saida";
import ErrorState from "@/components/ErrorState";
import { useClients } from "@/features/clients/hooks/use-clients";
import { useBrandGuidelines, type ColorEntry, type FontEntry } from "../hooks/use-brand-guidelines";
import { createBrandShareLink } from "../lib/brand-share";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useAssets, type Asset } from "../hooks/use-assets";
import { AssetThumbnail } from "../components/AssetThumbnail";
import { AssetPicker } from "..";
import { BrandPreviewCard } from "../components/BrandPreviewCard";
import { BrandApplicationPreview } from "../components/BrandApplicationPreview";
import { usePageTitle } from "@/hooks/use-page-title";
import { RuleChips } from "../components/RuleChips";
import { generateBrandKitPdf } from "../lib/brand-kit-pdf";
import { getAssetSignedUrl } from "../lib/asset-urls";
import { wcagBoth, normalizeHex, isValidHex } from "../lib/color-contrast";
import { copyHexToClipboard } from "../lib/copy-hex";
import { cn } from "@/lib/utils";
import { useGoogleFonts } from "../lib/google-fonts-loader";
import { useDebounce } from "@/hooks/use-debounce";
import { toast } from "sonner";
import {
  useBrandGuidelinesInfer,
  type InferredGuidelines,
} from "../hooks/use-brand-guidelines-infer";
import { BrandGuidelinesInferDialog } from "../components/BrandGuidelinesInferDialog";
import { BrandGuidelinesInferHistoryPanel } from "../components/BrandGuidelinesInferHistoryPanel";
import {
  useMarkInferHistoryApplied,
  type InferHistoryRow,
} from "../hooks/use-brand-guidelines-infer";
import { Skeleton } from "@/components/ui/skeleton";
import { useUnsavedGuard } from "@/hooks/use-unsaved-guard";
import { plural } from "@/lib/plural";
import { mensagemErro } from "@/lib/mensagem-erro";
import { AVISO_PDF, comPrazo, PDF_TIMEOUT_MS } from "@/lib/pdf-prazo";

function FontLivePreview({ name }: { name: string }) {
  const debounced = useDebounce(name.trim(), 300);
  const { loaded } = useGoogleFonts(debounced ? [debounced] : []);
  if (!debounced) return null;
  const status = loaded[debounced.toLowerCase()];
  const notFound = status === false;
  return (
    <div className="flex items-center gap-2 pl-1">
      <span
        className="text-base text-muted-foreground"
        style={{ fontFamily: `"${debounced}", sans-serif` }}
      >
        Aa Bb Cc 0123 — {debounced}
      </span>
      {notFound && (
        <span className="px-2 .5 rounded bg-destructive/10 text-destructive border border-destructive/30">
          Fonte não encontrada no Google Fonts
        </span>
      )}
    </div>
  );
}

function ColorList({
  title,
  list,
  setList,
  editable,
}: {
  title: string;
  list: ColorEntry[];
  setList: (l: ColorEntry[]) => void;
  editable: boolean;
}) {
  const copyHex = (hex: string) => copyHexToClipboard(hex);
  const updateHex = (i: number, raw: string) => {
    const next = [...list];
    next[i] = { ...list[i], hex: raw };
    setList(next);
  };
  const commitHex = (i: number) => {
    const current = list[i].hex;
    const normalized = normalizeHex(current);
    if (!isValidHex(normalized)) {
      toast.error(`HEX inválido: ${current}`);
      const next = [...list];
      next[i] = { ...list[i], hex: "#000000" };
      setList(next);
      return;
    }
    if (normalized !== current) {
      const next = [...list];
      next[i] = { ...list[i], hex: normalized };
      setList(next);
    }
  };
  return (
    <TooltipProvider delayDuration={150}>
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">{title}</h2>
          {editable && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setList([...list, { name: "", hex: "#000000" }])}
              aria-label={`Adicionar cor em ${title}`}
            >
              <Plus className="w-4 h-4 shrink-0" />
            </Button>
          )}
        </div>
        <div className="space-y-2">
          {list.map((c, i) => {
            const valid = isValidHex(c.hex);
            const safeHex = valid ? c.hex : "#000000";
            const w = wcagBoth(safeHex);
            return (
              <div key={i} className="space-y-1">
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={safeHex}
                    disabled={!editable}
                    aria-label={`Selecionar cor ${c.name || c.hex.toUpperCase()}`}
                    onChange={(e) => {
                      const next = [...list];
                      next[i] = { ...c, hex: e.target.value.toUpperCase() };
                      setList(next);
                    }}
                    className="w-10 h-10 rounded border border-border cursor-pointer shrink-0"
                  />
                  <Input
                    value={c.name}
                    disabled={!editable}
                    aria-label={`Nome da cor ${i + 1} em ${title}`}
                    placeholder="Nome (ex: Marca primária)"
                    onChange={(e) => {
                      const next = [...list];
                      next[i] = { ...c, name: e.target.value };
                      setList(next);
                    }}
                  />
                  <Input
                    value={c.hex}
                    disabled={!editable}
                    aria-invalid={!valid}
                    aria-label={`HEX da cor ${c.name || `#${i + 1}`} em ${title}`}
                    className={cn(
                      "w-28 font-mono uppercase",
                      !valid && "border-destructive focus-visible:ring-destructive",
                    )}
                    placeholder="#RRGGBB"
                    maxLength={7}
                    onChange={(e) => updateHex(i, e.target.value)}
                    onBlur={() => commitHex(i)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitHex(i);
                      }
                    }}
                  />
                  <Button
                    size="icon"
                    variant="ghost"
                    type="button"
                    onClick={() => copyHex(c.hex)}
                    title={`Copiar ${c.hex.toUpperCase()}`}
                    aria-label={`Copiar HEX ${c.hex.toUpperCase()}${c.name ? ` (${c.name})` : ""}`}
                  >
                    <Copy className="w-4 h-4 shrink-0" />
                  </Button>
                  {editable && (
                    <Button
                      size="icon"
                      variant="ghost"
                      type="button"
                      onClick={() => setList(list.filter((_, idx) => idx !== i))}
                      aria-label={`Remover cor ${c.name || c.hex.toUpperCase()}`}
                      title="Remover cor"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                    </Button>
                  )}
                </div>
                <p className="flex items-center gap-1 pl-12 text-xs text-muted-foreground">
                  {valid ? (
                    w.ratioWhite >= 4.5 ? (
                      <>
                        <Check className="w-4 h-4 text-success-text" aria-hidden="true" />
                        Texto branco: lê bem
                      </>
                    ) : (
                      <>
                        <X className="w-4 h-4 text-destructive" aria-hidden="true" />
                        Texto branco: não lê
                      </>
                    )
                  ) : (
                    <>Cor inválida</>
                  )}
                </p>
              </div>
            );
          })}
          {list.length === 0 && (
            <div className="text-xs text-muted-foreground">Nenhuma cor adicionada.</div>
          )}
        </div>
      </Card>
    </TooltipProvider>
  );
}

export default function BrandGuidelinesPage() {
  const { clientId } = useParams<{ clientId: string }>();
  const { currentOrgId, can } = useOrganizations();
  const registrarSaida = useRegistrarSaida();
  const { clients } = useClients(currentOrgId);
  const {
    guidelines,
    isLoading,
    upsert,
    isError: guidelinesError,
    refetch: refetchGuidelines,
  } = useBrandGuidelines(currentOrgId, clientId ?? null);
  const { assets } = useAssets(currentOrgId, { clientId, assetType: "logo" });

  const client = clients.find((c) => c.id === clientId) ?? null;
  usePageTitle(client ? `Guia da marca: ${client.name}` : clientId ? null : "Guia da marca");

  const [primary, setPrimary] = useState<ColorEntry[]>([]);
  const [secondary, setSecondary] = useState<ColorEntry[]>([]);
  const [fonts, setFonts] = useState<FontEntry[]>([]);
  const [doRules, setDoRules] = useState<string>("");
  const [dontRules, setDontRules] = useState<string>("");
  const [logoId, setLogoId] = useState<string | null>(null);
  const [notes, setNotes] = useState<string>("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [avisoExportacao, setAvisoExportacao] = useState<string | null>(null);
  const [inferOpen, setInferOpen] = useState(false);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [proposal, setProposal] = useState<InferredGuidelines | null>(null);
  const [assetsUsed, setAssetsUsed] = useState(0);
  const [currentHistoryId, setCurrentHistoryId] = useState<string | null>(null);
  const infer = useBrandGuidelinesInfer();
  const markApplied = useMarkInferHistoryApplied();

  const runInfer = async () => {
    if (!clientId) return;
    setInferOpen(true);
    setProposal(null);
    try {
      const res = await infer.mutateAsync({ client_id: clientId });
      setProposal(res.proposal);
      setAssetsUsed(res.assets_used);
      setCurrentHistoryId(res.history_id);
      if (res.assets_used === 0) {
        toast.warning("Nenhum asset visual disponível para análise deste cliente");
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Falha ao gerar proposta";
      toast.error(msg);
      setInferOpen(false);
    }
  };

  const applyProposal = (selected: InferredGuidelines) => {
    // Merge into local state (dedupe by hex/name). User still clicks "Salvar".
    const dedupeColors = (existing: ColorEntry[], incoming: ColorEntry[]) => {
      const seen = new Set(existing.map((c) => normalizeHex(c.hex)));
      const merged = [...existing];
      for (const c of incoming) {
        const key = normalizeHex(c.hex);
        if (!seen.has(key)) {
          seen.add(key);
          merged.push({ ...c, hex: key });
        }
      }
      return merged;
    };
    const dedupeFonts = (existing: FontEntry[], incoming: FontEntry[]) => {
      const seen = new Set(existing.map((f) => f.name.trim().toLowerCase()));
      const merged = [...existing];
      for (const f of incoming) {
        const key = f.name.trim().toLowerCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          merged.push(f);
        }
      }
      return merged;
    };
    const dedupeRules = (existing: string[], incoming: string[]) => {
      const seen = new Set(existing.map((r) => r.toLowerCase()));
      const merged = [...existing];
      for (const r of incoming) {
        if (!seen.has(r.toLowerCase())) {
          seen.add(r.toLowerCase());
          merged.push(r);
        }
      }
      return merged;
    };

    setPrimary((p) => dedupeColors(p, selected.primary_colors));
    setSecondary((p) => dedupeColors(p, selected.secondary_colors));
    setFonts((p) => dedupeFonts(p, selected.fonts));
    setDoRules((prev) => {
      const list = prev
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      return dedupeRules(list, selected.do_rules).join("\n");
    });
    setDontRules((prev) => {
      const list = prev
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      return dedupeRules(list, selected.dont_rules).join("\n");
    });
    setInferOpen(false);
    if (currentHistoryId && clientId) {
      markApplied.mutate({
        history_id: currentHistoryId,
        client_id: clientId,
        selection: selected,
      });
    }
    toast.success("Proposta aplicada. Revise e clique em Salvar para persistir.");
  };

  const handleReviewHistory = (row: InferHistoryRow) => {
    setProposal(row.proposal);
    setAssetsUsed(row.assets_used);
    setCurrentHistoryId(row.id);
    setInferOpen(true);
  };

  // O prazo do PDF vem de um trabalhador (o jsPDF travado congela a tela inteira).
  useEffect(() => {
    const aoEstourar = (e: Event) => {
      setAvisoExportacao((e as CustomEvent<string>).detail);
      setIsExporting(false);
    };
    window.addEventListener(AVISO_PDF, aoEstourar);
    return () => window.removeEventListener(AVISO_PDF, aoEstourar);
  }, []);

  useEffect(() => {
    if (!guidelines) return;
    setPrimary(guidelines.primary_colors);
    setSecondary(guidelines.secondary_colors);
    setFonts(guidelines.fonts);
    setDoRules(guidelines.do_rules.join("\n"));
    setDontRules(guidelines.dont_rules.join("\n"));
    setLogoId(guidelines.logo_asset_id);
    setNotes(guidelines.notes ?? "");
  }, [guidelines]);

  // Mesma conversão do useEffect acima: compara o que está na tela com o que está salvo.
  // Sem guia salva, guidelines é null e a comparação é com os valores vazios iniciais.
  const alterado =
    !isLoading &&
    JSON.stringify({ primary, secondary, fonts, doRules, dontRules, logoId, notes }) !==
      JSON.stringify({
        primary: guidelines?.primary_colors ?? [],
        secondary: guidelines?.secondary_colors ?? [],
        fonts: guidelines?.fonts ?? [],
        doRules: (guidelines?.do_rules ?? []).join("\n"),
        dontRules: (guidelines?.dont_rules ?? []).join("\n"),
        logoId: guidelines?.logo_asset_id ?? null,
        notes: guidelines?.notes ?? "",
      });
  const { dialogo: dialogoSaida } = useUnsavedGuard({
    alterado,
    titulo: "Sair sem salvar o guia da marca?",
  });

  const editable = can(["owner", "admin", "designer"]);
  const logoAsset = assets.find((a) => a.id === logoId) ?? null;

  const handleSave = async () => {
    const normalizeList = (l: ColorEntry[]) =>
      l.map((c) => ({ ...c, hex: normalizeHex(c.hex) })).filter((c) => isValidHex(c.hex));
    const cleanPrimary = normalizeList(primary);
    const cleanSecondary = normalizeList(secondary);
    const dropped =
      primary.length - cleanPrimary.length + (secondary.length - cleanSecondary.length);
    if (dropped > 0) {
      toast.warning(
        `${plural(dropped, "cor com HEX inválido foi ignorada", "cores com HEX inválido foram ignoradas")}`,
      );
    }
    setPrimary(cleanPrimary);
    setSecondary(cleanSecondary);
    await upsert.mutateAsync({
      primary_colors: cleanPrimary,
      secondary_colors: cleanSecondary,
      fonts,
      do_rules: doRules
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      dont_rules: dontRules
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      logo_asset_id: logoId,
      notes: notes || null,
    });
    toast.success("Brand guidelines salvas");
  };

  const handleShare = async () => {
    if (isSharing) return;
    if (!guidelines || !currentOrgId) return;
    setShareOpen(true);
    setShareLink(null);
    setIsSharing(true);
    try {
      const { url } = await createBrandShareLink(guidelines, currentOrgId);
      setShareLink(url);
    } catch (err) {
      setShareOpen(false);
      const msg = err instanceof Error ? err.message : "Erro ao criar link de compartilhamento";
      toast.error(msg);
    } finally {
      setIsSharing(false);
    }
  };

  const doList = doRules
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const dontList = dontRules
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const removeDo = (idx: number) => {
    setDoRules(doList.filter((_, i) => i !== idx).join("\n"));
  };
  const removeDont = (idx: number) => {
    setDontRules(dontList.filter((_, i) => i !== idx).join("\n"));
  };
  const addDo = (rule: string) => {
    if (doList.some((r) => r.toLowerCase() === rule.toLowerCase())) return;
    setDoRules([...doList, rule].join("\n"));
  };
  const addDont = (rule: string) => {
    if (dontList.some((r) => r.toLowerCase() === rule.toLowerCase())) return;
    setDontRules([...dontList, rule].join("\n"));
  };

  const handleExportPdf = async () => {
    if (
      !(await registrarSaida({
        tipo: "manual_da_marca",
        registro: clientId,
        detalhe: client?.name,
      }))
    )
      return;
    setAvisoExportacao(null);
    setIsExporting(true);
    const tId = toast.loading("Gerando PDF…");
    try {
      let logoDataUrl: string | null = null;
      if (logoAsset) {
        try {
          const url = await getAssetSignedUrl(logoAsset.file_path);
          if (url) {
            const blob = await (await fetch(url)).blob();
            logoDataUrl = await new Promise<string>((resolve) => {
              const r = new FileReader();
              r.onloadend = () => resolve(r.result as string);
              r.readAsDataURL(blob);
            });
          }
        } catch {
          // ignore
        }
      }
      const { resultado, cancelar } = comPrazo(
        () =>
          generateBrandKitPdf({
            clientName: client?.name ?? "Cliente",
            primary,
            secondary,
            fonts,
            doRules: doList,
            dontRules: dontList,
            notes,
            logoDataUrl,
          }),
        PDF_TIMEOUT_MS,
        "Tente de novo com o guia mais curto.",
      );
      const pdf = await resultado;
      cancelar();
      const safe = (client?.name ?? "cliente").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const date = new Date().toISOString().slice(0, 10);
      pdf.save(`brand-kit-${safe}-${date}.pdf`);
      toast.success("Brand kit exportado", { id: tId });
    } catch (err) {
      console.error(err);
      toast.error(mensagemErro(err, "gerar o PDF"), { id: tId });
    } finally {
      setIsExporting(false);
    }
  };

  if (!currentOrgId || !clientId) {
    return (
      <div className="p-6 text-sm text-muted-foreground">Cliente/organização não definido.</div>
    );
  }

  if (guidelinesError) {
    return (
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <ErrorState
          size="page"
          title="N\u00e3o foi poss\u00edvel carregar o guia da marca"
          onRetry={() => void refetchGuidelines()}
        />
      </div>
    );
  }

  return (
    <>
      <div className="p-6 space-y-6 max-w-4xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-title font-semibold">Guia da marca</h1>
            <p className="text-sm text-muted-foreground">
              Identidade visual {client?.name ? `de ${client.name}` : "do cliente"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {editable && (
              <Button variant="outline" onClick={runInfer} disabled={infer.isPending}>
                <Sparkles className="w-4 h-4 " />
                Sugerir com IA
              </Button>
            )}
            <Button variant="outline" onClick={handleExportPdf} disabled={isExporting}>
              <Download className="w-4 h-4 " />
              Exportar PDF
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link to={`/clients/${clientId}/brand/history`}>
                <HistoryIcon className="w-4 h-4 " /> Histórico
              </Link>
            </Button>
            {editable && (
              <Button variant="outline" onClick={handleShare} disabled={!guidelines || isSharing}>
                <Share2 className="w-4 h-4 " />
                Compartilhar
              </Button>
            )}
            {alterado && <span className="text-caption text-warning">Alterações não salvas</span>}
            {editable && (
              <Button onClick={handleSave} disabled={upsert.isPending || isLoading}>
                <Save className="w-4 h-4 " /> Salvar
              </Button>
            )}
          </div>
        {avisoExportacao && (
          <Alert variant="destructive" role="alert">
            <AlertTriangle className="w-4 h-4 " />
            <AlertTitle>Não foi possível gerar o PDF</AlertTitle>
            <AlertDescription className="flex items-center justify-between gap-3">
              <span>{avisoExportacao}</span>
              <Button variant="outline" size="sm" onClick={() => setAvisoExportacao(null)}>
                Fechar
              </Button>
            </AlertDescription>
          </Alert>
        )}
        </div>

        {isLoading ? (
          <div className="space-y-4" role="status" aria-busy="true">
            <span className="sr-only">Carregando guia da marca</span>
            <Skeleton className="h-8 w-64" />
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
        ) : !guidelines ? (
          <Card className="p-6 border-dashed text-center text-muted-foreground">
            <Sparkles className="w-8 h-8 mx-auto mb-2 text-primary" />
            <p className="text-sm">
              Nenhuma brand guideline salva ainda. Preencha os campos abaixo e clique em
              <span className="font-semibold"> Salvar</span> para criar.
            </p>
          </Card>
        ) : null}

        <Card className="p-4">
          <h2 className="font-semibold mb-3">Logo principal</h2>
          {logoAsset ? (
            <div className="flex items-center gap-4">
              <AssetThumbnail
                asset={logoAsset}
                className="w-24 h-24 rounded border border-border"
              />
              <div className="flex-1">
                <div className="font-medium">{logoAsset.name}</div>
                <div className="text-xs text-muted-foreground">v{logoAsset.version}</div>
              </div>
              {editable && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
                    Trocar
                  </Button>
                  <Button
                    aria-label="Remover logo"
                    title="Remover logo"
                    variant="ghost"
                    size="sm"
                    onClick={() => setLogoId(null)}
                  >
                    <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Button>
                </>
              )}
            </div>
          ) : (
            editable && (
              <Button variant="outline" onClick={() => setPickerOpen(true)}>
                <Plus className="w-4 h-4 " /> Selecionar logo da biblioteca
              </Button>
            )
          )}
        </Card>

        <ColorList
          title="Cores primárias"
          list={primary}
          setList={setPrimary}
          editable={editable}
        />
        <ColorList
          title="Cores secundárias"
          list={secondary}
          setList={setSecondary}
          editable={editable}
        />

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold">Fontes</h2>
            {editable && (
              <Button
                aria-label="Adicionar fonte"
                title="Adicionar fonte"
                size="sm"
                variant="ghost"
                onClick={() => setFonts([...fonts, { name: "", usage: "", source: "" }])}
              >
                <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
            )}
          </div>
          <div className="space-y-2">
            {fonts.map((f, i) => (
              <div key={i} className="space-y-2">
                <div className="grid grid-cols-12 gap-2 items-center">
                  <Input
                    className="col-span-12 sm:col-span-4"
                    aria-label={`Nome da fonte ${i + 1}`}
                    placeholder="Nome (ex: Playfair Display)"
                    value={f.name}
                    disabled={!editable}
                    onChange={(e) => {
                      const next = [...fonts];
                      next[i] = { ...f, name: e.target.value };
                      setFonts(next);
                    }}
                  />
                  <Input
                    className="col-span-12 sm:col-span-3"
                    aria-label={`Uso da fonte ${i + 1}`}
                    placeholder="Uso (ex: Títulos)"
                    value={f.usage ?? ""}
                    disabled={!editable}
                    onChange={(e) => {
                      const next = [...fonts];
                      next[i] = { ...f, usage: e.target.value };
                      setFonts(next);
                    }}
                  />
                  <Input
                    className="col-span-12 sm:col-span-4"
                    aria-label={`Link da fonte ${i + 1}`}
                    placeholder="Fonte/link"
                    value={f.source ?? ""}
                    disabled={!editable}
                    onChange={(e) => {
                      const next = [...fonts];
                      next[i] = { ...f, source: e.target.value };
                      setFonts(next);
                    }}
                  />
                  {editable && (
                    <Button
                      className="col-span-12 sm:col-span-1"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remover fonte ${f.name}`}
                      onClick={() => setFonts(fonts.filter((_, idx) => idx !== i))}
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                    </Button>
                  )}
                </div>
                <FontLivePreview name={f.name} />
              </div>
            ))}
            {fonts.length === 0 && (
              <div className="text-xs text-muted-foreground">Nenhuma fonte adicionada.</div>
            )}
          </div>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-success font-semibold">A fazer</p>
              <span className="text-xs text-muted-foreground">({doList.length})</span>
            </div>
            <RuleChips
              items={doList}
              variant="do"
              editable={editable}
              onRemove={removeDo}
              onAdd={editable ? addDo : undefined}
            />
            {editable && (
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="xs" className="-ml-2 text-muted-foreground">
                    <ChevronDown className="w-4 h-4 " />
                    Editar em massa (texto)
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 pt-2">
                  <Textarea
                    aria-label="O que fazer com a marca"
                    value={doRules}
                    onChange={(e) => setDoRules(e.target.value)}
                    rows={6}
                    placeholder="Use sempre o logo em fundo branco…"
                  />
                  <p className="text-caption text-muted-foreground">
                    Uma regra por linha. As mudanças são aplicadas automaticamente.
                  </p>
                </CollapsibleContent>
              </Collapsible>
            )}
          </Card>
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-destructive font-semibold">A evitar</p>
              <span className="text-xs text-muted-foreground">({dontList.length})</span>
            </div>
            <RuleChips
              items={dontList}
              variant="dont"
              editable={editable}
              onRemove={removeDont}
              onAdd={editable ? addDont : undefined}
            />
            {editable && (
              <Collapsible>
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="xs" className="-ml-2 text-muted-foreground">
                    <ChevronDown className="w-4 h-4 " />
                    Editar em massa (texto)
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 pt-2">
                  <Textarea
                    aria-label="O que evitar com a marca"
                    value={dontRules}
                    onChange={(e) => setDontRules(e.target.value)}
                    rows={6}
                    placeholder="Não distorça o logo…"
                  />
                  <p className="text-caption text-muted-foreground">
                    Uma regra por linha. As mudanças são aplicadas automaticamente.
                  </p>
                </CollapsibleContent>
              </Collapsible>
            )}
          </Card>
        </div>

        <Card className="p-4">
          <Label htmlFor="diretrizes-notas">Notas adicionais</Label>
          <Textarea
            id="diretrizes-notas"
            value={notes}
            disabled={!editable}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            className="mt-2"
          />
        </Card>

        <AssetPicker
          open={pickerOpen}
          onOpenChange={setPickerOpen}
          clientId={clientId}
          defaultAssetType="logo"
          lockClient
          onSelect={(a: Asset) => setLogoId(a.id)}
        />

        <BrandGuidelinesInferDialog
          open={inferOpen}
          onOpenChange={setInferOpen}
          loading={infer.isPending}
          proposal={proposal}
          assetsUsed={assetsUsed}
          current={{
            primary_colors: primary,
            secondary_colors: secondary,
            fonts,
            do_rules: doList,
            dont_rules: dontList,
          }}
          onApply={applyProposal}
          onRegenerate={runInfer}
        />

        <Dialog open={shareOpen} onOpenChange={setShareOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Compartilhar marca</DialogTitle>
              <DialogDescription>
                Qualquer pessoa com o link pode visualizar a marca publicamente. Trate o link como
                público e não o compartilhe fora do combinado com o cliente.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-3 py-3">
              <Label htmlFor="share-link">Link público</Label>
              <div className="flex gap-2">
                <Input
                  id="share-link"
                  readOnly
                  value={
                    shareLink ?? (isSharing ? "Gerando link…" : "Não foi possível gerar o link")
                  }
                  aria-label="Link público da marca"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => {
                    if (!shareLink) return;
                    void navigator.clipboard.writeText(shareLink);
                    toast.success("Link copiado");
                  }}
                  disabled={!shareLink}
                  aria-label="Copiar link"
                >
                  <Copy className="h-4 w-4 shrink-0" />
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <div className="pt-4">
          <BrandGuidelinesInferHistoryPanel
            clientId={clientId ?? null}
            onReview={handleReviewHistory}
          />
        </div>

        <div className="pt-4">
          <h3 className="text-section font-semibold mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" /> Aplicação visual da identidade
          </h3>
          <Tabs defaultValue="card">
            <TabsList>
              <TabsTrigger value="card">Card de marca</TabsTrigger>
              <TabsTrigger value="application">Aplicação completa</TabsTrigger>
            </TabsList>
            <TabsContent value="card" className="mt-4">
              <BrandPreviewCard
                clientName={client?.name ?? "Cliente"}
                primary={primary}
                secondary={secondary}
                fonts={fonts}
                logo={logoAsset}
              />
            </TabsContent>
            <TabsContent value="application" className="mt-4">
              <BrandApplicationPreview
                clientName={client?.name ?? "Cliente"}
                primary={primary}
                secondary={secondary}
                fonts={fonts}
                logo={logoAsset}
              />
            </TabsContent>
          </Tabs>
        </div>
      </div>
      {dialogoSaida}
    </>
  );
}
