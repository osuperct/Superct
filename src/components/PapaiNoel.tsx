import { useEffect, useState, type CSSProperties } from "react";
import { Pause, Play, RotateCcw, Snowflake } from "lucide-react";
import { CENAS_NATAL, periodoNatal } from "@/lib/natal";
import "./PapaiNoel.css";

/** Desenho vetorial articulado: a mão e as pernas se movem independentemente. */
function Noel({ andando }: { andando: boolean }) {
  return (
    <svg viewBox="0 0 180 240" aria-hidden="true" className="noel-desenho">
      {/* Saco verde nas costas, com presentes e cordão dourado. */}
      <g className="noel-saco">
        <path d="M115 87 Q146 64 160 100 Q186 167 145 183 L116 157Z" fill="#1f8d50" stroke="#095b35" strokeWidth="4" />
        <path d="M143 94 L135 77 L150 82 L162 71 L162 94Z" fill="#31ad61" />
        <path d="M137 97 Q152 89 164 96" fill="none" stroke="#f4c553" strokeWidth="5" />
        <path d="M145 120 l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z" fill="#f4c553" />
      </g>
      <g className={andando ? "noel-perna perna-a" : ""}>
        <path d="M67 177 L64 214" stroke="#bc2337" strokeWidth="22" strokeLinecap="round" />
        <path d="M61 207 Q42 212 45 224 L75 224 L75 208Z" fill="#212c35" />
        <path d="M52 203 H76" stroke="#fff3dc" strokeWidth="9" />
      </g>
      <g className={andando ? "noel-perna perna-b" : ""}>
        <path d="M100 178 L106 211" stroke="#d63443" strokeWidth="22" strokeLinecap="round" />
        <path d="M97 208 L98 224 H130 Q135 214 112 207Z" fill="#212c35" />
        <path d="M95 203 H117" stroke="#fff3dc" strokeWidth="9" />
      </g>
      <path d="M57 93 Q82 79 109 95 L127 174 Q87 195 46 174Z" fill="#dc3544" stroke="#a91e31" strokeWidth="3" />
      <path d="M86 100 L86 175" stroke="#fff5e4" strokeWidth="12" />
      <path d="M49 172 Q87 187 125 173" stroke="#fff5e4" strokeWidth="12" fill="none" />
      <path d="M51 145 Q86 157 119 145" stroke="#28313a" strokeWidth="12" fill="none" />
      <rect x="77" y="143" width="21" height="17" rx="3" fill="#f6c953" />
      <rect x="82" y="147" width="11" height="9" rx="1" fill="#28313a" />
      <path d="M107 106 Q130 118 131 141" stroke="#bd263a" strokeWidth="20" strokeLinecap="round" fill="none" />
      <circle cx="132" cy="144" r="11" fill="#fbd2ac" />
      <g className="noel-mao">
        <path d="M57 108 Q31 97 29 65" stroke="#dc3544" strokeWidth="19" strokeLinecap="round" fill="none" />
        <path d="M21 72 L37 71" stroke="#fff5e4" strokeWidth="10" />
        <path d="M23 64 L20 46 M29 62 L27 40 M34 61 L35 44 M22 63 L13 55" stroke="#fbd2ac" strokeWidth="7" strokeLinecap="round" />
        <circle cx="28" cy="61" r="10" fill="#fbd2ac" />
      </g>
      <g className="noel-cabeca">
        <ellipse cx="83" cy="61" rx="34" ry="31" fill="#fbd2ac" />
        <circle cx="51" cy="63" r="7" fill="#fbd2ac" />
        <circle cx="115" cy="63" r="7" fill="#fbd2ac" />
        <path d="M49 65 Q48 109 83 114 Q117 107 117 65 Q105 83 83 80 Q62 82 49 65Z" fill="#fff5e4" />
        <ellipse cx="62" cy="66" rx="8" ry="5" fill="#ed9c90" />
        <ellipse cx="104" cy="66" rx="8" ry="5" fill="#ed9c90" />
        <path d="M62 52 Q69 47 75 52 M91 52 Q98 47 104 52" fill="none" stroke="#574337" strokeWidth="3" strokeLinecap="round" />
        <path d="M64 44 L75 43 M91 43 L103 44" stroke="#fff5e4" strokeWidth="5" strokeLinecap="round" />
        <path d="M69 81 Q83 98 98 81Z" fill="#70283a" />
        <path d="M75 87 Q83 83 92 89" stroke="#ed8e98" strokeWidth="5" fill="none" />
        <path d="M81 72 Q67 67 61 78 Q71 86 83 77 Q94 86 106 78 Q98 67 85 72Z" fill="#fff" />
        <ellipse cx="83" cy="67" rx="9" ry="6" fill="#efa88a" />
        <path d="M52 35 Q60-4 100 11 Q126 15 131 41 Q114 25 109 31 L114 36Z" fill="#dc3544" stroke="#a91e31" strokeWidth="3" />
        <path d="M51 36 Q82 26 114 37" fill="none" stroke="#fff5e4" strokeWidth="14" strokeLinecap="round" />
        <circle cx="133" cy="42" r="11" fill="#fff5e4" />
      </g>
    </svg>
  );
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
