import { describe, expect, it } from "vitest";
import { celula, montarPlanilha, telefoneLegivel } from "./planilha";
import type { Lead } from "./tipos";

const lead: Lead = {
  id: "ChIJabc",
  nome: "=Barbearia \"Top\"",
  endereco: "Rua A, 1",
  bairro: "Canaã",
  lat: 0,
  lng: 0,
  telefone: "(27) 3333-4444",
  tipoTelefone: "fixo",
  whatsapp: null,
  site: null,
  situacao: "sem_site",
  nota: null,
  avaliacoes: 0,
  googleUrl: null,
  contatos: { emails: ["oi@x.com"], whatsapps: ["5527999998888"], status: "ok" },
  nicho: "Barbearia",
  regiao: "Canaã, Viana",
  status: "enviado",
  salvoEm: "2026-12-22T18:00:00Z",
  nota_interna: "+ligar sexta",
};

describe("planilha", () => {
  it("impede fórmulas e escapa aspas", () => {
    expect(celula("=SOMA(A1)")).toBe(`"'=SOMA(A1)"`);
    expect(celula("@x")).toBe(`"'@x"`);
    expect(celula("-1")).toBe(`"'-1"`);
    expect(celula('a "b"')).toBe(`"a ""b"""`);
  });

  it("telefone fica como texto legível", () => {
    expect(telefoneLegivel("5527999998888")).toBe("(27) 99999-8888");
    expect(telefoneLegivel("2733334444")).toBe("(27) 3333-4444");
  });

  it("por padrão não leva nome nem telefone do Google", () => {
    const csv = montarPlanilha([lead]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).not.toContain("Barbearia \"\"Top");
    expect(csv).not.toContain("3333-4444");
    expect(csv).toContain("(27) 99999-8888");
    expect(csv).toContain("place_id:ChIJabc");
    expect(csv).toContain(`"'+ligar sexta"`);
    expect(csv.split("\r\n")[0].split(";").length).toBe(csv.split("\r\n")[1].split(";").length);
  });

  it("com dados do Google leva o nome protegido", () => {
    const csv = montarPlanilha([lead], true);
    expect(csv).toContain(`"'=Barbearia ""Top"""`);
    expect(csv).toContain("(27) 3333-4444");
  });
});
