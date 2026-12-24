import { Button } from "@/components/ui/button";
import { TagCounter } from "@/components/ui/tag-counter";
import { Plus } from "lucide-react";

interface Props {
  suggestions: string[];
  onAddTag: (tag: string) => void;
  onAddAll: () => void;
  remainingSlots: number;
}

export function AssetUploadAutoSuggestions({
  suggestions,
  onAddTag,
  onAddAll,
  remainingSlots,
}: Props) {
  if (suggestions.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <p className="text-caption font-medium text-muted-foreground uppercase tracking-wider">
            Sugestões automáticas
          </p>
          <TagCounter count={suggestions.length} max={12} className="px-2" />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="text-primary hover:text-primary hover:bg-primary/5"
          onClick={onAddAll}
          disabled={remainingSlots <= 0}
        >
          <Plus className="w-4 h-4 shrink-0" />
          Adicionar todas
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((t) => (
          <Button
            key={t}
            type="button"
            variant="outline"
            size="xs"
            onClick={() => onAddTag(t)}
            aria-label={`Adicionar tag ${t}`}
            className="font-normal text-foreground hover:border-primary/30 hover:bg-primary/5"
            key={t}
            type="button"
            onClick={() => onAddTag(t)}
            aria-label={`Adicionar tag ${t}`}
            className="rounded-md border border-border px-2 .5 font-normal text-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t}
          </Button>
        ))}
      </div>
    </div>
  );
}
