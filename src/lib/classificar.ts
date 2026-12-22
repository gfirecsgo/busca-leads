import type { Situacao, TipoTelefone } from "./tipos";

const PROVISORIOS = [
  "linktr.ee",
  "linktree",
  "linkbio",
  "lnk.bio",
  "beacons.ai",
  "bio.site",
  "carrd.co",
  "sites.google.com",
  "business.site",
  "negocio.site",
  "wixsite.com",
  "webnode",
  "blogspot.",
  "wordpress.com",
  "ifood.com.br",
  "goomer",
  "anota.ai",
  "cardapio",
  "doctoralia",
  "booksy",
  "agendor",
  "trinks.com",
  "taplink",
  "linkme",
  "bit.ly",
];

export function classificarSite(url: string | null | undefined): Situacao {
  if (!url) return "sem_site";
  const u = url.toLowerCase();
  if (u.includes("instagram.com")) return "so_instagram";
  if (u.includes("facebook.com") || u.includes("fb.com")) return "so_facebook";
  if (u.includes("wa.me") || u.includes("whatsapp.com")) return "so_whatsapp";
  if (PROVISORIOS.some((p) => u.includes(p))) return "provisorio";
  return "tem_site";
}

export const semSiteProprio = (s: Situacao) => s !== "tem_site";

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  sem_site: "Sem site",
  so_instagram: "Só Instagram",
  so_facebook: "Só Facebook",
  so_whatsapp: "Só WhatsApp",
  provisorio: "Site provisório",
  tem_site: "Tem site",
};

/** Números brasileiros: celular tem 9 dígitos começando com 9 depois do DDD. */
export function classificarTelefone(tel: string | null | undefined): {
  tipo: TipoTelefone;
  whatsapp: string | null;
} {
  if (!tel) return { tipo: "nenhum", whatsapp: null };
  let d = tel.replace(/\D/g, "");
  if (d.startsWith("0800") || d.startsWith("300") || d.startsWith("400")) {
    return { tipo: "outro", whatsapp: null };
  }
  if (d.startsWith("55") && d.length >= 12) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 11 && d[2] === "9") return { tipo: "celular", whatsapp: "55" + d };
  if (d.length === 10) {
    // fixo; muitos negócios usam WhatsApp Business no fixo, então ainda oferecemos o link
    return { tipo: "fixo", whatsapp: "55" + d };
  }
  return { tipo: "outro", whatsapp: null };
}
