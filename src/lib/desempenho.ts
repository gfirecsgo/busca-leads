import type { Lead, StatusLead } from "./tipos";

/** Números da Minha lista: quantos você chamou, quantos responderam e quantos fecharam. */
export type Numeros = { salvos: number; chamados: number; responderam: number; fechados: number; pararam: number };
export type LinhaGrupo = Numeros & { grupo: string };

const DEPOIS_DE_CHAMAR: StatusLead[] = ["enviado", "respondeu", "fechado", "nao_contatar"];

/** Chamado: já recebeu mensagem (ou está num status que só vem depois dela). */
export const foiChamado = (l: Lead) => !!l.enviadoEm || DEPOIS_DE_CHAMAR.includes(l.status);
/** Respondeu: marcou Respondeu ou Fechado. Quem pediu para parar conta à parte. */
export const respondeu = (l: Lead) => l.status === "respondeu" || l.status === "fechado";

export function contar(lista: Lead[]): Numeros {
  return {
    salvos: lista.length,
    chamados: lista.filter(foiChamado).length,
    responderam: lista.filter(respondeu).length,
    fechados: lista.filter((l) => l.status === "fechado").length,
    pararam: lista.filter((l) => l.status === "nao_contatar").length,
  };
}

/** Taxa em %, arredondada; null quando não dá para calcular. */
export function taxa(parte: number, todo: number) {
  return todo > 0 ? Math.round((parte / todo) * 100) : null;
}

export const bairroDe = (l: Lead) => (l.bairro || l.regiao || "Sem bairro").trim();

export function agrupar(lista: Lead[], chave: (l: Lead) => string): LinhaGrupo[] {
  const grupos = new Map<string, Lead[]>();
  for (const l of lista) {
    const k = chave(l);
    grupos.set(k, [...(grupos.get(k) ?? []), l]);
  }
  return [...grupos.entries()]
    .map(([grupo, ls]) => ({ grupo, ...contar(ls) }))
    .sort((a, b) => b.chamados - a.chamados || b.responderam - a.responderam || a.grupo.localeCompare(b.grupo, "pt-BR"));
}
