import { describe, expect, it } from "vitest";
import { classificarSite, classificarTelefone, semSiteProprio } from "./classificar";

describe("classificarSite", () => {
  it.each([
    [null, "sem_site"],
    ["", "sem_site"],
    ["https://www.instagram.com/clinicapatas/", "so_instagram"],
    ["https://facebook.com/clinicapatas", "so_facebook"],
    ["https://m.facebook.com/clinicapatas", "so_facebook"],
    ["https://wa.me/5527999998888", "so_whatsapp"],
    ["https://api.whatsapp.com/send?phone=5527999998888", "so_whatsapp"],
    ["https://linktr.ee/clinicapatas", "provisorio"],
    ["https://sites.google.com/view/clinicapatas", "provisorio"],
    ["https://clinicapatas.wixsite.com/home", "provisorio"],
    ["https://clinicapatas.business.site", "provisorio"],
    ["https://www.clinicapatas.com.br", "tem_site"],
    ["https://CLINICAPATAS.COM.BR/contato", "tem_site"],
  ] as const)("%s → %s", (url, esperado) => {
    expect(classificarSite(url)).toBe(esperado);
  });

  it("só site próprio deixa de ser lead quente", () => {
    expect(semSiteProprio("tem_site")).toBe(false);
    expect(semSiteProprio("so_instagram")).toBe(true);
    expect(semSiteProprio("provisorio")).toBe(true);
  });
});

describe("classificarTelefone", () => {
  it("celular com DDD vira WhatsApp com 55", () => {
    expect(classificarTelefone("(27) 99812-3344")).toEqual({ tipo: "celular", whatsapp: "5527998123344" });
  });

  it("aceita número internacional", () => {
    expect(classificarTelefone("+55 11 98765-4321")).toEqual({ tipo: "celular", whatsapp: "5511987654321" });
  });

  it("fixo ainda ganha link, porque muitos usam WhatsApp Business no fixo", () => {
    expect(classificarTelefone("(27) 3325-1100")).toEqual({ tipo: "fixo", whatsapp: "552733251100" });
  });

  it("aceita zero na frente do DDD", () => {
    expect(classificarTelefone("027 3325-1100").tipo).toBe("fixo");
  });

  it("0800 e números curtos não viram WhatsApp", () => {
    expect(classificarTelefone("0800 123 4567")).toEqual({ tipo: "outro", whatsapp: null });
    expect(classificarTelefone("4004-0001")).toEqual({ tipo: "outro", whatsapp: null });
  });

  it("sem telefone", () => {
    expect(classificarTelefone(null)).toEqual({ tipo: "nenhum", whatsapp: null });
  });
});
