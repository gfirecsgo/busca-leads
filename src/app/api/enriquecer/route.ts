import type { Contatos } from "@/lib/tipos";
import { extrairContatos, linkContato } from "@/lib/extrair";

const LIMITE_BYTES = 1_500_000;

function urlSegura(bruta: string) {
  try {
    const u = new URL(bruta);
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname;
    // não deixa a rota virar porta para a rede interna
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^[\d.]+$/.test(h) || h.includes(":")) return null;
    return u;
  } catch {
    return null;
  }
}

async function baixar(url: string) {
  const r = await fetch(url, {
    redirect: "follow",
    signal: AbortSignal.timeout(7000),
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; RadarDeNegocios/1.0)",
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "pt-BR,pt;q=0.9",
    },
  });
  if (!r.ok || !(r.headers.get("content-type") ?? "").includes("html")) return null;
  const leitor = r.body?.getReader();
  if (!leitor) return null;
  const partes: Uint8Array[] = [];
  let total = 0;
  while (total < LIMITE_BYTES) {
    const { done, value } = await leitor.read();
    if (done) break;
    partes.push(value);
    total += value.length;
  }
  leitor.cancel().catch(() => {});
  return { html: new TextDecoder().decode(Buffer.concat(partes)), final: r.url };
}

function juntar(a: Omit<Contatos, "status">, b: Omit<Contatos, "status">) {
  return {
    emails: [...new Set([...a.emails, ...b.emails])].slice(0, 5),
    whatsapps: [...new Set([...a.whatsapps, ...b.whatsapps])].slice(0, 3),
    instagram: a.instagram ?? b.instagram,
    facebook: a.facebook ?? b.facebook,
    tiktok: a.tiktok ?? b.tiktok,
    linkedin: a.linkedin ?? b.linkedin,
    youtube: a.youtube ?? b.youtube,
  };
}

async function enriquecer(site: string): Promise<Contatos> {
  const u = urlSegura(site);
  if (!u) return { emails: [], whatsapps: [], status: "falhou" };
  // Instagram e Facebook não deixam ler a página sem login: o próprio link já é o contato
  const host = u.hostname.replace(/^www\./, "");
  if (host.endsWith("instagram.com")) return { emails: [], whatsapps: [], instagram: u.toString(), status: "ok" };
  if (host.endsWith("facebook.com")) return { emails: [], whatsapps: [], facebook: u.toString(), status: "ok" };
  try {
    const p = await baixar(u.toString());
    if (!p) return { emails: [], whatsapps: [], status: "falhou" };
    let c = extrairContatos(p.html);
    const contato = linkContato(p.html, p.final);
    if (contato && (!c.emails.length || !c.whatsapps.length)) {
      const p2 = await baixar(contato).catch(() => null);
      if (p2) c = juntar(c, extrairContatos(p2.html));
    }
    return { ...c, status: "ok" };
  } catch {
    return { emails: [], whatsapps: [], status: "falhou" };
  }
}

export async function POST(req: Request) {
  const { sites } = (await req.json()) as { sites?: { id: string; url: string }[] };
  if (!Array.isArray(sites)) return Response.json({ erro: "Nada para ler." }, { status: 400 });
  const lista = sites.slice(0, 20);
  const resultados = await Promise.all(lista.map(async (s) => [s.id, await enriquecer(s.url)] as const));
  return Response.json({ contatos: Object.fromEntries(resultados) });
}
