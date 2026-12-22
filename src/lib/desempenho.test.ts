import { describe, expect, it } from "vitest";
import { agrupar, bairroDe, contar, taxa } from "./desempenho";
import type { Lead, StatusLead } from "./tipos";

const l = (id: string, status: StatusLead, nicho: string, bairro: string, enviadoEm?: string): Lead => ({
  id, nome: id, endereco: "", bairro, lat: 0, lng: 0, telefone: null, tipoTelefone: "nenhum", whatsapp: null, site: null,
  situacao: "sem_site", nota: null, avaliacoes: 0, googleUrl: null, nicho, regiao: "Região", status, salvoEm: "2026-12-01", enviadoEm,
});

const lista = [
  l("a", "novo", "Barbearia", "Canaã"),
  l("b", "enviado", "Barbearia", "Canaã"),
  l("c", "respondeu", "Barbearia", "Centro"),
  l("d", "fechado", "Pet shop", "Centro"),
  l("e", "nao_contatar", "Pet shop", ""),
  l("f", "descartado", "Pet shop", "Centro", "2026-12-02"),
];

describe("desempenho", () => {
  it("conta chamados, respostas e fechados", () => {
    expect(contar(lista)).toEqual({ salvos: 6, chamados: 5, responderam: 2, fechados: 1, pararam: 1 });
  });

  it("agrupa por nicho e por bairro", () => {
    const porNicho = agrupar(lista, (x) => x.nicho);
    expect(porNicho.map((g) => [g.grupo, g.chamados])).toEqual([["Pet shop", 3], ["Barbearia", 2]]);
    const porBairro = agrupar(lista, bairroDe);
    expect(porBairro.find((g) => g.grupo === "Região")?.pararam).toBe(1);
    expect(porBairro[0].grupo).toBe("Centro");
  });

  it("taxa", () => {
    expect(taxa(1, 3)).toBe(33);
    expect(taxa(0, 0)).toBeNull();
  });
});
