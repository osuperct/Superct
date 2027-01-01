import { z } from "zod";
export const DIAS_COLONIA = [11,12,13,14,15,18,19,20,21,22].map(d => `2027-01-${d}`);
export const PACOTES_COLONIA = [{ quantidade: 1, valor: 60, desconto: 0, titulo: 'Avulso' }, { quantidade: 5, valor: 250, desconto: 50, titulo: '5 ingressos' }, { quantidade: 10, valor: 400, desconto: 200, titulo: '10 ingressos' }] as const;
export const LINKS_COLONIA: Record<number, string> = { 1: 'https://checkout.infinitepay.io/super_ct/gKKzZ6a3fu', 5: 'https://checkout.infinitepay.io/super_ct/5tTthf9a90', 10: 'https://checkout.infinitepay.io/super_ct/opcKIB4U6U' };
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
  if(p.forma === 'Cartão' && !LINKS_COLONIA[p.quantidade]) ctx.addIssue({code: z.ZodIssueCode.custom, message: 'O link de cartão deste pacote ainda não está disponível.', path: ['forma']});
});
export function valorColonia(q: number) { const p = PACOTES_COLONIA.find(p => p.quantidade === q); if(!p) throw new Error('Pacote inválido.'); return p.valor; }
export const brlColonia = (v: number) => v.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
