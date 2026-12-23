const TRACOS = {
  anterior: "M15 5l-7 7 7 7",
  proximo: "M9 5l7 7-7 7",
  fechar: "M6 6l12 12M18 6L6 18",
  baixar: "M12 4v11m0 0l-4-4m4 4l4-4M5 20h14",
  feito: "M5 13l4.5 4.5L19 7",
};

export function Icone({ nome }: { nome: keyof typeof TRACOS }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={TRACOS[nome]} />
    </svg>
  );
}

/** A marca: os anéis do radar com um sinal verde, que é um negócio sem site. */
export function Marca() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden>
      <g className="fill-none stroke-texto" strokeWidth="1.75">
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="4.5" />
      </g>
      <circle cx="18.5" cy="6" r="4" className="fill-verde stroke-fundo" strokeWidth="1.75" />
    </svg>
  );
}
