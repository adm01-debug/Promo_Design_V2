import { useState } from "react";
import { RefreshCw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import SectionTitle from "./SectionTitle";
import { useEnvioSupply, useReenviarSupply } from "../hooks/use-envio-supply";
import { rotuloFalta, resumoEnvio } from "../lib/envio-supply";

interface EnvioSupplyPanelProps {
  serviceOrderId: string;
  /** Execucao marcada no formulario; so a externa vai ao Supply. */
  execucao?: string | null;
  /** Muda quando a O.S. e gravada, para reler a situacao. */
  marca?: string;
}

function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

const EnvioSupplyPanel = ({ serviceOrderId, execucao, marca }: EnvioSupplyPanelProps) => {
  const { data, isLoading, isError, error } = useEnvioSupply(serviceOrderId, marca);
  const reenviar = useReenviarSupply(serviceOrderId);
  const [aviso, setAviso] = useState<string | null>(null);

  const externa = execucao ? execucao === "externa" : Boolean(data?.externa);
  const envio = data ? resumoEnvio(data) : null;
  const faltas = data?.faltas ?? [];

  const pedirReenvio = () => {
    if (!data?.event_id) return;
    setAviso(null);
    reenviar.mutate(data.event_id, {
      onSuccess: () => setAviso("Reenvio pedido. A fila entrega no proximo ciclo."),
      onError: (e) =>
        setAviso(
          e instanceof Error && e.message
            ? `Não foi possível reenviar: ${e.message}`
            : "Não foi possível reenviar.",
        ),
    });
  };

  return (
    <section className="bg-card rounded-xl border border-border p-6">
      <SectionTitle icon={Send} title="Envio ao Supply" />

      {isLoading && (
        <p role="status" className="text-xs text-muted-foreground">
          Carregando o envio ao Supply…
        </p>
      )}

      {isError && (
        <p role="alert" className="text-xs text-destructive">
          Não foi possível carregar a situação do envio ao Supply.
          {error instanceof Error && error.message ? ` (${error.message})` : ""}
        </p>
      )}

      {!isLoading && !isError && data && (
        <div className="space-y-3 text-xs">
          {!externa ? (
            <p className="text-muted-foreground">
              Esta O.S. é de execução interna: a gravação vai para o Fast, não para o Supply.
            </p>
          ) : (
            <>
              <p>
                <span className="font-medium">Situação: </span>
                <span>{envio?.statusTexto}</span>
              </p>
              {data.delivered_at && (
                <p className="text-muted-foreground">
                  Entregue em{" "}
                  <time dateTime={data.delivered_at}>{formatDate(data.delivered_at)}</time>
                </p>
              )}
              {data.attempts != null && data.status !== "delivered" && (
                <p className="text-muted-foreground">Tentativas: {data.attempts}</p>
              )}
              {envio?.motivo && (
                <p role="note" className="text-destructive">
                  {envio.motivo}
                </p>
              )}
              {faltas.length > 0 && (
                <div>
                  <p className="font-medium">Falta para enviar:</p>
                  <ul className="list-disc pl-5 text-muted-foreground">
                    {faltas.map((codigo) => (
                      <li key={codigo}>{rotuloFalta(codigo)}</li>
                    ))}
                  </ul>
                </div>
              )}
              {envio?.podeReenviar && data.event_id && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={reenviar.isPending}
                  onClick={pedirReenvio}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  {reenviar.isPending ? "Reenviando…" : "Reenviar ao Supply"}
                </Button>
              )}
              {aviso && (
                <p role="status" className="text-muted-foreground">
                  {aviso}
                </p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
};

export default EnvioSupplyPanel;
