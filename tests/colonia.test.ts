import {describe,it,expect} from 'vitest';
import {DIAS_COLONIA,LINKS_COLONIA,pedidoColoniaSchema,valorColonia} from '../src/lib/colonia';
const base={nome_responsavel:'Responsável teste',nome_crianca:'Criança teste',telefone:'35988887777',forma:'Pix',mime:'image/png'};
describe('ingressos da colônia',()=>{
  it('libera dez ingressos no cartão com o link informado',()=>{
    expect(LINKS_COLONIA[10]).toBe('https://checkout.infinitepay.io/super_ct/opcKIB4U6U');
    expect(pedidoColoniaSchema.safeParse({...base,forma:'Cartão',quantidade:10,dias:DIAS_COLONIA}).success).toBe(true);
  });
  it('libera cinco ingressos no cartão com o link informado',()=>{
    expect(LINKS_COLONIA[5]).toBe('https://checkout.infinitepay.io/super_ct/5tTthf9a90');
    expect(pedidoColoniaSchema.safeParse({...base,forma:'Cartão',quantidade:5,dias:DIAS_COLONIA.slice(0,5)}).success).toBe(true);
  });
  it('avulso custa R$60',()=>expect(valorColonia(1)).toBe(60));
  it('cinco dias custam R$250 com R$50 de desconto',()=>{expect(valorColonia(5)).toBe(250);expect(5*60-valorColonia(5)).toBe(50);});
  it('dez dias custam R$400 com R$200 de desconto',()=>{expect(valorColonia(10)).toBe(400);expect(10*60-valorColonia(10)).toBe(200);});
  it('permite cinco dias escolhidos entre as duas semanas',()=>expect(pedidoColoniaSchema.safeParse({...base,quantidade:5,dias:['2027-01-11','2027-01-13','2027-01-18','2027-01-20','2027-01-22']}).success).toBe(true));
  it('rejeita fim de semana e datas fora da colônia',()=>expect(pedidoColoniaSchema.safeParse({...base,quantidade:1,dias:['2027-01-16']}).success).toBe(false));
  it('rejeita dias duplicados e quantidade incorreta',()=>{expect(pedidoColoniaSchema.safeParse({...base,quantidade:5,dias:Array(5).fill(DIAS_COLONIA[0])}).success).toBe(false);expect(pedidoColoniaSchema.safeParse({...base,quantidade:5,dias:DIAS_COLONIA.slice(0,4)}).success).toBe(false);});
  it('exige comprovante para Pix',()=>expect(pedidoColoniaSchema.safeParse({...base,mime:undefined,quantidade:1,dias:DIAS_COLONIA.slice(0,1)}).success).toBe(false));
});
