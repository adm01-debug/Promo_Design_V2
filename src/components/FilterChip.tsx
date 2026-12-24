import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterChipProps {
  children: React.ReactNode;
  /** Marca o chip como ligado (filtro ativo). */
  active?: boolean;
  /** Torna o chip um botão de filtro. Sem `onClick`, é uma etiqueta. */
  onClick?: () => void;
  /** Contador opcional exibido depois do rótulo. */
  count?: number;
  /** Adiciona um X de remover (usado em etiquetas de filtro já aplicado). */
  onRemove?: () => void;
  /** Nome acessível do X de remover. */
  removeLabel?: string;
  title?: string;
  className?: string;
}

const BASE =
  "inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
const OFF =
  "border-border bg-transparent text-muted-foreground hover:border-primary/40 hover:text-foreground";
const ON = "border-primary bg-primary/10 text-primary";

/**
 * Chip de filtro único do sistema: pílula de 32 px que funciona por mouse,
 * toque e teclado (é um botão com `aria-pressed`). Com `onRemove` vira
 * etiqueta de filtro aplicado, com X de 24×24 px.
 */
export function FilterChip({
  children,
  active = false,
  onClick,
  count,
  onRemove,
  removeLabel,
  title,
  className,
}: FilterChipProps) {
  const conteudo = (
    <>
      <span className="truncate">{children}</span>
      {typeof count === "number" && <span className="tabular-nums">{count}</span>}
    </>
  );
  const classes = cn(BASE, active ? ON : OFF, "max-w-[280px]", className);

  if (onClick) {
    return (
      <button
        type="button"
        aria-pressed={active}
        title={title}
        className={classes}
        onClick={onClick}
      >
        {conteudo}
      </button>
    );
  }

  return (
    <span className={classes} title={title}>
      {conteudo}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel ?? "Remover filtro"}
          className="-mr-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full hover:bg-background/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="h-3 w-3 shrink-0" aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
