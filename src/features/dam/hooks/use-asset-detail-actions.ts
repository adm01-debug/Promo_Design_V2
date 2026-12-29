import { useState, useEffect } from "react";
import { toast } from "sonner";
import { downloadUrl } from "@/lib/utils";
import { useRegistrarSaida } from "@/hooks/use-registrar-saida";
import { getAssetSignedUrl, type Asset } from "../hooks/use-assets";

export function useAssetDetailActions(
  asset: Asset | null,
  {
    toggleFavorite,
  }: {
    toggleFavorite: (id: string) => boolean;
  },
) {
  const [url, setUrl] = useState<string | null>(null);
  const registrarSaida = useRegistrarSaida();

  useEffect(() => {
    if (!asset) {
      setUrl(null);
      return;
    }
    getAssetSignedUrl(asset.file_path, 3600).then(setUrl);
  }, [asset]);

  const handleDownload = async () => {
    if (!url || !asset) return;
    if (
      !(await registrarSaida({ tipo: "arquivo_original", registro: asset.id, detalhe: asset.name }))
    )
      return;
    downloadUrl(url, asset.name);
  };

  const handleCopyUrl = async () => {
    if (!url || !asset) return;
    if (
      !(await registrarSaida({ tipo: "link_do_arquivo", registro: asset.id, detalhe: asset.name }))
    )
      return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success("URL copiada");
    } catch {
      toast.error("Não foi possível copiar o link. Tente novamente.");
    }
  };

  // Keyboard shortcut: F toggles favorite
  useEffect(() => {
    if (!asset) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key !== "f" && e.key !== "F") return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if (target.isContentEditable) return;
      }
      e.preventDefault();
      const nowFav = toggleFavorite(asset.id);
      toast.success(nowFav ? "Adicionado aos favoritos" : "Removido dos favoritos");
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [asset, toggleFavorite]);

  return {
    url,
    handleCopyUrl,
    handleDownload,
  };
}
