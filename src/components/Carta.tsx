"use client";
import { useEffect, useRef } from "react";
import { ROTULO_SITUACAO } from "@/lib/classificar";
import { oportunidade } from "@/lib/oportunidade";
import { ROTULO_COR, corDe, motivoDaCor } from "@/lib/qualidade";
import type { Negocio } from "@/lib/tipos";
import ContatosLinha from "./Contatos";
import Detalhes, { type AcoesDiagnostico } from "./Oportunidade";

const TEXTO_COR = { verde: "text-fosforo", laranja: "text-laranja", vermelho: "text-vermelho", cinza: "text-texto/70" };

/**
 * A carta do negócio escolhido. No computador ela fica embaixo do mapa, na coluna da direita;
 * no celular ela sobe de baixo e o mapa fica preso no alto. O mapa nunca some.
 */
export default function Carta({
  n, nicho, diagnostico, situacaoNaLista, mensagem, onPrevia, onAnterior, onProximo, onFechar,
}: {
  n: Negocio;
  nicho: string;
  diagnostico: AcoesDiagnostico;
  /** o seletor de status, ou o botão de salvar quando ainda não está na lista */
  situacaoNaLista: React.ReactNode;
  mensagem: React.ReactNode;
  onPrevia: () => void;
  onAnterior: (() => void) | null;
  onProximo: (() => void) | null;
  onFechar: () => void;
}) {
  const o = oportunidade(n, nicho);
  const cor = corDe(n);
  const motivo = motivoDaCor(n);
  const caixa = useRef<HTMLElement>(null);
  const fechar = useRef(onFechar);
  useEffect(() => {
    fechar.current = onFechar;
  });

  // ao trocar de negócio: volta para o alto da carta e leva o foco para ela
  useEffect(() => {
    caixa.current?.scrollTo({ top: 0 });
    caixa.current?.focus({ preventScroll: true });
  }, [n.id]);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar.current();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  return (
    <section
      ref={caixa}
      tabIndex={-1}
      aria-label={`Detalhes de ${n.nome}`}
      className="carta-entra overflow-y-auto overscroll-contain border-linha bg-painel outline-none max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:h-[66dvh] max-lg:rounded-t-[22px] max-lg:border-t lg:min-h-0 lg:flex-1 lg:rounded-[22px] lg:border"
    >
      <header className="sticky top-0 z-10 flex items-start gap-3 border-b border-linha bg-painel px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-semibold leading-tight">{n.nome}</h2>
          <p className="mt-1 text-[13px] text-texto/65">
            {[nicho, n.bairro].filter(Boolean).join(", ")}
            {n.nota && <span className="ml-2 whitespace-nowrap">★ {n.nota.toLocaleString("pt-BR")} ({n.avaliacoes})</span>}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button onClick={onAnterior ?? undefined} disabled={!onAnterior} aria-label="Negócio anterior" className={botaoIcone}>‹</button>
          <button onClick={onProximo ?? undefined} disabled={!onProximo} aria-label="Próximo negócio" className={botaoIcone}>›</button>
          <button onClick={onFechar} aria-label="Fechar a carta" className={botaoIcone}>×</button>
        </div>
      </header>

      <div className="px-5 pb-6 pt-4">
        <div className="flex items-end justify-between gap-4">
          <p className="font-display font-semibold leading-none">
            <span className="text-5xl tabular-nums">{o.nota}</span>
            <span className="ml-2 text-lg text-texto/75">{o.faixa}</span>
          </p>
          <p className={`text-right text-sm ${TEXTO_COR[cor]}`}>
            {cor === "verde" ? ROTULO_SITUACAO[n.situacao] : ROTULO_COR[cor]}
            {motivo && <span className="block text-[13px] text-texto/65">{motivo}</span>}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {mensagem}
          <button onClick={onPrevia} className={botaoTexto}>Prévia</button>
          {n.site && <a href={n.site} target="_blank" rel="noreferrer" className={botaoTexto}>Site</a>}
          {n.googleUrl && <a href={n.googleUrl} target="_blank" rel="noreferrer" className={botaoTexto}>Google Maps</a>}
        </div>
        <div className="mt-3">{situacaoNaLista}</div>

        <h3 className="mt-6 font-medium">Contatos</h3>
        <ContatosLinha n={n} />

        <h3 className="mb-3 mt-6 font-medium">Por que essa nota</h3>
        <Detalhes n={n} nicho={nicho} diagnostico={diagnostico} solto />
      </div>
    </section>
  );
}

const botaoIcone =
  "grid size-9 place-items-center rounded-full border border-linha text-lg leading-none text-texto/80 transition-colors hover:border-texto/40 hover:text-texto disabled:opacity-30";
const botaoTexto =
  "rounded-full border border-linha px-4 py-2 text-sm text-texto/85 transition-colors hover:border-texto/40 hover:text-texto";
