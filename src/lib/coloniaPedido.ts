import type { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import { queryOptions } from '@tanstack/react-query';
import { financeiroColoniaSchema, participantesColonia, type ColoniaConfig, type FinanceiroColonia, type pedidoColoniaSchema } from './colonia';

export type ReservaColonia = { id: string; token: string; caminho: string | null };
const MENSAGENS = ['Preencha', 'Selecione', 'Anexe', 'Pacote', 'Forma de pagamento', 'Não foi possível validar', 'Este pedido', 'O comprovante', 'A colônia'];
const mensagem = (texto: string, padrao: string) => (MENSAGENS.some(m => texto.startsWith(m)) ? texto : padrao);

// Chamado direto do navegador: o banco valida dias, telefone e define o valor.
export async function criarPedidoColonia(p: z.infer<typeof pedidoColoniaSchema>): Promise<ReservaColonia> {
  const { data, error } = await supabase.rpc('colonia_criar_pedido', {
    _nome_responsavel: p.nome_responsavel, _nome_crianca: p.nome_crianca, _telefone: p.telefone,
    _quantidade: p.quantidade, _dias: p.dias, _forma: p.forma, ...(p.mime ? { _mime: p.mime } : {}),
  });
  if (error) throw new Error(mensagem(error.message, 'Não foi possível salvar o pedido. Tente novamente.'));
  const r = data as { id?: unknown; token?: unknown; caminho?: unknown } | null;
  if (!r || typeof r.id !== 'string' || typeof r.token !== 'string') throw new Error('Não foi possível salvar o pedido. Tente novamente.');
  return { id: r.id, token: r.token, caminho: typeof r.caminho === 'string' ? r.caminho : null };
}

export async function concluirPedidoColonia(id: string, token: string) {
  const { error } = await supabase.rpc('colonia_concluir_pedido', { _id: id, _token: token });
  if (error) throw new Error(mensagem(error.message, 'Não foi possível concluir o envio. Tente novamente.'));
}

const COLUNAS = 'ativo,promo_ate,promo_1,promo_5,promo_10,normal_1,normal_5,normal_10,link_promo_1,link_promo_5,link_promo_10,link_normal_1,link_normal_5,link_normal_10,banner_data,banner_titulo,banner_frase,compra_titulo,compra_subtitulo,compra_aviso';
// Leitura pública: banner, tela de compra e área APP usam a mesma consulta.
export const coloniaConfigQuery = queryOptions({
  queryKey: ['colonia-config'], staleTime: 60_000,
  queryFn: async (): Promise<ColoniaConfig> => {
    const { data, error } = await supabase.from('colonia_config').select(COLUNAS).eq('id', 1).single();
    if (error) throw error;
    return data;
  },
});

export async function salvarColoniaConfig(c: ColoniaConfig) {
  const { data, error } = await supabase.from('colonia_config').update(c).eq('id', 1).select('id');
  if (error || !data?.length) throw new Error('Não foi possível salvar. Confira os valores e os links.');
}

// Só devolve pedidos com vaga confirmada, e apenas para professor ou ADM (conferido no banco).
export const coloniaParticipantesQuery = queryOptions({
  queryKey: ['colonia-participantes'], refetchInterval: 60_000,
  queryFn: async () => {
    const { data, error } = await supabase.rpc('colonia_participantes');
    if (error) throw error;
    return participantesColonia(data ?? []);
  },
});

// Balanço separado: a função no banco exige ADM e soma apenas vagas confirmadas.
export const coloniaFinanceiroAdmQuery = queryOptions({
  queryKey: ['colonia-financeiro-adm'], refetchInterval: 60_000,
  queryFn: async (): Promise<FinanceiroColonia> => {
    const { data, error } = await supabase.rpc('colonia_financeiro_adm');
    if (error) throw error;
    return financeiroColoniaSchema.parse(data);
  },
});
