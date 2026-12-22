import { describe, expect, it } from "vitest";
import { mesclar, type LinhaNuvem } from "./nuvem";
import type { Lead } from "./tipos";

const lead = (id: string, x: Partial<Lead> = {}): Lead =>
  ({ id, nome: id, status: "novo", salvoEm: "2026-12-20T00:00:00Z", ...x }) as Lead;
const linha = (l: Lead, x: Partial<LinhaNuvem> = {}): LinhaNuvem => ({
  id: l.id, dados: l, removido: false, atualizado_em: l.atualizadoEm ?? l.salvoEm, ...x,
});

describe("mesclar", () => {
  it("leva para a nuvem tudo o que só existe no navegador, sem perder nada", () => {
    const { lista, subir } = mesclar([lead("a"), lead("b")], []);
    expect(lista.map((l) => l.id)).toEqual(["a", "b"]);
    expect(subir.map((l) => l.id)).toEqual(["a", "b"]);
  });
  it("traz o que veio de outro aparelho", () => {
    const { lista, subir } = mesclar([], [linha(lead("c"))]);
    expect(lista.map((l) => l.id)).toEqual(["c"]);
    expect(subir).toEqual([]);
  });
  it("fica com a versão mudada por último", () => {
    const aqui = lead("a", { status: "enviado", atualizadoEm: "2026-12-22T10:00:00Z" });
    const la = lead("a", { status: "respondeu", atualizadoEm: "2026-12-22T11:00:00Z" });
    expect(mesclar([aqui], [linha(la)]).lista[0].status).toBe("respondeu");
    const r = mesclar([{ ...aqui, atualizadoEm: "2026-12-22T12:00:00Z" }], [linha(la)]);
    expect(r.lista[0].status).toBe("enviado");
    expect(r.subir).toHaveLength(1);
  });
  it("respeita o que foi tirado da lista em outro aparelho", () => {
    const l = lead("a");
    const { lista } = mesclar([l], [linha(l, { removido: true, atualizado_em: "2026-12-22T00:00:00Z" })]);
    expect(lista).toEqual([]);
  });
});
