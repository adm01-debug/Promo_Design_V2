import type { DbProduct } from "@/features/mockup";

export const MAGICUP_STYLE_PROMPTS: Record<string, (name: string) => string> = {
  premium: (name) =>
    `Professional product photography of "${name}" on a dark executive desk, warm ambient lighting, shallow depth of field, premium corporate feel, photorealistic`,
  flatlay: (name) =>
    `Clean flat lay product photography of "${name}" on white marble surface, centered with minimal props, soft natural overhead light, e-commerce ready, ultra sharp`,
  lifestyle: (name) =>
    `Modern lifestyle scene with "${name}" in daily use, natural environment, authentic feel, bokeh background, Instagram-worthy composition`,
  corporate: (name) =>
    `Corporate gift set arrangement featuring "${name}", elegant presentation, branded items, professional studio lighting, catalog quality`,
  ecommerce: (name) =>
    `E-commerce product photo of "${name}" on pure white background, centered, even lighting, high resolution, Amazon/Shopify ready`,
  social: (name) =>
    `Eye-catching social media post featuring "${name}", vibrant colors, modern design, trending aesthetic, square format`,
  outdoor: (name) =>
    `${name} photographed in outdoor natural setting, golden hour lighting, depth of field, lifestyle brand aesthetic`,
  minimal: (name) =>
    `Minimalist product shot of "${name}", negative space, single accent color, editorial magazine style`,
};

export const DEFAULT_MAGICUP_STYLE = "premium";

/**
 * Monta o prompt de geração a partir dos dados reais do produto.
 * `materials` é o material físico; `engraving_type` é a técnica de personalização.
 */
export function buildSmartPrompt(product: DbProduct, style: string, customText: string): string {
  const colors = product.colors?.length ? product.colors.join(", ") : "";
  const materials = product.materials?.length ? product.materials.join(", ") : "";
  const engraving = product.engraving_type || "";
  const shape = product.shape_type || "";

  const template = MAGICUP_STYLE_PROMPTS[style] || MAGICUP_STYLE_PROMPTS[DEFAULT_MAGICUP_STYLE];
  let base = template(product.name);

  if (colors) base += `, product colors: ${colors}`;
  if (materials) base += `, material: ${materials}`;
  if (engraving) base += `, customization: ${engraving}`;
  if (shape) base += `, ${shape} shape`;
  if (customText) base += `. ${customText}`;

  return base;
}
