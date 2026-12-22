import type { Ponto } from "./geo";

export type Local = Ponto & { nome: string };

type Resultado = {
  lat: string;
  lon: string;
  name?: string;
  address?: Record<string, string>;
};

const cache = new Map<string, Local | null>();

/** Monta "Canaã, Viana - ES" a partir do endereço do OpenStreetMap. */
export function nomeDoLocal(r: Resultado) {
  const a = r.address ?? {};
  const bairro = a.suburb ?? a.neighbourhood ?? a.quarter ?? a.city_district ?? r.name;
  const cidade = a.city ?? a.town ?? a.municipality ?? a.village;
  const uf = a["ISO3166-2-lvl4"]?.replace(/^BR-/, "");
  const lugar = [bairro, cidade].filter((x, i, l) => x && l.indexOf(x) === i).join(", ");
  return uf ? `${lugar} - ${uf}` : lugar;
}

/**
 * Acha o centro do bairro pelo OpenStreetMap (Nominatim): é grátis e não gasta
 * a cota do Google. Guarda o resultado para não perguntar duas vezes.
 */
export async function acharLocal(texto: string): Promise<Local | null> {
  const chave = texto.trim().toLowerCase();
  if (cache.has(chave)) return cache.get(chave)!;
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    q: texto.trim(),
    format: "jsonv2",
    addressdetails: "1",
    limit: "1",
    countrycodes: "br",
    "accept-language": "pt-BR",
  }).toString();
  const r = await fetch(url, {
    headers: { "User-Agent": "RadarDeNegocios/1.0 (+https://github.com/gfirecsgo/radar-de-negocios)" },
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`Nominatim ${r.status}`);
  const [primeiro] = (await r.json()) as Resultado[];
  const local = primeiro ? { lat: Number(primeiro.lat), lng: Number(primeiro.lon), nome: nomeDoLocal(primeiro) } : null;
  cache.set(chave, local);
  return local;
}
