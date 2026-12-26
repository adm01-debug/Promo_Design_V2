/**
 * Versao de contrato dos webhooks (v1/v2).
 *
 * Os webhooks de entrada (`external-db-bridge`, `mockup-approval`,
 * `brand-share`) e os de saida (`os-webhook-dispatcher`,
 * `integration-dispatcher`) nao diziam qual versao do contrato estavam
 * falando: trocar um campo obrigatorio quebrava o emissor sem aviso.
 *
 * Regras:
 *   * entrada  — `x-contract-version` no header, senao `contract_version` no
 *     corpo, senao `v1` (o que todos os emissores de hoje mandam, portanto
 *     ligar isto nao quebra ninguem);
 *   * versao fora da lista -> 422 com `code = UNSUPPORTED_CONTRACT_VERSION` e
 *     o campo `contract_version` na lista de campos;
 *   * versao em descontinuacao -> resposta normal + headers `Deprecation` e
 *     `Sunset`, para o emissor ver o prazo sem quebrar;
 *   * saida — sempre `X-Contract-Version` no header. O corpo so muda em v2,
 *     entao receptor de v1 continua recebendo exatamente o mesmo JSON (a
 *     assinatura HMAC cobre o corpo, nao o header).
 */
import {
  contractError,
  UNSUPPORTED_CONTRACT_VERSION,
  VALIDATION_STATUS,
  type ContractErrorBody,
} from "./validation.ts";

export const CONTRACT_VERSIONS = ["v1", "v2"] as const;
export type ContractVersion = (typeof CONTRACT_VERSIONS)[number];

/** Versao assumida quando o chamador nao diz nada. */
export const DEFAULT_CONTRACT_VERSION: ContractVersion = "v1";

/** Versao usada nas entregas de saida enquanto v2 nao for o padrao. */
export const OUTBOUND_CONTRACT_VERSION: ContractVersion = "v1";

export const CONTRACT_VERSION_HEADER = "x-contract-version";
export const CONTRACT_VERSION_FIELD = "contract_version";

/**
 * Versoes em descontinuacao: versao -> data de corte (ISO) anunciada ao
 * emissor. Vazio de proposito — nenhuma versao foi descontinuada ainda; o
 * mecanismo (e o teste dele) ja existe para o dia em que for.
 */
export const DEPRECATED_VERSIONS: Readonly<Partial<Record<ContractVersion, string>>> = {};

export function isContractVersion(value: unknown): value is ContractVersion {
  return typeof value === "string" && (CONTRACT_VERSIONS as readonly string[]).includes(value);
}

export type VersionResolution =
  | { ok: true; version: ContractVersion; source: "header" | "body" | "default" }
  | { ok: false; status: number; body: ContractErrorBody };

/**
 * Resolve a versao pedida. `body` e opcional: passe o JSON ja lido quando a
 * function aceitar `contract_version` no corpo.
 */
export function resolveContractVersion(
  req: Request,
  requestId: string,
  body?: unknown,
): VersionResolution {
  const header = req.headers.get(CONTRACT_VERSION_HEADER)?.trim();
  const fromBody =
    body && typeof body === "object" && CONTRACT_VERSION_FIELD in (body as object)
      ? (body as Record<string, unknown>)[CONTRACT_VERSION_FIELD]
      : undefined;

  const raw = header && header !== "" ? header : fromBody;
  const source: "header" | "body" | "default" =
    header && header !== "" ? "header" : fromBody !== undefined ? "body" : "default";

  if (raw === undefined || raw === null || raw === "") {
    return { ok: true, version: DEFAULT_CONTRACT_VERSION, source: "default" };
  }
  if (!isContractVersion(raw)) {
    return {
      ok: false,
      status: VALIDATION_STATUS,
      body: contractError(
        UNSUPPORTED_CONTRACT_VERSION,
        `Versao de contrato nao suportada: ${String(raw)}. Aceitas: ${CONTRACT_VERSIONS.join(", ")}`,
        [
          {
            field: CONTRACT_VERSION_FIELD,
            code: "unsupported_version",
            message: `Use uma de: ${CONTRACT_VERSIONS.join(", ")}`,
          },
        ],
        requestId,
      ),
    };
  }
  return { ok: true, version: raw, source };
}

/**
 * Headers a somar na resposta: ecoa a versao atendida e, quando ela esta em
 * descontinuacao, anuncia o prazo (RFC 8594: `Deprecation` + `Sunset`).
 */
export function contractVersionHeaders(
  version: ContractVersion,
  deprecated: Readonly<Partial<Record<ContractVersion, string>>> = DEPRECATED_VERSIONS,
): Record<string, string> {
  const headers: Record<string, string> = { "X-Contract-Version": version };
  const sunset = deprecated[version];
  if (sunset) {
    headers.Deprecation = "true";
    // Data mal escrita viraria `Sunset: Invalid Date` e quebraria o parse de
    // quem le o prazo: nesse caso o aviso sai sem a data.
    const quando = new Date(sunset);
    if (!Number.isNaN(quando.getTime())) headers.Sunset = quando.toUTCString();
  }
  return headers;
}

/**
 * Versao do contrato de SAIDA, lida de variavel de ambiente. Valor ausente,
 * vazio ou desconhecido cai no padrao (v1): nenhum destino em producao muda de
 * comportamento sem alguem ligar a chave de proposito.
 */
export function resolveOutboundVersion(valor: string | undefined | null): ContractVersion {
  const raw = valor?.trim();
  return isContractVersion(raw) ? raw : OUTBOUND_CONTRACT_VERSION;
}

/**
 * Corpo a assinar, na versao pedida.
 *
 * - v1: exatamente o mesmo objeto de hoje (mesmos bytes, mesma assinatura HMAC).
 * - v2: o mesmo corpo com `contract_version` declarado EM BANDA, dentro da
 *   assinatura, para o receptor que prefere nao depender do header (proxy que
 *   descarta header nao quebra a leitura da versao).
 *
 * Nenhum campo de negocio muda entre v1 e v2: o que a v2 acrescenta e a
 * declaracao da versao, entao o receptor de v1 que ignora chave desconhecida
 * continua lendo o payload igual.
 */
export function outboundBody<T extends Record<string, unknown>>(
  payload: T,
  version: ContractVersion,
): T | (T & { contract_version: ContractVersion }) {
  return version === "v2" ? { ...payload, contract_version: version } : payload;
}
