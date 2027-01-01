import type { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import type { pedidoColoniaSchema } from './colonia';

export type ReservaColonia = { id: string; token: string; caminho: string | null };
const MENSAGENS = ['Preencha', 'Selecione', 'Anexe', 'Pacote', 'Forma de pagamento', 'Não foi possível validar', 'Este pedido', 'O comprovante'];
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
