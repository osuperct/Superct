import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Pause, Play, Ticket } from 'lucide-react';
import type { ColoniaConfig } from '@/lib/colonia';
import { coloniaConfigQuery } from '@/lib/coloniaPedido';
import arte from '@/assets/colonia-ingressos-2027.png.asset.json';
import tituloArte from '@/assets/colonia-logo-texto-transparente.png.asset.json';
import kael from '@/assets/colonia-kael-body-gesto.webp.asset.json';
import miah from '@/assets/colonia-miah-body-gesto.webp.asset.json';
import kaelBraco from '@/assets/colonia-kael-arm-gesto.webp.asset.json';
import miahBraco from '@/assets/colonia-miah-arm-gesto.webp.asset.json';
import kaelMao from '@/assets/colonia-kael-hand-gesto.webp.asset.json';
import kaelDedo from '@/assets/colonia-kael-finger-gesto.webp.asset.json';
import miahMao from '@/assets/colonia-miah-hand-gesto.webp.asset.json';
import miahDedo from '@/assets/colonia-miah-finger-gesto.webp.asset.json';
import { assetUrl } from '@/lib/assetUrl';
import './BannerColonia.css';
export function BannerColonia() {
  const { data, isPending } = useQuery(coloniaConfigQuery);
  // Reserva o espaço enquanto carrega para a página não pular; some quando a colônia está desativada.
  if (isPending) return <div aria-hidden="true" className="colonia-reserva" />;
  if (!data?.ativo) return null;
  return <BannerColoniaAtivo config={data} />;
}
function BannerColoniaAtivo({ config }: { config: ColoniaConfig }) {
  const palavras=config.banner_titulo.trim().split(/\s+/);
  const destaque=palavras.pop() ?? '';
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
    <div data-animando={playing} className="colonia-banner relative overflow-hidden border-y border-primary/60 bg-card">
      <button type="button" aria-label={playing?'Pausar troca':'Retomar troca'} title={playing?'Pausar troca':'Retomar troca'} onClick={()=>setPlaying(value=>!value)} className="absolute bottom-3 right-2 z-10 flex size-8 items-center justify-center rounded-full bg-transparent text-foreground/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
        {playing?<Pause className="size-3.5" aria-hidden="true"/>:<Play className="size-3.5" aria-hidden="true"/>}
      </button>
      <div ref={slides} aria-label="Imagens da colônia — deslize para o lado" role="region" tabIndex={0} onPointerDown={()=>setPlaying(false)} onKeyDown={()=>setPlaying(false)} className="colonia-slides flex overflow-x-auto">
        <div className="colonia-painel relative min-w-0 shrink-0 basis-full overflow-hidden">
          <div className="colonia-recorte"><img src={assetUrl(arte)} alt="Colônia de férias Super CT — Edição Heróis 2027, com nossos personagens" width={1024} height={1024} fetchPriority="high" className="colonia-arte w-full" /></div>
          {config.banner_data&&<p className="absolute inset-x-3 bottom-[63px] mx-auto w-fit rounded-md border border-primary bg-background/95 px-2 py-0.5 text-center font-display text-[11px] leading-tight text-primary sm:text-sm">{config.banner_data}</p>}
        </div>
        <div className="colonia-painel colonia-convite relative flex min-w-0 shrink-0 basis-full flex-col items-center justify-center gap-2 bg-background pb-16 pt-2 text-center">
          <div role="img" aria-label="Kael sorrindo e fazendo joia com os dedos" className="colonia-personagem colonia-personagem-esquerda colonia-kael">
            <img src={assetUrl(kael)} alt="" width={490} height={720} fetchPriority="low" />
            <div className="colonia-braco">
              <img src={assetUrl(kaelBraco)} alt="" width={490} height={720} fetchPriority="low" />
              <div className="colonia-mao">
                <img src={assetUrl(kaelMao)} alt="" width={490} height={720} fetchPriority="low" />
                <img src={assetUrl(kaelDedo)} alt="" width={490} height={720} fetchPriority="low" className="colonia-dedos" />
              </div>
            </div>
          </div>
          <div role="img" aria-label="Miah sorrindo e fazendo mini coração com os dedos" className="colonia-personagem colonia-personagem-direita colonia-miah">
            <img src={assetUrl(miah)} alt="" width={490} height={720} fetchPriority="low" />
            <div className="colonia-braco">
              <img src={assetUrl(miahBraco)} alt="" width={490} height={720} fetchPriority="low" />
              <div className="colonia-mao">
                <img src={assetUrl(miahMao)} alt="" width={490} height={720} fetchPriority="low" />
                <img src={assetUrl(miahDedo)} alt="" width={490} height={720} fetchPriority="low" className="colonia-dedos" />
              </div>
            </div>
            <span aria-hidden="true" className="colonia-coracao">♥</span>
          </div>
          <div className="colonia-convite-texto relative z-1 flex flex-col items-center gap-1">
            <img src={assetUrl(tituloArte)} alt="Super CT — Colônia de férias — Edição Heróis 2027" width={535} height={362} fetchPriority="low" className="colonia-titulo-arte" />
            {config.banner_data&&<span className="font-mono text-[9px] text-secondary sm:text-xs">{config.banner_data}</span>}
            <h2 className="text-balance font-display text-[14px] leading-tight sm:text-2xl">{palavras.join(' ')} <span className="text-primary">{destaque}</span></h2>
            {config.banner_frase&&<p className="text-[9px] text-muted-foreground sm:text-xs">{config.banner_frase}</p>}
          </div>
        </div>
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-5">
        <Link to="/colonia" className="colonia-comprar pointer-events-auto flex items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-display text-primary-foreground"><Ticket className="size-5"/> COMPRAR INGRESSOS</Link>
      </div>
    </div>
  </section>;
}
