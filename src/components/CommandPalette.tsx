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
import { ScanText } from "lucide-react";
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
  value?: string;
}

const semAcento = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/** Palavras de apoio, sem acento, para achar a tela por outro nome. */
const APOIOS: Record<string, string> = {
  "/dam": "arquivos dam",
  "/dam/preview": "pre-visualizacao arquivos",
  "/dam/trash": "excluidos",
  "/mockup/templates": "modelos",
  "/magicup/jobs": "fila de geracoes",
  "/mockup/service-dashboard": "painel ordens de servico",
};

/** Uma entrada por item do menu, com o nome, o grupo e as palavras de apoio. */
const pages: Pagina[] = [
  ...modules.flatMap((modulo) =>
    modulo.children.map((item) => ({
      label: item.label,
      path: item.path,
      icon: item.icon,
      group: modulo.label,
    })),
  ),
  ...rodape.map((item) => ({ ...item, group: "Navegação" })),
].map((p) => ({
  ...p,
  value: semAcento(`${p.label} ${p.group} ${APOIOS[p.path] ?? ""}`),
}));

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

  // O botão Busca rápida do menu abre esta janela.
  useEffect(() => {
    const abrir = () => setOpen(true);
    window.addEventListener("promo-open-palette", abrir);
    return () => window.removeEventListener("promo-open-palette", abrir);
  }, [setOpen]);

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Busca rápida">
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
                    value={page.value}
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
