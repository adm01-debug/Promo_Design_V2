import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  Image,
  Film,
  Palette,
  Camera,
  User,
  History,
  FolderOpen,
  ClipboardList,
  BarChart3,
  BookOpen,
  Eye,
  Wand2,
  Home,
  ScanText,
  Sparkles,
  ListTodo,
  LayoutTemplate,
} from "lucide-react";
import { modules, rodape } from "@/components/nav-items";
import { supabase } from "@/integrations/supabase/client";
import { useOrganizations } from "@/hooks/use-organization";
import { toast } from "sonner";

type Icone = React.ComponentType<{ className?: string }>;
interface Pagina {
  label: string;
  path: string;
  icon: Icone;
  group: string;
}

const fixas: Pagina[] = [
  { label: "Dashboard", path: "/", icon: Home, group: "Navegação" },
  ...rodape
    .filter((r) => r.path !== "/audit")
    .map((r) => ({ ...r, group: "Navegação" })),
  { label: "Novo Mockup", path: "/mockup/new", icon: Image, group: "Mockup Studio" },
  { label: "Rascunhos", path: "/mockup/drafts", icon: FolderOpen, group: "Mockup Studio" },
  {
    label: "Templates",
    path: "/mockup/templates",
    icon: LayoutTemplate,
    group: "Mockup Studio",
  },
  {
    label: "Ordens de Serviço",
    path: "/mockup/service-orders",
    icon: ClipboardList,
    group: "Mockup Studio",
  },
  {
    label: "Dashboard OS",
    path: "/mockup/service-dashboard",
    icon: BarChart3,
    group: "Mockup Studio",
  },
  { label: "Histórico", path: "/mockup/history", icon: History, group: "Mockup Studio" },
  { label: "Catálogo", path: "/catalog", icon: Image, group: "Mockup Studio" },
  { label: "Gerar Imagem", path: "/magicup/generate", icon: Wand2, group: "Magic Up" },
  { label: "Banco de Prompts", path: "/magicup/prompts", icon: BookOpen, group: "Magic Up" },
  { label: "Histórico", path: "/magicup/history", icon: History, group: "Magic Up" },
  { label: "Fila de Jobs", path: "/magicup/jobs", icon: ListTodo, group: "Magic Up" },
  { label: "Estilos", path: "/magicup/styles", icon: Palette, group: "Magic Up" },
  { label: "Novo Vídeo", path: "/video/new", icon: Film, group: "Video Studio" },
  { label: "Cinema Mode", path: "/video/cinema", icon: Eye, group: "Video Studio" },
  {
    label: "Inspiração",
    path: "/video/inspiration",
    icon: Sparkles,
    group: "Video Studio",
  },
  { label: "Moodboard", path: "/video/moodboard", icon: Palette, group: "Video Studio" },
  { label: "Photodump", path: "/video/photodump", icon: Camera, group: "Video Studio" },
  { label: "Character Studio", path: "/video/characters", icon: User, group: "Video Studio" },
  { label: "Histórico", path: "/video/history", icon: History, group: "Video Studio" },
];

/** Todo item do menu precisa aparecer na busca: o que faltar entra aqui. */
const pages: Pagina[] = [
  ...fixas,
  ...modules
    .flatMap((modulo) => modulo.children.map((item) => ({ ...item, group: modulo.label })))
    .filter((item) => !fixas.some((p) => p.path === item.path)),
];

interface CommandPaletteProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const CommandPalette = ({ open: controlledOpen, onOpenChange }: CommandPaletteProps) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const navigate = useNavigate();
  const { currentOrgId } = useOrganizations();

  const open = controlledOpen ?? internalOpen;
  const setOpen = onOpenChange ?? setInternalOpen;

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(!open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, setOpen]);

  const handleSelect = useCallback(
    (path: string) => {
      setOpen(false);
      navigate(path);
    },
    [navigate, setOpen],
  );

  const handleIndexOcr = useCallback(async () => {
    setOpen(false);
    if (!currentOrgId) {
      toast.error("Selecione uma organização primeiro");
      return;
    }
    const { data, error } = await supabase
      .from("assets")
      .select("id, file_path, mime_type")
      .eq("organization_id", currentOrgId)
      .eq("ocr_status", "none")
      .like("mime_type", "image/%")
      .limit(100);
    if (error) {
      toast.error("Não foi possível carregar os arquivos pendentes. Tente novamente.");
      return;
    }
    const pending = (data ?? []) as { id: string; file_path: string; mime_type: string | null }[];
    if (pending.length === 0) {
      toast.success("Nenhuma imagem pendente de OCR");
      return;
    }
    const total = pending.length;
    const toastId = toast.loading(`Indexando OCR: 0/${total}`);
    let done = 0;
    let failed = 0;
    for (const a of pending) {
      try {
        const { error: invErr } = await supabase.functions.invoke("asset-ocr", {
          body: { assetId: a.id, filePath: a.file_path, mimeType: a.mime_type ?? "" },
        });
        if (invErr) failed++;
      } catch {
        failed++;
      }
      done++;
      toast.loading(`Indexando OCR: ${done}/${total}`, { id: toastId });
      // 500ms delay to avoid 429
      await new Promise((r) => setTimeout(r, 500));
    }
    toast.success(`OCR concluído: ${done - failed}/${total} processados`, { id: toastId });
  }, [currentOrgId, setOpen]);

  const groups = [...new Set(pages.map((p) => p.group))];

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Buscar páginas, ações..." />
      <CommandList>
        <CommandEmpty>Nenhum resultado encontrado.</CommandEmpty>
        {groups.map((group, gi) => (
          <div key={group}>
            {gi > 0 && <CommandSeparator />}
            <CommandGroup heading={group}>
              {pages
                .filter((p) => p.group === group)
                .map((page) => (
                  <CommandItem
                    key={page.path}
                    value={`${page.label} ${page.group}`}
                    onSelect={() => handleSelect(page.path)}
                    className="gap-3 cursor-pointer"
                  >
                    <page.icon className="w-4 h-4 text-muted-foreground" />
                    <span>{page.label}</span>
                  </CommandItem>
                ))}
            </CommandGroup>
          </div>
        ))}
        <CommandSeparator />
        <CommandGroup heading="Ações">
          <CommandItem
            value="DAM Indexar OCR de imagens pendentes"
            onSelect={handleIndexOcr}
            className="gap-3 cursor-pointer"
          >
            <ScanText className="w-4 h-4 text-muted-foreground" />
            <span>DAM: Indexar OCR de imagens pendentes</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
};

export default CommandPalette;
