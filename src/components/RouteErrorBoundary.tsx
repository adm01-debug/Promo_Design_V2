import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import ErrorState from "@/components/ErrorState";
import { ErrorLogger } from "@/lib/error-logger";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class RouteErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    ErrorLogger.fatal("React ErrorBoundary caught error", error, {
      componentStack: info.componentStack ?? undefined,
    });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  handleHardReset = () => {
    localStorage.clear();
    sessionStorage.clear();
    window.location.href = "/";
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center gap-4">
          <ErrorState
            size="page"
            title="Não foi possível abrir esta página"
            description="Um erro inesperado interrompeu esta tela."
            onRetry={this.handleRetry}
            retrySize="lg"
          />
          <Button
            onClick={this.handleHardReset}
            variant="outline"
            size="sm"
            className="border-destructive/20 text-destructive hover:bg-destructive/5"
          >
            Limpar dados deste navegador e recarregar
          </Button>
          <p className="max-w-md text-center text-caption text-muted-foreground">
            Apaga apenas o que está guardado neste navegador: preferências, rascunhos locais e a
            sessão. Suas imagens, mockups e demais dados salvos na nuvem não são afetados — você
            precisará entrar novamente.
          </p>
          <details className="max-w-md text-center text-caption text-muted-foreground">
            <summary>Detalhe para o suporte</summary>
            <p className="mt-1 break-words font-mono">{this.state.error?.message}</p>
          </details>
        </div>
      );
    }
    return this.props.children;
  }
}

export default RouteErrorBoundary;
