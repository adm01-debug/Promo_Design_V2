// RB-059 — o mapa tecnica da OS -> tecnica do Fast Gravacoes tem de ser 1:1.
// O teste le a migration que grava o mapa e confere as regras que o defeito
// anterior quebrou (20261125180000: tecnicas fundidas e 4 tecnicas apagadas).
import migrationSql from "../../../supabase/migrations/20261206210000_mapa_tecnicas_fast_1a1.sql?raw";
import migrationPendenteSql from "../../../supabase/migrations-pendentes/20261206210500_mapa_tecnicas_fast_especificas.sql?raw";
import { TECHNIQUES } from "./types";

// Mesma regra de integration_norm_technique(): sem U+FFFD, minusculo, sem
// acento, espacos colapsados.
const norm = (s: string) =>
  s
    .replace(/�/g, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

function parseMap(sql: string): Map<string, string> {
  const insert = sql.slice(sql.indexOf("FROM (VALUES"), sql.indexOf("ON CONFLICT"));
  const map = new Map<string, string>();
  for (const m of insert.matchAll(/\(\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/g)) {
    const key = norm(m[1]);
    if (map.has(key) && map.get(key) !== m[2]) {
      throw new Error(`chave "${key}" com dois destinos: ${map.get(key)} e ${m[2]}`);
    }
    map.set(key, m[2]);
  }
  return map;
}

// O mapa completo vive em dois arquivos: o lote que resolve para ids que ja
// existem em producao no Fast (`supabase/migrations/`) e a separacao fina nos
// ids que o Fast ainda precisa cadastrar (`supabase/migrations-pendentes/`).
// O lote pendente e aplicado depois, entao ele vence nas chaves repetidas.
const map = parseMap(migrationSql);
for (const [key, id] of parseMap(migrationPendenteSql)) map.set(key, id);
const fg = (texto: string) => map.get(norm(texto));

// Ids que existem em public.techniques do Fast (producao em 01/12/2026) e os
// definidos no repo do Fast (20251212212803) que o cartao do Fast cadastra.
const FAST_PRODUCAO = [
  "laser",
  "serigrafia",
  "sublimacao",
  "tampografia",
  "tamposec",
  "flexo",
  "dtf",
  "uv",
  "bordado",
  "embossing",
  "corte",
  "decalque",
  "hotstamp",
];
const FAST_CARTAO = [
  "fiber-laser",
  "laser-co2",
  "laser-uv",
  "silk-textile",
  "silk-vinyl-flat",
  "silk-vinyl-rotative",
  "silk-decal",
  "decal-oven",
  "thermal-press",
  "sublimation-mug",
  "dtf-uv-application",
];
// Tecnicas do Design sem tecnica no Fast: ficam sem mapa (skipped com motivo)
// ate o Fast cadastrar; nenhum id e inventado.
const SEM_TECNICA_NO_FAST = ["Digital UV", "Adesivo Resinado", "Filme de Recorte"];

describe("mapa de tecnicas Design -> Fast (RB-059)", () => {
  it("toda tecnica da lista da OS mapeia para exatamente um id do Fast", () => {
    for (const t of TECHNIQUES) {
      if (SEM_TECNICA_NO_FAST.includes(t)) continue;
      expect(fg(t), t).toBeDefined();
    }
  });

  it("so usa ids que existem no Fast (producao ou cartao do Fast)", () => {
    const validos = new Set([...FAST_PRODUCAO, ...FAST_CARTAO]);
    for (const id of new Set(map.values())) {
      expect(validos.has(id), id).toBe(true);
    }
  });

  it("nao inventa id para tecnica que o Fast nao tem", () => {
    for (const t of SEM_TECNICA_NO_FAST) expect(fg(t), t).toBeUndefined();
  });

  it("nao funde Fiber, CO2 e Laser UV", () => {
    const ids = ["Laser Fiber", "Laser Co2", "Laser UV"].map(fg);
    expect(ids).toEqual(["fiber-laser", "laser-co2", "laser-uv"]);
  });

  it("nao funde Laser UV, DTF UV e Aplicacao DTF-UV", () => {
    const ids = ["Laser UV", "(DTF) Transfer Digital UV", "Aplicação DTF-UV"].map(fg);
    expect(new Set(ids).size).toBe(3);
    expect(ids).toEqual(["laser-uv", "uv", "dtf-uv-application"]);
  });

  it("nao funde os 3 silks", () => {
    const ids = [
      "Serigrafia Têxtil",
      "Serigrafia Vinílica Plana",
      "Serigrafia Vinílica Rotativa",
    ].map(fg);
    expect(ids).toEqual(["silk-textile", "silk-vinyl-flat", "silk-vinyl-rotative"]);
  });

  it("prensa termica e caneca nao viram 'sublimacao'", () => {
    expect(fg("Prensa Térmica")).toBe("thermal-press");
    expect(fg("Sublimação - Caneca")).toBe("sublimation-mug");
    expect(fg("Sublimação Têxtil")).toBe("sublimacao");
  });

  it("mantem hot stamping, corte, decalque e embossing e inclui silk decalque", () => {
    expect(fg("Hot Stamping")).toBe("hotstamp");
    expect(fg("Hot Stamping (Baixo Relevo)")).toBe("hotstamp");
    expect(fg("Corte")).toBe("corte");
    expect(fg("Corte Mídia")).toBe("corte");
    expect(fg("Decalque")).toBe("decalque");
    expect(fg("Decalque Forno")).toBe("decal-oven");
    expect(fg("Silk Decalque")).toBe("silk-decal");
    expect(fg("Embossing")).toBe("embossing");
  });

  it("textos das OS antigas continuam resolvendo (inclui encoding quebrado)", () => {
    expect(fg("Laser")).toBe("laser");
    expect(fg("Silk Screen")).toBe("serigrafia");
    expect(fg("Sublimação")).toBe("sublimacao");
    expect(fg("Sublima��o - Caneca")).toBe("sublimation-mug");
    expect(fg("Tampografia")).toBe("tampografia");
  });

  it("o lote que aplica em producao so usa ids que o Fast ja tem", () => {
    const producao = new Set(FAST_PRODUCAO);
    for (const id of new Set(parseMap(migrationSql).values())) {
      expect(producao.has(id), `${id} exige cadastro no Fast`).toBe(true);
    }
  });

  it("os ids do cartao do Fast ficam no arquivo pendente, fora de migrations/", () => {
    const pendente = new Set(parseMap(migrationPendenteSql).values());
    const producao = new Set(FAST_PRODUCAO);
    for (const id of FAST_CARTAO) {
      expect(pendente.has(id), id).toBe(true);
      expect(producao.has(id), id).toBe(false);
    }
    for (const id of parseMap(migrationSql).values()) {
      expect(FAST_CARTAO.includes(id), id).toBe(false);
    }
  });
});
