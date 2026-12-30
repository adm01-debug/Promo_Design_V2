import { useId, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Check, X, Plus } from "lucide-react";

interface RuleChipsProps {
  items: string[];
  variant: "do" | "dont";
  editable?: boolean;
  onRemove?: (index: number) => void;
  onAdd?: (rule: string) => void;
}

export function RuleChips({ items, variant, editable, onRemove, onAdd }: RuleChipsProps) {
  const Icon = variant === "do" ? Check : X;
  const colorClass =
    variant === "do"
      ? "border-success/40 text-success bg-success/5"
      : "border-destructive/40 text-destructive bg-destructive/5";
  const inputColorClass =
    variant === "do"
      ? "border-success/50 text-success focus-within:border-success"
      : "border-destructive/50 text-destructive focus-within:border-destructive";

  const [draft, setDraft] = useState("");
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();

  // Permanece ate a proxima tentativa: some em 1s a mensagem passa despercebida,
  // e leitor de tela nao anuncia mudanca tao rapida.
  const flagInvalid = () => {
    setInvalid(true);
  };

  const submit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      setDraft("");
      return;
    }
    const exists = items.some((it) => it.toLowerCase() === trimmed.toLowerCase());
    if (exists) {
      flagInvalid();
      return;
    }
    onAdd?.(trimmed);
    setDraft("");
  };

  const showInput = editable && !!onAdd;

  if (items.length === 0 && !showInput) {
    return <div className="text-xs text-muted-foreground">Nenhuma regra adicionada.</div>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, i) => (
        <Badge
          key={i}
          variant="outline"
          className={`${colorClass} gap-2 py-1 pl-2 pr-1 text-xs font-normal items-start max-w-full`}
        >
          <Icon className="w-4 h-4 flex-shrink-0" aria-hidden="true" />
          <span className="sr-only">{variant === "do" ? "Pode: " : "Não pode: "}</span>
          <span className="min-w-0 break-words whitespace-normal">{item}</span>
          {editable && onRemove && (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="hover:bg-transparent opacity-60 hover:opacity-100"
              onClick={() => onRemove(i)}
              aria-label={`Remover regra: ${item}`}
            >
              <X className="w-4 h-4 shrink-0" />
            </Button>
          )}
        </Badge>
      ))}
      {showInput && (
        <div
          className={`inline-flex items-center gap-2 py-1 pl-2 pr-2 text-xs rounded-md border border-dashed bg-transparent transition-colors ${
            invalid ? "border-destructive text-destructive" : inputColorClass
          }`}
        >
          <Plus className="w-4 h-4 flex-shrink-0 opacity-70" />
          <input
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (invalid) setInvalid(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                submit();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setDraft("");
              }
            }}
            onBlur={() => {
              if (draft.trim()) submit();
            }}
            placeholder="Adicionar regra"
            className="w-[160px] rounded-sm bg-transparent text-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
            aria-label={variant === "do" ? "Adicionar regra Do" : "Adicionar regra Don't"}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${inputId}-duplicada` : undefined}
          />
        </div>
      )}
      {showInput && invalid && (
        <p
          id={`${inputId}-duplicada`}
          role="alert"
          className="w-full text-xs text-destructive"
        >
          Esta regra já existe.
        </p>
      )}
    </div>
  );
}
