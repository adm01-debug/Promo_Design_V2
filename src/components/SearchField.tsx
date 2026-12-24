import * as React from "react";
import { Search, X } from "lucide-react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export interface SearchFieldProps {
  value: string;
  onValueChange: (value: string) => void;
  /** Nome do campo para leitores de tela. */
  label: string;
  placeholder?: string;
  size?: "default" | "sm";
  className?: string;
  autoFocus?: boolean;
}

/**
 * Campo de busca padrão: lupa à esquerda e botão de limpar quando há texto.
 * O tipo é "text" de propósito: "search" desenharia um segundo X no navegador.
 */
const SearchField = React.forwardRef<HTMLInputElement, SearchFieldProps>(
  ({ value, onValueChange, label, placeholder, size = "default", className, autoFocus }, ref) => (
    <div className={cn("relative", className)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        ref={ref}
        type="text"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        aria-label={label}
        autoFocus={autoFocus}
        className={cn(
          "text-base md:text-sm pl-10",
          value ? "pr-10" : "",
          size === "sm" ? "h-9" : "h-10",
        )}
      />
      {value ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => onValueChange("")}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 h-6 w-6 -translate-y-1/2 text-muted-foreground"
          type="button"
          onClick={() => onValueChange("")}
          aria-label="Limpar busca"
          className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-4 w-4 shrink-0" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  ),
);
SearchField.displayName = "SearchField";

export { SearchField };
export default SearchField;
