import { describe, expect, it } from "vitest";
import { extrairContatos, linkContato, normalizarWhats } from "./extrair";

const html = `
<html>
  <a href="https://www.instagram.com/p/abc123/">post</a>
  <a href="https://www.instagram.com/clinicapatas/">Instagram</a>
  <a href="https://www.facebook.com/sharer.php?u=x">compartilhar</a>
  <a href="https://facebook.com/clinicapatas">Facebook</a>
  <a href="https://api.whatsapp.com/send?phone=5527998887766&text=oi">WhatsApp</a>
  <a href="https://wa.me/27998887766">WhatsApp de novo</a>
  <a href="mailto:contato@clinicapatas.com.br">e-mail</a>
  <img src="logo@2x.png"> atendimento&#64;clinicapatas.com.br
  <a href="https://www.tiktok.com/@clinicapatas">TikTok</a>
  <a href="https://br.linkedin.com/company/clinica-patas">LinkedIn</a>
  <a href="https://www.youtube.com/@clinicapatas">YouTube</a>
  <a href="mailto:contato@exemplo.com">exemplo</a>
</html>`;

describe("extrairContatos", () => {
  const c = extrairContatos(html);

  it("acha os e-mails, inclusive o escrito com &#64;, e ignora lixo", () => {
    expect(c.emails).toEqual(["contato@clinicapatas.com.br", "atendimento@clinicapatas.com.br"]);
  });

  it("junta os links de WhatsApp repetidos num número só", () => {
    expect(c.whatsapps).toEqual(["5527998887766"]);
  });

  it("pega o perfil e não o post nem o botão de compartilhar", () => {
    expect(c.instagram).toBe("https://www.instagram.com/clinicapatas");
    expect(c.facebook).toBe("https://facebook.com/clinicapatas");
  });

  it("pega as outras redes", () => {
    expect(c.tiktok).toBe("https://www.tiktok.com/@clinicapatas");
    expect(c.linkedin).toBe("https://br.linkedin.com/company/clinica-patas");
    expect(c.youtube).toBe("https://www.youtube.com/@clinicapatas");
  });

  it("página sem contatos volta vazia", () => {
    expect(extrairContatos("<p>Olá</p>")).toMatchObject({ emails: [], whatsapps: [], instagram: undefined });
  });
});

describe("normalizarWhats", () => {
  it("coloca 55 quando falta e recusa números inválidos", () => {
    expect(normalizarWhats("27998887766")).toBe("5527998887766");
    expect(normalizarWhats("+55 (27) 99888-7766")).toBe("5527998887766");
    expect(normalizarWhats("123")).toBeNull();
  });
});

describe("linkContato", () => {
  it("acha a página de contato do mesmo site e pula o mailto", () => {
    const h = `<a href="mailto:contato@x.com">x</a><a href="/fale-conosco">Fale conosco</a>`;
    expect(linkContato(h, "https://clinicapatas.com.br/")).toBe("https://clinicapatas.com.br/fale-conosco");
  });

  it("ignora contato em outro site", () => {
    expect(linkContato(`<a href="https://outro.com/contato">x</a>`, "https://clinicapatas.com.br/")).toBeNull();
  });
});
