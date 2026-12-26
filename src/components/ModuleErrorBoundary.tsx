import { Component, type ErrorInfo, type ReactNode } from "react";
import ErrorState from "@/components/ErrorState";
import { ErrorLogger } from "@/lib/error-logger";

interface Props {
  children: ReactNode;
  /** Nome do módulo, usado para logs e mensagens. Ex.: "Editor de Mockup". */
  moduleName: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * ErrorBoundary escopo-módulo: uma falha em uma rota não derruba a app inteira
 * (sidebar, topbar e outras rotas permanecem funcionais).
 *
 * Uso: envelope cada `<Route element={...} />` de uma feature grande.
 */
class ModuleErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    ErrorLogger.fatal(`Module ErrorBoundary [${this.props.moduleName}]`, error, {
      module: this.props.moduleName,
      componentStack: info.componentStack ?? undefined,
    });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center gap-4">
          <ErrorState
            size="page"
            title={`Não foi possível abrir ${this.props.moduleName}`}
            description="Um erro inesperado interrompeu esta área. Os outros módulos continuam funcionando."
            onRetry={this.handleRetry}
          />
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

export default ModuleErrorBoundary;
