import { describe, expect, it } from "vitest";
import { contagemDeHoje, hoje, limiteValido, LIMITE_PADRAO } from "./envios";

describe("envios", () => {
  it("zera num dia novo", () => {
    expect(contagemDeHoje({ dia: "2026-12-21", qtd: 9 }, "2026-12-22")).toEqual({ dia: "2026-12-22", qtd: 0 });
    expect(contagemDeHoje({ dia: "2026-12-22", qtd: 9 }, "2026-12-22").qtd).toBe(9);
    expect(hoje(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("limite inválido volta ao padrão", () => {
    expect(limiteValido("abc")).toBe(LIMITE_PADRAO);
    expect(limiteValido(0)).toBe(LIMITE_PADRAO);
    expect(limiteValido("15")).toBe(15);
    expect(limiteValido(9999)).toBe(500);
  });
});
