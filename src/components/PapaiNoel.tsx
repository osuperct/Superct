import { useEffect, useId, useState, type CSSProperties } from "react";
import { CENAS_NATAL, periodoNatal } from "@/lib/natal";
import noelOriginal from "@/assets/papai-noel-original.png.asset.json";
import { assetUrl } from "@/lib/assetUrl";
import "./PapaiNoel.css";

/** Articula recortes da mesma imagem; nenhum traço é gerado novamente. */
function Noel({ andando }: { andando: boolean }) {
  const id = useId().replace(/:/g, "");
  const partes = [
    { nome: "braco-a", pontos: "45,96 192,94 219,244 229,333 186,406 105,409 58,365", origem: "186px 331px" },
    { nome: "braco-b", pontos: "413,296 445,318 468,358 485,386 497,429 474,459 438,443 430,387", origem: "425px 331px" },
    { nome: "perna-a", pontos: "220,474 311,480 312,517 295,576 201,577 207,532", origem: "266px 487px" },
    { nome: "perna-b", pontos: "317,482 401,473 414,531 424,577 322,579 318,531", origem: "361px 487px" },
  ];
  const imagem = <image href={assetUrl(noelOriginal)} width="620" height="599" />;
  return (
    <svg viewBox="0 0 620 599" aria-hidden="true" className={`noel-desenho ${andando ? "noel-articulado-andando" : "noel-articulado-acenando"}`}>
      <defs>
        <mask id={`${id}-corpo`} maskUnits="userSpaceOnUse" x="0" y="0" width="620" height="599">
          <rect width="620" height="599" fill="white" />
          {partes.map((parte) => <polygon key={parte.nome} points={parte.pontos} fill="black" />)}
        </mask>
        {partes.map((parte) => <clipPath key={parte.nome} id={`${id}-${parte.nome}`}><polygon points={parte.pontos} /></clipPath>)}
      </defs>
      <g mask={`url(#${id}-corpo)`}>{imagem}</g>
      {partes.map((parte) => (
        <g key={parte.nome} data-testid={`noel-${parte.nome}`} className={`noel-membro noel-${parte.nome}`} style={{ transformOrigin: parte.origem }}>
          <g clipPath={`url(#${id}-${parte.nome})`}>{imagem}</g>
        </g>
      ))}
    </svg>
  );
}

export function PapaiNoel() {
  const [ativo, setAtivo] = useState(false);
  const [tocando, setTocando] = useState(false);
  const [iniciado, setIniciado] = useState(false);
  const [terminou, setTerminou] = useState(false);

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
  return (
      <div data-testid="papai-noel" data-tocando={tocando} className="noel-palco" aria-hidden="true">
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
              <span className="noel-risada">{["Ho", "ho", "ho!"].map((palavra, n) => <span key={palavra} style={{ "--letra-atraso": `${n * .16}s` } as CSSProperties}>{palavra}</span>)}</span>
            </div>
          </div>
        ))}
      </div>
  );
}
