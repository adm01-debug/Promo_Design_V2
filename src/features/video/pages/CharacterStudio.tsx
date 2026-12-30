import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { User, Plus, Copy, Camera, Palette, Heart, Video, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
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
import { toast } from "sonner";
import CharacterCreator from "@/features/video/components/CharacterCreator";
import {
  useCharacterProfiles,
  type CharacterProfile,
} from "@/features/video/hooks/use-character-profiles";
import { CHARACTER_STYLES } from "@/features/video/lib/character-styles";
import {
  STORAGE_KEY_AVATAR,
  STORAGE_KEY_ID,
  buildCharacterDescription,
} from "@/features/video/lib/selected-character";
import { SearchField } from "@/components/SearchField";
import { mensagemErro } from "@/lib/mensagem-erro";
import { Skeleton } from "@/components/ui/skeleton";
import ErrorState from "@/components/ErrorState";
import { PageTitle } from "../../../components/PageHeader";
import { useRegistrarSaida } from "@/hooks/use-registrar-saida";
import { useUrlFilters } from "@/hooks/use-url-filters";

const TRAIT_OPTIONS = [
  "Sorridente",
  "Sério",
  "Confiante",
  "Amigável",
  "Jovem",
  "Maduro",
  "Diverso",
  "Atlético",
  "Intelectual",
  "Criativo",
  "Líder",
  "Aventureiro",
];
const POSE_OPTIONS = [
  "Segurando produto",
  "Usando produto",
  "Apontando para produto",
  "Sentado com produto",
  "Andando com produto",
  "Close-up com produto",
  "Grupo usando produto",
  "Selfie com produto",
];
const OUTFIT_OPTIONS = [
  "Camiseta branca",
  "Blazer escuro",
  "Jaqueta jeans",
  "Vestido preto",
  "Moletom cinza",
  "Camisa social",
  "Regata",
  "Uniforme de marca",
];

const FILTROS_DE_PERSONAGENS = { q: "" };

const CharacterStudio = () => {
  const navigate = useNavigate();
  const {
    characters,
    isLoading: charactersLoading,
    isError: charactersError,
    refetch: refetchCharacters,
    add: addCharacter,
    remove,
    toggleFavorite,
  } = useCharacterProfiles();
  const [selectedChar, setSelectedChar] = useState<CharacterProfile | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DE_PERSONAGENS);
  const searchTerm = filtros.q;
  const setSearchTerm = (v: string) => mudarFiltros({ q: v });
  const [newName, setNewName] = useState("");
  const [newStyle, setNewStyle] = useState("professional");
  const [newTraits, setNewTraits] = useState<string[]>([]);
  const [newPoses, setNewPoses] = useState<string[]>([]);
  const [newOutfits, setNewOutfits] = useState<string[]>([]);
  const [consistency, setConsistency] = useState(80);
  const registrarSaida = useRegistrarSaida();

  // Transferência completa: o Video Studio relê o perfil pelo id em
  // character-studio-characters e reaproveita nome, traits e figurinos.
  const handleUseInVideo = (char: CharacterProfile) => {
    localStorage.setItem(STORAGE_KEY_AVATAR, char.avatar);
    localStorage.setItem(STORAGE_KEY_ID, char.id);
    toast.info(`Personagem ${char.name} selecionado para o Video Studio`);
    navigate("/video/new");
  };

  // Exporta a ficha do personagem (avatar + prompt) como PNG 1024x1024.
  const handleGeneratePhoto = async (char: CharacterProfile) => {
    try {
      const canvas = document.createElement("canvas");
      const size = 1024;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas 2D indisponível");

      const grad = ctx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, "#1a1a2e");
      grad.addColorStop(1, "#16213e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);

      ctx.font = `${Math.round(size * 0.45)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(char.name.slice(0, 1).toUpperCase(), size / 2, size * 0.42);

      ctx.font = `bold ${Math.round(size * 0.05)}px sans-serif`;
      ctx.fillText(char.name, size / 2, size * 0.78);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("Falha ao gerar PNG");
      if (!(await registrarSaida({ tipo: "mockup", detalhe: `personagem ${char.name}` }))) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `personagem-${char.id}.png`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Foto do personagem exportada");
    } catch (err) {
      toast.error(mensagemErro(err, "gerar a foto"));
    }
  };

  const filteredChars = characters.filter((c) =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase()),
  );
  const atual = isCreating
    ? null
    : (characters.find((c) => c.id === selectedChar?.id) ?? filteredChars[0] ?? null);
  const generatePrompt = (char: CharacterProfile) => buildCharacterDescription(char);

  const handleCreate = () => {
    if (!newName.trim()) {
      toast.error("Dê um nome ao personagem");
      return;
    }
    const newChar: CharacterProfile = {
      id: `char-${Date.now()}`,
      name: newName,
      avatar: "",
      style: newStyle,
      traits: newTraits,
      outfits: newOutfits,
      poses: newPoses,
      createdAt: new Date().toISOString(),
      favorite: false,
    };
    addCharacter(newChar);
    setSelectedChar(newChar);
    setIsCreating(false);
    setNewName("");
    setNewTraits([]);
    setNewPoses([]);
    setNewOutfits([]);
    toast.success("Personagem criado com sucesso!");
  };

  return (
    <div className="h-[calc(100dvh-var(--app-topbar))] flex flex-col">
      <div className="h-12 bg-card border-b border-border flex items-center justify-between px-4 md:px-6 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3">
          <User className="w-5 h-5 text-primary" />
          <PageTitle>Character Studio</PageTitle>
        </div>
        <div className="flex items-center gap-2">
          {!charactersLoading && !charactersError && (
            <span className="text-caption text-muted-foreground">
              {characters.length} {characters.length === 1 ? "personagem" : "personagens"}
            </span>
          )}
          <Button size="xs" className="gap-2" onClick={() => setIsCreating(true)}>
            <Plus className="w-4.5 h-4.5" /> Novo Personagem
          </Button>
        </div>
      </div>
      <div className="flex-1 min-h-0 flex flex-col overflow-y-auto md:flex-row md:overflow-hidden">
        {/* Left: Character List */}
        <div className="w-full shrink-0 max-h-80 bg-card border-b border-border flex flex-col md:w-[320px] md:max-h-none md:border-b-0 md:border-r">
          <div className="p-3 border-b border-border">
            <SearchField
              value={searchTerm}
              onValueChange={(v) => setSearchTerm(v)}
              label="Buscar"
              placeholder="Buscar personagens…"
            />
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {filteredChars.map((char) => (
              <motion.div
                key={char.id}
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setSelectedChar(char);
                  setIsCreating(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedChar(char);
                    setIsCreating(false);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`Abrir personagem ${char.name}`}
                className={`w-full rounded-lg border p-3 text-left transition-[color,background-color,border-color,box-shadow,transform,opacity] cursor-pointer ${atual?.id === char.id ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}
              >
                <div className="flex items-start gap-3">
                  <User aria-hidden className="h-6 w-6 shrink-0 text-muted-foreground" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span
                        className="text-xs font-semibold text-foreground line-clamp-2"
                        title={char.name}
                      >
                        {char.name}
                      </span>
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(char.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleFavorite(char.id);
                          }
                        }}
                        className="inline-flex p-0.5 cursor-pointer"
                      >
                        <Heart
                          className={`w-4.5 h-4.5 ${char.favorite ? "fill-accent text-accent" : "text-muted-foreground"}`}
                        />
                      </span>
                    </div>
                    <span className="text-caption text-primary ">
                      {CHARACTER_STYLES.find((s) => s.id === char.style)?.label}
                    </span>
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {char.traits.slice(0, 3).map((t) => (
                        <span
                          key={t}
                          className="px-2 .5 rounded-full bg-muted text-muted-foreground"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Center: Detail / Creator */}
        <div className="flex-none flex flex-col overflow-y-auto md:flex-1">
          <AnimatePresence mode="wait">
            {isCreating ? (
              <CharacterCreator
                newName={newName}
                setNewName={setNewName}
                newStyle={newStyle}
                setNewStyle={setNewStyle}
                newTraits={newTraits}
                setNewTraits={setNewTraits}
                newOutfits={newOutfits}
                setNewOutfits={setNewOutfits}
                newPoses={newPoses}
                setNewPoses={setNewPoses}
                consistency={consistency}
                setConsistency={setConsistency}
                onCancel={() => setIsCreating(false)}
                onCreate={handleCreate}
                styles={CHARACTER_STYLES}
                traitOptions={TRAIT_OPTIONS}
                outfitOptions={OUTFIT_OPTIONS}
                poseOptions={POSE_OPTIONS}
              />
            ) : atual ? (
              <motion.div
                key={atual.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="p-6 max-w-3xl mx-auto w-full space-y-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-muted border-2 border-border flex items-center justify-center text-muted-foreground">
                      <User aria-hidden className="h-8 w-8" />
                    </div>
                    <div>
                      <h2 className="text-section font-semibold text-foreground">{atual.name}</h2>
                      <span className="text-xs text-primary ">
                        {CHARACTER_STYLES.find((s) => s.id === atual.style)?.label}
                      </span>
                      <div className="flex gap-2 mt-2 flex-wrap">
                        {atual.traits.map((t) => (
                          <span key={t} className="px-2 .5 rounded-full bg-primary/10 text-primary">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="xs"
                      className="gap-1"
                      onClick={() => {
                        navigator.clipboard.writeText(generatePrompt(atual));
                        toast.success("Prompt do personagem copiado!");
                      }}
                    >
                      <Copy className="w-4.5 h-4.5" /> Prompt
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="xs"
                          className="gap-1 text-destructive"
                          aria-label={`Excluir ${atual.name}`}
                        >
                          <Trash2 aria-hidden className="w-4.5 h-4.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir o personagem "{atual.name}"?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Essa ação não pode ser desfeita: nome, estilo, características e
                            figurinos montados serão perdidos e o personagem terá de ser criado de
                            novo.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => {
                              remove(atual.id);
                              setSelectedChar(null);
                            }}
                          >
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted p-4">
                  <p
                    id="estudio-prompt-gerado-automatica"
                    className="text-caption text-muted-foreground uppercase tracking-wider block mb-2"
                  >
                    Prompt Gerado Automaticamente
                  </p>
                  <p className="text-xs text-foreground leading-relaxed ">
                    {generatePrompt(atual)}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p
                      id="estudio-figurinos"
                      className="text-caption text-muted-foreground uppercase tracking-wider block mb-2"
                    >
                      Figurinos
                    </p>
                    <div className="space-y-1">
                      {atual.outfits.map((o) => (
                        <div
                          key={o}
                          className="flex items-center gap-2 text-xs text-foreground bg-muted rounded-lg px-3 py-2"
                        >
                          <Palette className="w-4 h-4 text-primary" /> {o}
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p
                      id="estudio-poses-com-produto"
                      className="text-caption text-muted-foreground uppercase tracking-wider block mb-2"
                    >
                      Poses com Produto
                    </p>
                    <div className="space-y-1">
                      {atual.poses.map((p) => (
                        <div
                          key={p}
                          className="flex items-center gap-2 text-xs text-foreground bg-muted rounded-lg px-3 py-2"
                        >
                          <Camera className="w-4 h-4 text-primary" /> {p}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-4">
                  <Button
                    variant="outline"
                    className="gap-2 text-xs"
                    onClick={() => void handleGeneratePhoto(atual)}
                  >
                    <Camera className="w-4 h-4 shrink-0" /> Gerar ficha
                  </Button>
                  <Button className="gap-2 text-xs" onClick={() => handleUseInVideo(atual)}>
                    <Video className="w-4 h-4 shrink-0" /> Usar no Vídeo
                  </Button>
                </div>
              </motion.div>
            ) : charactersLoading ? (
              <div className="space-y-3" aria-busy="true">
                {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className="h-20 rounded-lg" />
                ))}
              </div>
            ) : charactersError ? (
              <ErrorState
                title="Não foi possível carregar os personagens"
                onRetry={() => void refetchCharacters()}
              />
            ) : characters.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex-1 flex flex-col items-center justify-center text-center p"
              >
                <User className="w-16 h-16 text-muted-foreground mb-4" />
                <h2 className="text-section font-semibold text-foreground mb-2">
                  Nenhum personagem ainda
                </h2>
                <p className="text-sm text-muted-foreground max-w-md mb-6">
                  Crie personagens consistentes que interagem com seus produtos em diferentes
                  cenários.
                </p>
                <Button onClick={() => setIsCreating(true)} className="gap-2">
                  <Plus className="w-4 h-4 shrink-0" /> Criar Primeiro Personagem
                </Button>
              </motion.div>
            ) : (
              <p key="sem-resultado" className="m-auto text-sm text-muted-foreground">
                Nenhum personagem com esse nome.
              </p>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default CharacterStudio;
