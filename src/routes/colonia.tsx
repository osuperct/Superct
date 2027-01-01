import { useRef, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { Calendar } from '@/components/ui/calendar';
import { supabase } from '@/integrations/supabase/client';
import { iniciarPedidoColonia, concluirPedidoColonia } from '@/lib/colonia.functions';
import { DIAS_COLONIA, PACOTES_COLONIA, LINKS_COLONIA, brlColonia, pedidoColoniaSchema, valorColonia } from '@/lib/colonia';
import arte from '@/assets/colonia-herois-2027.jpg.asset.json';
import { assetUrl } from '@/lib/assetUrl';
export const Route=createFileRoute('/colonia')({head:()=>({meta:[{title:'Ingressos da Colônia de Férias 2027 — Super CT'},{name:'description',content:'Escolha os dias de 11 a 22 de janeiro, das 13h às 17h, e solicite ingressos para a Colônia de Férias Super CT.'},{property:'og:title',content:'Colônia de Férias 2027 — Super CT'},{property:'og:description',content:'Avulso, cinco ou dez dias de aventuras. Escolha seus dias e envie o comprovante Pix.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Colonia});
const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function Colonia(){
  const [quantidade,setQuantidade]=useState<1|5|10>(1),[dias,setDias]=useState<Date[]>([]),[forma,setForma]=useState<'Pix'|'Cartão'>('Pix');
  const [nome,setNome]=useState(''),[crianca,setCrianca]=useState(''),[telefone,setTelefone]=useState(''),[file,setFile]=useState<File|null>(null),[resultado,setResultado]=useState<{id:string;link:string|null}|null>(null);
  const reserva=useRef<Awaited<ReturnType<typeof iniciarPedidoColonia>>|null>(null);
  const iniciar=useServerFn(iniciarPedidoColonia),concluir=useServerFn(concluirPedidoColonia);
  const mutation=useMutation({mutationFn:async()=>{
    if(forma==='Pix' && (!file || file.size>5*1024*1024))throw new Error('Anexe um comprovante de até 5 MB.');
    const parsed=pedidoColoniaSchema.safeParse({nome_responsavel:nome,nome_crianca:crianca,telefone,quantidade,dias:dias.map(iso),forma,...(file&&forma==='Pix'?{mime:file.type}:{})});
    if(!parsed.success)throw new Error(parsed.error.issues[0]?.message ?? 'Confira os dados.');
    const pedido=reserva.current ?? await iniciar({data:parsed.data});reserva.current=pedido;
    if(forma==='Pix' && file && pedido.caminho && pedido.uploadToken){
      const {error}=await supabase.storage.from('colonia-comprovantes').uploadToSignedUrl(pedido.caminho,pedido.uploadToken,file,{contentType:file.type});
      if(error && !/already exists|duplicate/i.test(error.message))throw new Error('Não foi possível enviar o comprovante. Tente novamente.');
      await concluir({data:{id:pedido.id,token:pedido.token}});
    }
    return {id:pedido.id,link:pedido.link};
  },onSuccess:r=>setResultado(r),onError:e=>toast.error(e instanceof Error?e.message:'Não foi possível enviar o pedido.')});
  const locked=mutation.isPending || reserva.current!==null;
  function pacote(q:1|5|10){setQuantidade(q);setDias(q===10?DIAS_COLONIA.map(d=>new Date(`${d}T12:00:00`)):[]);}
  return <div className="min-h-screen bg-background pl-16 text-foreground"><main className="mx-auto max-w-screen-md px-4 py-8 pb-28">
    <Link to="/" className="text-sm text-primary">← Início</Link>
    <h1 className="mt-5 font-display text-3xl text-primary">COLÔNIA DE FÉRIAS 2027</h1>
    <p className="mt-2 text-sm text-muted-foreground">Edição Heróis · 11 a 22 de janeiro · 13h às 17h</p>
    <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <img src={assetUrl(arte)} alt="Arte oficial da Colônia de Férias Super CT — Edição Heróis 2027" width={768} height={962} fetchPriority="high" className="w-full rounded-xl object-contain md:sticky md:top-6"/>
      {resultado?<section role="status" className="rounded-xl border border-primary bg-card p-5"><h2 className="font-display text-xl">{forma==='Pix'?'COMPROVANTE SALVO':'PEDIDO SALVO'}</h2><p className="mt-3 text-sm">O pedido está na área ADM. As vagas serão confirmadas pelo CT após conferir o pagamento.</p><p className="mt-3 text-xs text-muted-foreground">Pedido: {resultado.id}</p>{resultado.link?<a href={resultado.link} target="_blank" rel="noopener noreferrer" className="mt-5 block rounded-lg bg-primary p-3 text-center font-display text-primary-foreground">PAGAR NO CARTÃO</a>:<p className="mt-4 text-sm text-muted-foreground">O envio automático ao WhatsApp ainda não está conectado. Seu comprovante permanece salvo para conferência.</p>}<button className="mt-5 text-primary underline" onClick={()=>{reserva.current=null;setResultado(null);setFile(null);}}>Fazer outro pedido</button></section>:<form className="space-y-5" onSubmit={e=>{e.preventDefault();mutation.mutate();}}>
        <fieldset disabled={locked} className="space-y-5 disabled:opacity-60">
          <legend className="mb-3 font-display text-xl">1. ESCOLHA OS INGRESSOS</legend>
          <div className="grid gap-2">{PACOTES_COLONIA.map(p=><button key={p.quantidade} type="button" aria-pressed={quantidade===p.quantidade} onClick={()=>pacote(p.quantidade)} className={`rounded-lg border p-3 text-left ${quantidade===p.quantidade?'border-primary bg-primary/10':'border-border bg-card'}`}><span className="font-display">{p.titulo} — {brlColonia(p.valor)}</span><span className="block text-xs text-muted-foreground">{p.desconto?`Economize ${brlColonia(p.desconto)} em relação ao avulso`:'Escolha um dia de aventura'}</span></button>)}</div>
          <h2 className="font-display text-xl">2. SELECIONE OS DIAS</h2>
          <p className="text-sm text-muted-foreground">{quantidade===5?'Escolha cinco dias ou uma semana completa.':quantidade===10?'Os dez dias da colônia estão selecionados.':'Escolha um dia no calendário.'}</p>
          {quantidade===5&&<div className="grid gap-2"><button type="button" className="rounded-lg border border-primary p-2 text-sm text-primary" onClick={()=>setDias(DIAS_COLONIA.slice(0,5).map(d=>new Date(`${d}T12:00:00`)))}>Semana de 11 a 15 de janeiro</button><button type="button" className="rounded-lg border border-primary p-2 text-sm text-primary" onClick={()=>setDias(DIAS_COLONIA.slice(5).map(d=>new Date(`${d}T12:00:00`)))}>Semana de 18 a 22 de janeiro</button></div>}
          <div className="flex justify-center overflow-x-auto rounded-xl border border-border bg-card pointer-events-auto"><Calendar locale={ptBR} mode="multiple" month={new Date(2027,0,1)} hideNavigation selected={dias} max={quantidade} onSelect={d=>setDias(d??[])} disabled={d=>!DIAS_COLONIA.includes(iso(d)) || quantidade===10} showOutsideDays={false} className="pointer-events-auto"/></div>
          <p className="text-sm" aria-live="polite">{dias.length} de {quantidade} dia(s) selecionado(s): {dias.map(d=>`${d.getDate()}/01`).join(', ') || 'nenhum'}</p>
          <h2 className="font-display text-xl">3. DADOS DO PEDIDO</h2>
          <label className="block text-sm">Nome do responsável<input required minLength={2} maxLength={100} value={nome} onChange={e=>setNome(e.target.value)} className="mt-1 w-full rounded-lg border border-input bg-background p-3"/></label>
          <label className="block text-sm">Nome da criança<input required minLength={2} maxLength={100} value={crianca} onChange={e=>setCrianca(e.target.value)} className="mt-1 w-full rounded-lg border border-input bg-background p-3"/></label>
          <label className="block text-sm">Telefone com DDD<input required type="tel" maxLength={20} value={telefone} onChange={e=>setTelefone(e.target.value)} className="mt-1 w-full rounded-lg border border-input bg-background p-3"/></label>
          <h2 className="font-display text-xl">4. PAGAMENTO</h2>
          <div className="flex gap-3"><label><input type="radio" name="forma" checked={forma==='Pix'} onChange={()=>setForma('Pix')}/> Pix</label><label><input type="radio" name="forma" checked={forma==='Cartão'} onChange={()=>setForma('Cartão')}/> Cartão</label></div>
          {forma==='Pix'?<div className="rounded-lg border border-primary/40 p-4"><p className="font-display">PIX: 35988223596</p><button type="button" onClick={()=>{void navigator.clipboard.writeText('35988223596').then(()=>toast.success('Pix copiado.')).catch(()=>toast.error('Copie o número exibido acima.'));}} className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground">COPIAR PIX</button><p className="my-3 text-xs text-muted-foreground">Após pagar, anexe o comprovante e salve abaixo. O envio não confirma automaticamente a vaga.</p><label className="block text-sm">Comprovante Pix<input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required onChange={e=>setFile(e.target.files?.[0]??null)} className="mt-2 block w-full text-xs"/></label><p className="mt-2 text-xs text-muted-foreground">Imagem ou PDF, até 5 MB. Acesso exclusivo da equipe ADM.</p></div>:<div className="rounded-lg border border-border p-4 text-sm"><p>Até 12x no cartão, com juros repassados ao comprador. Confira o total e as parcelas na InfinitePay.</p>{!LINKS_COLONIA[quantidade]&&<p className="mt-2 text-primary">O link de cartão deste pacote ainda não foi disponibilizado. Você pode escolher Pix.</p>}</div>}
        </fieldset>
        <p className="font-display text-xl">TOTAL: {brlColonia(valorColonia(quantidade))}</p>
        <button disabled={mutation.isPending || dias.length!==quantidade || (forma==='Cartão'&&!LINKS_COLONIA[quantidade])} className="w-full rounded-lg bg-primary p-3 font-display text-primary-foreground disabled:opacity-50" type="submit">{mutation.isPending?'SALVANDO…':forma==='Pix'?'SALVAR PEDIDO E COMPROVANTE':'SALVAR E CONTINUAR NO CARTÃO'}</button>
        <p className="text-xs text-muted-foreground">Levar lanchinho. Rua Geraldo Marcolini, 1609. Seus dados serão usados pelo CT para conferir o pagamento e confirmar os dias.</p>
      </form>}
    </div>
  </main></div>;
}
