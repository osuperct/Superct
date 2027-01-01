import { useEffect, useRef } from 'react';
import { Link } from '@tanstack/react-router';
import { Ticket } from 'lucide-react';
import arte from '@/assets/colonia-ingressos-2027.png.asset.json';
import { assetUrl } from '@/lib/assetUrl';
import './BannerColonia.css';
export function BannerColonia() {
  const banner=useRef<HTMLElement>(null);
  useEffect(()=>{
    const atualizar=()=>document.documentElement.style.setProperty('--colonia-rail-top',`${Math.max(64,(banner.current?.getBoundingClientRect().bottom ?? 0)+8)}px`);
    atualizar();
    const observer=new ResizeObserver(atualizar);
    if(banner.current)observer.observe(banner.current);
    window.addEventListener('scroll',atualizar,{passive:true});
    return ()=>{observer.disconnect();window.removeEventListener('scroll',atualizar);document.documentElement.style.removeProperty('--colonia-rail-top');};
  },[]);
  return <section ref={banner} aria-label="Colônia de férias 2027" className="pb-3 pt-3">
    <div className="colonia-banner relative overflow-hidden border-y border-primary/60 bg-card">
      <div aria-label="Imagens da colônia — deslize para o lado" role="region" tabIndex={0} className="colonia-slides flex overflow-x-auto">
        <div className="colonia-painel relative min-w-0 shrink-0 basis-full overflow-hidden">
          <div className="colonia-recorte"><img src={assetUrl(arte)} alt="Colônia de férias Super CT — Edição Heróis 2027, com nossos personagens" width={1024} height={1024} fetchPriority="high" className="colonia-arte w-full" /></div>
          <p className="absolute inset-x-3 bottom-[63px] mx-auto w-fit rounded-md border border-primary bg-background/95 px-2 py-0.5 text-center font-display text-[11px] leading-tight text-primary sm:text-sm">11 A 22 DE JANEIRO — 13:00 ÀS 17:00</p>
        </div>
        <div className="colonia-painel relative flex min-w-0 shrink-0 basis-full flex-col items-center justify-center gap-2 bg-background px-4 pb-16 pt-3 text-center">
          <span className="font-mono text-[10px] text-secondary sm:text-xs">11 A 22 DE JANEIRO · 13H ÀS 17H</span>
          <h2 className="font-display text-2xl leading-tight sm:text-4xl">GARANTA A VAGA<br/>DA SUA <span className="text-primary">CRIANÇA!</span></h2>
          <p className="text-xs text-muted-foreground sm:text-sm">Brincadeiras, desafios e circuitos para ser SUPER!</p>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-5">
        <Link to="/colonia" className="colonia-comprar pointer-events-auto flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-display text-primary-foreground"><Ticket className="size-5"/> COMPRAR INGRESSOS</Link>
      </div>
    </div>
  </section>;
}
