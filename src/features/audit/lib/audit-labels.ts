/** Nomes em português das ações e tabelas auditadas; o valor cru fica no title. */
export const ACTION_LABEL: Record<string, string> = {
  INSERT: "Criou",
  UPDATE: "Alterou",
  DELETE: "Excluiu",
  EXPORT: "Tirou do sistema",
};

export const TABLE_LABEL: Record<string, string> = {
  service_orders: "Ordem de serviço",
  clients: "Cliente",
  client_contacts: "Contato",
  assets: "Arquivo",
  mockup_drafts: "Rascunho de mockup",
  brand_guidelines: "Guia da marca",
};

export const actionLabel = (value: string): string => ACTION_LABEL[value] ?? value;

export const tableLabel = (value: string): string => TABLE_LABEL[value] ?? value.replace(/_/g, " ");
