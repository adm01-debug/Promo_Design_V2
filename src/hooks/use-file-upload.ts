import { useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";

const ART_BUCKET = "art-uploads";

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

/**
 * Extrai o caminho do objeto dentro do bucket `art-uploads`.
 * - path puro (`<userId>/art-files/x.png`) volta como esta;
 * - URL assinada antiga (`.../object/sign/art-uploads/<path>?token=...`) vira o path,
 *   que e regenerado na leitura (a assinatura expira em 1h);
 * - data URL (arte embutida em base64) ou URL externa nao e do bucket e volta `null`.
 */
export function artStoragePathFromValue(value: string): string | null {
  const v = value.trim();
  if (!v || v.startsWith("data:")) return null;
  if (!isHttpUrl(v)) return v.replace(/^\/+/, "");
  const marker = `/${ART_BUCKET}/`;
  const idx = v.indexOf(marker);
  if (idx < 0) return null;
  const pathAndQuery = v.slice(idx + marker.length);
  const path = pathAndQuery.split("?")[0].split("#")[0];
  try {
    return decodeURIComponent(path) || null;
  } catch {
    return path || null;
  }
}

/** Arte de imagem inline (base64) nao vira URL assinada: vai direto para img/PDF. */
export function isInlineArt(value: string): boolean {
  return value.trim().startsWith("data:");
}

/**
 * Gera uma URL assinada nova (1h) para um caminho do bucket de artes.
 * Antes a URL assinada era gravada em `service_orders.art_file_data_url`,
 * entao a arte desaparecia da OS e do PDF uma hora depois do upload.
 */
export async function resolveArtSignedUrl(path: string, expiresIn = 3600): Promise<string | null> {
  const { data, error } = await supabase.storage.from(ART_BUCKET).createSignedUrl(path, expiresIn);
  if (error || !data?.signedUrl) return null;
  return data.signedUrl;
}

export function useFileUpload() {
  const { user } = useAuth();

  const uploadFile = useCallback(
    async (file: File, folder?: string): Promise<string | null> => {
      if (!user) return null;

      const ext = file.name.split(".").pop() ?? "bin";
      const path = `${user.id}/${folder ? folder + "/" : ""}${Date.now()}.${ext}`;

      const { error } = await supabase.storage
        .from(ART_BUCKET)
        .upload(path, file, { upsert: true });

      if (error) {
        return null;
      }

      // Bucket privado: grava o CAMINHO do objeto (a URL assinada expira em 1h e e
      // regenerada na leitura por resolveArtSignedUrl).
      return path;
    },
    [user],
  );

  return { uploadFile };
}
