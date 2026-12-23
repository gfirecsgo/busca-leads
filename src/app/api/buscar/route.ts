import type { Negocio } from "@/lib/tipos";
import { soDono } from "@/lib/dono";
import { classificarSite, classificarTelefone } from "@/lib/classificar";
import { negociosDemo } from "@/lib/demo";
import { distanciaKm, quadradoEmVolta, raioValido } from "@/lib/geo";
import { acharLocal, type Local } from "@/lib/local";

const CAMPOS = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.addressComponents",
  "places.location",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.businessStatus",
].join(",");

type Componente = { longText?: string; types?: string[] };
type Lugar = {
  id: string;
  displayName?: { text: string };
  formattedAddress?: string;
  addressComponents?: Componente[];
  location?: { latitude: number; longitude: number };
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  businessStatus?: string;
};

function bairroDe(c: Componente[] = []) {
  const achar = (t: string) => c.find((x) => x.types?.includes(t))?.longText;
  return (
    achar("sublocality_level_1") ?? achar("sublocality") ?? achar("neighborhood") ?? achar("administrative_area_level_2") ?? ""
  );
}

export const POST = soDono(async (req) => {
  const corpo = (await req.json()) as { nicho?: string; regiao?: string; raioKm?: number };
  const { nicho, regiao } = corpo;
  const raioKm = raioValido(corpo.raioKm);
  if (!nicho?.trim() || !regiao?.trim()) {
    return Response.json({ erro: "Escolha um nicho e digite o bairro e a cidade." }, { status: 400 });
  }

  const chave = process.env.GOOGLE_MAPS_API_KEY;
  if (!chave) {
    const negocios = negociosDemo();
    const centro: Local = {
      lat: negocios.reduce((t, n) => t + n.lat, 0) / negocios.length,
      lng: negocios.reduce((t, n) => t + n.lng, 0) / negocios.length,
      nome: regiao.trim(),
    };
    return Response.json({ demo: true, negocios, centro, raioKm });
  }

  // O centro do bairro vem do OpenStreetMap, que é grátis. Se não achar o lugar,
  // para aqui, antes de gastar uma busca do Google.
  let centro: Local | null;
  try {
    centro = await acharLocal(regiao);
  } catch (e) {
    console.error("Nominatim", e);
    return Response.json(
      { erro: "Não consegui achar o bairro agora. Tente de novo em alguns segundos." },
      { status: 502 },
    );
  }
  if (!centro) {
    return Response.json(
      { erro: "Não achei esse bairro. Escreva o bairro e a cidade, por exemplo: Canaã, Viana." },
      { status: 404 },
    );
  }

  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": chave,
      "X-Goog-FieldMask": CAMPOS,
    },
    body: JSON.stringify({
      textQuery: nicho.trim(),
      // o Google só aceita um retângulo como limite; o círculo exato é aplicado abaixo
      locationRestriction: { rectangle: quadradoEmVolta(centro, raioKm) },
      languageCode: "pt-BR",
      regionCode: "BR",
      pageSize: 20,
    }),
  });

  if (!r.ok) {
    const detalhe = await r.text();
    console.error("Places API", r.status, detalhe);
    return Response.json(
      { erro: "O Google recusou a busca. Confira se a Places API (New) está ativada para a chave." },
      { status: 502 },
    );
  }

  const { places = [] } = (await r.json()) as { places?: Lugar[] };
  const negocios: Negocio[] = places
    .filter((p) => p.businessStatus !== "CLOSED_PERMANENTLY" && p.location)
    .filter((p) => distanciaKm(centro, { lat: p.location!.latitude, lng: p.location!.longitude }) <= raioKm)
    .map((p) => {
      const tel = p.nationalPhoneNumber ?? p.internationalPhoneNumber ?? null;
      const t = classificarTelefone(tel);
      return {
        id: p.id,
        nome: p.displayName?.text ?? "Sem nome",
        endereco: p.formattedAddress ?? "",
        bairro: bairroDe(p.addressComponents),
        lat: p.location!.latitude,
        lng: p.location!.longitude,
        telefone: tel,
        tipoTelefone: t.tipo,
        whatsapp: t.whatsapp,
        site: p.websiteUri ?? null,
        situacao: classificarSite(p.websiteUri),
        nota: p.rating ?? null,
        avaliacoes: p.userRatingCount ?? 0,
        googleUrl: p.googleMapsUri ?? null,
      };
    });

  return Response.json({ demo: false, negocios, centro, raioKm });
});
