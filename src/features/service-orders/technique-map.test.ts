// RB-059 — o mapa tecnica da OS -> tecnica do Fast Gravacoes tem de ser 1:1.
// O teste le a migration que grava o mapa e confere as regras que o defeito
// anterior quebrou (20261125180000: tecnicas fundidas e 4 tecnicas apagadas).
import migrationSql from "../../../supabase/migrations/20261206210000_mapa_tecnicas_fast_1a1.sql?raw";
import migrationEspecificaSql from "../../../supabase/migrations/20261206210500_mapa_tecnicas_fast_especificas.sql?raw";
import migrationSemDestinoSql from "../../../supabase/migrations/20261208210000_mapa_tecnicas_sem_destino.sql?raw";
import migrationCatalogoSql from "../../../supabase/migrations/20261208192200_mapa_tecnicas_catalogo_vision360.sql?raw";
import { TECHNIQUES } from "./types";

// Mesma regra de integration_norm_technique(): sem U+FFFD, minusculo, sem
// acento, espacos colapsados.
const norm = (s: string) =>
  s
    // Caractere de substituicao (acento perdido na importacao do Fast).
    .replace(/\uFFFD/g, "")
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

// O mapa completo vive em dois lotes: o seguro, que so usa ids que o Fast ja
// tinha, e o especifico, que separa as tecnicas finas e e aplicado depois -
// entao ele vence nas chaves repetidas.
const map = parseMap(migrationSql);
for (const [key, id] of parseMap(migrationEspecificaSql)) map.set(key, id);
// Lote que fecha as 3 tecnicas que antes ficavam sem mapa.
for (const [key, id] of parseMap(migrationSemDestinoSql)) map.set(key, id);
// Lote que fecha as 21 tecnicas do catalogo oficial que nao existiam na lista.
for (const [key, id] of parseMap(migrationCatalogoSql)) map.set(key, id);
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
// Tecnicas do Design que antes nao tinham mapa: sem linha o evento caia em
// 'skipped' e nenhum job nascia no Fast. Agora apontam para a maquina que
// executa a tecnica, reusando ids que o Fast ja tem (nenhum id e inventado).
const EX_SEM_DESTINO = [
  ["Digital UV", "uv"],
  ["Adesivo Resinado", "uv"],
  ["Filme de Recorte", "corte"],
] as const;

// As 21 tecnicas do catalogo oficial (Vision360 - "Cadastro - Tecnicas -
// Tipos") que nao existiam na lista da OS. O terceiro item e o codigo oficial,
// para a conferencia ficar rastreavel contra a planilha.
const EX_CATALOGO_VISION360 = [
  ["Adesivo Vinil", "uv", "AV"],
  ["Bordado Termocolante (Patch)", "bordado", "BRT"],
  ["Bordado Termocolante Alta Definição (Patch)", "bordado", "BRTA"],
  ["Decalque Porcelana", "decalque", "DP"],
  ["Decalque Vidro", "decalque", "DV"],
  ["Digital UV Circular", "uv", "DUR"],
  ["Emborrachado Termocolante", "embossing", "ET"],
  ["Filme de Recorte Holográfico", "corte", "FRH"],
  ["Filme de Recorte Glitter", "corte", "FRG"],
  ["Filme de Recorte Metalizado", "corte", "FRM"],
  ["Filme de Recorte Perfurado", "corte", "FRP"],
  ["Filme de Recorte Alto Relevo 3D Espuma", "corte", "FRAE"],
  ["Filme de Recorte Alto Relevo 3D Puff", "corte", "FRAP"],
  ["Filme de Recorte Alto Relevo", "corte", "FRA"],
  ["Filme de Recorte Alto Relevo Flocado", "corte", "FRAF"],
  ["Heat Transfer", "thermal-press", "HT"],
  ["Laser Co2 Rotativo", "laser-co2", "LCR"],
  ["Laser Fiber Rotativo", "fiber-laser", "LFR"],
  ["Laser UV Rotativo", "laser-uv", "LUR"],
  ["Serigrafia Têxtil Alto Relevo", "silk-textile", "STA"],
  ["Transfer Cilíndrico Rotativo", "thermal-press", "TDR"],
] as const;

describe("mapa de tecnicas Design -> Fast (RB-059)", () => {
  it("toda tecnica da lista da OS mapeia para exatamente um id do Fast", () => {
    for (const t of TECHNIQUES) expect(fg(t), t).toBeDefined();
  });

  it("so usa ids que existem no Fast (producao ou cartao do Fast)", () => {
    const validos = new Set([...FAST_PRODUCAO, ...FAST_CARTAO]);
    for (const id of new Set(map.values())) {
      expect(validos.has(id), id).toBe(true);
    }
  });

  it("tecnicas antes sem destino apontam para a maquina que as executa", () => {
    for (const [texto, esperado] of EX_SEM_DESTINO) expect(fg(texto), texto).toBe(esperado);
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
    // Dado real da producao: o acento chegou como "?" (U+FFFD), nao como "ç".
    expect(fg("Sublima\uFFFD\uFFFDo - Caneca")).toBe("sublimation-mug");
    expect(fg("Tampografia")).toBe("tampografia");
  });

  it("o lote que aplica em producao so usa ids que o Fast ja tem", () => {
    const producao = new Set(FAST_PRODUCAO);
    for (const id of new Set(parseMap(migrationSql).values())) {
      expect(producao.has(id), `${id} exige cadastro no Fast`).toBe(true);
    }
  });

  it("cada tecnica do catalogo oficial Vision360 tem destino no Fast", () => {
    for (const [texto, esperado] of EX_CATALOGO_VISION360) {
      expect(fg(texto), texto).toBe(esperado);
    }
  });

  it("nenhuma das 21 tecnicas do catalogo ficou fora de TECHNIQUES", () => {
    for (const [texto, , codigo] of EX_CATALOGO_VISION360) {
      expect(TECHNIQUES.includes(texto as never), `${codigo} ${texto}`).toBe(true);
    }
  });

  it("os ids do cartao do Fast ficam no lote especifico, nunca no lote seguro", () => {
    const especifico = new Set(parseMap(migrationEspecificaSql).values());
    const producao = new Set(FAST_PRODUCAO);
    for (const id of FAST_CARTAO) {
      expect(especifico.has(id), id).toBe(true);
      expect(producao.has(id), id).toBe(false);
    }
    for (const id of parseMap(migrationSql).values()) {
      expect(FAST_CARTAO.includes(id), id).toBe(false);
    }
  });
});
