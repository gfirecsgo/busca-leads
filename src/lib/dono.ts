/**
 * Quem pode usar as rotas da API quando o app está publicado (COM_LOGIN=1).
 * A conferência é feita aqui, no servidor, e quem responde é o banco: o Supabase valida o
 * login e diz se o e-mail está na tabela donos. Esconder a tela não basta, porque um
 * estranho poderia chamar a rota direto e gastar a cota do Google.
 */
export const comLogin = () => process.env.COM_LOGIN === "1";

const recusar = (erro: string, status: number) => Response.json({ erro }, { status, headers: { "Cache-Control": "no-store" } });

/** null quando pode seguir; senão, a resposta que recusa o pedido. Na dúvida, recusa. */
export async function recusaDeQuemNaoEDono(req: Request): Promise<Response | null> {
  if (!comLogin()) return null; // no computador, quem protege é o src/proxy.ts (só localhost)
  const token = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(req.headers.get("authorization") ?? "")?.[1];
  if (!token) return recusar("Entre com o seu e-mail para usar a busca.", 401);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chave) return recusar("O login não está configurado neste endereço.", 503);

  try {
    const r = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/e_dono`, {
      method: "POST",
      headers: { apikey: chave, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (r.status === 401) return recusar("O seu login venceu. Entre de novo.", 401);
    if (!r.ok) throw new Error(`Supabase ${r.status}`);
    return (await r.json()) === true ? null : recusar("Este e-mail não tem acesso ao Radar.", 403);
  } catch (e) {
    console.error("login", e);
    return recusar("Não consegui conferir o seu login agora. Tente de novo em alguns segundos.", 503);
  }
}

/** Envolve uma rota da API: só roda depois de conferir o dono. Toda rota em src/app/api usa isto. */
export const soDono = (rota: (req: Request) => Promise<Response>) => async (req: Request) =>
  (await recusaDeQuemNaoEDono(req)) ?? rota(req);
