import { Archive, ArchiveRestore } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import PageContainer from "@/components/PageContainer";
import { PageTitle } from "@/components/PageHeader";
import { SearchField } from "@/components/SearchField";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/use-auth";
import { useOrganizations } from "@/hooks/use-organization";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { formatDateTimeBr } from "@/lib/format";
import {
  LIMITE_ARQUIVADOS,
  TIPOS_ARQUIVADOS,
  useArquivados,
  type TipoArquivado,
} from "../hooks/use-arquivados";

const FILTROS = { tipo: "mockup_drafts", q: "" };

const ehTipo = (valor: string): valor is TipoArquivado => valor in TIPOS_ARQUIVADOS;

/** O que foi arquivado na organização, com a opção de devolver. */
export default function ArquivadosPage() {
  const { currentOrgId, can } = useOrganizations();
  const { user } = useAuth();
  const podeVer = can(["owner", "admin"]);
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS);
  const tipo = ehTipo(filtros.tipo) ? filtros.tipo : "mockup_drafts";
  const { itens, isLoading, isError, refetch, devolver } = useArquivados(
    currentOrgId,
    tipo,
    podeVer,
  );

  if (!podeVer) {
    return (
      <PageContainer variant="leitura">
        <EmptyState
          icon={Archive}
          title="Só o dono e os administradores veem os arquivados"
          description="Peça a um deles para devolver o item que você procura."
        />
      </PageContainer>
    );
  }

  const termo = filtros.q.trim().toLowerCase();
  const visiveis = termo
    ? itens.filter((item) => (item.nome ?? "").toLowerCase().includes(termo))
    : itens;

  return (
    <PageContainer variant="leitura">
      <header>
        <PageTitle>
          <Archive className="w-6 h-6" aria-hidden="true" />
          Arquivados
        </PageTitle>
        <p className="text-sm text-muted-foreground">
          Nada é apagado. O que sai das listas fica aqui e pode ser devolvido.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        <Select value={tipo} onValueChange={(valor) => mudarFiltros({ tipo: valor, q: "" })}>
          <SelectTrigger className="w-full sm:w-64" aria-label="Tipo de item arquivado">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(TIPOS_ARQUIVADOS).map(([valor, rotulo]) => (
              <SelectItem key={valor} value={valor}>
                {rotulo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="min-w-[200px] flex-1">
          <SearchField
            value={filtros.q}
            onValueChange={(q) => mudarFiltros({ q })}
            label="Buscar nos arquivados"
            placeholder="Buscar nos arquivados…"
            size="sm"
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2" role="status" aria-busy="true">
          <span className="sr-only">Carregando arquivados</span>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState
          title="Não foi possível carregar os arquivados"
          onRetry={() => void refetch()}
        />
      ) : visiveis.length === 0 ? (
        <EmptyState
          icon={Archive}
          title={termo ? "Nenhum arquivado com essa busca" : "Nada arquivado aqui"}
        />
      ) : (
        <>
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {visiveis.map((item) => {
              const nome = tipo === "magicup_history" ? "Imagem gerada" : item.nome || "Sem nome";
              return (
                <li key={item.id} className="flex items-center justify-between gap-3 p-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground">{nome}</p>
                    <p className="text-xs text-muted-foreground">
                      Arquivado em {formatDateTimeBr(item.arquivado_em)}
                      {item.arquivado_por && item.arquivado_por === user?.id ? " por você" : ""}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={devolver.isPending}
                    onClick={() => devolver.mutate(item.id)}
                    aria-label={`Devolver ${nome}`}
                  >
                    <ArchiveRestore className="w-4 h-4" aria-hidden="true" />
                    Devolver
                  </Button>
                </li>
              );
            })}
          </ul>
          {itens.length >= LIMITE_ARQUIVADOS && (
            <p className="text-xs text-muted-foreground">
              Mostrando os {LIMITE_ARQUIVADOS} mais recentes deste tipo.
            </p>
          )}
        </>
      )}
    </PageContainer>
  );
}
