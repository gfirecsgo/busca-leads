import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { decodificar, grupoDe, type DadosPrevia } from "@/lib/previa";

const display = Bricolage_Grotesque({ subsets: ["latin"], weight: ["500", "700", "800"], variable: "--font-previa" });

// a prévia é só para o dono do negócio ver: fora do Google e de qualquer busca
export const metadata: Metadata = {
  title: "Prévia de site",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

type Tema = { fundo: string; texto: string; acento: string; suave: string; frase: string; itens: string[] };

/** Cada grupo de nicho tem a sua cara. Os textos são genéricos de propósito: nada de inventar fatos. */
const TEMAS: Record<string, Tema> = {
  Beleza: {
    fundo: "#15110e", texto: "#f3ebe1", acento: "#c9a36a", suave: "#241c16",
    frase: "Hora marcada, atendimento caprichado.",
    itens: ["Serviços e preços", "Agenda pelo WhatsApp", "Fotos dos trabalhos", "Como chegar"],
  },
  Saúde: {
    fundo: "#f2f7f6", texto: "#0f2b2a", acento: "#1c8473", suave: "#e2eeeb",
    frase: "Cuidado de perto, com hora marcada.",
    itens: ["Especialidades", "Agendamento pelo WhatsApp", "Convênios e formas de pagamento", "Como chegar"],
  },
  Comida: {
    fundo: "#fff3e8", texto: "#2b1408", acento: "#d4461b", suave: "#fbe3d0",
    frase: "Peça pelo WhatsApp sem complicação.",
    itens: ["Cardápio com fotos", "Pedido pelo WhatsApp", "Horários e entrega", "Como chegar"],
  },
  Automotivo: {
    fundo: "#121314", texto: "#ececec", acento: "#f2c418", suave: "#1e2022",
    frase: "Seu carro em boas mãos.",
    itens: ["Serviços", "Orçamento pelo WhatsApp", "Antes e depois", "Como chegar"],
  },
  Serviços: {
    fundo: "#f4f5fa", texto: "#141a33", acento: "#2f54eb", suave: "#e4e8f6",
    frase: "Fale direto com quem resolve.",
    itens: ["O que fazemos", "Contato pelo WhatsApp", "Trabalhos e clientes", "Onde atendemos"],
  },
  Educação: {
    fundo: "#fbfaf4", texto: "#1b1d3a", acento: "#5b4bdb", suave: "#eeecf9",
    frase: "Aprenda perto de casa.",
    itens: ["Cursos e turmas", "Matrícula pelo WhatsApp", "Horários", "Como chegar"],
  },
};

const wa = (numero: string, texto?: string) =>
  `https://wa.me/${numero}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;

export default function Pagina({ params }: PageProps<"/p/[dados]">) {
  return (
    <Suspense>
      <Previa params={params} />
    </Suspense>
  );
}

async function Previa({ params }: { params: Promise<{ dados: string }> }) {
  const d = decodificar((await params).dados);
  if (!d) notFound();
  return <Site d={d} />;
}

function Site({ d }: { d: DadosPrevia }) {
  const t = TEMAS[grupoDe(d.c)] ?? TEMAS["Serviços"];
  const onde = d.b ? `${d.c} em ${d.b}` : d.c;
  return (
    <div
      className={`${display.variable} min-h-screen`}
      style={{ background: t.fundo, color: t.texto, ["--acento" as string]: t.acento, ["--suave" as string]: t.suave }}
    >
      {/* aviso fixo: deixa claro que é uma proposta, não o site oficial */}
      <aside className="sticky top-0 z-10 border-b border-black/10 bg-[#0d0d0d] px-4 py-2.5 text-[13px] text-white/85">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <p>
            Prévia de site feita {d.dn ? <>por <b className="text-white">{d.dn}</b> </> : ""}para {d.n}. Não é o site oficial.
          </p>
          {d.dw && (
            <a
              href={wa(d.dw, `Oi! Vi a prévia do site da ${d.n} e quero saber mais.`)}
              className="rounded-full bg-white px-3 py-1 font-semibold text-black transition hover:bg-white/85"
            >
              Gostei, quero o meu
            </a>
          )}
        </div>
      </aside>

      <header className="mx-auto max-w-5xl px-5 pb-16 pt-14 sm:pt-24">
        <p className="text-[15px] font-medium" style={{ color: t.acento }}>{onde}</p>
        <h1 className="mt-3 max-w-4xl font-[family-name:var(--font-previa)] text-[clamp(2.6rem,9vw,6.5rem)] font-extrabold leading-[0.95] tracking-[-0.03em] [text-wrap:balance]">
          {d.n}
        </h1>
        <p className="mt-6 max-w-xl text-xl opacity-80 sm:text-2xl">{t.frase}</p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          {d.w && (
            <a
              href={wa(d.w)}
              className="rounded-full px-6 py-3.5 text-base font-semibold shadow-lg transition hover:brightness-110"
              style={{ background: t.acento, color: t.fundo }}
            >
              Chamar no WhatsApp
            </a>
          )}
          {d.i && (
            <a
              href={`https://instagram.com/${d.i}`}
              className="rounded-full border px-6 py-3.5 text-base font-medium transition hover:bg-[var(--suave)]"
              style={{ borderColor: `${t.texto}33` }}
            >
              @{d.i}
            </a>
          )}
          {d.r && d.a && (
            <span className="text-[15px] opacity-75">
              <span style={{ color: t.acento }}>★</span> {d.r.toLocaleString("pt-BR")} no Google, {d.a} avaliações
            </span>
          )}
        </div>
      </header>

      <section className="mx-auto max-w-5xl px-5 pb-20">
        <div className="rounded-[28px] p-6 sm:p-10" style={{ background: t.suave }}>
          <h2 className="font-[family-name:var(--font-previa)] text-3xl font-bold tracking-tight sm:text-4xl">
            O que entra no site
          </h2>
          <p className="mt-2 opacity-65">Tudo com as informações e as fotos de vocês.</p>
          <ul className="mt-8 grid gap-x-10 gap-y-6 sm:grid-cols-2">
            {t.itens.map((item) => (
              <li key={item} className="border-t pt-4" style={{ borderColor: `${t.texto}22` }}>
                <p className="text-lg font-semibold">{item}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <footer className="mx-auto max-w-5xl px-5 pb-14 text-[14px] opacity-60">
        Esta página é um rascunho de proposta. Nome, bairro e nota vêm do Google; serviços, fotos, preços e horários entram com
        as informações de {d.n}.
      </footer>
    </div>
  );
}
