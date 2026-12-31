/**
 * Mockup — barrel export
 * Re-exports all mockup domain modules for clean imports.
 */
export { useMockupDrafts, useMockupDraft } from "./hooks/use-mockup-drafts";
export type { MockupDraft, MockupDraftResumo } from "./hooks/use-mockup-drafts";
export {
  useProducts,
  useProduct,
  useProductImages,
  useProductVariants,
  usePrintAreaTechniques,
  useProductTechniques,
  useCategories,
  getProductImageUrl,
} from "./hooks/use-products";
// PDFs NAO saem por aqui: jspdf/jspdf-autotable sao estaticos e o barrel e importado
// por telas sempre carregadas (Dashboard via useMockupDrafts). Importe de ./lib/pdf-export
// ou de ../service-orders/lib/ServiceOrderPdf.
export {
  loadImageWithFallback,
  cmToPx,
  pxToCm,
  countUniqueColors,
  calculateAutoFit,
  detectSurfaceType,
  PERSPECTIVE_PRESETS,
} from "./lib/canvas-utils";
export type { SurfaceType } from "./lib/canvas-utils";
export {
  getWarpedPreview,
  getWarpedPreviewWorker,
  clearWarpCache,
  applyMeshWarp,
} from "./lib/mesh-warp";
export type {
  DbProduct,
  DbProductImage,
  DbPrintAreaTechnique,
  DbCategory,
  DbProductVariant,
} from "./lib/db-types";
