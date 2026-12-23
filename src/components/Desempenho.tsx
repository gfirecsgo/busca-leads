"use client";
import { useState } from "react";
import { agrupar, bairroDe, contar, taxa, type LinhaGrupo } from "@/lib/desempenho";
import { oportunidade } from "@/lib/oportunidade";
import type { Lead } from "@/lib/tipos";

type Por = "nicho" | "bairro" | "faixa";
const TITULO: Record<Por, string> = { nicho: "Nicho", bairro: "Bairro", faixa: "Faixa da nota" };
const CHAVE: Record<Por, (l: Lead) => string> = {
  nicho: (l) => l.nicho,
  bairro: bairroDe,
  faixa: (l) => oportunidade(l, l.nicho).faixa,
};

export default function Desempenho({ lista }: { lista: Lead[] }) {
  const [por, setPor] = useState<Por>("nicho");
  const total = contar(lista);
  if (!total.chamados)
    return (
      <p className="mt-8 max-w-xl text-texto/60">
        Ainda não há o que medir. Mande mensagens pela Minha lista e marque quem respondeu e quem fechou: os números aparecem aqui.
      </p>
    );
  const linhas = agrupar(lista, CHAVE[por]);
  const maior = Math.max(...linhas.map((g) => g.chamados), 1);
  const resp = taxa(total.responderam, total.chamados);
  const fech = taxa(total.fechados, total.chamados);

  return (
    <section className="mt-2 max-w-5xl">
      <dl className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Numero rotulo="Chamados" valor={total.chamados} luz="#4fb58a" nota={`de ${total.salvos} na lista`} />
        <Numero rotulo="Responderam" valor={total.responderam} luz="#2fa7a0" nota={resp === null ? "" : `${resp}% dos chamados`} />
        <Numero rotulo="Fecharam" valor={total.fechados} luz="#d9b64a" nota={fech === null ? "" : `${fech}% dos chamados`} destaque />
        <Numero rotulo="Pediram para parar" valor={total.pararam} luz="#e8703a" nota="não recebem mais mensagens" />
      </dl>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">Onde está dando certo</h2>
        <div className="flex gap-1 text-sm">
          {(["nicho", "bairro", "faixa"] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPor(p)}
              className={`rounded-botao px-3 py-1.5 ring-1 ring-inset ${por === p ? "bg-painel-claro font-semibold ring-acento/45" : "text-texto/75 ring-transparent hover:text-texto"}`}
            >
              Por {p}
            </button>
          ))}
        </div>
      </div>

      <div className="painel mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="border-b border-linha text-left text-[13px] text-texto/65">
              <th className="px-4 py-3 font-normal">{TITULO[por]}</th>
              <th className="px-4 py-3 font-normal">Chamados</th>
              <th className="px-4 py-3 text-right font-normal">Responderam</th>
              <th className="px-4 py-3 text-right font-normal">Fecharam</th>
              <th className="px-4 py-3 text-right font-normal">Taxa de resposta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-linha">
            {linhas.map((g) => <Linha key={g.grupo} g={g} maior={maior} />)}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-texto/65">
        Conta como chamado quem recebeu mensagem pelo app. Respondeu é quem você marcou como Respondeu ou Fechado.
        {por === "faixa" && " A faixa é calculada com os dados que a lista tem hoje, não com os do dia do envio."}
      </p>
    </section>
  );
}

function Numero({ rotulo, valor, nota, luz, destaque = false }: { luz: string; rotulo: string; valor: number; nota: string; destaque?: boolean }) {
  return (
    <div className="painel com-luz px-5 py-4" style={{ "--luz": luz } as React.CSSProperties}>
      <dt className="text-[13px] text-texto/60">{rotulo}</dt>
      <dd className={`mt-1 font-display text-3xl font-semibold tabular-nums ${destaque ? "text-acento" : "text-texto"}`}>{valor}</dd>
      <dd className="mt-0.5 text-xs text-texto/65">{nota}</dd>
    </div>
  );
}

function Linha({ g, maior }: { g: LinhaGrupo; maior: number }) {
  const t = taxa(g.responderam, g.chamados);
  return (
    <tr>
      <td className="px-4 py-3 font-medium">{g.grupo}</td>
      <td className="px-4 py-3">
        <span className="flex items-center gap-3">
          <span className="w-6 tabular-nums">{g.chamados}</span>
          <span className="h-1.5 flex-1 rounded-full bg-linha">
            <span className="block h-full rounded-full bg-acento/70" style={{ width: `${(g.chamados / maior) * 100}%` }} />
          </span>
        </span>
      </td>
      <td className="px-4 py-3 text-right tabular-nums">{g.responderam}</td>
      <td className="px-4 py-3 text-right tabular-nums text-acento">{g.fechados}</td>
      <td className="px-4 py-3 text-right tabular-nums text-texto/70">{t === null ? "—" : `${t}%`}</td>
    </tr>
  );
}
