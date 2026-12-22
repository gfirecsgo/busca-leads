import type { Negocio } from "@/lib/tipos";
import { classificarSite, classificarTelefone } from "@/lib/classificar";
import { negociosDemo } from "@/lib/demo";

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

export async function POST(req: Request) {
  const { nicho, regiao } = (await req.json()) as { nicho?: string; regiao?: string };
  if (!nicho?.trim() || !regiao?.trim()) {
    return Response.json({ erro: "Escolha um nicho e digite o bairro ou a cidade." }, { status: 400 });
  }

  const chave = process.env.GOOGLE_MAPS_API_KEY;
  if (!chave) {
    return Response.json({ demo: true, negocios: negociosDemo() });
  }

  const r = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": chave,
      "X-Goog-FieldMask": CAMPOS,
    },
    body: JSON.stringify({
      textQuery: `${nicho.trim()} em ${regiao.trim()}`,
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

  return Response.json({ demo: false, negocios });
}
