import {describe,it,expect} from 'vitest';
import {COLONIA_PADRAO,DIAS_COLONIA,financeiroColoniaSchema,hojeBrasilia,linkWhatsAppColonia,pacotesColonia,participantesColonia,pedidoColoniaSchema,valorColonia} from '../src/lib/colonia';
const base={nome_responsavel:'Responsável teste',nome_crianca:'Criança teste',telefone:'35988887777',forma:'Pix',mime:'image/png'};
const PROMO='2027-01-04',DEPOIS='2027-01-05';
describe('ingressos da colônia',()=>{
  it('até 04/01 valem os valores promocionais: R$60, R$250 e R$400',()=>{
    expect([1,5,10].map(q=>valorColonia(q,COLONIA_PADRAO,PROMO))).toEqual([60,250,400]);
    expect(valorColonia(1,COLONIA_PADRAO,'2026-12-31')).toBe(60);
  });
  it('a partir de 05/01 valem R$70, R$300 e R$500',()=>{
    expect([1,5,10].map(q=>valorColonia(q,COLONIA_PADRAO,DEPOIS))).toEqual([70,300,500]);
  });
  it('a virada acontece à meia-noite de Brasília',()=>{
    expect(hojeBrasilia(new Date('2027-01-05T02:59:00Z'))).toBe(PROMO);
    expect(hojeBrasilia(new Date('2027-01-05T03:00:00Z'))).toBe(DEPOIS);
  });
  it('na promoção, os descontos sobre o avulso são R$50 e R$200',()=>{
    expect(pacotesColonia(COLONIA_PADRAO,PROMO).map(p=>p.desconto)).toEqual([0,50,200]);
  });
  it('na promoção, o cartão usa os links informados para cada pacote',()=>{
    expect(pacotesColonia(COLONIA_PADRAO,PROMO).map(p=>p.link)).toEqual(['https://checkout.infinitepay.io/super_ct/gKKzZ6a3fu','https://checkout.infinitepay.io/super_ct/5tTthf9a90','https://checkout.infinitepay.io/super_ct/opcKIB4U6U']);
  });
  it('depois da promoção, não reaproveita os links dos valores antigos',()=>{
    expect(pacotesColonia(COLONIA_PADRAO,DEPOIS).map(p=>({valor:p.valor,link:p.link}))).toEqual([
      {valor:70,link:'https://checkout.infinitepay.io/super_ct/KkNxsyzpqe'},
      {valor:300,link:'https://checkout.infinitepay.io/super_ct/Bn7AzqPH3i'},
      {valor:500,link:'https://checkout.infinitepay.io/super_ct/f1WkXrQmWV'},
    ]);
    expect(pacotesColonia({...COLONIA_PADRAO,link_normal_5:'https://exemplo.com/novo'},DEPOIS)[1]?.link).toBe('https://exemplo.com/novo');
  });
  it('aceita pedido no cartão para cinco e dez dias',()=>{
    expect(pedidoColoniaSchema.safeParse({...base,forma:'Cartão',quantidade:10,dias:DIAS_COLONIA}).success).toBe(true);
    expect(pedidoColoniaSchema.safeParse({...base,forma:'Cartão',quantidade:5,dias:DIAS_COLONIA.slice(0,5)}).success).toBe(true);
  });
  it('permite cinco dias escolhidos entre as duas semanas',()=>expect(pedidoColoniaSchema.safeParse({...base,quantidade:5,dias:['2027-01-11','2027-01-13','2027-01-18','2027-01-20','2027-01-22']}).success).toBe(true));
  it('rejeita fim de semana e datas fora da colônia',()=>expect(pedidoColoniaSchema.safeParse({...base,quantidade:1,dias:['2027-01-16']}).success).toBe(false));
  it('rejeita dias duplicados e quantidade incorreta',()=>{expect(pedidoColoniaSchema.safeParse({...base,quantidade:5,dias:Array(5).fill(DIAS_COLONIA[0])}).success).toBe(false);expect(pedidoColoniaSchema.safeParse({...base,quantidade:5,dias:DIAS_COLONIA.slice(0,4)}).success).toBe(false);});
  it('exige comprovante para Pix',()=>expect(pedidoColoniaSchema.safeParse({...base,mime:undefined,quantidade:1,dias:DIAS_COLONIA.slice(0,1)}).success).toBe(false));
  it('lista do professor junta os pedidos confirmados da mesma criança e soma os dias pagos',()=>{
    const lista=participantesColonia([
      {nome_crianca:'Noah Benjamin',nome_responsavel:'Lana Souza',telefone:'35999990000',dias:['2027-01-12','2027-01-11']},
      {nome_crianca:'Ana Clara',nome_responsavel:'Bia',telefone:'35988880000',dias:['2027-01-18']},
      {nome_crianca:' noah  benjamin',nome_responsavel:'Lana Souza',telefone:'35999990000',dias:['2027-01-12','2027-01-20']},
    ]);
    expect(lista.map(p=>p.nome_crianca)).toEqual(['Ana Clara','Noah Benjamin']);
    expect(lista[1]?.dias).toEqual(['2027-01-11','2027-01-12','2027-01-20']);
  });
  it('WhatsApp usa o telefone do responsável e identifica a criança e os dias',()=>{
    const link=linkWhatsAppColonia('(35) 99999-0000','Lana Souza','Noah Benjamin',['2027-01-11']);
    expect(link.startsWith('https://wa.me/5535999990000?text=')).toBe(true);
    const texto=decodeURIComponent(link.split('?text=')[1] ?? '');
    expect(texto).toContain('Lana');
    expect(texto).toContain('Noah Benjamin');
    expect(texto).toContain('11/01');
  });
  it('não duplica o DDI 55 no telefone do WhatsApp',()=>{
    expect(linkWhatsAppColonia('5535999990000','Lana Souza','Noah Benjamin',['2027-01-11'])).toContain('wa.me/5535999990000?text=');
  });
  it('balanço financeiro mantém o valor pago por criança e o total geral',()=>{
    const balanco=financeiroColoniaSchema.parse({
      total:310,pedidos:2,
      participantes:[
        {nome_crianca:'Ana Clara',nome_responsavel:'Bia',telefone:'35988880000',dias:['2027-01-11'],valor:60,pedidos:1},
        {nome_crianca:'Noah Benjamin',nome_responsavel:'Lana Souza',telefone:'35999990000',dias:DIAS_COLONIA.slice(0,5),valor:250,pedidos:1},
      ],
    });
    expect(balanco.total).toBe(310);
    expect(balanco.participantes.map(p=>p.valor)).toEqual([60,250]);
    expect(balanco.participantes[1]?.dias).toHaveLength(5);
  });
});
