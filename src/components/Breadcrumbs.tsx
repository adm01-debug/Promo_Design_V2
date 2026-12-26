import { useLocation, Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { useOrganizations } from "@/hooks/use-organization";
import { useClients } from "@/features/clients/hooks/use-clients";
import { BackButton } from "./BackButton";
import { montarTrilha } from "./nav-items";
import { cn } from "@/lib/utils";

interface BreadcrumbsProps {
  className?: string;
}

const Breadcrumbs = ({ className }: BreadcrumbsProps) => {
  const location = useLocation();
  const { currentOrgId } = useOrganizations();
  // Só busca clientes quando a tela é de uma marca: nas demais a consulta fica desligada.
  const clientId = location.pathname.match(/^\/clients\/([^/]+)\/brand/)?.[1] ?? null;
  const { clients } = useClients(clientId ? currentOrgId : null);
  const nomeCliente = clientId ? clients.find((c) => c.id === clientId)?.name : undefined;
  const trilha = montarTrilha(location.pathname, nomeCliente);

  if (trilha.length === 0) return null;

  return (
    <nav
      className={cn(
        "flex h-[var(--app-topbar)] min-w-0 items-center gap-2 px-6 text-xs text-muted-foreground",
        className,
      )}
      aria-label="Navegação"
    >
      {/* Em /dam/preview a seta da própria tela guarda os filtros da Biblioteca. */}
      {location.pathname !== "/dam/preview" && <BackButton />}
      <div className="flex min-w-0 items-center gap-2">
        <Link
          to="/"
          className="inline-flex min-h-6 items-center coarse:min-h-11 hover:text-foreground transition-colors"
          aria-label="Ir para o Dashboard"
        >
          <Home className="w-4.5 h-4.5" aria-hidden="true" />
        </Link>

        {trilha.map((item, i) => {
          const isLast = i === trilha.length - 1;

          return (
            <span key={`${i}-${item.rotulo}`} className="flex min-w-0 items-center gap-2">
              <ChevronRight className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className="inline-flex min-h-6 items-center coarse:min-h-11 truncate hover:text-foreground transition-colors"
                >
                  {item.rotulo}
                </Link>
              ) : (
                <span
                  className="truncate text-foreground font-medium"
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.rotulo}
                </span>
              )}
            </span>
          );
        })}
      </div>
    </nav>
  );
};

export default Breadcrumbs;
