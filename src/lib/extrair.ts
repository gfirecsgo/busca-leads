import type { Contatos } from "./tipos";

// tamanhos com limite: um site malicioso não consegue travar o app com um texto gigante
const RE_EMAIL = /[a-z0-9._%+-]{1,64}@[a-z0-9.-]{1,190}\.[a-z]{2,24}/gi;
const EMAIL_LIXO = /\.(png|jpe?g|gif|webp|svg|css|js)$|sentry|wixpress|example\.|exemplo\.|seudominio|domain\.com|email\.com$|@2x/i;

function primeiro(html: string, re: RegExp, invalidos: RegExp) {
  for (const m of html.matchAll(re)) {
    const url = m[0].replace(/["'<>\\].*$/, "").replace(/[/?#]+$/, "");
    if (!invalidos.test(url)) return url.startsWith("http") ? url : "https://" + url;
  }
  return undefined;
}

export function normalizarWhats(d: string) {
  d = d.replace(/\D/g, "");
  if (d.length === 10 || d.length === 11) d = "55" + d;
  return d.length >= 12 && d.length <= 13 ? d : null;
}

/** Lê o HTML de um site (ou de uma página de links) e tira dele contatos e redes sociais. */
export function extrairContatos(html: string): Omit<Contatos, "status"> {
  const texto = html.replace(/&#64;|&commat;|\[at\]|\(at\)/gi, "@");
  const emails = [
    ...new Set(
      [...texto.matchAll(RE_EMAIL)]
        .map((m) => m[0].toLowerCase().replace(/^mailto:/, ""))
        .filter((e) => !EMAIL_LIXO.test(e)),
    ),
  ].slice(0, 5);

  const whatsapps = [
    ...new Set(
      [...html.matchAll(/(?:wa\.me\/|api\.whatsapp\.com\/send\/?\?phone=|whatsapp\.com\/send\?phone=)\+?(\d{10,13})/gi)]
        .map((m) => normalizarWhats(m[1]))
        .filter((x): x is string => !!x),
    ),
  ].slice(0, 3);

  return {
    emails,
    whatsapps,
    instagram: primeiro(
      html,
      /(?:https?:\/\/)?(?:www\.)?instagram\.com\/[A-Za-z0-9_.]+/gi,
      /instagram\.com\/(p|reel|reels|explore|accounts|stories|tv|sharer|share)(\/|$)/i,
    ),
    facebook: primeiro(
      html,
      /(?:https?:\/\/)?(?:www\.|m\.)?(?:facebook|fb)\.com\/[A-Za-z0-9_.\-/?=]+/gi,
      /sharer|share\.php|plugins|dialog|tr\?|\/events\/|\/groups\/|login|policies|facebook\.com\/(?:2008|pages\/?$)/i,
    ),
    tiktok: primeiro(html, /(?:https?:\/\/)?(?:www\.)?tiktok\.com\/@[A-Za-z0-9_.]+/gi, /^$/),
    linkedin: primeiro(html, /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/(?:company|in)\/[A-Za-z0-9_\-%]+/gi, /shareArticle/i),
    youtube: primeiro(html, /(?:https?:\/\/)?(?:www\.)?youtube\.com\/(?:@|channel\/|c\/|user\/)[A-Za-z0-9_\-]+/gi, /^$/),
  };
}

/** Acha o link da página de contato, se houver. */
export function linkContato(html: string, base: string) {
  const hostBase = new URL(base).host;
  for (const m of html.matchAll(/href=["']([^"']{0,300}(?:contato|contact|fale-conosco|sobre)[^"']{0,300})["']/gi)) {
    if (/^(mailto|tel|javascript):/i.test(m[1])) continue;
    try {
      const u = new URL(m[1], base);
      if (u.host === hostBase && /^https?:$/.test(u.protocol)) return u.toString();
    } catch {}
  }
  return null;
}
