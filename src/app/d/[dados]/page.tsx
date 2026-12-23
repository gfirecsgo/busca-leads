import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { abrirDiagnostico, CANAIS, planoDeAcao, previaDoDiagnostico, situacaoEmTexto, type DadosDiagnostico } from "@/lib/diagnostico";
import { linkWhatsApp } from "@/lib/mensagem";
import { SINAIS } from "@/lib/oportunidade";

// o diagnóstico é só para o dono do negócio ver: fora do Google e de qualquer busca
export const metadata: Metadata = {
  title: "Diagnóstico inicial",
  description: "Análise inicial da presença do negócio na internet, feita com informações públicas.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function Pagina({ params }: PageProps<"/d/[dados]">) {
  return (
    <Suspense>
      <Diagnostico params={params} />
    </Suspense>
  );
}

async function Diagnostico({ params }: { params: Promise<{ dados: string }> }) {
  const d = abrirDiagnostico((await params).dados);
  if (!d) notFound();
  return <Relatorio d={d} />;
}

const numeroBr = (n: number) => n.toLocaleString("pt-BR");

function Relatorio({ d }: { d: DadosDiagnostico }) {
  const situacao = situacaoEmTexto(d);
  const falar = d.dw && linkWhatsApp(d.dw, `Oi! Vi o diagnóstico da ${d.n} e quero saber mais.`);
  const parar = d.dw && linkWhatsApp(d.dw, `Oi! Não quero mais receber mensagens sobre a ${d.n}.`);
  return (
    <div className="min-h-screen">
      <aside className="sticky top-0 z-10 border-b border-linha bg-painel px-5 py-3 text-sm text-texto/85">
        <p className="mx-auto max-w-3xl">
          Análise inicial feita {d.dn ? <>por <b className="font-semibold text-texto">{d.dn}</b> </> : ""}para {d.n}, como parte de
          uma proposta. Não é uma página oficial do negócio nem do Google.
        </p>
      </aside>

      <header className="border-b border-linha bg-[linear-gradient(160deg,#1a6148,#0e3527)] pb-9 pt-10 sm:pb-12 sm:pt-16">
        <div className="mx-auto max-w-3xl px-5">
          <p className="text-[15px]">{d.b ? `${d.c} em ${d.b}` : d.c}</p>
          <h1 className="mt-2 break-words font-display text-[clamp(2rem,7vw,3.5rem)] font-bold leading-[1.05] tracking-tight [text-wrap:balance]">
            {d.n}
          </h1>
          <p className="mt-4 text-sm">Analisado em {d.q.split("-").reverse().join("/")}</p>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 pb-16">
        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold">Como está hoje</h2>
          <p className="mt-3 text-lg">{situacao.titulo}</p>
          <p className="mt-1 text-texto/70">{situacao.detalhe}</p>
          {d.t && (
            <p className="mt-4 border-t border-linha pt-4 text-texto/80">
              Na busca por {d.c.toLowerCase()} a até {d.t[2] < 1 ? `${numeroBr(d.t[2] * 1000)} m` : `${numeroBr(d.t[2])} km`} de {d.l},{" "}
              {d.t[0]} de {d.t[1]} negócios têm site próprio. A busca mostra no máximo 20 negócios, então não é a região inteira.
            </p>
          )}
        </section>

        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold">Canais encontrados</h2>
          <p className="mt-3 text-texto/80">{d.k.length ? d.k.map((k) => CANAIS[k]).join(", ") : "Nenhum canal encontrado nesta análise."}</p>
          {d.v.length > 0 && (
            <p className="mt-2 text-sm text-texto/60">Não verificado: {d.v.map((s) => SINAIS[s]).join(", ")}.</p>
          )}
        </section>

        <section className="mt-10">
          <h2 className="font-display text-xl font-semibold">O que dá para fazer</h2>
          <ul className="mt-3 divide-y divide-linha border-y border-linha">
            {planoDeAcao(d).map((p) => <li key={p} className="py-3.5 text-lg">{p}</li>)}
          </ul>
        </section>

        <div className="mt-9 flex flex-wrap gap-3">
          {falar && (
            <a href={falar} className="botao-ouro px-6 py-3.5 font-bold">
              Falar no WhatsApp
            </a>
          )}
          <a
            href={previaDoDiagnostico(d)}
            className="rounded-botao border border-linha px-6 py-3.5 font-medium transition hover:border-acento/50 hover:bg-painel"
          >
            Ver uma prévia de site
          </a>
        </div>

        <footer className="mt-12 space-y-3 border-t border-linha pt-6 text-sm text-texto/65">
          <p>
            Esta é uma análise inicial e automática, feita só com informações públicas, e pode ter erros. O que não deu para
            conferir aparece como não verificado. Nome e bairro: <span translate="no" className="whitespace-nowrap">Google Maps</span>.
          </p>
          <p>
            Se você é o dono e não quer mais receber contato,{" "}
            {parar ? (
              <a href={parar} className="text-texto underline underline-offset-4">avise por aqui</a>
            ) : (
              "é só responder à mensagem que trouxe este link"
            )}
            .
          </p>
        </footer>
      </main>
    </div>
  );
}
