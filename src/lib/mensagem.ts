import type { MotivoFraco, Negocio, Situacao } from "./tipos";
import { pluralDe } from "./nichos";

export const MODELO_PADRAO = `[Oi|Olá|Oi, como vai], tudo bem? [Vi|Encontrei|Achei] a {nome} no Google aqui {bairro}{avaliacao}.

{gancho}

[Eu crio|Eu faço|Trabalho criando] sites para {nicho}: uma página [bonita, rápida no celular|bonita e rápida no celular|simples e bonita], que aparece no Google e leva o cliente direto pro WhatsApp de vocês.

{previa} [Sem compromisso.|Sem compromisso nenhum.|É sem compromisso.]`;

export const MODELO_RETORNO = `[Oi|Olá], tudo bem? [Passando só pra saber|Só queria saber] se você viu minha mensagem sobre o site da {nome}.

Se tiver interesse, te mando um modelo de como ficaria, sem compromisso.

Se preferir não receber mais mensagens minhas, é só avisar que eu não mando mais.`;

/** Para quem você escolher mandar o diagnóstico junto: só fatos e links, sem prometer resultado. */
export const MODELO_DIAGNOSTICO = `[Oi|Olá|Oi, como vai], tudo bem? [Vi|Encontrei|Achei] a {nome} no Google aqui {bairro}.

[Eu crio|Eu faço|Trabalho criando] sites para {nicho}. {diagnostico}

{previa}

[Sem compromisso.|É sem compromisso.] Se preferir não receber mais mensagens minhas, é só avisar que eu não mando mais.`;

const GANCHOS: Record<Situacao, string> = {
  sem_site:
    "Reparei que vocês ainda não têm um site, e hoje muita gente pesquisa no Google antes de escolher.",
  so_instagram:
    "Vi que vocês divulgam pelo Instagram, mas ainda não têm um site próprio, que é o que aparece quando alguém pesquisa no Google.",
  so_facebook:
    "Vi que o link de vocês no Google leva pro Facebook, mas ainda não têm um site próprio.",
  so_whatsapp:
    "Vi que o link de vocês no Google vai direto pro WhatsApp, mas ainda não têm um site próprio pra mostrar os serviços.",
  provisorio:
    "Vi que o link de vocês no Google é uma página provisória, e um site próprio passa bem mais confiança.",
  tem_site:
    "Dei uma olhada no site de vocês e acho que dá pra deixar ele mais moderno e trazendo mais contatos pelo WhatsApp.",
};

/** Para site fraco: diz o que dá para melhorar, sem falar mal do site de ninguém. */
const GANCHOS_FRACO: Record<MotivoFraco, string> = {
  sem_celular:
    "Dei uma olhada no site de vocês e vi que ele não se ajusta bem ao celular, que é por onde a maioria dos clientes pesquisa hoje.",
  sem_https:
    "Dei uma olhada no site de vocês e vi que o navegador mostra o aviso de \"não seguro\" nele, o que pode afastar quem visita.",
  antigo:
    "Dei uma olhada no site de vocês e parece que ele não é atualizado há algum tempo. Dá pra deixar ele mais moderno e trazendo mais contatos pelo WhatsApp.",
};

function gancho(n: Negocio) {
  const fraco = n.situacao === "tem_site" ? n.contatos?.fraco ?? [] : [];
  const motivo = (["sem_celular", "sem_https", "antigo"] as const).find((m) => fraco.includes(m));
  return motivo ? GANCHOS_FRACO[motivo] : GANCHOS[n.situacao];
}

/** Um número fixo por texto: o mesmo negócio recebe sempre a mesma versão, e negócios diferentes recebem versões diferentes. */
function semente(t: string) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Troca cada [a|b|c] do modelo por uma das opções, para as mensagens não saírem todas iguais. */
export function variar(modelo: string, chave: string) {
  let i = 0;
  return modelo.replace(/\[([^\[\]]*\|[^\[\]]*)\]/g, (_, opcoes: string) => {
    const lista = opcoes.split("|");
    return lista[semente(`${chave}:${i++}`) % lista.length];
  });
}

/**
 * linkPrevia: endereço público da prévia do site. Sem ele, a mensagem só oferece mandar um modelo.
 * linkDiagnostico: só quando você escolhe mandar o diagnóstico. Sem ele, {diagnostico} some.
 */
export function montarMensagem(
  n: Negocio, nicho: string, modelo = MODELO_PADRAO, linkPrevia?: string | null, linkDiagnostico?: string | null,
) {
  const diagnostico = linkDiagnostico
    ? `Fiz uma análise inicial da presença de vocês na internet, só com informações públicas: ${linkDiagnostico}`
    : "";
  const previa = linkPrevia
    ? `Fiz um rascunho rápido de como ficaria o site da ${n.nome}: ${linkPrevia}`
    : `Posso te mandar um modelo de como ficaria o site da ${n.nome}?`;
  const avaliacao =
    n.nota && n.avaliacoes >= 5
      ? `, com nota ${n.nota.toLocaleString("pt-BR")} em ${n.avaliacoes} avaliações (parabéns!)`
      : "";
  return variar(modelo, n.id)
    .replaceAll("{nome}", n.nome)
    .replaceAll("{bairro}", n.bairro ? `em ${n.bairro}` : "na região")
    .replaceAll("{avaliacao}", avaliacao)
    .replaceAll("{gancho}", gancho(n))
    .replaceAll("{nicho}", pluralDe(nicho))
    .replaceAll("{previa}", previa)
    .replaceAll("{diagnostico}", diagnostico)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const linkWhatsApp = (numero: string, texto: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
