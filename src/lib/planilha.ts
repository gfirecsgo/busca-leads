import { ROTULO_SITUACAO } from "./classificar";
import type { Lead, StatusLead } from "./tipos";

/**
 * Planilha da "Minha lista" em CSV, do jeito que o Excel em português abre direto:
 * separador ";", BOM para os acentos, quebra de linha do Windows.
 *
 * Termos do Google Maps: só o place ID pode ficar guardado fora do Google. Por isso, por padrão, a
 * planilha leva o place ID, o link do Google Maps e os dados que são seus (status, datas, nicho,
 * região que você digitou) e os contatos achados no site do próprio negócio. Nome, endereço e
 * telefone vindos do Google só entram com `comDadosDoGoogle`.
 */

export const ROTULO_STATUS: Record<StatusLead, string> = {
  novo: "Novo",
  enviado: "Mensagem enviada",
  respondeu: "Respondeu",
  fechado: "Fechado",
  descartado: "Descartado",
  nao_contatar: "Não quer contato",
};

/** Célula que começa com = + - @ (ou tab/retorno) vira fórmula no Excel: um apóstrofo na frente impede. */
export function celula(v: string | number | null | undefined) {
  let s = v === null || v === undefined ? "" : String(v);
  s = s.replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
}

/** 5527999998888 vira (27) 99999-8888: texto que o Excel não transforma em número. */
export function telefoneLegivel(digitos: string | null | undefined) {
  if (!digitos) return "";
  const s = digitos.replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (s.length === 11) return `(${s.slice(0, 2)}) ${s.slice(2, 7)}-${s.slice(7)}`;
  if (s.length === 10) return `(${s.slice(0, 2)}) ${s.slice(2, 6)}-${s.slice(6)}`;
  return digitos;
}

export function dataLegivel(iso: string | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export const linkMaps = (placeId: string) => `https://www.google.com/maps/place/?q=place_id:${placeId}`;

export function montarPlanilha(lista: Lead[], comDadosDoGoogle = false) {
  const colunas: [string, (l: Lead) => string | number | null | undefined][] = [
    ...(comDadosDoGoogle
      ? ([
          ["Negócio", (l) => l.nome],
          ["Endereço", (l) => l.endereco],
          ["Telefone (Google)", (l) => telefoneLegivel(l.telefone)],
        ] as [string, (l: Lead) => string][])
      : []),
    ["Status", (l) => ROTULO_STATUS[l.status]],
    ["Nicho", (l) => l.nicho],
    ["Região buscada", (l) => l.regiao],
    ["Site", (l) => ROTULO_SITUACAO[l.situacao]],
    ["WhatsApp (site do negócio)", (l) => (l.contatos?.whatsapps ?? []).map(telefoneLegivel).join(", ")],
    ["E-mail (site do negócio)", (l) => (l.contatos?.emails ?? []).join(", ")],
    ["Instagram", (l) => l.contatos?.instagram],
    ["Facebook", (l) => l.contatos?.facebook],
    ["Salvo em", (l) => dataLegivel(l.salvoEm)],
    ["Última mensagem", (l) => dataLegivel(l.enviadoEm)],
    ["Retornos", (l) => l.retornos ?? 0],
    ["Anotação", (l) => l.nota_interna],
    ["Abrir no Google Maps", (l) => linkMaps(l.id)],
    ["Place ID", (l) => l.id],
  ];
  const linhas = [
    colunas.map(([t]) => celula(t)).join(";"),
    ...lista.map((l) => colunas.map(([, f]) => celula(f(l))).join(";")),
  ];
  return "\uFEFF" + linhas.join("\r\n") + "\r\n";
}

export function nomeDoArquivo(agora = new Date()) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `radar-minha-lista-${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}.csv`;
}

export function baixarPlanilha(lista: Lead[], comDadosDoGoogle = false) {
  const blob = new Blob([montarPlanilha(lista, comDadosDoGoogle)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeDoArquivo();
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
