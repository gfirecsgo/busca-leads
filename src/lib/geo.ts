export type Ponto = { lat: number; lng: number };

export const RAIOS_KM = [0.5, 1, 2, 5] as const;
export const RAIO_PADRAO_KM = 1;

const R_TERRA_KM = 6371;
const rad = (g: number) => (g * Math.PI) / 180;

/** Distância em linha reta entre dois pontos, em km (fórmula de haversine). */
export function distanciaKm(a: Ponto, b: Ponto) {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R_TERRA_KM * Math.asin(Math.sqrt(h));
}

/** Quadrado que contém o círculo: é o formato que a busca de texto do Google aceita como limite. */
export function quadradoEmVolta(c: Ponto, raioKm: number) {
  const dLat = raioKm / 111.32;
  const dLng = raioKm / (111.32 * Math.cos(rad(c.lat)));
  return {
    low: { latitude: c.lat - dLat, longitude: c.lng - dLng },
    high: { latitude: c.lat + dLat, longitude: c.lng + dLng },
  };
}

/** Aceita só raios da lista; qualquer outra coisa vira o padrão. */
export function raioValido(v: unknown) {
  return RAIOS_KM.includes(v as (typeof RAIOS_KM)[number]) ? (v as number) : RAIO_PADRAO_KM;
}

export const rotuloRaio = (km: number) => (km < 1 ? `${km * 1000} m` : `${km} km`);

/** Distância para ler na tela: "320 m", "1,2 km". */
export const textoDistancia = (km: number) => {
  const metros = Math.round(km * 100) * 10;
  return metros < 1000 ? `${metros} m` : `${km.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
};
