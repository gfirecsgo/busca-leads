import type { Contatos } from "@/lib/tipos";
import { soDono } from "@/lib/dono";
import { baixar, urlSegura } from "@/lib/baixar";
import { extrairContatos, linkContato } from "@/lib/extrair";
import { avaliarSite } from "@/lib/qualidade";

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
  if (/(^|\.)instagram\.com$/.test(host)) return { emails: [], whatsapps: [], instagram: u.toString(), status: "ok" };
  if (/(^|\.)facebook\.com$/.test(host)) return { emails: [], whatsapps: [], facebook: u.toString(), status: "ok" };
  try {
    const p = await baixar(u.toString());
    if (!p) return { emails: [], whatsapps: [], status: "falhou" };
    const qualidade = avaliarSite(p.html, p.final);
    let c = extrairContatos(p.html);
    const contato = linkContato(p.html, p.final);
    if (contato && (!c.emails.length || !c.whatsapps.length)) {
      const p2 = await baixar(contato).catch(() => null);
      if (p2) c = juntar(c, extrairContatos(p2.html));
    }
    return { ...c, ...qualidade, status: "ok" };
  } catch {
    return { emails: [], whatsapps: [], status: "falhou" };
  }
}

export const POST = soDono(async (req) => {
  const { sites } = (await req.json()) as { sites?: { id: string; url: string }[] };
  if (!Array.isArray(sites)) return Response.json({ erro: "Nada para ler." }, { status: 400 });
  const lista = sites.slice(0, 20);
  const resultados = await Promise.all(lista.map(async (s) => [s.id, await enriquecer(s.url)] as const));
  return Response.json({ contatos: Object.fromEntries(resultados) });
});
