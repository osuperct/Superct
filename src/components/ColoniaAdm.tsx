import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { brlColonia, diaColonia } from '@/lib/colonia';
import { coloniaFinanceiroAdmQuery } from '@/lib/coloniaPedido';

const SITUACAO: Record<string, string> = {
  confirmado: 'Vaga confirmada',
  comprovante_enviado: 'Comprovante recebido — conferir',
  aguardando_pagamento: 'Aguardando pagamento',
};

export function ColoniaAdm() {
  const [aberto, setAberto] = useState(false), [page, setPage] = useState(0);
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
  const financeiro = useQuery({ ...coloniaFinanceiroAdmQuery, enabled: aberto });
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
                  {p.status !== 'confirmado' && <button disabled={confirmar.isPending} onClick={() => { if (window.confirm('O pagamento foi conferido e a vaga está disponível?')) confirmar.mutate(p.id); }} className="rounded-lg bg-primary px-3 py-2 text-xs text-primary-foreground">CONFIRMAR VAGA</button>}
                </div>
              </div>
            ))}
          <div className="flex justify-between">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)} className="text-sm text-primary disabled:opacity-50">Anterior</button>
            <button disabled={(query.data?.length ?? 0) < 25} onClick={() => setPage(p => p + 1)} className="text-sm text-primary disabled:opacity-50">Próxima</button>
          </div>
          <div className="mt-6 border-t border-border pt-4" data-testid="colonia-financeiro">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base text-primary">BALANÇO FINANCEIRO</h3>
              {financeiro.isSuccess && <span className="text-xs text-muted-foreground">{financeiro.data.participantes.length} participante(s)</span>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Somente vagas confirmadas entram no total arrecadado.</p>
            {financeiro.isPending ? <p className="mt-3 text-sm text-muted-foreground">Carregando balanço…</p>
              : financeiro.isError ? <button type="button" className="mt-3 text-sm text-primary" onClick={() => void financeiro.refetch()}>Não foi possível carregar o balanço. Tentar novamente</button>
              : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-2">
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
        </div>
      )}
    </section>
  );
}
