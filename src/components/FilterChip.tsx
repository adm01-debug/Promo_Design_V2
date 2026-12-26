import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FilterChipProps {
  children: React.ReactNode;
  /** Marca o chip como ligado (filtro ativo) e é anunciado por `aria-pressed`. */
  active?: boolean;
  /** Torna o chip um botão de filtro. Sem `onClick`, é uma etiqueta (ou pílula com X). */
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
  "inline-flex h-8 coarse:min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";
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
      <span className="truncate">
        {active && <span aria-hidden="true">✓ </span>}
        {children}
      </span>
      {typeof count === "number" && <span className="tabular-nums">{count}</span>}
    </>
  );
  const classes = cn(BASE, active ? ON : OFF, "max-w-[280px]", className);

  if (onClick) {
    return (
      <button
        type="button"
        aria-pressed={onRemove ? undefined : active}
        aria-label={onRemove ? removeLabel : undefined}
        title={title}
        className={classes}
        onClick={onClick}
      >
        {conteudo}
      </button>
    );
  }

  if (onRemove) {
    return (
      <button
        type="button"
        title={title}
        aria-label={removeLabel ?? "Remover filtro"}
        className={cn(classes, "group")}
        onClick={onRemove}
      >
        {conteudo}
        <X
          className="-mr-1 h-3 w-3 shrink-0 opacity-70 group-hover:opacity-100"
          aria-hidden="true"
        />
      </button>
    );
  }

  return (
    <span className={classes} title={title}>
      {conteudo}
    </span>
  );
}
