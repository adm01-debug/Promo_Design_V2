import { Undo2, Redo2, Save, FileText, Download, ChevronDown, LayoutTemplate } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { PageTitle } from "../../../components/PageHeader";

interface MockupTopBarProps {
  step: "product" | "area" | "canvas";
  setStep: (s: "product" | "area" | "canvas") => void;
  hasProduct: boolean;
  hasArea: boolean;
  historyIdx: number;
  historyLength: number;
  undo: () => void;
  redo: () => void;
  isSaving: boolean;
  draftId: string | null;
  onSave: () => void;
  onSaveAsTemplate?: () => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  isExporting: boolean;
}

const MockupTopBar = ({
  step,
  setStep,
  hasProduct,
  hasArea,
  historyIdx,
  historyLength,
  undo,
  redo,
  isSaving,
  draftId,
  onSave,
  onSaveAsTemplate,
  onExportPdf,
  onExportPng,
  isExporting,
}: MockupTopBarProps) => {
  const pronto = hasProduct && hasArea;
  const motivo = !hasProduct
    ? "Escolha um produto para salvar e exportar."
    : "Escolha a área de gravação para exportar.";

  const podeIr = (s: "product" | "area" | "canvas") =>
    s === "product" || (s === "area" && hasProduct) || (s === "canvas" && hasArea);

  const motivoEtapa = (s: "product" | "area" | "canvas") => {
    if (podeIr(s)) return undefined;
    return s === "area" ? "Escolha um produto primeiro" : "Escolha a área primeiro";
  };

  return (
    <div className="min-h-12 bg-card border-b border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 md:px-6 py-2 shrink-0">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <PageTitle>Novo Mockup</PageTitle>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          {(["product", "area", "canvas"] as const).map((s, i) => (
            <span key={s} className="flex items-center gap-1">
              {i > 0 && <ChevronDown className="w-4 h-4 rotate-[-90deg]" />}
              <Button
                variant="ghost"
                size="xs"
                aria-current={step === s ? "step" : undefined}
                aria-pressed={step === s}
                disabled={!podeIr(s)}
                title={motivoEtapa(s)}
                onClick={() => setStep(s)}
                className={`px-2 py-1 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:text-muted-foreground ${
                  step === s ? "bg-primary/20 text-primary font-medium" : "hover:text-foreground"
                }`}
              >
                {i + 1}. {s === "product" ? "Produto" : s === "area" ? "Área" : "Canvas"}
              </Button>
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {step === "canvas" && (
          <>
            <Button
              variant="ghost"
              size="xs"
              className="gap-1"
              onClick={undo}
              disabled={historyIdx <= 0}
              aria-label="Desfazer"
              title="Desfazer"
            >
              <Undo2 className="w-4 h-4 shrink-0" />
            </Button>
            <Button
              variant="ghost"
              size="xs"
              className="gap-1"
              onClick={redo}
              disabled={historyIdx >= historyLength - 1}
              aria-label="Refazer"
              title="Refazer"
            >
              <Redo2 className="w-4 h-4 shrink-0" />
            </Button>
            <div className="w-px h-5 bg-border" />
          </>
        )}
        {onSaveAsTemplate && step === "canvas" && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="xs"
                  className="gap-2 border border-dashed border-primary/40 text-primary"
                  onClick={onSaveAsTemplate}
                  disabled={isSaving}
                >
                  <LayoutTemplate className="w-4.5 h-4.5" /> Salvar como modelo
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                Salva este mockup na galeria de templates para reutilização em novos pedidos
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
        {!pronto && (
          <span id="motivo-acoes" className="text-caption text-muted-foreground hidden lg:inline">
            {motivo}
          </span>
        )}
        <Button
          variant="ghost"
          size="xs"
          className="gap-2"
          onClick={onSave}
          disabled={!hasProduct || isSaving}
          aria-describedby={!pronto ? "motivo-acoes" : undefined}
        >
          <Save className="w-4.5 h-4.5" /> {draftId ? "Atualizar" : "Salvar"}
        </Button>
        <Button
          variant="outline"
          size="xs"
          className="gap-2"
          onClick={onExportPdf}
          disabled={!pronto}
          aria-describedby={!pronto ? "motivo-acoes" : undefined}
        >
          <FileText className="w-4.5 h-4.5" /> PDF
        </Button>
        <Button
          size="xs"
          className="gap-2"
          onClick={onExportPng}
          disabled={!pronto || isExporting}
          aria-describedby={!pronto ? "motivo-acoes" : undefined}
        >
          <Download className="w-4.5 h-4.5" /> PNG HD
        </Button>
      </div>
    </div>
  );
};

export default MockupTopBar;
