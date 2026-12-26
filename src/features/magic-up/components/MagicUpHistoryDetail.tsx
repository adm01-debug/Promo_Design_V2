import { motion } from "framer-motion";
import { X, Heart, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { MagicUpHistoryItem } from "@/features/magic-up";
import DownloadMenu from "@/features/magic-up/components/DownloadMenu";
import { Label } from "@/components/ui/label";

interface MagicUpHistoryDetailProps {
  item: MagicUpHistoryItem;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
}

const MagicUpHistoryDetail = ({
  item,
  onClose,
  onToggleFavorite,
  onDelete,
}: MagicUpHistoryDetailProps) => (
  <motion.div
    initial={{ width: 0, opacity: 0 }}
    animate={{ width: 280, opacity: 1 }}
    exit={{ width: 0, opacity: 0 }}
    className="bg-surface-1 border-l border-border flex flex-col overflow-hidden shrink-0 max-md:fixed max-md:inset-0 max-md:z-overlay max-md:!w-full max-md:border-l-0"
  >
    <div className="p-4 border-b border-border flex items-center justify-between">
      <h3 className="text-caption text-muted-foreground uppercase tracking-wider">Detalhes</h3>
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onClose}
        aria-label="Fechar detalhes"
        className="text-muted-foreground max-md:h-11 max-md:w-11"
      >
        <X className="h-4 w-4 shrink-0" aria-hidden="true" />
      </Button>
    </div>
    <div className="flex-1 overflow-auto">
      <div className="aspect-square bg-surface-2 flex items-center justify-center">
        <img src={item.imageUrl} alt="" className="w-full h-full object-cover" />
      </div>
      <div className="p-4 space-y-4">
        {item.productName && (
          <div>
            <Label
              htmlFor="detalhe-produto"
              className="text-caption text-muted-foreground uppercase block mb-1"
            >
              Produto
            </Label>
            <p className="text-xs font-semibold text-foreground">{item.productName}</p>
            {item.productSku && (
              <p className="text-caption text-muted-foreground font-mono">{item.productSku}</p>
            )}
          </div>
        )}
        {item.style && (
          <div>
            <Label
              htmlFor="detalhe-estilo"
              className="text-caption text-muted-foreground uppercase block mb-1"
            >
              Estilo
            </Label>
            <span className="text-xs px-2 py-1 rounded bg-primary/10 text-primary border border-primary/30">
              {item.style}
            </span>
          </div>
        )}
        <div>
          <Label
            htmlFor="detalhe-prompt"
            className="text-caption text-muted-foreground uppercase block mb-1"
          >
            Prompt
          </Label>
          <p className="text-xs text-foreground leading-relaxed bg-surface-2 rounded-lg p-2 border border-border ">
            {item.prompt}
          </p>
        </div>
        <div>
          <Label
            htmlFor="detalhe-data"
            className="text-caption text-muted-foreground uppercase block mb-1"
          >
            Data
          </Label>
          <p className="text-xs text-foreground ">
            {format(new Date(item.createdAt), "dd 'de' MMMM 'de' yyyy, HH:mm", { locale: ptBR })}
          </p>
        </div>
      </div>
    </div>
    <div className="p-4 border-t border-border space-y-2">
      <DownloadMenu
        imageUrl={item.imageUrl}
        fileName={`magicup-${item.id}`}
        fullWidth
        label="Baixar imagem"
      />
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className={`flex-1 gap-2 text-xs ${item.favorite ? "text-accent border-accent/40" : ""}`}
          onClick={() => onToggleFavorite(item.id)}
        >
          <Heart className={`w-4.5 h-4.5 ${item.favorite ? "fill-current" : ""}`} />
          {item.favorite ? "Remover favorito" : "Favoritar"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="text-destructive hover:bg-destructive/10 hover:text-destructive flex-1 gap-2 text-xs text-destructive hover:bg-destructive/10"
          onClick={() => onDelete(item.id)}
        >
          <Trash2 className="w-4.5 h-4.5" /> Excluir
        </Button>
      </div>
    </div>
  </motion.div>
);

export default MagicUpHistoryDetail;
