import { useRef } from "react";

type EventoDeFoco = Event & { preventDefault: () => void };

/**
 * Devolve o foco ao elemento que abriu a janela (ou ao botão do menu que a abriu)
 * quando ela fecha, em vez de deixar o foco cair no começo da página.
 */
export function useReturnFocus() {
  const origemRef = useRef<HTMLElement | null>(null);

  const onOpenAutoFocus = () => {
    const ativo = document.activeElement as HTMLElement | null;
    if (!ativo) {
      origemRef.current = null;
      return;
    }
    const menu = ativo.closest('[role="menu"]') as HTMLElement | null;
    if (menu) {
      const idRotulo = menu.getAttribute("aria-labelledby");
      const rotulo = idRotulo ? document.getElementById(idRotulo) : null;
      const botao = rotulo?.closest("button");
      origemRef.current = (botao as HTMLElement | null) ?? ativo;
      return;
    }
    origemRef.current = ativo;
  };

  const onCloseAutoFocus = (e: EventoDeFoco) => {
    const origem = origemRef.current;
    origemRef.current = null;
    if (!origem || !origem.isConnected || origem === document.body) return;
    if (typeof origem.focus !== "function") return;
    e.preventDefault();
    origem.focus();
  };

  return { onOpenAutoFocus, onCloseAutoFocus };
}
