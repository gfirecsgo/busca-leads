import { describe, expect, it } from "vitest";
import { codificar, decodificar, linkPrevia, montarDadosPrevia, usuarioInstagram, whatsComDdi, type DadosPrevia } from "./previa";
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
  it("só aceita o que o app escreveria", () => {
    const abrir = (d: object) => decodificar(codificar(d as DadosPrevia));
    const base = { n: "Loja", c: "Barbearia" };
    expect(abrir({ ...base, c: "Banco" })).toBeNull();
    expect(abrir({ ...base, n: "Clique em https://golpe.com" })).toBeNull();
    expect(abrir({ ...base, n: { a: 1 } })).toBeNull();
    expect(abrir({ ...base, w: "../x", dw: "551", i: "../../x y", r: "5", a: 9, b: ["x"], dn: 3, extra: 1 })).toEqual(base);
    expect(abrir({ ...base, r: 99, a: 10 })).toEqual(base);
    expect(abrir({ ...base, dn: "a".repeat(500) })?.dn).toHaveLength(60);
    expect(decodificar("a".repeat(5000))).toBeNull();
  });
  it("tira o usuário do link do Instagram", () => {
    for (const i of ["https://www.instagram.com/loja.x/?hl=pt", "instagram.com/loja.x", "@loja.x", "loja.x"])
      expect(usuarioInstagram(i)).toBe("loja.x");
  });
  it("monta o endereço e o número com 55", () => {
    expect(linkPrevia("https://x.app/", { n: "a", c: "b" })).toMatch(/^https:\/\/x\.app\/p\/[\w-]+$/);
    expect(whatsComDdi("27 99999-1111")).toBe("5527999991111");
    expect(whatsComDdi("5527999991111")).toBe("5527999991111");
  });
  it("aceita o seu WhatsApp de outro país, com + ou 00 na frente", () => {
    expect(whatsComDdi("+353 80 000 0000")).toBe("353800000000");
    expect(whatsComDdi("00353 80 000 0000")).toBe("353800000000");
    expect(whatsComDdi("+55 (27) 99999-1111")).toBe("5527999991111");
    const d = montarDadosPrevia(n, "Barbearia", { nome: "Fulano", whatsapp: "+353 80 000 0000" });
    expect(decodificar(codificar(d))?.dw).toBe("353800000000");
  });
  it("o número do negócio continua só brasileiro", () => {
    expect(decodificar(codificar({ n: "Loja", c: "Barbearia", w: "353800000000", dw: "0123456789" }))).toEqual({ n: "Loja", c: "Barbearia" });
  });
});
