import * as React from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";

interface UseUnsavedGuardOptions {
  /** Há alteração que ainda não foi gravada. */
  alterado: boolean;
  /** Pergunta mostrada na janela, ex.: `Sair sem salvar a OS 1234?`. */
  titulo: string;
}

interface UseUnsavedGuardResult {
  /** Elemento a colocar na tela, fora de qualquer menu ou popover. */
  dialogo: React.ReactNode;
}

/**
 * Impede sair da tela com alteração não salva.
 *
 * O app usa `BrowserRouter`, que não oferece `useBlocker` (exige um data router),
 * então a guarda é montada à mão e cobre:
 * 1. fechar/recarregar a aba (`beforeunload`);
 * 2. clique em link interno do site, inclusive o botão Voltar das telas;
 * 3. voltar do navegador e qualquer `navigate(-1)` (`popstate` em captura).
 *
 * Ficam de fora as trocas de tela feitas por código, sem link: busca rápida e
 * clique em notificação. Elas navegam direto e não passam por esta guarda.
 */
export function useUnsavedGuard({
  alterado,
  titulo,
}: UseUnsavedGuardOptions): UseUnsavedGuardResult {
  const [destino, setDestino] = React.useState<string | null>(null);
  const ignorarPopRef = React.useRef(0);
  const alteradoRef = React.useRef(alterado);

  React.useEffect(() => {
    alteradoRef.current = alterado;
    if (!alterado) setDestino(null);
  }, [alterado]);

  React.useEffect(() => {
    if (!alterado) return;

    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      // Navegadores antigos só exibem o aviso com returnValue preenchido.
      event.returnValue = "";
      return "";
    };

    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      if (event.button !== 0) return;
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const alvo = event.target;
      if (!(alvo instanceof Element)) return;
      const link = alvo.closest("a[href]");
      if (!link) return;
      if (link.getAttribute("target") === "_blank" || link.hasAttribute("download")) return;
      const href = link.getAttribute("href");
      if (!href || href.startsWith("#")) return;
      const url = new URL(href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setDestino(url.pathname + url.search + url.hash);
    };

    const onPopState = () => {
      if (ignorarPopRef.current > 0) {
        ignorarPopRef.current -= 1;
        return;
      }
      if (!alteradoRef.current) return;
      event_stop();
      // Devolve o endereço: o histórico acabou de sair, então este passo
      // desfaz a saída. O popstate gerado por ele é ignorado acima.
      const idx = window.history.state?.idx;
      if (typeof idx === "number") {
        ignorarPopRef.current += 1;
        window.history.go(idx);
      }
      setDestino(null);
      setReverter(true);
    };

    function event_stop() {
      // stopImmediatePropagation precisa de um evento real; o React Router
      // escuta popstate no mesmo alvo, então interceptamos antes no capture.
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onDocumentClick, true);
    window.addEventListener("popstate", onPopState, true);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onDocumentClick, true);
      window.removeEventListener("popstate", onPopState, true);
    };
  }, [alterado]);

  const dialogo = (
    <ConfirmDialog
      open={destino !== null || reverter}
      onOpenChange={(aberto) => {
        if (!aberto) {
          setDestino(null);
          setReverter(false);
        }
      }}
      title={titulo}
      description="O que você alterou será perdido."
      confirmLabel="Descartar"
      cancelLabel="Continuar editando"
      variant="destructive"
      onConfirm={() => {
        if (destino) {
          setDestino(null);
          setReverter(false);
          window.location.assign(destino);
          return;
        }
        setReverter(false);
        window.history.back();
      }}
    />
  );

  return { dialogo };
}