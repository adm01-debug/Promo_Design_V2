import { Button } from "@/components/ui/button";
import { TagCounter } from "@/components/ui/tag-counter";
import { Label } from "@/components/ui/label";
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
          <Label className="text-caption font-medium text-muted-foreground uppercase tracking-wider">
            Sugestões automáticas
          </Label>
          <TagCounter count={suggestions.length} max={12} className="h-5 px-2 text-caption" />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 text-caption px-3 text-primary hover:text-primary hover:bg-primary/5"
          onClick={onAddAll}
          disabled={remainingSlots <= 0}
        >
          <Plus className="w-4 h-4 shrink-0" />
          Adicionar todas
        </Button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {suggestions.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onAddTag(t)}
            aria-label={`Adicionar tag ${t}`}
            className="rounded-md border border-border px-2 py-0.5 text-caption font-normal text-foreground transition-colors hover:border-primary/30 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t}
          </button>
        ))}
      </div>
    </div>
  );
}
