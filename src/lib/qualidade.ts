import type { Contatos, MotivoFraco, Negocio } from "./tipos";

/** Anos sem atualizar o "©" do rodapé a partir dos quais o site parece abandonado. */
export const ANOS_ANTIGO = 4;

/**
 * Olha o HTML de um site e diz o que ele tem de fraco, só com sinais objetivos:
 * sem https, sem ajuste para celular (sem a tag viewport) e "©" antigo no rodapé.
 */
export function avaliarSite(html: string, urlFinal: string, anoAtual = new Date().getFullYear()) {
  const fraco: MotivoFraco[] = [];
  if (!/<meta[^>]{0,200}name\s*=\s*["']?viewport/i.test(html)) fraco.push("sem_celular");
  if (/^http:/i.test(urlFinal)) fraco.push("sem_https");
  let anoSite: number | undefined;
  for (const m of html.matchAll(/(?:©|&copy;|&#169;|copyright)[^0-9<]{0,30}((?:19|20)\d{2})(?:\s*[-–]\s*((?:19|20)\d{2}))?/gi)) {
    const ano = Number(m[2] ?? m[1]);
    if (ano <= anoAtual && (!anoSite || ano > anoSite)) anoSite = ano;
  }
  if (anoSite && anoAtual - anoSite >= ANOS_ANTIGO) fraco.push("antigo");
  return { fraco, anoSite };
}

export type Cor = "verde" | "laranja" | "vermelho" | "cinza";

/** Verde: não tem site próprio. Laranja: site fraco. Vermelho: site que parece bom. Cinza: ainda não deu para ver. */
export function corDe(n: Pick<Negocio, "situacao"> & { contatos?: Contatos }): Cor {
  if (n.situacao === "provisorio") return "laranja";
  if (n.situacao !== "tem_site") return "verde";
  const c = n.contatos;
  if (!c || c.status !== "ok" || !c.fraco) return "cinza";
  return c.fraco.length ? "laranja" : "vermelho";
}

export const ORDEM_COR: Record<Cor, number> = { verde: 0, laranja: 1, cinza: 2, vermelho: 3 };

const TEXTO_MOTIVO: Record<MotivoFraco, string> = {
  sem_celular: "não se ajusta ao celular",
  sem_https: "sem cadeado (não seguro)",
  antigo: "parado há anos",
};

/** O porquê da cor, para mostrar junto da etiqueta. */
export function motivoDaCor(n: Pick<Negocio, "situacao"> & { contatos?: Contatos }): string | null {
  const cor = corDe(n);
  if (n.situacao === "provisorio") return "página provisória, não é um site próprio";
  if (cor === "laranja")
    return n.contatos!.fraco!
      .map((m) => (m === "antigo" && n.contatos?.anoSite ? `parado desde ${n.contatos.anoSite}` : TEXTO_MOTIVO[m]))
      .join(", ");
  if (cor === "vermelho") return "site parece bom";
  if (cor === "cinza") return n.contatos?.status === "pendente" ? "conferindo o site…" : "site não verificado";
  return null;
}

export const ROTULO_COR: Record<Cor, string> = {
  verde: "Sem site",
  laranja: "Site fraco",
  vermelho: "Tem site bom",
  cinza: "Tem site",
};
