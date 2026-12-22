import { NICHOS } from "./nichos";
import type { Negocio } from "./tipos";

/** Tudo o que a página da prévia mostra vai no próprio link: nada fica guardado em servidor. */
export type DadosPrevia = {
  /** nome do negócio */
  n: string;
  /** nicho */
  c: string;
  /** bairro */
  b?: string;
  /** WhatsApp do negócio, só dígitos */
  w?: string;
  /** nota e número de avaliações no Google */
  r?: number;
  a?: number;
  /** Instagram do negócio */
  i?: string;
  /** quem mandou a proposta: nome e WhatsApp */
  dn?: string;
  dw?: string;
};

export type Remetente = { nome: string; whatsapp: string };

const b64url = {
  de: (s: string) => {
    const bytes = new TextEncoder().encode(s);
    let bin = "";
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  para: (s: string) => {
    const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  },
};

export const soDigitos = (s: string) => s.replace(/\D/g, "");

/** Número brasileiro com 55 na frente, do jeito que o wa.me pede. */
export function whatsComDdi(s: string) {
  const d = soDigitos(s);
  if (!d) return "";
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
}

export function montarDadosPrevia(n: Negocio, nicho: string, de?: Remetente | null): DadosPrevia {
  const whats = n.whatsapp ?? n.contatos?.whatsapps[0];
  const d: DadosPrevia = { n: n.nome, c: nicho };
  if (n.bairro) d.b = n.bairro;
  if (whats) d.w = whats;
  if (n.nota && n.avaliacoes >= 5) {
    d.r = n.nota;
    d.a = n.avaliacoes;
  }
  if (n.contatos?.instagram) d.i = n.contatos.instagram;
  if (de?.nome.trim()) d.dn = de.nome.trim();
  if (de?.whatsapp && whatsComDdi(de.whatsapp)) d.dw = whatsComDdi(de.whatsapp);
  return d;
}

export const codificar = (d: DadosPrevia) => b64url.de(JSON.stringify(d));

export function decodificar(codigo: string): DadosPrevia | null {
  try {
    const d = JSON.parse(b64url.para(codigo));
    if (typeof d?.n !== "string" || typeof d?.c !== "string" || !d.n.trim()) return null;
    return d;
  } catch {
    return null;
  }
}

export function linkPrevia(base: string, d: DadosPrevia) {
  return `${base.replace(/\/$/, "")}/p/${codificar(d)}`;
}

export const grupoDe = (nicho: string) =>
  NICHOS.find((x) => x.nome.toLowerCase() === nicho.toLowerCase())?.grupo ?? "Serviços";
