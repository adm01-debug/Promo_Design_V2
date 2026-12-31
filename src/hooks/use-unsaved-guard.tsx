import * as React from "react";

import { ConfirmDialog } from "@/components/ConfirmDialog";

interface UseUnsavedGuardOptions {
  /** Há alteração que ainda não foi gravada. */
  alterado: boolean;
  /** Pergunta mostrada na janela, ex.: `Sair sem salvar a OS 1234?`. */
  titulo: string;
  /** A própria tela pergunta quando o voltar muda só os parâmetros do endereço. */
  ignorarVoltarNaMesmaTela?: boolean;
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
 * A janela abre em `destino`, e `destinoGuardado` guarda o endereço a abrir
 * quando a pessoa confirma: ele é zerado ao fechar a janela.
 *
 * Ficam de fora as trocas de tela feitas por código, sem link: busca rápida e
 * clique em notificação. Elas navegam direto e não passam por esta guarda.
 */
export function useUnsavedGuard({
  alterado,
  titulo,
  ignorarVoltarNaMesmaTela = false,
}: UseUnsavedGuardOptions): UseUnsavedGuardResult {
  const [destino, setDestino] = React.useState<string | null>(null);
  const [destinoGuardado, setDestinoGuardado] = React.useState<string | null>(null);
  const ignorarPopRef = React.useRef(0);
  const alteradoRef = React.useRef(alterado);

  React.useEffect(() => {
    alteradoRef.current = alterado;
  }, [alterado]);

  // A alteração deixou de existir (salvou, recarregou): fecha a janela.
  React.useEffect(() => {
    if (alterado) return;
    setDestino(null);
    setDestinoGuardado(null);
  }, [alterado]);

  React.useEffect(() => {
    if (!alterado) return;
    const telaAtual = window.location.pathname;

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
      setDestinoGuardado(url.pathname + url.search + url.hash);
    };

    const onPopState = () => {
      if (ignorarPopRef.current > 0) {
        ignorarPopRef.current -= 1;
        return;
      }
      if (!alteradoRef.current) return;
      if (ignorarVoltarNaMesmaTela && window.location.pathname === telaAtual) return;
      // O histórico já saiu: este passo devolve para a tela atual e o
      // popstate gerado por ele é ignorado acima.
      const idx = window.history.state?.idx;
      if (typeof idx === "number") {
        ignorarPopRef.current += 1;
        window.history.go(idx);
      }
      setDestino(window.location.href);
      // Sem endereço guardado: Descartar repete o voltar.
      setDestinoGuardado(null);
    };

    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onDocumentClick, true);
    window.addEventListener("popstate", onPopState, true);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onDocumentClick, true);
      window.removeEventListener("popstate", onPopState, true);
    };
  }, [alterado, ignorarVoltarNaMesmaTela]);

  const dialogo = (
    <ConfirmDialog
      open={destino !== null}
      onOpenChange={(aberto) => {
        if (aberto) return;
        setDestino(null);
        setDestinoGuardado(null);
      }}
      title={titulo}
      description="O que você alterou será perdido."
      confirmLabel="Descartar"
      cancelLabel="Continuar editando"
      variant="destructive"
      onConfirm={() => {
        const alvo = destinoGuardado;
        setDestino(null);
        setDestinoGuardado(null);
        if (alvo) window.location.assign(alvo);
        else window.history.back();
      }}
    />
  );

  return { dialogo };
}
