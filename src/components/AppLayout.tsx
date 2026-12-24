import { Outlet, useLocation, useNavigate } from "react-router-dom";
import AppSidebar from "./AppSidebar";

import { useIsMobile } from "@/hooks/use-mobile";
import { useEffect, useState, useRef } from "react";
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
import { useServiceOrderRealtime } from "@/features/service-orders";

const AppLayout = () => {
  useServiceOrderRealtime();
  const isMobile = useIsMobile();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  // Mesmo estado do menu recolhido guardado por AppSidebar (promo.sidebar-collapsed)
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem("promo.sidebar-collapsed") === "1";
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const navigate = useNavigate();
  const touchStartRef = useRef<number | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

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
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-primary focus:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-ring"
      >
        Pular para o conteúdo
      </a>
      <CommandPalette />
      <OnboardingDialog />
      <KeyboardShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
      <OnboardingTour />

      {isMobile ? (
        <>
          <header className="fixed inset-x-0 top-0 z-40 h-14 flex items-center px-3 bg-card border-b border-border">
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
              <Menu className="h-4 w-4" aria-hidden="true" />
            </Button>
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

          <main id="main-content" className="flex-1 min-w-0 pt-14">
            <div className="p-4 flex items-center gap-4">
              <Breadcrumbs />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          </main>
        </>
      ) : (
        <>
          <AppSidebar onCollapseChange={setCollapsed} />
          <ScrollToTop />
          <main
            id="main-content"
            data-sidebar={collapsed ? "collapsed" : "open"}
            className="flex-1 min-w-0 ml-[var(--app-sidebar)] duration-200 transition-[margin]"
          >
            <div className="p-4 pb-0 flex items-center gap-4">
              <Breadcrumbs />
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={location.pathname}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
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
