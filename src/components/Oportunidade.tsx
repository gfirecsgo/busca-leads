"use client";
import { useState } from "react";
import { comSinal, oportunidade, SINAIS, type Motivo, type Oportunidade } from "@/lib/oportunidade";
import type { Negocio } from "@/lib/tipos";

/** A nota por extenso. Clicar mostra os motivos. */
export function SeloNota({ o, aberto, onClick }: { o: Oportunidade; aberto: boolean; onClick: () => void }) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-expanded={aberto}
      title="Nota de oportunidade: ver os motivos"
      className="ligacao py-1 tabular-nums"
    >
      Nota {o.nota}, {o.faixa}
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
    <div className={solto ? "text-corpo" : "border-t border-linha pt-4 text-corpo"} onClick={(e) => e.stopPropagation()}>
      <div className={`grid gap-5 ${solto ? "" : "sm:grid-cols-2"}`}>
        <Grupo titulo="Necessidade" total={o.necessidade} motivos={o.motivos.filter((m) => m.parte === "necessidade")} vazio="nada medido ainda" />
        <Grupo titulo="Contato e chance de fechar" total={o.contato} motivos={o.motivos.filter((m) => m.parte === "contato")} vazio="nenhum sinal encontrado" />
      </div>
      {ajustes.map((m) => <p key={m.id} className="mt-3"><Pontos v={m.pontos} /> {m.texto}</p>)}
      <p className="mt-4 text-suave">
        Nota {o.nota}, {o.faixa}. Confiança {o.confianca}
        {o.sinaisNaoVerificados.length > 0 && <>. Não verificado: {o.sinaisNaoVerificados.map((s) => SINAIS[s]).join(", ")}</>}.
      </p>

      <div className="mt-4 border-t border-linha pt-4">
        <p className="font-semibold">Diagnóstico para o cliente</p>
        {!d.link ? (
          <p className="mt-1.5 text-suave">
            Os dados deste negócio não estão neste aparelho. Busque de novo o bairro dele para montar o diagnóstico.
          </p>
        ) : (
          <>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <a href={d.link} target="_blank" rel="noreferrer" className="botao">Abrir</a>
              <button onClick={copiar} disabled={d.bloqueado} className="botao">
                <span aria-live="polite">{copia === "ok" ? "Copiado" : copia === "falhou" ? "Não deu para copiar" : "Copiar link"}</span>
              </button>
              <label className={`flex items-center gap-2 py-2 sm:ml-2 ${d.publico && !d.bloqueado ? "cursor-pointer" : "text-suave"}`}>
                <input
                  type="checkbox"
                  checked={d.incluir}
                  disabled={!d.publico || d.bloqueado}
                  onChange={(e) => d.onIncluir(e.target.checked)}
                  className="size-5"
                />
                Incluir na mensagem do WhatsApp
              </label>
            </div>
            {d.semRemetente && !d.bloqueado && (
              <p className="mt-2 text-suave">
                Falta o seu WhatsApp: sem ele, o diagnóstico sai sem o botão para falar com você. Preencha em “Editar a mensagem”.
              </p>
            )}
            {d.bloqueado ? (
              <p className="mt-2 text-texto">Este negócio pediu para não receber contato.</p>
            ) : (
              !d.publico && (
                <p className="mt-2 text-suave">
                  Este link só abre neste computador. Para mandar ao cliente, publique as prévias: o passo a passo está no README.
                </p>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}

const Pontos = ({ v }: { v: number }) => (
  <b className="mr-1.5 inline-block w-8 shrink-0 text-right font-semibold tabular-nums text-texto">{comSinal(v)}</b>
);

function Grupo({ titulo, total, motivos, vazio }: { titulo: string; total: number; motivos: Motivo[]; vazio: string }) {
  return (
    <div>
      <p className="flex justify-between gap-3 border-b border-linha pb-1.5 font-semibold">
        {titulo} <span className="tabular-nums">{total}</span>
      </p>
      <ul className="mt-2 space-y-1">
        {motivos.map((m) => (
          <li key={m.id} className="flex items-baseline"><Pontos v={m.pontos} /> <span>{m.texto}</span></li>
        ))}
        {!motivos.length && <li className="text-suave">{vazio}</li>}
      </ul>
    </div>
  );
}
