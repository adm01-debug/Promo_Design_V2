import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * LQIP derivado da propria imagem: monta uma versao reduzida via canvas,
 * sem custo de upload (mesma URL, nenhum dado extra persistido), e serve
 * como `background-image` desfocado ate a imagem real terminar de carregar.
 * Se qualquer etapa falhar, cai no comportamento antigo (imagem direta).
 */
const LQIP_WIDTH = 16;

function canDecodeInCanvas(): boolean {
  if (typeof document === "undefined") return false;
  try {
    const probe = document.createElement("canvas");
    probe.width = 1;
    probe.height = 1;
    // `toDataURL` lanca em navegadores sem canvas 2D (ou com taint).
    return probe.toDataURL("image/png").startsWith("data:image/png");
  } catch {
    return false;
  }
}

interface ProgressiveImageProps {
  src: string;
  alt: string;
  className?: string;
  wrapperClassName?: string;
  loading?: "lazy" | "eager";
}

const ProgressiveImage = ({
  src,
  alt,
  className,
  wrapperClassName,
  loading = "lazy",
}: ProgressiveImageProps) => {
  const [lqip, setLqip] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setLqip(null);
    setLoaded(false);
  }, [src]);

  useEffect(() => {
    if (!canDecodeInCanvas()) return;
    let cancelled = false;
    const probe = new Image();
    probe.crossOrigin = "anonymous";
    probe.decoding = "async";
    probe.onload = () => {
      if (cancelled) return;
      try {
        const canvas = document.createElement("canvas");
        const ratio = probe.naturalHeight / probe.naturalWidth || 1;
        canvas.width = LQIP_WIDTH;
        canvas.height = Math.max(1, Math.round(LQIP_WIDTH * ratio));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
        setLqip(canvas.toDataURL("image/webp", 0.5));
      } catch {
        // Imagem de origem sem CORS: seguimos sem placeholder.
      }
    };
    probe.src = src;
    return () => {
      cancelled = true;
      probe.onload = null;
    };
  }, [src]);

  // Imagem vinda do cache chega com `complete` antes do onLoad ser registrado.
  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, [src]);

  return (
    <div
      className={cn("relative overflow-hidden bg-muted", wrapperClassName)}
      style={
        lqip && !loaded
          ? {
              backgroundImage: `url(${lqip})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              filter: "none",
            }
          : undefined
      }
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={cn(
          className,
          "transition-[filter,opacity] duration-300",
          loaded ? "opacity-100 blur-0" : lqip ? "opacity-90 blur-[2px]" : "opacity-0",
        )}
      />
    </div>
  );
};

export default ProgressiveImage;
