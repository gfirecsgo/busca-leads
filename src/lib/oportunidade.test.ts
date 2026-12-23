import { describe, expect, it } from "vitest";
import { negociosDemo } from "./demo";
import { compararPorNota, faixaDe, oportunidade, resumo, type Oportunidade } from "./oportunidade";
import type { Contatos, Negocio } from "./tipos";

const VET = "Clínica veterinária";
const contatos = (x: Partial<Contatos> = {}): Contatos => ({ emails: [], whatsapps: [], status: "ok", ...x });
const negocio = (x: Partial<Negocio> = {}): Negocio => ({
  id: "1", nome: "Exemplo", endereco: "Rua Exemplo, 1", bairro: "Centro", lat: 1, lng: 1, telefone: "(27) 99999-0000",
  tipoTelefone: "celular", whatsapp: "5527999990000", site: null, situacao: "sem_site", nota: 4.8, avaliacoes: 64,
  googleUrl: null, contatos: contatos({ status: "sem_site" }), ...x,
});
const comSite = (c: Partial<Contatos>, x: Partial<Negocio> = {}) =>
  negocio({ site: "https://exemplo.com.br", situacao: "tem_site", contatos: contatos(c), ...x });
const semContato = { telefone: null, tipoTelefone: "nenhum", whatsapp: null } as const;
const ids = (o: Oportunidade) => o.motivos.map((m) => m.id);

/** Todas as combinações dos sinais, para as regras que valem sempre. */
function combinacoes() {
  const lista: Negocio[] = [];
  const canais: Partial<Contatos>[] = [
    {}, { whatsapps: ["5527999990000"] }, { emails: ["a@b.com"] }, { instagram: "https://instagram.com/x" },
    { whatsapps: ["5527999990000"], emails: ["a@b.com"], instagram: "https://instagram.com/x" },
  ];
  const fracos: Contatos["fraco"][] = [undefined, [], ["sem_celular"], ["sem_celular", "sem_https", "antigo"]];
  for (const situacao of ["sem_site", "so_instagram", "so_facebook", "so_whatsapp", "provisorio", "tem_site"] as const)
    for (const status of ["pendente", "ok", "falhou", "sem_site"] as const)
      for (const fraco of fracos)
        for (const c of canais)
          for (const tipoTelefone of ["celular", "fixo", "outro", "nenhum"] as const)
            for (const [nota, avaliacoes] of [[null, 0], [3.2, 7], [3.2, 90], [4.9, 20], [4.9, 900]] as const)
              for (const endereco of ["Rua Exemplo, 1", ""])
                lista.push(negocio({
                  situacao, tipoTelefone, nota, avaliacoes, endereco, telefone: tipoTelefone === "nenhum" ? null : "1",
                  contatos: contatos({ ...c, status, fraco }),
                }));
  return lista;
}

describe("nota de oportunidade", () => {
  it("sem site, com WhatsApp e avaliações: quente", () => {
    const o = oportunidade(negocio(), VET);
    expect(o.faixa).toBe("quente");
    expect(ids(o)).toEqual(expect.arrayContaining(["sem_site", "whatsapp", "muitas_avaliacoes"]));
  });

  it("site bom nunca fica quente, com qualquer combinação de contatos", () => {
    const bons = combinacoes().filter((n) => n.situacao === "tem_site" && n.contatos!.status === "ok" && n.contatos!.fraco?.length === 0);
    expect(bons.length).toBeGreaterThan(0);
    for (const n of bons) expect(oportunidade(n, "Dentista").nota).toBeLessThanOrEqual(50);
  });

  it("sem site e sem contato: nota limitada e fora do topo", () => {
    const o = oportunidade(negocio({ ...semContato, avaliacoes: 400 }), VET);
    expect(o.nota).toBe(40);
    expect(o.faixa).toBe("frio");
    expect(ids(o)).toContain("limite_sem_contato");
  });

  it("site fraco verificado pontua mais que site bom", () => {
    const fraco = oportunidade(comSite({ fraco: ["sem_https"] }), VET);
    const bom = oportunidade(comSite({ fraco: [] }), VET);
    expect(fraco.nota).toBeGreaterThan(bom.nota);
    expect(ids(bom)).toContain("site_bom");
  });

  it("site que não abriu não soma nem subtrai, e baixa a confiança", () => {
    for (const status of ["pendente", "falhou"] as const) {
      const o = oportunidade(comSite({ status }), VET);
      expect(o.sinaisNaoVerificados).toEqual(expect.arrayContaining(["site", "redes", "email"]));
      expect(o.necessidade).toBe(0);
      expect(o.confianca).toBe("baixa");
    }
  });

  it("falta de rede e de canal só conta quando o site foi lido", () => {
    expect(ids(oportunidade(comSite({ fraco: [] }), VET))).toEqual(expect.arrayContaining(["site_sem_rede", "site_sem_canal"]));
    const semSite = oportunidade(negocio(), VET);
    expect(ids(semSite)).not.toContain("site_sem_rede");
    expect(semSite.sinaisNaoVerificados).toContain("redes");
  });

  it("contato que só veio da nuvem não é tratado como sem telefone nem sem avaliações", () => {
    const o = oportunidade(negocio({ ...semContato, endereco: "", lat: 0, lng: 0, nota: null, avaliacoes: 0 }), VET);
    expect(o.sinaisNaoVerificados).toEqual(expect.arrayContaining(["telefone", "avaliacoes"]));
    expect(ids(o)).not.toContain("poucas_avaliacoes");
    expect(ids(o)).not.toContain("limite_sem_contato");
  });

  it("telefone fixo não vale como WhatsApp confirmado", () => {
    const o = oportunidade(negocio({ tipoTelefone: "fixo" }), VET);
    expect(ids(o)).toContain("telefone");
    expect(ids(o)).not.toContain("whatsapp");
    expect(o.sinaisNaoVerificados).toContain("whatsapp");
  });

  it("em toda combinação: inteiro de 0 a 100, motivos somam a nota e a faixa bate", () => {
    for (const n of combinacoes()) {
      const o = oportunidade(n, "Dentista");
      expect(Number.isInteger(o.nota) && o.nota >= 0 && o.nota <= 100).toBe(true);
      expect(o.motivos.reduce((t, m) => t + m.pontos, 0)).toBe(o.nota);
      expect(o.faixa).toBe(faixaDe(o.nota));
    }
  });

  it("os exemplos da demonstração dão quente, morno e frio", () => {
    expect(negociosDemo().map((n) => oportunidade(n, VET)).map((o) => [o.nota, o.faixa])).toEqual([
      [84, "quente"], [62, "morno"], [76, "quente"], [77, "quente"], [40, "frio"], [39, "frio"],
    ]);
  });
});

describe("ordenar por nota", () => {
  it("maior nota primeiro, e quem não quer contato vai para o fim", () => {
    const quente = negocio({ id: "q" });
    const parou = negocio({ id: "p" });
    const frio = comSite({ fraco: [] }, { id: "f" });
    const ordem = [frio, parou, quente].sort(compararPorNota(() => VET, (n) => n.id === "p"));
    expect(ordem.map((n) => n.id)).toEqual(["q", "f", "p"]);
  });
});

describe("resumo da busca", () => {
  it("conta quentes, sem site, WhatsApp e e-mail, e tira a média", () => {
    expect(resumo(negociosDemo(), VET)).toEqual({ total: 6, quentes: 3, semSite: 3, comWhatsApp: 4, comEmail: 3, media: 63 });
  });
  it("sem negócios, não inventa média", () => {
    expect(resumo([], VET).media).toBeNull();
  });
});
