"use client";
import { useCallback, useEffect, useState } from "react";
import { nuvem } from "@/lib/nuvem";
import { sair } from "@/lib/lista";
import RadarNegocios, { Marca } from "./RadarNegocios";
import FormularioEntrar from "./Entrar";

type Estado = "conferindo" | "fora" | "dono" | "sem_acesso" | "sem_conexao";

/**
 * A tela de entrada do app publicado. É só conforto: quem protege a busca é o servidor
 * (src/lib/dono.ts), e quem protege a lista são as regras do banco.
 */
export default function Porta() {
  const [estado, setEstado] = useState<Estado>("conferindo");
  const [linkVencido, setLinkVencido] = useState(false);
  const [userId, setUserId] = useState<string | null>();

  useEffect(() => {
    if (!nuvem) return;
    const erroNoLink = /[#&?]error(_code)?=/.test(window.location.hash);
    if (erroNoLink) history.replaceState(null, "", window.location.pathname);
    void nuvem.auth.getSession().then(({ data }) => {
      setLinkVencido(erroNoLink);
      setUserId(data.session?.user.id ?? null);
    });
    const { data } = nuvem.auth.onAuthStateChange((_e, s) => setUserId(s?.user.id ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const conferir = useCallback(async () => {
    if (!nuvem || !userId) return;
    const { data, error, status } = await nuvem.rpc("e_dono");
    if (error) setEstado(status === 401 ? "fora" : "sem_conexao");
    else setEstado(data === true ? "dono" : "sem_acesso");
  }, [userId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a resposta vem do banco, depois
    void conferir();
  }, [conferir]);

  const mostrar: Estado = userId === null ? "fora" : estado;
  if (mostrar === "dono") return <RadarNegocios />;

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="painel w-full max-w-sm p-6">
        <h1 className="flex items-center gap-2.5 font-display text-xl font-bold leading-none">
          <Marca />
          Radar de Negócios
        </h1>
        {!nuvem ? (
          <p className="mt-5 text-texto/80">O login ainda não foi configurado neste endereço.</p>
        ) : mostrar === "conferindo" ? (
          <p role="status" className="mt-5 text-texto/75">Conferindo o seu login…</p>
        ) : mostrar === "fora" ? (
          <>
            {linkVencido && <p role="alert" className="mt-5 text-sm text-ambar">Esse link venceu ou já foi usado. Peça outro aqui embaixo.</p>}
            <div className="mt-5"><FormularioEntrar botao="botao-ouro h-12 text-base font-bold" /></div>
          </>
        ) : (
          <>
            <p role="alert" className="mt-5 text-texto/85">
              {mostrar === "sem_acesso" ? "Este e-mail não tem acesso ao Radar." : "Não consegui conferir o seu login. Veja a sua internet e tente de novo."}
            </p>
            <div className="mt-5 flex gap-3">
              {mostrar === "sem_conexao" && (
                <button onClick={() => { setEstado("conferindo"); void conferir(); }} className="botao-ouro h-11 px-5 font-bold">Tentar de novo</button>
              )}
              <button onClick={() => sair()} className="h-11 rounded-botao border border-linha px-5 text-texto/85 hover:text-texto">
                {mostrar === "sem_acesso" ? "Entrar com outro e-mail" : "Sair"}
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
