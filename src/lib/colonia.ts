import { z } from "zod";
export const DIAS_COLONIA = [11,12,13,14,15,18,19,20,21,22].map(d => `2027-01-${d}`);
export const QUANTIDADES_COLONIA = [1, 5, 10] as const;
export type QuantidadeColonia = (typeof QUANTIDADES_COLONIA)[number];
// Configuração editável na área APP; os valores abaixo são os iniciais definidos por Victor.
export type ColoniaConfig = {
  ativo: boolean; promo_ate: string;
  promo_1: number; promo_5: number; promo_10: number;
  normal_1: number; normal_5: number; normal_10: number;
  link_promo_1: string; link_promo_5: string; link_promo_10: string;
  link_normal_1: string; link_normal_5: string; link_normal_10: string;
  banner_data: string; banner_titulo: string; banner_frase: string;
  compra_titulo: string; compra_subtitulo: string; compra_aviso: string;
};
export const COLONIA_PADRAO: ColoniaConfig = {
  ativo: true, promo_ate: '2027-01-04',
  promo_1: 60, promo_5: 250, promo_10: 400,
  normal_1: 70, normal_5: 300, normal_10: 500,
  link_promo_1: 'https://checkout.infinitepay.io/super_ct/gKKzZ6a3fu', link_promo_5: 'https://checkout.infinitepay.io/super_ct/5tTthf9a90', link_promo_10: 'https://checkout.infinitepay.io/super_ct/opcKIB4U6U',
  link_normal_1: 'https://checkout.infinitepay.io/super_ct/KkNxsyzpqe', link_normal_5: 'https://checkout.infinitepay.io/super_ct/Bn7AzqPH3i', link_normal_10: 'https://checkout.infinitepay.io/super_ct/f1WkXrQmWV',
  banner_data: '11 A 22 DE JANEIRO — 13:00 ÀS 17:00', banner_titulo: 'GARANTA A VAGA DA SUA CRIANÇA!', banner_frase: 'Brincadeiras, desafios e circuitos para ser SUPER!',
  compra_titulo: 'COLÔNIA DE FÉRIAS 2027', compra_subtitulo: 'Edição Heróis · 11 a 22 de janeiro · 13h às 17h', compra_aviso: 'Levar lanchinho. Rua Geraldo Marcolini, 1609.',
};
/** Data de hoje em Brasília (AAAA-MM-DD), a mesma referência usada pelo banco para o preço. */
export const hojeBrasilia = (agora: Date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);
export const promocaoAtiva = (c: ColoniaConfig, hoje: string = hojeBrasilia()) => hoje <= c.promo_ate;
export type PacoteColonia = { quantidade: QuantidadeColonia; titulo: string; valor: number; desconto: number; link: string };
/** Pacotes vigentes no dia: promocionais até promo_ate (inclusive) e valores novos a partir do dia seguinte. */
export function pacotesColonia(c: ColoniaConfig = COLONIA_PADRAO, hoje: string = hojeBrasilia()): PacoteColonia[] {
  const promo = promocaoAtiva(c, hoje);
  const valores: Record<QuantidadeColonia, number> = promo ? { 1: c.promo_1, 5: c.promo_5, 10: c.promo_10 } : { 1: c.normal_1, 5: c.normal_5, 10: c.normal_10 };
  const links: Record<QuantidadeColonia, string> = promo ? { 1: c.link_promo_1, 5: c.link_promo_5, 10: c.link_promo_10 } : { 1: c.link_normal_1, 5: c.link_normal_5, 10: c.link_normal_10 };
  return QUANTIDADES_COLONIA.map(q => ({ quantidade: q, titulo: q === 1 ? 'Avulso' : `${q} ingressos`, valor: valores[q], desconto: Math.max(0, q * valores[1] - valores[q]), link: links[q].trim() }));
}
export const pedidoColoniaSchema = z.object({
  nome_responsavel: z.string().trim().min(2, 'Preencha o nome do responsável.').max(100),
  nome_crianca: z.string().trim().min(2, 'Preencha o nome da criança.').max(100),
  telefone: z.string().transform(v => v.replace(/\D/g, '')).pipe(z.string().min(10, 'Preencha um telefone com DDD.').max(13)),
  quantidade: z.union([z.literal(1), z.literal(5), z.literal(10)]),
  dias: z.array(z.string()).min(1).max(10), forma: z.enum(['Pix', 'Cartão']),
  mime: z.enum(['image/jpeg','image/png','image/webp','application/pdf']).optional(),
}).superRefine((p, ctx) => {
  if(p.dias.length !== p.quantidade || new Set(p.dias).size !== p.quantidade || p.dias.some(d => !DIAS_COLONIA.includes(d))) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Selecione exatamente ${p.quantidade} dia(s) da colônia.`, path: ['dias'] });
  if(p.forma === 'Pix' && !p.mime) ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Anexe o comprovante do Pix.', path: ['mime'] });
});
export function valorColonia(q: number, c: ColoniaConfig = COLONIA_PADRAO, hoje: string = hojeBrasilia()) { const p = pacotesColonia(c, hoje).find(p => p.quantidade === q); if(!p) throw new Error('Pacote inválido.'); return p.valor; }
export const brlColonia = (v: number) => v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});

/** Abre uma conversa manual com o responsável, sem enviar mensagem automaticamente. */
export function linkWhatsAppColonia(telefone: string, responsavel: string, crianca: string, dias: string[]) {
  let numero = telefone.replace(/\D/g, '');
  if (!numero) return '';
  if (numero.length === 10 || numero.length === 11) numero = `55${numero}`;
  else if (numero.length === 8 || numero.length === 9) numero = `5535${numero}`;
  const primeiro = responsavel.trim().split(/\s+/)[0] ?? '';
  const diasTexto = dias.length ? ` Dias: ${dias.map(diaColonia).join(', ')}.` : '';
  const texto = `Olá${primeiro ? `, ${primeiro}` : ''}! Aqui é do Super CT. Estou entrando em contato sobre o pedido da Colônia de Férias 2027 para ${crianca}.${diasTexto} Podemos confirmar os detalhes da vaga por aqui?`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}

export type ParticipanteColonia = { nome_crianca: string; nome_responsavel: string; telefone: string; dias: string[] };
// O balanço é retornado somente pela função ADM; a lista do professor não recebe valores.
export const financeiroColoniaSchema = z.object({
  total: z.number().nonnegative(),
  pedidos: z.number().int().nonnegative(),
  participantes: z.array(z.object({
    nome_crianca: z.string(),
    nome_responsavel: z.string(),
    telefone: z.string(),
    dias: z.array(z.string()),
    valor: z.number().nonnegative(),
    pedidos: z.number().int().nonnegative(),
  })),
});
export type FinanceiroColonia = z.infer<typeof financeiroColoniaSchema>;
const chaveCrianca = (p: ParticipanteColonia) => `${p.nome_crianca.trim().toLocaleLowerCase('pt-BR').replace(/\s+/g, ' ')}|${p.telefone}`;
/** Lista do professor: uma linha por criança, somando os dias pagos de todos os pedidos confirmados dela. */
export function participantesColonia(pedidos: ParticipanteColonia[]): ParticipanteColonia[] {
  const mapa = new Map<string, ParticipanteColonia>();
  for (const p of pedidos) {
    const k = chaveCrianca(p), atual = mapa.get(k);
    mapa.set(k, { ...(atual ?? p), nome_crianca: (atual ?? p).nome_crianca.trim(), dias: [...new Set([...(atual?.dias ?? []), ...p.dias])].sort() });
  }
  return [...mapa.values()].sort((a, b) => a.nome_crianca.localeCompare(b.nome_crianca, 'pt-BR'));
}
export const diaColonia = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
