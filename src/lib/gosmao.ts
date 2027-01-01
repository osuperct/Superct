import { z } from 'zod';
import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

const inicioSchema = z.object({ type: z.literal('gosmao:inicio'), run: z.string().uuid() });
const resultadoSchema = z.object({
  type: z.literal('gosmao:resultado'), run: z.string().uuid(),
  segundos: z.number().int().min(0).max(600), vidas: z.number().int().min(0).max(3),
  danos: z.number().int().min(0).max(100), venceu: z.boolean(),
});
const mensagemSchema = z.discriminatedUnion('type', [inicioSchema, resultadoSchema]);

export function mensagemGosmao(data: unknown, origin: string, esperado: string, mesmaJanela: boolean) {
  if (origin !== esperado || !mesmaJanela) return null;
  const parsed = mensagemSchema.safeParse(data);
  return parsed.success ? parsed.data : null;
}

export function podeVerRankingGosmao(conta: { userId: string | null; alunos: readonly { id: string }[] } | undefined) {
  return !!conta?.userId && conta.alunos.length > 0;
}

export const contaGosmaoQuery = queryOptions({
  queryKey: ['gosmao-conta'],
  queryFn: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return { userId: null, alunos: [], aprovado: false };
    const [alunos, perfil] = await Promise.all([
      supabase.from('alunos').select('id,nome').eq('user_id', session.user.id).order('created_at'),
      supabase.from('perfis').select('aprovado,bloqueado_em').eq('id', session.user.id).maybeSingle(),
    ]);
    if (alunos.error || perfil.error) throw new Error('Não foi possível consultar sua conta.');
    return { userId: session.user.id, alunos: alunos.data ?? [], aprovado: !!perfil.data?.aprovado && !perfil.data.bloqueado_em };
  },
  staleTime: 0,
});

export const rankingGosmaoQuery = queryOptions({
  queryKey: ['gosmao-ranking'],
  queryFn: async () => {
    const { data, error } = await supabase.rpc('gosmao_ranking');
    if (error) throw new Error('Não foi possível carregar o ranking.');
    return data ?? [];
  },
});

export async function iniciarGosmao(aluno: string) {
  const { data, error } = await supabase.rpc('gosmao_iniciar', { p_aluno: aluno });
  if (error || !data) throw new Error('Não foi possível iniciar a partida no ranking.');
  return data;
}

export async function finalizarGosmao(partida: string, resultado: z.infer<typeof resultadoSchema>) {
  const { data, error } = await supabase.rpc('gosmao_finalizar', {
    p_partida: partida, p_segundos: resultado.segundos, p_vidas: resultado.vidas,
    p_danos: resultado.danos, p_venceu: resultado.venceu,
  });
  if (error) throw new Error('Não foi possível registrar o resultado.');
  return data;
}