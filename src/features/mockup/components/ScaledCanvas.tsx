import { useEffect, useRef, useState } from "react";

interface ScaledCanvasProps {
  /** Lado do quadro interno, em px. O conteúdo é sempre posicionado nessa medida. */
  size: number;
  /** Zoom em %, aplicado sobre a escala que faz o quadro caber na largura. */
  zoom?: number;
  children: React.ReactNode;
}

/** Escala um quadro de tamanho fixo para caber na largura disponível, com zoom do conjunto. */
export const ScaledCanvas = ({ size, zoom = 100, children }: ScaledCanvasProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const compute = () => setFit(Math.min(1, el.getBoundingClientRect().width / size));
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, [size]);

  const scale = (fit * zoom) / 100;

  return (
    <div ref={ref} className="w-full">
      <div className="mx-auto" style={{ width: size * scale, height: size * scale }}>
        <div
          style={{
            width: size,
            height: size,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
};
