import { useEffect, useState, type CSSProperties } from "react";
import { Pause, Play, RotateCcw, Snowflake } from "lucide-react";
import { CENAS_NATAL, periodoNatal } from "@/lib/natal";
import noelOriginal from "@/assets/papai-noel-original.png.asset.json";
import { assetUrl } from "@/lib/assetUrl";
import "./PapaiNoel.css";

/** O desenho enviado, recortado sem redesenhar seus traços. */
function Noel({ andando }: { andando: boolean }) {
  return <img src={assetUrl(noelOriginal)} alt="" aria-hidden="true" width={795} height={769} className={`noel-desenho ${andando ? "" : "noel-aceno-original"}`} />;
}

export function PapaiNoel() {
  const [ativo, setAtivo] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [iniciado, setIniciado] = useState(false);
  const [terminou, setTerminou] = useState(false);
  const [rodada, setRodada] = useState(0);

  useEffect(() => {
    const conferir = () => setAtivo(periodoNatal(new Date()));
    conferir();
    const movimento = window.matchMedia("(prefers-reduced-motion: reduce)");
    setTocando(!movimento.matches);
    setIniciado(!movimento.matches);
    const mudou = () => { if (movimento.matches) setTocando(false); };
    movimento.addEventListener("change", mudou);
    const id = window.setInterval(conferir, 60_000);
    return () => { window.clearInterval(id); movimento.removeEventListener("change", mudou); };
  }, []);

  if (!ativo) return null;
  const controlar = () => {
    if (terminou) { setRodada((r) => r + 1); setTerminou(false); }
    setIniciado(true);
    setTocando(terminou || !tocando);
  };
  return (
    <>
      <div key={rodada} data-testid="papai-noel" data-tocando={tocando} className="noel-palco" aria-hidden="true">
        {iniciado && !terminou && CENAS_NATAL.map((cena, i) => (
          <div
            key={cena.nome}
            data-testid={`noel-cena-${i + 1}`}
            className={`noel-ator ${cena.nome} ${cena.caminhada ? "noel-andando" : "noel-espiando"}`}
            style={{ "--atraso": `${cena.atraso}s`, "--duracao": `${cena.duracao}s` } as CSSProperties}
            onAnimationEnd={(e) => { if (i === 4 && e.target === e.currentTarget) setTerminou(true); }}
          >
            <div className="noel-orientacao">
              <Noel andando={cena.caminhada} />
              <span className="noel-risada">Ho ho ho!</span>
            </div>
          </div>
        ))}
      </div>
      <button
        type="button" onClick={controlar}
        aria-label={terminou ? "Repetir Papai Noel" : tocando ? "Pausar Papai Noel" : "Animar Papai Noel"}
        className="fixed right-3 top-20 z-[65] flex items-center gap-1 rounded-full border border-border bg-background/90 px-2 py-1.5 text-[10px] text-foreground shadow-sm"
      >
        <Snowflake className="size-3 text-primary" />
        {terminou ? <RotateCcw className="size-3" /> : tocando ? <Pause className="size-3" /> : <Play className="size-3" />}
        Natal
      </button>
    </>
  );
}
