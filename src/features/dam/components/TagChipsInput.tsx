import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Check } from "lucide-react";
import { FilterChip } from "@/components/FilterChip";
import { cn } from "@/lib/utils";

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  maxTags?: number;
  onValidationChange?: (err: string | null) => void;
}

const TAG_REGEX = /^[a-z0-9\-_ ]{1,30}$/;
const normalize = (raw: string) => raw.trim().toLowerCase().replace(/\s+/g, " ");

/**
 * Validate a full array of tags against the same rules used by TagChipsInput.
 * Returns the first violation message, or `null` if the array is valid.
 *
 * Exported so that callers (e.g. dialog hosts) can re-validate eagerly when
 * they hydrate `value` from external sources (drafts, parent assets, etc.).
 */
export function validateTags(tags: string[], maxTags = 20): string | null {
  if (tags.length > maxTags) return `Máximo de ${maxTags} tags`;
  const seen = new Set<string>();
  for (const raw of tags) {
    const tag = normalize(raw);
    if (!tag) return "Tag não pode ser vazia";
    if (!TAG_REGEX.test(tag)) return "Use letras, números, - ou _ (1–30 caracteres)";
    if (seen.has(tag)) return "Tag duplicada";
    seen.add(tag);
  }
  return null;
}

export function TagChipsInput({
  value,
  onChange,
  suggestions = [],
  placeholder = "Adicionar tag (Enter ou ,)",
  maxTags = 20,
  onValidationChange,
}: Props) {
  const [draft, setDraft] = useState("");
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setErr = (msg: string | null) => {
    setError(msg);
    onValidationChange?.(msg);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    if (msg) {
      errorTimerRef.current = setTimeout(() => {
        setError(null);
        onValidationChange?.(null);
      }, 2500);
    }
  };

  useEffect(
    () => () => {
      if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    },
    [],
  );

  const addTag = (raw: string) => {
    const tag = normalize(raw);
    if (!tag) {
      setErr("Tag não pode ser vazia");
      return;
    }
    if (!TAG_REGEX.test(tag)) {
      setErr("Use letras, números, - ou _ (1–30 caracteres)");
      return;
    }
    if (value.includes(tag)) {
      setErr("Tag já adicionada");
      return;
    }
    if (value.length >= maxTags) {
      setErr(`Máximo de ${maxTags} tags`);
      return;
    }
    onChange([...value, tag]);
    setDraft("");
    setErr(null);
  };

  const removeTag = (tag: string) => onChange(value.filter((t) => t !== tag));

  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addTag(draft);
    } else if (e.key === "Backspace" && !draft && value.length > 0) {
      removeTag(value[value.length - 1]);
    }
  };

  const usedSet = useMemo(() => new Set(value.map((t) => t.toLowerCase())), [value]);

  const matchedSuggestions = useMemo(() => {
    const q = draft.trim().toLowerCase();
    return suggestions.filter((s) => (q ? s.toLowerCase().includes(q) : true));
  }, [suggestions, draft]);

  // Show used tags first (highlighted) so the user can confirm choices, then unused.
  const visibleSuggestions = useMemo(() => {
    const decorated = matchedSuggestions.map((s) => ({
      tag: s,
      used: usedSet.has(s.toLowerCase()),
    }));
    decorated.sort((a, b) => (a.used === b.used ? 0 : a.used ? -1 : 1));
    return decorated.slice(0, 8);
  }, [matchedSuggestions, usedSet]);

  const totalMatches = matchedSuggestions.length;
  const usedMatches = matchedSuggestions.filter((s) => usedSet.has(s.toLowerCase())).length;

  return (
    <div className="relative">
      <div
        className={`flex flex-wrap gap-2 p-2 rounded-md border bg-background min-h-10 cursor-text ${
          error ? "border-destructive" : "border-input"
        }`}
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((tag) => (
          <FilterChip key={tag} onRemove={() => removeTag(tag)} removeLabel={`Remover ${tag}`}>
            {tag}
          </FilterChip>
        ))}
        <input
          ref={inputRef}
          aria-label="Adicionar tag"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setErr(null);
          }}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 150)}
          placeholder={value.length === 0 ? placeholder : ""}
          className="min-w-[120px] flex-1 rounded-sm bg-transparent text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
          aria-invalid={!!error}
        />
      </div>
      {error && (
        <p className="text-destructive text-xs mt-1" role="alert">
          {error}
        </p>
      )}
      {focused && visibleSuggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-overlay rounded-md border bg-popover p-1 shadow-elevated">
          <div className="flex items-center justify-between px-2 py-1 text-caption uppercase tracking-wide text-muted-foreground">
            <span>Sugestões</span>
            <span className="tabular-nums font-mono">
              {usedMatches > 0 ? `${usedMatches} adicionada${usedMatches > 1 ? "s" : ""} · ` : ""}
              {totalMatches} disponíve{totalMatches === 1 ? "l" : "is"}
            </span>
          </div>
          {visibleSuggestions.map(({ tag, used }) => (
            <button
              key={tag}
              type="button"
              disabled={used}
              onMouseDown={(e) => {
                e.preventDefault();
                if (used) return;
                addTag(tag);
              }}
              className={cn(
                "w-full flex items-center justify-between gap-2 text-left px-2 py-1 text-sm rounded transition-colors",
                used ? "bg-primary/10 text-primary cursor-default" : "hover:bg-accent",
              )}
              aria-disabled={used}
              title={used ? "Tag já adicionada" : `Adicionar tag ${tag}`}
            >
              <span className="truncate">{tag}</span>
              {used && <Check className="w-4.5 h-4.5 shrink-0" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
