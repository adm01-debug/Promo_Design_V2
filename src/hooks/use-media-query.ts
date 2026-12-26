import { useEffect, useState } from "react";

/** Acompanha uma consulta de mídia (ex.: "(min-width: 1280px)") e avisa quando ela muda. */
export function useMediaQuery(query: string): boolean {
  const [confere, setConfere] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches,
  );

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const midia = window.matchMedia(query);
    const aoMudar = (e: MediaQueryListEvent) => setConfere(e.matches);
    setConfere(midia.matches);
    midia.addEventListener("change", aoMudar);
    return () => midia.removeEventListener("change", aoMudar);
  }, [query]);

  return confere;
}
