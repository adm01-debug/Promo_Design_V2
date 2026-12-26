import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/** Devolve `true` quando o sistema pede menos movimento (rolagem e animações). */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia(QUERY).matches,
  );

  useEffect(() => {
    const mq = window.matchMedia(QUERY);
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return reduced;
}

/** Atalho para `behavior` de rolagem respeitando a preferência do sistema. */
export function useScrollBehavior(): ScrollBehavior {
  return usePrefersReducedMotion() ? "auto" : "smooth";
}
