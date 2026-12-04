/**
 * Clients — barrel export
 */
export { default as ClientsPage } from "./pages/ClientsPage";
export { default as ClientContactsDialog } from "./components/ClientContactsDialog";
export { useClients } from "./hooks/use-clients";
export type { Client, ClientInput } from "./hooks/use-clients";
export { useClientContacts } from "./hooks/use-client-contacts";
export type { ClientContact, ClientContactInput } from "./hooks/use-client-contacts";
