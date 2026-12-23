"use client";
import { useState } from "react";
import { agrupar, bairroDe, contar, taxa, type LinhaGrupo } from "@/lib/desempenho";
import { oportunidade } from "@/lib/oportunidade";
import type { Lead } from "@/lib/tipos";
import Aba from "./Aba";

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
      <p className="max-w-xl px-4 py-6 text-corpo text-suave">
        Ainda não há o que medir. Mande mensagens pela Minha lista e marque quem respondeu e quem fechou: os números aparecem aqui.
      </p>
    );
  const linhas = agrupar(lista, CHAVE[por]);
  const maior = Math.max(...linhas.map((g) => g.chamados), 1);
  const resp = taxa(total.responderam, total.chamados);
  const fech = taxa(total.fechados, total.chamados);

  return (
    <section className="max-w-5xl px-4 py-5">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
        <Numero rotulo="Chamados" valor={total.chamados} nota={`de ${total.salvos} na lista`} />
        <Numero rotulo="Responderam" valor={total.responderam} nota={resp === null ? "" : `${resp}% dos chamados`} />
        <Numero rotulo="Fecharam" valor={total.fechados} nota={fech === null ? "" : `${fech}% dos chamados`} />
        <Numero rotulo="Pediram para parar" valor={total.pararam} nota="não recebem mais mensagens" />
      </dl>

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="font-display text-xl font-bold">Onde está dando certo</h2>
        <div className="flex gap-5">
          {(["nicho", "bairro", "faixa"] as const).map((p) => (
            <Aba key={p} ativa={por === p} onClick={() => setPor(p)}>Por {p === "faixa" ? "nota" : p}</Aba>
          ))}
        </div>
      </div>

      <table className="mt-3 w-full text-corpo">
        <thead>
          <tr className="border-b border-borda text-left align-bottom text-miudo text-suave">
            <th className="py-2 pr-2 font-normal">{TITULO[por]}</th>
            <th className="px-2 py-2 font-normal max-sm:text-right">Chamados</th>
            <th className="px-2 py-2 text-right font-normal">Responderam</th>
            <th className="py-2 pl-2 text-right font-normal">Fecharam</th>
            <th className="py-2 pl-4 text-right font-normal max-sm:hidden">Taxa de resposta</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-linha">
          {linhas.map((g) => <Linha key={g.grupo} g={g} maior={maior} />)}
        </tbody>
      </table>
      <p className="mt-3 max-w-2xl text-corpo text-suave">
        Conta como chamado quem recebeu mensagem pelo app. Respondeu é quem você marcou como Respondeu ou Fechado.
        {por === "faixa" && " A faixa é calculada com os dados que a lista tem hoje, não com os do dia do envio."}
      </p>
    </section>
  );
}

function Numero({ rotulo, valor, nota }: { rotulo: string; valor: number; nota: string }) {
  return (
    <div className="border-t border-borda pt-2">
      <dt className="text-corpo">{rotulo}</dt>
      <dd className="font-display text-4xl font-bold tabular-nums">{valor}</dd>
      <dd className="text-miudo text-suave">{nota}</dd>
    </div>
  );
}

function Linha({ g, maior }: { g: LinhaGrupo; maior: number }) {
  const t = taxa(g.responderam, g.chamados);
  return (
    <tr>
      <td className="py-2.5 pr-2 font-semibold">{g.grupo}</td>
      <td className="px-2 py-2.5">
        <span className="flex items-center gap-3 max-sm:justify-end">
          <span className="tabular-nums sm:w-6">{g.chamados}</span>
          <span className="h-1 flex-1 bg-linha max-sm:hidden" aria-hidden>
            <span className="block h-full bg-suave" style={{ width: `${(g.chamados / maior) * 100}%` }} />
          </span>
        </span>
      </td>
      <td className="px-2 py-2.5 text-right tabular-nums">
        {g.responderam}
        {t !== null && <span className="text-suave sm:hidden"> ({t}%)</span>}
      </td>
      <td className="py-2.5 pl-2 text-right tabular-nums">{g.fechados}</td>
      <td className="py-2.5 pl-4 text-right tabular-nums text-suave max-sm:hidden">{t === null ? "sem dado" : `${t}%`}</td>
    </tr>
  );
}
