import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, Wallet, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { brlColonia, diaColonia, linkWhatsAppColonia } from '@/lib/colonia';
import { coloniaFinanceiroAdmQuery } from '@/lib/coloniaPedido';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

function WhatsAppIcon() {
  return (
    <svg className="size-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.52 3.48A11.91 11.91 0 0 0 12.04 0C5.44 0 .07 5.37.07 11.97c0 2.11.55 4.17 1.6 5.99L0 24l6.2-1.63a11.96 11.96 0 0 0 5.83 1.49h.01C18.64 23.86 24 18.49 24 11.89c0-3.19-1.24-6.18-3.48-8.41ZM12.04 21.84h-.01a9.9 9.9 0 0 1-5.05-1.38l-.36-.21-3.68.97.98-3.59-.24-.37a9.88 9.88 0 0 1-1.52-5.29c0-5.49 4.46-9.95 9.95-9.95a9.88 9.88 0 0 1 7.04 2.92 9.89 9.89 0 0 1 2.91 7.04c0 5.49-4.46 9.86-10.02 9.86Zm5.46-7.45c-.3-.15-1.77-.87-2.04-.97-.28-.1-.48-.15-.68.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.18-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.38-.03-.53-.07-.15-.67-1.62-.92-2.22-.24-.58-.48-.5-.67-.51h-.58c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.49s1.07 2.89 1.22 3.09c.15.2 2.11 3.22 5.11 4.52.71.31 1.27.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.77-.73 2.02-1.44.25-.7.25-1.3.18-1.43-.08-.12-.28-.2-.58-.35Z" />
    </svg>
  );
}

const SITUACAO: Record<string, string> = {
  confirmado: 'Vaga confirmada',
  comprovante_enviado: 'Comprovante recebido — conferir',
  aguardando_pagamento: 'Aguardando pagamento',
};

export function ColoniaAdm() {
  const [aberto, setAberto] = useState(false), [page, setPage] = useState(0);
  const [financeiroAberto, setFinanceiroAberto] = useState(false);
  const qc = useQueryClient();
  // Pedidos ainda sem vaga confirmada: alimenta o número piscando, mesmo com a seção fechada.
  const novos = useQuery({
    queryKey: ['colonia-pedidos', 'novos'], refetchInterval: 60_000,
    queryFn: async () => {
      const { count, error } = await supabase.from('colonia_pedidos').select('id', { count: 'exact', head: true }).neq('status', 'confirmado');
      if (error) throw error;
      return count ?? 0;
    },
  });
  const query = useQuery({
    queryKey: ['colonia-pedidos', 'lista', page], enabled: aberto,
    queryFn: async () => {
      const { data, error } = await supabase.from('colonia_pedidos')
        .select('id,nome_responsavel,nome_crianca,telefone,dias,quantidade,valor,forma,status,comprovante,created_at')
        .order('created_at', { ascending: false }).order('id').range(page * 25, page * 25 + 24);
      if (error) throw error;
      return data;
    },
  });
  const financeiro = useQuery({ ...coloniaFinanceiroAdmQuery, enabled: financeiroAberto });
  const confirmar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('colonia_pedidos').update({ status: 'confirmado' }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['colonia-pedidos'] });
      void qc.invalidateQueries({ queryKey: ['colonia-participantes'] });
      void qc.invalidateQueries({ queryKey: ['colonia-financeiro-adm'] });
      toast.success('Vaga confirmada. A criança já aparece na lista do professor.');
    },
    onError: () => toast.error('Não foi possível confirmar.'),
  });
  const excluir = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from('colonia_pedidos').delete().eq('id', id).select('id');
      if (error || !data?.length) throw new Error('Não foi possível excluir.');
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['colonia-pedidos'] });
      void qc.invalidateQueries({ queryKey: ['colonia-participantes'] });
      void qc.invalidateQueries({ queryKey: ['colonia-financeiro-adm'] });
      toast.success('Pedido excluído.');
    },
    onError: () => toast.error('Não foi possível excluir o pedido.'),
  });
  async function ver(caminho: string) {
    const { data, error } = await supabase.storage.from('colonia-comprovantes').createSignedUrl(caminho, 120);
    if (error || !data) { toast.error('Não foi possível abrir o comprovante.'); return; }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }
  const qtd = novos.data ?? 0;
  return (
    <section id="colonia" className={`scroll-mt-4 rounded-lg border bg-card/40 p-4 ${qtd > 0 ? 'border-primary/60' : 'border-border'}`}>
      <button className="flex w-full items-center justify-between gap-2 text-left font-display text-lg text-primary" aria-expanded={aberto} onClick={() => setAberto(v => !v)}>
        <span className="flex items-center gap-2">
          COLÔNIA SUPER
          {qtd > 0 && (
            <span data-testid="colonia-novos" aria-label={`${qtd} pedido(s) aguardando confirmação`} className="animate-pulse rounded-full bg-primary px-2 py-0.5 font-mono text-xs text-primary-foreground motion-reduce:animate-none">
              {qtd}
            </span>
          )}
        </span>
        <span aria-hidden="true">{aberto ? '−' : '+'}</span>
      </button>
      {!aberto && <p className="mt-1 text-xs text-muted-foreground">{qtd > 0 ? `${qtd} pedido(s) de vaga aguardando confirmação.` : 'Pedidos de vaga da colônia de férias.'}</p>}
      {aberto && (
        <div className="mt-4 space-y-3">
          {query.isPending ? <p>Carregando pedidos…</p>
            : query.isError ? <button onClick={() => void query.refetch()}>Não foi possível carregar. Tentar novamente</button>
            : query.data.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum pedido nesta página.</p>
            : query.data.map(p => (
              <div key={p.id} className={`rounded-lg border p-3 ${p.status === 'confirmado' ? 'border-border' : 'border-primary/60'}`}>
                <h3 className="font-display">{p.nome_crianca} · {p.quantidade} ingresso(s)</h3>
                <p className="text-sm text-muted-foreground">{p.nome_responsavel} · {p.telefone}</p>
                <p className="mt-2 text-sm">Dias: {p.dias.map(diaColonia).join(', ')}</p>
                <p className="text-sm">{brlColonia(p.valor)} · {p.forma} · {SITUACAO[p.status] ?? p.status}</p>
                <p className="text-xs text-muted-foreground">Pedido em {new Date(p.created_at).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {p.comprovante && p.status !== 'aguardando_pagamento' && <button onClick={() => void ver(p.comprovante!)} className="rounded-lg border border-primary px-3 py-2 text-xs text-primary">VER COMPROVANTE</button>}
                  {p.telefone && (
                    <a
                      href={linkWhatsAppColonia(p.telefone, p.nome_responsavel, p.nome_crianca, p.dias)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Falar com ${p.nome_responsavel} no WhatsApp sobre a vaga de ${p.nome_crianca}`}
                      title="Falar com o responsável no WhatsApp"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-whatsapp/40 px-3 py-2 text-xs text-whatsapp hover:bg-whatsapp/10"
                    >
                      <WhatsAppIcon /> WHATSAPP
                    </a>
                  )}
                  {p.status !== 'confirmado' && <button disabled={confirmar.isPending || excluir.isPending} onClick={() => { if (window.confirm('O pagamento foi conferido e a vaga está disponível?')) confirmar.mutate(p.id); }} className="rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground">CONFIRMAR VAGA</button>}
                  <button
                    type="button"
                    disabled={excluir.isPending || confirmar.isPending}
                    aria-label={`Excluir pedido de ${p.nome_crianca}`}
                    onClick={() => { if (window.confirm(`Excluir o pedido de ${p.nome_crianca}? Essa ação não pode ser desfeita.`)) excluir.mutate(p.id); }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-destructive/60 px-3 py-2 text-xs text-destructive hover:bg-destructive/10"
                  >
                    <Trash2 className="size-3.5" /> {excluir.isPending ? 'EXCLUINDO…' : 'EXCLUIR'}
                  </button>
                </div>
              </div>
            ))}
          <div className="flex justify-between">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="text-sm text-primary disabled:opacity-50">Anterior</button>
            <button disabled={(query.data?.length ?? 0) < 25} onClick={() => setPage(p => p + 1)} className="text-sm text-primary disabled:opacity-50">Próxima</button>
          </div>
          <Dialog open={financeiroAberto} onOpenChange={setFinanceiroAberto}>
            <DialogTrigger asChild>
              <button type="button" className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-primary/50 px-4 py-3 font-display text-sm text-primary hover:bg-primary/10">
                <Wallet className="size-4" /> BALANÇO FINANCEIRO
              </button>
            </DialogTrigger>
            <DialogContent
              showCloseButton={false}
              data-testid="colonia-financeiro"
              className="z-[70] flex max-h-[85dvh] w-[calc(100%-2rem)] max-w-2xl flex-col gap-0 overflow-hidden rounded-lg border-primary/50 bg-background p-0"
            >
              <DialogHeader className="border-b border-border p-4 pr-12 text-left">
                <DialogTitle className="flex items-center gap-2 font-display text-lg text-primary"><Wallet className="size-5" /> BALANÇO FINANCEIRO</DialogTitle>
                <DialogDescription className="text-xs">Somente vagas confirmadas entram no total arrecadado.</DialogDescription>
                {financeiro.isSuccess && <p className="text-xs text-muted-foreground">{financeiro.data.participantes.length} participante(s)</p>}
              </DialogHeader>
              <DialogClose asChild>
                <button type="button" aria-label="Fechar balanço financeiro" className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                  <X className="size-4" />
                </button>
              </DialogClose>
              <div className="overflow-y-auto p-4">
                {financeiro.isPending ? <p className="text-sm text-muted-foreground">Carregando balanço…</p>
                  : financeiro.isError ? <button type="button" className="text-sm text-primary" onClick={() => void financeiro.refetch()}>Não foi possível carregar o balanço. Tentar novamente</button>
                  : (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="rounded-lg border border-primary/40 bg-primary/5 p-3">
                          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Total arrecadado</p>
                          <p data-testid="colonia-total" className="mt-1 font-display text-xl text-primary">{brlColonia(financeiro.data.total)}</p>
                        </div>
                        <div className="rounded-lg border border-border p-3">
                          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Pedidos confirmados</p>
                          <p className="mt-1 font-display text-xl">{financeiro.data.pedidos}</p>
                        </div>
                      </div>
                      {financeiro.data.participantes.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Nenhuma vaga confirmada ainda.</p>
                        : (
                          <div className="mt-3 space-y-2" data-testid="colonia-financeiro-lista">
                            {financeiro.data.participantes.map(p => (
                              <article key={`${p.nome_crianca}|${p.telefone}`} className="rounded-lg border border-border p-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h4 className="font-display">{p.nome_crianca}</h4>
                                    <p className="text-sm text-muted-foreground">{p.nome_responsavel} · {p.telefone}</p>
                                  </div>
                                  <div className="shrink-0 text-right">
                                    <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">Valor pago</p>
                                    <p className="font-display text-primary">{brlColonia(p.valor)}</p>
                                  </div>
                                </div>
                                <p className="mt-2 text-xs text-muted-foreground">{p.dias.length} dia(s) pago(s) · {p.pedidos} pedido(s)</p>
                                <ul className="mt-1 flex flex-wrap gap-1.5">
                                  {p.dias.map(d => <li key={d} className="rounded-md border border-primary/50 px-2 py-0.5 font-mono text-xs text-primary">{diaColonia(d)}</li>)}
                                </ul>
                              </article>
                            ))}
                          </div>
                        )}
                    </>
                  )}
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </section>
  );
}
