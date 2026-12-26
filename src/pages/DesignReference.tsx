import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Palette, Inbox, Plus, SearchX } from "lucide-react";
import PageContainer from "../components/PageContainer";
import { PageHeader, PageTitle } from "../components/PageHeader";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { Skeleton } from "../components/ui/skeleton";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Checkbox } from "../components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import { Spinner } from "../components/ui/spinner";
import { ConfirmDialog } from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import { FilterChip } from "../components/FilterChip";
import { ResultsPagination } from "../components/ResultsPagination";
import SearchField from "../components/SearchField";
import { StatCard } from "../components/StatCard";

/** Papel de texto do sistema, com nome, tamanho e onde é usado. */
const TEXTOS: { classe: string; nome: string; tamanho: string; uso: string }[] = [
  {
    classe: "text-caption",
    nome: "caption",
    tamanho: "12 px",
    uso: "Legenda, ajuda e nome de campo",
  },
  {
    classe: "text-body",
    nome: "body",
    tamanho: "14 px",
    uso: "Texto corrido e conteúdo de tabela",
  },
  {
    classe: "text-body-lg",
    nome: "body-lg",
    tamanho: "16 px",
    uso: "Texto corrido em telas largas e leitura",
  },
  {
    classe: "text-section",
    nome: "section",
    tamanho: "16 px",
    uso: "Título de bloco dentro da tela",
  },
  {
    classe: "text-heading",
    nome: "heading",
    tamanho: "18 px",
    uso: "Título de cartão e de painel",
  },
  {
    classe: "text-title-sm",
    nome: "title-sm",
    tamanho: "20 px",
    uso: "Título de tela em painel estreito",
  },
  { classe: "text-title", nome: "title", tamanho: "24 px", uso: "Título da tela (h1)" },
  {
    classe: "text-showcase",
    nome: "showcase",
    tamanho: "36 px",
    uso: "Número de destaque no mockup",
  },
];

/** Cor do sistema. O fundo dos textos é sempre o cartão. */
const CORES: { token: string; nome: string; texto: boolean }[] = [
  { token: "background", nome: "Fundo da tela", texto: true },
  { token: "card", nome: "Cartão", texto: true },
  { token: "foreground", nome: "Texto principal", texto: true },
  { token: "muted-foreground", nome: "Texto secundário", texto: true },
  { token: "primary", nome: "Ação principal", texto: true },
  { token: "secondary", nome: "Ação secundária", texto: true },
  { token: "accent", nome: "Destaque", texto: true },
  { token: "destructive", nome: "Erro e exclusão", texto: true },
  { token: "success", nome: "Sucesso", texto: true },
  { token: "warning", nome: "Atenção", texto: true },
  { token: "info", nome: "Informação", texto: true },
  { token: "border", nome: "Borda", texto: false },
  { token: "input", nome: "Borda de campo", texto: false },
  { token: "ring", nome: "Foco do teclado", texto: false },
];

const SITUACOES = [
  "status-aberta",
  "status-aprovada",
  "status-producao",
  "status-pronta",
  "status-entregue",
  "status-concluida",
  "status-cancelada",
];

const GRAFICOS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "chart-6"];

const VARIANTES = ["default", "outline", "ghost", "destructive", "success"] as const;
const TAMANHOS = ["xs", "icon-sm", "sm", "default", "lg"] as const;

/** Le HSL "H S% L%" e devolve luminância relativa (0 a 1). */
function luminancia(hsl: string): number | null {
  const partes = hsl.trim().split(/\s+/);
  if (partes.length < 3) return null;
  const h = Number(partes[0]);
  const s = Number(partes[1].replace("%", "")) / 100;
  const l = Number(partes[2].replace("%", "")) / 100;
  if (!Number.isFinite(h) || !Number.isFinite(s) || !Number.isFinite(l)) return null;
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const canal = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const linear = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(canal(0)) + 0.7152 * linear(canal(8)) + 0.0722 * linear(canal(4));
}

/** Valor da variável CSS do tema em uso, lido na hora do desenho. */
function lerToken(token: string): string {
  if (typeof window === "undefined") return "";
  const estilo = getComputedStyle(document.documentElement);
  return estilo.getPropertyValue(`--${token}`).trim();
}

/** Razão de contraste WCAG entre dois tokens do tema em uso. */
function razao(primeiro: string, segundo: string): string {
  const a = luminancia(lerToken(primeiro));
  const b = luminancia(lerToken(segundo));
  if (a === null || b === null) return "—";
  const claro = Math.max(a, b);
  const escuro = Math.min(a, b);
  return ((claro + 0.05) / (escuro + 0.05)).toFixed(2);
}

const Secao = ({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: string;
  children: ReactNode;
}) => (
  <section className="space-y-4">
    <div className="space-y-1">
      <h2 className="text-heading font-display font-semibold text-foreground">{titulo}</h2>
      {descricao && <p className="text-body text-muted-foreground">{descricao}</p>}
    </div>
    {children}
  </section>
);

const Amostra = ({
  nome,
  arquivo,
  children,
}: {
  nome: string;
  arquivo: string;
  children: ReactNode;
}) => (
  <div className="space-y-2">
    <p className="font-mono text-caption text-muted-foreground">
      {nome} · {arquivo}
    </p>
    <div className="rounded-lg border border-border bg-card p-4">{children}</div>
  </div>
);

const DesignReference = () => {
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(2);
  const [confirmar, setConfirmar] = useState(false);

  return (
    <PageContainer variant="leitura">
      <PageHeader
        icon={Palette}
        title={<PageTitle>Padrão visual</PageTitle>}
        description="Cada bloco mostra o componente e o arquivo de onde ele vem. Copie daqui."
      />

      <p className="text-caption text-muted-foreground">
        <Link to="/docs" className="text-primary underline-offset-4 hover:underline">
          Voltar para a Documentação
        </Link>
      </p>

      <Secao
        titulo="Texto"
        descricao="Os oito papéis do sistema. Não use tamanho avulso: escolha o papel pelo uso."
      >
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {TEXTOS.map((t) => (
            <li
              key={t.classe}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3"
            >
              <span className={t.classe}>Assim fica o texto {t.nome}</span>
              <span className="font-mono text-caption text-muted-foreground">
                {t.classe} · {t.tamanho} · {t.uso}
              </span>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Cores"
        descricao="Amostra, nome do token e razão de contraste do texto sobre o cartão, calculada agora no tema em uso."
      >
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {CORES.map((c) => (
            <li
              key={c.token}
              className="flex items-center gap-3 rounded-lg border border-border bg-card p-3"
            >
              <span
                className="h-10 w-10 shrink-0 rounded-md border border-border"
                style={{ background: `hsl(var(--${c.token}))` }}
                aria-hidden="true"
              />
              <span className="min-w-0">
                <span className="block font-mono text-caption text-foreground">--{c.token}</span>
                <span className="block text-caption text-muted-foreground">
                  {c.nome} · contraste {c.texto ? razao(c.token, "card") : "não é texto"}:1
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Situação da ordem de serviço"
        descricao="Os sete selos, sempre com o nome escrito."
      >
        <div className="flex flex-wrap gap-2">
          {SITUACOES.map((s) => (
            <Badge
              key={s}
              variant="outline"
              aria-label={s}
              data-selo={s}
              className="border-transparent"
              style={{
                background: `hsl(var(--${s}) / 0.15)`,
                color: `hsl(var(--${s}))`,
              }}
            >
              {s.replace("status-", "").replace("_", " ")}
            </Badge>
          ))}
        </div>
        <p className="font-mono text-caption text-muted-foreground">
          src/features/service-orders/hooks/use-service-orders.ts
        </p>
      </Secao>

      <Secao titulo="Gráficos" descricao="Os seis tokens dos gráficos.">
        <ul className="flex flex-wrap gap-3">
          {GRAFICOS.map((g) => (
            <li key={g} className="flex items-center gap-2">
              <span
                className="h-6 w-6 rounded-md border border-border"
                style={{ background: `hsl(var(--${g}))` }}
                aria-hidden="true"
              />
              <span className="font-mono text-caption text-muted-foreground">--{g}</span>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Botões"
        descricao="Cinco variantes e cinco tamanhos, com os estados normal, desativado e carregando."
      >
        <Amostra nome="Button" arquivo="src/components/ui/button.tsx">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {VARIANTES.map((v) => (
                <Button key={v} variant={v}>
                  {v === "default" ? "Salvar" : v}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {TAMANHOS.map((t) => (
                <Button key={t} size={t} aria-label={t === "icon-sm" ? `Tamanho ${t}` : undefined}>
                  {t === "icon-sm" ? <Plus /> : t}
                </Button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button disabled>Desativado</Button>
              <Button loading>Carregando</Button>
              <Button variant="outline" disabled>
                Desativado
              </Button>
            </div>
          </div>
        </Amostra>
      </Secao>

      <Secao titulo="Campos" descricao="Rótulo em cima, ajuda embaixo e erro no lugar da ajuda.">
        <Amostra nome="Input, SearchField, Select, Checkbox" arquivo="src/components/ui">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="ref-nome">Nome do cliente</Label>
              <Input id="ref-nome" placeholder="Ex.: Brindes Alfa" />
              <p className="text-caption text-muted-foreground">
                Ajuda: aparece sempre abaixo do campo.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-erro">E-mail</Label>
              <Input
                id="ref-erro"
                defaultValue="sem-arroba"
                aria-invalid
                aria-describedby="ref-erro-msg"
              />
              <p id="ref-erro-msg" className="text-caption text-destructive">
                Informe um e-mail válido.
              </p>
            </div>
            <SearchField
              value={busca}
              onValueChange={setBusca}
              label="Buscar produto"
              placeholder="Buscar produto"
            />
            <div className="space-y-2">
              <Label htmlFor="ref-tipo">Tipo</Label>
              <Select defaultValue="logo">
                <SelectTrigger id="ref-tipo">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="logo">Logos</SelectItem>
                  <SelectItem value="arte">Artes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="ref-data">Prazo</Label>
              <Input id="ref-data" type="date" defaultValue="2026-01-31" />
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="ref-check" defaultChecked />
              <Label htmlFor="ref-check">Avisar por e-mail</Label>
            </div>
          </div>
        </Amostra>
      </Secao>

      <Secao titulo="Estados" descricao="Vazio, erro e carregando. O erro vem antes do vazio.">
        <Amostra nome="EmptyState" arquivo="src/components/EmptyState.tsx">
          <EmptyState
            icon={Inbox}
            title="Nenhum item por aqui"
            description="Os itens que você criar aparecem nesta lista."
            size="compact"
          />
        </Amostra>
        <Amostra nome="EmptyState · busca" arquivo="src/components/EmptyState.tsx">
          <EmptyState
            icon={SearchX}
            title="Nada encontrado"
            description="Tente outro termo ou limpe os filtros."
            size="compact"
          />
        </Amostra>
        <Amostra nome="ErrorState" arquivo="src/components/ErrorState.tsx">
          <ErrorState title="Não foi possível carregar" onRetry={() => undefined} />
        </Amostra>
        <Amostra nome="Skeleton" arquivo="src/components/ui/skeleton.tsx">
          <div className="space-y-2">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </Amostra>
        <Amostra nome="Spinner" arquivo="src/components/ui/spinner.tsx">
          <Spinner />
        </Amostra>
      </Secao>

      <Secao titulo="Cartão e etiqueta" descricao="Resumo em número e marcação curta.">
        <Amostra nome="StatCard" arquivo="src/components/StatCard.tsx">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <StatCard label="Ordens abertas" value={12} icon={Inbox} />
            <StatCard label="Aprovadas" value={5} icon={Plus} tone="success" />
          </div>
        </Amostra>
        <Amostra nome="Badge" arquivo="src/components/ui/badge.tsx">
          <div className="flex flex-wrap gap-2">
            <Badge>Novo</Badge>
            <Badge variant="secondary">Rascunho</Badge>
            <Badge variant="success">Aprovada</Badge>
            <Badge variant="warning">Atenção</Badge>
            <Badge variant="destructive">Cancelada</Badge>
            <Badge variant="info">Informação</Badge>
            <Badge variant="outline">Neutra</Badge>
          </div>
        </Amostra>
        <Amostra nome="FilterChip" arquivo="src/components/FilterChip.tsx">
          <div className="flex flex-wrap items-center gap-2">
            <FilterChip count={4} active>
              Logos
            </FilterChip>
            <FilterChip count={2}>Artes</FilterChip>
            <FilterChip onRemove={() => undefined} removeLabel="Remover filtro Clientes">
              Clientes
            </FilterChip>
          </div>
        </Amostra>
      </Secao>

      <Secao
        titulo="Janela e confirmação"
        descricao="Tamanhos de janela e a confirmação de ação destrutiva."
      >
        <Amostra nome="Dialog" arquivo="src/components/ui/dialog.tsx">
          <div className="flex flex-wrap gap-2">
            {(["sm", "md", "lg"] as const).map((tamanho) => (
              <Dialog key={tamanho}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    {tamanho === "md" ? "Janela média" : `Janela ${tamanho}`}
                  </Button>
                </DialogTrigger>
                <DialogContent size={tamanho}>
                  <DialogHeader>
                    <DialogTitle>Janela {tamanho}</DialogTitle>
                    <DialogDescription>
                      Ação fora do fluxo da tela. Fecha com Esc e com o botão de fechar.
                    </DialogDescription>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
            ))}
          </div>
        </Amostra>
        <Amostra nome="ConfirmDialog" arquivo="src/components/ConfirmDialog.tsx">
          <Button variant="destructive" onClick={() => setConfirmar(true)}>
            Abrir confirmação
          </Button>
          <ConfirmDialog
            open={confirmar}
            onOpenChange={setConfirmar}
            title="Excluir este item?"
            description="Esta ação não pode ser desfeita."
            confirmLabel="Excluir"
            onConfirm={() => setConfirmar(false)}
          />
        </Amostra>
      </Secao>

      <Secao titulo="Paginação" descricao="Contador, páginas e tamanho da página.">
        <Amostra nome="ResultsPagination" arquivo="src/components/ResultsPagination.tsx">
          <ResultsPagination
            page={pagina}
            pageSize={20}
            total={137}
            totalPages={7}
            onPageChange={setPagina}
            itemNoun="resultado"
            pageSizeOptions={[20, 50, 100]}
            onPageSizeChange={() => undefined}
          />
        </Amostra>
      </Secao>
    </PageContainer>
  );
};

export default DesignReference;
