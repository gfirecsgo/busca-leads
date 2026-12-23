"use client";
import { useMemo, useState } from "react";
import Mapa, { MapaVarridos } from "./Mapa";
import Desempenho from "./Desempenho";
import { acharRepetida, useVarreduras, type Varredura } from "@/lib/varreduras";
import { NICHOS } from "@/lib/nichos";
import { ROTULO_SITUACAO, semSiteProprio } from "@/lib/classificar";
import { ORDEM_COR, ROTULO_COR, corDe, motivoDaCor, type Cor } from "@/lib/qualidade";
import { MODELO_DIAGNOSTICO, MODELO_PADRAO, MODELO_RETORNO, linkWhatsApp, montarMensagem } from "@/lib/mensagem";
import { DIAS_PARA_RETORNO, MAX_RETORNOS, diasDesde, precisaRetorno, textoDias } from "@/lib/retorno";
import { linkPrevia, montarDadosPrevia, type Remetente } from "@/lib/previa";
import { linkDiagnostico, montarDadosDiagnostico } from "@/lib/diagnostico";
import { compararPorNota, oportunidade, resumo, semDadosDoGoogle } from "@/lib/oportunidade";
import Carta from "./Carta";
import Detalhes, { SeloNota, type AcoesDiagnostico } from "./Oportunidade";
import { entrarPorEmail, sair, useMinhaLista, type EstadoNuvem } from "@/lib/lista";
import type { Contatos, Lead, Negocio, StatusLead } from "@/lib/tipos";
import ContatosLinha, { melhorWhats } from "./Contatos";
import { RAIOS_KM, RAIO_PADRAO_KM, rotuloRaio } from "@/lib/geo";
import type { Local } from "@/lib/local";
import { useEnvios } from "@/lib/envios";
import { baixarPlanilha } from "@/lib/planilha";

const ROTULO_TEL = { celular: "Celular", fixo: "Fixo", outro: "Outro", nenhum: "Sem telefone" };
const STATUS: { v: StatusLead; r: string }[] = [
  { v: "novo", r: "Novo" },
  { v: "enviado", r: "Mensagem enviada" },
  { v: "respondeu", r: "Respondeu" },
  { v: "fechado", r: "Fechado" },
  { v: "descartado", r: "Descartado" },
  { v: "nao_contatar", r: "Não quer contato" },
];
const CHAVE_MODELO = "radar-negocios:modelo";
const CHAVE_MODELO_DIAGNOSTICO = "radar-negocios:modelo-diagnostico";
const CHAVE_REMETENTE = "radar-negocios:remetente";
/** Endereço público onde a prévia abre no celular do cliente. Sem ele, a prévia só abre aqui. */
const PREVIA_PUBLICA = process.env.NEXT_PUBLIC_PREVIA_URL;
const CHAVE_MODELO_ANTIGA = "busca-leads:modelo";

/** "Failed to fetch" (e parecidos) quer dizer que o app não respondeu: quase sempre a janela do servidor foi fechada. */
function textoDoErro(e: unknown) {
  if (e instanceof TypeError || /failed to fetch|networkerror|load failed|fetch failed/i.test(String((e as Error)?.message)))
    return "O app não respondeu. Ele pode ter sido desligado. Abra de novo pelo atalho Radar de Negócios, na Área de Trabalho, e tente a busca outra vez.";
  return (e as Error)?.message || "Não deu certo. Tente de novo.";
}

export default function RadarNegocios() {
  const [nicho, setNicho] = useState(NICHOS[0].nome);
  const [regiao, setRegiao] = useState("");
  const [raioKm, setRaioKm] = useState<number>(RAIO_PADRAO_KM);
  const [buscado, setBuscado] = useState<{ nicho: string; regiao: string; centro: Local; raioKm: number } | null>(null);
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [demo, setDemo] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<"verde" | "laranja" | "todos">("todos");
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [aba, setAba] = useState<"resultados" | "lista" | "varridos" | "desempenho">("resultados");
  const [aviso, setAviso] = useState<Varredura | null>(null);
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [editandoModelo, setEditandoModelo] = useState(false);
  const [modelo, setModelo] = useState(() =>
    typeof window === "undefined" ? MODELO_PADRAO : localStorage.getItem(CHAVE_MODELO) ?? localStorage.getItem(CHAVE_MODELO_ANTIGA) ?? MODELO_PADRAO,
  );
  const [modeloDiag, setModeloDiag] = useState(() =>
    typeof window === "undefined" ? MODELO_DIAGNOSTICO : localStorage.getItem(CHAVE_MODELO_DIAGNOSTICO) ?? MODELO_DIAGNOSTICO,
  );
  /** negócios em que você escolheu mandar o diagnóstico junto da mensagem */
  const [comDiagnostico, setComDiagnostico] = useState<Set<string>>(new Set());
  const [ordem, setOrdem] = useState<Ordem>("padrao");
  const { lista, salvar, mudarStatus, marcarRetorno, remover, nuvem } = useMinhaLista();
  const naLista = useMemo(() => new Set(lista.map((l) => l.id)), [lista]);
  const { historico, registrar, apagar } = useVarreduras();
  const naoContatar = useMemo(() => new Set(lista.filter((l) => l.status === "nao_contatar").map((l) => l.id)), [lista]);
  const envios = useEnvios();
  const [limiteAviso, setLimiteAviso] = useState(false);
  const qtdRetorno = useMemo(() => lista.filter((l) => precisaRetorno(l)).length, [lista]);

  async function buscar(e?: React.FormEvent, mesmoAssim = false) {
    e?.preventDefault();
    if (!regiao.trim()) return setErro("Digite o bairro e a cidade.");
    setCarregando(true);
    setErro(null);
    setAviso(null);
    try {
      if (!mesmoAssim) {
        // acha o centro de graça e confere se essa área já foi varrida, antes de gastar uma busca do Google
        const l = await fetch("/api/local", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ regiao }),
        });
        const jl = await l.json();
        if (!l.ok) throw new Error(jl.erro ?? "Não deu certo. Tente de novo.");
        const repetida = acharRepetida(historico, nicho, jl.centro, raioKm);
        if (repetida) return setAviso(repetida);
      }
      const r = await fetch("/api/buscar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nicho, regiao, raioKm }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro ?? "Não deu certo. Tente de novo.");
      // verde (sem site) primeiro, depois laranja (site fraco), por fim quem tem site; dentro de cada cor, mais avaliações
      const ordenados = (j.negocios as Negocio[]).sort(
        (a, b) => ORDEM_COR[corDe(a)] - ORDEM_COR[corDe(b)] || b.avaliacoes - a.avaliacoes,
      );
      const comStatus = ordenados.map((n) => ({
        ...n,
        contatos: n.contatos ?? { emails: [], whatsapps: [], status: n.site ? "pendente" : "sem_site" },
      })) as Negocio[];
      setNegocios(comStatus);
      setMarcados(new Set());
      setDemo(j.demo);
      if (!j.demo) void lerSites(comStatus);
      setBuscado({ nicho, regiao: regiao.trim(), centro: j.centro, raioKm: j.raioKm });
      registrar({
        nicho,
        regiao: regiao.trim(),
        centro: j.centro,
        raioKm: j.raioKm,
        total: comStatus.length,
        semSite: comStatus.filter((n) => semSiteProprio(n.situacao)).length,
        demo: j.demo,
      });
      setAba("resultados");
      setSelecionado(null);
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setCarregando(false);
    }
  }

  async function lerSites(lista: Negocio[]) {
    const sites = lista.filter((n) => n.site).map((n) => ({ id: n.id, url: n.site! }));
    if (!sites.length) return;
    try {
      const r = await fetch("/api/enriquecer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sites }),
      });
      const { contatos } = (await r.json()) as { contatos: Record<string, Contatos> };
      setNegocios((atual) => atual.map((n) => (contatos[n.id] ? { ...n, contatos: contatos[n.id] } : n)));
    } catch {
      setNegocios((atual) =>
        atual.map((n) => (n.contatos?.status === "pendente" ? { ...n, contatos: { ...n.contatos, status: "falhou" } } : n)),
      );
    }
  }

  const filtrados = filtro === "todos" ? negocios : negocios.filter((n) => corDe(n) === filtro);
  const visiveis =
    ordem === "nota" ? [...filtrados].sort(compararPorNota(() => buscado?.nicho ?? "", (n) => naoContatar.has(n.id))) : filtrados;
  const escolhido = negocios.find((n) => n.id === selecionado) ?? null;
  const posicao = visiveis.findIndex((n) => n.id === selecionado);
  const irPara = (n: Negocio | undefined) => (posicao >= 0 && n ? () => setSelecionado(n.id) : null);
  const statusNaLista = lista.find((l) => l.id === selecionado)?.status;
  const qtdCor = (c: Cor) => negocios.filter((n) => corDe(n) === c).length;
  const livres = (lista: Negocio[]) => lista.filter((n) => !naLista.has(n.id)).map((n) => n.id);
  const marcadosValidos = negocios.filter((n) => marcados.has(n.id) && !naLista.has(n.id));
  function marcar(id: string) {
    setMarcados((m) => {
      const novo = new Set(m);
      if (novo.has(id)) novo.delete(id);
      else novo.add(id);
      return novo;
    });
  }
  function salvarMarcados() {
    if (!buscado || !marcadosValidos.length) return;
    salvar(marcadosValidos, buscado.nicho, buscado.regiao);
    setMarcados(new Set());
  }

  const [remetente, setRemetente] = useState<Remetente>(() => {
    try {
      return JSON.parse((typeof window !== "undefined" && localStorage.getItem(CHAVE_REMETENTE)) || "") as Remetente;
    } catch {
      return { nome: "", whatsapp: "" };
    }
  });

  const previaDe = (n: Negocio, nichoDoLead: string, base = PREVIA_PUBLICA) =>
    base ? linkPrevia(base, montarDadosPrevia(n, nichoDoLead, remetente)) : null;

  function abrirPrevia(n: Negocio, nichoDoLead: string) {
    window.open(previaDe(n, nichoDoLead, PREVIA_PUBLICA ?? window.location.origin)!, "_blank");
  }

  const diagnosticoDe = (n: Negocio, nichoDoLead: string, base: string) => {
    // só compara com a busca que está na tela, e só quem veio nela
    const naBusca = buscado?.nicho === nichoDoLead && negocios.some((x) => x.id === n.id);
    return linkDiagnostico(
      base,
      montarDadosDiagnostico(n, nichoDoLead, remetente, new Date(), naBusca
        ? { comSite: negocios.filter((x) => !semSiteProprio(x.situacao)).length, total: negocios.length, raioKm: buscado.raioKm, lugar: buscado.regiao }
        : null),
    );
  };

  const acoesDiagnostico = (n: Negocio, nichoDoLead: string): AcoesDiagnostico => ({
    link: semDadosDoGoogle(n) ? null : diagnosticoDe(n, nichoDoLead, PREVIA_PUBLICA || window.location.origin),
    publico: !!PREVIA_PUBLICA,
    semRemetente: !remetente.whatsapp.trim(),
    incluir: comDiagnostico.has(n.id),
    bloqueado: naoContatar.has(n.id),
    onIncluir: (v) =>
      setComDiagnostico((atual) => {
        const novo = new Set(atual);
        if (v) novo.add(n.id);
        else novo.delete(n.id);
        return novo;
      }),
  });

  function enviar(n: Negocio | Lead, nichoDoLead: string, regiaoDoLead: string) {
    const numero = melhorWhats(n);
    if (!numero || naoContatar.has(n.id)) return;
    if (!envios.podeMandar()) return setLimiteAviso(true);
    envios.registrar();
    const diagnostico =
      PREVIA_PUBLICA && comDiagnostico.has(n.id) && !semDadosDoGoogle(n) ? diagnosticoDe(n, nichoDoLead, PREVIA_PUBLICA) : null;
    const texto = montarMensagem(n, nichoDoLead, diagnostico ? modeloDiag : modelo, previaDe(n, nichoDoLead), diagnostico);
    window.open(linkWhatsApp(numero, texto), "_blank");
    salvar([n], nichoDoLead, regiaoDoLead, "enviado");
  }

  function enviarRetorno(l: Lead) {
    const numero = melhorWhats(l);
    if (!numero) return;
    if (!envios.podeMandar()) return setLimiteAviso(true);
    envios.registrar();
    window.open(linkWhatsApp(numero, montarMensagem(l, l.nicho, MODELO_RETORNO)), "_blank");
    marcarRetorno(l.id);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:pt-12">
      <header className="flex flex-wrap items-center gap-4">
        <Logo />
        <div>
          <h1 className="font-display text-[1.75rem] font-semibold leading-none tracking-tight text-texto sm:text-[2.25rem]">
            Radar de Negócios
          </h1>
          <p className="mt-1.5 text-[15px] text-texto/60">Encontre no seu bairro quem ainda não tem site.</p>
        </div>
        <Nuvem {...nuvem} />
      </header>

      <form
        onSubmit={buscar}
        className="mt-8 grid gap-3 rounded-[22px] border border-linha bg-painel/80 p-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end sm:p-4 lg:grid-cols-[1fr_1.2fr_auto_auto]"
      >
        <label className="block">
          <span className="pl-1 text-[13px] text-texto/60">O que procurar</span>
          <span className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-linha bg-fundo px-3.5 py-3 transition-colors focus-within:border-fosforo/70">
            <Icone d="M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z" />
            <select
              value={nicho}
              onChange={(e) => setNicho(e.target.value)}
              className="w-full cursor-pointer appearance-none bg-transparent text-base text-texto outline-none"
            >
              {[...new Set(NICHOS.map((n) => n.grupo))].map((g) => (
                <optgroup key={g} label={g} className="bg-painel">
                  {NICHOS.filter((n) => n.grupo === g).map((n) => (
                    <option key={n.nome} className="bg-painel">{n.nome}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </span>
        </label>
        <label className="block">
          <span className="pl-1 text-[13px] text-texto/60">Onde</span>
          <span className="mt-1.5 flex items-center gap-2.5 rounded-xl border border-linha bg-fundo px-3.5 py-3 transition-colors focus-within:border-fosforo/70">
            <Icone d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zm0-9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
            <input
              value={regiao}
              onChange={(e) => setRegiao(e.target.value)}
              placeholder="Bairro e cidade, ex.: Canaã, Viana"
              className="w-full bg-transparent text-base text-texto outline-none placeholder:text-texto/35"
            />
          </span>
        </label>
        <label className="block">
          <span className="pl-1 text-[13px] text-texto/60">Raio</span>
          <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-linha bg-fundo px-3.5 py-3 transition-colors focus-within:border-fosforo/70">
            <Icone d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
            <select
              value={raioKm}
              onChange={(e) => setRaioKm(Number(e.target.value))}
              className="w-full cursor-pointer appearance-none bg-transparent pr-1 text-base text-texto outline-none"
            >
              {RAIOS_KM.map((r) => (
                <option key={r} value={r} className="bg-painel">{rotuloRaio(r)}</option>
              ))}
            </select>
          </span>
        </label>
        <button
          disabled={carregando}
          className="group flex items-center justify-center gap-2.5 rounded-xl bg-fosforo px-6 py-3.5 font-display text-[15px] font-semibold text-fundo shadow-[0_0_28px_-6px_#39ff88] transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fosforo disabled:opacity-70"
        >
          <span className="relative grid size-4 place-items-center">
            <span className="absolute size-4 rounded-full border-2 border-fundo/70" />
            <span className={`size-1.5 rounded-full bg-fundo ${carregando ? "motion-safe:animate-ping" : ""}`} />
          </span>
          {carregando ? "Varrendo…" : "Varrer o bairro"}
        </button>
      </form>
      {erro && <p className="mt-3 text-center text-sm text-fosforo">{erro}</p>}
      {limiteAviso && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-ambar/40 bg-ambar/[0.08] px-4 py-3 text-sm">
          <p className="flex-1 text-texto/85">
            Você já mandou {envios.qtd} mensagens hoje, que é o seu limite. Mandar muitas mensagens para quem não te conhece pode
            fazer o WhatsApp bloquear o seu número. Continue amanhã, ou mude o limite em Editar mensagem.
          </p>
          <button onClick={() => setLimiteAviso(false)} className="rounded-full px-3 py-1.5 text-texto/70 hover:text-texto">Fechar</button>
        </div>
      )}
      {aviso && (
        <div role="alert" className="mt-4 flex flex-col gap-3 rounded-2xl border border-ambar/40 bg-ambar/[0.07] p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-texto/85">
            Você já varreu <b className="font-semibold text-texto">{aviso.nicho.toLowerCase()}</b> nessa área em{" "}
            {new Date(aviso.quando).toLocaleDateString("pt-BR")} ({rotuloRaio(aviso.raioKm)} de {aviso.centro.nome}):{" "}
            {aviso.total} negócios, {aviso.semSite} sem site. Quem você salvou está na Minha lista. Varrer de novo gasta 1 busca do Google.
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              onClick={() => setAviso(null)}
              className="rounded-full bg-ambar px-4 py-2 text-sm font-semibold text-fundo transition hover:brightness-110"
            >
              Não varrer
            </button>
            <button
              onClick={() => buscar(undefined, true)}
              className="rounded-full border border-ambar/50 px-4 py-2 text-sm text-ambar transition hover:bg-ambar/10"
            >
              Varrer de novo
            </button>
          </div>
        </div>
      )}

      <div className="mt-10 flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-linha p-1 text-sm">
        <Aba ativa={aba === "resultados"} onClick={() => setAba("resultados")}>
          Resultados <span className="text-texto/45">{negocios.length}</span>
        </Aba>
        <Aba ativa={aba === "lista"} onClick={() => setAba("lista")}>
          Minha lista <span className="text-texto/45">{lista.length}</span>
          {qtdRetorno > 0 && (
            <span className="ml-1.5 rounded-full bg-ambar px-1.5 py-px text-[11px] font-semibold text-fundo" title="Esperando retorno">
              {qtdRetorno}
            </span>
          )}
        </Aba>
        <Aba ativa={aba === "varridos"} onClick={() => setAba("varridos")}>
          Bairros varridos <span className="text-texto/45">{historico.length}</span>
        </Aba>
        <Aba ativa={aba === "desempenho"} onClick={() => setAba("desempenho")}>
          Desempenho
        </Aba>
      </div>

      {aba === "resultados" ? (
        <section className={`mt-5 grid gap-4 ${escolhido ? "lg:grid-cols-[minmax(0,1fr)_400px]" : "lg:grid-cols-[minmax(0,1fr)_340px]"}`}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-texto/70">
                {buscado ? (
                  <>
                    <b className="text-texto">{negocios.length}</b> negócios de <b className="text-texto">{buscado.nicho}</b> a até{" "}
                    {rotuloRaio(buscado.raioKm)} de <b className="text-texto">{buscado.centro.nome}</b>
                  </>
                ) : (
                  "Escolha um nicho e um bairro para começar."
                )}
              </p>
              {negocios.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 text-sm">
                  <Aba ativa={filtro === "verde"} onClick={() => setFiltro("verde")}>
                    <Bolinha cor="verde" /> Sem site <span className="text-texto/45">{qtdCor("verde")}</span>
                  </Aba>
                  <Aba ativa={filtro === "laranja"} onClick={() => setFiltro("laranja")}>
                    <Bolinha cor="laranja" /> Site fraco <span className="text-texto/45">{qtdCor("laranja")}</span>
                  </Aba>
                  <Aba ativa={filtro === "todos"} onClick={() => setFiltro("todos")}>
                    Todos <span className="text-texto/45">{negocios.length}</span>
                  </Aba>
                </div>
              )}
            </div>
            {negocios.length > 0 && buscado && <Resumo negocios={negocios} nicho={buscado.nicho} />}
            {negocios.length > 0 && (
              <EscolhaOrdem valor={ordem} onChange={setOrdem} padrao="Situação do site" />
            )}
            {negocios.length > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-linha bg-painel/60 px-4 py-2.5 text-sm">
                <span className="text-texto/60">Marcar:</span>
                <button onClick={() => setMarcados(new Set(livres(negocios.filter((n) => corDe(n) === "verde"))))} className="text-texto/80 hover:text-fosforo">
                  os sem site
                </button>
                <button
                  onClick={() => setMarcados(new Set(livres(negocios.filter((n) => corDe(n) === "verde" || corDe(n) === "laranja"))))}
                  className="text-texto/80 hover:text-fosforo"
                >
                  sem site e site fraco
                </button>
                <button onClick={() => setMarcados(new Set(livres(visiveis)))} className="text-texto/80 hover:text-fosforo">
                  todos da tela
                </button>
                {marcadosValidos.length > 0 && (
                  <button onClick={() => setMarcados(new Set())} className="text-texto/50 hover:text-texto">
                    desmarcar
                  </button>
                )}
                <button
                  onClick={salvarMarcados}
                  disabled={!marcadosValidos.length}
                  className="ml-auto rounded-full bg-fosforo px-4 py-1.5 font-semibold text-fundo transition hover:brightness-110 disabled:bg-painel-claro disabled:text-texto/40"
                >
                  Salvar marcados na lista{marcadosValidos.length ? ` (${marcadosValidos.length})` : ""}
                </button>
              </div>
            )}
            {demo && (
              <p className="mt-3 rounded-xl border border-ambar/30 bg-ambar/10 px-4 py-2 text-sm text-ambar">
                Modo demonstração: estes negócios são exemplos. Com a chave do Google, a busca fica real.
              </p>
            )}

            {visiveis.length > 0 && (
              <ul className="mt-4 divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-painel">
                {visiveis.map((n) => (
                  <Linha
                    key={n.id}
                    n={n}
                    nicho={buscado?.nicho ?? ""}
                    indice={negocios.indexOf(n)}
                    ativo={selecionado === n.id}
                    salvo={naLista.has(n.id)}
                    marcado={marcados.has(n.id)}
                    bloqueado={naoContatar.has(n.id)}
                    onSelecionar={() => setSelecionado(n.id)}
                    onDetalhes={() => setSelecionado(selecionado === n.id ? null : n.id)}
                    onMarcar={() => marcar(n.id)}
                    onMensagem={() => buscado && enviar(n, buscado.nicho, buscado.regiao)}
                    onPrevia={() => buscado && abrirPrevia(n, buscado.nicho)}
                  />
                ))}
              </ul>
            )}
            {negocios.length > 0 && (
              <button
                onClick={() => setEditandoModelo(true)}
                className="mt-3 w-full rounded-2xl border border-linha bg-painel px-4 py-3 text-left text-sm text-texto/70 hover:text-texto"
              >
                ✎ Editar a mensagem que vai para o WhatsApp
              </button>
            )}
            {negocios.length > 0 && (
              <p className={`mt-2 text-center text-xs ${envios.atingido ? "text-ambar" : "text-texto/45"}`}>
                Hoje: {envios.qtd} de {envios.limite} mensagens
              </p>
            )}
            <p className="mt-6 text-center text-xs text-texto/45">Dados do Google Maps</p>
          </div>
          <div className={`order-first h-64 lg:order-none lg:sticky lg:top-4 lg:flex lg:flex-col lg:gap-3 ${escolhido ? "lg:h-[calc(100dvh-2rem)]" : "lg:h-[440px]"}`}>
          {/* o mapa é sempre o mesmo elemento: só muda de tamanho, para não gastar outra carga do Google */}
          <div
            className={`relative overflow-hidden border-fosforo/25 bg-fundo shadow-[inset_0_0_60px_-10px_#39ff8822] lg:rounded-[22px] lg:border ${
              escolhido ? "max-lg:fixed max-lg:inset-x-0 max-lg:top-0 max-lg:z-40 max-lg:h-[calc(34dvh+22px)] lg:h-[34dvh] lg:shrink-0" : "h-full rounded-[22px] border"
            }`}
          >
            <Mapa
              negocios={negocios}
              selecionado={selecionado}
              onSelecionar={setSelecionado}
              varrendo={carregando}
              centro={buscado?.centro ?? null}
              raioKm={buscado?.raioKm ?? raioKm}
            />
            {negocios.length > 0 && (
              <p className="pointer-events-none absolute left-2 top-2 flex gap-3 rounded-full bg-fundo/85 px-3 py-1.5 text-[11px] text-texto/80 backdrop-blur">
                <span><Bolinha cor="verde" />Sem site</span>
                <span><Bolinha cor="laranja" />Site fraco</span>
                <span><Bolinha cor="vermelho" />Site bom</span>
              </p>
            )}
          </div>
          {escolhido && buscado && (
            <Carta
              n={escolhido}
              nicho={buscado.nicho}
              diagnostico={acoesDiagnostico(escolhido, buscado.nicho)}
              onPrevia={() => abrirPrevia(escolhido, buscado.nicho)}
              onAnterior={irPara(visiveis[posicao - 1])}
              onProximo={irPara(visiveis[posicao + 1])}
              onFechar={() => setSelecionado(null)}
              mensagem={
                <BotaoMensagem
                  principal
                  disponivel={!!melhorWhats(escolhido) && !naoContatar.has(escolhido.id)}
                  bloqueado={naoContatar.has(escolhido.id)}
                  onClick={() => enviar(escolhido, buscado.nicho, buscado.regiao)}
                />
              }
              situacaoNaLista={
                statusNaLista ? (
                  <label className="flex items-center gap-2 text-sm text-texto/65">
                    Na sua lista:
                    <SeletorStatus valor={statusNaLista} onChange={(s) => mudarStatus(escolhido.id, s)} />
                  </label>
                ) : (
                  <button
                    onClick={() => salvar([escolhido], buscado.nicho, buscado.regiao)}
                    className="rounded-full border border-linha px-4 py-2 text-sm text-texto/85 transition-colors hover:border-texto/40 hover:text-texto"
                  >
                    Salvar na minha lista
                  </button>
                )
              }
            />
          )}
          </div>
        </section>
      ) : aba === "lista" ? (
        <MinhaLista
          lista={lista}
          onStatus={mudarStatus}
          onRemover={remover}
          onMensagem={(l) => enviar(l, l.nicho, l.regiao)}
          onRetorno={enviarRetorno}
          onPrevia={(l) => abrirPrevia(l, l.nicho)}
          diagnostico={(l) => acoesDiagnostico(l, l.nicho)}
        />
      ) : aba === "desempenho" ? (
        <Desempenho lista={lista} />
      ) : (
        <Varridos historico={historico} onApagar={apagar} />
      )}

      {editandoModelo && (
        <EditorModelo
          modelo={modelo}
          modeloDiag={modeloDiag}
          previa={
            negocios[0] && buscado
              ? (t, comDiag) =>
                  montarMensagem(
                    negocios[0], buscado.nicho, t, previaDe(negocios[0], buscado.nicho),
                    comDiag ? diagnosticoDe(negocios[0], buscado.nicho, PREVIA_PUBLICA || window.location.origin) : null,
                  )
              : null
          }
          remetente={remetente}
          limite={envios.limite}
          onSalvar={(m, md, r, lim) => {
            envios.setLimite(lim);
            setLimiteAviso(false);
            setModelo(m);
            localStorage.setItem(CHAVE_MODELO, m);
            setModeloDiag(md);
            localStorage.setItem(CHAVE_MODELO_DIAGNOSTICO, md);
            setRemetente(r);
            localStorage.setItem(CHAVE_REMETENTE, JSON.stringify(r));
            setEditandoModelo(false);
          }}
          onFechar={() => setEditandoModelo(false)}
        />
      )}
    </main>
  );
}

const ESTILO_COR: Record<Cor, string> = {
  verde: "bg-fosforo/12 text-fosforo ring-1 ring-fosforo/35",
  laranja: "bg-laranja/12 text-laranja ring-1 ring-laranja/35",
  vermelho: "bg-vermelho/10 text-vermelho/85 ring-1 ring-vermelho/25",
  cinza: "bg-painel-claro text-texto/70",
};
const FUNDO_COR: Record<Cor, string> = { verde: "bg-fosforo", laranja: "bg-laranja", vermelho: "bg-vermelho/70", cinza: "bg-texto/30" };

function Bolinha({ cor }: { cor: Cor }) {
  return <span className={`mr-1 inline-block size-2 rounded-full align-middle ${FUNDO_COR[cor]}`} aria-hidden />;
}

function SeletorStatus({ valor, onChange }: { valor: StatusLead; onChange: (s: StatusLead) => void }) {
  return (
    <select
      value={valor}
      onChange={(e) => onChange(e.target.value as StatusLead)}
      aria-label="Situação do contato"
      className="rounded-full border border-linha bg-painel px-3 py-2 text-sm text-texto outline-none focus-visible:border-fosforo/60"
    >
      {STATUS.map((s) => <option key={s.v} value={s.v}>{s.r}</option>)}
    </select>
  );
}

/** Os números da busca, para saber de cara se o bairro vale a pena. */
function Resumo({ negocios, nicho }: { negocios: Negocio[]; nicho: string }) {
  const r = resumo(negocios, nicho);
  const itens: [string, number | null][] = [
    ["Quentes", r.quentes],
    ["Sem site", r.semSite],
    ["Com WhatsApp", r.comWhatsApp],
    ["Com e-mail", r.comEmail],
    ["Nota média", r.media],
  ];
  return (
    <dl className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-linha bg-linha sm:grid-cols-5">
      {itens.map(([rotulo, valor]) => (
        <div key={rotulo} className="flex flex-col-reverse justify-end bg-painel px-4 py-3">
          <dt className="text-[13px] text-texto/65">{rotulo}</dt>
          <dd className="font-display text-2xl font-semibold tabular-nums">{valor ?? "—"}</dd>
        </div>
      ))}
      <div className="bg-painel sm:hidden" aria-hidden />
    </dl>
  );
}

type Ordem = "padrao" | "nota";

function EscolhaOrdem({ valor, onChange, padrao }: { valor: Ordem; onChange: (o: Ordem) => void; padrao: string }) {
  return (
    <label className="mt-3 flex w-fit items-center gap-2 text-sm text-texto/60">
      Ordenar por
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value as Ordem)}
        className="cursor-pointer rounded-full border border-linha bg-painel px-3 py-1.5 text-sm text-texto outline-none focus-visible:border-fosforo/60"
      >
        <option value="padrao">{padrao}</option>
        <option value="nota">Nota de oportunidade</option>
      </select>
    </label>
  );
}

function Linha({
  n, nicho, indice, ativo, salvo, marcado, bloqueado, onSelecionar, onDetalhes, onMarcar, onMensagem, onPrevia,
}: {
  n: Negocio; nicho: string; onDetalhes: () => void; indice: number; ativo: boolean; salvo: boolean; marcado: boolean; bloqueado: boolean;
  onSelecionar: () => void; onMarcar: () => void; onMensagem: () => void; onPrevia: () => void;
}) {
  const cor = corDe(n);
  const motivo = motivoDaCor(n);
  const rotulo = cor === "verde" ? ROTULO_SITUACAO[n.situacao] : ROTULO_COR[cor];
  return (
    <li
      onClick={onSelecionar}
      className={`flex flex-col gap-3 border-l-2 px-4 py-4 transition sm:flex-row sm:flex-wrap sm:items-center ${
        cor === "verde" ? "border-l-fosforo/70" : cor === "laranja" ? "border-l-laranja/70" : cor === "vermelho" ? "border-l-vermelho/40" : "border-l-transparent"
      } ${ativo ? "bg-fosforo/[0.06]" : marcado ? "bg-fosforo/[0.03]" : "hover:bg-painel-claro"}`}
    >
      <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
        {salvo ? (
          <span title="Já está na sua lista" className="grid size-5 place-items-center rounded-md bg-fosforo/20 text-[12px] text-fosforo">✓</span>
        ) : (
          <input
            type="checkbox"
            checked={marcado}
            onChange={onMarcar}
            aria-label={`Marcar ${n.nome} para salvar`}
            className="size-5 cursor-pointer accent-[#39ff88]"
          />
        )}
        <span className="hidden size-7 shrink-0 place-items-center rounded-full border border-linha text-xs text-texto/70 sm:grid">
          {indice + 1}
        </span>
      </div>
      <div className="min-w-0 flex-1 sm:basis-72">
        <p className="truncate font-medium">
          {n.nome}
          {salvo && <span className="ml-2 text-[12px] font-normal text-fosforo/80">na sua lista</span>}
        </p>
        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-texto/60">
          <span className={`rounded-md px-1.5 py-0.5 text-[12px] font-medium ${ESTILO_COR[cor]}`}>{rotulo}</span>
          <SeloNota o={oportunidade(n, nicho)} aberto={ativo} onClick={onDetalhes} />
          {motivo && <span className={cor === "laranja" ? "text-laranja/90" : ""}>{motivo}</span>}
          <span className={n.tipoTelefone === "celular" ? "text-fosforo/80" : ""}>{ROTULO_TEL[n.tipoTelefone]}</span>
          {n.bairro && <span>{n.bairro}</span>}
          {n.nota && <span>★ {n.nota.toLocaleString("pt-BR")} ({n.avaliacoes})</span>}
        </p>
        <ContatosLinha n={n} />
      </div>
      <div className="flex flex-wrap items-center gap-2" onClick={(e) => e.stopPropagation()}>
        {n.googleUrl && (
          <a href={n.googleUrl} target="_blank" rel="noreferrer" title="Abrir no Google Maps" className={botaoRedondo}>
            G
          </a>
        )}
        {n.site && (
          <a href={n.site} target="_blank" rel="noreferrer" title="Abrir o site" className={botaoRedondo}>
            ↗
          </a>
        )}
        <button onClick={onPrevia} title="Ver a prévia de site para este negócio" className={`${botaoRedondo} w-auto px-3 text-[13px]`}>
          Prévia
        </button>
        <BotaoDiagnostico aberto={ativo} onClick={onDetalhes} />
        <BotaoMensagem disponivel={!!melhorWhats(n) && !bloqueado} bloqueado={bloqueado} onClick={onMensagem} />
      </div>
    </li>
  );
}

function MinhaLista({
  lista, onStatus, onRemover, onMensagem, onRetorno, onPrevia, diagnostico,
}: {
  lista: Lead[];
  onStatus: (id: string, s: StatusLead) => void;
  onRemover: (id: string) => void;
  onMensagem: (l: Lead) => void;
  onRetorno: (l: Lead) => void;
  onPrevia: (l: Lead) => void;
  diagnostico: (l: Lead) => AcoesDiagnostico;
}) {
  const [ordem, setOrdem] = useState<Ordem>("padrao");
  const [aberto, setAberto] = useState<string | null>(null);
  const retornar = lista.filter((l) => precisaRetorno(l));
  const [ver, setVer] = useState<StatusLead | "todos" | "retorno">(() => (retornar.length ? "retorno" : "todos"));
  if (!lista.length)
    return <p className="mt-8 text-texto/60">Sua lista está vazia. Salve negócios pelo “+” ou pelo botão Mensagem.</p>;
  const mostrados =
    ver === "retorno"
      ? [...retornar].sort((a, b) => (a.enviadoEm ?? a.salvoEm).localeCompare(b.enviadoEm ?? b.salvoEm))
      : [...lista].reverse().filter((l) => ver === "todos" || l.status === ver);
  if (ordem === "nota") mostrados.sort(compararPorNota((l) => l.nicho, (l) => l.status === "nao_contatar"));
  return (
    <section className="mt-5">
      <div className="flex flex-wrap gap-1 text-sm">
        {retornar.length > 0 && (
          <Aba ativa={ver === "retorno"} onClick={() => setVer("retorno")} tom="ambar">
            Retornar <span className="opacity-70">{retornar.length}</span>
          </Aba>
        )}
        <Aba ativa={ver === "todos"} onClick={() => setVer("todos")}>Todos <span className="text-texto/45">{lista.length}</span></Aba>
        {STATUS.map((s) => (
          <Aba key={s.v} ativa={ver === s.v} onClick={() => setVer(s.v)}>
            {s.r} <span className="text-texto/45">{lista.filter((l) => l.status === s.v).length}</span>
          </Aba>
        ))}
        <button
          onClick={() => baixarPlanilha(lista)}
          title="Baixar a lista em planilha (abre no Excel)"
          className="ml-auto flex items-center gap-2 rounded-full border border-linha bg-painel px-4 py-2 text-sm text-texto/80 transition hover:bg-painel-claro hover:text-texto"
        >
          <Icone d="M12 4v11m0 0l-4-4m4 4l4-4M5 20h14" />
          Baixar planilha
        </button>
      </div>
      <EscolhaOrdem valor={ordem} onChange={setOrdem} padrao={ver === "retorno" ? "Mais tempo sem resposta" : "Salvos por último"} />
      {ver === "retorno" && (
        <p className="mt-4 max-w-2xl text-sm text-texto/60">
          Estes receberam mensagem há {DIAS_TEXTO} ou mais e não responderam. O botão Retorno abre o WhatsApp com uma segunda
          mensagem curta, que oferece parar de mandar. Se a pessoa pedir, marque “Não quer contato” e o app não deixa mandar de novo.
        </p>
      )}
      {mostrados.length === 0 ? (
        <p className="mt-6 text-sm text-texto/50">Nada aqui por enquanto.</p>
      ) : (
        <ul className="mt-4 divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-painel">
          {mostrados.map((l) => {
            const atrasado = precisaRetorno(l);
            const bloqueado = l.status === "nao_contatar";
            const detalhar = () => setAberto(aberto === l.id ? null : l.id);
            return (
              <li key={l.id} className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center ${bloqueado ? "opacity-60" : ""}`}>
                <div className="min-w-0 flex-1 sm:basis-72">
                  <p className="truncate font-medium">
                    {l.nome}
                    {!l.endereco && l.googleUrl && (
                      <a href={l.googleUrl} target="_blank" rel="noreferrer" className="ml-2 text-[13px] font-normal text-fosforo underline-offset-4 hover:underline">
                        ver no Google Maps
                      </a>
                    )}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-texto/60">
                    <span>{l.nicho}, {l.bairro || l.regiao}. {ROTULO_SITUACAO[l.situacao]}</span>
                    <SeloNota o={oportunidade(l, l.nicho)} aberto={aberto === l.id} onClick={detalhar} />
                  </p>
                  {l.status === "enviado" && (
                    <p className={`mt-1 text-[13px] ${atrasado ? "text-ambar" : "text-texto/50"}`}>
                      {(l.retornos ?? 0) > 0 ? "Retorno mandado" : "Mensagem mandada"} {textoDias(diasDesde(l.enviadoEm ?? l.salvoEm))}
                      {(l.retornos ?? 0) > 0 && `, ${l.retornos} de ${MAX_RETORNOS} retornos`}
                    </p>
                  )}
                  <ContatosLinha n={l} />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <SeletorStatus valor={l.status} onChange={(s) => onStatus(l.id, s)} />
                  <button
                    onClick={() => onPrevia(l)}
                    disabled={semDadosDoGoogle(l)}
                    title="Ver a prévia de site para este negócio"
                    className={`${botaoRedondo} w-auto px-3 text-[13px] disabled:text-texto/40`}
                  >
                    Prévia
                  </button>
                  <BotaoDiagnostico aberto={aberto === l.id} onClick={detalhar} />
                  {atrasado ? (
                    <button
                      onClick={() => onRetorno(l)}
                      disabled={!melhorWhats(l)}
                      title="Abrir o WhatsApp com a mensagem de retorno"
                      className="rounded-full bg-ambar px-4 py-2 text-sm font-semibold text-fundo transition hover:brightness-110 disabled:opacity-40"
                    >
                      Retorno
                    </button>
                  ) : (
                    <BotaoMensagem disponivel={!!melhorWhats(l) && !bloqueado} bloqueado={bloqueado} onClick={() => onMensagem(l)} />
                  )}
                  <button onClick={() => onRemover(l.id)} title="Tirar da lista" className={botaoRedondo}>×</button>
                </div>
                {aberto === l.id && <Detalhes n={l} nicho={l.nicho} diagnostico={diagnostico(l)} />}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Nuvem({ estado, email }: { estado: EstadoNuvem; email: string | null }) {
  const [aberto, setAberto] = useState(false);
  const [texto, setTexto] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [falha, setFalha] = useState<string | null>(null);
  if (estado === "desligada") return null;

  if (estado !== "fora") {
    const tom = estado === "ok" || estado === "sincronizando" ? "text-fosforo" : "text-ambar";
    const texto = {
      ok: "Lista salva na nuvem",
      sincronizando: "Juntando a lista com a nuvem…",
      erro: "Sem conexão com a nuvem. A lista continua salva aqui.",
      sem_permissao: "Este e-mail não tem acesso à lista na nuvem.",
    }[estado];
    return (
      <div className="ml-auto flex items-center gap-3 text-sm">
        <span className={`flex items-center gap-2 ${tom}`}>
          <span className={`size-2 rounded-full bg-current ${estado === "sincronizando" ? "motion-safe:animate-pulse" : ""}`} />
          {texto}
        </span>
        <span className="hidden text-texto/45 sm:inline">{email}</span>
        <button onClick={() => sair()} className="text-texto/60 underline-offset-4 hover:text-texto hover:underline">
          Sair
        </button>
      </div>
    );
  }

  return (
    <div className="relative ml-auto">
      <button
        onClick={() => setAberto((a) => !a)}
        className="rounded-full border border-linha px-4 py-2 text-sm text-texto/80 transition hover:border-fosforo/50 hover:text-texto"
      >
        Salvar a lista na nuvem
      </button>
      {aberto && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setFalha(null);
            try {
              await entrarPorEmail(texto.trim());
              setEnviado(true);
            } catch (err) {
              setFalha((err as Error).message);
            }
          }}
          className="absolute right-0 z-20 mt-2 w-80 rounded-2xl border border-linha bg-painel p-4 shadow-2xl"
        >
          {enviado ? (
            <p className="text-sm text-texto/80">
              Mandei um link para <b>{texto}</b>. Abra o e-mail neste computador e clique no link para entrar.
            </p>
          ) : (
            <>
              <label className="block text-sm text-texto/70" htmlFor="email-nuvem">
                Seu e-mail. Você recebe um link para entrar, sem senha.
              </label>
              <input
                id="email-nuvem"
                type="email"
                required
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                className="mt-2 w-full rounded-xl border border-linha bg-fundo px-3 py-2.5 text-base outline-none focus:border-fosforo/60"
              />
              {falha && <p className="mt-2 text-sm text-ambar">{falha}</p>}
              <button className="mt-3 w-full rounded-full bg-fosforo px-4 py-2 text-sm font-semibold text-fundo">Mandar o link</button>
            </>
          )}
        </form>
      )}
    </div>
  );
}

function Varridos({
  historico, onApagar,
}: { historico: Varredura[]; onApagar: (id: string) => void }) {
  const nichos = [...new Set(historico.map((v) => v.nicho))].sort();
  const [filtro, setFiltro] = useState<string>("todos");
  const [ativa, setAtiva] = useState<string | null>(null);
  const mostrados = [...historico]
    .filter((v) => filtro === "todos" || v.nicho === filtro)
    .sort((a, b) => b.quando.localeCompare(a.quando));
  const areas = mostrados.map((v) => ({ id: v.id, centro: v.centro, raioKm: v.raioKm, rotulo: `${v.nicho}, ${v.centro.nome}` }));
  return (
    <section className="mt-5 grid gap-4 lg:grid-cols-[1fr_400px]">
      <div className="min-w-0">
        <p className="max-w-2xl text-sm text-texto/60">
          Cada busca fica guardada aqui com o seu círculo. Se você varrer de novo uma área já coberta no mesmo nicho, o app
          avisa antes de gastar a busca. Os negócios em si não ficam guardados aqui (as regras do Google não deixam): salve os
          que interessam na Minha lista.
        </p>
        {nichos.length > 1 && (
          <div className="mt-4 flex flex-wrap gap-1 text-sm">
            <Aba ativa={filtro === "todos"} onClick={() => setFiltro("todos")}>Todos</Aba>
            {nichos.map((n) => (
              <Aba key={n} ativa={filtro === n} onClick={() => setFiltro(n)}>{n}</Aba>
            ))}
          </div>
        )}
        {mostrados.length === 0 ? (
          <p className="mt-6 text-texto/60">Nenhum bairro varrido ainda. Faça uma busca e ela aparece aqui.</p>
        ) : (
          <ul className="mt-4 divide-y divide-linha overflow-hidden rounded-2xl border border-linha bg-painel">
            {mostrados.map((v) => (
              <li
                key={v.id}
                onMouseEnter={() => setAtiva(v.id)}
                onMouseLeave={() => setAtiva(null)}
                className={`flex flex-col gap-3 px-4 py-4 transition sm:flex-row sm:items-center ${ativa === v.id ? "bg-ambar/[0.06]" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {v.nicho} <span className="text-texto/50">em</span> {v.centro.nome}
                  </p>
                  <p className="mt-1 text-[13px] text-texto/60">
                    {rotuloRaio(v.raioKm)} de raio, {new Date(v.quando).toLocaleDateString("pt-BR")}.{" "}
                    <span className="text-fosforo/90">{v.semSite} sem site</span> de {v.total}
                    {v.demo && ", demonstração"}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => onApagar(v.id)} title="Apagar do histórico" className={botaoRedondo}>×</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="relative h-[360px] overflow-hidden rounded-2xl border border-linha lg:sticky lg:top-4 lg:h-[520px]">
        <MapaVarridos areas={areas} ativa={ativa} />
      </div>
    </section>
  );
}

const DIAS_TEXTO = `${DIAS_PARA_RETORNO} dias`;

function EditorModelo({
  modelo, modeloDiag, previa, remetente, limite, onSalvar, onFechar,
}: {
  modelo: string; modeloDiag: string; previa: ((t: string, comDiagnostico: boolean) => string) | null; remetente: Remetente; limite: number;
  onSalvar: (m: string, comDiagnostico: string, r: Remetente, limite: number) => void; onFechar: () => void;
}) {
  const [textos, setTextos] = useState({ padrao: modelo, diagnostico: modeloDiag });
  const [qual, setQual] = useState<"padrao" | "diagnostico">("padrao");
  const texto = textos[qual];
  const setTexto = (t: string) => setTextos({ ...textos, [qual]: t });
  const [quem, setQuem] = useState(remetente);
  const [lim, setLim] = useState(String(limite));
  return (
    <div className="fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-fundo/80 backdrop-blur-sm p-4" onClick={onFechar}>
      <div className="w-full max-w-2xl rounded-2xl border border-linha bg-painel p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-medium">Sua mensagem</h2>
        <p className="mt-1 text-sm text-texto/60">
          Use {"{nome}"}, {"{bairro}"}, {"{avaliacao}"}, {"{nicho}"}, {"{gancho}"} (a frase muda se não tem site, se é só Instagram etc.),{" "}
          {"{previa}"} (o link da prévia de site, quando ela está publicada) e {"{diagnostico}"} (o link do diagnóstico, quando
          você marca “Incluir na mensagem”). Para as mensagens não saírem todas iguais,
          escreva opções entre colchetes, como [Oi|Olá]: cada negócio recebe uma delas.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm text-texto/70">
            Seu nome na prévia e no diagnóstico
            <input
              value={quem.nome}
              onChange={(e) => setQuem({ ...quem, nome: e.target.value })}
              placeholder="Ex.: Henrique Sites"
              className="mt-1 w-full rounded-xl border border-linha bg-fundo px-3 py-2 text-base text-texto outline-none focus:border-fosforo/60"
            />
          </label>
          <label className="block text-sm text-texto/70">
            Seu WhatsApp (o cliente fala com você por eles)
            <input
              value={quem.whatsapp}
              onChange={(e) => setQuem({ ...quem, whatsapp: e.target.value })}
              placeholder="(27) 99999-9999"
              inputMode="tel"
              className="mt-1 w-full rounded-xl border border-linha bg-fundo px-3 py-2 text-base text-texto outline-none focus:border-fosforo/60"
            />
          </label>
          <label className="block text-sm text-texto/70 sm:col-span-2">
            Limite de mensagens por dia (o padrão é 20; poucas por dia protegem o seu número)
            <input
              value={lim}
              onChange={(e) => setLim(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              className="mt-1 w-28 rounded-xl border border-linha bg-fundo px-3 py-2 text-base text-texto outline-none focus:border-fosforo/60"
            />
          </label>
        </div>
        <div className="mt-4 flex w-fit flex-wrap gap-1 rounded-2xl border border-linha p-1 text-sm">
          <Aba ativa={qual === "padrao"} onClick={() => setQual("padrao")}>Mensagem normal</Aba>
          <Aba ativa={qual === "diagnostico"} onClick={() => setQual("diagnostico")}>Com diagnóstico e prévia</Aba>
        </div>
        <textarea
          aria-label="Texto da mensagem"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={10}
          className="mt-4 w-full rounded-xl border border-linha bg-fundo p-3 text-sm outline-none focus:border-fosforo/60"
        />
        {previa && (
          <div className="mt-3">
            <p className="text-xs text-texto/45">Como fica para o primeiro resultado:</p>
            <p className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-fosforo/[0.07] p-3 text-sm text-texto/80">{previa(texto, qual === "diagnostico")}</p>
          </div>
        )}
        <div className="mt-4 flex justify-between gap-2">
          <button onClick={() => setTexto(qual === "padrao" ? MODELO_PADRAO : MODELO_DIAGNOSTICO)} className="text-sm text-texto/60 hover:text-texto">Voltar ao padrão</button>
          <div className="flex gap-2">
            <button onClick={onFechar} className="rounded-full px-4 py-2 text-sm text-texto/70">Cancelar</button>
            <button onClick={() => onSalvar(textos.padrao, textos.diagnostico, quem, Number(lim))} className="rounded-full bg-fosforo px-4 py-2 text-sm font-semibold text-fundo">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const botaoRedondo =
  "grid size-9 place-items-center rounded-full border border-linha bg-painel text-sm text-texto/80 transition hover:bg-painel-claro disabled:text-fosforo";

function BotaoDiagnostico({ aberto, onClick }: { aberto: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-expanded={aberto}
      title="Ver os motivos da nota e o diagnóstico para o cliente"
      className={`${botaoRedondo} w-auto px-3 text-[13px] ${aberto ? "border-fosforo/50" : ""}`}
    >
      Diagnóstico
    </button>
  );
}

function BotaoMensagem({
  disponivel, bloqueado = false, principal = false, onClick,
}: { disponivel: boolean; bloqueado?: boolean; principal?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={!disponivel}
      title={bloqueado ? "Pediu para não receber mensagens" : disponivel ? "Abrir o WhatsApp com a mensagem pronta" : "Sem telefone"}
      className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition disabled:opacity-40 ${
        principal ? "border-fosforo bg-fosforo font-semibold text-fundo hover:brightness-110" : "border-linha bg-painel hover:bg-painel-claro"
      }`}
    >
      <svg viewBox="0 0 24 24" className={`size-4 ${principal ? "fill-fundo" : "fill-[#4ade80]"}`} aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" />
      </svg>
      Mensagem
    </button>
  );
}

function Aba({
  ativa, onClick, children, tom = "fosforo",
}: { ativa: boolean; onClick: () => void; children: React.ReactNode; tom?: "fosforo" | "ambar" }) {
  const ligada = tom === "ambar" ? "bg-ambar/15 text-ambar ring-1 ring-ambar/40" : "bg-fosforo/15 text-fosforo ring-1 ring-fosforo/40";
  const desligada = tom === "ambar" ? "text-ambar/80 hover:text-ambar" : "text-texto/70 hover:text-texto";
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-4 py-1.5 transition ${ativa ? ligada : desligada}`}
    >
      {children}
    </button>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0 drop-shadow-[0_0_10px_#39ff8855]" aria-hidden>
      <defs>
        <radialGradient id="tela" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#0f2a1e" />
          <stop offset="100%" stopColor="#06110d" />
        </radialGradient>
        <linearGradient id="feixe" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#39ff88" stopOpacity=".55" />
          <stop offset="100%" stopColor="#39ff88" stopOpacity="0" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="24" r="22.5" fill="url(#tela)" stroke="#39ff88" strokeOpacity=".7" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="15" fill="none" stroke="#39ff88" strokeOpacity=".25" />
      <circle cx="24" cy="24" r="7.5" fill="none" stroke="#39ff88" strokeOpacity=".25" />
      <path d="M24 24 L24 1.5 A22.5 22.5 0 0 1 43.5 12.75 Z" fill="url(#feixe)" />
      <line x1="24" y1="24" x2="24" y2="1.5" stroke="#39ff88" strokeWidth="1.5" />
      <circle cx="33" cy="12" r="2.4" fill="#39ff88" />
      <circle cx="15" cy="31" r="1.6" fill="#39ff88" fillOpacity=".45" />
    </svg>
  );
}


function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-none stroke-fosforo" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
