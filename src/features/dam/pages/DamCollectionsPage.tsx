import { useState } from "react";
import { plural } from "@/lib/plural";
import { useQuery } from "@tanstack/react-query";
import ErrorState from "@/components/ErrorState";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import EmptyState from "@/components/EmptyState";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Folder, FolderPlus, FolderOpen, Trash2, Pencil, Images, ArrowLeft, X } from "lucide-react";
import { useConfirm } from "@/components/ConfirmDialog";
import { toast } from "sonner";
import { useOrganizations } from "@/hooks/use-organization";
import { supabase } from "@/integrations/supabase/client";
import { useDamCollections } from "../hooks/use-dam-collections";
import { useAssets, type Asset } from "../hooks/use-assets";
import { AssetCard } from "../components/AssetCard";
import { AssetGridSkeleton } from "../components/AssetGridSkeleton";
import { AssetDetailDrawer } from "../components/AssetDetailDrawer";
import { Spinner } from "@/components/ui/spinner";
import { mensagemErro } from "@/lib/mensagem-erro";
import { PageTitle } from "../../../components/PageHeader";
import { useLocation, useSearchParams } from "react-router-dom";

export default function DamCollectionsPage() {
  const askConfirm = useConfirm();
  const { currentOrgId, can } = useOrganizations();
  const {
    items,
    isLoading,
    isError,
    refetch,
    create,
    rename,
    remove,
    addAsset,
    removeAsset,
    useCollectionAssets,
  } = useDamCollections();

  const [createOpen, setCreateOpen] = useState(false);
  const [createName, setCreateName] = useState("");
  const [createDesc, setCreateDesc] = useState("");
  const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
  const [renameName, setRenameName] = useState("");
  // Colecao aberta no endereco: recarregar mantem e o Voltar fecha
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get("colecao");
  const setSelectedId = (id: string | null) => {
    setSearchParams(
      (atual) => {
        const proximo = new URLSearchParams(atual);
        if (id) proximo.set("colecao", id);
        else proximo.delete("colecao");
        return proximo;
      },
      { state: location.state },
    );
  };
  const [detail, setDetail] = useState<Asset | null>(null);

  const selected = items.find((c) => c.id === selectedId) ?? null;
  const { data: links } = useCollectionAssets(selectedId);
  const assetIds = (links ?? []).map((l) => l.asset_id);

  const collectionAssets = useQuery({
    queryKey: ["dam-collection-asset-details", selectedId, assetIds.join(",")],
    enabled: Boolean(selectedId && assetIds.length > 0),
    queryFn: async (): Promise<Asset[]> => {
      if (!selectedId || assetIds.length === 0) return [];
      const { data, error } = await supabase
        .from("assets")
        .select("*")
        .in("id", assetIds)
        .limit(500);
      if (error) throw error;
      return (data ?? []) as Asset[];
    },
  });

  const { assets: allAssets, isLoading: allLoading } = useAssets(currentOrgId || "", {
    includeArchived: false,
    pageSize: 50,
  });

  if (!currentOrgId)
    return (
      <div className="p-6 text-center">
        <Card className="p-8">Selecione uma organização</Card>
      </div>
    );

  const canManage = can(["owner", "admin", "designer"]);
  const isInSelected = (assetId: string) => assetIds.includes(assetId);

  const handleCreate = async () => {
    try {
      await create.mutateAsync({ name: createName, description: createDesc || null });
      toast.success(`Coleção “${createName}” criada`);
      setCreateName("");
      setCreateDesc("");
    } catch (err) {
      toast.error(mensagemErro(err, "criar a coleção"));
    }
  };

  const handleRename = async () => {
    if (!renaming) return;
    try {
      await rename.mutateAsync({ id: renaming.id, name: renameName });
      toast.success(`Coleção “${renameName}” renomeada`);
    } catch (err) {
      toast.error(mensagemErro(err, "renomear a coleção"));
    }
  };

  const handleRemove = async (id: string, name: string) => {
    const ok = await askConfirm({
      title: `Excluir a coleção ${name}?`,
      description: "Os assets não serão apagados.",
      confirmLabel: "Excluir",
    });
    if (!ok) return;
    try {
      await remove.mutateAsync(id);
      toast.success(`Coleção “${name}” excluída`);
      if (selectedId === id) setSelectedId(null);
    } catch {
      toast.error("Não foi possível excluir a coleção. Tente novamente.");
    }
  };

  const handleToggleAsset = async (asset: Asset) => {
    if (!selectedId) return;
    try {
      if (isInSelected(asset.id)) {
        await removeAsset.mutateAsync({ collection_id: selectedId, asset_id: asset.id });
        toast.success(`Removido de "${selected?.name}"`);
      } else {
        await addAsset.mutateAsync({ collection_id: selectedId, asset_id: asset.id });
        toast.success(`Adicionado a "${selected?.name}"`);
      }
    } catch {
      toast.error("Não foi possível atualizar a coleção. Tente novamente.");
    }
  };

  return (
    <div className="p-6 space-y-6">
      <header className="flex items-center justify-between gap-4">
        <div>
          <PageTitle>
            <Folder className="w-6 h-6" />
            {selected ? selected.name : "Coleções"}
          </PageTitle>
          <p className="text-sm text-muted-foreground">
            {selected
              ? `${plural(assetIds.length, "arquivo", "arquivos")} na coleção`
              : "Organize seus assets em coleções"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {selected ? (
            <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
              <ArrowLeft className="w-4 h-4 " />
              Voltar
            </Button>
          ) : (
            canManage && (
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <FolderPlus className="w-4 h-4 " />
                Nova coleção
              </Button>
            )
          )}
        </div>
      </header>

      {selected ? (
        <div className="space-y-6">
          {collectionAssets.isLoading ? (
            <AssetGridSkeleton viewMode="grid" count={8} />
          ) : collectionAssets.data && collectionAssets.data.length > 0 ? (
            <>
              <h2 className="text-section font-semibold flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-muted-foreground" />
                {plural(assetIds.length, "arquivo", "arquivos")} na coleção
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {collectionAssets.data.map((a) => (
                  <div key={a.id} className="relative group">
                    {canManage && (
                      <Button
                        variant="secondary"
                        size="icon-sm"
                        className="absolute top-2 right-2 z-base bg-background/80 shadow-card"
                        aria-label={`Remover ${a.name} da coleção`}
                        onClick={() => handleToggleAsset(a)}
                      >
                        <X className="w-4 h-4 shrink-0" />
                      </Button>
                    )}
                    <AssetCard asset={a} onClick={() => setDetail(a)} />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <Card className="p-12 text-center text-muted-foreground">
              Esta coleção está vazia. Adicione assets abaixo.
            </Card>
          )}

          {canManage && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-section font-semibold flex items-center gap-2">
                  <Images className="w-5 h-5 text-muted-foreground" />
                  Biblioteca para adicionar
                </h2>
              </div>
              {allLoading ? (
                <Card className="p-8 text-center text-muted-foreground flex items-center justify-center gap-2">
                  <Spinner size="sm" /> Carregando biblioteca...
                </Card>
              ) : allAssets.length === 0 ? (
                <Card className="p-8 text-center text-muted-foreground">
                  Nenhum asset disponível na biblioteca.
                </Card>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {allAssets
                    .filter((a) => !isInSelected(a.id))
                    .slice(0, 20)
                    .map((a) => (
                      <div key={a.id} className="relative group">
                        <Button
                          variant="secondary"
                          size="icon-sm"
                          className="absolute top-2 right-2 z-base bg-background/80 shadow-card"
                          aria-label={`Adicionar ${a.name} à coleção`}
                          onClick={() => handleToggleAsset(a)}
                          disabled={addAsset.isPending || removeAsset.isPending}
                        >
                          <FolderPlus className="w-4 h-4 shrink-0" />
                        </Button>
                        <AssetCard asset={a} onClick={() => setDetail(a)} />
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}
        </div>
      ) : isLoading ? (
        <AssetGridSkeleton viewMode="grid" count={8} />
      ) : isError ? (
        <ErrorState
          size="page"
          title="Não foi possível carregar as coleções"
          onRetry={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Folder}
          title="Nenhuma coleção criada ainda"
          description={
            canManage ? "Crie uma coleção para organizar os arquivos da biblioteca." : undefined
          }
          actionLabel={canManage ? "Nova coleção" : undefined}
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {items.map((c) => (
            <Card
              key={c.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedId(c.id)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedId(c.id);
                }
              }}
              className="p-4 cursor-pointer hover:shadow-elevated transition-[color,background-color,border-color,box-shadow,transform,opacity] flex flex-col gap-3"
            >
              <div className="flex items-start justify-between">
                <FolderOpen className="w-8 h-8 text-muted-foreground" />
                {canManage && (
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Renomear ${c.name}`}
                      onClick={() => {
                        setRenaming({ id: c.id, name: c.name });
                        setRenameName(c.name);
                      }}
                    >
                      <Pencil className="w-4.5 h-4.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      aria-label={`Excluir ${c.name}`}
                      onClick={() => handleRemove(c.id, c.name)}
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </Button>
                  </div>
                )}
              </div>
              <div>
                <div className="font-medium line-clamp-2" title={c.name}>
                  {c.name}
                </div>
                {c.description && (
                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{c.description}</p>
                )}
              </div>
              <Badge variant="secondary" className="self-start">
                {plural(c.assetCount, "arquivo", "arquivos")}
              </Badge>
            </Card>
          ))}
        </div>
      )}

      {detail && (
        <AssetDetailDrawer
          asset={detail}
          onClose={() => setDetail(null)}
          onSelectAsset={(a) => setDetail(a)}
        />
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova coleção</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="collection-name">Nome</Label>
              <Input
                id="collection-name"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder="Ex.: Campanha de Natal"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="collection-desc">Descrição (opcional)</Label>
              <Textarea
                id="collection-desc"
                value={createDesc}
                onChange={(e) => setCreateDesc(e.target.value)}
                placeholder="O que faz parte desta coleção?"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={!createName.trim() || create.isPending}>
              Criar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!renaming} onOpenChange={(o) => !o && setRenaming(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renomear coleção</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label htmlFor="rename-name">Nome</Label>
              <Input
                id="rename-name"
                value={renameName}
                onChange={(e) => setRenameName(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenaming(null)}>
              Cancelar
            </Button>
            <Button onClick={handleRename} disabled={!renameName.trim() || rename.isPending}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
