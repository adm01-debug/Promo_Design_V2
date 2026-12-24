import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { FilterChip } from "@/components/FilterChip";
import { Input } from "@/components/ui/input";

interface CharacterCreatorProps {
  newName: string;
  setNewName: (s: string) => void;
  newStyle: string;
  setNewStyle: (s: string) => void;
  newTraits: string[];
  setNewTraits: (s: string[]) => void;
  newOutfits: string[];
  setNewOutfits: (s: string[]) => void;
  newPoses: string[];
  setNewPoses: (s: string[]) => void;
  consistency: number;
  setConsistency: (n: number) => void;
  onCancel: () => void;
  onCreate: () => void;
  styles: { id: string; label: string; emoji: string; desc: string }[];
  traitOptions: string[];
  outfitOptions: string[];
  poseOptions: string[];
}

const toggleItem = (arr: string[], item: string, setter: (v: string[]) => void) => {
  setter(arr.includes(item) ? arr.filter((a) => a !== item) : [...arr, item]);
};

const CharacterCreator = ({
  newName,
  setNewName,
  newStyle,
  setNewStyle,
  newTraits,
  setNewTraits,
  newOutfits,
  setNewOutfits,
  newPoses,
  setNewPoses,
  consistency,
  setConsistency,
  onCancel,
  onCreate,
  styles,
  traitOptions,
  outfitOptions,
  poseOptions,
}: CharacterCreatorProps) => (
  <motion.div
    key="create"
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="p-6 max-w-3xl mx-auto w-full space-y-6"
  >
    <div>
      <h2 className="text-section font-semibold text-foreground mb-1">Criar Novo Personagem</h2>
      <p className="text-xs text-muted-foreground">
        Defina a identidade visual do personagem que aparecerá com seus produtos
      </p>
    </div>
    <div>
      <Label
        htmlFor="personagem-nome-do-personagem"
        className="text-caption text-muted-foreground uppercase tracking-wider block mb-2"
      >
        Nome do Personagem
      </Label>
      <Input
        id="personagem-nome-do-personagem"
        type="text"
        placeholder="Ex: Ana — Embaixadora Premium"
        value={newName}
        onChange={(e) => setNewName(e.target.value)}
      />
    </div>
    <div>
      <p
        id="personagem-estilo-visual"
        className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
      >
        Estilo Visual
      </p>
      <div
        className="grid grid-cols-3 gap-2"
        role="group"
        aria-labelledby="personagem-estilo-visual"
      >
        {styles.map((style) => (
          <Button
            key={style.id}
            variant="outline"
            onClick={() => setNewStyle(style.id)}
            aria-pressed={newStyle === style.id}
            className={`h-auto p-3 rounded-xl border-2 justify-start text-left flex-col items-start ${newStyle === style.id ? "border-primary bg-primary/10" : "border-border"}`}
            key={style.id}
            onClick={() => setNewStyle(style.id)}
            className={`rounded-xl border-2 p-3 text-left transition-[color,background-color,border-color,box-shadow,transform,opacity] ${newStyle === style.id ? "border-primary bg-primary/10" : "border-border hover:border-primary/40"}`}
          >
            <div className="text-2xl mb-1">{style.emoji}</div>
            <div className="text-xs font-semibold text-foreground">{style.label}</div>
            <div className="text-caption text-muted-foreground">{style.desc}</div>
          </Button>
        ))}
      </div>
    </div>
    <div>
      <p
        id="personagem-tra-os-de-personalidade"
        className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
      >
        Traços de Personalidade
      </p>
      <div
        className="flex gap-2 flex-wrap"
        role="group"
        aria-labelledby="personagem-tra-os-de-personalidade"
      >
        {traitOptions.map((trait) => (
          <FilterChip
            key={trait}
            active={newTraits.includes(trait)}
            onClick={() => toggleItem(newTraits, trait, setNewTraits)}
          >
            {trait}
          </FilterChip>
        ))}
      </div>
    </div>
    <div>
      <p
        id="personagem-figurinos"
        className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
      >
        Figurinos
      </p>
      <div className="flex gap-2 flex-wrap" role="group" aria-labelledby="personagem-figurinos">
        {outfitOptions.map((outfit) => (
          <FilterChip
            key={outfit}
            active={newOutfits.includes(outfit)}
            onClick={() => toggleItem(newOutfits, outfit, setNewOutfits)}
          >
            {outfit}
          </FilterChip>
        ))}
      </div>
    </div>
    <div>
      <p
        id="personagem-poses-com-produto"
        className="text-caption text-muted-foreground uppercase tracking-wider mb-2"
      >
        Poses com Produto
      </p>
      <div
        className="flex gap-2 flex-wrap"
        role="group"
        aria-labelledby="personagem-poses-com-produto"
      >
        {poseOptions.map((pose) => (
          <FilterChip
            key={pose}
            active={newPoses.includes(pose)}
            onClick={() => toggleItem(newPoses, pose, setNewPoses)}
          >
            {pose}
          </FilterChip>
        ))}
      </div>
    </div>
    <div>
      <div className="flex items-center justify-between mb-2">
        <span
          id="personagem-consist-ncia-do-personag"
          className="text-caption text-muted-foreground uppercase tracking-wider"
        >
          Consistência do Personagem
        </span>
        <span className="text-caption text-primary">{consistency}%</span>
      </div>
      <Slider
        aria-labelledby="personagem-consist-ncia-do-personag"
        value={[consistency]}
        onValueChange={([v]) => setConsistency(v)}
        min={50}
        max={100}
        step={5}
      />
      <p className="text-caption text-muted-foreground mt-1">
        Quanto maior, mais parecido o personagem será entre diferentes gerações
      </p>
    </div>
    <div className="flex gap-3 pt-2">
      <Button variant="outline" onClick={onCancel} className="flex-1">
        Cancelar
      </Button>
      <Button onClick={onCreate} className="flex-1 gap-2">
        <Sparkles className="w-4 h-4 shrink-0" /> Criar Personagem
      </Button>
    </div>
  </motion.div>
);

export default CharacterCreator;
