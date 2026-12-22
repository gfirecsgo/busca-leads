import { describe, expect, it } from "vitest";
import { avaliarSite, corDe, motivoDaCor } from "./qualidade";

const bom = `<html><head><meta name="viewport" content="width=device-width"></head><body>© 2025 Clínica</body></html>`;

describe("avaliarSite", () => {
  it("site moderno não tem motivo", () => {
    expect(avaliarSite(bom, "https://x.com.br/", 2026)).toEqual({ fraco: [], anoSite: 2025 });
  });
  it("acha os sinais de site fraco", () => {
    const r = avaliarSite("<p>Copyright &copy; 2012 - 2017 Clínica</p>", "http://x.com.br/", 2026);
    expect(r.fraco).toEqual(["sem_celular", "sem_https", "antigo"]);
    expect(r.anoSite).toBe(2017);
  });
  it("ignora ano futuro e texto sem ©", () => {
    expect(avaliarSite(`${bom} fundada em 1998 © 2099`, "https://x", 2026).fraco).toEqual([]);
  });
});

describe("corDe", () => {
  it("classifica", () => {
    expect(corDe({ situacao: "sem_site" })).toBe("verde");
    expect(corDe({ situacao: "so_instagram" })).toBe("verde");
    expect(corDe({ situacao: "provisorio" })).toBe("laranja");
    expect(corDe({ situacao: "tem_site", contatos: { emails: [], whatsapps: [], status: "falhou" } })).toBe("cinza");
    expect(corDe({ situacao: "tem_site", contatos: { emails: [], whatsapps: [], status: "ok", fraco: [] } })).toBe("vermelho");
    const fraco = { situacao: "tem_site" as const, contatos: { emails: [], whatsapps: [], status: "ok" as const, fraco: ["antigo" as const], anoSite: 2016 } };
    expect(corDe(fraco)).toBe("laranja");
    expect(motivoDaCor(fraco)).toBe("parado desde 2016");
  });
});
