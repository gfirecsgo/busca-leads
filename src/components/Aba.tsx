/** Aba de texto com linha embaixo. `navegacao`: quando ela troca a tela, e não só filtra. */
export default function Aba({
  ativa, onClick, navegacao = false, children,
}: { ativa: boolean; onClick: () => void; navegacao?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      {...(navegacao ? { "aria-current": ativa ? ("page" as const) : undefined } : { "aria-pressed": ativa })}
      className={`min-h-11 whitespace-nowrap border-b-2 text-corpo transition-colors lg:min-h-9 ${
        ativa ? "border-texto font-semibold" : "border-transparent text-suave hover:text-texto"
      }`}
    >
      {children}
    </button>
  );
}

/** O número discreto ao lado do nome da aba. */
export const Conta = ({ children }: { children: React.ReactNode }) => (
  <span className="font-display font-normal tabular-nums text-suave">{children}</span>
);
