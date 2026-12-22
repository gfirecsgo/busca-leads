"use client";
import { useCallback, useEffect, useState } from "react";
import type { Lead, Negocio, StatusLead } from "./tipos";

const CHAVE = "radar-negocios:lista";
/** Nome antigo do app: a lista salva antes da troca de nome continua valendo. */
const CHAVE_ANTIGA = "busca-leads:lista";

export function useMinhaLista() {
  const [lista, setLista] = useState<Lead[]>([]);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE) ?? localStorage.getItem(CHAVE_ANTIGA);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega uma vez do navegador
      if (salvo) setLista(JSON.parse(salvo));
    } catch {}
  }, []);

  const gravar = useCallback((fn: (l: Lead[]) => Lead[]) => {
    setLista((atual) => {
      const nova = fn(atual);
      localStorage.setItem(CHAVE, JSON.stringify(nova));
      return nova;
    });
  }, []);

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

  return { lista, salvar, mudarStatus, marcarRetorno, remover };
}
