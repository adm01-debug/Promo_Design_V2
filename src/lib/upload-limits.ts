/**
 * Teto de tamanho de arquivo aceito pelo produto.
 *
 * O bucket do Storage nao tem `file_size_limit` configurado, entao o limite
 * efetivo e o teto do plano Supabase (50 MB). Mantemos 20 MB como padrao
 * unico de UX para DAM e arte da OS — antes a OS usava 2 MB e recusava artes
 * que o DAM aceitava.
 */
export const MAX_UPLOAD_MB = 20;
export const MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024;

/** `true` quando o arquivo passa do teto configurado. */
export function exceedsUploadLimit(file: { size: number }): boolean {
  return file.size > MAX_UPLOAD_BYTES;
}

/** Mensagem padrao de recusa, com o mesmo texto em todas as telas. */
export const UPLOAD_TOO_LARGE_MESSAGE = `Arquivo muito grande. Use um arquivo de até ${MAX_UPLOAD_MB}MB.`;
