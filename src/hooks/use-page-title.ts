import { useEffect } from "react";

/**
 * Título próprio na aba do navegador; nome vazio volta ao título do app.
 * `naoIndexar` tira a página dos buscadores: as rotas por token
 * (/mockup/approve/:token, /brand/public/:token) não podem ser achadas.
 */
export function usePageTitle(nome?: string | null, naoIndexar = false) {
  useEffect(() => {
    if (nome === null) return;
    document.title = nome ? `${nome} · Promo Design` : "Promo Design";
  }, [nome]);

  useEffect(() => {
    if (!naoIndexar) return;
    const anterior = document.querySelector('meta[name="robots"]');
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow, noarchive";
    document.head.appendChild(meta);
    return () => {
      meta.remove();
      if (anterior) document.head.appendChild(anterior);
    };
  }, [naoIndexar]);
}
