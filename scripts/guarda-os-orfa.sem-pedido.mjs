/**
 * Guarda: a O.S. nao entra na fila do Supply sem o pedido do Champions.
 *
 * Por que existe. Medido em producao em 30/12/2026, projeto
 * fygxlswpkjtjpcefjfty: 20 O.S., 0 com `champions_pedido_id`. O gatilho
 * `tg_os_integration_enqueue` (20261203160000) enfileira `os.closed` para
 * `fast_gravacoes` em qualquer passagem para `pronta`, sem olhar o pedido. O
 * unico ponto que olha e o dispatcher (adapters/supply.ts), que responde
 * `skipped` — tarde demais: a linha ja esta na fila e a pessoa que fechou a
 * O.S. nao fica sabendo que o aviso nao vai sair.
 *
 * Esta guarda vigia o ponto que precisa mudar, nao o comportamento final.
 * Enquanto o gatilho continuar enfileirando sem olhar `champions_pedido_id`,
 * o texto abaixo tem de continuar no codigo. Quando alguem corrigir o gatilho,
 * a guarda fica vermelha e obriga a atualizar a prova junto.
 */
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const RAIZ = path.resolve(url.fileURLToPath(new URL(".", import.meta.url)), "..");

/** Ultima definicao de `tg_os_integration_enqueue` na pasta de migrations. */
export const MIGRACAO_DO_GATILHO =
  "supabase/migrations/20261203160000_os_integracao_so_fast_gravacoes.sql";

/** Onde o dispatcher recusa a O.S. sem pedido — a prova de que o dado existe. */
export const ADAPTADOR_DO_SUPPLY = "supabase/functions/integration-dispatcher/adapters/supply.ts";

const lerDeVerdade = (rel) => {
  const p = path.join(RAIZ, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
};

/** Corpo da funcao `tg_os_integration_enqueue`, ou null se ela nao estiver la. */
export function corpoDoGatilho(sql) {
  const i = sql.search(/FUNCTION\s+public\.tg_os_integration_enqueue\s*\(\s*\)/i);
  if (i === -1) return null;
  const fim = sql.indexOf("$$;", i);
  return fim === -1 ? sql.slice(i) : sql.slice(i, fim);
}

/**
 * Problemas encontrados. Lista vazia = tudo como esta guarda espera.
 * @param {{ler?: (rel: string) => string | null}} deps
 */
export function medir({ ler = lerDeVerdade } = {}) {
  const problemas = [];

  const gatilho = ler(MIGRACAO_DO_GATILHO);
  if (gatilho == null) {
    problemas.push(`arquivo ausente: ${MIGRACAO_DO_GATILHO}`);
    return problemas;
  }

  const corpo = corpoDoGatilho(gatilho);
  if (corpo == null) {
    problemas.push(
      `tg_os_integration_enqueue sumiu de ${MIGRACAO_DO_GATILHO}: revisar esta guarda`,
    );
    return problemas;
  }

  if (!/os\.closed/.test(corpo)) {
    problemas.push(
      `gatilho nao enfileira mais os.closed (${MIGRACAO_DO_GATILHO}): revisar esta guarda`,
    );
    return problemas;
  }

  if (!/champions_pedido_id/.test(corpo)) {
    problemas.push(
      `gatilho enfileira os.closed sem olhar champions_pedido_id (${MIGRACAO_DO_GATILHO}): ` +
        "a O.S. sem pedido entra na fila e o aviso morre sem chegar a ninguem",
    );
  }

  const adaptador = ler(ADAPTADOR_DO_SUPPLY);
  if (adaptador == null || !/champions_pedido_id/.test(adaptador)) {
    problemas.push(
      `${ADAPTADOR_DO_SUPPLY} perdeu a checagem de champions_pedido_id: revisar esta guarda`,
    );
  }

  return problemas;
}

if (process.argv[1] && import.meta.url === url.pathToFileURL(process.argv[1]).href) {
  const problemas = medir();
  if (problemas.length) {
    for (const p of problemas) console.error(`ERRO ${p}`);
    process.exit(1);
  }
  console.log("ok: O.S. sem pedido do Champions nao entra na fila do Supply");
}
