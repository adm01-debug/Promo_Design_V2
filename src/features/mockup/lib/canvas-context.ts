/**
 * O contexto 2D só é nulo quando o canvas já foi "consumido" por outro
 * contexto (webgl/bitmaprenderer) ou em ambiente sem suporte a canvas.
 * Falhar aqui cedo, com mensagem clara, é melhor que um TypeError genérico
 * no meio do desenho — substitui o `getContext("2d")!` do ADR-0008.
 */
export function get2dContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D;
export function get2dContext(canvas: OffscreenCanvas): OffscreenCanvasRenderingContext2D;
export function get2dContext(
  canvas: HTMLCanvasElement | OffscreenCanvas,
): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas_2d_context_unavailable");
  return ctx;
}
