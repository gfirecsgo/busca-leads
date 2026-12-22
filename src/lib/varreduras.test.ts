import { describe, expect, it } from "vitest";
import { acharRepetida, limparAntigas, type Varredura } from "./varreduras";

const canaa = { lat: -20.3574, lng: -40.4376, nome: "Canaã, Viana - ES" };
const v = (x: Partial<Varredura>): Varredura => ({
  id: "1", nicho: "Barbearia", regiao: "Canaã, Viana", centro: canaa, raioKm: 1,
  quando: "2026-12-22T12:00:00Z", total: 11, semSite: 9, ...x,
});
// ~0,5 km ao norte e ~3 km ao norte
const perto = { ...canaa, lat: canaa.lat + 0.0045 };
const longe = { ...canaa, lat: canaa.lat + 0.027 };

describe("acharRepetida", () => {
  it("acha a mesma área do mesmo nicho", () => {
    expect(acharRepetida([v({})], "barbearia", canaa, 1)?.id).toBe("1");
  });
  it("aceita um raio menor dentro do antigo", () => {
    expect(acharRepetida([v({ raioKm: 2 })], "Barbearia", perto, 0.5)).toBeTruthy();
  });
  it("não avisa para outro nicho, área longe ou raio bem maior", () => {
    expect(acharRepetida([v({})], "Dentista", canaa, 1)).toBeUndefined();
    expect(acharRepetida([v({})], "Barbearia", longe, 1)).toBeUndefined();
    expect(acharRepetida([v({})], "Barbearia", canaa, 5)).toBeUndefined();
  });
  it("devolve a mais recente", () => {
    const h = [v({ id: "a", quando: "2026-12-01T00:00:00Z" }), v({ id: "b" })];
    expect(acharRepetida(h, "Barbearia", canaa, 1)?.id).toBe("b");
  });
});

describe("limparAntigas", () => {
  it("apaga os lugares depois de 30 dias e mantém o círculo", () => {
    const agora = new Date("2027-02-01T00:00:00Z").getTime();
    const [velha, nova] = limparAntigas(
      [v({ negocios: [] }), v({ id: "2", quando: "2027-01-20T00:00:00Z", negocios: [] })],
      agora,
    );
    expect(velha.negocios).toBeUndefined();
    expect(velha.centro).toEqual(canaa);
    expect(nova.negocios).toEqual([]);
  });
});
