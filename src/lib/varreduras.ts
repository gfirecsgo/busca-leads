"use client";
import { useCallback, useEffect, useState } from "react";
import { distanciaKm } from "./geo";
import type { Local } from "./local";
import type { Negocio } from "./tipos";

export type Varredura = {
  id: string;
  nicho: string;
  regiao: string;
  centro: Local;
  raioKm: number;
  quando: string;
  total: number;
  semSite: number;
  demo?: boolean;
  /** Resultado guardado para abrir de novo sem gastar busca. Some depois de DIAS_GUARDAR. */
  negocios?: Negocio[];
};

const CHAVE = "radar-negocios:varreduras";
/** Os termos do Google não deixam guardar os dados dos lugares por muito tempo: só o círculo fica. */
export const DIAS_GUARDAR = 30;
const DIA_MS = 24 * 60 * 60 * 1000;

const mesmoNicho = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Uma varredura anterior do mesmo nicho que já cobre quase toda a área pedida:
 * o centro novo cai dentro do círculo antigo e o círculo novo não sai muito dele.
 */
export function acharRepetida(historico: Varredura[], nicho: string, centro: Local, raioKm: number) {
  return historico
    .filter((v) => mesmoNicho(v.nicho, nicho))
    .filter((v) => distanciaKm(v.centro, centro) + raioKm <= v.raioKm + raioKm * 0.3)
    .sort((a, b) => b.quando.localeCompare(a.quando))[0];
}

/** Tira os dados dos lugares das varreduras com mais de DIAS_GUARDAR dias; o círculo continua. */
export function limparAntigas(historico: Varredura[], agora = Date.now()) {
  return historico.map((v) =>
    v.negocios && agora - new Date(v.quando).getTime() > DIAS_GUARDAR * DIA_MS ? { ...v, negocios: undefined } : v,
  );
}

export function useVarreduras() {
  const [historico, setHistorico] = useState<Varredura[]>([]);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(CHAVE);
      if (!salvo) return;
      const limpo = limparAntigas(JSON.parse(salvo));
      localStorage.setItem(CHAVE, JSON.stringify(limpo));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega uma vez do navegador
      setHistorico(limpo);
    } catch {}
  }, []);

  const registrar = useCallback((v: Omit<Varredura, "id" | "quando">) => {
    setHistorico((atual) => {
      // a mesma área do mesmo nicho é trocada pela nova, para não acumular repetidas
      const novo: Varredura = { ...v, id: crypto.randomUUID(), quando: new Date().toISOString() };
      const resto = atual.filter(
        (x) => !(mesmoNicho(x.nicho, v.nicho) && x.raioKm === v.raioKm && distanciaKm(x.centro, v.centro) < 0.05),
      );
      const lista = [...resto, novo];
      localStorage.setItem(CHAVE, JSON.stringify(lista));
      return lista;
    });
  }, []);

  const apagar = useCallback((id: string) => {
    setHistorico((atual) => {
      const lista = atual.filter((x) => x.id !== id);
      localStorage.setItem(CHAVE, JSON.stringify(lista));
      return lista;
    });
  }, []);

  return { historico, registrar, apagar };
}
