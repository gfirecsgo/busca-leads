"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Mapa, { MapaVarridos, PINO } from "./Mapa";
import Desempenho from "./Desempenho";
import { acharRepetida, useVarreduras, type Varredura } from "@/lib/varreduras";
import { NICHOS } from "@/lib/nichos";
import { semSiteProprio } from "@/lib/classificar";
import { ORDEM_COR, corDe, type Cor } from "@/lib/qualidade";
import { MODELO_DIAGNOSTICO, MODELO_PADRAO, MODELO_RETORNO, linkWhatsApp, montarMensagem } from "@/lib/mensagem";
import { DIAS_PARA_RETORNO, MAX_RETORNOS, diasDesde, precisaRetorno, textoDias } from "@/lib/retorno";
import { linkPrevia, montarDadosPrevia, type Remetente } from "@/lib/previa";
import { linkDiagnostico, montarDadosDiagnostico } from "@/lib/diagnostico";
import { compararPorNota, oportunidade, semDadosDoGoogle } from "@/lib/oportunidade";
import Carta from "./Carta";
import Aba, { Conta } from "./Aba";
import { Icone, Marca } from "./Icones";
import { Destaques, Leitura, Resumo } from "./Painel";
import SituacaoDoSite, { Bolinha } from "./Situacao";
import Detalhes, { SeloNota, type AcoesDiagnostico } from "./Oportunidade";
import { chamarApi } from "@/lib/api";
import { dataDaMudanca, juntarMensagem, useSincronia, type Mensagem } from "@/lib/preferencias";
import FormularioEntrar from "./Entrar";
import { sair, useMinhaLista, type EstadoNuvem } from "@/lib/lista";
import type { Contatos, Lead, Negocio, StatusLead } from "@/lib/tipos";
import ContatosLinha, { Telefone, melhorWhats } from "./Contatos";
import { RAIOS_KM, RAIO_PADRAO_KM, distanciaKm, rotuloRaio, textoDistancia } from "@/lib/geo";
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
/** Os nichos de um toque: primeiro os que você mais varreu, depois estes. O resto fica em "Mais nichos". */
const ATALHOS = ["Dentista", "Barbearia", "Salão de beleza"];
/** O exemplo que preenche a busca de quem está começando. */
const EXEMPLO = { nicho: "Barbearia", regiao: "Jardim da Penha, Vitória", raioKm: 1 };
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
  /** só no celular: no computador o mapa está sempre à vista */
  const [mapaAberto, setMapaAberto] = useState(true);
  /** quantos foram salvos de uma vez, para confirmar na tela */
  const [salvos, setSalvos] = useState(0);
  const campoNicho = useRef<HTMLSelectElement>(null);
  const botaoVarrer = useRef<HTMLButtonElement>(null);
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
    setSalvos(0);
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
    setSalvos(marcadosValidos.length);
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

  const mapaNoCelular = mapaAberto && (negocios.length > 0 || carregando);
  const encolhida = !!buscado && !mudando && !carregando;
  const recentes = [...new Set([...historico].sort((a, b) => b.quando.localeCompare(a.quando)).map((v) => v.regiao))].slice(0, 3);
  const melhores = [...negocios].sort(compararPorNota(() => buscado?.nicho ?? "", (n) => naoContatar.has(n.id))).slice(0, 3);
  const vezes = (n: string) => historico.filter((v) => v.nicho === n).length;
  const maisVarridos = NICHOS.map((n) => n.nome).filter((n) => vezes(n) > 0).sort((a, b) => vezes(b) - vezes(a));
  const atalhos = [...new Set([...maisVarridos, ...ATALHOS])].slice(0, 3);
  const distancia = (n: Negocio) => (buscado && (n.lat || n.lng) ? distanciaKm(buscado.centro, n) : null);
  const raioMaior = buscado && RAIOS_KM.find((r) => r > buscado.raioKm);

  function abrirNichos() {
    const campo = campoNicho.current;
    if (!campo) return;
    campo.focus();
    try {
      campo.showPicker();
    } catch {
      // navegador antigo: o campo fica com o foco, e as setas do teclado ou um toque abrem a lista
    }
  }
  function preencherExemplo() {
    setNicho(EXEMPLO.nicho);
    setRegiao(EXEMPLO.regiao);
    setRaioKm(EXEMPLO.raioKm);
    botaoVarrer.current?.focus();
  }

  return (
    <main className={`flex min-h-dvh flex-col ${aba === "resultados" ? "lg:h-dvh lg:min-h-[760px] xl:min-h-[600px]" : ""}`}>
      <header className="flex flex-wrap items-center gap-x-8 border-b border-linha px-4 lg:flex-nowrap">
        <h1 className="flex h-12 items-center gap-2 whitespace-nowrap font-display text-lg font-bold">
          <Marca />
          Radar de Negócios
        </h1>
        <nav aria-label="Telas" className="flex gap-x-6 max-lg:order-last max-lg:w-full max-lg:justify-between max-sm:gap-x-2 lg:self-end max-sm:[font-stretch:88%] [&>button]:lg:min-h-12">
          <Aba navegacao ativa={aba === "resultados"} onClick={() => setAba("resultados")}>
            Resultados {negocios.length > 0 && <Conta>{negocios.length}</Conta>}
          </Aba>
          <Aba navegacao ativa={aba === "lista"} onClick={() => setAba("lista")}>
            Minha lista {lista.length > 0 && <Conta>{lista.length}</Conta>}
            {qtdRetorno > 0 && <span className="font-normal text-suave max-sm:sr-only">, {qtdRetorno} para retornar</span>}
          </Aba>
          <Aba navegacao ativa={aba === "varridos"} onClick={() => setAba("varridos")}>
            <span className="sm:hidden">Varridos</span>
            <span className="max-sm:hidden">Bairros varridos</span> {historico.length > 0 && <Conta>{historico.length}</Conta>}
          </Aba>
          <Aba navegacao ativa={aba === "desempenho"} onClick={() => setAba("desempenho")}>
            Desempenho
          </Aba>
        </nav>
        <Nuvem {...nuvem} />
      </header>
      {limiteAviso && (
        <div role="alert" className="flex flex-wrap items-center gap-3 border-b border-borda bg-painel px-4 py-3 text-corpo">
          <p className="max-w-3xl flex-1 basis-72">
            Você já mandou {envios.qtd} mensagens hoje, que é o seu limite. Mandar muitas mensagens para quem não te conhece pode
            fazer o WhatsApp bloquear o seu número. Continue amanhã, ou mude o limite em “Editar a mensagem”.
          </p>
          <button onClick={() => setLimiteAviso(false)} className="botao">Entendi</button>
        </div>
      )}
      {aviso && (
        <div role="alert" className="flex flex-wrap items-center gap-3 border-b border-borda bg-painel px-4 py-3 text-corpo">
          <p className="max-w-3xl flex-1 basis-72">
            Você já varreu <b className="font-semibold">{aviso.nicho.toLowerCase()}</b> nessa área em{" "}
            {new Date(aviso.quando).toLocaleDateString("pt-BR")} ({rotuloRaio(aviso.raioKm)} de {aviso.centro.nome}):{" "}
            {aviso.total} negócios, {aviso.semSite} sem site. Quem você salvou está na Minha lista. Varrer de novo gasta 1 busca do Google.
          </p>
          <div className="flex shrink-0 gap-2">
            <button onClick={() => setAviso(null)} className="botao botao-forte">Não varrer</button>
            <button onClick={() => buscar(undefined, true)} className="botao">Varrer de novo</button>
          </div>
        </div>
      )}

      {aba === "resultados" ? (
        <section className={`grid content-start lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_minmax(0,1fr)] xl:grid-rows-[minmax(0,1fr)] ${buscado ? "xl:grid-cols-[272px_minmax(0,1fr)_420px]" : "xl:grid-cols-[272px_420px_minmax(0,1fr)]"}`}>
          <div className="rola min-w-0 border-linha p-4 max-xl:border-b lg:col-span-2 xl:col-span-1 xl:flex xl:flex-col xl:overflow-y-auto xl:border-r">
            {encolhida && (
              <button type="button" onClick={() => setMudando(true)} className="-my-2 flex min-h-11 w-full items-center gap-3 text-left sm:hidden">
                <span className="min-w-0 flex-1 truncate">{buscado.nicho} em {buscado.regiao}, {rotuloRaio(buscado.raioKm)}</span>
                <span className="ligacao shrink-0 font-semibold">Mudar a busca</span>
              </button>
            )}
            <form onSubmit={buscar} className={`${encolhida ? "max-sm:hidden" : ""} grid gap-x-5 gap-y-5 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_auto_auto] lg:items-start xl:grid-cols-1`}>
              <div className="min-w-0">
                <label htmlFor="nicho" className={rotuloPasso}>1. O que procurar</label>
                <select
                  ref={campoNicho}
                  id="nicho"
                  value={nicho}
                  onChange={(e) => setNicho(e.target.value)}
                  className="campo h-11 w-full cursor-pointer px-2.5 text-base"
                >
                  {[...new Set(NICHOS.map((n) => n.grupo))].map((g) => (
                    <optgroup key={g} label={g} className="bg-painel">
                      {NICHOS.filter((n) => n.grupo === g).map((n) => (
                        <option key={n.nome} className="bg-painel">{n.nome}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:max-xl:hidden">
                  {atalhos.map((a) => (
                    <Escolha key={a} ativa={nicho === a} onClick={() => setNicho(a)}>{a}</Escolha>
                  ))}
                  <button type="button" onClick={abrirNichos} className="ligacao min-h-9 px-1 text-miudo lg:min-h-7">Mais nichos</button>
                </div>
              </div>
              <div className="min-w-0">
                <label htmlFor="regiao" className={rotuloPasso}>2. Onde</label>
                <input
                  id="regiao"
                  value={regiao}
                  onChange={(e) => setRegiao(e.target.value)}
                  placeholder="Bairro e cidade"
                  className="campo h-11 w-full px-3 text-base placeholder:text-suave"
                />
                {recentes.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5 sm:max-xl:hidden">
                    {recentes.map((r) => (
                      <Escolha key={r} ativa={regiao === r} onClick={() => setRegiao(r)}>{r}</Escolha>
                    ))}
                  </div>
                )}
              </div>
              <fieldset className="min-w-0">
                <legend className={rotuloPasso}>3. Raio</legend>
                <div className="grid h-11 grid-cols-4 items-center gap-1.5">
                  {RAIOS_KM.map((r) => (
                    <Escolha key={r} cheia ativa={raioKm === r} onClick={() => setRaioKm(r)}>{rotuloRaio(r)}</Escolha>
                  ))}
                </div>
              </fieldset>
              <button ref={botaoVarrer} disabled={carregando} className="botao-principal h-12 px-6 text-base disabled:opacity-70 sm:max-xl:mt-[1.8rem] sm:max-xl:h-11">
                {carregando ? "Varrendo…" : "Varrer o bairro"}
              </button>
            </form>
            {erro && (
              <div role="alert" className="mt-4 border-l-2 border-texto pl-3 text-corpo">
                <p>{erro}</p>
                {regiao.trim() && <button onClick={() => buscar()} className="ligacao mt-1 py-1.5 font-semibold">Tentar de novo</button>}
              </div>
            )}
            <div className="mt-auto pt-6 text-corpo max-xl:hidden">
              <p className="text-suave">Mensagens de hoje: <span className="tabular-nums text-texto">{envios.qtd} de {envios.limite}</span></p>
              <button onClick={() => setEditandoModelo(true)} className="ligacao py-1">Editar a mensagem</button>
            </div>
          </div>

          <div className="flex min-w-0 flex-col border-linha lg:order-3 lg:min-h-0 lg:border-l">
            {negocios.length > 0 && (
              <div className="flex min-h-11 flex-wrap items-center gap-x-3 border-b border-linha px-4 text-miudo lg:min-h-10 lg:gap-x-4">
                <span><Bolinha cor="verde" />Sem site</span>
                <span><Bolinha cor="laranja" />Site fraco</span>
                <span><Bolinha cor="vermelho" />Site bom</span>
                <button onClick={() => setMapaAberto(!mapaAberto)} aria-expanded={mapaAberto} aria-label={mapaAberto ? "Esconder o mapa" : "Ver o mapa"} className="ligacao ml-auto min-h-11 lg:hidden">
                  {mapaAberto ? "Esconder" : "Ver mapa"}
                </button>
              </div>
            )}
            {/* o mapa é sempre o mesmo elemento: só muda de tamanho, para não gastar outra carga do Google */}
            <div className={`overflow-hidden ${mapaNoCelular ? "max-lg:h-48 max-lg:border-b max-lg:border-linha" : "max-lg:h-0"} ${escolhido ? "lg:h-[42%] lg:shrink-0" : "lg:min-h-0 lg:flex-1"}`}>
              <div className={`relative overflow-hidden bg-mapa ${escolhido ? "max-lg:fixed max-lg:inset-x-0 max-lg:top-0 max-lg:z-40 max-lg:h-[34dvh] lg:h-full" : `h-48 lg:h-full ${mapaNoCelular ? "" : "max-lg:invisible"}`}`}>
                <Mapa
                  negocios={negocios}
                  selecionado={selecionado}
                  onSelecionar={setSelecionado}
                  varrendo={carregando}
                  centro={buscado?.centro ?? null}
                  raioKm={buscado?.raioKm ?? raioKm}
                />
              </div>
            </div>
            {escolhido && buscado && (
              <Carta
                n={escolhido}
                nicho={buscado.nicho}
                distancia={distancia(escolhido)}
                diagnostico={acoesDiagnostico(escolhido, buscado.nicho)}
                onPrevia={() => abrirPrevia(escolhido, buscado.nicho)}
                onAnterior={irPara(visiveis[posicao - 1])}
                onProximo={irPara(visiveis[posicao + 1])}
                onFechar={() => setSelecionado(null)}
                mensagem={
                  <BotaoMensagem
                    principal
                    nome={escolhido.nome}
                    disponivel={!!melhorWhats(escolhido) && !naoContatar.has(escolhido.id)}
                    bloqueado={naoContatar.has(escolhido.id)}
                    onClick={() => enviar(escolhido, buscado.nicho, buscado.regiao)}
                  />
                }
                situacaoNaLista={
                  statusNaLista ? (
                    <label className="flex items-center gap-2 text-corpo text-suave">
                      Na sua lista:
                      <SeletorStatus valor={statusNaLista} onChange={(s) => mudarStatus(escolhido.id, s)} />
                    </label>
                  ) : (
                    <button onClick={() => salvar([escolhido], buscado.nicho, buscado.regiao)} className="botao">Salvar na lista</button>
                  )
                }
              />
            )}
          </div>

          <div className="rola min-w-0 lg:order-2 lg:min-h-0 lg:overflow-y-auto">
            {carregando ? (
              <p role="status" className="border-b border-linha px-4 py-4 text-corpo">
                Procurando {nicho.toLowerCase()} a até {rotuloRaio(raioKm)} de {regiao.trim()}…
              </p>
            ) : !buscado ? (
              <ComoComecar onExemplo={preencherExemplo} />
            ) : !negocios.length ? (
              <div className="max-w-xl px-4 py-6">
                <h2 className="font-display text-2xl font-bold leading-tight">Nada encontrado em {buscado.centro.nome}</h2>
                <p className="mt-2 text-corpo text-suave">
                  O Google não mostrou {buscado.nicho.toLowerCase()} a até {rotuloRaio(buscado.raioKm)} do centro do bairro. Tente{" "}
                  {raioMaior ? "um raio maior, outro nicho ou o bairro vizinho" : "outro nicho ou o bairro vizinho"}.
                </p>
                {raioMaior && (
                  <button
                    onClick={() => {
                      setRaioKm(raioMaior);
                      setMudando(true);
                      requestAnimationFrame(() => botaoVarrer.current?.focus());
                    }}
                    className="botao mt-4"
                  >
                    Mudar o raio para {rotuloRaio(raioMaior)}
                  </button>
                )}
              </div>
            ) : null}
            {buscado && negocios.length > 0 && (
              <>
                <div className="px-4 pt-4">
                  <Resumo negocios={negocios} nicho={buscado.nicho} lugar={buscado.centro.nome} raioKm={buscado.raioKm} />
                  {demo && <p className="mt-1 text-corpo">Estes negócios são exemplos: falta a chave do Google.</p>}
                  <Leitura negocios={negocios} />
                  <Destaques negocios={melhores} nicho={buscado.nicho} onSelecionar={setSelecionado} />
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-5 border-b border-linha px-4">
                  <Aba ativa={filtro === "todos"} onClick={() => setFiltro("todos")}>Todos <Conta>{negocios.length}</Conta></Aba>
                  <Aba ativa={filtro === "verde"} onClick={() => setFiltro("verde")}>Sem site <Conta>{qtdCor("verde")}</Conta></Aba>
                  <Aba ativa={filtro === "laranja"} onClick={() => setFiltro("laranja")}>Site fraco <Conta>{qtdCor("laranja")}</Conta></Aba>
                  <EscolhaOrdem valor={ordem} onChange={setOrdem} padrao="Situação do site" />
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-linha px-4 py-1.5 text-miudo">
                  <span className="text-suave">Marcar:</span>
                  <button onClick={() => setMarcados(new Set(livres(negocios.filter((n) => corDe(n) === "verde"))))} className={ligacaoMarcar}>sem site</button>
                  <button
                    onClick={() => setMarcados(new Set(livres(negocios.filter((n) => corDe(n) === "verde" || corDe(n) === "laranja"))))}
                    className={ligacaoMarcar}
                  >
                    sem site e fraco
                  </button>
                  <button onClick={() => setMarcados(new Set(livres(visiveis)))} className={ligacaoMarcar}>todos</button>
                  {marcadosValidos.length > 0 && (
                    <button onClick={() => setMarcados(new Set())} className={ligacaoMarcar}>desmarcar</button>
                  )}
                </div>
                <p role="status" className={salvos > 0 ? "sticky top-0 z-10 border-b border-linha bg-painel px-4 py-2 text-corpo" : "sr-only"}>
                  {salvos > 0 && (
                    <>
                      {salvos === 1 ? "1 negócio salvo" : `${salvos} negócios salvos`} na lista.{" "}
                      <button onClick={() => setAba("lista")} className="ligacao py-1 font-semibold">Ver a lista</button>
                    </>
                  )}
                </p>
                {marcadosValidos.length > 0 && (
                  <div className="sticky top-0 z-10 border-b border-linha bg-painel px-4 py-2">
                    <button onClick={salvarMarcados} className="botao botao-forte">
                      Salvar {marcadosValidos.length === 1 ? "1 marcado" : `${marcadosValidos.length} marcados`} na lista
                    </button>
                  </div>
                )}
                {visiveis.length === 0 && (
                  <p className="px-4 py-6 text-corpo text-suave">
                    Nenhum negócio assim nesta busca.{" "}
                    <button onClick={() => setFiltro("todos")} className="ligacao py-1 text-texto">Ver todos</button>
                  </p>
                )}
                <ul className="@container divide-y divide-linha">
                  {visiveis.map((n) => (
                    <Linha
                      key={n.id}
                      n={n}
                      nicho={buscado.nicho}
                      distancia={distancia(n)}
                      indice={negocios.indexOf(n)}
                      ativo={selecionado === n.id}
                      salvo={naLista.has(n.id)}
                      marcado={marcados.has(n.id)}
                      bloqueado={naoContatar.has(n.id)}
                      onSelecionar={() => setSelecionado(n.id)}
                      onDetalhes={() => setSelecionado(selecionado === n.id ? null : n.id)}
                      onMarcar={() => marcar(n.id)}
                      onPrevia={() => abrirPrevia(n, buscado.nicho)}
                      onSalvar={() => salvar([n], buscado.nicho, buscado.regiao)}
                      onMensagem={() => enviar(n, buscado.nicho, buscado.regiao)}
                    />
                  ))}
                </ul>
              </>
            )}
            <div className="flex flex-wrap items-center gap-x-4 border-t border-linha px-4 py-2 text-miudo text-suave empty:hidden">
              {negocios.length > 0 && <span translate="no">Dados do Google Maps</span>}
              <span className="xl:hidden">Mensagens de hoje: {envios.qtd} de {envios.limite}</span>
              <button onClick={() => setEditandoModelo(true)} className="ligacao min-h-11 text-texto lg:min-h-8 xl:hidden">Editar a mensagem</button>
            </div>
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

const rotuloPasso = "mb-1.5 block text-corpo font-semibold";
const ligacaoMarcar = "ligacao min-h-11 lg:min-h-7";

/** O que aparece antes da primeira busca: um exemplo pronto e o que acontece ao varrer. */
function ComoComecar({ onExemplo }: { onExemplo: () => void }) {
  return (
    <div className="max-w-xl px-4 py-6 lg:px-6 lg:py-8">
      <h2 className="font-display text-2xl font-bold leading-tight">Escolha um nicho e um bairro para começar</h2>
      <p className="mt-2 text-corpo text-suave">
        Ao varrer, o app procura até 20 negócios dentro do raio, confere o site de cada um e põe primeiro quem não tem. Cada
        varredura gasta 1 busca do Google.
      </p>
      <button onClick={onExemplo} className="botao mt-4 !whitespace-normal py-1.5 text-left">
        Usar um exemplo: {EXEMPLO.nicho.toLowerCase()} em {EXEMPLO.regiao}
      </button>
    </div>
  );
}

function SeletorStatus({ valor, onChange }: { valor: StatusLead; onChange: (s: StatusLead) => void }) {
  return (
    <select
      value={valor}
      onChange={(e) => onChange(e.target.value as StatusLead)}
      aria-label="Situação do contato"
      className="campo h-11 px-2 text-corpo text-texto lg:h-[2.125rem]"
    >
      {STATUS.map((s) => <option key={s.v} value={s.v}>{s.r}</option>)}
    </select>
  );
}

type Ordem = "padrao" | "nota";

function EscolhaOrdem({ valor, onChange, padrao }: { valor: Ordem; onChange: (o: Ordem) => void; padrao: string }) {
  return (
    <label className="flex items-center gap-2 py-1 text-miudo text-suave sm:ml-auto">
      Ordenar por
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value as Ordem)}
        className="campo h-11 cursor-pointer px-2 text-corpo text-texto lg:h-[2.125rem]"
      >
        <option value="padrao">{padrao}</option>
        <option value="nota">Nota de oportunidade</option>
      </select>
    </label>
  );
}

function Linha({
  n, nicho, distancia, indice, ativo, salvo, marcado, bloqueado, onSelecionar, onDetalhes, onMarcar, onPrevia, onSalvar, onMensagem,
}: {
  n: Negocio; nicho: string; distancia: number | null; indice: number; ativo: boolean; salvo: boolean; marcado: boolean; bloqueado: boolean;
  onSelecionar: () => void; onDetalhes: () => void; onMarcar: () => void; onPrevia: () => void; onSalvar: () => void; onMensagem: () => void;
}) {
  const [mais, setMais] = useState(false);
  const linha = useRef<HTMLLIElement>(null);
  // escolhido no mapa ou pelas setas da carta: a linha dele aparece na lista
  useEffect(() => {
    if (ativo) linha.current?.scrollIntoView({ block: "nearest" });
  }, [ativo]);
  const parar = (e: React.MouseEvent) => e.stopPropagation();
  return (
    <li
      ref={linha}
      onClick={onSelecionar}
      className={`grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] gap-x-3 px-4 py-2.5 @[700px]:grid-cols-[auto_minmax(0,1fr)_auto] ${ativo ? "bg-painel" : "lg:hover:bg-painel/50"}`}
    >
      <div className="flex flex-col items-center gap-2" onClick={parar}>
        <span className={`grid size-6 place-items-center rounded-full font-display text-miudo font-bold ${PINO[corDe(n)]}`}>{indice + 1}</span>
        {!salvo && (
          <label className="-m-2.5 grid cursor-pointer place-items-center p-2.5">
            <input type="checkbox" checked={marcado} onChange={onMarcar} aria-label={`Marcar ${n.nome} para salvar`} className="size-[18px] cursor-pointer" />
          </label>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-3">
          <button onClick={onSelecionar} className="min-w-0 text-left font-semibold leading-snug">{n.nome}</button>
          <span className="shrink-0 text-corpo text-suave" onClick={parar}>
            <SeloNota o={oportunidade(n, nicho)} aberto={ativo} onClick={onDetalhes} />
          </span>
        </div>
        <SituacaoDoSite n={n} />
        <div className="flex flex-wrap items-baseline gap-x-4 text-corpo text-suave" onClick={parar}>
          {distancia !== null && <span className="tabular-nums">{textoDistancia(distancia)}</span>}
          {n.nota && (
            <span className="tabular-nums">
              {n.nota.toLocaleString("pt-BR")} de 5 ({n.avaliacoes}<span className="sr-only"> avaliações</span>)
            </span>
          )}
          {n.telefone ? <Telefone n={n} /> : <span>Sem telefone</span>}
        </div>
      </div>
      <div
        className="mt-2 grid grid-cols-[1.5fr_1fr_1fr_1fr] gap-1.5 self-center max-sm:[&>*]:!px-1 @max-[699px]:col-span-2 @max-[699px]:max-w-md @[700px]:ml-3 @[700px]:mt-0 @[700px]:flex"
        onClick={parar}
      >
        <BotaoMensagem nome={n.nome} disponivel={!!melhorWhats(n) && !bloqueado} bloqueado={bloqueado} onClick={onMensagem} />
        <button onClick={onPrevia} aria-label={`Prévia de site para ${n.nome}`} className="botao">Prévia</button>
        {salvo ? (
          <span className="botao !border-transparent !bg-transparent text-suave">Salvo</span>
        ) : (
          <button onClick={onSalvar} aria-label={`Salvar ${n.nome} na lista`} className="botao">Salvar</button>
        )}
        <button onClick={() => setMais(!mais)} aria-expanded={mais} aria-label={`Mais sobre ${n.nome}`} className="botao">{mais ? "Menos" : "Mais"}</button>
      </div>
      {mais && (
        <div className="col-span-full mt-2 border-t border-linha pt-2 text-corpo" onClick={parar}>
          <ContatosLinha n={n} semTelefone />
          <p className="flex flex-wrap gap-x-4">
            {n.site && <a href={n.site} target="_blank" rel="noreferrer" className="ligacao py-1 max-lg:py-2">Abrir o site</a>}
            {n.googleUrl && <a href={n.googleUrl} target="_blank" rel="noreferrer" className="ligacao py-1 max-lg:py-2">Ver no Google Maps</a>}
            <button onClick={onSelecionar} className="ligacao py-1 max-lg:py-2">Ver o diagnóstico</button>
          </p>
        </div>
      )}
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
    return (
      <div className="max-w-xl px-4 py-6">
        <h2 className="font-display text-2xl font-bold">Sua lista está vazia</h2>
        <p className="mt-2 text-corpo text-suave">
          Em Resultados, toque em Salvar num negócio, ou mande a mensagem no WhatsApp: ele entra aqui sozinho, com a data.
        </p>
      </div>
    );
  const mostrados =
    ver === "retorno"
      ? [...retornar].sort((a, b) => (a.enviadoEm ?? a.salvoEm).localeCompare(b.enviadoEm ?? b.salvoEm))
      : [...lista].reverse().filter((l) => ver === "todos" || l.status === ver);
  if (ordem === "nota") mostrados.sort(compararPorNota((l) => l.nicho, (l) => l.status === "nao_contatar"));
  return (
    <section className="@container pb-6">
      <div className="flex flex-wrap items-center gap-x-5 border-b border-linha px-4">
        {retornar.length > 0 && (
          <Aba ativa={ver === "retorno"} onClick={() => setVer("retorno")}>Retornar <Conta>{retornar.length}</Conta></Aba>
        )}
        <Aba ativa={ver === "todos"} onClick={() => setVer("todos")}>Todos <Conta>{lista.length}</Conta></Aba>
        {STATUS.map((s) => ({ ...s, qtd: lista.filter((l) => l.status === s.v).length }))
          .filter((s) => s.qtd > 0 || ver === s.v)
          .map((s) => (
            <Aba key={s.v} ativa={ver === s.v} onClick={() => setVer(s.v)}>{s.r} <Conta>{s.qtd}</Conta></Aba>
          ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-linha px-4 py-2">
        <EscolhaOrdem valor={ordem} onChange={setOrdem} padrao={ver === "retorno" ? "Mais tempo sem resposta" : "Salvos por último"} />
        <button onClick={() => baixarPlanilha(lista)} title="Baixar a lista em planilha (abre no Excel)" className="botao sm:order-first">
          <Icone nome="baixar" />
          Baixar planilha
        </button>
      </div>
      {ver === "retorno" && (
        <p className="max-w-3xl px-4 py-3 text-corpo text-suave">
          Estes receberam mensagem há {DIAS_TEXTO} ou mais e não responderam. “Mandar retorno” abre o WhatsApp com uma segunda
          mensagem curta, que oferece parar de mandar. Se a pessoa pedir, marque “Não quer contato” e o app não deixa mandar de novo.
        </p>
      )}
      {mostrados.length === 0 ? (
        <p className="px-4 py-6 text-corpo text-suave">
          Ninguém nesta situação agora.{" "}
          <button onClick={() => setVer("todos")} className="ligacao py-1 text-texto">Ver todos</button>
        </p>
      ) : (
        <ul className={`divide-y divide-linha border-b border-linha ${ver === "retorno" ? "border-t" : ""}`}>
          {mostrados.map((l) => {
            const atrasado = precisaRetorno(l);
            const bloqueado = l.status === "nao_contatar";
            const detalhar = () => setAberto(aberto === l.id ? null : l.id);
            return (
              <li key={l.id} className="grid gap-x-4 gap-y-2 px-4 py-3 @[860px]:grid-cols-[minmax(0,1fr)_auto]">
                <div className="min-w-0">
                  <p className="font-semibold leading-snug">
                    {l.nome}
                    {!l.endereco && l.googleUrl && (
                      <a href={l.googleUrl} target="_blank" rel="noreferrer" className="ligacao ml-2 text-corpo font-normal">
                        ver no Google Maps
                      </a>
                    )}
                  </p>
                  <SituacaoDoSite n={l} />
                  <div className="flex flex-wrap items-baseline gap-x-4 text-corpo text-suave">
                    <span>{l.nicho}, {l.bairro || l.regiao}</span>
                    <Telefone n={l} />
                    <SeloNota o={oportunidade(l, l.nicho)} aberto={aberto === l.id} onClick={detalhar} />
                  </div>
                  {l.status === "enviado" && (
                    <p className={`text-corpo ${atrasado ? "font-semibold" : "text-suave"}`}>
                      {(l.retornos ?? 0) > 0 ? "Retorno mandado" : "Mensagem mandada"} {textoDias(diasDesde(l.enviadoEm ?? l.salvoEm))}
                      {(l.retornos ?? 0) > 0 && `, ${l.retornos} de ${MAX_RETORNOS} retornos`}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 self-center">
                  <SeletorStatus valor={l.status} onChange={(s) => onStatus(l.id, s)} />
                  {atrasado ? (
                    <button
                      onClick={() => onRetorno(l)}
                      disabled={!melhorWhats(l)}
                      title="Abrir o WhatsApp com a mensagem de retorno"
                      className="botao botao-forte"
                    >
                      Mandar retorno
                    </button>
                  ) : (
                    <BotaoMensagem nome={l.nome} disponivel={!!melhorWhats(l) && !bloqueado} bloqueado={bloqueado} onClick={() => onMensagem(l)} />
                  )}
                  <button onClick={() => onPrevia(l)} disabled={semDadosDoGoogle(l)} aria-label={`Prévia de site para ${l.nome}`} className="botao">Prévia</button>
                  <button onClick={detalhar} aria-expanded={aberto === l.id} aria-label={`Mais sobre ${l.nome}`} className="botao">
                    {aberto === l.id ? "Menos" : "Mais"}
                  </button>
                </div>
                {aberto === l.id && (
                  <div className="col-span-full">
                    <div className="mb-3 flex flex-wrap items-center gap-x-4">
                      <ContatosLinha n={l} semTelefone />
                      <button onClick={() => onRemover(l.id)} className="ligacao py-1 text-corpo max-lg:py-2">Tirar da lista</button>
                    </div>
                    <Detalhes n={l} nicho={l.nicho} diagnostico={diagnostico(l)} />
                  </div>
                )}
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
    const problema = estado === "erro" || estado === "sem_permissao";
    return (
      <div className={`ml-auto flex items-center gap-3 text-miudo ${problema ? "max-lg:order-last max-lg:w-full max-lg:justify-between max-lg:pt-1" : "text-suave"}`}>
        <span role="status" title={email ?? undefined}>{texto}</span>
        <button onClick={() => sair()} aria-label={email ? `Sair da conta ${email}` : "Sair"} className="ligacao min-h-11">Sair</button>
      </div>
    );
  }

  return (
    <div className="relative ml-auto">
      <button onClick={() => setAberto((a) => !a)} aria-expanded={aberto} className="ligacao min-h-11 text-miudo text-suave hover:text-texto">
        Salvar a lista na nuvem
      </button>
      {aberto && (
        <div className="painel absolute right-0 z-20 mt-1 w-80 max-w-[calc(100vw-2rem)] !border-borda p-4">
          <FormularioEntrar botao="botao botao-forte" />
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
    <section className="grid lg:flex-1 lg:grid-cols-[minmax(0,1fr)_minmax(400px,40%)]">
      <div className="min-w-0">
        <p className="max-w-2xl px-4 py-4 text-corpo text-suave">
          Cada busca fica guardada aqui com o seu círculo. Se você varrer de novo uma área já coberta no mesmo nicho, o app
          avisa antes de gastar a busca. Os negócios em si não ficam guardados aqui (as regras do Google não deixam): salve os
          que interessam na Minha lista.
        </p>
        {nichos.length > 1 && (
          <div className="flex flex-wrap gap-x-5 border-b border-linha px-4">
            <Aba ativa={filtro === "todos"} onClick={() => setFiltro("todos")}>Todos</Aba>
            {nichos.map((n) => (
              <Aba key={n} ativa={filtro === n} onClick={() => setFiltro(n)}>{n}</Aba>
            ))}
          </div>
        )}
        {mostrados.length === 0 ? (
          <p className="px-4 pb-6 text-corpo">Nenhum bairro varrido ainda. Faça uma busca em Resultados e ela aparece aqui.</p>
        ) : (
          <ul className={`divide-y divide-linha border-b border-linha ${nichos.length > 1 ? "" : "border-t"}`}>
            {mostrados.map((v) => (
              <li
                key={v.id}
                onMouseEnter={() => setAtiva(v.id)}
                onMouseLeave={() => setAtiva(null)}
                className={`flex items-center gap-3 px-4 py-2.5 ${ativa === v.id ? "bg-painel" : ""}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="font-semibold leading-snug">
                    {v.nicho} em {v.centro.nome}
                  </p>
                  <p className="text-corpo text-suave">
                    {rotuloRaio(v.raioKm)} de raio, {new Date(v.quando).toLocaleDateString("pt-BR")}.{" "}
                    <span className="text-texto">{v.semSite} sem site</span> de {v.total}
                    {v.demo && ", demonstração"}
                  </p>
                </div>
                <button
                  onClick={() => onApagar(v.id)}
                  onFocus={() => setAtiva(v.id)}
                  onBlur={() => setAtiva(null)}
                  aria-label={`Apagar ${v.nicho} em ${v.centro.nome} do histórico`}
                  className="botao"
                >
                  Apagar
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="relative h-80 overflow-hidden border-linha max-lg:order-first max-lg:border-b lg:sticky lg:top-0 lg:h-[calc(100dvh-49px)] lg:border-l">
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
    <div className="fixed inset-0 z-50 grid grid-cols-[minmax(0,1fr)] place-items-center overflow-y-auto bg-mapa/85 p-4" onClick={onFechar}>
      <div role="dialog" aria-labelledby="titulo-mensagem" className="painel w-full max-w-2xl p-5" onClick={(e) => e.stopPropagation()}>
        <h2 id="titulo-mensagem" className="font-display text-2xl font-bold">Sua mensagem</h2>
        <p className="mt-1 text-corpo text-suave">
          Use {"{nome}"}, {"{bairro}"}, {"{avaliacao}"}, {"{nicho}"}, {"{gancho}"} (a frase muda se não tem site, se é só Instagram etc.),{" "}
          {"{previa}"} (o link da prévia de site, quando ela está publicada) e {"{diagnostico}"} (o link do diagnóstico, quando
          você marca “Incluir na mensagem”). Para as mensagens não saírem todas iguais,
          escreva opções entre colchetes, como [Oi|Olá]: cada negócio recebe uma delas.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-corpo">
            Seu nome na prévia e no diagnóstico
            <input
              value={quem.nome}
              onChange={(e) => setQuem({ ...quem, nome: e.target.value })}
              placeholder="Ex.: Sites da Ana"
              className="campo mt-1 h-11 w-full px-3 text-base text-texto"
            />
          </label>
          <label className="block text-corpo">
            Seu WhatsApp (o cliente fala com você por eles)
            <input
              value={quem.whatsapp}
              onChange={(e) => setQuem({ ...quem, whatsapp: e.target.value })}
              placeholder="(27) 99999-9999"
              inputMode="tel"
              className="campo mt-1 h-11 w-full px-3 text-base text-texto"
            />
            <span className="mt-1 block text-miudo text-suave">De outro país? Comece com + e o código do país.</span>
          </label>
          <label className="block text-corpo sm:col-span-2">
            Limite de mensagens por dia (o padrão é 20; poucas por dia protegem o seu número)
            <input
              value={lim}
              onChange={(e) => setLim(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              className="campo mt-1 block h-11 w-28 px-3 text-base text-texto"
            />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 border-b border-linha">
          <Aba ativa={qual === "padrao"} onClick={() => setQual("padrao")}>Mensagem normal</Aba>
          <Aba ativa={qual === "diagnostico"} onClick={() => setQual("diagnostico")}>Com diagnóstico e prévia</Aba>
        </div>
        <textarea
          aria-label="Texto da mensagem"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={10}
          className="campo mt-4 w-full p-3 text-corpo"
        />
        {previa && (
          <div className="mt-3">
            <p className="text-miudo text-suave">Como fica para o primeiro resultado:</p>
            <p className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-words border-l-2 border-borda pl-3 text-corpo">{previa(texto, qual === "diagnostico")}</p>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button onClick={() => setTexto(qual === "padrao" ? MODELO_PADRAO : MODELO_DIAGNOSTICO)} className="ligacao min-h-11 text-corpo">Voltar ao texto padrão</button>
          <div className="flex gap-2">
            <button onClick={onFechar} className="botao">Cancelar</button>
            <button onClick={() => onSalvar(textos.padrao, textos.diagnostico, quem, Number(lim))} className="botao botao-forte">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function BotaoMensagem({
  nome, disponivel, bloqueado = false, principal = false, onClick,
}: { nome: string; disponivel: boolean; bloqueado?: boolean; principal?: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={!disponivel}
      aria-label={`Mandar no WhatsApp para ${nome}`}
      title={bloqueado ? "Pediu para não receber mensagens" : disponivel ? "Abrir o WhatsApp com a mensagem pronta" : "Sem telefone"}
      className={`botao ${principal ? "botao-forte" : ""}`}
    >
      {principal ? "Mandar no WhatsApp" : "WhatsApp"}
    </button>
  );
}

/** Pílula: só para escolher nicho, lugar ou raio. */
function Escolha({ ativa, cheia = false, onClick, children }: { ativa: boolean; cheia?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativa}
      className={`max-w-full truncate rounded-full border text-miudo transition-colors ${cheia ? "h-10 px-2 lg:h-9 xl:px-1" : "min-h-9 px-3 lg:min-h-7 lg:px-2.5"} ${
        ativa ? "border-texto bg-texto font-semibold text-tinta" : "border-linha hover:border-borda"
      }`}
    >
      {children}
    </button>
  );
}
