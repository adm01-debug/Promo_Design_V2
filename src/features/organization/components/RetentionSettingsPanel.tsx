import { Archive } from "lucide-react";

/** Regra do dono: estes registros não têm prazo. O banco também não os apaga. */
export function RetentionSettingsPanel() {
  return (
    <div className="space-y-1 pt-4 border-t">
      <h3 className="text-section font-semibold flex items-center gap-2">
        <Archive className="h-4 w-4 text-muted-foreground" /> Guarda dos registros
      </h3>
      <p className="text-xs text-muted-foreground">
        Auditoria, notificações e histórico de status ficam guardados. Nenhuma rotina apaga esses
        registros.
      </p>
    </div>
  );
}
