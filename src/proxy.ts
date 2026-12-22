import { NextResponse, type NextRequest } from "next/server";

/**
 * Com SO_PREVIA=1 (o endereço público), só as prévias de site abrem.
 * A busca, a lista e as rotas da API ficam fechadas: elas rodam só no seu computador.
 */
export function proxy(req: NextRequest) {
  if (process.env.SO_PREVIA !== "1") return NextResponse.next();
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/p/") || pathname === "/robots.txt" || pathname === "/icon.svg") return NextResponse.next();
  return new NextResponse("Nada por aqui.", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
