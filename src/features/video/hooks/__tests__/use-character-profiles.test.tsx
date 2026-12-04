import { describe, expect, it, beforeEach, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  useCharacterProfiles,
  type CharacterProfile,
} from "@/features/video/hooks/use-character-profiles";

const ORG_ID = "00000000-0000-0000-0000-000000000001";

const rows = vi.hoisted(() => [] as Record<string, unknown>[]);
const inserted = vi.hoisted(() => [] as Record<string, unknown>[]);
const deleted = vi.hoisted(() => [] as string[]);
const updated = vi.hoisted(() => [] as { id: string; favorite: boolean }[]);

type Row = {
  id: string;
  organization_id: string;
  name: string;
  avatar: string;
  style: string;
  traits: string[];
  outfits: string[];
  poses: string[];
  favorite: boolean;
  created_at: string;
};

function matches(row: Row, filters: [string, unknown][]) {
  return filters.every(([col, val]) => (row as unknown as Record<string, unknown>)[col] === val);
}

vi.mock("@/hooks/use-organization", () => ({
  useOrganizations: () => ({ currentOrgId: ORG_ID }),
}));

vi.mock("@/integrations/supabase/client", () => {
  const from = () => {
    const filters: [string, unknown][] = [];
    const api = {
      select: () => api,
      eq: (col: string, val: unknown) => {
        filters.push([col, val]);
        return api;
      },
      order: () =>
        Promise.resolve({
          data: rows.filter((r) => matches(r as unknown as Row, filters)),
          error: null,
        }),
      insert: (payload: Record<string, unknown> | Record<string, unknown>[]) => {
        const list = Array.isArray(payload) ? payload : [payload];
        const created = list.map((p) => ({
          id: `srv-${rows.length + inserted.length + 1}`,
          organization_id: ORG_ID,
          created_at: "2026-01-03T00:00:00.000Z",
          ...p,
        }));
        inserted.push(...created);
        rows.push(...created);
        return {
          select: () => ({
            single: () => Promise.resolve({ data: { id: created[0]?.id }, error: null }),
          }),
          then: (res: (v: unknown) => unknown) => Promise.resolve({ error: null }).then(res),
        };
      },
      update: (patch: Record<string, unknown>) => ({
        eq: (col: string, val: string) => {
          if (col === "id") {
            updated.push({ id: val, favorite: Boolean(patch.favorite) });
            const row = rows.find((r) => r.id === val);
            if (row) Object.assign(row, patch);
          }
          return Promise.resolve({ error: null });
        },
      }),
      delete: () => ({
        eq: (col: string, val: string) => {
          if (col === "id") {
            deleted.push(val);
            const i = rows.findIndex((r) => r.id === val);
            if (i >= 0) rows.splice(i, 1);
          }
          return Promise.resolve({ error: null });
        },
      }),
    };
    return api;
  };
  return { supabase: { from } };
});

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const makeChar = (id: string, name = "Novo"): CharacterProfile => ({
  id,
  name,
  avatar: "B",
  style: "casual",
  traits: [],
  outfits: [],
  poses: [],
  createdAt: "2026-01-02T00:00:00.000Z",
  favorite: false,
});

const seed = (): CharacterProfile[] => [makeChar("char-seed", "Seed")];

describe("useCharacterProfiles", () => {
  beforeEach(() => {
    localStorage.clear();
    rows.length = 0;
    inserted.length = 0;
    deleted.length = 0;
    updated.length = 0;
  });

  it("mostra o seed enquanto a consulta nao respondeu", () => {
    const { result } = renderHook(() => useCharacterProfiles(seed()), { wrapper });
    expect(result.current.characters.map((c) => c.id)).toEqual(["char-seed"]);
  });

  it("carrega os personagens da organizacao vindos do banco", async () => {
    rows.push({
      id: "db-1",
      organization_id: ORG_ID,
      name: "Servidor",
      avatar: "S",
      style: "casual",
      traits: [],
      outfits: [],
      poses: [],
      favorite: true,
      created_at: "2026-01-05T00:00:00.000Z",
    });
    const { result } = renderHook(() => useCharacterProfiles(seed()), { wrapper });
    await waitFor(() => expect(result.current.characters[0]?.id).toBe("db-1"));
  });

  it("grava personagem novo no banco e nao no localStorage", async () => {
    const { result } = renderHook(() => useCharacterProfiles(seed()), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.add(makeChar("char-novo", "Novo")));

    await waitFor(() => expect(inserted).toHaveLength(1));
    expect(inserted[0]).toMatchObject({ organization_id: ORG_ID, name: "Novo" });
    expect(localStorage.getItem("character-studio-characters")).toBeNull();
  });

  it("remove e favorita pelo id no banco", async () => {
    rows.push({
      id: "db-2",
      organization_id: ORG_ID,
      name: "Alvo",
      avatar: "A",
      style: "casual",
      traits: [],
      outfits: [],
      poses: [],
      favorite: false,
      created_at: "2026-01-05T00:00:00.000Z",
    });
    const { result } = renderHook(() => useCharacterProfiles([]), { wrapper });
    await waitFor(() => expect(result.current.characters).toHaveLength(1));

    act(() => result.current.toggleFavorite("db-2"));
    await waitFor(() => expect(updated).toEqual([{ id: "db-2", favorite: true }]));

    act(() => result.current.remove("db-2"));
    await waitFor(() => expect(deleted).toEqual(["db-2"]));
  });

  it("migra o localStorage legado uma unica vez e limpa a chave", async () => {
    localStorage.setItem(
      "character-studio-characters",
      JSON.stringify([makeChar("legado-1", "Antigo")]),
    );
    renderHook(() => useCharacterProfiles([]), { wrapper });

    await waitFor(() => expect(inserted).toHaveLength(1));
    expect(inserted[0]).toMatchObject({ name: "Antigo", organization_id: ORG_ID });
    expect(localStorage.getItem("character-studio-characters")).toBeNull();
  });

  it("ignora payload corrompido do localStorage e nao migra nada", async () => {
    localStorage.setItem("character-studio-characters", "{nao-e-json");
    const { result } = renderHook(() => useCharacterProfiles(seed()), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(inserted).toHaveLength(0);
  });
});
