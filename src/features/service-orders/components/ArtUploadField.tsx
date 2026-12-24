import { useRef } from "react";
import { Upload, X, FileImage, Loader2, Library } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { UPLOAD_TOO_LARGE_MESSAGE, exceedsUploadLimit } from "@/lib/upload-limits";

interface ArtUploadFieldProps {
  artFile: string;
  artFileDataUrl: string;
  /** URL resolvida para exibição (assinatura nova, blob local ou base64 legado). */
  previewUrl?: string;
  onUpload: (file: File) => void;
  onRemove: () => void;
  uploading?: boolean;
  onPickFromDam?: () => void;
}

const ArtUploadField = ({
  artFile,
  artFileDataUrl,
  previewUrl,
  onUpload,
  onRemove,
  uploading,
  onPickFromDam,
}: ArtUploadFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const previewSrc = previewUrl || artFileDataUrl;
  // Sem URL resolvida (assinatura expirada) nem base64: não quebra <img> com o caminho.
  const showPreview = previewSrc.startsWith("data:") || /^(https?:|blob:)/i.test(previewSrc);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) {
      if (exceedsUploadLimit(f)) {
        toast.error(UPLOAD_TOO_LARGE_MESSAGE);
        return;
      }
      onUpload(f);
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const f = e.dataTransfer.files[0];
    if (f) {
      if (exceedsUploadLimit(f)) {
        toast.error(UPLOAD_TOO_LARGE_MESSAGE);
        return;
      }
      onUpload(f);
    }
  };

  return (
    <div className="md:col-span-2">
      <div className="flex items-center justify-between mb-2">
        <Label className="text-xs text-muted-foreground">Arquivo da Arte</Label>
        {onPickFromDam && !artFileDataUrl && !artFile && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1.5"
            onClick={onPickFromDam}
          >
            <Library className="w-4 h-4 shrink-0" /> Escolher do DAM
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.ai,.pdf,.svg,.eps,.cdr"
        className="hidden"
        onChange={handleFileChange}
      />
      {artFileDataUrl ? (
        <div className="relative rounded-lg border border-border bg-muted/30 p-3">
          <div className="flex items-start gap-4">
            <div className="w-32 h-32 rounded-lg border border-border bg-background flex items-center justify-center overflow-hidden shrink-0">
              {showPreview ? (
                <img src={previewSrc} alt="Arte" className="w-full h-full object-contain" />
              ) : (
                <FileImage className="w-8 h-8 text-muted-foreground" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{artFile}</p>
              <p className="text-caption text-muted-foreground mt-1">
                {showPreview
                  ? "Preview da arte carregada"
                  : "Arte no Storage (preview indisponível)"}
              </p>
              <div className="flex gap-2 mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs gap-1"
                  onClick={() => inputRef.current?.click()}
                >
                  <Upload className="w-4 h-4 shrink-0" /> Trocar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs gap-1 text-destructive"
                  onClick={onRemove}
                >
                  <X className="w-4 h-4 shrink-0" /> Remover
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : artFile ? (
        <div className="rounded-lg border border-border bg-muted/30 p-3 flex items-center gap-3">
          <FileImage className="w-8 h-8 text-muted-foreground shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{artFile}</p>
            <p className="text-caption text-muted-foreground">
              Arquivo sem preview (formato não-imagem)
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs gap-1 text-destructive"
            onClick={onRemove}
          >
            <X className="w-4 h-4 shrink-0" /> Remover
          </Button>
        </div>
      ) : uploading ? (
        <div className="rounded-lg border-2 border-dashed border-primary/50 bg-muted/20 p-8 flex flex-col items-center justify-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-2" />
          <p className="text-sm text-muted-foreground">Enviando arte para a nuvem...</p>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          aria-label="Enviar arte: arraste ou clique para selecionar"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className="rounded-lg border-2 border-dashed border-border hover:border-primary/50 bg-muted/20 p-8 flex flex-col items-center justify-center cursor-pointer transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Upload className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors mb-2" />
          <p className="text-sm text-muted-foreground">Arraste a arte ou clique para selecionar</p>
          <p className="text-caption leading-[18px] text-muted-foreground mt-1">
            PNG, JPG, SVG, AI, PDF, EPS — upload na nuvem ☁️
          </p>
        </div>
      )}
    </div>
  );
};

export default ArtUploadField;
