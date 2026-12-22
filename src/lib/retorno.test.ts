import { describe, expect, it } from "vitest";
import { diasDesde, precisaRetorno, textoDias } from "./retorno";
import type { Lead } from "./tipos";

const agora = new Date("2026-12-22T12:00:00Z").getTime();
const lead = (x: Partial<Lead>): Lead =>
  ({
    id: "1", nome: "Barbearia X", endereco: "", bairro: "Canaã", lat: 0, lng: 0, telefone: null,
    tipoTelefone: "celular", whatsapp: "5527999999999", site: null, situacao: "sem_site", nota: null,
    avaliacoes: 0, googleUrl: null, nicho: "Barbearia", regiao: "Canaã", status: "enviado",
    salvoEm: "2026-12-10T12:00:00Z", ...x,
  }) as Lead;

describe("precisaRetorno", () => {
  it("sugere retorno 3 dias depois da mensagem sem resposta", () => {
    expect(precisaRetorno(lead({ enviadoEm: "2026-12-19T12:00:00Z" }), agora)).toBe(true);
    expect(precisaRetorno(lead({ enviadoEm: "2026-12-20T12:00:00Z" }), agora)).toBe(false);
  });
  it("não sugere para quem respondeu, fechou ou pediu para não receber", () => {
    for (const status of ["respondeu", "fechado", "descartado", "nao_contatar", "novo"] as const)
      expect(precisaRetorno(lead({ status, enviadoEm: "2026-12-01T12:00:00Z" }), agora)).toBe(false);
  });
  it("para de sugerir depois de 2 retornos", () => {
    expect(precisaRetorno(lead({ enviadoEm: "2026-12-01T12:00:00Z", retornos: 1 }), agora)).toBe(true);
    expect(precisaRetorno(lead({ enviadoEm: "2026-12-01T12:00:00Z", retornos: 2 }), agora)).toBe(false);
  });
  it("usa a data em que foi salvo quando a lista é antiga e não tem a data do envio", () => {
    expect(precisaRetorno(lead({}), agora)).toBe(true);
  });
});

describe("textoDias", () => {
  it("escreve em português", () => {
    expect(textoDias(diasDesde("2026-12-22T08:00:00Z", agora))).toBe("hoje");
    expect(textoDias(1)).toBe("ontem");
    expect(textoDias(4)).toBe("há 4 dias");
  });
});
