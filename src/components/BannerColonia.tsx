import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Pause, Play, Ticket } from 'lucide-react';
import arte from '@/assets/colonia-ingressos-2027.png.asset.json';
import { assetUrl } from '@/lib/assetUrl';
import './BannerColonia.css';
export function BannerColonia() {
  const [slide,setSlide]=useState(0),[playing,setPlaying]=useState(false);
  const touch=useRef<number | null>(null);
  useEffect(()=>{setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);},[]);
  useEffect(()=>{ if(!playing) return; const t=setInterval(()=>setSlide(i=>1-i),6000);return ()=>clearInterval(t);},[playing]);
  function trocar() {setPlaying(false);setSlide(i=>1-i);}
  return <section aria-label="Colônia de férias 2027" className="px-4 pb-10">
    <div className={`colonia-banner relative overflow-hidden rounded-2xl border border-primary/60 bg-card ${playing ? 'colonia-movimento' : ''}`} onTouchStart={e=>{touch.current=e.touches[0]?.clientX ?? null;}} onTouchEnd={e=>{const x=e.changedTouches[0]?.clientX;if(x!==undefined && touch.current!==null && Math.abs(x-touch.current)>50)trocar();touch.current=null;}}>
      <div className="grid transition-transform duration-700" style={{gridTemplateColumns:'100% 100%',transform:`translateX(-${slide*100}%)`}}>
        <div className="relative min-w-0" aria-hidden={slide!==0}>
          <img src={assetUrl(arte)} alt="Colônia de férias Super CT — Edição Heróis 2027, com nossos personagens" width={1024} height={1024} loading="lazy" className="colonia-arte aspect-square w-full object-contain" />
        </div>
        <div aria-hidden={slide!==1} className="relative flex aspect-square min-w-0 flex-col items-center justify-center gap-4 bg-background p-6 text-center sm:p-12">
          <Ticket className="size-10 text-primary" />
          <span className="font-mono text-xs text-secondary">11 A 22 DE JANEIRO · 13H ÀS 17H</span>
          <h2 className="font-display text-3xl leading-tight sm:text-5xl">GARANTA A VAGA<br/>DA SUA <span className="text-primary">CRIANÇA!</span></h2>
          <p className="text-sm text-muted-foreground">Uma aventura com brincadeiras, desafios e circuitos. Escolha os dias e venha ser SUPER!</p>
          <Link to="/colonia" tabIndex={slide===1?0:-1} className="rounded-lg bg-primary px-6 py-3 font-display text-primary-foreground">COMPRAR INGRESSOS</Link>
          <p className="text-xs text-muted-foreground">Avulso R$60 · 5 dias R$250 · 10 dias R$400 no Pix</p>
        </div>
      </div>
      <div className="absolute inset-x-0 bottom-2 flex items-center justify-center gap-3">
        <button type="button" aria-label="Imagem anterior da colônia" onClick={trocar} className="rounded-full bg-background/90 p-2 text-primary"><ChevronLeft className="size-4"/></button>
        <button type="button" aria-label={playing?'Pausar banner da colônia':'Reproduzir banner da colônia'} onClick={()=>setPlaying(p=>!p)} className="rounded-full bg-background/90 p-2 text-primary">{playing?<Pause className="size-4"/>:<Play className="size-4"/>}</button>
        <button type="button" aria-label="Próxima imagem da colônia" onClick={trocar} className="rounded-full bg-background/90 p-2 text-primary"><ChevronRight className="size-4"/></button>
      </div>
    </div>
    <Link to="/colonia" className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-primary py-3 font-display text-primary"><Ticket className="size-5"/> ESCOLHER DIAS E INGRESSOS</Link>
  </section>;
}
