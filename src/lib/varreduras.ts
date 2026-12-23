"use client";
import { useCallback, useEffect, useState } from "react";
import { distanciaKm } from "./geo";
import type { Local } from "./local";
import { useSincronia } from "./preferencias";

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
};
/** Marca do que foi apagado, para o outro aparelho não trazer de volta. */
type Apagada = { id: string; apagada: true };
type Guardado = Varredura | Apagada;
const viva = (x: Guardado): x is Varredura => !("apagada" in x);

/*
 * Só guarda o que é nosso: o centro (do OpenStreetMap), o raio, o nicho e as contagens.
 * Os termos do Google Maps Platform não deixam guardar nome, telefone etc. dos lugares.
 */
const CHAVE = "radar-negocios:varreduras";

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

const mesmaArea = (a: Varredura, b: Omit<Varredura, "id" | "quando">) =>
  mesmoNicho(a.nicho, b.nicho) && a.raioKm === b.raioKm && distanciaKm(a.centro, b.centro) < 0.05;

/** Junta o histórico de dois aparelhos: o que foi apagado continua apagado, e da mesma área fica a busca mais nova. */
export function juntarVarreduras(aqui: Guardado[] | null, la: Guardado[] | null): Guardado[] | null {
  if (!aqui || !la) return aqui ?? la;
  const porId = new Map<string, Guardado>();
  for (const x of [...la, ...aqui]) {
    const ja = porId.get(x.id);
    if (!ja || !viva(x)) porId.set(x.id, x);
  }
  const todas = [...porId.values()];
  const vivas = todas.filter(viva).sort((a, b) => b.quando.localeCompare(a.quando));
  const ficam: Varredura[] = [];
  const saem: Apagada[] = todas.filter((x) => !viva(x)) as Apagada[];
  for (const v of vivas) {
    if (ficam.some((f) => mesmaArea(f, v))) saem.push({ id: v.id, apagada: true });
    else ficam.push(v);
  }
  return [...ficam.reverse(), ...saem.sort((a, b) => a.id.localeCompare(b.id))];
}

function ler(): Guardado[] | null {
  try {
    return JSON.parse(localStorage.getItem(CHAVE) ?? "null") as Guardado[] | null;
  } catch {
    return null;
  }
}

export function useVarreduras(userId?: string) {
  const [historico, setHistorico] = useState<Varredura[]>([]);

  const guardar = useCallback((lista: Guardado[]) => {
    localStorage.setItem(CHAVE, JSON.stringify(lista));
    setHistorico(lista.filter(viva));
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega uma vez do navegador
    setHistorico((ler() ?? []).filter(viva));
  }, []);

  const subir = useSincronia(userId, "varreduras", ler, juntarVarreduras, guardar);

  const registrar = useCallback(
    (v: Omit<Varredura, "id" | "quando">) => {
      const novo: Varredura = { ...v, id: crypto.randomUUID(), quando: new Date().toISOString() };
      // juntar troca a mesma área do mesmo nicho pela nova, para não acumular repetidas
      guardar(juntarVarreduras([novo], ler() ?? [])!);
      subir();
    },
    [guardar, subir],
  );

  const apagar = useCallback(
    (id: string) => {
      guardar((ler() ?? []).map((x) => (x.id === id ? { id, apagada: true } : x)));
      subir();
    },
    [guardar, subir],
  );

  return { historico, registrar, apagar };
}
