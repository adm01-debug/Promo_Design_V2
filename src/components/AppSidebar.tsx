import { useState, useMemo, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useServiceOrders } from "@/features/service-orders";
import { motion, AnimatePresence } from "framer-motion";

import {
  Layers,
  Image,
  Sparkles,
  History,
  Settings,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Palette,
  Wand2,
  BookOpen,
  Video,
  Film,
  Camera,
  Eye,
  User,
  ClipboardList,
  BarChart3,
  Keyboard,
  LogOut,
  Package,
  GraduationCap,
  Building2,
  Users,
  ScrollText,
  FolderArchive,
  Folder,
  Trash2,
  Heart,
  LayoutDashboard,
  SlidersHorizontal,
  LayoutTemplate,
  GitCompareArrows,
  ListTodo,
  Webhook,
} from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import NotificationPanel from "./NotificationPanel";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const modules = [
  {
    id: "dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    path: "/",
    description: "Visão geral",
    children: [
      { label: "Visão Geral", path: "/", icon: LayoutDashboard },
      { label: "Analytics", path: "/dashboard/analytics", icon: BarChart3 },
      { label: "Widgets", path: "/dashboard/widgets", icon: SlidersHorizontal },
    ],
  },
  {
    id: "mockup",
    label: "Mockup Studio",
    icon: Image,
    path: "/mockup",
    description: "Layout Técnico",
    children: [
      { label: "Novo Mockup", path: "/mockup/new", icon: Palette },
      { label: "Rascunhos", path: "/mockup/drafts", icon: FolderOpen },
      { label: "Templates", path: "/mockup/templates", icon: LayoutTemplate },
      { label: "Comparador", path: "/mockup/compare", icon: GitCompareArrows },
      { label: "Ordens de Serviço", path: "/mockup/service-orders", icon: ClipboardList },
      { label: "Dashboard OS", path: "/mockup/service-dashboard", icon: BarChart3 },
      { label: "Catálogo", path: "/catalog", icon: Package },
      { label: "Clientes", path: "/clients", icon: Users },
      { label: "Biblioteca (DAM)", path: "/dam", icon: FolderArchive },
      { label: "Coleções", path: "/dam/collections", icon: Folder },
      { label: "Preview de Assets", path: "/dam/preview", icon: Eye },
      { label: "Lixeira", path: "/dam/trash", icon: Trash2 },
      { label: "Histórico", path: "/mockup/history", icon: History },
    ],
  },
  {
    id: "magicup",
    label: "Magic Up",
    icon: Sparkles,
    path: "/magicup",
    description: "Suíte Publicitária IA",
    children: [
      { label: "Gerar Imagem", path: "/magicup/generate", icon: Wand2 },
      { label: "Banco de Prompts", path: "/magicup/prompts", icon: BookOpen },
      { label: "Histórico", path: "/magicup/history", icon: History },
      { label: "Favoritos", path: "/magicup/favorites", icon: Heart },
      { label: "Estilos", path: "/magicup/styles", icon: Palette },
      { label: "Fila de Jobs", path: "/magicup/jobs", icon: ListTodo },
    ],
  },
  {
    id: "video",
    label: "Video Studio",
    icon: Video,
    path: "/video",
    description: "Vídeos Publicitários",
    children: [
      { label: "Novo Vídeo", path: "/video/new", icon: Film },
      { label: "Cinema Mode", path: "/video/cinema", icon: Eye },
      { label: "Inspiração", path: "/video/inspiration", icon: Sparkles },
      { label: "Moodboard", path: "/video/moodboard", icon: Palette },
      { label: "Photodump", path: "/video/photodump", icon: Camera },
      { label: "Character Studio", path: "/video/characters", icon: User },
      { label: "Histórico", path: "/video/history", icon: History },
    ],
  },
];

/** Caminhos que a tela aberta ocupa no menu (ordem do mais específico ao mais genérico). */
const ALIAS_PATH: Record<string, string> = {
  "/mockup/service-order": "/mockup/service-orders",
  "/mockup/editor": "/mockup/drafts",
};

const casaCaminho = (pathname: string, path: string) =>
  pathname === path || (path !== "/" && pathname.startsWith(path + "/"));

/** Item do menu que representa a tela aberta: em caso de empate vence o caminho mais longo. */
function itemAtivo(pathname: string, candidatos: string[]): string | null {
  const alvo = ALIAS_PATH[pathname] ?? pathname;
  let melhor: string | null = null;
  for (const c of candidatos) {
    if (casaCaminho(alvo, c) && (!melhor || c.length > melhor.length)) melhor = c;
  }
  return melhor;
}

const CHAVE_RECOLHIDO = "promo.sidebar-collapsed";

const lerRecolhido = () => {
  try {
    return localStorage.getItem(CHAVE_RECOLHIDO) === "1";
  } catch {
    return false;
  }
};

interface AppSidebarProps {
  onCollapseChange?: (collapsed: boolean) => void;
  /** Dentro da gaveta do celular: sempre aberta e sem o botão de recolher */
  naGaveta?: boolean;
}

const AppSidebar = ({ onCollapseChange, naGaveta }: AppSidebarProps) => {
  const { user, signOut } = useAuth();
  const location = useLocation();

  const [collapsed, setCollapsedState] = useState(() => (naGaveta ? false : lerRecolhido()));

  const [expandedModule, setExpandedModule] = useState<string | null>(() => {
    const mod = modules.find((m) =>
      itemAtivo(
        location.pathname,
        m.children.map((c) => c.path),
      ),
    );
    return mod ? mod.id : null;
  });
  const ativoRef = useRef<HTMLAnchorElement | null>(null);

  // Abre o módulo da tela aberta quando a navegação muda de módulo, sem fechar o que a pessoa abriu
  useEffect(() => {
    const mod = modules.find((m) =>
      itemAtivo(
        location.pathname,
        m.children.map((c) => c.path),
      ),
    );
    if (mod) setExpandedModule(mod.id);
  }, [location.pathname]);

  // Traz o item ativo à vista depois da animação de abertura (200 ms)
  useEffect(() => {
    const t = window.setTimeout(() => {
      ativoRef.current?.scrollIntoView({ block: "nearest" });
    }, 220);
    return () => window.clearTimeout(t);
  }, [location.pathname, expandedModule, collapsed]);

  // Badge counts (sobre o conjunto completo de ordens, não só a 1ª página)
  const { orders } = useServiceOrders({ fetchAll: true });
  const badgeCounts = useMemo(() => {
    const abertas = orders.filter(
      (o) => o.status === "aberta" || o.status === "em_producao",
    ).length;
    return { mockup: abertas };
  }, [orders]);

  const userInitials = useMemo(() => {
    const email = user?.email ?? "";
    const parts = email.split("@")[0].split(/[._-]/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return email.slice(0, 2).toUpperCase() || "U";
  }, [user?.email]);

  const mudarRecolhido = (valor: boolean) => {
    setCollapsedState(valor);
    if (!naGaveta) onCollapseChange?.(valor);
    try {
      localStorage.setItem(CHAVE_RECOLHIDO, valor ? "1" : "0");
    } catch {
      /* sem localStorage: o estado vale só nesta sessão */
    }
  };

  const toggleModule = (id: string) => {
    setExpandedModule(expandedModule === id ? null : id);
  };

  const ModuleButton = ({ mod }: { mod: (typeof modules)[0] }) => {
    const isActive = mod.children.some((c) => itemAtivo(location.pathname, [c.path]));
    const isExpanded = expandedModule === mod.id && !collapsed;
    const btn = (
      <button
        onClick={() => {
          if (collapsed) {
            mudarRecolhido(false);
            setExpandedModule(mod.id);
          } else {
            toggleModule(mod.id);
          }
        }}
        aria-expanded={isExpanded}
        aria-controls={`submenu-${mod.id}`}
        aria-label={collapsed ? mod.label : undefined}
        className={`w-full flex items-center gap-3 h-10 px-3 [@media(pointer:coarse)]:h-11 rounded-lg transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
          isActive
            ? "bg-sidebar-accent text-sidebar-accent-foreground"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
        }`}
      >
        <mod.icon
          className={`w-5 h-5 shrink-0 ${isActive ? "text-sidebar-primary" : ""}`}
          aria-hidden="true"
        />
        {!collapsed && (
          <>
            <div className="flex-1 text-left text-sm font-semibold">{mod.label}</div>
            {badgeCounts[mod.id as keyof typeof badgeCounts] > 0 && (
              <span className="min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-primary/15 text-primary font-semibold ">
                {badgeCounts[mod.id as keyof typeof badgeCounts]}
              </span>
            )}
            <ChevronRight
              className={`w-4.5 h-4.5 transition-transform ${isExpanded ? "rotate-90" : ""}`}
              aria-hidden="true"
            />
          </>
        )}
      </button>
    );

    // Na gaveta o foco cai no primeiro módulo ao abrir, e a dica apareceria sozinha.
    if (naGaveta) return btn;

    // Aberto, a dica descreve o módulo; recolhido, diz o nome dele.
    return (
      <Tooltip>
        <TooltipTrigger asChild>{btn}</TooltipTrigger>
        <TooltipContent side="right" className={collapsed ? "font-semibold" : undefined}>
          {collapsed ? mod.label : mod.description}
        </TooltipContent>
      </Tooltip>
    );
  };

  const openShortcuts = () => {
    window.dispatchEvent(new Event("promo-open-shortcuts"));
  };

  return (
    <aside
      data-sidebar={collapsed ? "collapsed" : "open"}
      className={`bg-sidebar border-r border-sidebar-border flex flex-col ${
        naGaveta
          ? "relative h-full w-60"
          : "fixed left-0 top-0 z-sidebar h-screen touch-none w-[var(--app-sidebar)] transition-[width] duration-200"
      }`}
      role="navigation"
      aria-label="Barra lateral principal"
    >
      <div
        className={`h-14 flex items-center px-4 border-b border-sidebar-border shrink-0 ${
          naGaveta ? "pr-12" : ""
        }`}
      >
        <Link
          to="/"
          className="flex items-center gap-2 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg"
          aria-label="Ir para o Dashboard — Promo Design"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-primary-foreground" aria-hidden="true" />
          </div>
          <AnimatePresence>
            {!collapsed && (
              <motion.span
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: "auto" }}
                exit={{ opacity: 0, width: 0 }}
                className="font-display font-semibold text-lg text-foreground whitespace-nowrap"
              >
                Promo <span className="text-gradient-primary">Design</span>
              </motion.span>
            )}
          </AnimatePresence>
        </Link>
      </div>

      <nav
        className="flex-1 overflow-y-auto py-3 px-2 space-y-1"
        aria-label="Módulos"
        data-tour="sidebar-nav"
      >
        {modules.map((mod) => {
          const isExpanded = expandedModule === mod.id && !collapsed;

          return (
            <div key={mod.id}>
              <ModuleButton mod={mod} />

              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                    id={`submenu-${mod.id}`}
                    role="region"
                    aria-label={`Submenu de ${mod.label}`}
                  >
                    <ul
                      className="ml-4 mt-1 space-y-0.5 border-l border-sidebar-border pl-3"
                      role="list"
                    >
                      {mod.children.map((child) => {
                        const itemMaisLongo = itemAtivo(
                          location.pathname,
                          mod.children.map((c) => c.path),
                        );
                        const childActive = itemMaisLongo === child.path;
                        return (
                          <li key={child.path}>
                            <Link
                              ref={childActive ? ativoRef : undefined}
                              to={child.path}
                              aria-current={childActive ? "page" : undefined}
                              className={`relative flex items-center gap-2 px-3 py-2 [@media(pointer:coarse)]:min-h-11 rounded-md text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                                childActive
                                  ? "text-sidebar-primary bg-sidebar-accent/60 font-medium"
                                  : "text-sidebar-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/30"
                              }`}
                            >
                              {childActive && (
                                <motion.span
                                  layoutId="active-child-indicator"
                                  className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-primary"
                                />
                              )}
                              <child.icon className="w-4.5 h-4.5" aria-hidden="true" />
                              {child.label}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-2">
        <div className="flex items-center gap-3 h-10 px-3" aria-label="Informações do usuário">
          <div className="relative shrink-0">
            <Avatar className="h-8 w-8" aria-hidden="true">
              <AvatarFallback className="bg-gradient-primary text-xs font-semibold text-primary-foreground">
                {userInitials}
              </AvatarFallback>
            </Avatar>
            <span
              className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-success rounded-full border-2 border-sidebar"
              aria-label="Online"
            />
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-sidebar-accent-foreground truncate">
                {user?.email ?? "Usuário"}
              </p>
              <p className="text-caption text-sidebar-foreground" aria-live="polite">
                Online
              </p>
            </div>
          )}
        </div>

        <div className={cn("flex items-center", collapsed ? "flex-col gap-1" : "justify-between")}>
          <ThemeToggle />

          <NotificationPanel naGaveta={naGaveta} />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={openShortcuts}
                aria-label="Abrir atalhos de teclado"
                className="text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                onClick={openShortcuts}
                aria-label="Abrir atalhos de teclado"
                className="inline-flex items-center justify-center h-8 w-8 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Keyboard className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side={collapsed ? "right" : "top"}>
              Atalhos de teclado (busca rápida: ⌘K)
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => {
                  localStorage.removeItem("promo-tour-completed");
                  window.location.href = "/";
                }}
                aria-label="Reiniciar tour de onboarding"
                className="inline-flex items-center justify-center h-8 w-8 [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </TooltipTrigger>
            <TooltipContent side={collapsed ? "right" : "top"}>
              Reiniciar tour de onboarding
            </TooltipContent>
          </Tooltip>
        </div>

        <NavLink
          end
          to="/settings"
          aria-label="Configurações"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 h-8 px-3 [@media(pointer:coarse)]:h-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
            )
          }
        >
          <Settings className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="text-sm">Configurações</span>}
        </NavLink>

        <NavLink
          end
          to="/organization"
          aria-label="Organização"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 h-8 px-3 [@media(pointer:coarse)]:h-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
            )
          }
        >
          <Building2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="text-sm">Organização</span>}
        </NavLink>

        <NavLink
          end
          to="/integrations"
          aria-label="Integrações"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 h-8 px-3 [@media(pointer:coarse)]:h-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
            )
          }
        >
          <Webhook className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="text-sm">Integrações</span>}
        </NavLink>

        <NavLink
          end
          to="/audit"
          aria-label="Trilha de auditoria"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 h-8 px-3 [@media(pointer:coarse)]:h-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
            )
          }
        >
          <ScrollText className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="text-sm">Auditoria</span>}
        </NavLink>

        <NavLink
          end
          to="/docs"
          aria-label="Documentação técnica"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 h-8 px-3 [@media(pointer:coarse)]:h-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
              isActive && "bg-sidebar-accent text-sidebar-accent-foreground",
            )
          }
        >
          <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span className="text-sm">Documentação</span>}
        </NavLink>

        <AlertDialog>
          <AlertDialogTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => {
                  localStorage.removeItem("promo-tour-completed");
                  window.location.href = "/";
                }}
                aria-label="Reiniciar tour de onboarding"
                className="text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
              aria-label="Sair da conta"
              className="w-full flex items-center gap-3 h-8 px-3 [@media(pointer:coarse)]:h-11 rounded-lg text-destructive hover:bg-destructive/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              {!collapsed && <span className="text-sm">Sair</span>}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deseja sair?</AlertDialogTitle>
              <AlertDialogDescription>
                Você será desconectado da sua conta. Tem certeza que deseja continuar?
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={signOut}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Sair
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {!naGaveta && (
            <Button
              variant="ghost"
              aria-label="Sair da conta"
              className="w-full justify-start gap-3 px-3 text-destructive hover:bg-destructive/10 hover:text-destructive [@media(pointer:coarse)]:h-11"
            onClick={() => mudarRecolhido(!collapsed)}
            aria-label={collapsed ? "Expandir barra lateral" : "Recolher barra lateral"}
            className="w-full flex items-center gap-3 h-8 px-3 [@media(pointer:coarse)]:h-11 rounded-lg text-sidebar-foreground hover:bg-sidebar-accent/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-sm">Recolher</span>
              </>
            )}
          </Button>
        )}
      </div>
    </aside>
  );
};

export default AppSidebar;
