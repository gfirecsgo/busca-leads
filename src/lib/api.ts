import { nuvem } from "./nuvem";

/** Chama uma rota do app levando o seu login, que o servidor confere quando o app está publicado. */
export async function chamarApi(rota: "/api/local" | "/api/buscar" | "/api/enriquecer", corpo: unknown) {
  const token = nuvem ? (await nuvem.auth.getSession()).data.session?.access_token : undefined;
  return fetch(rota, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: JSON.stringify(corpo),
  });
}
