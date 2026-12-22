const DE_CASA = ["localhost", "127.0.0.1", "[::1]"];

const semPorta = (host: string) => host.replace(/:\d+$/, "").toLowerCase();

/**
 * Quem pode chamar as rotas da API: só a própria tela do app, aberta neste computador.
 * Sem isso, qualquer site aberto no mesmo navegador poderia usar o app por trás
 * e gastar a cota de buscas. `extras` libera outros endereços (variável HOSTS_DA_API).
 */
export function podeUsarApi(cabecalhos: Headers, extras = "") {
  const host = cabecalhos.get("host")?.toLowerCase();
  if (!host) return false;
  const liberados = [...DE_CASA, ...extras.split(",").map((h) => h.trim().toLowerCase()).filter(Boolean)];
  if (!liberados.includes(semPorta(host))) return false;

  const deOnde = cabecalhos.get("sec-fetch-site");
  if (deOnde && deOnde !== "same-origin" && deOnde !== "none") return false;

  const origem = cabecalhos.get("origin");
  if (!origem) return true;
  try {
    return new URL(origem).host === host;
  } catch {
    return false;
  }
}
