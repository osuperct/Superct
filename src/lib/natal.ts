/** Janela anual inclusiva, seguindo o horário local do Super CT. */
export function periodoNatal(data: Date): boolean {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo", month: "numeric", day: "numeric",
  }).formatToParts(data);
  const mes = Number(partes.find((p) => p.type === "month")?.value);
  const dia = Number(partes.find((p) => p.type === "day")?.value);
  return mes === 12 && dia >= 15 && dia <= 28;
}

export const CENAS_NATAL = [
  { nome: "espiar-direita", atraso: 1, duracao: 6, caminhada: false },
  { nome: "passeio-topo", atraso: 9, duracao: 10, caminhada: true },
  { nome: "espiar-esquerda", atraso: 22, duracao: 6, caminhada: false },
  { nome: "passeio-base", atraso: 31, duracao: 10, caminhada: true },
  { nome: "tchau-direita", atraso: 44, duracao: 7, caminhada: false },
] as const;
