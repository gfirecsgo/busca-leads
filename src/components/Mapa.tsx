"use client";
import { APIProvider, AdvancedMarker, Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";
import type { Negocio } from "@/lib/tipos";
import { ROTULO_COR, corDe, type Cor } from "@/lib/qualidade";
import type { Local } from "@/lib/local";
import { quadradoEmVolta, textoDistancia } from "@/lib/geo";

type Props = {
  negocios: Negocio[];
  selecionado: string | null;
  onSelecionar: (id: string) => void;
  varrendo?: boolean;
  centro?: Local | null;
  raioKm?: number;
};

const chave = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY;

export const PINO: Record<Cor, string> = {
  verde: "bg-verde text-tinta",
  laranja: "bg-laranja text-tinta",
  vermelho: "bg-fundo text-vermelho ring-2 ring-inset ring-vermelho",
  cinza: "bg-painel text-texto ring-1 ring-inset ring-borda",
};

/** Cada negócio é um sinal na tela: verde não tem site, laranja tem site fraco, vermelho vazado tem site bom. */
function Pino({ n, i, ativo }: { n: Negocio; i: number; ativo: boolean }) {
  return (
    <span
      className={`grid size-7 place-items-center rounded-full font-display text-[13px] font-bold transition-transform ${PINO[corDe(n)]} ${
        ativo ? "scale-125 outline-2 outline-offset-2 outline-texto" : ""
      }`}
    >
      {i + 1}
    </span>
  );
}

/** Os anéis do radar, em partes do raio: o de fora é a borda da área varrida. */
const ANEIS = [0.25, 0.5, 0.75, 1];

/** Os anéis desenhados num quadrado em que a borda de fora é o raio. */
function Aneis({ raioKm, rotulos = [1] }: { raioKm: number; rotulos?: number[] }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {ANEIS.map((p) => (
        <span
          key={p}
          className={`absolute rounded-full border ${p === 1 ? "border-2 border-texto/80 bg-texto/[0.04]" : "border-texto/25"}`}
          style={{ inset: `${50 - p * 50}%` }}
        />
      ))}
      <span className="absolute inset-x-0 top-1/2 h-px bg-texto/15" />
      <span className="absolute inset-y-0 left-1/2 w-px bg-texto/15" />
      {rotulos.map((p) => (
        <span
          key={p}
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-dentro bg-mapa px-1.5 font-display text-miudo font-semibold"
          style={{ top: `${50 - p * 50}%` }}
        >
          {textoDistancia(raioKm * p)}
        </span>
      ))}
    </div>
  );
}

/** O anel que abre a partir do centro enquanto a busca acontece. */
const Varrendo = () => (
  <span className="anel-varre pointer-events-none absolute inset-0 rounded-full border-2 border-texto motion-reduce:opacity-40" aria-hidden />
);

/** O maior quadrado que cabe na tela, para os anéis ficarem redondos. */
function Quadrado({ children }: { children: React.ReactNode }) {
  return (
    <div className="absolute inset-x-0 bottom-5 top-0" style={{ containerType: "size" }}>
      <div className="absolute left-1/2 top-1/2 size-[86cqmin] -translate-x-1/2 -translate-y-1/2">{children}</div>
    </div>
  );
}

function Enquadrar({ negocios, selecionado, centro, raioKm = 1 }: Props) {
  const mapa = useMap();
  useEffect(() => {
    if (!mapa) return;
    if (centro) {
      // o raio inteiro na tela: é a área que foi varrida
      const c = new google.maps.Circle({ center: centro, radius: raioKm * 1000 });
      mapa.fitBounds(c.getBounds()!, { top: 28, right: 16, bottom: 16, left: 16 }); // em cima fica o rótulo do raio
      return;
    }
    if (!negocios.length) return;
    const b = new google.maps.LatLngBounds();
    negocios.forEach((n) => b.extend({ lat: n.lat, lng: n.lng }));
    mapa.fitBounds(b, 40);
  }, [mapa, negocios, centro, raioKm]);
  useEffect(() => {
    const n = negocios.find((x) => x.id === selecionado);
    if (mapa && n) mapa.panTo({ lat: n.lat, lng: n.lng });
  }, [mapa, selecionado, negocios]);
  return null;
}

/** O Google desenha no mapa dele, fora do CSS: a cor é lida do token na hora. */
const corDoTexto = () => getComputedStyle(document.documentElement).getPropertyValue("--color-texto").trim();

/** O raio e os anéis de distância desenhados no mapa do Google. */
function Circulo({ centro, raioKm = 1 }: { centro?: Local | null; raioKm?: number }) {
  const mapa = useMap();
  useEffect(() => {
    if (!mapa || !centro) return;
    const cor = corDoTexto();
    const circulos = ANEIS.map(
      (p) =>
        new google.maps.Circle({
          map: mapa,
          center: centro,
          radius: raioKm * 1000 * p,
          strokeColor: cor,
          strokeOpacity: p === 1 ? 0.85 : 0.35,
          strokeWeight: p === 1 ? 2 : 1,
          fillColor: cor,
          fillOpacity: p === 1 ? 0.06 : 0,
          clickable: false,
        }),
    );
    return () => circulos.forEach((c) => c.setMap(null));
  }, [mapa, centro, raioKm]);
  return null;
}

/** Ruas inventadas, só para o esboço não ficar vazio. Quem tem a chave vê o mapa de verdade. */
function Ruas() {
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <path d="M0 0h230l-40 90-90 40-100 10zM620 600l30-120 80-50 70-20v190zM330 250l70-22 34 60-62 36zM90 420l84-26 30 70-74 40z" className="fill-mapa-parque" />
      <path d="M800 0v210l-60-20-34-80 20-110z" className="fill-mapa-agua" />
      <g fill="none" className="stroke-mapa-rua" strokeWidth="3">
        <path d="M0 210l800-70M0 330l800-84M0 470l800-96M0 570l800-80M120 0l70 600M260 0l60 600M410 0l50 600M540 0l60 600M680 60l50 540M190 130l210 120 190 20M60 390l250-70 150 130 200 40" />
      </g>
      <g fill="none" className="stroke-mapa-avenida" strokeWidth="6" strokeLinecap="round">
        <path d="M-10 270c170 10 250-60 400-40s230 120 420 70M340-10c-20 160 60 230 40 360s-60 160-50 260" />
      </g>
    </svg>
  );
}

const AVISO_ESBOCO = "Mapa ilustrativo: falta a chave do Google";

/** Sem chave de navegador: os pontos na tela do radar, para ver a distribuição. */
function Esboco({ negocios, selecionado, onSelecionar, varrendo, centro, raioKm = 1 }: Props) {
  if (!negocios.length || !centro)
    return (
      <div className="relative h-full bg-mapa">
        <Quadrado>
          <Aneis raioKm={raioKm} rotulos={[0.5, 1]} />
          {varrendo && <Varrendo />}
        </Quadrado>
      </div>
    );
  // cada sinal fica no lugar certo em relação ao raio; quem está fora dele encolhe os anéis
  const kmX = (n: Negocio) => (n.lng - centro.lng) * 111.32 * Math.cos((centro.lat * Math.PI) / 180);
  const kmY = (n: Negocio) => (n.lat - centro.lat) * 111.32;
  const escala = Math.max(raioKm, ...negocios.map((n) => Math.hypot(kmX(n), kmY(n))));
  return (
    <div className="relative h-full w-full overflow-hidden bg-mapa">
      <Ruas />
      <Quadrado>
        <div className="absolute" style={{ inset: `${50 - (raioKm / escala) * 50}%` }}>
          <Aneis raioKm={raioKm} />
          {varrendo && <Varrendo />}
        </div>
        {negocios.map((n, i) => (
          <button
            key={n.id}
            onClick={() => onSelecionar(n.id)}
            aria-label={`${i + 1}. ${n.nome}, ${ROTULO_COR[corDe(n)].toLowerCase()}`}
            className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${n.id === selecionado ? "z-10" : ""}`}
            style={{ left: `${50 + (kmX(n) / escala) * 50}%`, top: `${50 - (kmY(n) / escala) * 50}%` }}
          >
            <Pino n={n} i={i} ativo={n.id === selecionado} />
          </button>
        ))}
      </Quadrado>
      <p className="absolute bottom-1 right-2 rounded-dentro bg-mapa px-1.5 text-miudo text-suave">{AVISO_ESBOCO}</p>
    </div>
  );
}

export default function Mapa(props: Props) {
  if (!chave) return <Esboco {...props} />;
  const { negocios, selecionado, onSelecionar, varrendo } = props;
  return (
    <div className="relative h-full w-full">
      <APIProvider apiKey={chave} language="pt-BR" region="BR">
        <Map
          mapId="DEMO_MAP_ID"
          colorScheme="DARK"
          defaultCenter={{ lat: -15.78, lng: -47.93 }}
          defaultZoom={4}
          disableDefaultUI
          zoomControl
          gestureHandling="greedy"
          className="h-full w-full"
        >
          <Enquadrar {...props} />
          <Circulo centro={props.centro} raioKm={props.raioKm} />
          {props.centro && (
            <AdvancedMarker
              position={{ lat: quadradoEmVolta(props.centro, props.raioKm ?? 1).high.latitude, lng: props.centro.lng }}
              className="pointer-events-none translate-y-1/2 rounded-dentro bg-mapa px-1.5 font-display text-miudo font-semibold text-texto"
            >
              {textoDistancia(props.raioKm ?? 1)}
            </AdvancedMarker>
          )}
          {negocios.map((n, i) => (
            <AdvancedMarker
              key={n.id}
              position={{ lat: n.lat, lng: n.lng }}
              onClick={() => onSelecionar(n.id)}
              zIndex={n.id === selecionado ? 100 : i}
            >
              <Pino n={n} i={i} ativo={n.id === selecionado} />
            </AdvancedMarker>
          ))}
        </Map>
      </APIProvider>
      {varrendo && (
        <div className="pointer-events-none">
          <Quadrado>
            <Varrendo />
          </Quadrado>
        </div>
      )}
    </div>
  );
}

type Area = { id: string; centro: Local; raioKm: number; rotulo: string };

/** Os círculos de tudo o que já foi varrido, enquadrados juntos. */
function Areas({ areas, ativa }: { areas: Area[]; ativa: string | null }) {
  const mapa = useMap();
  useEffect(() => {
    if (!mapa || !areas.length) return;
    const b = new google.maps.LatLngBounds();
    const cor = corDoTexto();
    const circulos = areas.map((a) => {
      const c = new google.maps.Circle({
        map: mapa,
        center: a.centro,
        radius: a.raioKm * 1000,
        strokeColor: cor,
        strokeOpacity: a.id === ativa ? 1 : 0.55,
        strokeWeight: a.id === ativa ? 3 : 1.2,
        fillColor: cor,
        fillOpacity: a.id === ativa ? 0.18 : 0.06,
        clickable: false,
      });
      b.union(c.getBounds()!);
      return c;
    });
    mapa.fitBounds(b, 24);
    return () => circulos.forEach((c) => c.setMap(null));
  }, [mapa, areas, ativa]);
  return null;
}

/** Sem chave: os círculos desenhados na tela do radar, na posição certa entre si. */
function EsbocoAreas({ areas, ativa }: { areas: Area[]; ativa: string | null }) {
  const lat0 = areas.reduce((t, a) => t + a.centro.lat, 0) / areas.length;
  const kmX = (lng: number) => lng * 111.32 * Math.cos((lat0 * Math.PI) / 180);
  const kmY = (lat: number) => lat * 111.32;
  const xs = areas.flatMap((a) => [kmX(a.centro.lng) - a.raioKm, kmX(a.centro.lng) + a.raioKm]);
  const ys = areas.flatMap((a) => [kmY(a.centro.lat) - a.raioKm, kmY(a.centro.lat) + a.raioKm]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const lado = Math.max(x1 - x0, y1 - y0) * 1.12;
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
  const pct = (km: number) => (km / lado) * 100;
  return (
    <div className="relative h-full w-full bg-mapa">
      <Ruas />
      <Quadrado>
        {areas.map((a) => {
          const on = a.id === ativa;
          return (
            <span
              key={a.id}
              title={a.rotulo}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${
                on ? "z-10 border-[3px] border-texto bg-texto/20" : "border-2 border-texto/60 bg-texto/[0.06]"
              }`}
              style={{
                left: `${50 + pct(kmX(a.centro.lng) - cx)}%`,
                top: `${50 - pct(kmY(a.centro.lat) - cy)}%`,
                width: `${pct(a.raioKm * 2)}%`,
                height: `${pct(a.raioKm * 2)}%`,
              }}
            />
          );
        })}
      </Quadrado>
      <p className="absolute bottom-1 right-2 rounded-dentro bg-mapa px-1.5 text-miudo text-suave">{AVISO_ESBOCO}</p>
    </div>
  );
}

export function MapaVarridos({ areas, ativa }: { areas: Area[]; ativa: string | null }) {
  if (!areas.length)
    return (
      <div className="grid h-full place-items-center bg-mapa p-6">
        <p className="max-w-[18rem] text-center text-corpo text-suave">Cada bairro que você varrer vira um círculo aqui.</p>
      </div>
    );
  if (!chave) return <EsbocoAreas areas={areas} ativa={ativa} />;
  return (
    <div className="relative h-full w-full">
      <APIProvider apiKey={chave} language="pt-BR" region="BR">
        <Map
          mapId="DEMO_MAP_ID"
          colorScheme="DARK"
          defaultCenter={areas[0].centro}
          defaultZoom={13}
          disableDefaultUI
          zoomControl
          gestureHandling="greedy"
          className="h-full w-full"
        >
          <Areas areas={areas} ativa={ativa} />
        </Map>
      </APIProvider>
    </div>
  );
}
