import type { Negocio, Situacao } from "./tipos";
import { pluralDe } from "./nichos";

export const MODELO_PADRAO = `Oi, tudo bem? Vi a {nome} no Google aqui {bairro}{avaliacao}.

{gancho}

Eu crio sites para {nicho}: uma página bonita, rápida no celular, que aparece no Google e leva o cliente direto pro WhatsApp de vocês.

{previa} Sem compromisso.`;

export const MODELO_RETORNO = `Oi, tudo bem? Passando só pra saber se você viu minha mensagem sobre o site da {nome}.

Se tiver interesse, te mando um modelo de como ficaria, sem compromisso.

Se preferir não receber mais mensagens minhas, é só avisar que eu não mando mais.`;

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

/** linkPrevia: endereço público da prévia do site. Sem ele, a mensagem só oferece mandar um modelo. */
export function montarMensagem(n: Negocio, nicho: string, modelo = MODELO_PADRAO, linkPrevia?: string | null) {
  const previa = linkPrevia
    ? `Fiz um rascunho rápido de como ficaria o site da ${n.nome}: ${linkPrevia}`
    : `Posso te mandar um modelo de como ficaria o site da ${n.nome}?`;
  const avaliacao =
    n.nota && n.avaliacoes >= 5
      ? `, com nota ${n.nota.toLocaleString("pt-BR")} em ${n.avaliacoes} avaliações (parabéns!)`
      : "";
  return modelo
    .replaceAll("{nome}", n.nome)
    .replaceAll("{bairro}", n.bairro ? `em ${n.bairro}` : "na região")
    .replaceAll("{avaliacao}", avaliacao)
    .replaceAll("{gancho}", GANCHOS[n.situacao])
    .replaceAll("{nicho}", pluralDe(nicho))
    .replaceAll("{previa}", previa)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export const linkWhatsApp = (numero: string, texto: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
