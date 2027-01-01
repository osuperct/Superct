import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Pause, Play, Ticket } from 'lucide-react';
import arte from '@/assets/colonia-ingressos-2027.png.asset.json';
import kael from '@/assets/colonia-kael-uniforme.webp.asset.json';
import miah from '@/assets/colonia-miah-uniforme.webp.asset.json';
import { assetUrl } from '@/lib/assetUrl';
import './BannerColonia.css';
export function BannerColonia() {
  const banner=useRef<HTMLElement>(null);
  const slides=useRef<HTMLDivElement>(null);
  const [playing,setPlaying]=useState(false);
  useEffect(()=>{
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    setPlaying(!preference.matches);
    const stop=()=>{if(preference.matches)setPlaying(false);};
    preference.addEventListener('change',stop);
    return ()=>preference.removeEventListener('change',stop);
  },[]);
  useEffect(()=>{
    if(!playing)return;
    const timer=window.setInterval(()=>{
      const element=slides.current;
      if(!element || document.hidden)return;
      const next=element.scrollLeft>element.clientWidth/2 ? 0 : element.clientWidth;
      element.scrollTo({left:next,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    },4000);
    return ()=>window.clearInterval(timer);
  },[playing]);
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
      <button type="button" aria-label={playing?'Pausar troca':'Retomar troca'} title={playing?'Pausar troca':'Retomar troca'} onClick={()=>setPlaying(value=>!value)} className="absolute left-1/2 top-0 z-10 flex size-8 -translate-x-1/2 items-center justify-center rounded-full bg-transparent text-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        {playing?<Pause className="size-3.5" aria-hidden="true"/>:<Play className="size-3.5" aria-hidden="true"/>}
      </button>
      <div ref={slides} aria-label="Imagens da colônia — deslize para o lado" role="region" tabIndex={0} onPointerDown={()=>setPlaying(false)} onKeyDown={()=>setPlaying(false)} className="colonia-slides flex overflow-x-auto">
        <div className="colonia-painel relative min-w-0 shrink-0 basis-full overflow-hidden">
          <div className="colonia-recorte"><img src={assetUrl(arte)} alt="Colônia de férias Super CT — Edição Heróis 2027, com nossos personagens" width={1024} height={1024} fetchPriority="high" className="colonia-arte w-full" /></div>
          <p className="absolute inset-x-3 bottom-[63px] mx-auto w-fit rounded-md border border-primary bg-background/95 px-2 py-0.5 text-center font-display text-[11px] leading-tight text-primary sm:text-sm">11 A 22 DE JANEIRO — 13:00 ÀS 17:00</p>
        </div>
        <div className="colonia-painel colonia-convite relative flex min-w-0 shrink-0 basis-full flex-col items-center justify-center gap-2 bg-background pb-16 pt-6 text-center">
          <img src={assetUrl(kael)} alt="Kael apontando para o convite" width={490} height={720} fetchPriority="low" className="colonia-personagem colonia-personagem-esquerda" />
          <img src={assetUrl(miah)} alt="Miah apontando para o convite" width={490} height={720} fetchPriority="low" className="colonia-personagem colonia-personagem-direita" />
          <div className="colonia-convite-texto relative z-1 flex flex-col gap-2">
            <span className="font-mono text-[9px] text-secondary sm:text-xs">11 A 22 DE JANEIRO · 13H ÀS 17H</span>
            <h2 className="font-display text-[19px] leading-tight sm:text-4xl">GARANTA A VAGA<br/>DA SUA <span className="text-primary">CRIANÇA!</span></h2>
            <p className="text-[10px] text-muted-foreground sm:text-sm">Brincadeiras, desafios e circuitos para ser SUPER!</p>
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-5">
        <Link to="/colonia" className="colonia-comprar pointer-events-auto flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-display text-primary-foreground"><Ticket className="size-5"/> COMPRAR INGRESSOS</Link>
      </div>
    </div>
  </section>;
}
