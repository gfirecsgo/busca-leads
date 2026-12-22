import { lookup as resolver } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { createGunzip } from "node:zlib";

const LIMITE_BYTES = 1_500_000;
const MAX_DESVIOS = 5;

const internos = new BlockList();
for (const [rede, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 3],
] as const)
  internos.addSubnet(rede, bits, "ipv4");
// Teredo, documentação e 6to4: podem embrulhar um endereço interno
for (const [rede, bits] of [["2001::", 32], ["2001:db8::", 32], ["2002::", 16]] as const) internos.addSubnet(rede, bits, "ipv6");
const publicosV6 = new BlockList();
publicosV6.addSubnet("2000::", 3, "ipv6");

/** Só endereços da internet pública: nada deste computador nem da rede de casa. */
export function ipPublico(ip: string) {
  const tipo = isIP(ip);
  if (tipo === 4) return !internos.check(ip, "ipv4");
  if (tipo === 6) return publicosV6.check(ip, "ipv6") && !internos.check(ip, "ipv6");
  return false;
}

export function urlSegura(bruta: string, base?: string) {
  try {
    const u = new URL(bruta, base);
    if (!/^https?:$/.test(u.protocol) || !["", "80", "443"].includes(u.port)) return null;
    // endereço em número é conferido aqui; nome é conferido na hora de conectar
    const h = u.hostname.replace(/^\[|\]$/g, "");
    if (isIP(h) && !ipPublico(h)) return null;
    u.username = u.password = "";
    return u;
  } catch {
    return null;
  }
}

/** Confere o IP que o nome deu e conecta nesse mesmo IP: não dá para trocar no meio do caminho. */
export const resolverPublico: LookupFunction = (nome, opcoes, pronto) => {
  resolver(nome, { ...opcoes, all: true }, (erro, enderecos) => {
    if (erro) return pronto(erro, "", 0);
    if (!enderecos.length || !enderecos.every((e) => ipPublico(e.address)))
      return pronto(new Error("endereço interno recusado"), "", 0);
    if (opcoes.all) pronto(null, enderecos);
    else pronto(null, enderecos[0].address, enderecos[0].family);
  });
};

function pedir(u: URL, signal: AbortSignal) {
  return new Promise<http.IncomingMessage>((ok, falha) => {
    (u.protocol === "https:" ? https : http)
      .get(
        u,
        {
          signal,
          agent: false,
          lookup: resolverPublico,
          headers: {
            "User-Agent": "Mozilla/5.0 (compatible; RadarDeNegocios/1.0)",
            Accept: "text/html,application/xhtml+xml",
            "Accept-Language": "pt-BR,pt;q=0.9",
            "Accept-Encoding": "gzip",
          },
        },
        ok,
      )
      .on("error", falha);
  });
}

/** Baixa uma página da internet pública, conferindo cada desvio. Devolve null se não for HTML. */
export async function baixar(endereco: string) {
  const signal = AbortSignal.timeout(7000);
  let u = urlSegura(endereco);
  for (let i = 0; u && i <= MAX_DESVIOS; i++) {
    const r = await pedir(u, signal);
    const status = r.statusCode ?? 0;
    if (status >= 300 && status < 400 && r.headers.location) {
      r.destroy();
      u = urlSegura(r.headers.location, u.toString());
      continue;
    }
    if (status < 200 || status >= 300 || !(r.headers["content-type"] ?? "").includes("html")) {
      r.destroy();
      return null;
    }
    const gzip = /gzip/i.test(r.headers["content-encoding"] ?? "");
    const corpo = gzip ? r.on("error", (e) => corpo.destroy(e)).pipe(createGunzip()) : r;
    const partes: Buffer[] = [];
    let total = 0;
    try {
      for await (const parte of corpo) {
        partes.push(parte as Buffer);
        total += (parte as Buffer).length;
        if (total >= LIMITE_BYTES) break;
      }
    } finally {
      r.destroy();
    }
    return { html: new TextDecoder().decode(Buffer.concat(partes).subarray(0, LIMITE_BYTES)), final: u.toString() };
  }
  return null;
}
