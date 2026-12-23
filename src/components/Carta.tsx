"use client";
import { useEffect, useRef } from "react";
import { textoDistancia } from "@/lib/geo";
import { oportunidade } from "@/lib/oportunidade";
import type { Negocio } from "@/lib/tipos";
import ContatosLinha from "./Contatos";
import { Icone } from "./Icones";
import Detalhes, { type AcoesDiagnostico } from "./Oportunidade";
import SituacaoDoSite from "./Situacao";

/**
 * A carta do negócio escolhido. No computador ela abre embaixo do mapa, com a lista ao lado;
 * no celular ela sobe de baixo e o mapa fica preso no alto. O mapa nunca some.
 */
export default function Carta({
  n, nicho, distancia, diagnostico, situacaoNaLista, mensagem, onPrevia, onAnterior, onProximo, onFechar,
}: {
  n: Negocio;
  nicho: string;
  distancia: number | null;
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
      className="carta-entra rola overflow-y-auto overscroll-contain border-t border-borda bg-fundo outline-none max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-40 max-lg:h-[66dvh] lg:min-h-0 lg:flex-1"
    >
      <header className="sticky top-0 z-10 flex items-start gap-3 border-b border-linha bg-fundo px-4 py-3">
        <h2 className="min-w-0 flex-1 self-center font-display text-xl font-bold leading-tight">{n.nome}</h2>
        <div className="flex shrink-0 gap-1">
          <button onClick={onAnterior ?? undefined} disabled={!onAnterior} aria-label="Negócio anterior" className={soIcone}><Icone nome="anterior" /></button>
          <button onClick={onProximo ?? undefined} disabled={!onProximo} aria-label="Próximo negócio" className={soIcone}><Icone nome="proximo" /></button>
          <button onClick={onFechar} aria-label="Fechar" className={soIcone}><Icone nome="fechar" /></button>
        </div>
      </header>

      <div className="px-4 pb-6 pt-3">
        <SituacaoDoSite n={n} />
        <p className="mt-1 text-corpo text-suave">
          {[nicho, n.bairro].filter(Boolean).join(", ")}
          {distancia !== null && <>, a {textoDistancia(distancia)} do centro da busca</>}.
          {n.nota && <> {n.nota.toLocaleString("pt-BR")} de 5 em {n.avaliacoes} avaliações.</>}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {mensagem}
          <button onClick={onPrevia} className="botao">Prévia</button>
          {situacaoNaLista}
        </div>

        <h3 className="mb-1 mt-5 text-corpo font-semibold">Contatos</h3>
        <ContatosLinha n={n} />
        {(n.site || n.googleUrl) && (
          <p className="flex flex-wrap gap-x-4 text-corpo">
            {n.site && <a href={n.site} target="_blank" rel="noreferrer" className="ligacao py-1 max-lg:py-2">Abrir o site</a>}
            {n.googleUrl && <a href={n.googleUrl} target="_blank" rel="noreferrer" className="ligacao py-1 max-lg:py-2">Ver no Google Maps</a>}
          </p>
        )}

        <h3 className="mb-3 mt-5 border-t border-linha pt-4 font-display text-lg font-bold">
          Nota {o.nota}, {o.faixa}
        </h3>
        <Detalhes n={n} nicho={nicho} diagnostico={diagnostico} solto />
      </div>
    </section>
  );
}

const soIcone = "botao w-11 !px-0 lg:w-[2.125rem]";
