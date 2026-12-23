import { describe, expect, it } from "vitest";
import { distanciaKm, quadradoEmVolta, raioValido, rotuloRaio, textoDistancia } from "./geo";

const canaa = { lat: -20.3574, lng: -40.4376 }; // Canaã, Viana - ES

describe("distanciaKm", () => {
  it("é zero no mesmo ponto", () => {
    expect(distanciaKm(canaa, canaa)).toBe(0);
  });
  it("mede 1 grau de latitude como uns 111 km", () => {
    expect(distanciaKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 })).toBeCloseTo(111.2, 0);
  });
  it("põe Camburi a mais de 10 km de Canaã", () => {
    expect(distanciaKm(canaa, { lat: -20.27, lng: -40.29 })).toBeGreaterThan(10);
  });
});

describe("quadradoEmVolta", () => {
  it("contém o círculo: os lados ficam a 1 km do centro", () => {
    const q = quadradoEmVolta(canaa, 1);
    expect(distanciaKm(canaa, { lat: q.high.latitude, lng: canaa.lng })).toBeCloseTo(1, 2);
    expect(distanciaKm(canaa, { lat: canaa.lat, lng: q.high.longitude })).toBeCloseTo(1, 2);
    expect(q.low.latitude).toBeLessThan(canaa.lat);
    expect(q.low.longitude).toBeLessThan(canaa.lng);
  });
});

describe("raioValido", () => {
  it("aceita os raios da lista", () => {
    expect(raioValido(0.5)).toBe(0.5);
    expect(raioValido(5)).toBe(5);
  });
  it("troca o resto pelo padrão de 1 km", () => {
    expect(raioValido(50)).toBe(1);
    expect(raioValido("2")).toBe(1);
    expect(raioValido(undefined)).toBe(1);
  });
});

describe("rotuloRaio", () => {
  it("escreve metros abaixo de 1 km", () => {
    expect(rotuloRaio(0.5)).toBe("500 m");
    expect(rotuloRaio(2)).toBe("2 km");
  });
});

describe("textoDistancia", () => {
  it("arredonda metros de 10 em 10 e usa vírgula nos km", () => {
    expect(textoDistancia(0.318)).toBe("320 m");
    expect(textoDistancia(0.997)).toBe("1 km");
    expect(textoDistancia(1.24)).toBe("1,2 km");
  });
});
