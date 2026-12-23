"use client";
import { APIProvider, AdvancedMarker, Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";
import type { Negocio } from "@/lib/tipos";
import { corDe, type Cor } from "@/lib/qualidade";
import type { Local } from "@/lib/local";
import { rotuloRaio } from "@/lib/geo";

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
  cinza: "bg-painel-claro text-texto/80 ring-1 ring-linha",
};

/** Cada negócio é um sinal na tela: verde não tem site, laranja tem site fraco, vermelho vazado tem site bom. */
function Pino({ n, i, ativo }: { n: Negocio; i: number; ativo: boolean }) {
  const cor = corDe(n);
  return (
    <span className="relative grid place-items-center">
      {cor === "verde" && ativo && (
        <span className="absolute size-7 rounded-full bg-verde/40 motion-safe:animate-ping" aria-hidden />
      )}
      <span
        className={`relative grid size-7 place-items-center rounded-full font-display text-[12px] font-semibold transition-transform ${PINO[cor]} ${
          ativo ? "scale-125 ring-2 ring-texto" : ""
        }`}
      >
        {i + 1}
      </span>
    </span>
  );
}

/** Anéis, mira e o feixe que gira enquanto a busca acontece. */
function Tela({ varrendo }: { varrendo?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute left-1/2 top-1/2 aspect-square w-[140%] -translate-x-1/2 -translate-y-1/2 sm:w-[118%]">
        {[100, 72, 44, 16].map((t) => (
          <span
            key={t}
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-texto/10"
            style={{ width: `${t}%`, height: `${t}%` }}
          />
        ))}
        <span className="absolute left-0 right-0 top-1/2 h-px bg-texto/10" />
        <span className="absolute bottom-0 left-1/2 top-0 w-px bg-texto/10" />
        {varrendo && (
          <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,color-mix(in_srgb,var(--color-texto)_30%,transparent),transparent_22%,transparent)] motion-safe:animate-[spin_2.4s_linear_infinite] motion-reduce:opacity-40" />
        )}
      </div>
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
      mapa.fitBounds(c.getBounds()!, { top: 52, right: 16, bottom: 16, left: 16 }); // em cima fica a legenda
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

/** O círculo do raio desenhado no mapa do Google. */
function Circulo({ centro, raioKm = 1 }: { centro?: Local | null; raioKm?: number }) {
  const mapa = useMap();
  useEffect(() => {
    if (!mapa || !centro) return;
    const c = new google.maps.Circle({
      map: mapa,
      center: centro,
      radius: raioKm * 1000,
      strokeColor: "#6fd6a5",
      strokeOpacity: 1,
      strokeWeight: 2,
      fillColor: "#6fd6a5",
      fillOpacity: 0.18,
      clickable: false,
    });
    return () => c.setMap(null);
  }, [mapa, centro, raioKm]);
  return null;
}

/** Ruas inventadas, só para o esboço não ficar vazio. Quem tem a chave vê o mapa de verdade. */
function Ruas() {
  return (
    <svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden>
      <path d="M0 0h230l-40 90-90 40-100 10zM620 600l30-120 80-50 70-20v190zM330 250l70-22 34 60-62 36zM90 420l84-26 30 70-74 40z" fill="#12402f" />
      <path d="M800 0v210l-60-20-34-80 20-110z" fill="#0c3a3c" />
      <g fill="none" stroke="#1d4a3a" strokeWidth="3">
        <path d="M0 210l800-70M0 330l800-84M0 470l800-96M0 570l800-80M120 0l70 600M260 0l60 600M410 0l50 600M540 0l60 600M680 60l50 540M190 130l210 120 190 20M60 390l250-70 150 130 200 40" />
      </g>
      <g fill="none" stroke="#2f6d57" strokeWidth="6" strokeLinecap="round">
        <path d="M-10 270c170 10 250-60 400-40s230 120 420 70M340-10c-20 160 60 230 40 360s-60 160-50 260" />
      </g>
    </svg>
  );
}

/** Sem chave de navegador: os pontos na tela do radar, para ver a distribuição. */
function Esboco({ negocios, selecionado, onSelecionar, varrendo, centro, raioKm = 1 }: Props) {
  if (!negocios.length) return <Vazio varrendo={varrendo} />;
  // com centro: cada sinal fica no lugar certo em relação ao raio (a borda do círculo é o raio)
  const escala = centro
    ? Math.max(raioKm, ...negocios.map((n) => Math.hypot((n.lat - centro.lat) * 111.32, (n.lng - centro.lng) * 111.32 * Math.cos((centro.lat * Math.PI) / 180))))
    : 1;
  const lats = negocios.map((n) => n.lat);
  const lngs = negocios.map((n) => n.lng);
  const [a, b, c, d] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const pos = (n: Negocio) => {
    if (!centro) {
      const px = (v: number, lo: number, hi: number) => (hi === lo ? 50 : 14 + ((v - lo) / (hi - lo)) * 72);
      return { left: `${px(n.lng, c, d)}%`, top: `${100 - px(n.lat, a, b)}%` };
    }
    const kx = ((n.lng - centro.lng) * 111.32 * Math.cos((centro.lat * Math.PI) / 180)) / escala;
    const ky = ((n.lat - centro.lat) * 111.32) / escala;
    return { left: `${50 + kx * 42}%`, top: `${50 - ky * 42}%` };
  };
  const sinais = negocios.map((n, i) => (
    <button
      key={n.id}
      onClick={() => onSelecionar(n.id)}
      aria-label={n.nome}
      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-acento"
      style={pos(n)}
    >
      <Pino n={n} i={i} ativo={n.id === selecionado} />
    </button>
  ));
  return (
    <div
      className="relative h-full w-full bg-mapa pt-11"
    >
      <Ruas />
      <div className="relative h-full w-full" style={{ containerType: "size" }}>
      <Tela varrendo={varrendo} />
      {centro ? (
        // quadrado no meio da tela, para o círculo do raio ficar redondo
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: "min(94cqw, 94cqh)", height: "min(94cqw, 94cqh)" }}
        >
          <span
            className="absolute rounded-full border-2 border-dashed border-acento/90 bg-acento/15"
            style={{ inset: `${50 - (raioKm / escala) * 42}%` }}
            aria-hidden
          />
          <span className="absolute left-1/2 -translate-x-1/2 rounded bg-fundo/80 px-1.5 text-xs text-texto" style={{ top: `${50 - (raioKm / escala) * 42 - 4}%` }}>
            {rotuloRaio(raioKm)}
          </span>
          {sinais}
        </div>
      ) : (
        sinais
      )}
      <p className="absolute bottom-2.5 right-3 text-[11px] text-texto/60">Mapa ilustrativo: falta a chave do Google</p>
      </div>
    </div>
  );
}

function Vazio({ varrendo }: { varrendo?: boolean }) {
  return (
    <div className="relative grid h-full place-items-center bg-mapa">
      <Tela varrendo={varrendo} />
      <p className="relative max-w-[16rem] text-center text-sm text-texto/55">
        {varrendo ? "Varrendo o bairro…" : "Os negócios aparecem aqui como sinais. Os verdes não têm site próprio."}
      </p>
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
      <Tela varrendo={varrendo} />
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
    const circulos = areas.map((a) => {
      const c = new google.maps.Circle({
        map: mapa,
        center: a.centro,
        radius: a.raioKm * 1000,
        strokeColor: a.id === ativa ? "#f5c65a" : "#6fd6a5",
        strokeOpacity: a.id === ativa ? 0.9 : 0.55,
        strokeWeight: a.id === ativa ? 2 : 1.2,
        fillColor: a.id === ativa ? "#f5c65a" : "#6fd6a5",
        fillOpacity: a.id === ativa ? 0.12 : 0.07,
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
    <div className="relative h-full w-full bg-mapa" style={{ containerType: "size" }}>
      <Tela />
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: "min(94cqw, 94cqh)", height: "min(94cqw, 94cqh)" }}
      >
        {areas.map((a) => {
          const on = a.id === ativa;
          return (
            <span
              key={a.id}
              title={a.rotulo}
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full border ${
                on ? "z-10 border-2 border-ambar bg-ambar/20" : "border-2 border-dashed border-acento/80 bg-acento/15"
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
      </div>
      <p className="absolute bottom-2.5 right-3 text-[11px] text-texto/45">Mapa ilustrativo: falta a chave do Google</p>
    </div>
  );
}

export function MapaVarridos({ areas, ativa }: { areas: Area[]; ativa: string | null }) {
  if (!areas.length)
    return (
      <div className="relative grid h-full place-items-center bg-mapa">
        <Tela />
        <p className="relative max-w-[16rem] text-center text-sm text-texto/55">Cada bairro que você varrer vira um círculo aqui.</p>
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
