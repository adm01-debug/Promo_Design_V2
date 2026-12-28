import { useState } from "react";
import { plural } from "@/lib/plural";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Check, FolderPlus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useDamCollections } from "../hooks/use-dam-collections";
import type { Asset } from "../hooks/use-assets";
import { Spinner } from "@/components/ui/spinner";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: Asset;
}

export function AddToCollectionDialog({ open, onOpenChange, asset }: Props) {
  const { items, addAsset, refetch } = useDamCollections();
  const qc = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const membership = useQuery({
    queryKey: ["dam-collection-membership", asset.id],
    enabled: open,
    queryFn: async (): Promise<Set<string>> => {
      const { data, error } = await supabase
        .from("dam_collection_assets")
        .select("collection_id")
        .eq("asset_id", asset.id)
        .limit(500);
      if (error) throw error;
      return new Set((data ?? []).map((r) => r.collection_id));
    },
  });

  const memberIds = membership.data ?? new Set<string>();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Adicionar a uma coleção</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 pt-1 max-h-72 overflow-y-auto">
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Nenhuma coleção ainda. Crie uma em Coleções na barra lateral.
            </p>
          )}
          {items.map((c) => {
            const isMember = memberIds.has(c.id);
            return (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{c.name}</div>
                  <Badge variant="secondary" className="mt-0.5">
                    {plural(c.assetCount, "arquivo", "arquivos")}
                  </Badge>
                </div>
                <Button
                  variant={isMember ? "ghost" : "outline"}
                  size="sm"
                  disabled={busyId === c.id || isMember}
                  onClick={async () => {
                    setBusyId(c.id);
                    try {
                      await addAsset.mutateAsync({ collection_id: c.id, asset_id: asset.id });
                      await refetch();
                      // Sem invalidar, reabrir o dialogo mostrava a colecao
                      // recem-adicionada como se ainda nao tivesse o arquivo.
                      await qc.invalidateQueries({
                        queryKey: ["dam-collection-membership", asset.id],
                      });
                      toast.success(`Adicionado a "${c.name}"`);
                    } catch {
                      toast.error("Não foi possível adicionar à coleção. Tente novamente.");
                    } finally {
                      setBusyId(null);
                    }
                  }}
                >
                  {busyId === c.id ? (
                    <Spinner size="sm" />
                  ) : isMember ? (
                    <Check className="w-4 h-4 shrink-0" />
                  ) : (
                    <FolderPlus className="w-4 h-4 shrink-0" />
                  )}
                  {isMember ? "Adicionado" : "Adicionar"}
                </Button>
              </div>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
