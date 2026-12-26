import { useEffect } from "react";

/** Título próprio na aba do navegador; nome vazio volta ao título do app. */
export function usePageTitle(nome?: string | null) {
  useEffect(() => {
    if (nome === null) return;
    document.title = nome ? `${nome} · Promo Design` : "Promo Design";
  }, [nome]);
}
