import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

export type FotoAcao = { src: string; alt: string };

const INTERVALO_MS = 2000; // cada foto fica 2 segundos

/** Fotos mais recentes das Aulas Especiais passando no mesmo formato dos vídeos. */
export function FotosEmAcao({ fotos, titulo }: { fotos: FotoAcao[]; titulo: string }) {
  const [atual, setAtual] = useState(0);
  const [tocando, setTocando] = useState(false);

  // Decidido depois de montar: o servidor não sabe se o visitante prefere menos movimento.
  useEffect(() => {
    setTocando(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!tocando || fotos.length < 2) return;
    const id = setInterval(() => setAtual((i) => (i + 1) % fotos.length), INTERVALO_MS);
    return () => clearInterval(id);
  }, [tocando, fotos.length]);

  if (fotos.length === 0) return null;
  const indice = Math.min(atual, fotos.length - 1);

  return (
    <div className="mt-6">
      <p className="mb-2 text-center font-display text-sm uppercase tracking-tight text-primary">{titulo}</p>
      <div className="relative mx-auto aspect-[9/16] max-h-[75vh] w-full max-w-[340px] overflow-hidden rounded-lg border border-border bg-black sm:max-w-sm">
        {fotos.map((f, i) => (
          <img
            key={f.src}
            src={f.src}
            alt={f.alt}
            loading={i < 2 ? "eager" : "lazy"}
            decoding="async"
            aria-hidden={i !== indice}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${i === indice ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        {fotos.length > 1 && (
          <>
            <div className="pointer-events-none absolute bottom-2 left-2 flex max-w-[75%] flex-wrap gap-1">
              {fotos.map((f, i) => (
                <span key={f.src} className={`h-1 w-4 rounded-full ${i === indice ? "bg-primary" : "bg-border"}`} />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setTocando((t) => !t)}
              className="absolute bottom-2 right-2 rounded-full bg-black/60 p-2 text-white"
              aria-label={tocando ? "Pausar fotos" : "Passar fotos"}
            >
              {tocando ? <Pause className="size-4" /> : <Play className="size-4" />}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
