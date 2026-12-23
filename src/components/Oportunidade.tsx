"use client";
import { useState } from "react";
import { comSinal, oportunidade, SINAIS, type Motivo, type Oportunidade } from "@/lib/oportunidade";
import type { Negocio } from "@/lib/tipos";

/** A nota na linha do negócio. Cor neutra de propósito: verde, laranja e vermelho são só da situação do site. */
export function SeloNota({ o, aberto, onClick }: { o: Oportunidade; aberto: boolean; onClick: () => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-expanded={aberto}
      title="Nota de oportunidade: ver os motivos"
      className="flex items-baseline gap-1.5 rounded-md border border-texto/25 px-2 py-0.5 text-[12px] text-texto/85 transition hover:border-texto/50"
    >
      <span>Nota</span>
      <b className="font-display text-sm font-semibold tabular-nums text-texto">{o.nota}</b>
      <span>{o.faixa}</span>
    </button>
  );
}

export type AcoesDiagnostico = {
  /** endereço completo do diagnóstico; null quando faltam os dados do Google neste aparelho */
  link: string | null;
  /** o endereço abre no celular do cliente */
  publico: boolean;
  /** falta o seu WhatsApp, então a página sai sem o botão para falar com você */
  semRemetente: boolean;
  incluir: boolean;
  onIncluir: (v: boolean) => void;
  bloqueado: boolean;
};

/** `solto`: dentro da carta, sem caixa em volta e numa coluna só. */
export default function Detalhes({
  n, nicho, diagnostico: d, solto = false,
}: { n: Negocio; nicho: string; diagnostico: AcoesDiagnostico; solto?: boolean }) {
  const o = oportunidade(n, nicho);
  const [copia, setCopia] = useState<"ok" | "falhou" | null>(null);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(d.link!);
      setCopia("ok");
    } catch {
      setCopia("falhou");
    }
    setTimeout(() => setCopia(null), 2500);
  };
  const ajustes = o.motivos.filter((m) => m.parte === "ajuste");
  return (
    <div className={solto ? "text-sm" : "basis-full rounded-xl border border-linha bg-fundo/60 p-4 text-sm"} onClick={(e) => e.stopPropagation()}>
      <div className={`grid gap-5 ${solto ? "" : "sm:grid-cols-2"}`}>
        <Grupo titulo="Necessidade" total={o.necessidade} motivos={o.motivos.filter((m) => m.parte === "necessidade")} vazio="nada medido ainda" />
        <Grupo titulo="Contato e chance de fechar" total={o.contato} motivos={o.motivos.filter((m) => m.parte === "contato")} vazio="nenhum sinal encontrado" />
      </div>
      {ajustes.map((m) => <p key={m.id} className="mt-3 text-texto/80"><Pontos v={m.pontos} /> {m.texto}</p>)}
      <p className="mt-4 text-texto/65">
        Nota {o.nota}, {o.faixa}. Confiança {o.confianca}
        {o.sinaisNaoVerificados.length > 0 && <>. Não verificado: {o.sinaisNaoVerificados.map((s) => SINAIS[s]).join(", ")}</>}.
      </p>

      <div className="mt-4 border-t border-linha pt-4">
        <p className="font-medium">Diagnóstico para o cliente</p>
        {!d.link ? (
          <p className="mt-1.5 text-texto/65">
            Os dados deste negócio não estão neste aparelho. Busque de novo o bairro dele para montar o diagnóstico.
          </p>
        ) : (
          <>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <a href={d.link} target="_blank" rel="noreferrer" className={botao}>Abrir</a>
              <button onClick={copiar} disabled={d.bloqueado} className={botao}>
                <span aria-live="polite">{copia === "ok" ? "Copiado" : copia === "falhou" ? "Não deu para copiar" : "Copiar link"}</span>
              </button>
              <label className={`flex items-center gap-2 py-2 sm:ml-2 ${d.publico && !d.bloqueado ? "cursor-pointer" : "text-texto/45"}`}>
                <input
                  type="checkbox"
                  checked={d.incluir}
                  disabled={!d.publico || d.bloqueado}
                  onChange={(e) => d.onIncluir(e.target.checked)}
                  className="size-5 accent-[#39ff88]"
                />
                Incluir na mensagem do WhatsApp
              </label>
            </div>
            {d.semRemetente && !d.bloqueado && (
              <p className="mt-2 text-texto/65">
                Falta o seu WhatsApp: sem ele, o diagnóstico sai sem o botão para falar com você. Preencha em “Editar a mensagem”.
              </p>
            )}
            {d.bloqueado ? (
              <p className="mt-2 text-ambar">Este negócio pediu para não receber contato.</p>
            ) : (
              !d.publico && (
                <p className="mt-2 text-texto/65">
                  Este link só abre neste computador. Para mandar ao cliente, publique as prévias e preencha NEXT_PUBLIC_PREVIA_URL.
                </p>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}

const botao =
  "rounded-full border border-linha bg-painel px-4 py-2 text-sm text-texto/85 transition hover:bg-painel-claro disabled:opacity-40";

const Pontos = ({ v }: { v: number }) => (
  <b className="mr-1.5 inline-block w-8 shrink-0 text-right font-semibold tabular-nums text-texto">{comSinal(v)}</b>
);

function Grupo({ titulo, total, motivos, vazio }: { titulo: string; total: number; motivos: Motivo[]; vazio: string }) {
  return (
    <div>
      <p className="flex justify-between gap-3 border-b border-linha pb-1.5 font-medium">
        {titulo} <span className="tabular-nums">{total}</span>
      </p>
      <ul className="mt-2 space-y-1 text-texto/80">
        {motivos.map((m) => (
          <li key={m.id} className="flex items-baseline"><Pontos v={m.pontos} /> <span>{m.texto}</span></li>
        ))}
        {!motivos.length && <li className="text-texto/55">{vazio}</li>}
      </ul>
    </div>
  );
}
