"use client";
import { useState } from "react";
import type { Negocio } from "@/lib/tipos";

/** O WhatsApp achado no site vale mais que o telefone do Google (que pode ser fixo). */
export function melhorWhats(n: Negocio) {
  return n.contatos?.whatsapps[0] ?? n.whatsapp;
}

const formatar = (d: string) => {
  const s = d.replace(/^55/, "");
  return s.length === 11 ? `(${s.slice(0, 2)}) ${s.slice(2, 7)}-${s.slice(7)}` : `(${s.slice(0, 2)}) ${s.slice(2, 6)}-${s.slice(6)}`;
};

const usuario = (url: string) => {
  const m = url.match(/\.com\/(@?[A-Za-z0-9_.\-]+)/);
  return m ? (m[1].startsWith("@") ? m[1] : "@" + m[1]) : url;
};

export default function ContatosLinha({ n }: { n: Negocio }) {
  const [copiado, setCopiado] = useState<string | null>(null);
  const c = n.contatos;
  const copiar = (t: string) => {
    navigator.clipboard.writeText(t);
    setCopiado(t);
    setTimeout(() => setCopiado(null), 1500);
  };
  const buscaInsta = `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com "${n.nome}"`)}`;

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[12px]" onClick={(e) => e.stopPropagation()}>
      {n.telefone && (
        <Chip onClick={() => copiar(n.telefone!)} titulo="Copiar telefone">
          ☎ {copiado === n.telefone ? "copiado" : n.telefone}
        </Chip>
      )}
      {c?.whatsapps
        .filter((w) => w !== n.whatsapp)
        .map((w) => (
          <Chip key={w} href={`https://wa.me/${w}`} titulo="WhatsApp achado no site" cor="text-[#4ade80]">
            WhatsApp {formatar(w)}
          </Chip>
        ))}
      {c?.emails.map((e) => (
        <Chip key={e} onClick={() => copiar(e)} titulo="Copiar e-mail">
          ✉ {copiado === e ? "copiado" : e}
        </Chip>
      ))}
      {c?.instagram && <Chip href={c.instagram} cor="text-[#f472b6]">Instagram {usuario(c.instagram)}</Chip>}
      {c?.facebook && <Chip href={c.facebook} cor="text-[#7aa7ff]">Facebook</Chip>}
      {c?.tiktok && <Chip href={c.tiktok}>TikTok {usuario(c.tiktok)}</Chip>}
      {c?.linkedin && <Chip href={c.linkedin} cor="text-[#6fb3ff]">LinkedIn</Chip>}
      {c?.youtube && <Chip href={c.youtube} cor="text-[#ff7b7b]">YouTube</Chip>}
      {c?.status === "pendente" && <span className="animate-pulse text-texto/45">lendo o site…</span>}
      {c?.status === "falhou" && <span className="text-texto/45">não deu para ler o site</span>}
      {!c?.instagram && c?.status !== "pendente" && (
        <Chip href={buscaInsta} titulo="Procurar o Instagram no Google">
          Procurar Instagram
        </Chip>
      )}
    </div>
  );
}

function Chip({
  children, href, onClick, titulo, cor = "text-texto/70",
}: { children: React.ReactNode; href?: string; onClick?: () => void; titulo?: string; cor?: string }) {
  const cls = `max-w-full truncate rounded-full border border-linha bg-painel px-2.5 py-1 transition hover:bg-painel-claro ${cor}`;
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" title={titulo} className={cls}>{children}</a>
  ) : (
    <button onClick={onClick} title={titulo} className={cls}>{children}</button>
  );
}
