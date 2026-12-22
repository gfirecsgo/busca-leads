export type Situacao =
  | "sem_site"
  | "so_instagram"
  | "so_facebook"
  | "so_whatsapp"
  | "provisorio"
  | "tem_site";

export type TipoTelefone = "celular" | "fixo" | "outro" | "nenhum";

/** Sinais de site fraco que o app vê ao abrir a página. */
export type MotivoFraco = "sem_celular" | "sem_https" | "antigo";

export type Contatos = {
  emails: string[];
  whatsapps: string[]; // só dígitos, com 55
  instagram?: string;
  facebook?: string;
  tiktok?: string;
  linkedin?: string;
  youtube?: string;
  status: "pendente" | "ok" | "falhou" | "sem_site";
  /** só quando o site abriu: o que ele tem de fraco (vazio = parece bom) */
  fraco?: MotivoFraco[];
  /** o ano mais novo do "©" no rodapé, quando aparece */
  anoSite?: number;
};

export type Negocio = {
  id: string;
  nome: string;
  endereco: string;
  bairro: string;
  lat: number;
  lng: number;
  telefone: string | null;
  tipoTelefone: TipoTelefone;
  whatsapp: string | null; // só dígitos, com 55
  site: string | null;
  situacao: Situacao;
  nota: number | null;
  avaliacoes: number;
  googleUrl: string | null;
  contatos?: Contatos;
};

export type StatusLead = "novo" | "enviado" | "respondeu" | "fechado" | "descartado" | "nao_contatar";

export type Lead = Negocio & {
  nicho: string;
  regiao: string;
  status: StatusLead;
  salvoEm: string;
  /** última mudança, para juntar a lista do navegador com a da nuvem */
  atualizadoEm?: string;
  /** quando a última mensagem (primeira ou retorno) foi aberta no WhatsApp */
  enviadoEm?: string;
  /** quantos retornos já foram mandados depois da primeira mensagem */
  retornos?: number;
  nota_interna?: string;
};
