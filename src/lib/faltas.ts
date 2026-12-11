import { marcacoesDoAno } from "@/lib/feriados";
import { hojeDia, isoDia } from "@/lib/presenca";

export type FaltaSemana = { alunoId: string; faltas: number; dias: string[] };

function deslocarDia(dataIso: string, quantidade: number) {
  const data = new Date(`${dataIso}T12:00:00Z`);
  data.setUTCDate(data.getUTCDate() + quantidade);
  return isoDia(data.getUTCFullYear(), data.getUTCMonth() + 1, data.getUTCDate());
}

/** Segunda e sexta da semana que contém a data informada. */
export function limitesSemana(dataIso = hojeDia()) {
  const diaSemana = new Date(`${dataIso}T12:00:00Z`).getUTCDay();
  const desdeSegunda = diaSemana === 0 ? -6 : 1 - diaSemana;
  const inicio = deslocarDia(dataIso, desdeSegunda);
  return { inicio, fim: deslocarDia(inicio, 4) };
}

/** Dias de aula da semana que já chegaram, sem fins de semana, feriados ou recesso. */
export function diasDeAulaDaSemana(dataIso = hojeDia()) {
  const { inicio } = limitesSemana(dataIso);
  const ano = Number(inicio.slice(0, 4));
  const semAula = new Set(
    marcacoesDoAno(ano)
      .filter((m) => m.tipo !== "emenda")
      .map((m) => m.data),
  );
  return Array.from({ length: 5 }, (_, i) => deslocarDia(inicio, i)).filter(
    (dia) => dia <= dataIso && !semAula.has(dia),
  );
}

/** Mais de três faltas: somente quatro ou cinco dias de aula sem presença disparam o aviso. */
export function faltasDaSemana(
  alunoIds: string[],
  presencas: { aluno_id: string; dia: string }[],
  dataIso = hojeDia(),
): FaltaSemana[] {
  const dias = diasDeAulaDaSemana(dataIso);
  const presentes = new Set(presencas.map((p) => `${p.aluno_id}|${p.dia}`));
  return alunoIds
    .map((alunoId) => {
      const faltas = dias.filter((dia) => !presentes.has(`${alunoId}|${dia}`));
      return { alunoId, faltas: faltas.length, dias: faltas };
    })
    .filter((item) => item.faltas > 3)
    .sort((a, b) => b.faltas - a.faltas);
}
