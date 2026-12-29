import { Outlet, useLocation, useNavigationType, useNavigate } from "react-router-dom";
import AppSidebar from "./AppSidebar";

import { useIsMobile } from "@/hooks/use-mobile";
import { useEffect, useLayoutEffect, useState, useRef } from "react";
import { Menu } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import Breadcrumbs from "./Breadcrumbs";
import ScrollToTop from "./ScrollToTop";
import CommandPalette from "./CommandPalette";
import OnboardingDialog from "./OnboardingDialog";
import KeyboardShortcutsDialog from "./KeyboardShortcutsDialog";
import OnboardingTour from "./OnboardingTour";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
// Direto do modulo: o barrel reexporta geradores de PDF (jspdf) e os leva ao pacote inicial.
import { useServiceOrderRealtime } from "@/features/service-orders/hooks/use-service-order-realtime";
import { montarTrilha } from "./nav-items";
import { usePageTitle } from "@/hooks/use-page-title";
import { useMediaQuery } from "@/hooks/use-media-query";

// Telas que batizam a aba sozinhas, com o registro aberto
const TELAS_COM_TITULO_PROPRIO = [
  /^\/mockup\/service-order$/,
  /^\/clients\/[^/]+\/brand(\/history)?$/,
];

const AppLayout = () => {
  useServiceOrderRealtime();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  // Abaixo de 1280 px o menu abre recolhido; de 1280 px para cima vale a escolha de quem usa
  const amplo = useMediaQuery("(min-width: 1280px)");
  const [recolhidoManual, setRecolhidoManual] = useState<boolean | null>(() => {
    if (typeof window === "undefined" || !window.matchMedia("(min-width: 1280px)").matches) {
      return null;
    }
    try {
      return localStorage.getItem("promo.sidebar-collapsed") === "1";
    } catch {
      return false;
    }
  });
  const collapsed = recolhidoManual ?? !amplo;

  useEffect(() => {
    setRecolhidoManual(null);
  }, [amplo]);

  const guardarRecolhido = (valor: boolean) => {
    setRecolhidoManual(valor);
    if (!amplo) return;
    try {
      localStorage.setItem("promo.sidebar-collapsed", valor ? "1" : "0");
    } catch {
      /* sem localStorage: o estado vale só nesta sessão */
    }
  };
  const location = useLocation();
  const navigate = useNavigate();
  const touchStartRef = useRef<number | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navType = useNavigationType();
  const rolagemRef = useRef(new Map<string, number>());
  const chaveSaindoRef = useRef(location.key);
  const primeiraMontagemRef = useRef(true);

  // Tela nova abre no topo e leva o foco ao conteudo; voltar do navegador devolve a rolagem
  useLayoutEffect(() => {
    const chaveQueSai = chaveSaindoRef.current;
    const anterior = rolagemRef.current.get(chaveQueSai);
    chaveSaindoRef.current = location.key;

    const mapaRolagem = rolagemRef.current;
    let cancelado = false;
    let quadro = 0;

    if (navType !== "POP") {
      window.scrollTo(0, 0);
    } else if (anterior !== undefined) {
      // A pagina ainda carrega: repete o pedido por ate 1s, ate a altura permitir
      const inicio = performance.now();
      const tentar = () => {
        if (cancelado) return;
        window.scrollTo(0, anterior);
        if (Math.abs(window.scrollY - anterior) <= 1 || performance.now() - inicio > 1000) return;
        quadro = requestAnimationFrame(tentar);
      };
      tentar();
    }

    if (primeiraMontagemRef.current) {
      primeiraMontagemRef.current = false;
    } else {
      document.getElementById("main-content")?.focus({ preventScroll: true });
    }

    return () => {
      cancelado = true;
      cancelAnimationFrame(quadro);
      mapaRolagem.set(chaveQueSai, window.scrollY);
    };
    // So a troca de tela rola e move o foco; mudar o filtro do endereco nao
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  const trilha = montarTrilha(location.pathname);
  const tituloSozinho = TELAS_COM_TITULO_PROPRIO.some((r) => r.test(location.pathname));
  usePageTitle(tituloSozinho ? null : (trilha[trilha.length - 1]?.rotulo ?? null));

  // Trocar de tela fecha o menu do celular; a busca da URL conta: tocar num alerta já em /audit só muda ela
  useEffect(() => setMobileOpen(false), [location.pathname, location.search]);

  useEffect(() => {
    const handleTouchStart = (e: TouchEvent) => {
      touchStartRef.current = e.targetTouches[0].clientX;
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (touchStartRef.current === null) return;
      const touchEnd = e.changedTouches[0].clientX;
      const distance = touchEnd - touchStartRef.current;
      // Swipe right to go back (min 100px)
      if (distance > 100 && touchStartRef.current < 50) {
        navigate(-1);
      }
      touchStartRef.current = null;
    };

    if (isMobile) {
      window.addEventListener("touchstart", handleTouchStart, { passive: true });
      window.addEventListener("touchend", handleTouchEnd, { passive: true });
    }
    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, [navigate, isMobile]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable ||
        target?.closest('[role="combobox"]') ||
        target?.closest(".cmdk-input");

      if (isInput) return;
      if (e.key === "?" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setShortcutsOpen(true);
      }
    };

    const onOpenShortcuts = () => setShortcutsOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("promo-open-shortcuts", onOpenShortcuts);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("promo-open-shortcuts", onOpenShortcuts);
    };
  }, []);

  return (
    <div className="flex min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-tour focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo
      </a>
      <CommandPalette />
      <OnboardingDialog />
      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <OnboardingTour />

      {isMobile ? (
        <>
          <header className="fixed inset-x-0 top-0 z-floating h-14 flex items-center gap-3 pl-3 pr-14 bg-card border-b border-border">
            <Button
              ref={menuButtonRef}
              variant="outline"
              size="icon"
              className="h-11 w-11"
              aria-label="Abrir menu"
              aria-expanded={mobileOpen}
              aria-haspopup="dialog"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Button>
            <Breadcrumbs className="h-auto flex-1 px-0" />
          </header>

          <ScrollToTop />

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            {/* h-dvh: em tela com conteúdo mais largo que o aparelho, h-full passa da altura visível e esconde o Sair */}
            <SheetContent
              side="left"
              className="h-dvh w-60 p-0"
              aria-describedby={undefined}
              onClick={(e) => {
                // Tocar em um link fecha o menu, mesmo que seja o da tela já aberta
                if ((e.target as HTMLElement).closest("a")) setMobileOpen(false);
              }}
              onCloseAutoFocus={(e) => {
                // O botão fica fora do Sheet, então o foco volta a ele por aqui
                e.preventDefault();
                menuButtonRef.current?.focus();
              }}
            >
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <AppSidebar naGaveta />
            </SheetContent>
          </Sheet>

          <main id="main-content" tabIndex={-1} className="flex-1 min-w-0 pt-14 outline-none">
            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </>
      ) : (
        <>
          <AppSidebar collapsed={collapsed} onCollapseChange={guardarRecolhido} />
          <ScrollToTop />
          <main
            id="main-content"
            data-sidebar={collapsed ? "collapsed" : "open"}
            tabIndex={-1}
            className="flex-1 min-w-0 ml-[var(--app-sidebar)] max-md:ml-0 duration-200 transition-[margin] outline-none w-[calc(100%-var(--app-sidebar))] max-md:w-full"
          >
            <Breadcrumbs />

            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </>
      )}
    </div>
  );
};

export default AppLayout;
