import { describe, expect, it } from "vitest";
import { linkWhatsApp, montarMensagem } from "./mensagem";
import type { Negocio } from "./tipos";

const base: Negocio = {
  id: "1",
  nome: "Clínica Patas",
  endereco: "",
  bairro: "Jardim da Penha",
  lat: 0,
  lng: 0,
  telefone: "(27) 99812-3344",
  tipoTelefone: "celular",
  whatsapp: "5527998123344",
  site: null,
  situacao: "sem_site",
  nota: 4.8,
  avaliacoes: 64,
  googleUrl: null,
};

describe("montarMensagem", () => {
  it("usa o nome, o bairro, a nota e o nicho", () => {
    const m = montarMensagem(base, "Clínica veterinária");
    expect(m).toMatch(/(Vi|Encontrei|Achei) a Clínica Patas no Google aqui em Jardim da Penha/);
    expect(m).toContain("nota 4,8 em 64 avaliações");
    expect(m).toContain("clínicas veterinárias");
    expect(m).toContain("ainda não têm um site");
  });

  it("muda a frase quando o negócio é só Instagram", () => {
    expect(montarMensagem({ ...base, situacao: "so_instagram" }, "Barbearia")).toContain("divulgam pelo Instagram");
  });

  it("não fala da nota quando há poucas avaliações", () => {
    expect(montarMensagem({ ...base, avaliacoes: 2 }, "Barbearia")).not.toContain("avaliações");
  });

  it("aceita uma mensagem própria", () => {
    expect(montarMensagem(base, "Barbearia", "Oi, {nome}!")).toBe("Oi, Clínica Patas!");
  });
});

describe("linkWhatsApp", () => {
  it("codifica o texto no link", () => {
    expect(linkWhatsApp("5527998123344", "Oi, tudo bem?")).toBe("https://wa.me/5527998123344?text=Oi%2C%20tudo%20bem%3F");
  });
});

describe("mensagem de retorno", () => {
  it("é curta, usa o nome e oferece parar de mandar", async () => {
    const { MODELO_RETORNO } = await import("./mensagem");
    const m = montarMensagem(base, "Clínica veterinária", MODELO_RETORNO);
    expect(m).toContain("site da Clínica Patas");
    expect(m).toContain("não receber mais mensagens");
    expect(m.length).toBeLessThan(320);
  });
});

describe("prévia na mensagem", () => {
  it("põe o link quando a prévia está publicada", () => {
    expect(montarMensagem(base, "Clínica veterinária", undefined, "https://x.app/p/abc")).toContain(
      "Fiz um rascunho rápido de como ficaria o site da Clínica Patas: https://x.app/p/abc",
    );
  });
  it("sem link, só oferece mandar um modelo", () => {
    expect(montarMensagem(base, "Clínica veterinária")).toContain("Posso te mandar um modelo de como ficaria o site da Clínica Patas?");
  });
});

describe("variar", () => {
  it("troca cada [a|b] por uma opção, sempre a mesma para o mesmo negócio", async () => {
    const { variar } = await import("./mensagem");
    const t = "[Oi|Olá], tudo [bem|certo]? {nome}";
    const a = variar(t, "x");
    expect(a).toMatch(/^(Oi|Olá), tudo (bem|certo)\? \{nome\}$/);
    expect(variar(t, "x")).toBe(a);
    const versoes = new Set(Array.from({ length: 30 }, (_, i) => variar(t, `id${i}`)));
    expect(versoes.size).toBeGreaterThan(1);
  });

  it("mantém colchetes sem barra", async () => {
    const { variar } = await import("./mensagem");
    expect(variar("veja [isto]", "x")).toBe("veja [isto]");
  });
});

describe("site fraco", () => {
  it("usa o motivo no gancho, com educação", () => {
    const m = montarMensagem(
      { ...base, situacao: "tem_site", site: "https://x", contatos: { emails: [], whatsapps: [], status: "ok", fraco: ["antigo", "sem_celular"] } },
      "Clínica veterinária",
    );
    expect(m).toContain("não se ajusta bem ao celular");
  });
});

describe("mensagem com diagnóstico", () => {
  it("leva os dois links, oferece parar e não promete resultado", async () => {
    const { MODELO_DIAGNOSTICO } = await import("./mensagem");
    for (const situacao of ["sem_site", "tem_site"] as const) {
      const m = montarMensagem({ ...base, situacao }, "Barbearia", MODELO_DIAGNOSTICO, "https://x.app/p/a", "https://x.app/d/b");
      expect(m).toContain("https://x.app/p/a");
      expect(m).toContain("https://x.app/d/b");
      expect(m).toContain("não receber mais mensagens");
      expect(m).not.toMatch(/mais (clientes|contatos|vendas)|primeir[ao] (página|lugar)|garant/i);
    }
  });
  it("sem link, a variável some", () => {
    expect(montarMensagem(base, "Barbearia", "Oi {diagnostico}!")).toBe("Oi !");
  });
});
