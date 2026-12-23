import { ROTULO_SITUACAO } from "@/lib/classificar";
import { ROTULO_COR, corDe, motivoDaCor, type Cor } from "@/lib/qualidade";
import type { Negocio } from "@/lib/tipos";

const PONTO: Record<Cor, string> = { verde: "bg-verde", laranja: "bg-laranja", vermelho: "bg-vermelho", cinza: "bg-borda" };
const TEXTO: Record<Cor, string> = { verde: "text-verde", laranja: "text-laranja", vermelho: "text-vermelho", cinza: "text-texto" };

export function Bolinha({ cor }: { cor: Cor }) {
  return <span className={`mr-1.5 inline-block size-2.5 rounded-full align-baseline ${PONTO[cor]}`} aria-hidden />;
}

/** A situação do site, sempre com cor e texto, e o motivo quando ele diz algo a mais. */
export default function SituacaoDoSite({ n }: { n: Negocio }) {
  const cor = corDe(n);
  const motivo = cor === "laranja" || cor === "cinza" ? motivoDaCor(n) : null;
  return (
    <p className="text-corpo">
      <span className={`font-semibold ${TEXTO[cor]}`}>
        <Bolinha cor={cor} />
        {cor === "verde" ? ROTULO_SITUACAO[n.situacao] : ROTULO_COR[cor]}
      </span>
      {motivo && <span className="text-suave">: {motivo}</span>}
    </p>
  );
}
