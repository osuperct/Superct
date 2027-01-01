import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import { promocaoAtiva, type ColoniaConfig } from '@/lib/colonia';
import { coloniaConfigQuery, salvarColoniaConfig } from '@/lib/coloniaPedido';

type ChaveTexto = { [K in keyof ColoniaConfig]: ColoniaConfig[K] extends string ? K : never }[keyof ColoniaConfig];
type ChaveValor = { [K in keyof ColoniaConfig]: ColoniaConfig[K] extends number ? K : never }[keyof ColoniaConfig];
const PACOTES = [{ q: 1, nome: 'Avulso' }, { q: 5, nome: '5 ingressos' }, { q: 10, nome: '10 ingressos' }] as const;
const TEXTOS: { chave: ChaveTexto; rotulo: string; max: number }[] = [
  { chave: 'banner_data', rotulo: 'Data e horário no banner', max: 80 },
  { chave: 'banner_titulo', rotulo: 'Título da segunda imagem do banner', max: 80 },
  { chave: 'banner_frase', rotulo: 'Frase abaixo do título', max: 160 },
  { chave: 'compra_titulo', rotulo: 'Título da tela de compra', max: 80 },
  { chave: 'compra_subtitulo', rotulo: 'Texto abaixo do título da compra', max: 160 },
  { chave: 'compra_aviso', rotulo: 'Aviso no fim da tela de compra', max: 300 },
];
const campo = 'mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm';

export function ColoniaConfigAdm() {
  const qc = useQueryClient();
  const query = useQuery(coloniaConfigQuery);
  const [form, setForm] = useState<ColoniaConfig | null>(null);
  useEffect(() => { if (query.data) setForm(query.data); }, [query.data]);
  const salvar = useMutation({
    mutationFn: async (c: ColoniaConfig) => {
      const links: ChaveTexto[] = ['link_promo_1', 'link_promo_5', 'link_promo_10', 'link_normal_1', 'link_normal_5', 'link_normal_10'];
      const limpo = { ...c };
      for (const l of links) {
        limpo[l] = c[l].trim();
        if (limpo[l] && !limpo[l].startsWith('https://')) throw new Error('Os links de cartão precisam começar com https://');
      }
      for (const p of PACOTES) for (const fase of ['promo', 'normal'] as const) {
        const v = c[`${fase}_${p.q}`];
        if (!Number.isInteger(v) || v <= 0) throw new Error('Preencha todos os valores em reais, sem centavos.');
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(c.promo_ate)) throw new Error('Escolha o último dia da promoção.');
      if (!c.banner_titulo.trim() || !c.compra_titulo.trim()) throw new Error('Os títulos não podem ficar vazios.');
      await salvarColoniaConfig(limpo);
    },
    onSuccess: () => { void qc.invalidateQueries({ queryKey: coloniaConfigQuery.queryKey }); toast.success('Colônia atualizada.'); },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Não foi possível salvar.'),
  });
  const texto = (chave: ChaveTexto, valor: string) => setForm((f) => (f ? { ...f, [chave]: valor } : f));
  const valor = (chave: ChaveValor, v: string) => setForm((f) => (f ? { ...f, [chave]: Number(v.replace(/\D/g, '')) } : f));

  return (
    <div className="mt-4 rounded-md border border-border bg-background/40 p-3">
      <p className="flex items-center gap-2 font-display text-sm tracking-tight"><Ticket className="size-4 text-primary" /> COLÔNIA DE FÉRIAS — BANNER E INGRESSOS</p>
      {query.isPending || !form ? (
        query.isError ? <button type="button" className="mt-2 text-sm text-primary underline" onClick={() => void query.refetch()}>Não foi possível carregar. Tentar novamente</button> : <p className="mt-2 text-sm text-muted-foreground">Carregando…</p>
      ) : (
        <form className="mt-3 space-y-4" onSubmit={(e) => { e.preventDefault(); salvar.mutate(form); }}>
          <label className="flex items-center justify-between gap-3 rounded-md border border-border p-3 text-sm">
            <span><span className="font-display">{form.ativo ? 'COLÔNIA ATIVADA' : 'COLÔNIA DESATIVADA'}</span><span className="block text-xs text-muted-foreground">Desativada, o banner some da página inicial, do login e da área do responsável, e a compra fica fechada. Tudo o que está aqui fica guardado para quando você ativar de novo.</span></span>
            <Switch checked={form.ativo} onCheckedChange={(v) => setForm({ ...form, ativo: v })} aria-label="Colônia ativada" />
          </label>
          <div>
            <label className="block text-sm">Último dia dos valores promocionais
              <input type="date" required value={form.promo_ate} onChange={(e) => texto('promo_ate', e.target.value)} className={campo} />
            </label>
            <p className="mt-1 text-xs text-muted-foreground">{promocaoAtiva(form) ? 'Hoje valem os valores promocionais. No dia seguinte a essa data, o site troca sozinho para os valores novos.' : 'A promoção já terminou: hoje valem os valores após a promoção.'}</p>
          </div>
          {(['promo', 'normal'] as const).map((fase) => (
            <fieldset key={fase} className="rounded-md border border-border p-3">
              <legend className="px-1 font-display text-xs text-primary">{fase === 'promo' ? 'VALORES PROMOCIONAIS' : 'VALORES APÓS A PROMOÇÃO'}</legend>
              <div className="space-y-3">
                {PACOTES.map((p) => (
                  <div key={p.q} className="grid grid-cols-[minmax(0,7rem)_minmax(0,1fr)] gap-2">
                    <label className="block text-xs">{p.nome} (R$)
                      <input inputMode="numeric" required value={form[`${fase}_${p.q}`] || ''} onChange={(e) => valor(`${fase}_${p.q}`, e.target.value)} className={campo} />
                    </label>
                    <label className="block text-xs">Link do cartão
                      <input type="url" placeholder="https://checkout.infinitepay.io/..." maxLength={300} value={form[`link_${fase}_${p.q}`]} onChange={(e) => texto(`link_${fase}_${p.q}`, e.target.value)} className={campo} />
                    </label>
                  </div>
                ))}
              </div>
            </fieldset>
          ))}
          {TEXTOS.map((t) => (
            <label key={t.chave} className="block text-sm">{t.rotulo}
              <input maxLength={t.max} value={form[t.chave]} onChange={(e) => texto(t.chave, e.target.value)} className={campo} />
            </label>
          ))}
          <button type="submit" disabled={salvar.isPending} className="w-full rounded-md bg-primary px-4 py-3 font-display text-sm text-primary-foreground disabled:opacity-50">{salvar.isPending ? 'SALVANDO…' : 'SALVAR COLÔNIA'}</button>
        </form>
      )}
    </div>
  );
}
