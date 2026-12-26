import { Plus, Tag, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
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

interface ProductFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingId: string | null;
  form: {
    name: string;
    sku: string;
    material: string;
    colors: string;
    imageUrl: string;
    categoryId: string;
  };
  setForm: (f: {
    name: string;
    sku: string;
    material: string;
    colors: string;
    imageUrl: string;
    categoryId: string;
  }) => void;
  categories: { id: string; name: string }[];
  onSave: () => void;
  isSaving: boolean;
}

export const ProductFormDialog = ({
  open,
  onOpenChange,
  editingId,
  form,
  setForm,
  categories,
  onSave,
  isSaving,
}: ProductFormProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent size="sm">
      <DialogHeader>
        <DialogTitle>{editingId ? "Editar Produto" : "Novo Produto"}</DialogTitle>
      </DialogHeader>
      <div className="space-y-4">
        <div>
          <Label htmlFor="produto-nome">Nome *</Label>
          <Input
            id="produto-nome"
            value={form.name}
            onChange={(e) => (setForm({ ...form, name: e.target.value }))}
            placeholder="Ex: Caneca Cerâmica 300ml"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="produto-sku">SKU</Label>
            <Input
            id="produto-sku"
              value={form.sku}
              onChange={(e) => (setForm({ ...form, sku: e.target.value }))}
              placeholder="ABC-001"
            />
          </div>
          <div>
            <Label htmlFor="produto-categoria">Categoria</Label>
            <Select
              value={form.categoryId || "none"}
              onValueChange={(v) => setForm({ ...form, categoryId: v === "none" ? "" : v })}
            >
              <SelectTrigger id="produto-categoria">
                <SelectValue placeholder="Selecionar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem categoria</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div>
          <Label htmlFor="produto-material">Material</Label>
          <Input
            id="produto-material"
            value={form.material}
            onChange={(e) =>
              (setForm({ ...form, material: e.target.value }))
            }
            placeholder="Ex: Cerâmica, Algodão, Metal"
          />
        </div>
        <div>
          <Label htmlFor="produto-cores-dispon-veis">Cores disponíveis</Label>
          <Input
            id="produto-cores-dispon-veis"
            value={form.colors}
            onChange={(e) =>
              (setForm({ ...form, colors: e.target.value }))
            }
            placeholder="Ex: Branco, Preto, Azul"
          />
        </div>
        <div>
          <Label htmlFor="produto-url-da-imagem">URL da imagem</Label>
          <Input
            id="produto-url-da-imagem"
            value={form.imageUrl}
            onChange={(e) =>
              (setForm({ ...form, imageUrl: e.target.value }))
            }
            placeholder="https://..."
          />
        </div>
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancelar</Button>
        </DialogClose>
        <Button onClick={onSave} disabled={isSaving} loading={isSaving}>
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

interface CategoryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: { id: string; name: string; description?: string | null }[];
  newCatName: string;
  setNewCatName: (s: string) => void;
  newCatDesc: string;
  setNewCatDesc: (s: string) => void;
  onAddCategory: () => void;
  onDeleteCategory: (id: string) => void;
  isAdding: boolean;
}

export const CategoryDialog = ({
  open,
  onOpenChange,
  categories,
  newCatName,
  setNewCatName,
  newCatDesc,
  setNewCatDesc,
  onAddCategory,
  onDeleteCategory,
  isAdding,
}: CategoryDialogProps) => (
  <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent size="sm">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <Tag className="w-5 h-5 text-primary" />
          Categorias
        </DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        {categories.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">Nenhuma categoria criada</p>
        ) : (
          categories.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between px-3 py-2 rounded-lg border"
            >
              <div>
                <p className="text-sm font-medium">{c.name}</p>
                {c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}
              </div>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Excluir categoria ${c.name}`}
                  >
                    <Trash2 className="w-4.5 h-4.5" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir a categoria "{c.name}"?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Produtos dessa categoria ficarão sem categoria.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={() => onDeleteCategory(c.id)}>
                      variant="destructive" Excluir
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          ))
        )}
        <div className="border-t pt-3 space-y-2">
          <Input
            id="categoria-nome"
            aria-label="Nome da categoria"
            placeholder="Nome da categoria"
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
          />
          <Input
            id="categoria-descricao"
            aria-label="Descrição da categoria"
            placeholder="Descrição (opcional)"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
          />
          <Button
            size="sm"
            className="w-full gap-2"
            onClick={onAddCategory}
            disabled={!newCatName.trim() || isAdding}
          >
            <Plus className="w-4 h-4 shrink-0" />
            Criar categoria
          </Button>
        </div>
      </div>
    </DialogContent>
  </Dialog>
);
