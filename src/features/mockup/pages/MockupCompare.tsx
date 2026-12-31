import { useMemo, useState } from "react";
import { GitCompareArrows, Package, LayoutTemplate } from "lucide-react";
import { useMockupDrafts, useMockupDraft, type MockupDraft } from "@/features/mockup";
import { ScaledCanvas } from "@/features/mockup/components/ScaledCanvas";
import EmptyState from "@/components/EmptyState";
import ErrorState from "@/components/ErrorState";
import { format } from "date-fns";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PageTitle } from "../../../components/PageHeader";
import PageContainer from "../../../components/PageContainer";
import { useUrlFilters } from "@/hooks/use-url-filters";
import { PERSPECTIVE_PRESETS } from "../lib/canvas-utils";
import { blendModeLabel } from "../hooks/use-mockup-editor-types";

const CANVAS_SIZE = 500;

const FILTROS_DA_COMPARACAO = { a: "", b: "" };

/** Comparador A/B de versões de mockup — revisão entre iterações. */
const MockupCompare = () => {
  const { drafts, isLoading, isError, refetch } = useMockupDrafts();
  const [filtros, mudarFiltros] = useUrlFilters(FILTROS_DA_COMPARACAO);
  const leftId = filtros.a;
  const rightId = filtros.b;
  const setLeftId = (v: string) => mudarFiltros({ a: v });
  const setRightId = (v: string) => mudarFiltros({ b: v });

  // Pôr as duas artes no mesmo quadro: a de baixo fica em opacidade reduzida,
  // que é como se enxerga deslocamento e tamanho de logo errados.
  const [sobrepor, setSobrepor] = useState(false);

  // A lista nao traz `editorState`: comparar pela lista mostrava dois quadros
  // vazios. O conteudo vem do servidor, um rascunho por lado.
  const leftLista = drafts.find((d) => d.id === leftId) ?? null;
  const rightLista = drafts.find((d) => d.id === rightId) ?? null;
  const leftCompleto = useMockupDraft(leftLista ? leftId : null);
  const rightCompleto = useMockupDraft(rightLista ? rightId : null);
  const left = leftCompleto.data ?? null;
  const right = rightCompleto.data ?? null;
  const carregando =
    (!!leftLista && leftCompleto.isLoading) || (!!rightLista && rightCompleto.isLoading);

  const selectedIds = useMemo(() => new Set([leftId, rightId]), [leftId, rightId]);

  const escolhas = (leftId ? 1 : 0) + (rightId ? 1 : 0);
  const candidatos = useMemo(
    () => drafts.filter((d) => d.id !== leftId && d.id !== rightId).slice(0, 12),
    [drafts, leftId, rightId],
  );

  const escala = (v: unknown) =>
    typeof v === "number" ? `${Math.round(v * 100)}%` : v ? `${Math.round(Number(v) * 100)}%` : "—";
  const surfaceLabel = (v: unknown) =>
    PERSPECTIVE_PRESETS.find((p) => p.id === v)?.label ?? String(v ?? "—");

  const diffRows = useMemo(() => {
    if (!left || !right) return [];
    const fields: { label: string; key: string; fmt?: (v: unknown) => string }[] = [
      { label: "Produto", key: "productName", fmt: (v) => String(v ?? "—") },
      { label: "SKU", key: "productSku", fmt: (v) => String(v ?? "—") },
      { label: "Superfície", key: "surfaceType", fmt: (v) => surfaceLabel(v) },
      { label: "Modo de mistura", key: "blendMode", fmt: (v) => blendModeLabel(v) },
      { label: "Opacidade do logo", key: "logoOpacity", fmt: (v) => `${v ?? "—"}%` },
      { label: "Sombra", key: "shadowEnabled", fmt: (v) => (v ? "Ligada" : "Desligada") },
      { label: "Intensidade da sombra", key: "shadowIntensity", fmt: (v) => String(v ?? "—") },
      { label: "Mostrar logo", key: "showLogo", fmt: (v) => (v ? "Sim" : "Não") },
    ];
    const leftS = (left.editorState ?? {}) as Record<string, unknown>;
    const rightS = (right.editorState ?? {}) as Record<string, unknown>;
    const lP = leftS.placement as Record<string, unknown> | undefined;
    const rP = rightS.placement as Record<string, unknown> | undefined;
    return [
      ...fields.map(({ label, key, fmt }) => ({
        label,
        left: fmt?.(leftS[key] ?? left[key as keyof MockupDraft]) ?? String(leftS[key] ?? "—"),
        right: fmt?.(rightS[key] ?? right[key as keyof MockupDraft]) ?? String(rightS[key] ?? "—"),
        changed:
          String(leftS[key] ?? left[key as keyof MockupDraft]) !==
          String(rightS[key] ?? right[key as keyof MockupDraft]),
      })),
      {
        label: "Rotação",
        left: String(lP?.rotation ?? "—"),
        right: String(rP?.rotation ?? "—"),
        changed: (lP?.rotation ?? "") !== (rP?.rotation ?? ""),
      },
      {
        label: "Escala",
        left: escala(lP?.scale),
        right: escala(rP?.scale),
        changed: (lP?.scale ?? "") !== (rP?.scale ?? ""),
      },
    ];
  }, [left, right]);

  const renderCanvas = (draft: MockupDraft, fantasma?: MockupDraft | null) => {
    const s = (draft.editorState ?? {}) as Record<string, unknown>;
    const p = (s.placement ?? {}) as Record<string, unknown>;
    const sF = fantasma ? ((fantasma.editorState ?? {}) as Record<string, unknown>) : null;
    const pF = sF ? ((sF.placement ?? {}) as Record<string, unknown>) : null;
    const logo = (origem: string | null | undefined, pos: Record<string, unknown> | null) =>
      origem && pos ? (
        <img
          src={origem}
          alt=""
          className="absolute"
          style={{
            left: Number(pos.x ?? 50),
            top: Number(pos.y ?? 50),
            width: `${Number(pos.scale ?? 0.6) * 100}%`,
            transform: `rotate(${Number(pos.rotation ?? 0)}deg)`,
            opacity: pos === pF ? 0.45 : 1,
          }}
        />
      ) : null;
    return (
      <ScaledCanvas size={CANVAS_SIZE}>
        <div
          className="relative overflow-hidden rounded-lg bg-muted/30"
          style={{
            width: CANVAS_SIZE,
            height: CANVAS_SIZE,
          }}
        >
          {draft.thumbnailUrl ? (
            <img
              src={draft.thumbnailUrl}
              alt={draft.name}
              className="absolute inset-0 w-full h-full object-contain"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Package className="w-12 h-12 text-muted-foreground" />
            </div>
          )}
          {pF ? logo(sF?.logoPreview as string | undefined, pF) : null}
          {logo(s.logoPreview as string | undefined, p)}
        </div>
      </ScaledCanvas>
    );
  };

  const selector = (
    value: string,
    onChange: (v: string) => void,
    exclude: Set<string>,
    label: string,
  ) => (
    <Select value={value || "nenhuma"} onValueChange={(v) => onChange(v === "nenhuma" ? "" : v)}>
      <SelectTrigger className="w-full" aria-label={label}>
        <SelectValue placeholder="Selecionar versão…" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="nenhuma">Nenhuma versão</SelectItem>
        {drafts
          .filter((d) => !exclude.has(d.id) || d.id === value)
          .map((d) => (
            <SelectItem key={d.id} value={d.id}>
              {d.name} — {format(new Date(d.updatedAt), "dd/MM HH:mm")}
            </SelectItem>
          ))}
      </SelectContent>
    </Select>
  );

  return (
    <PageContainer variant="largo">
      <div className="flex items-center gap-2 mb-1">
        <GitCompareArrows className="w-5 h-5 text-primary" />
        <PageTitle>Comparador</PageTitle>
      </div>
      <p className="text-sm text-muted-foreground mb-4">
        Compare duas versões lado a lado para revisão A/B.
      </p>

      {left && right && (
        <div className="mb-6 flex items-center gap-2">
          <Switch
            id="sobrepor-artes"
            checked={sobrepor}
            onCheckedChange={setSobrepor}
            aria-describedby="sobrepor-ajuda"
          />
          <label htmlFor="sobrepor-artes" className="text-sm text-foreground">
            Sobrepor as artes no mesmo quadro
          </label>
          <span id="sobrepor-ajuda" className="text-xs text-muted-foreground">
            (a outra logo aparece esmaecida por baixo)
          </span>
        </div>
      )}

      {drafts.length === 0 ? null : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="space-y-2">
            <p id="versao-a" className="text-xs font-semibold text-muted-foreground uppercase">
              Versão A
            </p>
            {selector(leftId, setLeftId, selectedIds, "Versão da esquerda")}
          </div>
          <div className="space-y-2">
            <p id="versao-b" className="text-xs font-semibold text-muted-foreground uppercase">
              Versão B
            </p>
            {selector(rightId, setRightId, selectedIds, "Versão da direita")}
          </div>
        </div>
      )}

      {isError && drafts.length === 0 && (
        <ErrorState
          size="page"
          title="Não foi possível carregar seus mockups"
          onRetry={() => void refetch()}
        />
      )}

      {isLoading && drafts.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" role="status" aria-busy="true">
          <span className="sr-only">Carregando versões</span>
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} className="h-96 rounded-lg" />
          ))}
        </div>
      ) : (
        !isError &&
        drafts.length === 0 && (
          <EmptyState
            icon={LayoutTemplate}
            title="Nenhum mockup salvo ainda"
            description="Salve uma versão no editor para comparar aqui."
            actionLabel="Criar mockup"
            actionPath="/mockup/new"
          />
        )
      )}

      {drafts.length === 0 || (!left && !right) ? null : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[left, right].map((d, i) => (
            <div key={i} className="rounded-xl border border-border bg-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h2
                  className="text-sm font-semibold text-foreground line-clamp-2"
                  title={`${i === 0 ? "Versão A" : "Versão B"} — ${d?.name ?? "Sem seleção"}`}
                >
                  {i === 0 ? "Versão A" : "Versão B"} — {d?.name ?? "Sem seleção"}
                </h2>
                {d?.isTemplate && (
                  <span className="font-medium text-primary bg-primary/10 px-2 .5 rounded-md flex items-center gap-1">
                    <LayoutTemplate className="w-4 h-4 shrink-0" /> Template
                  </span>
                )}
              </div>
              {d ? (
                carregando ? (
                  <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                    Carregando a arte…
                  </div>
                ) : (
                  renderCanvas(d, sobrepor ? (i === 0 ? right : left) : null)
                )
              ) : (
                <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                  Escolha a versão {i === 0 ? "A" : "B"} no campo acima ou nas imagens abaixo
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {escolhas < 2 && candidatos.length > 0 && (
        <section className="mt-6">
          <h2 className="text-section font-semibold text-foreground mb-3">Escolha pelas imagens</h2>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
            {candidatos.map((d) => (
              <button
                key={d.id}
                type="button"
                aria-label={`Comparar ${d.name}`}
                onClick={() => (leftId ? setRightId(d.id) : setLeftId(d.id))}
                className="rounded-lg border border-border bg-card overflow-hidden text-left hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {d.thumbnailUrl ? (
                  <img
                    src={d.thumbnailUrl}
                    alt=""
                    className="aspect-video w-full object-contain bg-muted"
                  />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center bg-muted">
                    <LayoutTemplate className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
                  </div>
                )}
                <div className="px-3 py-2">
                  <p className="truncate text-sm text-foreground" title={d.name}>
                    {d.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(d.updatedAt), "dd/MM/yyyy")}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {left && right && diffRows.length > 0 && (
        <div className="mt-6 rounded-xl border border-border bg-card p-4">
          <h2 className="text-section font-semibold text-foreground mb-3">
            Diferenças de configuração
          </h2>
          <Table className="text-sm" containerClassName="max-h-none">
            <TableHeader>
              <TableRow>
                <TableHead className="uppercase text-xs">Configuração</TableHead>
                <TableHead className="uppercase text-xs">Versão A</TableHead>
                <TableHead className="uppercase text-xs">Versão B</TableHead>
                <TableHead className="uppercase text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {diffRows.map((r) => (
                <TableRow key={r.label} className={r.changed ? "bg-primary/5" : undefined}>
                  <TableCell className="font-medium text-foreground">{r.label}</TableCell>
                  <TableCell className={r.changed ? "text-foreground" : "text-muted-foreground"}>
                    {r.left}
                  </TableCell>
                  <TableCell className={r.changed ? "text-foreground" : "text-muted-foreground"}>
                    {r.right}
                  </TableCell>
                  <TableCell>
                    {r.changed ? (
                      <span className="font-semibold text-warning bg-warning/10 px-2 py-0.5 rounded-md">
                        Diferente
                      </span>
                    ) : (
                      <span className="font-semibold text-success bg-success/10 px-2 py-0.5 rounded-md">
                        Igual
                      </span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </PageContainer>
  );
};

export default MockupCompare;
