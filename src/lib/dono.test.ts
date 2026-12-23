import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "@/proxy";
import { POST as buscar } from "@/app/api/buscar/route";
import { POST as enriquecer } from "@/app/api/enriquecer/route";
import { POST as local } from "@/app/api/local/route";

const TOKEN = "aaa.bbb.ccc";
const pedido = (cabecalhos: Record<string, string> = {}) =>
  new Request("https://radar.exemplo/api/buscar", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...cabecalhos },
    body: JSON.stringify({ nicho: "Barbearia", regiao: "Canaã, Viana", sites: [] }),
  });
const logado = { Authorization: `Bearer ${TOKEN}` };
const rotas = { buscar, enriquecer, local };

const rede = vi.fn<typeof fetch>();
beforeEach(() => {
  rede.mockReset();
  vi.stubGlobal("fetch", rede);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("COM_LOGIN", "1");
  vi.stubEnv("GOOGLE_MAPS_API_KEY", "chave-de-teste");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://banco.exemplo");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publica");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("rotas da API publicadas com login", () => {
  it("toda rota da pasta api passa pela conferência do dono", () => {
    const base = join(process.cwd(), "src/app/api");
    const pastas = readdirSync(base);
    expect(pastas.sort()).toEqual(Object.keys(rotas).sort());
    for (const p of pastas) {
      const metodos = readFileSync(join(base, p, "route.ts"), "utf8").match(/^export (?:const|async function|function) \w+.*$/gm) ?? [];
      expect(metodos.length).toBeGreaterThan(0);
      for (const m of metodos) expect(m).toContain("= soDono(");
    }
  });

  for (const [nome, rota] of Object.entries(rotas)) {
    it(`${nome}: sem login recusa sem chamar ninguém`, async () => {
      for (const c of [{}, { Authorization: "Bearer " }, { Authorization: "Basic x" }] as Record<string, string>[])
        expect((await rota(pedido(c))).status).toBe(401);
      expect(rede).not.toHaveBeenCalled();
    });
    it(`${nome}: login de outra pessoa é recusado antes do Google`, async () => {
      rede.mockResolvedValue(Response.json(false));
      expect((await rota(pedido(logado))).status).toBe(403);
      expect(rede).toHaveBeenCalledTimes(1);
      expect(String(rede.mock.calls[0][0])).toBe("https://banco.exemplo/rest/v1/rpc/e_dono");
    });
  }

  it("login vencido, banco fora do ar ou resposta estranha: recusa", async () => {
    rede.mockResolvedValueOnce(new Response("{}", { status: 401 }));
    expect((await buscar(pedido(logado))).status).toBe(401);
    rede.mockRejectedValueOnce(new Error("sem rede"));
    expect((await buscar(pedido(logado))).status).toBe(503);
    rede.mockResolvedValueOnce(Response.json("true"));
    expect((await buscar(pedido(logado))).status).toBe(403);
    expect(rede).toHaveBeenCalledTimes(3);
  });
  it("sem o Supabase configurado, recusa", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect((await buscar(pedido(logado))).status).toBe(503);
    expect(rede).not.toHaveBeenCalled();
  });
  it("o dono passa", async () => {
    rede.mockResolvedValue(Response.json(true));
    const r = await enriquecer(pedido(logado));
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ contatos: {} });
  });
  it("sem COM_LOGIN (no computador) segue como antes", async () => {
    vi.stubEnv("COM_LOGIN", "");
    expect((await enriquecer(pedido())).status).toBe(200);
    expect(rede).not.toHaveBeenCalled();
  });
});

describe("proxy", () => {
  const ir = (caminho: string, host = "radar.exemplo") =>
    proxy(new NextRequest(`https://${host}${caminho}`, { headers: { host } }));
  it("com login: abre a tela, os links de clientes e deixa a rota conferir o dono", () => {
    for (const c of ["/", "/p/abc", "/d/abc", "/api/buscar"]) expect(ir(c).status).toBe(200);
    expect(ir("/").headers.get("x-robots-tag")).toBe("noindex");
  });
  it("SO_PREVIA continua fechando tudo menos os links de clientes, mesmo com COM_LOGIN", () => {
    vi.stubEnv("SO_PREVIA", "1");
    expect(ir("/").status).toBe(404);
    expect(ir("/api/buscar").status).toBe(404);
    expect(ir("/p/abc").status).toBe(200);
    expect(ir("/d/abc").status).toBe(200);
  });
  it("publicado sem COM_LOGIN, a API fica fechada", () => {
    vi.stubEnv("COM_LOGIN", "");
    expect(ir("/api/buscar").status).toBe(403);
    expect(ir("/api/buscar", "localhost:3000").status).toBe(200);
  });
});
