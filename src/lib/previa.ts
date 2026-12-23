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

/** Número do jeito que o wa.me pede: com + ou 00 vale o país escrito; sem isso, é brasileiro e ganha o 55. */
export function whatsComDdi(s: string) {
  const d = soDigitos(s);
  if (/^\s*\+/.test(s)) return d;
  if (d.startsWith("00")) return d.slice(2);
  if (!d) return "";
  return d.startsWith("55") && d.length >= 12 ? d : `55${d}`;
}

/** Tira só o usuário, venha ele como link, @usuario ou usuario. */
export function usuarioInstagram(s: unknown) {
  if (typeof s !== "string") return undefined;
  const u = s.trim().replace(/^(?:https?:\/\/)?(?:www\.)?instagram\.com\//i, "").replace(/^@/, "").replace(/[/?#].*$/, "");
  return /^(?=.*[A-Za-z0-9_])[A-Za-z0-9_.]{1,30}$/.test(u) ? u : undefined;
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
  const insta = usuarioInstagram(n.contatos?.instagram);
  if (insta) d.i = insta;
  if (de?.nome.trim()) d.dn = de.nome.trim();
  if (de?.whatsapp && whatsComDdi(de.whatsapp)) d.dw = whatsComDdi(de.whatsapp);
  return d;
}

export const codificar = (d: object) => b64url.de(JSON.stringify(d));

/** Texto curto, de uma linha, sem links nem caracteres invisíveis. */
export function texto(v: unknown, max: number) {
  if (typeof v !== "string") return undefined;
  const limpo = v.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, " ").replace(/\s+/g, " ").trim();
  if (!limpo || /:\/\/|www\./i.test(limpo)) return undefined;
  return limpo.length > max ? `${limpo.slice(0, max - 1).trim()}…` : limpo;
}

const numeroBr = (v: unknown) => (typeof v === "string" && /^55\d{10,11}$/.test(v) ? v : undefined);
/** O seu número pode ser de qualquer país: de 8 a 15 dígitos, com o código do país. */
const numeroComPais = (v: unknown) => (typeof v === "string" && /^[1-9]\d{7,14}$/.test(v) ? v : undefined);

/** O link é público e qualquer um pode montar um: só passa o que o app teria escrito. */
export function decodificar(codigo: string): DadosPrevia | null {
  const d = abrirCodigo(codigo);
  return d && limparPrevia(d);
}

/** Abre o texto do link, sem confiar no que veio dentro. */
export function abrirCodigo(codigo: string): Record<string, unknown> | null {
  if (codigo.length > 3000) return null;
  try {
    const d: unknown = JSON.parse(b64url.para(codigo));
    return d && typeof d === "object" ? (d as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function limparPrevia(d: Record<string, unknown>): DadosPrevia | null {
  const n = texto(d.n, 120);
  const nicho = NICHOS.find((x) => x.nome === d.c);
  if (!n || !nicho) return null;
  const limpo: DadosPrevia = { n, c: nicho.nome };
  const b = texto(d.b, 80);
  if (b) limpo.b = b;
  const w = numeroBr(d.w);
  if (w) limpo.w = w;
  if (typeof d.r === "number" && d.r >= 1 && d.r <= 5 && Number.isInteger(d.a) && (d.a as number) > 0) {
    limpo.r = d.r;
    limpo.a = d.a as number;
  }
  const i = usuarioInstagram(d.i);
  if (i) limpo.i = i;
  const dn = texto(d.dn, 60);
  if (dn) limpo.dn = dn;
  const dw = numeroComPais(d.dw);
  if (dw) limpo.dw = dw;
  return limpo;
}

export function linkPrevia(base: string, d: DadosPrevia) {
  return `${base.replace(/\/$/, "")}/p/${codificar(d)}`;
}

export const grupoDe = (nicho: string) =>
  NICHOS.find((x) => x.nome.toLowerCase() === nicho.toLowerCase())?.grupo ?? "Serviços";
