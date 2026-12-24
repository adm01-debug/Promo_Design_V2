import {
  Check,
  Download,
  FileText,
  Loader2,
  ChevronLeft,
  FileDown,
  PlusCircle,
  PanelRight,
  Share2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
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
  const navigate = useNavigate();

  return (
    <TooltipProvider>
      <div
        className="h-12 bg-card border-b border-border flex items-center justify-between px-4 shrink-0"
        role="banner"
      >
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 text-xs gap-1"
            onClick={() => navigate(-1)}
            aria-label="Voltar para página anterior"
          >
            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" /> Voltar
          </Button>
          <div className="w-px h-5 bg-border" aria-hidden="true" />
          <h1 className="text-sm font-semibold text-foreground">Editor Multivistas</h1>
          <span
            className="text-xs text-muted-foreground font-mono"
            aria-label={`Produto: ${productName}`}
          >
            {productName}
          </span>
          {isSaving !== undefined && (
            <div className="flex items-center gap-1.5 xl:ml-2">
              {isSaving ? (
                <>
                  <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />
                  <span className="text-caption text-muted-foreground font-medium">
                    Salvando...
                  </span>
                </>
              ) : (
                <>
                  <Check className="w-3 h-3 text-green-500" />
                  <span className="text-caption text-green-500 font-medium">Salvo na nuvem</span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          {allApproved && (
            <span className="text-caption font-semibold text-green-400 bg-green-400/10 px-2 py-1 rounded-md flex items-center gap-1">
              <Check className="w-3 h-3" /> Todas as vistas aprovadas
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
                <PlusCircle className="w-3.5 h-3.5 text-success" /> CRIAR O.S.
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
                <FileText className="w-3.5 h-3.5" /> PDF APROVAÇÃO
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
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Share2 className="w-3.5 h-3.5" />
                )}{" "}
                APROVAR CLIENTE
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
                <FileDown className="w-3.5 h-3.5" /> ARTE FINAL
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
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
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
              <PanelRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </TooltipProvider>
  );
};

export default EditorTopBar;
