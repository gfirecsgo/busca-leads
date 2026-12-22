import { afterEach, describe, expect, it, vi } from "vitest";
import { acharLocal, nomeDoLocal } from "./local";

describe("nomeDoLocal", () => {
  it("junta bairro, cidade e estado", () => {
    expect(
      nomeDoLocal({ lat: "0", lon: "0", address: { suburb: "Canaã", city: "Viana", "ISO3166-2-lvl4": "BR-ES" } }),
    ).toBe("Canaã, Viana - ES");
  });
  it("não repete quando o bairro tem o nome da cidade", () => {
    expect(nomeDoLocal({ lat: "0", lon: "0", name: "Viana", address: { town: "Viana" } })).toBe("Viana");
  });
});

describe("acharLocal", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("pergunta uma vez só para o mesmo texto", async () => {
    const f = vi.fn(async () =>
      Response.json([{ lat: "-20.36", lon: "-40.38", address: { suburb: "Canaã", city: "Viana", "ISO3166-2-lvl4": "BR-ES" } }]),
    );
    vi.stubGlobal("fetch", f);
    const a = await acharLocal("Canaã, Viana");
    const b = await acharLocal("  canaã, viana ");
    expect(a).toEqual({ lat: -20.36, lng: -40.38, nome: "Canaã, Viana - ES" });
    expect(b).toEqual(a);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("devolve null quando não acha o lugar", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([])));
    expect(await acharLocal("lugar que não existe xyz")).toBeNull();
  });
});
