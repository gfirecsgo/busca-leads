import { describe, expect, it } from "vitest";
import { codificar, decodificar } from "./previa";
import { abrirDiagnostico, linkDiagnostico, montarDadosDiagnostico, planoDeAcao, previaDoDiagnostico, type DadosDiagnostico } from "./diagnostico";
import { oportunidade } from "./oportunidade";
import type { Negocio } from "./tipos";

const n: Negocio = {
  id: "1", nome: "Barbearia Exemplo", endereco: "Rua Exemplo, 1", bairro: "Centro", lat: 1, lng: 1, telefone: "(27) 99999-0000",
  tipoTelefone: "celular", whatsapp: "5527999990000", site: "https://exemplo.com.br", situacao: "tem_site", nota: 4.8, avaliacoes: 64,
  googleUrl: null,
  contatos: { emails: ["dono@exemplo.com.br"], whatsapps: [], instagram: "https://instagram.com/exemplo", status: "ok", fraco: ["antigo"], anoSite: 2018 },
};
const de = { nome: "Fulano Sites", whatsapp: "(27) 99999-1111" };
const dia = new Date(2026, 11, 23);
const dados = (x: Partial<Negocio> = {}, base?: Parameters<typeof montarDadosDiagnostico>[4]) =>
  montarDadosDiagnostico({ ...n, ...x }, "Barbearia", de, dia, base);
const abrir = (d: object) => abrirDiagnostico(codificar(d as DadosDiagnostico));

describe("diagnóstico no link", () => {
  it("vai e volta com a nota, a situação e a base da comparação", () => {
    const d = dados({}, { comSite: 7, total: 20, raioKm: 1, lugar: "Centro, Vitória" });
    expect(abrir(d)).toEqual(d);
    expect(d).toMatchObject({ o: oportunidade(n, "Barbearia").nota, s: "tem_site", f: ["antigo"], y: 2018, q: "2026-12-23", t: [7, 20, 1], l: "Centro, Vitória" });
  });

  it("não leva o e-mail nem as avaliações do Google", () => {
    const texto = JSON.stringify(dados());
    expect(texto).not.toContain("dono@");
    expect(texto).not.toMatch(/4\.8|:64|avaliacoes/);
    expect(dados().k).toContain("email");
  });

  it("não leva os motivos que são assunto interno", () => {
    expect(dados().m).toEqual(expect.arrayContaining(["antigo", "whatsapp"]));
    expect(dados().m).not.toContain("nicho");
  });

  it("não inventa comparação com poucos negócios", () => {
    expect(dados({}, { comSite: 1, total: 3, raioKm: 1, lugar: "Centro" }).t).toBeUndefined();
  });

  it("recusa ou limpa o que o app não escreveria", () => {
    const base = dados();
    expect(abrirDiagnostico("lixo")).toBeNull();
    for (const ruim of [{ o: 101 }, { o: 3.5 }, { o: "90" }, { s: "falido" }, { c: "Banco" }, { n: "veja https://golpe.com" }, { q: "ontem" }, { q: "2026-99-99" }])
      expect(abrir({ ...base, ...ruim })).toBeNull();
    expect(abrir({ ...base, m: ["xss", "antigo"], k: ["cpf"], v: "x", t: [30, 20, 1], r: 5, a: 999, extra: 1 })).toEqual({ ...base, m: ["antigo"], k: [], v: [] });
    expect(abrir({ ...base, m: ["__proto__", "toString"] })?.m).toEqual([]);
  });

  it("link da prévia abre e não leva dado do diagnóstico", () => {
    const p = decodificar(previaDoDiagnostico(dados()).replace(/^\/p\//, ""));
    expect(p).toEqual({ n: "Barbearia Exemplo", c: "Barbearia", b: "Centro", w: "5527999990000", i: "exemplo", dn: "Fulano Sites", dw: "5527999991111" });
  });

  it("monta o endereço em /d/", () => {
    expect(linkDiagnostico("https://x.app/", dados())).toMatch(/^https:\/\/x\.app\/d\/[\w-]+$/);
  });
});

describe("plano de ação", () => {
  it("muda com a situação medida", () => {
    expect(planoDeAcao(dados({ site: null, situacao: "sem_site", contatos: { emails: [], whatsapps: [], status: "sem_site" } })).join(" ")).toContain("botão de WhatsApp e mapa");
    expect(planoDeAcao(dados()).join(" ")).toContain("Atualizar");
  });
  it("site não verificado: só propõe conferir", () => {
    const p = planoDeAcao(dados({ contatos: { emails: [], whatsapps: [], status: "falhou" } }));
    expect(p).toHaveLength(1);
    expect(p[0]).toContain("Conferir");
  });
});
