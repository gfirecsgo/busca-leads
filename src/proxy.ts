import { NextResponse, type NextRequest } from "next/server";
import { podeUsarApi } from "@/lib/acesso";
import { comLogin } from "@/lib/dono";

/**
 * Com SO_PREVIA=1 (o endereço público), só as prévias de site (/p/) e os diagnósticos (/d/) abrem.
 * A busca, a lista e as rotas da API ficam fechadas: elas rodam só no seu computador.
 *
 * Com COM_LOGIN=1, o app inteiro abre, mas só para o dono: a tela pede o login e cada rota
 * da API confere o dono no servidor (src/lib/dono.ts). Se as duas estiverem ligadas, vale SO_PREVIA.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (process.env.SO_PREVIA === "1") {
    if (pathname.startsWith("/p/") || pathname.startsWith("/d/") || pathname === "/robots.txt" || pathname === "/icon.svg") return NextResponse.next();
    return new NextResponse("Nada por aqui.", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
  }
  if (comLogin()) {
    const r = NextResponse.next();
    r.headers.set("X-Robots-Tag", "noindex");
    return r;
  }
  if (/^\/api(\/|$)/i.test(pathname) && !podeUsarApi(req.headers, process.env.HOSTS_DA_API))
    return NextResponse.json({ erro: "Este endereço não pode usar a busca." }, { status: 403 });
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
