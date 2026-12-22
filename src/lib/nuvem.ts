import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Lead } from "./tipos";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Sem as duas variáveis, o app guarda a lista só no navegador, como antes. */
export const nuvem: SupabaseClient | null = url && chave ? createClient(url, chave) : null;

export type LinhaNuvem = { id: string; dados: Lead; removido: boolean; atualizado_em: string };

const quando = (l: Lead) => l.atualizadoEm ?? l.salvoEm;

/**
 * Junta a lista do navegador com a da nuvem: para cada contato vale a versão
 * mudada por último. Devolve a lista nova e o que precisa subir para a nuvem.
 */
export function mesclar(local: Lead[], remoto: LinhaNuvem[]) {
  const daNuvem = new Map(remoto.map((r) => [r.id, r]));
  const lista: Lead[] = [];
  const subir: Lead[] = [];
  for (const l of local) {
    const r = daNuvem.get(l.id);
    daNuvem.delete(l.id);
    if (!r) {
      subir.push(l); // só existia no navegador: leva para a nuvem
      lista.push(l);
    } else if (quando(l) > r.atualizado_em) {
      subir.push(l); // mudou aqui depois
      lista.push(l);
    } else if (!r.removido) {
      lista.push(r.dados);
    }
  }
  for (const r of daNuvem.values()) if (!r.removido) lista.push(r.dados);
  lista.sort((a, b) => a.salvoEm.localeCompare(b.salvoEm));
  return { lista, subir };
}
