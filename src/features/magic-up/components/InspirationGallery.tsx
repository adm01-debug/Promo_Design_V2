import { useState } from "react";
import { motion } from "framer-motion";
import { Lightbulb, Copy, Send } from "lucide-react";
import { INSPIRATION_GALLERY } from "@/features/magic-up";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
      <div className="flex items-center gap-1.5 mb-1">
        <Lightbulb className="w-3.5 h-3.5 text-primary" />
        <h3 className="text-caption font-mono text-muted-foreground uppercase tracking-wider">
          Galeria de Inspiração
        </h3>
      </div>

      {/* Search */}
      <SearchField
        value={search}
        onValueChange={(v) => setSearch(v)}
        label="Buscar"
        placeholder="Buscar inspiração..."
        size="sm"
      />

      {/* Category pills */}
      <div className="flex gap-2 flex-wrap">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`h-8 px-3 rounded-full text-caption transition-colors ${
              category === cat
                ? "bg-primary/20 text-primary"
                : "bg-surface-2 text-muted-foreground hover:text-foreground"
            }`}
          >
            {cat}
          </button>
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
            className="rounded-lg border border-border bg-surface-2 p-2 hover:border-primary/40 transition-[color,background-color,border-color,box-shadow,transform,opacity] group cursor-pointer"
            onClick={() => onUsePrompt(item.prompt)}
          >
            <div className="text-2xl text-center mb-1.5">{item.thumbnail}</div>
            <p className="text-caption text-muted-foreground line-clamp-3 leading-relaxed mb-2">
              {item.prompt}
            </p>
            <div className="flex gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onUsePrompt(item.prompt);
                }}
                className="flex-1 flex items-center justify-center gap-1 h-8 px-1.5 rounded bg-primary/10 text-primary text-caption hover:bg-primary/20 transition-colors"
              >
                <Send className="w-2.5 h-2.5" /> Usar
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  navigator.clipboard.writeText(item.prompt);
                  toast.success("Prompt copiado!");
                }}
                className="flex h-8 items-center rounded bg-surface-2 border border-border px-1.5 text-muted-foreground text-caption hover:text-foreground transition-colors"
              >
                <Copy className="w-2.5 h-2.5" />
              </button>
            </div>
            <div className="flex gap-1 mt-1.5 flex-wrap">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-caption px-1 py-0.5 rounded bg-card border border-border text-muted-foreground"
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
