import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { coloniaParticipantesQuery } from '@/lib/coloniaPedido';
import { diaColonia } from '@/lib/colonia';

/** Lista do professor: crianças com vaga confirmada pelo ADM e os dias pagos de cada uma. */
export function ColoniaProfessor() {
  const [aberto, setAberto] = useState(false);
  const query = useQuery(coloniaParticipantesQuery);
  const lista = query.data ?? [];
  return (
    <section className="rounded-lg border border-border bg-card/40 p-4">
      <button type="button" className="flex w-full items-center justify-between gap-2 text-left font-display text-lg tracking-tight text-primary" aria-expanded={aberto} onClick={() => setAberto(v => !v)}>
        <span>COLÔNIA SUPER CT {query.isSuccess && <span className="text-sm text-muted-foreground">({lista.length})</span>}</span>
        <span aria-hidden="true">{aberto ? '−' : '+'}</span>
      </button>
      {aberto && (
        <div className="mt-4 space-y-3">
          {query.isPending ? <p className="text-sm text-muted-foreground">Carregando participantes…</p>
            : query.isError ? <button type="button" className="text-sm text-primary" onClick={() => void query.refetch()}>Não foi possível carregar. Tentar novamente</button>
            : lista.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma vaga confirmada ainda.</p>
            : lista.map(p => (
              <div key={`${p.nome_crianca}|${p.telefone}`} className="rounded-lg border border-border p-3">
                <h3 className="font-display">{p.nome_crianca}</h3>
                <p className="text-sm text-muted-foreground">{p.nome_responsavel} · {p.telefone}</p>
                <p className="mt-2 text-xs text-muted-foreground">{p.dias.length} dia(s) pago(s)</p>
                <ul className="mt-1 flex flex-wrap gap-1.5">
                  {p.dias.map(d => <li key={d} className="rounded-md border border-primary/50 px-2 py-0.5 font-mono text-xs text-primary">{diaColonia(d)}</li>)}
                </ul>
              </div>
            ))}
        </div>
      )}
    </section>
  );
}
