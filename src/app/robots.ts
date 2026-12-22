import type { MetadataRoute } from "next";

// as prévias de site não devem aparecer em buscadores
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/p/", "/api/"] } };
}
