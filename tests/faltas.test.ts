import { describe, expect, it } from "vitest";
import { diasDeAulaDaSemana, faltasDaSemana, limitesSemana } from "@/lib/faltas";

describe("aviso semanal de faltas", () => {
  it("considera a semana de segunda a sexta", () => {
    expect(limitesSemana("2026-12-11")).toEqual({ inicio: "2026-12-07", fim: "2026-12-11" });
  });

  it("não conta dias futuros como falta", () => {
    expect(diasDeAulaDaSemana("2026-12-09")).toEqual(["2026-12-07", "2026-12-08", "2026-12-09"]);
    expect(faltasDaSemana(["aluno"], [], "2026-12-09")).toEqual([]);
  });

  it("avisa somente quando o aluno tem mais de três faltas", () => {
    expect(faltasDaSemana(["aluno"], [], "2026-12-10")).toEqual([
      { alunoId: "aluno", faltas: 4, dias: ["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10"] },
    ]);
    expect(faltasDaSemana(["aluno"], [{ aluno_id: "aluno", dia: "2026-12-07" }], "2026-12-10")).toEqual([]);
  });

  it("não conta feriado como falta", () => {
    expect(diasDeAulaDaSemana("2026-12-25")).toEqual(["2026-12-21", "2026-12-22", "2026-12-23"]);
  });
});
