"use client";
import { APIProvider, AdvancedMarker, Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";
import type { Negocio } from "@/lib/tipos";
import { semSiteProprio } from "@/lib/classificar";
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

/** Cada negócio é um sinal na tela: quem não tem site próprio brilha. */
function Pino({ n, i, ativo }: { n: Negocio; i: number; ativo: boolean }) {
  const quente = semSiteProprio(n.situacao);
  return (
    <span className="relative grid place-items-center">
      {quente && ativo && (
        <span className="absolute size-7 rounded-full bg-fosforo/40 motion-safe:animate-ping" aria-hidden />
      )}
      <span
        className={`relative grid size-7 place-items-center rounded-full font-display text-[12px] font-semibold transition-transform ${
          quente
            ? "bg-fosforo text-fundo shadow-[0_0_14px_#39ff88aa]"
            : "bg-painel-claro text-texto/80 ring-1 ring-linha"
        } ${ativo ? "scale-125 ring-2 ring-texto" : ""}`}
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
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-fosforo/15"
            style={{ width: `${t}%`, height: `${t}%` }}
          />
        ))}
        <span className="absolute left-0 right-0 top-1/2 h-px bg-fosforo/10" />
        <span className="absolute bottom-0 left-1/2 top-0 w-px bg-fosforo/10" />
        {varrendo && (
          <span className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#39ff8855,transparent_22%,transparent)] motion-safe:animate-[spin_2.4s_linear_infinite] motion-reduce:opacity-40" />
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
      mapa.fitBounds(c.getBounds()!, 16);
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
      strokeColor: "#39ff88",
      strokeOpacity: 0.7,
      strokeWeight: 1.5,
      fillColor: "#39ff88",
      fillOpacity: 0.05,
      clickable: false,
    });
    return () => c.setMap(null);
  }, [mapa, centro, raioKm]);
  return null;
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
      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full focus-visible:outline-2 focus-visible:outline-fosforo"
      style={pos(n)}
    >
      <Pino n={n} i={i} ativo={n.id === selecionado} />
    </button>
  ));
  return (
    <div
      className="relative h-full w-full bg-[radial-gradient(circle_at_center,#0f2a1e,#06110d_70%)]"
      style={{ containerType: "size" }}
    >
      <Tela varrendo={varrendo} />
      {centro ? (
        // quadrado no meio da tela, para o círculo do raio ficar redondo
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ width: "min(94cqw, 94cqh)", height: "min(94cqw, 94cqh)" }}
        >
          <span
            className="absolute rounded-full border border-fosforo/60 bg-fosforo/[0.04] shadow-[0_0_24px_-6px_#39ff88]"
            style={{ inset: `${50 - (raioKm / escala) * 42}%` }}
            aria-hidden
          />
          <span className="absolute left-1/2 -translate-x-1/2 rounded bg-fundo/80 px-1.5 text-[11px] text-fosforo" style={{ top: `${50 - (raioKm / escala) * 42 - 4}%` }}>
            {rotuloRaio(raioKm)}
          </span>
          {sinais}
        </div>
      ) : (
        sinais
      )}
      <p className="absolute bottom-2.5 right-3 text-[11px] text-texto/45">Mapa ilustrativo: falta a chave do Google</p>
    </div>
  );
}

function Vazio({ varrendo }: { varrendo?: boolean }) {
  return (
    <div className="relative grid h-full place-items-center bg-[radial-gradient(circle_at_center,#0f2a1e,#06110d_70%)]">
      <Tela varrendo={varrendo} />
      <p className="relative max-w-[16rem] text-center text-sm text-texto/55">
        {varrendo ? "Varrendo o bairro…" : "Os negócios aparecem aqui como sinais. Os que brilham não têm site próprio."}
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
