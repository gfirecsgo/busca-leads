import type { Negocio } from "./tipos";

/**
 * Nota de oportunidade: de 0 a 100, quem vale a pena chamar primeiro.
 * É uma conta fixa sobre o que a busca já trouxe: sem IA e sem chamada nova.
 * Nada disto é salvo: a nota é refeita na tela, porque parte dela vem das avaliações do Google.
 */

export type Faixa = "quente" | "morno" | "frio";
export type Confianca = "alta" | "média" | "baixa";
/** Necessidade: quanto falta na internet. Contato: dá para chamar e o negócio parece ativo. Ajuste: limites da conta. */
export type Parte = "necessidade" | "contato" | "ajuste";

/** A tabela de pontos. Para calibrar a nota, mude os números aqui. */
export const PONTOS = {
  sem_site: { pontos: 40, parte: "necessidade", texto: "sem site próprio" },
  so_rede: { pontos: 35, parte: "necessidade", texto: "só rede social ou WhatsApp, sem site próprio" },
  provisorio: { pontos: 28, parte: "necessidade", texto: "página provisória no lugar do site" },
  sem_celular: { pontos: 14, parte: "necessidade", texto: "site não se ajusta ao celular" },
  sem_https: { pontos: 8, parte: "necessidade", texto: "site sem cadeado (não seguro)" },
  antigo: { pontos: 8, parte: "necessidade", texto: "site parado há anos" },
  site_bom: { pontos: -15, parte: "necessidade", texto: "site atual parece bom" },
  site_sem_rede: { pontos: 5, parte: "necessidade", texto: "não achei rede social no site" },
  site_sem_canal: { pontos: 5, parte: "necessidade", texto: "não achei WhatsApp nem e-mail no site" },
  nota_baixa: { pontos: 6, parte: "necessidade", texto: "nota baixa no Google" },
  poucas_avaliacoes: { pontos: 4, parte: "necessidade", texto: "poucas avaliações no Google" },
  whatsapp: { pontos: 25, parte: "contato", texto: "tem WhatsApp ou celular" },
  telefone: { pontos: 8, parte: "contato", texto: "tem telefone, sem WhatsApp confirmado" },
  email: { pontos: 5, parte: "contato", texto: "tem e-mail" },
  rede: { pontos: 5, parte: "contato", texto: "tem rede social" },
  muitas_avaliacoes: { pontos: 15, parte: "contato", texto: "parece ativo: 50 avaliações ou mais" },
  algumas_avaliacoes: { pontos: 10, parte: "contato", texto: "parece ativo: 10 avaliações ou mais" },
} as const satisfies Record<string, { pontos: number; parte: Parte; texto: string }>;

export type IdPonto = keyof typeof PONTOS;

/**
 * Peso pequeno para nichos em que cada cliente costuma valer mais. É um palpite nosso, não um dado
 * sobre o negócio: mude à vontade. Quem não está aqui não ganha nem perde.
 */
export const PESO_NICHO: Record<string, number> = {
  Dentista: 4,
  "Clínica de estética": 4,
  "Clínica veterinária": 4,
  Advogado: 4,
  Arquiteto: 4,
  Imobiliária: 4,
  Contabilidade: 3,
  Fisioterapia: 3,
  Psicólogo: 3,
  "Escola de idiomas": 3,
  Autoescola: 3,
};

/** Sem nenhum canal de contato, a nota não passa daqui: fica fora do topo. */
export const LIMITE_SEM_CONTATO = 40;
const QUENTE = 75;
const MORNO = 45;

export const faixaDe = (nota: number): Faixa => (nota >= QUENTE ? "quente" : nota >= MORNO ? "morno" : "frio");

export const SINAIS = {
  site: "como está o site",
  avaliacoes: "avaliações no Google",
  telefone: "telefone",
  whatsapp: "WhatsApp no telefone",
  redes: "Instagram e outras redes",
  email: "e-mail",
} as const;
export type Sinal = keyof typeof SINAIS;
/** Site, avaliações, telefone (ou WhatsApp), redes e e-mail. */
const TOTAL_DE_SINAIS = 5;

export type Motivo = { id: IdPonto | "nicho" | "limite_sem_contato" | "minimo"; pontos: number; texto: string; parte: Parte };

export type Oportunidade = {
  nota: number;
  faixa: Faixa;
  confianca: Confianca;
  /** soma de cada parte, antes dos ajustes */
  necessidade: number;
  contato: number;
  /** a soma dos pontos é sempre igual à nota */
  motivos: Motivo[];
  sinaisNaoVerificados: Sinal[];
};

/** Contato que só veio da nuvem: os dados do Google não sobem, então não dá para dizer que "não tem". */
export const semDadosDoGoogle = (n: Negocio) => !n.endereco && !n.lat && !n.lng;

export function oportunidade(n: Negocio, nicho: string): Oportunidade {
  const c = n.contatos;
  const motivos: Motivo[] = [];
  const naoVerificados: Sinal[] = [];
  const marcar = (id: IdPonto) => motivos.push({ id, ...PONTOS[id] });

  const doGoogle = !semDadosDoGoogle(n);
  // Instagram, Facebook e WhatsApp não deixam ler a página: só site de verdade ou página provisória conta como lido
  const leuPagina = c?.status === "ok" && (n.situacao === "tem_site" || n.situacao === "provisorio");
  const temWhats = !!c?.whatsapps.length || n.tipoTelefone === "celular" || n.situacao === "so_whatsapp";
  const temTelefone = n.tipoTelefone !== "nenhum";
  const temEmail = !!c?.emails.length;
  const temRede =
    n.situacao === "so_instagram" || n.situacao === "so_facebook" ||
    !!(c?.instagram || c?.facebook || c?.tiktok || c?.linkedin || c?.youtube);

  // necessidade
  if (n.situacao === "sem_site") marcar("sem_site");
  else if (n.situacao === "provisorio") marcar("provisorio");
  else if (n.situacao !== "tem_site") marcar("so_rede");
  else if (!leuPagina || !c?.fraco) naoVerificados.push("site");
  else if (c.fraco.length) for (const m of new Set(c.fraco)) marcar(m);
  else marcar("site_bom");

  if (leuPagina && !temRede) marcar("site_sem_rede");
  if (leuPagina && !temEmail && !c.whatsapps.length) marcar("site_sem_canal");

  // contato e sinais de negócio ativo
  if (temWhats) marcar("whatsapp");
  else if (temTelefone) {
    marcar("telefone");
    naoVerificados.push("whatsapp");
  } else if (!doGoogle) naoVerificados.push("telefone");
  if (temEmail) marcar("email");
  else if (!leuPagina) naoVerificados.push("email");
  if (temRede) marcar("rede");
  else if (!leuPagina) naoVerificados.push("redes");

  if (!doGoogle) naoVerificados.push("avaliacoes");
  else {
    if (n.nota && n.nota < 4 && n.avaliacoes >= 5) marcar("nota_baixa");
    else if (n.avaliacoes < 10) marcar("poucas_avaliacoes");
    if (n.avaliacoes >= 50) marcar("muitas_avaliacoes");
    else if (n.avaliacoes >= 10) marcar("algumas_avaliacoes");
  }

  const peso = PESO_NICHO[nicho];
  if (peso) motivos.push({ id: "nicho", pontos: peso, texto: "peso do nicho (ajuste nosso, não é dado do negócio)", parte: "contato" });

  // limites: entram como motivo, para a soma sempre fechar com a nota
  const somar = (parte?: Parte) => motivos.reduce((t, m) => (!parte || m.parte === parte ? t + m.pontos : t), 0);
  const necessidade = somar("necessidade");
  const contato = somar("contato");
  let nota = necessidade + contato;
  const semCanal = doGoogle && !temWhats && !temTelefone && !temEmail && !temRede;
  if (semCanal && nota > LIMITE_SEM_CONTATO) {
    motivos.push({
      id: "limite_sem_contato", pontos: LIMITE_SEM_CONTATO - nota, parte: "ajuste",
      texto: `nenhum canal de contato: a nota para em ${LIMITE_SEM_CONTATO}`,
    });
    nota = LIMITE_SEM_CONTATO;
  }
  if (nota < 0) {
    motivos.push({ id: "minimo", pontos: -nota, texto: "a nota não fica abaixo de 0", parte: "ajuste" });
    nota = 0;
  }

  const verificados = TOTAL_DE_SINAIS - naoVerificados.length;
  return {
    nota,
    faixa: faixaDe(nota),
    confianca: verificados >= 4 ? "alta" : verificados === 3 ? "média" : "baixa",
    necessidade,
    contato,
    motivos,
    sinaisNaoVerificados: naoVerificados,
  };
}

export const comSinal = (pontos: number) => (pontos < 0 ? `−${-pontos}` : `+${pontos}`);

/** Maior nota primeiro. Quem pediu para não receber contato vai sempre para o fim. */
export function compararPorNota<T extends Negocio>(nichoDe: (n: T) => string, naoContatar: (n: T) => boolean) {
  return (a: T, b: T) =>
    Number(naoContatar(a)) - Number(naoContatar(b)) ||
    oportunidade(b, nichoDe(b)).nota - oportunidade(a, nichoDe(a)).nota;
}

/** Os números da busca que está na tela. "Sem site" é a mesma conta do filtro verde. */
export function resumo(negocios: Negocio[], nicho: string) {
  const notas = negocios.map((n) => oportunidade(n, nicho));
  const comMotivo = (id: IdPonto) => notas.filter((o) => o.motivos.some((m) => m.id === id)).length;
  return {
    total: negocios.length,
    quentes: notas.filter((o) => o.faixa === "quente").length,
    semSite: comMotivo("sem_site") + comMotivo("so_rede"),
    comWhatsApp: comMotivo("whatsapp"),
    comEmail: comMotivo("email"),
    media: notas.length ? Math.round(notas.reduce((t, o) => t + o.nota, 0) / notas.length) : null,
  };
}
