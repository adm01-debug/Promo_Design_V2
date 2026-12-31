/**
 * Assinatura do que o autosave grava no rascunho.
 *
 * Serve para o editor nao reenviar o mesmo conteudo: cada renderizacao recria
 * `placements`/`approvedViews`, entao comparar as referencias nunca acerta. A
 * compara\u00e7\u00e3o \u00e9 pelo texto serializado, com as chaves em ordem fixa.
 */
export interface EstadoDoRascunho {
  placements: unknown;
  logoPreview: string | null;
  logoOpacity: number;
  blendMode: string;
  surfaceType: string;
  shadowEnabled: boolean;
  shadowIntensity: number;
  approvedViews: Iterable<string>;
  watermarkConfig: unknown;
  selectedClientId: string | null;
}

export function assinaturaDoRascunho(estado: EstadoDoRascunho): string {
  return JSON.stringify({
    placements: estado.placements,
    logoPreview: estado.logoPreview,
    logoOpacity: estado.logoOpacity,
    blendMode: estado.blendMode,
    surfaceType: estado.surfaceType,
    shadowEnabled: estado.shadowEnabled,
    shadowIntensity: estado.shadowIntensity,
    approvedViews: Array.from(estado.approvedViews),
    watermarkConfig: estado.watermarkConfig,
    selectedClientId: estado.selectedClientId,
  });
}
