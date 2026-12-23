import { describe, expect, it } from "vitest";
import { dataDaMudanca, igual, juntarMensagem, type Mensagem } from "./preferencias";
import { juntarContagem } from "./envios";
import { juntarVarreduras, type Varredura } from "./varreduras";

const msg = (modelo: string, atualizadoEm?: string): Mensagem => ({
  modelo, modeloDiag: "", remetente: { nome: "", whatsapp: "" }, limite: 20, atualizadoEm,
});
const v = (id: string, quando: string, x: Partial<Varredura> = {}): Varredura => ({
  id, quando, nicho: "Barbearia", regiao: "x", centro: { lat: -20, lng: -40, nome: "x" }, raioKm: 1, total: 1, semSite: 1, ...x,
});

describe("mensagem em dois aparelhos", () => {
  it("aparelho novo recebe a da nuvem, e nuvem vazia recebe a daqui", () => {
    expect(juntarMensagem(null, msg("nuvem"))?.modelo).toBe("nuvem");
    expect(juntarMensagem(msg("aqui"), null)?.modelo).toBe("aqui");
    expect(juntarMensagem(null, null)).toBeNull();
  });
  it("vale a mudada por último; sem data, vale a nuvem", () => {
    expect(juntarMensagem(msg("aqui", "2026-12-23T12:00Z"), msg("nuvem", "2026-12-23T11:00Z"))?.modelo).toBe("aqui");
    expect(juntarMensagem(msg("aqui", "2026-12-23T10:00Z"), msg("nuvem", "2026-12-23T11:00Z"))?.modelo).toBe("nuvem");
    expect(juntarMensagem(msg("aqui"), msg("nuvem", "2026-12-23T11:00Z"))?.modelo).toBe("nuvem");
  });
  it("salvar sem login e entrar depois não troca a mensagem da conta", () => {
    const depois = new Date("2026-12-24T10:00Z");
    const conta = msg("conta", "2026-12-23T11:00Z");
    expect(juntarMensagem(msg("padrão", dataDaMudanca(undefined, depois)), conta)?.modelo).toBe("conta");
    expect(juntarMensagem(msg("nova", dataDaMudanca("eu", depois)), conta)?.modelo).toBe("nova");
  });
});

describe("contagem do dia", () => {
  it("no mesmo dia vale a maior; em dias diferentes, a mais nova", () => {
    expect(juntarContagem({ dia: "2026-12-23", qtd: 3 }, { dia: "2026-12-23", qtd: 8 })?.qtd).toBe(8);
    expect(juntarContagem({ dia: "2026-12-24", qtd: 1 }, { dia: "2026-12-23", qtd: 20 })).toEqual({ dia: "2026-12-24", qtd: 1 });
  });
});

describe("bairros varridos em dois aparelhos", () => {
  it("junta os dois lados", () => {
    const r = juntarVarreduras([v("a", "1")], [v("b", "2", { nicho: "Dentista" })])!;
    expect(r.map((x) => x.id).sort()).toEqual(["a", "b"]);
  });
  it("o que foi apagado num aparelho não volta pelo outro", () => {
    const r = juntarVarreduras([v("a", "1")], [{ id: "a", apagada: true }]);
    expect(r).toEqual([{ id: "a", apagada: true }]);
    expect(juntarVarreduras([{ id: "a", apagada: true }], [v("a", "1")])).toEqual(r);
  });
  it("da mesma área fica só a busca mais nova", () => {
    const r = juntarVarreduras([v("a", "2026-12-22")], [v("b", "2026-12-23")])!;
    expect(r).toEqual([v("b", "2026-12-23"), { id: "a", apagada: true }]);
  });
  it("juntar de novo não muda nada", () => {
    const r = juntarVarreduras([v("a", "1"), v("c", "3", { raioKm: 2 })], [v("b", "2")]);
    expect(juntarVarreduras(r, r)).toEqual(r);
  });
});

describe("igual", () => {
  it("ignora a ordem dos campos, mas não a da lista", () => {
    expect(igual({ a: 1, b: [{ c: 2, d: 3 }] }, { b: [{ d: 3, c: 2 }], a: 1 })).toBe(true);
    expect(igual({ a: undefined }, {})).toBe(true);
    expect(igual([1, 2], [2, 1])).toBe(false);
    expect(igual(null, {})).toBe(false);
  });
});
