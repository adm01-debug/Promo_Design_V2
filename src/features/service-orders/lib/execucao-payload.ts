import type { Execucao } from "../hooks/use-service-orders";

/**
 * Monta o trecho do payload que leva `execucao`, ou `{}` quando nao ha valor.
 *
 * Existe separado do hook porque a regra e delicada e ja quebrou producao uma
 * vez: a coluna `service_orders.execucao` nasce numa migration e, enquanto ela
 * nao esta aplicada, mandar `execucao: null` incondicionalmente faz o PostgREST
 * recusar QUALQUER criacao de OS com
 * `PGRST204: Could not find the 'execucao' column of 'service_orders' in the
 * schema cache`. Medido em producao em 30/12, depois que a #433 entrou e antes
 * da migration da #431.
 *
 * A regra: campo sem valor nao vai no payload. `null` so vai se alguem
 * explicitamente pedir para apagar o valor.
 */
export function execucaoPayload(execucao: Execucao | null | undefined): {
  execucao?: Execucao;
} {
  return execucao ? { execucao } : {};
}
