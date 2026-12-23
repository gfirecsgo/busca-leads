import { oportunidade, resumo } from "@/lib/oportunidade";
import type { Negocio } from "@/lib/tipos";
import { rotuloRaio } from "@/lib/geo";

const contar = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** O que a busca achou, em uma frase, para saber de cara se o bairro vale a pena. */
export function Resumo({ negocios, nicho, lugar, raioKm }: { negocios: Negocio[]; nicho: string; lugar: string; raioKm: number }) {
  const r = resumo(negocios, nicho);
  return (
    <>
      <h2 className="font-display text-xl font-bold leading-tight lg:text-2xl">
        {r.semSite ? contar(r.semSite, "negócio", "negócios") : "Nenhum negócio"} sem site em {lugar}
      </h2>
      <p className="mt-1 text-corpo text-suave">
        {nicho}, a até {rotuloRaio(raioKm)}: {contar(r.total, "negócio", "negócios")}, {r.comWhatsApp} com WhatsApp, {r.comEmail} com
        e-mail. {contar(r.quentes, "quente", "quentes")}
        {r.media !== null && <>, nota média {r.media}</>}.
      </p>
    </>
  );
}

/** Em que pé está a leitura dos sites. Conta negócios já lidos, não é estimativa de tempo. */
export function Leitura({ negocios }: { negocios: Negocio[] }) {
  const lidos = negocios.filter((n) => n.contatos?.status !== "pendente").length;
  return (
    <p role="status" className={lidos < negocios.length ? "mt-2 text-corpo" : "sr-only"}>
      {lidos < negocios.length
        ? `Lendo os sites: ${lidos} de ${negocios.length}. As notas ainda podem mudar.`
        : "Sites e contatos lidos."}
    </p>
  );
}

/** Os três com a maior nota, para saber por quem começar. */
export function Destaques({ negocios, nicho, onSelecionar }: { negocios: Negocio[]; nicho: string; onSelecionar: (id: string) => void }) {
  if (negocios.length < 2) return null;
  return (
    <p className="mt-2 text-corpo text-suave max-sm:hidden">
      Comece por:{" "}
      {negocios.map((n, i) => (
        <span key={n.id}>
          {i > 0 && ", "}
          <button onClick={() => onSelecionar(n.id)} className="ligacao text-left text-texto">
            {n.nome}
          </button>{" "}
          <span className="tabular-nums">({oportunidade(n, nicho).nota})</span>
        </span>
      ))}
      .
    </p>
  );
}
