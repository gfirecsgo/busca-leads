import { describe, expect, it } from "vitest";
import { codificar, decodificar, linkPrevia, montarDadosPrevia, whatsComDdi } from "./previa";
import type { Negocio } from "./tipos";

const n = {
  id: "1", nome: "Barbearia São João", endereco: "", bairro: "Canaã", lat: 0, lng: 0, telefone: null,
  tipoTelefone: "celular", whatsapp: "5527998123344", site: null, situacao: "sem_site", nota: 4.8, avaliacoes: 64,
  googleUrl: null, contatos: { emails: [], whatsapps: [], instagram: "barbeariasj", status: "sem_site" },
} as Negocio;

describe("prévia", () => {
  it("vai e volta pelo link, com acentos", () => {
    const d = montarDadosPrevia(n, "Barbearia", { nome: "Henrique Sites", whatsapp: "(27) 99999-1111" });
    expect(decodificar(codificar(d))).toEqual(d);
    expect(d).toMatchObject({ n: "Barbearia São João", b: "Canaã", w: "5527998123344", r: 4.8, i: "barbeariasj", dw: "5527999991111" });
  });
  it("não leva nota com poucas avaliações", () => {
    expect(montarDadosPrevia({ ...n, avaliacoes: 3 }, "Barbearia").r).toBeUndefined();
  });
  it("recusa link quebrado", () => {
    expect(decodificar("lixo")).toBeNull();
    expect(decodificar(codificar({ n: "", c: "x" }))).toBeNull();
  });
  it("monta o endereço e o número com 55", () => {
    expect(linkPrevia("https://x.app/", { n: "a", c: "b" })).toMatch(/^https:\/\/x\.app\/p\/[\w-]+$/);
    expect(whatsComDdi("27 99999-1111")).toBe("5527999991111");
    expect(whatsComDdi("5527999991111")).toBe("5527999991111");
  });
});
