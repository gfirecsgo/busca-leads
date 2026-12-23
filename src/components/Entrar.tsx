"use client";
import { useId, useState } from "react";
import { entrarPorEmail } from "@/lib/lista";

/** Pede o e-mail e manda o link de entrada. Usado na tela de entrada e em "Salvar a lista na nuvem". */
export default function FormularioEntrar({ botao }: { botao: string }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);

  if (enviado)
    return (
      <div className="text-sm text-texto/80">
        <p role="status">
          Mandei um link para <b className="break-words">{email}</b>. Abra o e-mail neste aparelho e toque no link para entrar.
        </p>
        <button type="button" onClick={() => setEnviado(false)} className="mt-3 underline underline-offset-4 hover:text-texto">
          Não chegou? Mandar de novo
        </button>
      </div>
    );

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setFalha(null);
        setEnviando(true);
        try {
          await entrarPorEmail(email.trim());
          setEnviado(true);
        } catch (err) {
          setFalha(textoDaFalha(err));
        } finally {
          setEnviando(false);
        }
      }}
    >
      <label className="block text-sm text-texto/75" htmlFor={id}>
        Seu e-mail. Você recebe um link para entrar, sem senha.
      </label>
      <input
        id={id}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-2 w-full rounded-botao border border-linha bg-fundo px-3 py-2.5 text-base outline-none focus:border-acento/60"
      />
      {falha && <p role="alert" className="mt-2 text-sm text-ambar">{falha}</p>}
      <button disabled={enviando} className={`mt-3 w-full disabled:opacity-70 ${botao}`}>{enviando ? "Mandando…" : "Mandar o link"}</button>
    </form>
  );
}

function textoDaFalha(e: unknown) {
  const { code, status, message } = e as { code?: string; status?: number; message?: string };
  if (status === 429) return "Você pediu links demais em pouco tempo. Espere um pouco (pode levar até 1 hora) e tente de novo.";
  if (code === "otp_disabled" || code === "signup_disabled" || /signups? not allowed/i.test(message ?? ""))
    return "Este e-mail não tem acesso ao Radar.";
  return "Não consegui mandar o link. Veja a sua internet e tente de novo.";
}
