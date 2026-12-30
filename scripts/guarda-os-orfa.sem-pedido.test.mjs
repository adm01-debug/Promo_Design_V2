import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ADAPTADOR_DO_SUPPLY,
  MIGRACAO_DO_GATILHO,
  corpoDoGatilho,
  medir,
} from "./guarda-os-orfa.sem-pedido.mjs";

const lerDeVerdade = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");

describe("guarda: O.S. sem pedido do Champions nao entra na fila do Supply", () => {
  it("recorta o corpo do gatilho, nao o arquivo inteiro", () => {
    const corpo = corpoDoGatilho(lerDeVerdade(MIGRACAO_DO_GATILHO));
    expect(corpo).toContain("tg_os_integration_enqueue");
    expect(corpo).toContain("os.closed");
    // O cabecalho do arquivo cita o pedido; ele nao pode mascarar o gatilho.
    expect(corpo).not.toContain("Decisao de negocio");
  });

  it("acusa o gatilho que enfileira sem olhar o pedido", () => {
    const sql = `
      CREATE OR REPLACE FUNCTION public.tg_os_integration_enqueue()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.status = 'pronta' THEN
          PERFORM public.integration_enqueue('service_order', NEW.id, 'os.closed', 'fast_gravacoes', v_payload);
        END IF;
        RETURN NEW;
      END;
      $$;`;
    expect(medir({ ler: () => sql })).toContainEqual(
      expect.stringContaining("champions_pedido_id"),
    );
  });

  it("passa quando o gatilho confere o pedido antes de enfileirar", () => {
    const sql = `
      CREATE OR REPLACE FUNCTION public.tg_os_integration_enqueue()
      RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN
        IF NEW.status = 'pronta' AND NEW.champions_pedido_id IS NOT NULL THEN
          PERFORM public.integration_enqueue('service_order', NEW.id, 'os.closed', 'fast_gravacoes', v_payload);
        END IF;
        RETURN NEW;
      END;
      $$;`;
    const supply = "const p = cleanText(ev.payload.champions_pedido_id);";
    const arquivos = { [MIGRACAO_DO_GATILHO]: sql, [ADAPTADOR_DO_SUPPLY]: supply };
    expect(medir({ ler: (rel) => arquivos[rel] ?? null })).toEqual([]);
  });

  it("nao passa calada quando o gatilho ou o adaptador some", () => {
    expect(medir({ ler: () => null })).toContainEqual(expect.stringContaining("arquivo ausente"));
    expect(
      medir({
        ler: (rel) => (rel === MIGRACAO_DO_GATILHO ? "select 1;" : null),
      }),
    ).toContainEqual(expect.stringContaining("sumiu"));
  });

  it("o codigo de hoje esta medido: a guarda enxerga a falta no gatilho", () => {
    // Prova do defeito atual. Quando o gatilho passar a checar o pedido, este
    // teste fica vermelho de proposito e pede a inversao da assercao.
    expect(medir()).toContainEqual(
      expect.stringContaining("enfileira os.closed sem olhar champions_pedido_id"),
    );
  });
});
