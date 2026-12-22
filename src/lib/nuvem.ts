import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Lead } from "./tipos";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Sem as duas variáveis, o app guarda a lista só no navegador, como antes. */
export const nuvem: SupabaseClient | null = url && chave ? createClient(url, chave) : null;

export type LinhaNuvem = { id: string; dados: Partial<Lead>; removido: boolean; atualizado_em: string };

/**
 * Campos que vêm do Google. Os termos do Google Maps Platform só deixam guardar o
 * place ID, então eles ficam só no navegador e não sobem para a nuvem.
 */
const DO_GOOGLE = [
  "nome", "endereco", "bairro", "lat", "lng", "telefone", "tipoTelefone",
  "whatsapp", "site", "nota", "avaliacoes", "googleUrl",
] as const;

/** O que sobe: o place ID e o que é seu (nicho, status, datas, anotações, contatos lidos do site). */
export function paraNuvem(l: Lead): Partial<Lead> {
  const d: Partial<Lead> = { ...l };
  for (const k of DO_GOOGLE) delete d[k];
  return d;
}

/** Um contato que só existe na nuvem (outro aparelho, navegador limpo): o nome se vê no Google Maps. */
export function daNuvem(d: Partial<Lead> & { id: string }, local?: Lead): Lead {
  if (local) return { ...local, ...d };
  return {
    nome: "Negócio salvo",
    endereco: "",
    bairro: "",
    lat: 0,
    lng: 0,
    telefone: null,
    tipoTelefone: "nenhum",
    whatsapp: d.contatos?.whatsapps[0] ?? null,
    site: null,
    situacao: "sem_site",
    nota: null,
    avaliacoes: 0,
    nicho: "",
    regiao: "",
    status: "novo",
    salvoEm: new Date(0).toISOString(),
    ...d,
    googleUrl: `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(d.id)}`,
  };
}

const quando = (l: Lead) => l.atualizadoEm ?? l.salvoEm;

/**
 * Junta a lista do navegador com a da nuvem: para cada contato vale a versão
 * mudada por último. Devolve a lista nova e o que precisa subir para a nuvem.
 */
export function mesclar(local: Lead[], remoto: LinhaNuvem[]) {
  const remotos = new Map(remoto.map((r) => [r.id, r]));
  const lista: Lead[] = [];
  const subir: Lead[] = [];
  for (const l of local) {
    const r = remotos.get(l.id);
    remotos.delete(l.id);
    if (!r) {
      subir.push(l); // só existia no navegador: leva para a nuvem
      lista.push(l);
    } else if (quando(l) > r.atualizado_em) {
      subir.push(l); // mudou aqui depois
      lista.push(l);
    } else if (!r.removido) {
      lista.push(daNuvem({ ...r.dados, id: l.id }, l));
    }
  }
  for (const r of remotos.values()) if (!r.removido) lista.push(daNuvem({ ...r.dados, id: r.id }));
  lista.sort((a, b) => a.salvoEm.localeCompare(b.salvoEm));
  return { lista, subir };
}
