"use client";
import { useMemo, useState } from "react";
import Mapa from "./Mapa";
import { NICHOS } from "@/lib/nichos";
import { ROTULO_SITUACAO, semSiteProprio } from "@/lib/classificar";
import { MODELO_PADRAO, linkWhatsApp, montarMensagem } from "@/lib/mensagem";
import { useMinhaLista } from "@/lib/lista";
import type { Contatos, Lead, Negocio, StatusLead } from "@/lib/tipos";
import ContatosLinha, { melhorWhats } from "./Contatos";

const ROTULO_TEL = { celular: "Celular", fixo: "Fixo", outro: "Outro", nenhum: "Sem telefone" };
const STATUS: { v: StatusLead; r: string }[] = [
  { v: "novo", r: "Novo" },
  { v: "enviado", r: "Mensagem enviada" },
  { v: "respondeu", r: "Respondeu" },
  { v: "fechado", r: "Fechado" },
  { v: "descartado", r: "Descartado" },
];
const CHAVE_MODELO = "radar-negocios:modelo";
const CHAVE_MODELO_ANTIGA = "busca-leads:modelo";

export default function RadarNegocios() {
  const [nicho, setNicho] = useState(NICHOS[0].nome);
  const [regiao, setRegiao] = useState("");
  const [buscado, setBuscado] = useState<{ nicho: string; regiao: string } | null>(null);
  const [negocios, setNegocios] = useState<Negocio[]>([]);
  const [demo, setDemo] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<"sem" | "todos">("todos");
  const [aba, setAba] = useState<"resultados" | "lista">("resultados");
  const [selecionado, setSelecionado] = useState<string | null>(null);
  const [editandoModelo, setEditandoModelo] = useState(false);
  const [modelo, setModelo] = useState(() =>
    typeof window === "undefined" ? MODELO_PADRAO : localStorage.getItem(CHAVE_MODELO) ?? localStorage.getItem(CHAVE_MODELO_ANTIGA) ?? MODELO_PADRAO,
  );
  const { lista, salvar, mudarStatus, remover } = useMinhaLista();
  const naLista = useMemo(() => new Set(lista.map((l) => l.id)), [lista]);

  async function buscar(e: React.FormEvent) {
    e.preventDefault();
    if (!regiao.trim()) return setErro("Digite o bairro ou a cidade.");
    setCarregando(true);
    setErro(null);
    try {
      const r = await fetch("/api/buscar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nicho, regiao }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erro ?? "Não deu certo. Tente de novo.");
      // quem não tem site próprio vem primeiro, depois por avaliações
      const ordenados = (j.negocios as Negocio[]).sort(
        (a, b) =>
          Number(semSiteProprio(b.situacao)) - Number(semSiteProprio(a.situacao)) || b.avaliacoes - a.avaliacoes,
      );
      const comStatus = ordenados.map((n) => ({
        ...n,
        contatos: n.contatos ?? { emails: [], whatsapps: [], status: n.site ? "pendente" : "sem_site" },
      })) as Negocio[];
      setNegocios(comStatus);
      setDemo(j.demo);
      if (!j.demo) void lerSites(comStatus);
      setBuscado({ nicho, regiao: regiao.trim() });
      setAba("resultados");
      setSelecionado(null);
    } catch (e) {
      setErro((e as Error).message);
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

  const visiveis = filtro === "sem" ? negocios.filter((n) => semSiteProprio(n.situacao)) : negocios;
  const qtdSem = negocios.filter((n) => semSiteProprio(n.situacao)).length;

  function enviar(n: Negocio | Lead, nichoDoLead: string, regiaoDoLead: string) {
    const numero = melhorWhats(n);
    if (!numero) return;
    window.open(linkWhatsApp(numero, montarMensagem(n, nichoDoLead, modelo)), "_blank");
    salvar([n], nichoDoLead, regiaoDoLead, "enviado");
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:pt-12">
      <header className="flex items-center gap-3">
        <Logo />
        <div>
          <h1 className="font-display text-2xl font-bold leading-none tracking-tight sm:text-3xl">Radar de Negócios</h1>
          <p className="mt-1 text-sm text-tinta/60">Encontre no seu bairro quem ainda não tem site.</p>
        </div>
      </header>

      <form
        onSubmit={buscar}
        className="mt-7 grid gap-3 rounded-2xl border border-tinta/10 bg-cartao p-4 shadow-[0_1px_0_#15201b0d,0_12px_32px_-18px_#15201b40] sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wider text-tinta/55">O que procurar</span>
          <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-tinta/15 bg-papel px-3 py-2.5 focus-within:border-radar">
            <Icone d="M21 21l-4.3-4.3M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14z" />
            <select
              value={nicho}
              onChange={(e) => setNicho(e.target.value)}
              className="w-full cursor-pointer appearance-none bg-transparent text-base outline-none"
            >
              {[...new Set(NICHOS.map((n) => n.grupo))].map((g) => (
                <optgroup key={g} label={g}>
                  {NICHOS.filter((n) => n.grupo === g).map((n) => (
                    <option key={n.nome}>{n.nome}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </span>
        </label>
        <label className="block">
          <span className="text-xs font-medium uppercase tracking-wider text-tinta/55">Onde</span>
          <span className="mt-1.5 flex items-center gap-2 rounded-xl border border-tinta/15 bg-papel px-3 py-2.5 focus-within:border-radar">
            <Icone d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zm0-9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />
            <input
              value={regiao}
              onChange={(e) => setRegiao(e.target.value)}
              placeholder="Bairro e cidade"
              className="w-full bg-transparent text-base outline-none placeholder:text-tinta/35"
            />
          </span>
        </label>
        <button
          disabled={carregando}
          className="flex items-center justify-center gap-2 rounded-xl bg-radar px-6 py-3 font-medium text-white transition hover:bg-radar-escuro disabled:opacity-60"
        >
          <span className={`size-2 rounded-full bg-white ${carregando ? "animate-ping" : ""}`} />
          {carregando ? "Varrendo…" : "Varrer o bairro"}
        </button>
      </form>
      {erro && <p className="mt-3 text-center text-sm text-quente">{erro}</p>}

      <div className="mt-10 flex w-fit gap-1 rounded-full border border-tinta/10 p-1 text-sm">
        <Aba ativa={aba === "resultados"} onClick={() => setAba("resultados")}>
          Resultados <span className="text-tinta/45">{negocios.length}</span>
        </Aba>
        <Aba ativa={aba === "lista"} onClick={() => setAba("lista")}>
          Minha lista <span className="text-tinta/45">{lista.length}</span>
        </Aba>
      </div>

      {aba === "resultados" ? (
        <section className="mt-5 grid gap-4 lg:grid-cols-[1fr_340px]">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-tinta/70">
                {buscado ? (
                  <>
                    <b className="text-tinta">{negocios.length}</b> negócios de <b className="text-tinta">{buscado.nicho}</b>{" "}
                    em {buscado.regiao}
                  </>
                ) : (
                  "Escolha um nicho e um bairro para começar."
                )}
              </p>
              {negocios.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 text-sm">
                  <Aba ativa={filtro === "sem"} onClick={() => setFiltro("sem")}>
                    Sem site próprio <span className="text-tinta/45">{qtdSem}</span>
                  </Aba>
                  <Aba ativa={filtro === "todos"} onClick={() => setFiltro("todos")}>
                    Todos <span className="text-tinta/45">{negocios.length}</span>
                  </Aba>
                  <button
                    onClick={() => buscado && salvar(negocios.filter((n) => semSiteProprio(n.situacao)), buscado.nicho, buscado.regiao)}
                    className="ml-1 whitespace-nowrap rounded-full px-3 py-1.5 text-tinta/70 hover:text-tinta"
                  >
                    + Salvar os sem site
                  </button>
                </div>
              )}
            </div>
            {demo && (
              <p className="mt-3 rounded-xl border border-quente/25 bg-quente-claro px-4 py-2 text-sm text-quente">
                Modo demonstração: estes negócios são exemplos. Com a chave do Google, a busca fica real.
              </p>
            )}

            {visiveis.length > 0 && (
              <ul className="mt-4 divide-y divide-tinta/[0.08] overflow-hidden rounded-2xl border border-tinta/10 bg-cartao">
                {visiveis.map((n) => (
                  <Linha
                    key={n.id}
                    n={n}
                    indice={negocios.indexOf(n)}
                    ativo={selecionado === n.id}
                    salvo={naLista.has(n.id)}
                    onSelecionar={() => setSelecionado(n.id)}
                    onSalvar={() => buscado && salvar([n], buscado.nicho, buscado.regiao)}
                    onMensagem={() => buscado && enviar(n, buscado.nicho, buscado.regiao)}
                  />
                ))}
              </ul>
            )}
            {negocios.length > 0 && (
              <button
                onClick={() => setEditandoModelo(true)}
                className="mt-3 w-full rounded-2xl border border-tinta/10 bg-cartao px-4 py-3 text-left text-sm text-tinta/70 hover:text-tinta"
              >
                ✎ Editar a mensagem que vai para o WhatsApp
              </button>
            )}
            <p className="mt-6 text-center text-xs text-tinta/45">Dados do Google Maps</p>
          </div>
          <div className="order-first h-56 overflow-hidden rounded-2xl border border-tinta/10 lg:order-none lg:sticky lg:top-4 lg:h-[420px]">
            <Mapa negocios={negocios} selecionado={selecionado} onSelecionar={setSelecionado} />
          </div>
        </section>
      ) : (
        <MinhaLista lista={lista} onStatus={mudarStatus} onRemover={remover} onMensagem={(l) => enviar(l, l.nicho, l.regiao)} />
      )}

      {editandoModelo && (
        <EditorModelo
          modelo={modelo}
          previa={negocios[0] && buscado ? (t: string) => montarMensagem(negocios[0], buscado.nicho, t) : null}
          onSalvar={(m) => {
            setModelo(m);
            localStorage.setItem(CHAVE_MODELO, m);
            setEditandoModelo(false);
          }}
          onFechar={() => setEditandoModelo(false)}
        />
      )}
    </main>
  );
}

function Linha({
  n, indice, ativo, salvo, onSelecionar, onSalvar, onMensagem,
}: {
  n: Negocio; indice: number; ativo: boolean; salvo: boolean;
  onSelecionar: () => void; onSalvar: () => void; onMensagem: () => void;
}) {
  const quente = semSiteProprio(n.situacao);
  return (
    <li
      onClick={onSelecionar}
      className={`flex flex-col gap-3 px-4 py-4 transition sm:flex-row sm:items-center ${ativo ? "bg-radar-claro/50" : "hover:bg-papel"}`}
    >
      <span className="hidden size-7 shrink-0 place-items-center rounded-full border border-tinta/15 text-xs text-tinta/70 sm:grid">
        {indice + 1}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{n.nome}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[13px] text-tinta/60">
          <span className={quente ? "text-quente" : "text-tinta/70"}>{ROTULO_SITUACAO[n.situacao]}</span>
          <Ponto />
          <span className={n.tipoTelefone === "celular" ? "text-radar" : ""}>{ROTULO_TEL[n.tipoTelefone]}</span>
          {n.bairro && (<><Ponto /><span>{n.bairro}</span></>)}
          {n.nota && (<><Ponto /><span>★ {n.nota.toLocaleString("pt-BR")} ({n.avaliacoes})</span></>)}
        </p>
        <ContatosLinha n={n} />
      </div>
      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
        {n.googleUrl && (
          <a href={n.googleUrl} target="_blank" rel="noreferrer" title="Abrir no Google Maps" className={botaoRedondo}>
            G
          </a>
        )}
        {n.site && (
          <a href={n.site} target="_blank" rel="noreferrer" title="Abrir o link que está no Google" className={botaoRedondo}>
            ↗
          </a>
        )}
        <button onClick={onSalvar} title={salvo ? "Já está na sua lista" : "Salvar na lista"} className={botaoRedondo} disabled={salvo}>
          {salvo ? "✓" : "+"}
        </button>
        <BotaoMensagem disponivel={!!melhorWhats(n)} onClick={onMensagem} />
      </div>
    </li>
  );
}

function MinhaLista({
  lista, onStatus, onRemover, onMensagem,
}: {
  lista: Lead[]; onStatus: (id: string, s: StatusLead) => void; onRemover: (id: string) => void; onMensagem: (l: Lead) => void;
}) {
  const [ver, setVer] = useState<StatusLead | "todos">("todos");
  if (!lista.length)
    return <p className="mt-8 text-tinta/60">Sua lista está vazia. Salve negócios pelo “+” ou pelo botão Mensagem.</p>;
  const mostrados = [...lista].reverse().filter((l) => ver === "todos" || l.status === ver);
  return (
    <section className="mt-5">
      <div className="flex flex-wrap gap-1 text-sm">
        <Aba ativa={ver === "todos"} onClick={() => setVer("todos")}>Todos <span className="text-tinta/45">{lista.length}</span></Aba>
        {STATUS.map((s) => (
          <Aba key={s.v} ativa={ver === s.v} onClick={() => setVer(s.v)}>
            {s.r} <span className="text-tinta/45">{lista.filter((l) => l.status === s.v).length}</span>
          </Aba>
        ))}
      </div>
      <ul className="mt-4 divide-y divide-tinta/[0.08] overflow-hidden rounded-2xl border border-tinta/10 bg-cartao">
        {mostrados.map((l) => (
          <li key={l.id} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{l.nome}</p>
              <p className="mt-1 text-[13px] text-tinta/60">
                {l.nicho} · {l.bairro || l.regiao} · {ROTULO_SITUACAO[l.situacao]}
              </p>
              <ContatosLinha n={l} />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={l.status}
                onChange={(e) => onStatus(l.id, e.target.value as StatusLead)}
                className="rounded-full border border-tinta/10 bg-cartao px-3 py-2 text-sm outline-none"
              >
                {STATUS.map((s) => <option key={s.v} value={s.v}>{s.r}</option>)}
              </select>
              <BotaoMensagem disponivel={!!melhorWhats(l)} onClick={() => onMensagem(l)} />
              <button onClick={() => onRemover(l.id)} title="Tirar da lista" className={botaoRedondo}>×</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function EditorModelo({
  modelo, previa, onSalvar, onFechar,
}: { modelo: string; previa: ((t: string) => string) | null; onSalvar: (m: string) => void; onFechar: () => void }) {
  const [texto, setTexto] = useState(modelo);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-tinta/40 p-4" onClick={onFechar}>
      <div className="w-full max-w-2xl rounded-2xl border border-tinta/10 bg-cartao p-5" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-medium">Sua mensagem</h2>
        <p className="mt-1 text-sm text-tinta/60">
          Use {"{nome}"}, {"{bairro}"}, {"{avaliacao}"}, {"{nicho}"} e {"{gancho}"} (a frase muda se não tem site, se é só Instagram etc.).
        </p>
        <textarea
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          rows={10}
          className="mt-4 w-full rounded-xl border border-tinta/10 bg-papel p-3 text-sm outline-none focus:border-radar/60"
        />
        {previa && (
          <div className="mt-3">
            <p className="text-xs text-tinta/45">Como fica para o primeiro resultado:</p>
            <p className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-xl bg-radar-claro/60 p-3 text-sm text-tinta/80">{previa(texto)}</p>
          </div>
        )}
        <div className="mt-4 flex justify-between gap-2">
          <button onClick={() => setTexto(MODELO_PADRAO)} className="text-sm text-tinta/60 hover:text-tinta">Voltar ao padrão</button>
          <div className="flex gap-2">
            <button onClick={onFechar} className="rounded-full px-4 py-2 text-sm text-tinta/70">Cancelar</button>
            <button onClick={() => onSalvar(texto)} className="rounded-full bg-radar px-4 py-2 text-sm font-medium text-white">Salvar</button>
          </div>
        </div>
      </div>
    </div>
  );
}

const botaoRedondo =
  "grid size-9 place-items-center rounded-full border border-tinta/10 bg-cartao text-sm text-tinta/80 transition hover:bg-papel disabled:text-radar";

function BotaoMensagem({ disponivel, onClick }: { disponivel: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      disabled={!disponivel}
      title={disponivel ? "Abrir o WhatsApp com a mensagem pronta" : "Sem telefone"}
      className="flex items-center gap-2 rounded-full border border-tinta/10 bg-cartao px-4 py-2 text-sm transition hover:bg-papel disabled:opacity-40"
    >
      <svg viewBox="0 0 24 24" className="size-4 fill-[#25d366]" aria-hidden>
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.5 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" />
      </svg>
      Mensagem
    </button>
  );
}

function Aba({ ativa, onClick, children }: { ativa: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`whitespace-nowrap rounded-full px-4 py-1.5 transition ${ativa ? "bg-tinta text-papel" : "text-tinta/70 hover:text-tinta"}`}
    >
      {children}
    </button>
  );
}

function Logo() {
  return (
    <svg viewBox="0 0 40 40" className="size-11 shrink-0" aria-hidden>
      <rect width="40" height="40" rx="11" className="fill-radar" />
      <circle cx="20" cy="20" r="12" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="6.5" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.5" />
      <path d="M20 20 L20 8 A12 12 0 0 1 30.4 14 Z" fill="#fff" fillOpacity=".45" />
      <circle cx="26.5" cy="12.8" r="2.2" className="fill-alvo" />
      <circle cx="20" cy="20" r="1.8" fill="#fff" />
    </svg>
  );
}

const Ponto = () => <span className="text-tinta/45">·</span>;

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="size-4 shrink-0 fill-none stroke-radar" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
