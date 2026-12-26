import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Sem este registro, o tailwind-merge lê os papéis de texto do tailwind.config.ts
// como cor e apaga o tamanho ao juntar com uma cor de texto.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      shadow: [{ shadow: ["card", "elevated", "glow"] }],
      z: [{ z: ["base", "sticky", "sidebar", "floating", "overlay", "toast", "tour"] }],
      ease: [{ ease: ["standard"] }],
      "font-size": [
        {
          text: [
            "caption",
            "body",
            "body-lg",
            "section",
            "heading",
            "title-sm",
            "title",
            "showcase",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Dispara o download de uma URL remota ou blob, seguindo o padrão do app. */
export function downloadUrl(url: string, filename?: string): void {
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  if (filename) a.download = filename;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
