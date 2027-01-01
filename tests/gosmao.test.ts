import { describe, expect, it } from 'vitest';
import { mensagemGosmao, podeVerRankingGosmao } from '../src/lib/gosmao';

const origin = 'https://osuperct.com';
const run = 'b4d7ef2a-bf5a-4375-89ad-d7776acdd09b';
const resultado = { type: 'gosmao:resultado', run, segundos: 20, vidas: 0, danos: 3, venceu: false };

describe('visibilidade do ranking do Gosmão', () => {
  it('não mostra para visitantes ou enquanto a conta carrega', () => {
    expect(podeVerRankingGosmao(undefined)).toBe(false);
    expect(podeVerRankingGosmao({ userId: null, alunos: [{ id: 'aluno' }] })).toBe(false);
  });
  it('não mostra para contas logadas sem aluno', () => {
    expect(podeVerRankingGosmao({ userId: 'usuario', alunos: [] })).toBe(false);
  });
  it('mostra para a conta logada com aluno', () => {
    expect(podeVerRankingGosmao({ userId: 'usuario', alunos: [{ id: 'aluno' }] })).toBe(true);
  });
});

describe('mensagens do jogo do Gosmão', () => {
  it('aceita o resultado apenas da janela do jogo na origem do site', () => {
    expect(mensagemGosmao(resultado, origin, origin, true)).toEqual(resultado);
    expect(mensagemGosmao(resultado, 'https://muse.ai', origin, true)).toBeNull();
    expect(mensagemGosmao(resultado, origin, origin, false)).toBeNull();
  });
  it('não aceita pontuação arbitrária ou vidas inválidas', () => {
    expect(mensagemGosmao({ ...resultado, vidas: 99 }, origin, origin, true)).toBeNull();
    expect(mensagemGosmao({ type: 'gosmao:resultado', run, pontos: 999999 }, origin, origin, true)).toBeNull();
  });
});