"use client";
import { useCallback, useEffect, useRef } from "react";
import { nuvem } from "./nuvem";
import type { Remetente } from "./previa";

/** O que é seu e antes ficava só no navegador: quem envia, os textos e o limite por dia. */
export type Mensagem = { modelo: string; modeloDiag: string; remetente: Remetente; limite: number; atualizadoEm?: string };

/** Vale a versão mudada por último. O que foi salvo sem data (sem login) perde para a nuvem. */
export function juntarMensagem(aqui: Mensagem | null, la: Mensagem | null) {
  if (!aqui || !la) return aqui ?? la;
  return (aqui.atualizadoEm ?? "") > (la.atualizadoEm ?? "") ? aqui : la;
}

/**
 * A data de uma mudança feita agora. Sem login não há data: ao entrar, vale o que já está na sua
 * conta, e o que foi salvo aqui só sobe se a conta ainda estiver vazia.
 */
export const dataDaMudanca = (userId: string | undefined, agora = new Date()) => (userId ? agora.toISOString() : undefined);

/** O mesmo conteúdo, em qualquer ordem de campos (o banco devolve os campos em outra ordem). */
export function igual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
  const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const chaves = [...new Set([...Object.keys(x), ...Object.keys(y)])];
  return chaves.every((k) => igual(x[k], y[k]));
}

/**
 * Mantém um assunto igual no navegador e na nuvem. Sempre lê a nuvem, junta com o que está
 * aqui e só então grava, para um aparelho não apagar o que o outro acabou de fazer.
 * Roda ao entrar, ao voltar para a tela e quando você chama a função devolvida, depois de mudar algo.
 * Sem conexão, nada se perde: fica no navegador e sobe na próxima vez.
 * `ler`, `juntar` e `aplicar` precisam ser fixos (fora do componente ou em useCallback).
 */
export function useSincronia<T>(
  userId: string | undefined,
  chave: "mensagem" | "varreduras" | "envios",
  ler: () => T | null,
  juntar: (aqui: T | null, la: T | null) => T | null,
  aplicar: (t: T) => void,
) {
  const fila = useRef<Promise<void>>(Promise.resolve());

  const sincronizar = useCallback(() => {
    const banco = nuvem;
    if (!banco || !userId) return;
    // um de cada vez, na ordem
    fila.current = fila.current.then(async () => {
      try {
        const { data, error } = await banco.from("preferencias").select("dados").eq("chave", chave).maybeSingle();
        if (error) throw error;
        const la = (data?.dados ?? null) as T | null;
        const aqui = ler();
        const junto = juntar(aqui, la);
        if (junto === null) return;
        if (!igual(junto, aqui)) aplicar(junto);
        if (igual(junto, la)) return;
        const { error: falha } = await banco
          .from("preferencias")
          .upsert({ chave, dados: junto, atualizado_em: new Date().toISOString() }, { onConflict: "user_id,chave" });
        if (falha) throw falha;
      } catch (e) {
        console.error("nuvem", chave, e);
      }
    });
  }, [userId, chave, ler, juntar, aplicar]);

  useEffect(() => {
    sincronizar();
    return aoVoltar(sincronizar);
  }, [sincronizar]);

  return sincronizar;
}

/** Avisa quando você volta para a tela do app (outro aparelho pode ter mudado algo). */
export function aoVoltar(fazer: () => void) {
  const ouvir = () => document.visibilityState === "visible" && fazer();
  document.addEventListener("visibilitychange", ouvir);
  return () => document.removeEventListener("visibilitychange", ouvir);
}
