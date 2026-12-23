import { oportunidade, PONTOS, SINAIS, type IdPonto, type Sinal } from "./oportunidade";
import { abrirCodigo, codificar, limparPrevia, linkPrevia, montarDadosPrevia, texto, type DadosPrevia, type Remetente } from "./previa";
import type { MotivoFraco, Negocio, Situacao } from "./tipos";

/**
 * Diagnóstico para o dono do negócio. Como na prévia, tudo vai dentro do link e nada fica em servidor.
 * As avaliações do Google ficam de fora de propósito: os termos não deixam guardar nem repassar esse dado,
 * e um link mandado por mensagem fica guardado. E-mail também não vai: só se foi encontrado ou não.
 */
export type DadosDiagnostico = Omit<DadosPrevia, "r" | "a"> & {
  /** nota de oportunidade */
  o: number;
  /** situação do site */
  s: Situacao;
  /** sinais de site fraco e o ano do rodapé */
  f?: MotivoFraco[];
  y?: number;
  /** motivos da nota que podem ser mostrados */
  m: IdPonto[];
  /** canais encontrados */
  k: Canal[];
  /** o que não deu para verificar */
  v: Sinal[];
  /** dia da análise, AAAA-MM-DD */
  q: string;
  /** comparação com a busca: quantos têm site próprio, quantos vieram, raio em km */
  t?: [number, number, number];
  /** lugar da busca, do jeito que você digitou */
  l?: string;
};

export const CANAIS = {
  site: "Site",
  whatsapp: "WhatsApp ou celular",
  telefone: "Telefone",
  email: "E-mail",
  instagram: "Instagram",
  facebook: "Facebook",
  outras: "Outras redes",
} as const;
export type Canal = keyof typeof CANAIS;

/** A busca que está na tela, para comparar com ela e com mais nada. */
export type BaseDaBusca = { comSite: number; total: number; raioKm: number; lugar: string };
/** Com menos negócios que isto, a comparação não diz nada. */
const MINIMO_PARA_COMPARAR = 5;

const SITUACOES: Situacao[] = ["sem_site", "so_instagram", "so_facebook", "so_whatsapp", "provisorio", "tem_site"];
const FRACOS: MotivoFraco[] = ["sem_celular", "sem_https", "antigo"];
/** O que vem das avaliações do Google não sai do app. */
const FICAM_NO_APP: string[] = ["nota_baixa", "poucas_avaliacoes", "muitas_avaliacoes", "algumas_avaliacoes"] satisfies IdPonto[];
const PUBLICOS = (Object.keys(PONTOS) as IdPonto[]).filter((id) => !FICAM_NO_APP.includes(id));

function semAvaliacoes(p: DadosPrevia): Omit<DadosPrevia, "r" | "a"> {
  const d = { ...p };
  delete d.r;
  delete d.a;
  return d;
}

export function montarDadosDiagnostico(
  n: Negocio, nicho: string, de?: Remetente | null, hoje = new Date(), base?: BaseDaBusca | null,
): DadosDiagnostico {
  const previa = semAvaliacoes(montarDadosPrevia(n, nicho, de));
  const op = oportunidade(n, nicho);
  const motivos = new Set<string>(op.motivos.map((m) => m.id));
  const c = n.contatos;
  const p = (x: number) => String(x).padStart(2, "0");
  const canais: Record<Canal, boolean> = {
    site: n.situacao === "tem_site",
    whatsapp: motivos.has("whatsapp"),
    telefone: motivos.has("telefone"),
    email: motivos.has("email"),
    instagram: n.situacao === "so_instagram" || !!c?.instagram,
    facebook: n.situacao === "so_facebook" || !!c?.facebook,
    outras: !!(c?.tiktok || c?.linkedin || c?.youtube),
  };
  const d: DadosDiagnostico = {
    ...previa,
    o: op.nota,
    s: n.situacao,
    m: PUBLICOS.filter((id) => motivos.has(id)),
    k: (Object.keys(CANAIS) as Canal[]).filter((k) => canais[k]),
    v: op.sinaisNaoVerificados.filter((s) => s !== "avaliacoes"),
    q: `${hoje.getFullYear()}-${p(hoje.getMonth() + 1)}-${p(hoje.getDate())}`,
  };
  const fraco = FRACOS.filter((m) => motivos.has(m));
  if (fraco.length) d.f = fraco;
  if (fraco.includes("antigo") && c?.anoSite) d.y = c.anoSite;
  const lugar = texto(base?.lugar, 80);
  if (base && lugar && base.total >= MINIMO_PARA_COMPARAR) {
    d.t = [base.comSite, base.total, base.raioKm];
    d.l = lugar;
  }
  return d;
}

/** Só passa o que está na lista permitida, na ordem dela. */
const daLista = <T extends string>(v: unknown, permitidos: readonly T[]) =>
  Array.isArray(v) ? permitidos.filter((x) => v.includes(x)) : [];

const dataValida = (v: unknown): v is string => {
  if (typeof v !== "string" || !/^20\d{2}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};

/** O link é público e qualquer um pode montar um: só passa o que o app teria escrito. */
export function abrirDiagnostico(codigo: string): DadosDiagnostico | null {
  const d = abrirCodigo(codigo);
  const previa = d && limparPrevia(d);
  if (!d || !previa) return null;
  const base = semAvaliacoes(previa);
  const s = SITUACOES.find((x) => x === d.s);
  if (!s || !dataValida(d.q)) return null;
  if (typeof d.o !== "number" || !Number.isInteger(d.o) || d.o < 0 || d.o > 100) return null;
  const limpo: DadosDiagnostico = {
    ...base,
    o: d.o,
    s,
    m: daLista(d.m, PUBLICOS),
    k: daLista(d.k, Object.keys(CANAIS) as Canal[]),
    v: daLista(d.v, (Object.keys(SINAIS) as Sinal[]).filter((x) => x !== "avaliacoes")),
    q: d.q,
  };
  const f = daLista(d.f, FRACOS);
  if (s === "tem_site" && f.length) limpo.f = f;
  if (typeof d.y === "number" && Number.isInteger(d.y) && d.y >= 1990 && d.y <= Number(d.q.slice(0, 4))) limpo.y = d.y;
  const l = texto(d.l, 80);
  if (l && Array.isArray(d.t) && d.t.length === 3 && d.t.every((x) => typeof x === "number" && x >= 0)) {
    const [comSite, total, raio] = d.t as number[];
    if (Number.isInteger(comSite) && Number.isInteger(total) && total >= MINIMO_PARA_COMPARAR && total <= 20 && comSite <= total && raio > 0 && raio <= 50) {
      limpo.t = [comSite, total, raio];
      limpo.l = l;
    }
  }
  return limpo;
}

export const linkDiagnostico = (base: string, d: DadosDiagnostico) => `${base.replace(/\/$/, "")}/d/${codificar(d)}`;

/** A prévia de site do mesmo negócio, montada com o que já está no diagnóstico. */
export function previaDoDiagnostico({ n, c, b, w, i, dn, dw }: DadosDiagnostico) {
  return linkPrevia("", { n, c, b, w, i, dn, dw });
}

/** Frase da situação, só com o que foi visto. */
export function situacaoEmTexto(d: DadosDiagnostico): { titulo: string; detalhe: string } {
  if (d.s === "sem_site") return { titulo: "Sem site próprio", detalhe: "O perfil no Google não tem link de site." };
  if (d.s === "provisorio") return { titulo: "Página provisória", detalhe: "O link do perfil no Google leva a uma página provisória, não a um site próprio." };
  if (d.s !== "tem_site") {
    const onde = { so_instagram: "Instagram", so_facebook: "Facebook", so_whatsapp: "WhatsApp" }[d.s];
    return { titulo: `Só ${onde}, sem site próprio`, detalhe: `O link do perfil no Google leva direto para o ${onde}.` };
  }
  if (d.v.includes("site")) return { titulo: "Tem site, não verificado", detalhe: "O site não abriu para a análise automática. Isso não quer dizer que ele tenha problema." };
  if (d.f?.length) {
    const partes = d.f.map((m) => ({
      sem_celular: "ele não se ajusta à tela do celular",
      sem_https: "o navegador avisa que ele não é seguro",
      antigo: d.y ? `o rodapé mostra o ano de ${d.y}` : "o rodapé mostra um ano antigo",
    })[m]);
    return { titulo: "Tem site, com pontos a melhorar", detalhe: `O que foi visto no site: ${partes.join("; ")}.` };
  }
  return { titulo: "Tem site, e ele parece bom", detalhe: "Ele se ajusta ao celular, abre com conexão segura e não mostra sinal de abandono." };
}

/** Passos curtos e honestos, só para o que foi medido. */
export function planoDeAcao(d: DadosDiagnostico): string[] {
  if (d.s !== "tem_site")
    return [
      "Site simples com serviços, fotos, botão de WhatsApp e mapa",
      "Página rápida, pensada primeiro para o celular",
      "Um link único para usar no Instagram e no perfil do Google",
    ];
  if (d.v.includes("site")) return ["Conferir juntos como o site abre no celular, antes de propor qualquer mudança"];
  const passos: string[] = [];
  if (d.f?.includes("sem_celular")) passos.push("Ajustar o site para a tela do celular");
  if (d.f?.includes("sem_https")) passos.push("Ativar a conexão segura (o cadeado do navegador)");
  if (d.f?.includes("antigo")) passos.push("Atualizar as informações, as fotos e os serviços do site");
  if (d.m.includes("site_sem_canal")) passos.push("Colocar um botão de WhatsApp ou um e-mail fácil de achar");
  if (d.m.includes("site_sem_rede")) passos.push("Ligar o site às redes sociais, se vocês usarem alguma");
  return passos.length ? passos : ["Manter o site atual em dia. Pelo que foi visto, não há mudança urgente"];
}
