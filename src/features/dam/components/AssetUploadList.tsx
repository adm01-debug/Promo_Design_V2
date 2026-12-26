import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FileImage, FileType, X, Layers } from "lucide-react";
import type { FileEntry } from "../hooks/use-asset-upload-entries";
import { UPLOAD_PHASE_LABELS } from "../hooks/use-asset-upload";
import { formatPagesString } from "../lib/pdf-pages";
import { formatBytes } from "@/lib/format";
import { Spinner } from "@/components/ui/spinner";
import { plural } from "@/lib/plural";

interface Props {
  entries: FileEntry[];
  isUploading: boolean;
  onRemove: (id: string) => void;
  onChangePdfPage: (id: string, page: number) => void;
  onOpenPdfSelector: (id: string) => void;
  onResetAllPdfs: () => void;
}

export function AssetUploadList({
  entries,
  isUploading,
  onRemove,
  onChangePdfPage,
  onOpenPdfSelector,
  onResetAllPdfs,
}: Props) {
  if (entries.length === 0) return null;

  const eligiblePdfs = entries.filter(
    (e) => e.kind === "pdf" && e.status !== "done" && e.status !== "uploading",
  );
  const needsReset = eligiblePdfs.filter((e) => (e.pdfPage ?? 1) !== 1).length;

  return (
    <div className="space-y-4">
      {eligiblePdfs.length >= 2 && (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-caption text-muted-foreground">
            {eligiblePdfs.length} PDFs no lote
          </span>
          <Button
            type="button"
            variant="outline"
            size="xs"

            onClick={onResetAllPdfs}
            disabled={needsReset === 0}
            title={
              needsReset === 0
                ? "Todos os PDFs já usam a página 1"
                : `Usar página 1 em ${plural(needsReset, "PDF", "PDFs")}`
            }
          >
            Usar página 1 em todos
          </Button>
        </div>
      )}
      <ul className="space-y-2 max-h-56 overflow-y-auto">
        {entries.map((e) => (
          <li key={e.id} className="flex items-center gap-3 p-2 rounded-md border bg-card">
            {e.preview ? (
              <img src={e.preview} alt="" className="w-10 h-10 rounded object-cover bg-muted" />
            ) : e.previewLoading ? (
              <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                <Spinner size="sm" className="text-muted-foreground" />
              </div>
            ) : e.kind === "ai" || e.kind === "psd" ? (
              <div className="w-10 h-10 rounded bg-muted flex flex-col items-center justify-center">
                <FileType className="w-4 h-4 text-muted-foreground" />
                <span className="text-caption font-semibold text-muted-foreground uppercase mt-0.5">
                  {e.kind}
                </span>
              </div>
            ) : (
              <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                <FileImage className="w-5 h-5 text-muted-foreground" />
              </div>
            )}

            <div className="flex-1 min-w-0">
              <div className="text-sm truncate flex items-center gap-2">
                {e.file.name}
                {e.status === "done" && (
                  <Badge variant="secondary" className="text-caption">
                    ok
                  </Badge>
                )}
                {e.status === "error" && (
                  <Badge variant="destructive" className="text-caption">
                    erro
                  </Badge>
                )}
              </div>
              <div className="text-xs text-muted-foreground">
                {formatBytes(e.file.size)}
                {e.status === "uploading" && e.phase && (
                  <span className="ml-2 text-caption">{UPLOAD_PHASE_LABELS[e.phase]}</span>
                )}
              </div>

              {e.status === "uploading" && (
                <div
                  className="mt-1 h-1 w-full overflow-hidden rounded bg-muted"
                  role="progressbar"
                  aria-valuenow={Math.round(e.progress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={
                    e.phase
                      ? `${UPLOAD_PHASE_LABELS[e.phase]} — ${Math.round(e.progress)}%`
                      : `Enviando ${Math.round(e.progress)}%`
                  }
                >
                  <div
                    className="h-full bg-primary transition-[width]"
                    style={{ width: `${Math.min(100, Math.max(0, e.progress))}%` }}
                  />
                </div>
              )}

              {e.kind === "pdf" && e.status !== "done" && e.status !== "uploading" && (
                <div className="mt-1 space-y-0.5">
                  <div className="flex items-center gap-2 text-caption text-muted-foreground">
                    <Label htmlFor={`pdf-page-${e.id}`} className="m-0 text-caption">
                      Página da miniatura:
                    </Label>
                    <Input
                      id={`pdf-page-${e.id}`}
                      type="number"
                      min={1}
                      max={e.pdfPageCount || 9999}
                      value={e.pdfPage || ""}
                      onChange={(evt) => onChangePdfPage(e.id, parseInt(evt.target.value))}
                      className="h-9 w-14 px-2 text-caption"
                    />
                    {e.pdfPageCount && <span>de {e.pdfPageCount}</span>}
                    <Button
                      variant="ghost"
                      size="xs"
                      className="text-primary"
                      onClick={() => onOpenPdfSelector(e.id)}
                    >
                      <Layers className="w-4 h-4 shrink-0" />
                      {e.pdfPages && e.pdfPages.length > 1
                        ? `${e.pdfPages.length} selecionadas`
                        : "Selecionar…"}
                    </Button>
                  </div>
                  {e.pdfPages && e.pdfPages.length > 1 && (
                    <div className="text-caption text-muted-foreground truncate italic">
                      Páginas: {formatPagesString(e.pdfPages)}
                    </div>
                  )}
                  {e.pdfPageError && (
                    <div className="text-caption text-destructive">{e.pdfPageError}</div>
                  )}
                </div>
              )}
            </div>

            {e.status !== "uploading" && e.status !== "done" && (
              <Button
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-destructive"
                aria-label="Remover arquivo"
                onClick={() => onRemove(e.id)}
                disabled={isUploading}
              >
                <X className="w-4 h-4 shrink-0" />
              </Button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
