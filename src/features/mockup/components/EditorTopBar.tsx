import {
  Check,
  Download,
  FileText,
  Loader2,
  FileDown,
  PlusCircle,
  PanelRight,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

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
  isSaving?: boolean;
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
  isSaving,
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
          {isSaving !== undefined && (
            <div className="flex items-center gap-1.5 xl:ml-2 shrink-0">
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                  <span className="text-caption text-muted-foreground font-medium">
                    Salvando...
                  </span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-green-500" />
                  <span className="text-caption text-green-500 font-medium">Salvo na nuvem</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allApproved && (
            <span className="text-caption font-semibold text-green-400 bg-green-400/10 px-2 py-1 rounded-md flex items-center gap-1">
              <Check className="w-4 h-4 shrink-0" /> Todas as vistas aprovadas
            </span>
          )}

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 h-8 border-success/40 text-foreground hover:bg-success/10 hover:text-foreground"
                onClick={onOpenServiceOrder}
              >
                <PlusCircle className="w-4.5 h-4.5 text-success" /> Criar OS
              </Button>
            </TooltipTrigger>
            <TooltipContent>Importar dados para Ordem de Serviço</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 h-8"
                onClick={onExportPdf}
              >
                <FileText className="w-4.5 h-4.5" /> PDF de aprovação
              </Button>
            </TooltipTrigger>
            <TooltipContent>Gerar PDF para aprovação do cliente</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 h-8"
                onClick={onOpenApproval}
                disabled={isCreatingApproval}
              >
                {isCreatingApproval ? (
                  <Loader2 className="w-4.5 h-4.5 animate-spin" />
                ) : (
                  <Share2 className="w-4.5 h-4.5" />
                )}{" "}
                Enviar para aprovação
              </Button>
            </TooltipTrigger>
            <TooltipContent>Gerar link público para o cliente aprovar o mockup</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5 h-8"
                onClick={onExportArt}
              >
                <FileDown className="w-4.5 h-4.5" /> Arte final
              </Button>
            </TooltipTrigger>
            <TooltipContent>Exportar PDF técnico para produção</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                className="text-xs gap-1.5 h-8"
                onClick={onExportPng}
                disabled={isExporting}
              >
                {isExporting ? (
                  <Loader2 className="w-4.5 h-4.5 animate-spin" />
                ) : (
                  <Download className="w-4.5 h-4.5" />
                )}{" "}
                PNG HD
              </Button>
            </TooltipTrigger>
            <TooltipContent>Baixar imagem em alta resolução</TooltipContent>
          </Tooltip>

          {onTogglePanel && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 lg:hidden"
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
