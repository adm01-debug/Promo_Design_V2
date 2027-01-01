import { useState } from "react";
import { CheckCircle2, Copy, Eye, Download, Printer, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { STATUS_CONFIG, getNextStatuses } from "@/features/service-orders/hooks/use-service-orders";
import type { OsStatus } from "@/features/service-orders/hooks/use-service-orders";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { PageTitle } from "../../../components/PageHeader";

interface ServiceOrderTopBarProps {
  osNumber: string;
  editId: string | null;
  clientName?: string;
  productName?: string;
  currentStatus: OsStatus;
  /** Situação gravada no banco: é ela que diz quais passos podem ser escolhidos. */
  savedStatus: OsStatus;
  onChangeStatus: (s: OsStatus) => void;
  saved: boolean;
  onSave: () => void;
  onPreviewPdf: () => void;
  onPrint: () => void;
  onDownloadPdf: () => void;
  onDownloadFinalArt?: () => void;
}

const ServiceOrderTopBar = ({
  osNumber,
  editId,
  clientName,
  productName,
  currentStatus,
  savedStatus,
  onChangeStatus,
  saved,
  onSave,
  onPreviewPdf,
  onPrint,
  onDownloadPdf,
  onDownloadFinalArt,
}: ServiceOrderTopBarProps) => {
  const [copied, setCopied] = useState(false);

  const summary = [clientName, productName].filter(Boolean).join(" · ");
  // E059: só os próximos passos válidos a partir da situação gravada.
  const statusOpcoes = [
    savedStatus,
    ...getNextStatuses(savedStatus).filter((s) => s !== savedStatus),
  ];

  const handleCopyOs = () => {
    navigator.clipboard.writeText(osNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success("Número da OS copiado!");
  };

  return (
    <div className="sticky top-14 md:top-0 z-sticky bg-card/80 backdrop-blur-sm border-b border-border px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-3">
        <div className="min-w-0">
          <PageTitle>{editId ? osNumber : "Nova ordem de serviço"}</PageTitle>
          <div className="flex items-center gap-2 text-caption text-muted-foreground">
            {!editId && <span className="font-mono">{osNumber}</span>}
            {editId && (
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleCopyOs}
                className="inline-flex min-h-6 min-w-6 items-center justify-center coarse:min-h-11 coarse:min-w-11 hover:text-primary transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded"
                aria-label={copied ? "Número da OS copiado" : "Copiar número da OS"}
              >
                {copied ? (
                  <CheckCircle2 className="w-4 h-4 text-success" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
              </Button>
            )}
          </div>
          {editId && summary && (
            <p className="max-w-xs truncate text-sm text-muted-foreground" title={summary}>
              {summary}
            </p>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {editId && (
          <Select value={currentStatus} onValueChange={(v) => onChangeStatus(v as OsStatus)}>
            <SelectTrigger
              className={`w-40 h-9 text-sm font-medium ${STATUS_CONFIG[currentStatus].bg} ${STATUS_CONFIG[currentStatus].color}`}
              aria-label="Situação da OS"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {statusOpcoes.map((key) => (
                <SelectItem key={key} value={key}>
                  {STATUS_CONFIG[key].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Button size="sm" className="gap-2 text-xs" onClick={onSave} disabled={saved}>
          <CheckCircle2 className="w-4.5 h-4.5" /> {saved ? "Salvo" : "Salvar"}
        </Button>
        <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={onPreviewPdf}>
          <Eye className="w-4.5 h-4.5" /> Preview
        </Button>
        <Button variant="outline" size="sm" className="gap-2 text-xs" onClick={onPrint}>
          <Printer className="w-4.5 h-4.5" /> Imprimir
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2 text-xs">
              <Download className="w-4.5 h-4.5" /> Download{" "}
              <FileDown className="w-4.5 h-4.5 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onDownloadPdf} className="gap-2 text-xs">
              <Download className="w-4.5 h-4.5" /> Ordem de Serviço (PDF)
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDownloadFinalArt} className="gap-2 text-xs">
              <FileDown className="w-4.5 h-4.5" /> Arte Final Otimizada (PDF)
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
};

export default ServiceOrderTopBar;
