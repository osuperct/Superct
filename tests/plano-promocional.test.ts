import { describe, expect, it } from "vitest";
import { CAMPOS_CONTRATO, CLAUSULAS_CONTRATO } from "@/lib/documentos";
import { lerPlano } from "@/lib/planoContrato";

const PLANOS = CAMPOS_CONTRATO.find((c) => c.chave === "valor")?.opcoes ?? [];
const CLAUDULA_PROMOCIONAL =
  CLAUSULAS_CONTRATO.find((c) => c.titulo.includes("PLANO PROMOCIONAL"))?.texto ?? "";

describe("plano promocional de adesão", () => {
  it("oferece o promocional de R$150,00", () =>
    expect(PLANOS).toContain("Plano promocional de adesão (dezembro) R$150,00"));
  it("oferece o promocional de R$140,00", () =>
    expect(PLANOS).toContain("Plano promocional de adesão (dezembro) R$140,00"));
  it("o promocional de R$140,00 cobra R$140 por mês", () =>
    expect(lerPlano("Plano promocional de adesão (dezembro) R$140,00")).toEqual({ parcelas: 1, valor: 140 }));
  it("a cláusula cobre os dois valores promocionais", () => {
    expect(CLAUDULA_PROMOCIONAL).toContain("R$ 150,00");
    expect(CLAUDULA_PROMOCIONAL).toContain("R$ 140,00");
  });
  it("a cláusula mantém a condição de perda do promocional", () => {
    expect(CLAUDULA_PROMOCIONAL).toContain("12 (doze) meses");
    expect(CLAUDULA_PROMOCIONAL).toContain("perderá automaticamente o valor promocional");
  });
});
