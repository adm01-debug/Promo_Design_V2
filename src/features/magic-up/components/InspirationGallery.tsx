import { useState } from "react";
import { motion } from "framer-motion";
import { Lightbulb, Copy, Send, Image as ImageIcon } from "lucide-react";
import { INSPIRATION_GALLERY } from "@/features/magic-up";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FilterChip } from "@/components/FilterChip";
import { SearchField } from "@/components/SearchField";

interface Props {
  onUsePrompt: (prompt: string) => void;
}

const InspirationGallery = ({ onUsePrompt }: Props) => {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todos");
  const [showAll, setShowAll] = useState(false);

  const filtered = INSPIRATION_GALLERY.filter((item) => {
    const matchCat = category === "Todos" || item.category === category;
    const matchSearch =
      !search ||
      item.prompt.toLowerCase().includes(search.toLowerCase()) ||
      item.tags.some((t) => t.toLowerCase().includes(search.toLowerCase()));
    return matchCat && matchSearch;
  });

  const categories = ["Todos", ...Array.from(new Set(INSPIRATION_GALLERY.map((i) => i.category)))];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <Lightbulb className="w-4.5 h-4.5 text-primary" />
        <h3 className="text-caption text-muted-foreground uppercase tracking-wider">
          Galeria de Inspiração
        </h3>
      </div>

      {/* Search */}
      <SearchField
        value={search}
        onValueChange={(v) => setSearch(v)}
        label="Buscar"
        placeholder="Buscar inspiração…"
        size="sm"
      />

      {/* Category pills */}
      <div className="flex gap-2 flex-wrap">
        {categories.map((cat) => (
          <FilterChip key={cat} active={category === cat} onClick={() => setCategory(cat)}>
            {cat}
          </FilterChip>
        ))}
      </div>

      {/* Gallery grid */}
      <div className="grid grid-cols-2 gap-2">
        {(showAll ? filtered : filtered.slice(0, 6)).map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="group relative cursor-pointer rounded-lg border border-border bg-surface-2 p-2 transition-[color,background-color,border-color,box-shadow,transform,opacity] hover:border-primary/40"
            role="button"
            tabIndex={0}
            aria-label={`Usar prompt: ${item.prompt.slice(0, 60)}`}
            onClick={() => onUsePrompt(item.prompt)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onUsePrompt(item.prompt);
              }
            }}
          >
            <div className="text-2xl text-center mb-2 flex justify-center text-muted-foreground">
              <ImageIcon aria-hidden className="h-6 w-6" />
            </div>
            <p className="text-caption text-muted-foreground line-clamp-3 leading-relaxed mb-2">
              {item.prompt}
            </p>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="xs"
                onClick={() => onUsePrompt(item.prompt)}
                className="flex-1 border-primary/30 bg-primary/10 text-primary hover:bg-primary/20"
              >
                <Send className="w-4 h-4 shrink-0" aria-hidden="true" /> Usar
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => {
                  navigator.clipboard.writeText(item.prompt);
                  toast.success("Prompt copiado!");
                }}
                className="bg-surface-2 text-muted-foreground"
                aria-label="Copiar prompt"
                title="Copiar prompt"
              >
                <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
            </div>
            <div className="flex gap-1 mt-2 flex-wrap">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className=".5 rounded bg-card border border-border text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      {filtered.length > 6 && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full mt-1 text-caption"
          onClick={() => setShowAll((v) => !v)}
        >
          {showAll ? "Ver menos" : `Ver mais (${filtered.length - 6})`}
        </Button>
      )}
    </div>
  );
};

export default InspirationGallery;
