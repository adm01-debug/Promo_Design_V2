import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
  /** Nova tentativa em andamento: o botão fica desligado. */
  retrying?: boolean;
  /** `page` para telas inteiras; `card` para blocos dentro da tela. */
  size?: "page" | "card";
  retrySize?: "sm" | "lg";
  /** Desenho no lugar do ícone de alerta; recebe as mesmas classes dele. */
  icon?: ReactNode;
}

/**
 * Falha ao buscar dados. Vem sempre antes do estado vazio e só quando não há
 * dado guardado para mostrar (`isError && lista.length === 0`).
 */
const ErrorState = ({
  title,
  description = "Verifique sua conexão e tente novamente.",
  onRetry,
  retrying = false,
  size = "card",
  retrySize = "sm",
  icon,
}: ErrorStateProps) => (
  <div
    role="alert"
    className={cn(
      "flex flex-col items-center justify-center px-4 text-center",
      size === "page" ? "py-16" : "py-8",
    )}
  >
    <div className="mb-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-destructive/10">
      {icon ?? <AlertCircle className="h-6 w-6 text-destructive" aria-hidden="true" />}
    </div>
    <h2 className="font-body text-section font-semibold text-foreground">{title}</h2>
    <p className="mt-1 max-w-md text-sm text-muted-foreground">{description}</p>
    {onRetry && (
      <Button
        type="button"
        variant="outline"
        size={retrySize}
        className="mt-6"
        disabled={retrying}
        onClick={onRetry}
      >
        Tentar novamente
      </Button>
    )}
  </div>
);

export default ErrorState;
