import type { Lead } from "./tipos";

/** Dias de espera depois de uma mensagem sem resposta antes de sugerir o retorno. */
export const DIAS_PARA_RETORNO = 3;
/** Depois de tantos retornos sem resposta, o app para de sugerir: insistir demais incomoda. */
export const MAX_RETORNOS = 2;

const DIA_MS = 24 * 60 * 60 * 1000;

export function diasDesde(iso: string | undefined, agora = Date.now()) {
  if (!iso) return null;
  return Math.floor((agora - new Date(iso).getTime()) / DIA_MS);
}

/** Quem recebeu mensagem, não respondeu e já esperou o bastante. */
export function precisaRetorno(l: Lead, agora = Date.now()) {
  if (l.status !== "enviado") return false;
  if ((l.retornos ?? 0) >= MAX_RETORNOS) return false;
  const dias = diasDesde(l.enviadoEm ?? l.salvoEm, agora);
  return dias !== null && dias >= DIAS_PARA_RETORNO;
}

export function textoDias(dias: number | null) {
  if (dias === null) return "";
  if (dias === 0) return "hoje";
  if (dias === 1) return "ontem";
  return `há ${dias} dias`;
}
