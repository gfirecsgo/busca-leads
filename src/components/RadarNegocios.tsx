"use client";
import { useCallback, useMemo, useState } from "react";
import Mapa, { MapaVarridos, PINO } from "./Mapa";
import Desempenho from "./Desempenho";
import { acharRepetida, useVarreduras, type Varredura } from "@/lib/varreduras";
import { NICHOS, pluralDe } from "@/lib/nichos";
import { ROTULO_SITUACAO, semSiteProprio } from "@/lib/classificar";
import { ORDEM_COR, ROTULO_COR, corDe, motivoDaCor, type Cor } from "@/lib/qualidade";
import { MODELO_DIAGNOSTICO, MODELO_PADRAO, MODELO_RETORNO, linkWhatsApp, montarMensagem } from "@/lib/mensagem";
import { DIAS_PARA_RETORNO, MAX_RETORNOS, diasDesde, precisaRetorno, textoDias } from "@/lib/retorno";
import { linkPrevia, montarDadosPrevia, type Remetente } from "@/lib/previa";
import { linkDiagnostico, montarDadosDiagnostico } from "@/lib/diagnostico";
import { compararPorNota, oportunidade, semDadosDoGoogle } from "@/lib/oportunidade";
import Carta from "./Carta";
import { Cartoes, Destaques, Etapas } from "./Painel";
import Detalhes, { SeloNota, type AcoesDiagnostico } from "./Oportunidade";
import { chamarApi } from "@/lib/api";
import { dataDaMudanca, juntarMensagem, useSincronia, type Mensagem } from "@/lib/preferencias";
import FormularioEntrar from "./Entrar";
import { sair, useMinhaLista, type EstadoNuvem } from "@/lib/lista";
import type { Contatos, Lead, Negocio, StatusLead } from "@/lib/tipos";
import ContatosLinha, { melhorWhats } from "./Contatos";
import { RAIOS_KM, RAIO_PADRAO_KM, rotuloRaio } from "@/lib/geo";
import type { Local } from "@/lib/local";
import { limiteValido, useEnvios } from "@/lib/envios";
import { baixarPlanilha } from "@/lib/planilha";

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
/** Os nichos de um toque, embaixo do campo. */
const ATALHOS = ["Dentista", "Barbearia", "Salão de beleza", "Clínica de estética", "Hamburgueria", "Pizzaria", "Pet shop", "Advogado"];
/** Endereço público onde a prévia abre no celular do cliente. Sem ele, a prévia só abre aqui. */
const PREVIA_PUBLICA = process.env.NEXT_PUBLIC_PREVIA_URL;
const CHAVE_MODELO_ANTIGA = "busca-leads:modelo";
/** Quando a mensagem foi mudada por último, para saber qual aparelho tem a versão mais nova. */
const CHAVE_MENSAGEM_EM = "radar-negocios:mensagem-em";

const lerRemetente = (): Remetente => {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_REMETENTE) || "") as Remetente;
  } catch {
    return { nome: "", whatsapp: "" };
  }
};

/** O que está salvo neste navegador; null se você nunca mudou nada aqui. */
function lerMensagem(): Mensagem | null {
  const modelo = localStorage.getItem(CHAVE_MODELO) ?? localStorage.getItem(CHAVE_MODELO_ANTIGA);
  const modeloDiag = localStorage.getItem(CHAVE_MODELO_DIAGNOSTICO);
  if (modelo === null && modeloDiag === null && localStorage.getItem(CHAVE_REMETENTE) === null) return null;
  return {
    modelo: modelo ?? MODELO_PADRAO,
    modeloDiag: modeloDiag ?? MODELO_DIAGNOSTICO,
    remetente: lerRemetente(),
    limite: limiteValido(localStorage.getItem("radar-negocios:limite-diario") ?? undefined),
    atualizadoEm: localStorage.getItem(CHAVE_MENSAGEM_EM) ?? undefined,
  };
}

/** "Failed to fetch" (e parecidos) quer dizer que o app não respondeu: quase sempre a janela do servidor foi fechada. */
function textoDoErro(e: unknown) {
  if (e instanceof TypeError || /failed to fetch|networkerror|load failed|fetch failed/i.test(String((e as Error)?.message)))
    return !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(window.location.hostname)
      ? "O app não respondeu. Veja a sua internet e tente de novo."
      : "O app não respondeu. Ele pode ter sido desligado. Abra de novo pelo atalho Radar de Negócios, na Área de Trabalho, e tente a busca outra vez.";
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
  /** no celular a busca encolhe para uma linha depois do resultado, para a lista aparecer logo */
  const [mudando, setMudando] = useState(false);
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
  const { lista, salvar, mudarStatus, marcarRetorno, remover, nuvem, userId } = useMinhaLista();
  const naLista = useMemo(() => new Set(lista.map((l) => l.id)), [lista]);
  const { historico, registrar, apagar } = useVarreduras(userId);
  const naoContatar = useMemo(() => new Set(lista.filter((l) => l.status === "nao_contatar").map((l) => l.id)), [lista]);
  const envios = useEnvios(userId);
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
        const l = await chamarApi("/api/local", { regiao });
        const jl = await l.json();
        if (!l.ok) throw new Error(jl.erro ?? "Não deu certo. Tente de novo.");
        const repetida = acharRepetida(historico, nicho, jl.centro, raioKm);
        if (repetida) return setAviso(repetida);
      }
      const r = await chamarApi("/api/buscar", { nicho, regiao, raioKm });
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
      setMudando(false);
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
      const r = await chamarApi("/api/enriquecer", { sites });
      if (!r.ok) throw new Error(`leitura dos sites: ${r.status}`);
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

  const [remetente, setRemetente] = useState<Remetente>(() =>
    typeof window === "undefined" ? { nome: "", whatsapp: "" } : lerRemetente(),
  );
  const { setLimite } = envios;
  const guardarMensagem = useCallback((m: Mensagem) => {
    setModelo(m.modelo);
    localStorage.setItem(CHAVE_MODELO, m.modelo);
    setModeloDiag(m.modeloDiag);
    localStorage.setItem(CHAVE_MODELO_DIAGNOSTICO, m.modeloDiag);
    setRemetente(m.remetente);
    localStorage.setItem(CHAVE_REMETENTE, JSON.stringify(m.remetente));
    setLimite(m.limite);
    if (m.atualizadoEm) localStorage.setItem(CHAVE_MENSAGEM_EM, m.atualizadoEm);
    else localStorage.removeItem(CHAVE_MENSAGEM_EM);
  }, [setLimite]);
  const subirMensagem = useSincronia(userId, "mensagem", lerMensagem, juntarMensagem, guardarMensagem);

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

  const encolhida = !!buscado && !mudando && !carregando;
  const recentes = [...new Set([...historico].sort((a, b) => b.quando.localeCompare(a.quando)).map((v) => v.regiao))].slice(0, 3);
  const melhores = [...negocios]
    .sort(compararPorNota(() => buscado?.nicho ?? "", (n) => naoContatar.has(n.id)))
    .slice(0, 3)
    .map((n) => ({ n, situacao: corDe(n) === "verde" ? ROTULO_SITUACAO[n.situacao] : ROTULO_COR[corDe(n)] }));

  return (
    <main className={`flex min-h-dvh flex-col gap-3 px-3 pb-6 pt-3 lg:px-4 lg:pb-4 ${aba === "resultados" ? "lg:h-dvh lg:min-h-[900px] xl:min-h-[720px]" : ""}`}>
      <header className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="flex items-center gap-2.5 font-display text-xl font-bold leading-none">
          <Marca />
          Radar de Negócios
        </h1>
        <nav className="painel rola flex max-w-full gap-1 overflow-x-auto p-1 text-sm max-sm:order-last max-sm:w-full">
          <Aba ativa={aba === "resultados"} onClick={() => setAba("resultados")}>
            Resultados <Conta>{negocios.length}</Conta>
          </Aba>
          <Aba ativa={aba === "lista"} onClick={() => setAba("lista")}>
            Minha lista <Conta>{lista.length}</Conta>
            {qtdRetorno > 0 && (
              <span className="ml-1.5 rounded-full bg-ambar px-1.5 py-px text-[11px] font-semibold text-tinta" title="Esperando retorno">
                {qtdRetorno}
              </span>
            )}
          </Aba>
          <Aba ativa={aba === "varridos"} onClick={() => setAba("varridos")}>
            Bairros varridos <Conta>{historico.length}</Conta>
          </Aba>
          <Aba ativa={aba === "desempenho"} onClick={() => setAba("desempenho")}>
            Desempenho
          </Aba>
        </nav>
        <Nuvem {...nuvem} />
      </header>
      {limiteAviso && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-caixa border border-ambar/40 bg-ambar/[0.08] px-4 py-3 text-sm">
          <p className="flex-1 text-texto/85">
            Você já mandou {envios.qtd} mensagens hoje, que é o seu limite. Mandar muitas mensagens para quem não te conhece pode
            fazer o WhatsApp bloquear o seu número. Continue amanhã, ou mude o limite em Editar mensagem.
          </p>
          <button onClick={() => setLimiteAviso(false)} className="rounded-botao px-3 py-1.5 text-texto/70 hover:text-texto">Fechar</button>
        </div>
      )}
      {aviso && (
        <div role="alert" className="mt-4 flex flex-col gap-3 rounded-caixa border border-ambar/40 bg-ambar/[0.07] p-4 sm:flex-row sm:items-center">
          <p className="flex-1 text-sm text-texto/85">
            Você já varreu <b className="font-semibold text-texto">{aviso.nicho.toLowerCase()}</b> nessa área em{" "}
            {new Date(aviso.quando).toLocaleDateString("pt-BR")} ({rotuloRaio(aviso.raioKm)} de {aviso.centro.nome}):{" "}
            {aviso.total} negócios, {aviso.semSite} sem site. Quem você salvou está na Minha lista. Varrer de novo gasta 1 busca do Google.
          </p>
          <div className="flex shrink-0 gap-2">
            <button
              onClick={() => setAviso(null)}
              className="rounded-botao bg-ambar px-4 py-2 text-sm font-semibold text-tinta transition hover:brightness-110"
            >
              Não varrer
            </button>
            <button
              onClick={() => buscar(undefined, true)}
              className="rounded-botao border border-ambar/50 px-4 py-2 text-sm text-ambar transition hover:bg-ambar/10"
            >
              Varrer de novo
            </button>
          </div>
        </div>
      )}

      {aba === "resultados" ? (
        <section className="grid gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_390px] xl:grid-rows-[minmax(0,1fr)]">
          <div className="painel rola min-w-0 p-4 lg:col-span-2 xl:col-span-1 xl:flex xl:flex-col xl:overflow-y-auto">
            {encolhida && (
              <button type="button" onClick={() => setMudando(true)} className="flex w-full items-center gap-3 text-left sm:hidden">
                <span className="min-w-0 flex-1 truncate">{buscado.nicho}, {buscado.regiao}</span>
                <span className="shrink-0 font-semibold text-ambar underline underline-offset-4">Mudar</span>
              </button>
            )}
            <form onSubmit={buscar} className={`${encolhida ? "max-sm:hidden" : ""} grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_auto_auto] lg:items-end xl:grid-cols-1`}>
              <div className="min-w-0">
                <label htmlFor="nicho" className="text-[13px] font-medium text-texto/80">O que procurar</label>
                <span className="campo mt-1.5 flex h-11 items-center gap-2.5 px-3">
                  <Icone d="M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z" />
                  <select id="nicho" value={nicho} onChange={(e) => setNicho(e.target.value)} className="w-full cursor-pointer bg-transparent text-base outline-none">
                    {[...new Set(NICHOS.map((n) => n.grupo))].map((g) => (
                      <optgroup key={g} label={g} className="bg-painel">
                        {NICHOS.filter((n) => n.grupo === g).map((n) => (
                          <option key={n.nome} className="bg-painel">{n.nome}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </span>
                <div className="mt-2.5 flex flex-wrap gap-1.5 sm:max-xl:hidden">
                  {ATALHOS.map((a) => (
                    <Etiqueta key={a} ativa={nicho === a} onClick={() => setNicho(a)}>{a}</Etiqueta>
                  ))}
                </div>
              </div>
              <div className="min-w-0">
                <label htmlFor="regiao" className="text-[13px] font-medium text-texto/80">Onde</label>
                <span className="campo mt-1.5 flex h-11 items-center gap-2.5 px-3">
                  <Icone d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zm0-9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
                  <input
                    id="regiao"
                    value={regiao}
                    onChange={(e) => setRegiao(e.target.value)}
                    placeholder="Bairro e cidade"
                    className="w-full bg-transparent text-base outline-none placeholder:text-texto/55"
                  />
                </span>
                {recentes.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5 sm:max-xl:hidden">
                    {recentes.map((r) => (
                      <Etiqueta key={r} ativa={regiao === r} onClick={() => setRegiao(r)}>{r}</Etiqueta>
                    ))}
                  </div>
                )}
              </div>
              <fieldset className="min-w-0">
                <legend className="text-[13px] font-medium text-texto/80">Raio</legend>
                <div className="campo mt-1.5 grid h-11 grid-cols-4 gap-1 p-1">
                  {RAIOS_KM.map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={raioKm === r}
                      onClick={() => setRaioKm(r)}
                      className={`whitespace-nowrap rounded-md px-2 text-sm transition-colors ${raioKm === r ? "bg-painel-claro font-semibold ring-1 ring-acento/60" : "text-texto/75 hover:text-texto"}`}
                    >
                      {rotuloRaio(r)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <button disabled={carregando} className="botao-ouro h-11 px-6 text-base font-bold disabled:opacity-70 sm:max-lg:self-end xl:h-12">
                {carregando ? "Varrendo…" : "Varrer o bairro"}
              </button>
            </form>
            {erro && <p role="alert" className="mt-3 text-sm text-ambar">{erro}</p>}
            <div className="mt-5 border-t border-linha pt-4 text-sm max-xl:hidden xl:mt-auto">
              <p className="flex justify-between gap-2"><span className="text-texto/75">Mensagens de hoje</span> <span className="tabular-nums">{envios.qtd} de {envios.limite}</span></p>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-fundo">
                <span className={`block h-full rounded-full ${envios.atingido ? "bg-ambar" : "bg-acento"}`} style={{ width: `${Math.min(100, (envios.qtd / Math.max(1, envios.limite)) * 100)}%` }} />
              </span>
              <button onClick={() => setEditandoModelo(true)} className="mt-3 text-left text-texto/85 underline decoration-texto/30 underline-offset-4 hover:decoration-texto">
                Editar a mensagem
              </button>
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-3 lg:min-h-0">
            {(negocios.length > 0 || carregando) && (
              <>
                <Cartoes negocios={negocios} nicho={buscado?.nicho ?? nicho} />
                <Etapas negocios={negocios} carregando={carregando} />
              </>
            )}
            <div className="painel flex flex-1 flex-col overflow-hidden lg:min-h-0">
              <div className="h-72 lg:h-auto lg:min-h-0 lg:flex-1">
                {/* o mapa é sempre o mesmo elemento: só muda de tamanho, para não gastar outra carga do Google */}
                <div className={`relative overflow-hidden bg-mapa ${escolhido ? "max-lg:fixed max-lg:inset-x-0 max-lg:top-0 max-lg:z-40 max-lg:h-[calc(34dvh+22px)] lg:h-full" : "h-full"}`}>
                  <Mapa
                    negocios={negocios}
                    selecionado={selecionado}
                    onSelecionar={setSelecionado}
                    varrendo={carregando}
                    centro={buscado?.centro ?? null}
                    raioKm={buscado?.raioKm ?? raioKm}
                  />
                  {negocios.length > 0 && (
                    <p className="pointer-events-none absolute left-3 top-3 flex gap-3 rounded-full border border-linha bg-fundo/90 px-3 py-1.5 text-xs text-texto">
                      <span><Bolinha cor="verde" />Sem site</span>
                      <span><Bolinha cor="laranja" />Site fraco</span>
                      <span><Bolinha cor="vermelho" />Site bom</span>
                    </p>
                  )}
                </div>
              </div>
              <Destaques negocios={melhores} nicho={buscado?.nicho ?? ""} selecionado={selecionado} onSelecionar={setSelecionado} />
            </div>
          </div>

          <div className="relative min-w-0 lg:min-h-0">
            <div className={`painel flex flex-col lg:h-full ${escolhido ? "lg:invisible" : ""}`}>
              <div className="border-b border-linha p-4">
                {buscado ? (
                  <>
                    <h2 className="font-display text-lg font-bold leading-tight">{negocios.length} {pluralDe(buscado.nicho)}</h2>
                    <p className="mt-0.5 text-[13px] text-texto/70">A até {rotuloRaio(buscado.raioKm)} de {buscado.centro.nome}{demo && ". São exemplos: falta a chave do Google"}</p>
                  </>
                ) : (
                  <p className="text-texto/75">Escolha um nicho e um bairro para começar.</p>
                )}
                {negocios.length > 0 && (
                  <>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Etiqueta ativa={filtro === "todos"} onClick={() => setFiltro("todos")}>Todos {negocios.length}</Etiqueta>
                      <Etiqueta ativa={filtro === "verde"} onClick={() => setFiltro("verde")}><Bolinha cor="verde" />Sem site {qtdCor("verde")}</Etiqueta>
                      <Etiqueta ativa={filtro === "laranja"} onClick={() => setFiltro("laranja")}><Bolinha cor="laranja" />Site fraco {qtdCor("laranja")}</Etiqueta>
                    </div>
                    <EscolhaOrdem valor={ordem} onChange={setOrdem} padrao="Situação do site" />
                    <details className="mt-2 text-sm">
                      <summary className="w-fit cursor-pointer text-texto/75 hover:text-texto">Marcar vários de uma vez</summary>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
                <button onClick={() => setMarcados(new Set(livres(negocios.filter((n) => corDe(n) === "verde"))))} className="text-texto/80 hover:text-acento">
                  os sem site
                </button>
                <button
                  onClick={() => setMarcados(new Set(livres(negocios.filter((n) => corDe(n) === "verde" || corDe(n) === "laranja"))))}
                  className="text-texto/80 hover:text-acento"
                >
                  sem site e site fraco
                </button>
                <button onClick={() => setMarcados(new Set(livres(visiveis)))} className="text-texto/80 hover:text-acento">
                  todos da tela
                </button>
                {marcadosValidos.length > 0 && (
                  <button onClick={() => setMarcados(new Set())} className="text-texto/65 hover:text-texto">
                    desmarcar
                  </button>
                )}
                      </div>
                    </details>
                    {marcadosValidos.length > 0 && (
                      <button onClick={salvarMarcados} className="mt-3 w-full rounded-botao bg-acento px-4 py-2 text-sm font-semibold text-tinta transition hover:brightness-110">
                        Salvar marcados na lista ({marcadosValidos.length})
                      </button>
                    )}
                  </>
                )}
              </div>
              <div className="rola relative lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
                <ul className="divide-y divide-linha/70">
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
                    />
                  ))}
                </ul>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-linha px-4 py-3 text-[13px] text-texto/65">
                  <span>Dados do Google Maps</span>
                  <span className="xl:hidden">Hoje: {envios.qtd} de {envios.limite} mensagens</span>
                  <button onClick={() => setEditandoModelo(true)} className="underline underline-offset-4 hover:text-texto xl:hidden">Editar a mensagem</button>
                </div>
              </div>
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
                    className="rounded-botao border border-linha px-4 py-2 text-sm text-texto/85 transition-colors hover:border-texto/40 hover:text-texto"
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
            guardarMensagem({ modelo: m, modeloDiag: md, remetente: r, limite: limiteValido(lim), atualizadoEm: dataDaMudanca(userId) });
            subirMensagem();
            setLimiteAviso(false);
            setEditandoModelo(false);
          }}
          onFechar={() => setEditandoModelo(false)}
        />
      )}
    </main>
  );
}

const ETIQUETA_COR: Record<Cor, string> = {
  verde: "border-verde/45 bg-verde/15 text-verde",
  laranja: "border-laranja/45 bg-laranja/15 text-laranja",
  vermelho: "border-vermelho/45 bg-vermelho/15 text-vermelho",
  cinza: "border-linha bg-painel-claro text-texto/80",
};
const FUNDO_COR: Record<Cor, string> = { verde: "bg-verde", laranja: "bg-laranja", vermelho: "bg-vermelho", cinza: "bg-texto/30" };

function Bolinha({ cor }: { cor: Cor }) {
  return <span className={`mr-1 inline-block size-2 rounded-full align-middle ${FUNDO_COR[cor]}`} aria-hidden />;
}

function SeletorStatus({ valor, onChange }: { valor: StatusLead; onChange: (s: StatusLead) => void }) {
  return (
    <select
      value={valor}
      onChange={(e) => onChange(e.target.value as StatusLead)}
      aria-label="Situação do contato"
      className="rounded-botao border border-linha bg-painel px-3 py-2 text-sm text-texto outline-none focus-visible:border-acento/60"
    >
      {STATUS.map((s) => <option key={s.v} value={s.v}>{s.r}</option>)}
    </select>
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
        className="cursor-pointer rounded-botao border border-linha bg-painel px-3 py-1.5 text-sm text-texto outline-none focus-visible:border-acento/60"
      >
        <option value="padrao">{padrao}</option>
        <option value="nota">Nota de oportunidade</option>
      </select>
    </label>
  );
}

function Linha({
  n, nicho, indice, ativo, salvo, marcado, bloqueado, onSelecionar, onDetalhes, onMarcar, onMensagem,
}: {
  n: Negocio; nicho: string; onDetalhes: () => void; indice: number; ativo: boolean; salvo: boolean; marcado: boolean; bloqueado: boolean;
  onSelecionar: () => void; onMarcar: () => void; onMensagem: () => void;
}) {
  const cor = corDe(n);
  const motivo = motivoDaCor(n);
  const rotulo = cor === "verde" ? ROTULO_SITUACAO[n.situacao] : ROTULO_COR[cor];
  return (
    <li onClick={onSelecionar} className={`flex cursor-pointer gap-3 px-4 py-3.5 transition-colors ${ativo ? "bg-painel-claro" : "hover:bg-painel-claro/45"}`}>
      <div className="flex flex-col items-center gap-2.5 pt-0.5" onClick={(e) => e.stopPropagation()}>
        <span className={`grid size-6 shrink-0 place-items-center rounded-full font-display text-xs font-bold ${PINO[cor]}`}>{indice + 1}</span>
        {salvo ? (
          <span title="Já está na sua lista" className="grid size-[18px] place-items-center text-sm text-acento">✓</span>
        ) : (
          <input
            type="checkbox"
            checked={marcado}
            onChange={onMarcar}
            aria-label={`Marcar ${n.nome} para salvar`}
            className="size-[18px] cursor-pointer accent-acento"
          />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug">
              {n.nome}
              {salvo && <span className="ml-2 text-[13px] font-normal text-texto/65">na sua lista</span>}
            </p>
            <p className="mt-0.5 text-[13px] text-texto/70">
              {n.bairro && <>{n.bairro}. </>}
              {n.nota && <>{n.nota.toLocaleString("pt-BR")} de 5 em {n.avaliacoes} avaliações.</>}
            </p>
          </div>
          <span onClick={(e) => e.stopPropagation()}>
            <SeloNota o={oportunidade(n, nicho)} aberto={ativo} onClick={onDetalhes} />
          </span>
        </div>
        <p className="mt-1.5 text-[13px] text-texto/70">
          <span className={`mr-1.5 inline-block rounded-full border px-2 py-px text-xs font-medium ${ETIQUETA_COR[cor]}`}>{rotulo}</span>
          {motivo && cor === "laranja" && motivo}
        </p>
        <ContatosLinha n={n} />
        <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
          <BotaoMensagem disponivel={!!melhorWhats(n) && !bloqueado} bloqueado={bloqueado} onClick={onMensagem} />
        </div>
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
    <section className="mt-2 max-w-6xl">
      <div className="flex flex-wrap items-center gap-1 text-sm">
        {retornar.length > 0 && (
          <Aba ativa={ver === "retorno"} onClick={() => setVer("retorno")} tom="ambar">
            Retornar <span className="opacity-70">{retornar.length}</span>
          </Aba>
        )}
        <Aba ativa={ver === "todos"} onClick={() => setVer("todos")}>Todos <span className="text-texto/60">{lista.length}</span></Aba>
        {STATUS.map((s) => (
          <Aba key={s.v} ativa={ver === s.v} onClick={() => setVer(s.v)}>
            {s.r} <span className="text-texto/60">{lista.filter((l) => l.status === s.v).length}</span>
          </Aba>
        ))}
        <button
          onClick={() => baixarPlanilha(lista)}
          title="Baixar a lista em planilha (abre no Excel)"
          className="ml-auto flex items-center gap-2 rounded-botao border border-linha bg-painel px-4 py-2 text-sm text-texto/80 transition hover:bg-painel-claro hover:text-texto"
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
        <p className="mt-6 text-sm text-texto/65">Nada aqui por enquanto.</p>
      ) : (
        <ul className="painel mt-4 divide-y divide-linha overflow-hidden">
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
                      <a href={l.googleUrl} target="_blank" rel="noreferrer" className="ml-2 text-[13px] font-normal text-acento underline-offset-4 hover:underline">
                        ver no Google Maps
                      </a>
                    )}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-texto/60">
                    <span>{l.nicho}, {l.bairro || l.regiao}. {ROTULO_SITUACAO[l.situacao]}</span>
                    <SeloNota o={oportunidade(l, l.nicho)} aberto={aberto === l.id} onClick={detalhar} />
                  </p>
                  {l.status === "enviado" && (
                    <p className={`mt-1 text-[13px] ${atrasado ? "text-ambar" : "text-texto/65"}`}>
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
                      className="rounded-botao bg-ambar px-4 py-2 text-sm font-semibold text-tinta transition hover:brightness-110 disabled:opacity-40"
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
  if (estado === "desligada") return null;

  if (estado !== "fora") {
        const texto = {
      ok: "Lista salva na nuvem",
      sincronizando: "Juntando a lista com a nuvem…",
      erro: "Sem conexão com a nuvem. A lista continua salva aqui.",
      sem_permissao: "Este e-mail não tem acesso à lista na nuvem.",
    }[estado];
    return (
      <div className="ml-auto flex items-center gap-3 text-sm">
        <span className={"flex items-center gap-2 font-medium"}>
          <span className={`size-2 rounded-full bg-current ${estado === "sincronizando" ? "motion-safe:animate-pulse" : ""}`} />
          {texto}
        </span>
        <span className="hidden sm:inline">{email}</span>
        <button onClick={() => sair()} className="underline underline-offset-4">
          Sair
        </button>
      </div>
    );
  }

  return (
    <div className="relative ml-auto">
      <button
        onClick={() => setAberto((a) => !a)}
        className="rounded-botao border border-linha bg-painel px-4 py-2 text-sm transition-colors hover:border-acento/60"
      >
        Salvar a lista na nuvem
      </button>
      {aberto && (
        <div className="absolute right-0 z-20 mt-2 w-80 rounded-caixa border border-linha bg-painel p-4 text-texto shadow-2xl">
          <FormularioEntrar botao="rounded-botao bg-acento px-4 py-2 text-sm font-semibold text-tinta" />
        </div>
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
    <section className="mt-2 grid gap-4 lg:grid-cols-[1fr_minmax(400px,40%)]">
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
          <ul className="painel mt-4 divide-y divide-linha overflow-hidden">
            {mostrados.map((v) => (
              <li
                key={v.id}
                onMouseEnter={() => setAtiva(v.id)}
                onMouseLeave={() => setAtiva(null)}
                className={`flex flex-col gap-3 px-4 py-4 transition sm:flex-row sm:items-center ${ativa === v.id ? "bg-ambar/[0.06]" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {v.nicho} <span className="text-texto/65">em</span> {v.centro.nome}
                  </p>
                  <p className="mt-1 text-[13px] text-texto/60">
                    {rotuloRaio(v.raioKm)} de raio, {new Date(v.quando).toLocaleDateString("pt-BR")}.{" "}
                    <span className="text-acento/90">{v.semSite} sem site</span> de {v.total}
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
      <div className="relative h-[360px] overflow-hidden rounded-caixa border border-linha lg:sticky lg:top-4 lg:h-[520px]">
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
    <div className="fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-fundo/80 p-4" onClick={onFechar}>
      <div className="painel w-full max-w-2xl p-5" onClick={(e) => e.stopPropagation()}>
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
              className="mt-1 w-full rounded-botao border border-linha bg-fundo px-3 py-2 text-base text-texto outline-none focus:border-acento/60"
            />
          </label>
          <label className="block text-sm text-texto/70">
            Seu WhatsApp (o cliente fala com você por eles)
            <input
              value={quem.whatsapp}
              onChange={(e) => setQuem({ ...quem, whatsapp: e.target.value })}
              placeholder="(27) 99999-9999"
              inputMode="tel"
              className="mt-1 w-full rounded-botao border border-linha bg-fundo px-3 py-2 text-base text-texto outline-none focus:border-acento/60"
            />
            <span className="mt-1 block text-xs text-texto/60">De outro país? Comece com + e o código do país.</span>
          </label>
          <label className="block text-sm text-texto/70 sm:col-span-2">
            Limite de mensagens por dia (o padrão é 20; poucas por dia protegem o seu número)
            <input
              value={lim}
              onChange={(e) => setLim(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              className="mt-1 w-28 rounded-botao border border-linha bg-fundo px-3 py-2 text-base text-texto outline-none focus:border-acento/60"
            />
          </label>
        </div>
        <div className="mt-4 flex flex-wrap gap-1 text-sm">
          <Aba ativa={qual === "padrao"} onClick={() => setQual("padrao")}>Mensagem normal</Aba>
          <Aba ativa={qual === "diagnostico"} onClick={() => setQual("diagnostico")}>Com diagnóstico e prévia</Aba>
        </div>
        <textarea
          aria-label="Texto da mensagem"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={10}
          className="mt-4 w-full rounded-botao border border-linha bg-fundo p-3 text-sm outline-none focus:border-acento/60"
        />
        {previa && (
          <div className="mt-3">
            <p className="text-xs text-texto/60">Como fica para o primeiro resultado:</p>
            <p className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-botao bg-acento/[0.07] p-3 text-sm text-texto/80">{previa(texto, qual === "diagnostico")}</p>
          </div>
        )}
        <div className="mt-4 flex justify-between gap-2">
          <button onClick={() => setTexto(qual === "padrao" ? MODELO_PADRAO : MODELO_DIAGNOSTICO)} className="text-sm text-texto/60 hover:text-texto">Voltar ao padrão</button>
          <div className="flex gap-2">
            <button onClick={onFechar} className="rounded-botao px-4 py-2 text-sm text-texto/70">Cancelar</button>
            <button onClick={() => onSalvar(textos.padrao, textos.diagnostico, quem, Number(lim))} className="rounded-botao bg-acento px-4 py-2 text-sm font-semibold text-tinta">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const botaoRedondo =
  "grid size-9 place-items-center rounded-botao border border-linha bg-painel text-sm text-texto/80 transition hover:bg-painel-claro disabled:text-acento";

function BotaoDiagnostico({ aberto, onClick }: { aberto: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-expanded={aberto}
      title="Ver os motivos da nota e o diagnóstico para o cliente"
      className={`${botaoRedondo} w-auto px-3 text-[13px] ${aberto ? "border-acento/50" : ""}`}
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
      className={`flex items-center gap-2 rounded-botao border px-4 py-2 text-sm transition disabled:opacity-40 ${
        principal ? "botao-ouro border-transparent font-bold" : "border-linha bg-painel-claro/60 hover:border-acento/60"
      }`}
    >
      <svg viewBox="0 0 24 24" className={`size-4 ${principal ? "fill-current" : "fill-texto"}`} aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" />
      </svg>
      Mensagem
    </button>
  );
}

function Aba({
  ativa, onClick, children, tom = "acento",
}: { ativa: boolean; onClick: () => void; children: React.ReactNode; tom?: "acento" | "ambar" }) {
  const ligada = tom === "ambar" ? "bg-ambar/15 ring-ambar/60 text-ambar" : "bg-painel-claro ring-acento/45 text-texto";
  const desligada = tom === "ambar" ? "text-ambar ring-transparent hover:bg-ambar/10" : "text-texto/75 ring-transparent hover:text-texto";
  return (
    <button onClick={onClick} aria-pressed={ativa} className={`whitespace-nowrap rounded-botao px-3 py-1.5 ring-1 ring-inset transition-colors ${ativa ? `font-semibold ${ligada}` : desligada}`}>
      {children}
    </button>
  );
}

const Conta = ({ children }: { children: React.ReactNode }) => (
  <span className="ml-1 rounded-full bg-fundo/60 px-1.5 py-px text-xs font-medium tabular-nums text-texto/80">{children}</span>
);

/** Atalho de um toque: nicho, bairro recente ou filtro. */
function Etiqueta({ ativa, onClick, children }: { ativa: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativa}
      className={`max-w-full truncate rounded-full border px-2.5 py-1 text-[13px] transition-colors ${
        ativa ? "border-acento/70 bg-painel-claro font-medium text-texto" : "border-linha bg-fundo/35 text-texto/80 hover:border-acento/50 hover:text-texto"
      }`}
    >
      {children}
    </button>
  );
}

export function Marca() {
  return (
    <svg viewBox="0 0 48 48" className="size-8 shrink-0" aria-hidden>
      <rect width="48" height="48" rx="12" fill="#1c6a50" />
      <circle cx="24" cy="24" r="15" fill="none" stroke="#a6ecca" strokeWidth="3" strokeDasharray="5 3.4" />
      <circle cx="24" cy="24" r="7" fill="none" stroke="#a6ecca" strokeOpacity=".55" strokeWidth="2.5" />
      <circle cx="33" cy="16" r="6" fill="#f5c65a" stroke="#1c6a50" strokeWidth="2.5" />
    </svg>
  );
}

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-none stroke-current opacity-60" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
