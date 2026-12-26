import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { AuditAction } from "../hooks/use-audit-log";
import { cn } from "@/lib/utils";
import { FilterChip } from "@/components/FilterChip";
import { actionLabel, tableLabel } from "../lib/audit-labels";

export interface AuditFilterState {
  from?: Date;
  to?: Date;
  actions: AuditAction[];
  tableName?: string;
  userId?: string;
  recordIdQuery: string;
  valueKey: string;
  valueQuery: string;
  ipQuery: string;
  userAgentQuery: string;
}

interface MemberOpt {
  user_id: string;
  label: string;
}

interface Props {
  state: AuditFilterState;
  onChange: (s: AuditFilterState) => void;
  tables: string[];
  members: MemberOpt[];
}

const ALL_ACTIONS: AuditAction[] = ["INSERT", "UPDATE", "DELETE"];
const SENTINEL_ALL = "__all__";

export function AuditFilters({ state, onChange, tables, members }: Props) {
  const tecnicosPreenchidos =
    state.recordIdQuery.length > 0 ||
    state.valueKey.length > 0 ||
    state.valueQuery.length > 0 ||
    state.ipQuery.length > 0 ||
    state.userAgentQuery.length > 0;
  const [aberto, setAberto] = useState(tecnicosPreenchidos);
  useEffect(() => {
    if (tecnicosPreenchidos) setAberto(true);
  }, [tecnicosPreenchidos]);

  const setPreset = (days: number | "today") => {
    const to = new Date();
    const from = new Date();
    if (days === "today") {
      from.setHours(0, 0, 0, 0);
    } else {
      from.setDate(from.getDate() - days);
    }
    onChange({ ...state, from, to });
  };

  const hasAny = useMemo(
    () =>
      !!state.from ||
      !!state.to ||
      state.actions.length > 0 ||
      !!state.tableName ||
      !!state.userId ||
      state.recordIdQuery.length > 0 ||
      state.valueKey.length > 0 ||
      state.valueQuery.length > 0 ||
      state.ipQuery.length > 0 ||
      state.userAgentQuery.length > 0,
    [state],
  );

  const toggleAction = (a: AuditAction) => {
    const next = state.actions.includes(a)
      ? state.actions.filter((x) => x !== a)
      : [...state.actions, a];
    onChange({ ...state, actions: next });
  };

  return (
    <div className="space-y-3">
      <Collapsible open={aberto} onOpenChange={setAberto}>
        <div className="flex flex-wrap items-center gap-2">
          {/* Period presets */}
          <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => setPreset("today")}>
              Hoje
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPreset(7)}>
              7d
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPreset(30)}>
              30d
            </Button>
            <Button size="sm" variant="outline" onClick={() => setPreset(90)}>
              90d
            </Button>
          </div>

          {/* From */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className={cn(!state.from && "text-muted-foreground")}
              >
                <CalendarIcon className="h-4 w-4 shrink-0" />
                {state.from ? format(state.from, "dd/MM/yyyy") : "De"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={state.from}
                onSelect={(d) => onChange({ ...state, from: d ?? undefined })}
                autoFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>

          {/* To */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                className={cn(!state.to && "text-muted-foreground")}
              >
                <CalendarIcon className="h-4 w-4 shrink-0" />
                {state.to ? format(state.to, "dd/MM/yyyy") : "Até"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={state.to}
                onSelect={(d) => onChange({ ...state, to: d ?? undefined })}
                autoFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>

          {/* Actions multi-select */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" variant="outline">
                Ação{state.actions.length > 0 ? ` (${state.actions.length})` : ""}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {ALL_ACTIONS.map((a) => (
                <DropdownMenuCheckboxItem
                  key={a}
                  checked={state.actions.includes(a)}
                  onCheckedChange={() => toggleAction(a)}
                >
                  {actionLabel(a)}
                </DropdownMenuCheckboxItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Table */}
          <Select
            value={state.tableName ?? SENTINEL_ALL}
            onValueChange={(v) =>
              onChange({ ...state, tableName: v === SENTINEL_ALL ? undefined : v })
            }
          >
            <SelectTrigger className="h-9 w-[180px]" aria-label="Filtrar por tabela">
              <SelectValue placeholder="Tabela" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SENTINEL_ALL}>Todas as tabelas</SelectItem>
              {tables.map((t) => (
                <SelectItem key={t} value={t} className="text-xs" title={t}>
                  {tableLabel(t)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* User */}
          <Select
            value={state.userId ?? SENTINEL_ALL}
            onValueChange={(v) =>
              onChange({ ...state, userId: v === SENTINEL_ALL ? undefined : v })
            }
          >
            <SelectTrigger className="h-9 w-[200px]" aria-label="Filtrar por usuário">
              <SelectValue placeholder="Usuário" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SENTINEL_ALL}>Todos os usuários</SelectItem>
              {members.map((m) => (
                <SelectItem key={m.user_id} value={m.user_id} className="font-mono text-xs">
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <CollapsibleTrigger asChild>
            <Button id="audit-more-filters" type="button" variant="ghost" size="sm">
              Mais filtros <ChevronDown className="h-4 w-4" />
            </Button>
          </CollapsibleTrigger>

          {hasAny && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                onChange({
                  actions: [],
                  recordIdQuery: "",
                  from: undefined,
                  to: undefined,
                  tableName: undefined,
                  userId: undefined,
                  valueKey: "",
                  valueQuery: "",
                  ipQuery: "",
                  userAgentQuery: "",
                })
              }
            >
              Limpar
            </Button>
          )}
        </div>

        <CollapsibleContent className="flex flex-wrap gap-2 pt-2">
          {/* Busca por ID do registro */}
          <Input
            id="audit-record-id-input"
            aria-label="ID do registro"
            data-testid="audit-record-id-input"
            placeholder="ID do registro (mín. 4)"
            value={state.recordIdQuery}
            onChange={(e) => onChange({ ...state, recordIdQuery: e.target.value })}
            className="h-9 w-[220px]"
          />

          {/* Value search inside old_values/new_values */}
          <Input
            placeholder="Chave (ex: status)"
            value={state.valueKey}
            onChange={(e) => onChange({ ...state, valueKey: e.target.value })}
            className="h-9 w-[220px]"
            aria-label="Chave dentro de old_values/new_values"
          />
          <Input
            placeholder="Valor contém…"
            value={state.valueQuery}
            onChange={(e) => onChange({ ...state, valueQuery: e.target.value })}
            className="h-9 w-[220px]"
            aria-label="Texto a procurar nos valores"
          />

          {/* IP address */}
          <Input
            placeholder="IP contém (ex: 192.168)"
            value={state.ipQuery}
            onChange={(e) => onChange({ ...state, ipQuery: e.target.value })}
            className="h-9 w-[220px]"
            aria-label="Endereço IP contém"
          />

          {/* User agent */}
          <Input
            placeholder="Navegador (ex: Chrome)"
            value={state.userAgentQuery}
            onChange={(e) => onChange({ ...state, userAgentQuery: e.target.value })}
            className="h-9 w-[220px]"
            aria-label="Navegador contém"
          />
        </CollapsibleContent>
      </Collapsible>

      {/* Hint when only value text is provided without key */}
      {state.valueQuery.length > 0 && state.valueKey.trim().length === 0 && (
        <p className="text-xs text-muted-foreground">
          Sem uma <span className="font-mono">chave</span>, o filtro de valor é aplicado localmente
          apenas na página atual. Informe uma chave (ex: <span className="font-mono">status</span>)
          para buscar em todo o histórico.
        </p>
      )}

      {/* Active chips */}
      {hasAny && (
        <div className="flex flex-wrap gap-2">
          {state.from && (
            <FilterChip
              onRemove={() => onChange({ ...state, from: undefined })}
              removeLabel={"Remover filtro aplicado"}
            >{`De: ${format(state.from, "dd/MM/yyyy")}`}</FilterChip>
          )}
          {state.to && (
            <FilterChip
              onRemove={() => onChange({ ...state, to: undefined })}
              removeLabel={"Remover filtro aplicado"}
            >{`Até: ${format(state.to, "dd/MM/yyyy")}`}</FilterChip>
          )}
          {state.actions.map((a) => (
            <FilterChip
              onRemove={() => toggleAction(a)}
              removeLabel={`Remover ${actionLabel(a)}`}
            >
              {actionLabel(a)}
            </FilterChip>
          ))}
          {state.tableName && (
            <FilterChip
              onRemove={() => onChange({ ...state, tableName: undefined })}
              removeLabel={"Remover filtro aplicado"}
            >{`Tabela: ${tableLabel(state.tableName)}`}</FilterChip>
          )}
          {state.userId && (
            <FilterChip
              onRemove={() => onChange({ ...state, userId: undefined })}
              removeLabel={"Remover filtro aplicado"}
            >{`Usuário: ${members.find((m) => m.user_id === state.userId)?.label ?? state.userId.slice(0, 8)}`}</FilterChip>
          )}
          {state.recordIdQuery && (
            <FilterChip
              onRemove={() => onChange({ ...state, recordIdQuery: "" })}
              removeLabel={"Remover filtro aplicado"}
            >{`ID: ${state.recordIdQuery}`}</FilterChip>
          )}
          {state.valueKey && (
            <FilterChip
              onRemove={() => onChange({ ...state, valueKey: "" })}
              removeLabel={"Remover filtro aplicado"}
            >{`Chave: ${state.valueKey}`}</FilterChip>
          )}
          {state.valueQuery && (
            <FilterChip
              onRemove={() => onChange({ ...state, valueQuery: "" })}
              removeLabel={"Remover filtro aplicado"}
            >{`Valor: ${state.valueQuery}`}</FilterChip>
          )}
          {state.ipQuery && (
            <FilterChip
              onRemove={() => onChange({ ...state, ipQuery: "" })}
              removeLabel={"Remover filtro aplicado"}
            >{`IP: ${state.ipQuery}`}</FilterChip>
          )}
          {state.userAgentQuery && (
            <FilterChip
              onRemove={() => onChange({ ...state, userAgentQuery: "" })}
              removeLabel={"Remover filtro aplicado"}
            >{`UA: ${state.userAgentQuery}`}</FilterChip>
          )}
        </div>
      )}
    </div>
  );
}
