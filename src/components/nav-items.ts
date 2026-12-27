import {
  Image,
  Sparkles,
  History,
  Settings,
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
  Package,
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

export const modules = [
  {
    id: "dashboard",
    label: "Painel",
    icon: LayoutDashboard,
    path: "/",
    description: "Visão geral",
    children: [
      { label: "Visão geral", path: "/", icon: LayoutDashboard },
      { label: "Análises", path: "/dashboard/analytics", icon: BarChart3 },
      { label: "Blocos do painel", path: "/dashboard/widgets", icon: SlidersHorizontal },
    ],
  },
  {
    id: "mockup",
    label: "Mockup Studio",
    icon: Image,
    path: "/mockup",
    description: "Layout técnico",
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
      { label: "Preview de ativos", path: "/dam/preview", icon: Eye },
      { label: "Lixeira", path: "/dam/trash", icon: Trash2 },
      { label: "Histórico", path: "/mockup/history", icon: History },
    ],
  },
  {
    id: "magicup",
    label: "Magic Up",
    icon: Sparkles,
    path: "/magicup",
    description: "Suíte publicitária IA",
    children: [
      { label: "Gerar Imagem", path: "/magicup/generate", icon: Wand2 },
      { label: "Banco de Prompts", path: "/magicup/prompts", icon: BookOpen },
      { label: "Histórico", path: "/magicup/history", icon: History },
      { label: "Favoritos", path: "/magicup/favorites", icon: Heart },
      { label: "Estilos", path: "/magicup/styles", icon: Palette },
      { label: "Fila de jobs", path: "/magicup/jobs", icon: ListTodo },
    ],
  },
  {
    id: "video",
    label: "Video Studio",
    icon: Video,
    path: "/video",
    description: "Vídeos publicitários",
    children: [
      { label: "Novo Vídeo", path: "/video/new", icon: Film },
      { label: "Modo cinema", path: "/video/cinema", icon: Eye },
      { label: "Inspiração", path: "/video/inspiration", icon: Sparkles },
      { label: "Moodboard", path: "/video/moodboard", icon: Palette },
      { label: "Photodump", path: "/video/photodump", icon: Camera },
      { label: "Character Studio", path: "/video/characters", icon: User },
      { label: "Histórico", path: "/video/history", icon: History },
    ],
  },
];

/** Menu de pé: telas sem módulo, cada uma com a própria trilha. */
export const rodape = [
  { label: "Configurações", path: "/settings", icon: Settings },
  { label: "Organização", path: "/organization", icon: Building2 },
  { label: "Integrações", path: "/integrations", icon: Webhook },
  { label: "Auditoria", path: "/audit", icon: ScrollText },
  { label: "Documentação", path: "/docs", icon: BookOpen },
];

export interface TrilhaItem {
  rotulo: string;
  /** Sem `to` o item é a tela atual, mostrado como texto. */
  to?: string;
}

const ALIAS_TRILHA: Record<string, string> = {
  "/mockup/service-order": "/mockup/service-orders",
  "/mockup/editor": "/mockup/drafts",
  "/video/gallery": "/video/inspiration",
};

/** Nome de um trecho de endereço que não é tela do menu. */
const ROTULO_TRECHO: Record<string, string> = {
  brand: "Guia da marca",
  history: "Histórico",
  new: "Novo",
  edit: "Editar",
  preview: "Preview",
  collections: "Coleções",
  trash: "Lixeira",
  event: "Evento",
};

function rotuloDoTrecho(seg: string): string {
  const fixo = ROTULO_TRECHO[seg];
  if (fixo) return fixo;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}/i.test(seg)) return "Detalhe";
  return seg.charAt(0).toUpperCase() + seg.slice(1);
}

const casaCaminhoTrilha = (pathname: string, path: string) =>
  pathname === path || (path !== "/" && pathname.startsWith(path + "/"));

/** Item do menu que representa a tela aberta: em caso de empate vence o caminho mais longo. */
function itemDaTela(pathname: string) {
  const alvo = ALIAS_TRILHA[pathname] ?? pathname;
  let melhor: { item: { label: string; path: string }; modulo: (typeof modules)[number] } | null =
    null;
  for (const modulo of modules) {
    for (const item of modulo.children) {
      if (!casaCaminhoTrilha(alvo, item.path)) continue;
      if (!melhor || item.path.length > melhor.item.path.length) melhor = { item, modulo };
    }
  }
  return melhor;
}

/**
 * Caminho no topo da tela com os mesmos nomes do menu.
 * Caminho desconhecido devolve lista vazia.
 */
export function montarTrilha(pathname: string, nomeCliente?: string | null): TrilhaItem[] {
  const limpo = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  const rodapeItem = rodape.find((r) => casaCaminhoTrilha(limpo, r.path));
  if (limpo === "/") return [{ rotulo: "Dashboard" }];
  if (rodapeItem) {
    if (rodapeItem.path === "/docs" && limpo !== "/docs")
      return [{ rotulo: rodapeItem.label, to: rodapeItem.path }, { rotulo: "Padrão visual" }];
    if (limpo === "/audit") return [{ rotulo: rodapeItem.label }];
    if (limpo.startsWith("/audit/event/"))
      return [{ rotulo: rodapeItem.label, to: rodapeItem.path }, { rotulo: "Evento" }];
    if (limpo === "/organization/archived")
      return [{ rotulo: rodapeItem.label, to: rodapeItem.path }, { rotulo: "Arquivados" }];
    return [{ rotulo: rodapeItem.label }];
  }

  const cliente = limpo.match(/^\/clients\/([^/]+)\/brand(\/history)?$/);
  if (cliente) {
    const base = [
      { rotulo: "Mockup Studio", to: "/mockup/new" },
      { rotulo: "Clientes", to: "/clients" },
      { rotulo: nomeCliente || "Cliente" },
    ];
    return cliente[2]
      ? [
          ...base,
          { rotulo: "Guia da marca", to: `/clients/${cliente[1]}/brand` },
          { rotulo: "Histórico" },
        ]
      : [...base, { rotulo: "Guia da marca" }];
  }

  if (limpo === "/mockup/service-order")
    return [
      { rotulo: "Mockup Studio", to: "/mockup/new" },
      { rotulo: "Ordens de Serviço", to: "/mockup/service-orders" },
      { rotulo: "Ordem de Serviço" },
    ];

  if (limpo === "/mockup/editor")
    return [
      { rotulo: "Mockup Studio", to: "/mockup/new" },
      { rotulo: "Rascunhos", to: "/mockup/drafts" },
      { rotulo: "Editor" },
    ];

  const segments = limpo.split("/").filter(Boolean);
  const achado = itemDaTela(limpo);
  if (!achado) return [];
  const { item, modulo } = achado;
  if (item.path === "/") return [{ rotulo: item.label }];
  // Telas dentro de uma pasta sem link (ex.: /dam/preview) mostram módulo › pasta › tela.
  const pasta = segments.slice(1, -1);
  const itens: TrilhaItem[] = [{ rotulo: modulo.label, to: modulo.path }];
  pasta.forEach((seg) => itens.push({ rotulo: rotuloDoTrecho(seg) }));
  itens.push({ rotulo: item.label });
  return itens;
}
