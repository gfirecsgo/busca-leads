import { oportunidade, resumo, type Oportunidade } from "@/lib/oportunidade";
import type { Negocio } from "@/lib/tipos";

/** Cor do anel por faixa. A situação do site tem as cores dela (verde, laranja, vermelho). */
const COR_FAIXA: Record<Oportunidade["faixa"], string> = { quente: "text-ambar", morno: "text-acento", frio: "text-texto/45" };

/** A nota de 0 a 100 num anel que enche conforme a nota. */
export function Anel({ o, tamanho = 46 }: { o: Oportunidade; tamanho?: number }) {
  const r = 19;
  const volta = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: tamanho, height: tamanho }}>
      <svg viewBox="0 0 46 46" className={`absolute inset-0 size-full -rotate-90 ${COR_FAIXA[o.faixa]}`} aria-hidden>
        <circle cx="23" cy="23" r={r} fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="4" />
        <circle
          cx="23" cy="23" r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={`${(o.nota / 100) * volta} ${volta}`}
        />
      </svg>
      <b className="font-display font-bold leading-none tabular-nums text-texto" style={{ fontSize: tamanho * 0.33 }}>{o.nota}</b>
    </span>
  );
}

const TRACO = {
  negocios: "M4 10l1.5-5h13L20 10M5 10v9h14v-9M4 10a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 10M10 19v-5h4v5",
  quentes: "M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 1.5 2 .5-2.5-.5-5 1.5-8.5z",
  whats: "M4 20l1.3-3.8A8 8 0 1 1 8.3 19zM9 9.5c0 3 2.5 5.5 5.5 5.5",
  site: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3.5 9.5h17M3.5 14.5h17M12 3c-5 5-5 13 0 18M12 3c5 5 5 13 0 18",
  email: "M4 6h16v12H4zM4 7l8 6 8-6",
  media: "M4 17a8 8 0 1 1 16 0M12 17l4-6",
};

/** Os números da busca, cada um com a sua luz, para saber de cara se o bairro vale a pena. */
export function Cartoes({ negocios, nicho }: { negocios: Negocio[]; nicho: string }) {
  const r = resumo(negocios, nicho);
  const parte = (n: number) => (r.total ? `${Math.round((n / r.total) * 100)}% do total` : "");
  const itens = [
    { t: "Negócios", v: r.total, s: "encontrados", i: TRACO.negocios, luz: "#4fb58a" },
    { t: "Quentes", v: r.quentes, s: parte(r.quentes), i: TRACO.quentes, luz: "#e8903a" },
    { t: "WhatsApp", v: r.comWhatsApp, s: parte(r.comWhatsApp), i: TRACO.whats, luz: "#37c46e" },
    { t: "Sem site", v: r.semSite, s: parte(r.semSite), i: TRACO.site, luz: "#a9c43c" },
    { t: "E-mail", v: r.comEmail, s: parte(r.comEmail), i: TRACO.email, luz: "#2fa7a0" },
    { t: "Nota média", v: r.media ?? "–", s: "de 0 a 100", i: TRACO.media, luz: "#d9b64a" },
  ];
  return (
    <div className="@container">
      <dl className="grid grid-cols-3 gap-2.5 @[660px]:grid-cols-6">
        {itens.map((c) => (
          <div key={c.t} className="painel com-luz px-3 py-3" style={{ "--luz": c.luz } as React.CSSProperties}>
            <dt className="flex items-center gap-1.5 whitespace-nowrap text-xs text-texto/75">
              <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 fill-none stroke-current" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                <path d={c.i} />
              </svg>
              {c.t}
            </dt>
            <dd className="mt-1.5 font-display text-[1.7rem] font-bold leading-none tabular-nums">{c.v}</dd>
            <dd className="mt-1.5 text-xs text-texto/65">{c.s}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Em que pé está a busca. A porcentagem é de negócios já analisados, não uma estimativa de tempo. */
export function Etapas({ negocios, carregando }: { negocios: Negocio[]; carregando: boolean }) {
  const lidos = negocios.filter((n) => n.contatos?.status !== "pendente").length;
  const achou = !carregando && negocios.length > 0;
  const leu = achou && lidos === negocios.length;
  const etapas = [
    { t: "Mapa", feita: achou, agora: carregando },
    { t: "Sites e contatos", feita: leu, agora: achou && !leu },
    { t: "Notas prontas", feita: leu, agora: false },
  ];
  const pct = achou ? Math.round((lidos / negocios.length) * 100) : 0;
  return (
    <div className="painel flex items-center gap-2.5 px-4 py-2.5 text-[13px] max-sm:gap-1.5 max-sm:px-3 max-sm:text-xs" role="status">
      {etapas.map((e, i) => (
        <span key={e.t} className={`flex items-center gap-2 ${e.feita || e.agora ? "" : "text-texto/55"}`}>
          {i > 0 && <span className={`h-0.5 w-3 rounded sm:w-6 ${e.feita ? "bg-acento" : "bg-linha"}`} aria-hidden />}
          <span
            className={`grid size-5 shrink-0 place-items-center rounded-full ${
              e.feita ? "bg-acento text-tinta" : e.agora ? "border-2 border-ambar motion-safe:animate-pulse" : "border-2 border-linha"
            }`}
          >
            {e.feita && (
              <svg viewBox="0 0 24 24" className="size-3 fill-none stroke-current" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 13l4.5 4.5L19 7" />
              </svg>
            )}
          </span>
          {e.t}
          <span className="sr-only">{e.feita ? "pronto" : e.agora ? "em andamento" : "falta"}</span>
        </span>
      ))}
      <b className="ml-auto font-display text-base font-bold tabular-nums text-ambar">{pct}%</b>
    </div>
  );
}

/** Os três com a maior nota, logo abaixo do mapa (nunca por cima dele: a marca do Google tem que aparecer). */
export function Destaques({
  negocios, nicho, selecionado, onSelecionar,
}: { negocios: { n: Negocio; situacao: string }[]; nicho: string; selecionado: string | null; onSelecionar: (id: string) => void }) {
  if (!negocios.length) return null;
  return (
    <ul className="grid grid-cols-3 gap-2 border-t border-linha p-2 max-sm:hidden">
      {negocios.map(({ n, situacao }) => (
        <li key={n.id} className="min-w-0">
          <button
            onClick={() => onSelecionar(n.id)}
            className={`flex h-full w-full items-center gap-2.5 rounded-botao border p-2 text-left transition-colors ${
              selecionado === n.id ? "border-ambar bg-painel-claro" : "border-linha bg-fundo/50 hover:border-acento/60"
            }`}
          >
            <Anel o={oportunidade(n, nicho)} tamanho={40} />
            <span className="min-w-0 text-[13px] leading-snug">
              <b className="line-clamp-2 font-semibold">{n.nome}</b>
              <span className="block truncate text-xs text-texto/70">{situacao}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
