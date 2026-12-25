import { Check, Download, FileText, FileDown, PlusCircle, PanelRight, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Spinner } from "@/components/ui/spinner";

interface EditorTopBarProps {
  productName: string;
  allApproved: boolean;
  onExportPdf: () => void;
  onExportPng: () => void;
  onExportArt: () => void;
  onOpenServiceOrder: () => void;
  onOpenApproval: () => void;
  onTogglePanel?: () => void;
  isExporting: boolean;
  saveState?: "idle" | "saving" | "saved" | "error";
  isCreatingApproval?: boolean;
}

const EditorTopBar = ({
  productName,
  allApproved,
  onExportPdf,
  onExportPng,
  onExportArt,
  onOpenServiceOrder,
  onOpenApproval,
  onTogglePanel,
  isExporting,
  saveState,
  isCreatingApproval,
}: EditorTopBarProps) => {
  return (
    <TooltipProvider>
      <div
        className="min-h-12 bg-card border-b border-border flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 md:px-6 py-2 shrink-0"
        role="banner"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 md:flex-1 md:basis-96 md:flex-nowrap">
          <h1 className="text-title-sm font-display font-semibold text-foreground shrink-0">
            Editor Multivistas
          </h1>
          <span
            className="text-xs text-muted-foreground min-w-0 truncate"
            title={productName}
            aria-label={`Produto: ${productName}`}
          >
            {productName}
          </span>
          {saveState && saveState !== "idle" && (
            <span role="status" className="flex items-center gap-2 xl:ml-2 shrink-0">
              {saveState === "saving" ? (
                <>
                  <Spinner size="sm" className="text-muted-foreground" />
                  <span className="text-caption text-muted-foreground font-medium">
                    Salvando...
                  </span>
                </>
              ) : saveState === "saved" ? (
                <>
                  <Check className="w-4 h-4 text-success" />
                  <span className="text-caption text-success font-medium">
                    Salvo na nuvem
                  </span>
                </>
              ) : (
                <span className="text-caption text-destructive font-medium">
                  Não foi possível salvar
                </span>
              )}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allApproved && (
            <span className="text-caption font-semibold text-success bg-success/10 px-2 py-1 rounded-md flex items-center gap-1">
              <Check className="w-4 h-4 shrink-0" /> Todas as vistas aprovadas
            </span>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="xs"
                className="gap-2 border-success/40 text-foreground hover:bg-success/10 hover:text-foreground"
                onClick={onOpenServiceOrder}
              >
                <PlusCircle className="w-4.5 h-4.5 text-success" /> Criar OS
              </Button>
            </TooltipTrigger>
            <TooltipContent>Importar dados para Ordem de Serviço</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="xs" className="gap-2" onClick={onExportPdf}>
                <FileText className="w-4.5 h-4.5" /> PDF de aprovação
              </Button>
            </TooltipTrigger>
            <TooltipContent>Gerar PDF para aprovação do cliente</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="xs"
                className="gap-2"
                onClick={onOpenApproval}
                disabled={isCreatingApproval}
              >
                <Share2 className="w-4.5 h-4.5" /> Enviar para aprovação
              </Button>
            </TooltipTrigger>
            <TooltipContent>Gerar link público para o cliente aprovar o mockup</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="xs" className="gap-2" onClick={onExportArt}>
                <FileDown className="w-4.5 h-4.5" /> Arte final
              </Button>
            </TooltipTrigger>
            <TooltipContent>Exportar PDF técnico para produção</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="xs" className="gap-2" onClick={onExportPng} disabled={isExporting}>
                <Download className="w-4.5 h-4.5" /> PNG HD
              </Button>
            </TooltipTrigger>
            <TooltipContent>Baixar imagem em alta resolução</TooltipContent>
          </Tooltip>

          {onTogglePanel && (
            <Button
              variant="ghost"
              size="xs"
              className="p-0 lg:hidden"
              onClick={onTogglePanel}
              aria-label="Alternar painel lateral"
            >
              <PanelRight className="w-4 h-4 shrink-0" />
            </Button>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
};

export default EditorTopBar;
