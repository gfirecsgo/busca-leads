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
          <Chip key={w} href={`https://wa.me/${w}`} titulo="WhatsApp achado no site" cor="text-[#25d366]">
            WhatsApp {formatar(w)}
          </Chip>
        ))}
      {c?.emails.map((e) => (
        <Chip key={e} onClick={() => copiar(e)} titulo="Copiar e-mail">
          ✉ {copiado === e ? "copiado" : e}
        </Chip>
      ))}
      {c?.instagram && <Chip href={c.instagram} cor="text-[#e1306c]">Instagram {usuario(c.instagram)}</Chip>}
      {c?.facebook && <Chip href={c.facebook} cor="text-[#6ea2ff]">Facebook</Chip>}
      {c?.tiktok && <Chip href={c.tiktok}>TikTok {usuario(c.tiktok)}</Chip>}
      {c?.linkedin && <Chip href={c.linkedin} cor="text-[#5aa7e6]">LinkedIn</Chip>}
      {c?.youtube && <Chip href={c.youtube} cor="text-[#ff5a5a]">YouTube</Chip>}
      {c?.status === "pendente" && <span className="animate-pulse text-white/35">lendo o site…</span>}
      {c?.status === "falhou" && <span className="text-white/30">não deu para ler o site</span>}
      {!c?.instagram && c?.status !== "pendente" && (
        <Chip href={buscaInsta} titulo="Procurar o Instagram no Google">
          Procurar Instagram
        </Chip>
      )}
    </div>
  );
}

function Chip({
  children, href, onClick, titulo, cor = "text-white/70",
}: { children: React.ReactNode; href?: string; onClick?: () => void; titulo?: string; cor?: string }) {
  const cls = `max-w-full truncate rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 transition hover:bg-white/[0.08] ${cor}`;
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" title={titulo} className={cls}>{children}</a>
  ) : (
    <button onClick={onClick} title={titulo} className={cls}>{children}</button>
  );
}
