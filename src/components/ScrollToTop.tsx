import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { useSonner } from "sonner";
import { useExportQueue } from "@/features/dam/hooks/use-export-queue";
import { useScrollBehavior } from "@/hooks/use-prefers-reduced-motion";

const ScrollToTop = () => {
  const [visible, setVisible] = useState(false);
  const [wide, setWide] = useState(false);
  const { toasts } = useSonner();
  const exportOpen = useExportQueue((s) => s.panelOpen && s.jobs.length > 0);
  const scrollBehavior = useScrollBehavior();

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 300);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setWide(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Em tela larga o botao nao disputa espaco com aviso nem com o painel de exportacao
  const show = visible && !(wide && (toasts.length > 0 || exportOpen));

  return (
    <AnimatePresence>
      {show && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior })}
          className="fixed top-2 right-3 md:top-auto md:bottom-6 md:right-6 z-floating w-10 h-10 rounded-full border border-border bg-card text-foreground shadow-elevated flex items-center justify-center hover:bg-accent transition-colors"
          aria-label="Voltar ao topo"
        >
          <ArrowUp className="w-4 h-4 shrink-0" />
        </motion.button>
      )}
    </AnimatePresence>
  );
};

export default ScrollToTop;
