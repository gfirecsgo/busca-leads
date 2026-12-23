"use client";
import { useCallback, useEffect, useState } from "react";
import { useSincronia } from "./preferencias";

/**
 * Limite de mensagens por dia no WhatsApp. Muita mensagem igual para quem não te conhece
 * faz o WhatsApp bloquear o número; o app conta e para no limite que você escolher.
 */
export const LIMITE_PADRAO = 20;
const CHAVE = "radar-negocios:envios";
const CHAVE_LIMITE = "radar-negocios:limite-diario";

export type Contagem = { dia: string; qtd: number };

export function hoje(agora = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`;
}

/** Contagem do dia; num dia novo volta a zero. */
export function contagemDeHoje(c: Contagem | null, dia = hoje()): Contagem {
  return c && c.dia === dia ? c : { dia, qtd: 0 };
}

/** Junta a contagem de dois aparelhos: no mesmo dia vale a maior; senão, a do dia mais novo. */
export function juntarContagem(a: Contagem | null, b: Contagem | null) {
  if (!a || !b) return a ?? b;
  if (a.dia !== b.dia) return a.dia > b.dia ? a : b;
  return a.qtd >= b.qtd ? a : b;
}

export function limiteValido(v: unknown) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 500) : LIMITE_PADRAO;
}

function ler<T>(chave: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(chave) ?? "null") as T | null;
  } catch {
    return null;
  }
}

const lerContagem = () => ler<Contagem>(CHAVE);

export function useEnvios(userId?: string) {
  const [contagem, setContagem] = useState<Contagem>({ dia: "", qtd: 0 });
  const [limite, setLimiteEstado] = useState(LIMITE_PADRAO);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lê o que ficou salvo no navegador
    setContagem(contagemDeHoje(ler<Contagem>(CHAVE)));
    setLimiteEstado(limiteValido(ler<number>(CHAVE_LIMITE) ?? LIMITE_PADRAO));
  }, []);

  const aplicar = useCallback((c: Contagem) => {
    localStorage.setItem(CHAVE, JSON.stringify(c));
    setContagem(contagemDeHoje(c));
  }, []);
  const subir = useSincronia(userId, "envios", lerContagem, juntarContagem, aplicar);

  const registrar = useCallback(() => {
    const atual = contagemDeHoje(ler<Contagem>(CHAVE));
    const nova = { ...atual, qtd: atual.qtd + 1 };
    localStorage.setItem(CHAVE, JSON.stringify(nova));
    setContagem(nova);
    subir();
  }, [subir]);

  /** Relê a contagem (pode ter virado o dia com a página aberta) e diz se ainda dá para mandar. */
  const podeMandar = useCallback(() => {
    const atual = contagemDeHoje(ler<Contagem>(CHAVE));
    setContagem(atual);
    return atual.qtd < limite;
  }, [limite]);

  const setLimite = useCallback((v: number) => {
    const n = limiteValido(v);
    localStorage.setItem(CHAVE_LIMITE, JSON.stringify(n));
    setLimiteEstado(n);
  }, []);

  const qtd = contagem.qtd;
  return { qtd, limite, atingido: qtd >= limite, podeMandar, registrar, setLimite };
}
