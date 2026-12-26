import { useState, useMemo } from "react";
import { Wand2, Target, MessageSquare, Users, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";

const OBJECTIVES = [
  { id: "awareness", label: "Reconhecimento" },
  { id: "conversion", label: "Conversão" },
  { id: "engagement", label: "Engajamento" },
  { id: "branding", label: "Branding" },
];

const TONES = [
  { id: "professional", label: "Profissional" },
  { id: "playful", label: "Descontraído" },
  { id: "luxurious", label: "Luxuoso" },
  { id: "minimalist", label: "Minimalista" },
  { id: "bold", label: "Impactante" },
  { id: "warm", label: "Acolhedor" },
];

const AUDIENCES = [
  { id: "corporate", label: "Corporativo" },
  { id: "young", label: "Jovem" },
  { id: "premium", label: "Premium" },
  { id: "general", label: "Público Geral" },
];

const SEASONS = [
  { id: "none", label: "Atemporal" },
  { id: "christmas", label: "Natal" },
  { id: "easter", label: "Páscoa" },
  { id: "mothers", label: "Dia das Mães" },
  { id: "fathers", label: "Dia dos Pais" },
  { id: "valentines", label: "Namorados" },
  { id: "blackfriday", label: "Black Friday" },
  { id: "summer", label: "Verão" },
];

interface Props {
  onGenerate: (prompt: string) => void;
  productName?: string;
}

const PromptGenerator = ({ onGenerate, productName }: Props) => {
  const [objective, setObjective] = useState("awareness");
  const [tone, setTone] = useState("professional");
  const [audience, setAudience] = useState("corporate");
  const [season, setSeason] = useState("none");

  const generatedPrompt = useMemo(() => {
    const obj = OBJECTIVES.find((o) => o.id === objective)?.label || "";
    const tn = TONES.find((t) => t.id === tone)?.label || "";
    const aud = AUDIENCES.find((a) => a.id === audience)?.label || "";
    const ssn = SEASONS.find((s) => s.id === season);
    const product = productName || "produto personalizado";

    let prompt = `Crie uma imagem publicitária de "${product}" com objetivo de ${obj.toLowerCase()}, tom ${tn.toLowerCase()}, voltada para público ${aud.toLowerCase()}`;
    if (ssn && ssn.id !== "none") {
      prompt += `, temática de ${ssn.label}`;
    }
    prompt += ". Alta qualidade, fotorrealista, composição profissional, iluminação de estúdio.";
    return prompt;
  }, [objective, tone, audience, season, productName]);

  const axes = [
    {
      icon: Target,
      label: "Objetivo",
      options: OBJECTIVES,
      value: objective,
      onChange: setObjective,
    },
    { icon: MessageSquare, label: "Tom", options: TONES, value: tone, onChange: setTone },
    { icon: Users, label: "Público", options: AUDIENCES, value: audience, onChange: setAudience },
    {
      icon: CalendarDays,
      label: "Temporada",
      options: SEASONS,
      value: season,
      onChange: setSeason,
    },
  ];

  return (
    <div className="space-y-4">
      {axes.map((axis) => (
        <div key={axis.label}>
          <div className="flex items-center gap-2 mb-2">
            <axis.icon className="w-4.5 h-4.5 text-primary" />
            <h4 className="text-caption text-muted-foreground uppercase tracking-wider">
              {axis.label}
            </h4>
          </div>
          <div className="flex flex-wrap gap-2">
            {axis.options.map((opt) => (
              <Button
                key={opt.id}
                variant="outline"
                size="xs"
                onClick={() => axis.onChange(opt.id)}
                aria-pressed={axis.value === opt.id}
                className={`bg-surface-2 ${
                  axis.value === opt.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>
      ))}

      {/* Preview */}
      <div className="mt-3">
        <h4 className="text-caption text-muted-foreground uppercase tracking-wider mb-2">
          Prompt Gerado
        </h4>
        <p className="text-caption leading-[18px] text-muted-foreground bg-surface-2 rounded-lg p-2 border border-border">
          {generatedPrompt}
        </p>
      </div>

      <Button
        size="sm"
        className="w-full gap-2 text-xs"
        onClick={() => onGenerate(generatedPrompt)}
      >
        <Wand2 className="w-4.5 h-4.5" /> Usar este Prompt
      </Button>
    </div>
  );
};

export default PromptGenerator;
