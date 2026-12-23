"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import type { Lead, Negocio, StatusLead } from "./tipos";
import { aoVoltar } from "./preferencias";
import { mesclar, nuvem, paraNuvem, type LinhaNuvem } from "./nuvem";

const CHAVE = "radar-negocios:lista";
/** Nome antigo do app: a lista salva antes da troca de nome continua valendo. */
const CHAVE_ANTIGA = "busca-leads:lista";

export type EstadoNuvem = "desligada" | "fora" | "sincronizando" | "ok" | "erro" | "sem_permissao";

async function subir(leads: Lead[], removidos: string[] = []) {
  if (!nuvem || (!leads.length && !removidos.length)) return;
  const agora = new Date().toISOString();
  const linhas = [
    ...leads.map((l) => ({ id: l.id, dados: paraNuvem(l), removido: false, atualizado_em: l.atualizadoEm ?? agora })),
    ...removidos.map((id) => ({ id, dados: { id }, removido: true, atualizado_em: agora })),
  ];
  const { error } = await nuvem.from("leads").upsert(linhas, { onConflict: "user_id,id" });
  if (error) throw error;
}

export function useMinhaLista() {
  const [lista, setLista] = useState<Lead[]>([]);
  const [sessao, setSessao] = useState<Session | null>(null);
  const [estado, setEstado] = useState<EstadoNuvem>(nuvem ? "fora" : "desligada");
  const listaRef = useRef<Lead[]>([]);

  const guardarLocal = (l: Lead[]) => {
    listaRef.current = l;
    localStorage.setItem(CHAVE, JSON.stringify(l));
  };

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE) ?? localStorage.getItem(CHAVE_ANTIGA);
      if (salvo) {
        listaRef.current = JSON.parse(salvo);
        setLista(listaRef.current);
      }
    } catch {}
    if (!nuvem) return;
    nuvem.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = nuvem.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // ao entrar: junta a lista do navegador com a da nuvem e sobe o que faltar
  const sincronizar = useCallback(async () => {
    if (!nuvem) return;
    setEstado("sincronizando");
    try {
      const { data, error } = await nuvem.from("leads").select("id,dados,removido,atualizado_em");
      if (error) throw error;
      const { lista: junta, subir: faltam } = mesclar(listaRef.current, (data ?? []) as LinhaNuvem[]);
      guardarLocal(junta);
      setLista(junta);
      await subir(faltam);
      setEstado("ok");
    } catch (e) {
      console.error("nuvem", e);
      // a regra do banco recusa quem não é o dono da lista
      setEstado((e as { code?: string }).code === "42501" ? "sem_permissao" : "erro");
    }
  }, []);

  const userId = sessao?.user.id;
  useEffect(() => {
    if (!nuvem) return;
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reflete a sessão
      setEstado("fora");
      return;
    }
    void sincronizar();
    return aoVoltar(() => void sincronizar());
  }, [userId, sincronizar]);

  const gravar = useCallback(
    (fn: (l: Lead[]) => Lead[]) => {
      const antes = listaRef.current;
      const agora = new Date().toISOString();
      const nova = fn(antes).map((x) => (antes.includes(x) ? x : { ...x, atualizadoEm: agora }));
      guardarLocal(nova);
      setLista(nova);
      if (!userId) return;
      const ids = new Set(nova.map((x) => x.id));
      const mudados = nova.filter((x) => !antes.includes(x));
      const removidos = antes.filter((x) => !ids.has(x.id)).map((x) => x.id);
      subir(mudados, removidos).then(
        () => setEstado("ok"),
        () => setEstado("erro"),
      );
    },
    [userId],
  );

  const salvar = useCallback(
    (negocios: Negocio[], nicho: string, regiao: string, status: StatusLead = "novo") =>
      gravar((l) => {
        const ids = new Map(l.map((x) => [x.id, x]));
        for (const n of negocios) {
          const ja = ids.get(n.id);
          const agora = new Date().toISOString();
          const enviadoEm = status === "enviado" ? agora : undefined;
          if (ja) {
            if (status !== "novo" && ja.status === "novo") ids.set(n.id, { ...ja, status, enviadoEm: enviadoEm ?? ja.enviadoEm });
          } else {
            ids.set(n.id, { ...n, nicho, regiao, status, salvoEm: agora, enviadoEm });
          }
        }
        return [...ids.values()];
      }),
    [gravar],
  );

  const mudarStatus = useCallback(
    (id: string, status: StatusLead) =>
      gravar((l) =>
        l.map((x) =>
          x.id !== id
            ? x
            : { ...x, status, enviadoEm: status === "enviado" && x.status !== "enviado" ? new Date().toISOString() : x.enviadoEm },
        ),
      ),
    [gravar],
  );

  /** Conta um retorno mandado e recomeça a espera a partir de agora. */
  const marcarRetorno = useCallback(
    (id: string) =>
      gravar((l) =>
        l.map((x) => (x.id === id ? { ...x, retornos: (x.retornos ?? 0) + 1, enviadoEm: new Date().toISOString() } : x)),
      ),
    [gravar],
  );

  const remover = useCallback((id: string) => gravar((l) => l.filter((x) => x.id !== id)), [gravar]);

  return { lista, salvar, mudarStatus, marcarRetorno, remover, nuvem: { estado, email: sessao?.user.email ?? null, sincronizar }, userId };
}

/** Manda o link de entrada para o e-mail. Abrir o link no mesmo navegador entra no app. */
export async function entrarPorEmail(email: string) {
  if (!nuvem) throw new Error("A nuvem não está configurada.");
  const { error } = await nuvem.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throw error;
}

export const sair = () => nuvem?.auth.signOut();
