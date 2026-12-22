import type { Negocio } from "./tipos";
import { classificarSite, classificarTelefone } from "./classificar";

type Bruto = [string, string, number, number, string | null, string | null, number | null, number];

// Dados de exemplo, usados só enquanto não há chave do Google configurada.
const BRUTOS: Bruto[] = [
  ["Clínica Exemplo Patas & Cia", "Centro", -20.3155, -40.3128, "(27) 99812-3344", null, 4.8, 64],
  ["Consultório Exemplo Vida Animal", "Jardim da Penha", -20.2851, -40.2927, "(27) 3325-1100", "https://instagram.com/exemplo", 4.4, 12],
  ["Exemplo Vet 24h", "Praia do Canto", -20.2976, -40.2958, "(27) 3227-9090", "https://www.exemplovet.com.br", 4.6, 231],
  ["Pet Exemplo Saúde", "Bento Ferreira", -20.3089, -40.3046, "(27) 99654-7788", "https://linktr.ee/exemplo", 4.9, 38],
  ["Exemplo Clínica do Bairro", "Mata da Praia", -20.2795, -40.2969, null, null, 3.9, 7],
  ["Hospital Veterinário Exemplo", "Enseada do Suá", -20.3018, -40.2895, "(27) 3345-6600", "https://www.hospitalexemplo.com.br", 4.7, 412],
];

const CONTATOS: Record<number, Negocio["contatos"]> = {
  1: { emails: [], whatsapps: [], instagram: "https://instagram.com/exemplo", status: "ok" },
  2: {
    emails: ["contato@exemplovet.com.br"],
    whatsapps: ["5527998765432"],
    instagram: "https://instagram.com/exemplovet",
    facebook: "https://facebook.com/exemplovet",
    status: "ok",
    fraco: ["sem_celular", "antigo"],
    anoSite: 2017,
  },
  3: { emails: ["petexemplo@gmail.com"], whatsapps: ["5527996547788"], instagram: "https://instagram.com/petexemplo", status: "ok" },
  5: { emails: ["contato@hospitalexemplo.com.br"], whatsapps: ["5527999112233"], status: "ok", fraco: [] },
};

export function negociosDemo(): Negocio[] {
  return BRUTOS.map(([nome, bairro, lat, lng, tel, site, nota, av], i) => {
    const t = classificarTelefone(tel);
    return {
      id: `demo-${i}`,
      nome,
      endereco: `${bairro}, Vitória - ES`,
      bairro,
      lat,
      lng,
      telefone: tel,
      tipoTelefone: t.tipo,
      whatsapp: t.whatsapp,
      site,
      situacao: classificarSite(site),
      nota,
      avaliacoes: av,
      googleUrl: null,
      contatos: CONTATOS[i] ?? { emails: [], whatsapps: [], status: site ? "ok" : "sem_site" },
    };
  });
}
