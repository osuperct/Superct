import { describe, expect, it } from "vitest";
import { CENAS_NATAL, periodoNatal } from "@/lib/natal";

describe("Papai Noel anual", () => {
  it("começa em 15 de dezembro e inclui todo o dia 28 em Brasília", () => {
    expect(periodoNatal(new Date("2026-12-15T02:59:59Z"))).toBe(false);
    expect(periodoNatal(new Date("2026-12-15T03:00:00Z"))).toBe(true);
    expect(periodoNatal(new Date("2026-12-29T02:59:59Z"))).toBe(true);
    expect(periodoNatal(new Date("2026-12-29T03:00:00Z"))).toBe(false);
  });
  it("repete o período nos próximos anos, sem aparecer fora dele", () => {
    for (const ano of [2027, 2028, 2030]) {
      expect(periodoNatal(new Date(`${ano}-12-15T12:00:00Z`))).toBe(true);
      expect(periodoNatal(new Date(`${ano}-12-28T12:00:00Z`))).toBe(true);
      expect(periodoNatal(new Date(`${ano}-01-20T12:00:00Z`))).toBe(false);
      expect(periodoNatal(new Date(`${ano}-11-22T12:00:00Z`))).toBe(false);
    }
  });
  it("tem cinco aparições separadas, com passeio no topo e retorno embaixo", () => {
    expect(CENAS_NATAL).toHaveLength(5);
    expect(CENAS_NATAL.map((c) => c.nome)).toEqual(["espiar-direita", "passeio-topo", "espiar-esquerda", "passeio-base", "tchau-direita"]);
    CENAS_NATAL.forEach((c, i) => {
      const anterior = CENAS_NATAL[i - 1];
      if (anterior) expect(c.atraso).toBeGreaterThan(anterior.atraso + anterior.duracao);
    });
  });
});
