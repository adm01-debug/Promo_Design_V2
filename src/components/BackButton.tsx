import { useLocation, useNavigate } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import { Button } from "./ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./ui/tooltip";
import { montarTrilha } from "./nav-items";

export const BackButton = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Link aberto direto não tem tela anterior: cai na tela mãe da trilha.
  const telaMae = [...montarTrilha(pathname)].reverse().find((i) => i.to)?.to ?? "/";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="rounded-full hover:bg-accent hover:text-accent-foreground"
          onClick={() => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(telaMae))}
          aria-label="Voltar"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">
        <p className="text-xs">Voltar</p>
      </TooltipContent>
    </Tooltip>
  );
};
