import { describe, expect, it } from "vitest";
import { podeUsarApi } from "./acesso";

const h = (x: Record<string, string>) => new Headers(x);

describe("acesso à API", () => {
  it("aceita a própria tela do app", () => {
    expect(podeUsarApi(h({ host: "localhost:3000", origin: "http://localhost:3000", "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(podeUsarApi(h({ host: "127.0.0.1:3000" }))).toBe(true);
    expect(podeUsarApi(h({ host: "[::1]:3000" }))).toBe(true);
  });
  it("recusa outro site", () => {
    expect(podeUsarApi(h({ host: "localhost:3000", origin: "https://outro.com" }))).toBe(false);
    expect(podeUsarApi(h({ host: "localhost:3000", origin: "http://localhost:4000" }))).toBe(false);
    expect(podeUsarApi(h({ host: "localhost:3000", origin: "null" }))).toBe(false);
    expect(podeUsarApi(h({ host: "localhost:3000", "sec-fetch-site": "cross-site" }))).toBe(false);
  });
  it("recusa domínio desconhecido, mesmo com a origem igual", () => {
    expect(podeUsarApi(h({ host: "outro.com:3000", origin: "http://outro.com:3000" }))).toBe(false);
    expect(podeUsarApi(h({ host: "localhost.outro.com" }))).toBe(false);
    expect(podeUsarApi(h({}))).toBe(false);
  });
  it("aceita os endereços liberados na configuração", () => {
    expect(podeUsarApi(h({ host: "meu-app.com", origin: "https://meu-app.com" }), "x.com, Meu-App.com")).toBe(true);
  });
});
