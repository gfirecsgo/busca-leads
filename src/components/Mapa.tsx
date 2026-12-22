"use client";
import { APIProvider, AdvancedMarker, Map, useMap } from "@vis.gl/react-google-maps";
import { useEffect } from "react";
import type { Negocio } from "@/lib/tipos";
import { semSiteProprio } from "@/lib/classificar";

type Props = {
  negocios: Negocio[];
  selecionado: string | null;
  onSelecionar: (id: string) => void;
};

const chave = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY;

function Pino({ n, i, ativo }: { n: Negocio; i: number; ativo: boolean }) {
  const quente = semSiteProprio(n.situacao);
  return (
    <span
      className={`grid size-7 place-items-center rounded-full text-[12px] font-semibold shadow-lg transition-transform ${
        quente ? "bg-[#f2876f] text-[#1a0f0c]" : "bg-[#3a3a3f] text-white/80"
      } ${ativo ? "scale-125 ring-2 ring-white" : ""}`}
    >
      {i + 1}
    </span>
  );
}

function Enquadrar({ negocios, selecionado }: { negocios: Negocio[]; selecionado: string | null }) {
  const mapa = useMap();
  useEffect(() => {
    if (!mapa || !negocios.length) return;
    const b = new google.maps.LatLngBounds();
    negocios.forEach((n) => b.extend({ lat: n.lat, lng: n.lng }));
    mapa.fitBounds(b, 40);
  }, [mapa, negocios]);
  useEffect(() => {
    const n = negocios.find((x) => x.id === selecionado);
    if (mapa && n) mapa.panTo({ lat: n.lat, lng: n.lng });
  }, [mapa, selecionado, negocios]);
  return null;
}

/** Sem chave de navegador: um esboço dos pontos, para ver a distribuição. */
function Esboco({ negocios, selecionado, onSelecionar }: Props) {
  if (!negocios.length) return <Vazio />;
  const lats = negocios.map((n) => n.lat);
  const lngs = negocios.map((n) => n.lng);
  const [a, b, c, d] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const px = (v: number, lo: number, hi: number) => (hi === lo ? 50 : 10 + ((v - lo) / (hi - lo)) * 80);
  return (
    <div className="relative h-full w-full bg-[radial-gradient(#ffffff10_1px,transparent_1px)] [background-size:18px_18px]">
      {negocios.map((n, i) => (
        <button
          key={n.id}
          onClick={() => onSelecionar(n.id)}
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${px(n.lng, c, d)}%`, top: `${100 - px(n.lat, a, b)}%` }}
        >
          <Pino n={n} i={i} ativo={n.id === selecionado} />
        </button>
      ))}
      <p className="absolute bottom-2 left-3 text-[11px] text-white/35">Mapa ilustrativo: falta a chave do Google</p>
    </div>
  );
}

function Vazio() {
  return (
    <div className="grid h-full place-items-center bg-[radial-gradient(#ffffff10_1px,transparent_1px)] [background-size:18px_18px] text-sm text-white/35">
      Os negócios aparecem aqui
    </div>
  );
}

export default function Mapa(props: Props) {
  if (!chave) return <Esboco {...props} />;
  const { negocios, selecionado, onSelecionar } = props;
  return (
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
        <Enquadrar negocios={negocios} selecionado={selecionado} />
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
  );
}
