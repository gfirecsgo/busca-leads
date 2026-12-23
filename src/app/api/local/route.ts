import { soDono } from "@/lib/dono";
import { negociosDemo } from "@/lib/demo";
import { acharLocal, type Local } from "@/lib/local";

/**
 * Só acha o centro do bairro (OpenStreetMap, grátis). O app usa isso antes de
 * buscar no Google, para avisar quando a área já foi varrida.
 */
export const POST = soDono(async (req) => {
  const { regiao } = (await req.json()) as { regiao?: string };
  if (!regiao?.trim()) return Response.json({ erro: "Digite o bairro e a cidade." }, { status: 400 });

  if (!process.env.GOOGLE_MAPS_API_KEY) {
    const n = negociosDemo();
    const centro: Local = {
      lat: n.reduce((t, x) => t + x.lat, 0) / n.length,
      lng: n.reduce((t, x) => t + x.lng, 0) / n.length,
      nome: regiao.trim(),
    };
    return Response.json({ centro });
  }

  try {
    const centro = await acharLocal(regiao);
    if (!centro)
      return Response.json(
        { erro: "Não achei esse bairro. Escreva o bairro e a cidade, por exemplo: Canaã, Viana." },
        { status: 404 },
      );
    return Response.json({ centro });
  } catch {
    return Response.json({ erro: "Não consegui achar o bairro agora. Tente de novo em alguns segundos." }, { status: 502 });
  }
});
