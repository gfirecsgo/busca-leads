export type Nicho = { nome: string; plural: string; grupo: string };

export const NICHOS: Nicho[] = [
  { nome: "Dentista", plural: "consultórios odontológicos", grupo: "Saúde" },
  { nome: "Clínica de estética", plural: "clínicas de estética", grupo: "Saúde" },
  { nome: "Nutricionista", plural: "nutricionistas", grupo: "Saúde" },
  { nome: "Psicólogo", plural: "psicólogos", grupo: "Saúde" },
  { nome: "Fisioterapia", plural: "clínicas de fisioterapia", grupo: "Saúde" },
  { nome: "Pilates", plural: "estúdios de pilates", grupo: "Saúde" },
  { nome: "Personal trainer", plural: "personal trainers", grupo: "Saúde" },
  { nome: "Clínica veterinária", plural: "clínicas veterinárias", grupo: "Saúde" },
  { nome: "Barbearia", plural: "barbearias", grupo: "Beleza" },
  { nome: "Salão de beleza", plural: "salões de beleza", grupo: "Beleza" },
  { nome: "Manicure", plural: "manicures e esmalterias", grupo: "Beleza" },
  { nome: "Estúdio de tatuagem", plural: "estúdios de tatuagem", grupo: "Beleza" },
  { nome: "Estética automotiva", plural: "estéticas automotivas", grupo: "Automotivo" },
  { nome: "Oficina mecânica", plural: "oficinas", grupo: "Automotivo" },
  { nome: "Lava-car", plural: "lava-cars", grupo: "Automotivo" },
  { nome: "Confeitaria", plural: "confeitarias", grupo: "Comida" },
  { nome: "Hamburgueria", plural: "hamburguerias", grupo: "Comida" },
  { nome: "Pizzaria", plural: "pizzarias", grupo: "Comida" },
  { nome: "Restaurante", plural: "restaurantes", grupo: "Comida" },
  { nome: "Padaria", plural: "padarias", grupo: "Comida" },
  { nome: "Advogado", plural: "escritórios de advocacia", grupo: "Serviços" },
  { nome: "Contabilidade", plural: "escritórios de contabilidade", grupo: "Serviços" },
  { nome: "Pet shop", plural: "pet shops", grupo: "Serviços" },
  { nome: "Arquiteto", plural: "escritórios de arquitetura", grupo: "Serviços" },
  { nome: "Imobiliária", plural: "imobiliárias", grupo: "Serviços" },
  { nome: "Fotógrafo", plural: "fotógrafos", grupo: "Serviços" },
  { nome: "Escola de idiomas", plural: "escolas de idiomas", grupo: "Educação" },
  { nome: "Autoescola", plural: "autoescolas", grupo: "Educação" },
];

export const pluralDe = (nome: string) =>
  NICHOS.find((n) => n.nome.toLowerCase() === nome.toLowerCase())?.plural ??
  nome.toLowerCase();
