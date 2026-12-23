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

function useCopiar() {
  const [copiado, setCopiado] = useState<string | null>(null);
  const copiar = (t: string) => {
    navigator.clipboard.writeText(t);
    setCopiado(t);
    setTimeout(() => setCopiado(null), 1500);
  };
  return { copiado, copiar };
}

/** O telefone sozinho, na linha do negócio. */
export function Telefone({ n }: { n: Negocio }) {
  const { copiado, copiar } = useCopiar();
  if (!n.telefone) return null;
  return (
    <Contato onClick={() => copiar(n.telefone!)} titulo="Copiar telefone">
      {copiado === n.telefone ? "Telefone copiado" : n.telefone}
    </Contato>
  );
}

/** Todos os contatos achados. `semTelefone`: quando o telefone já está à vista na linha. */
export default function ContatosLinha({ n, semTelefone = false }: { n: Negocio; semTelefone?: boolean }) {
  const { copiado, copiar } = useCopiar();
  const c = n.contatos;
  const buscaInsta = `https://www.google.com/search?q=${encodeURIComponent(`site:instagram.com "${n.nome}"`)}`;

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-corpo" onClick={(e) => e.stopPropagation()}>
      {n.telefone && !semTelefone && (
        <Contato onClick={() => copiar(n.telefone!)} titulo="Copiar telefone">
          {copiado === n.telefone ? "Copiado" : n.telefone}
        </Contato>
      )}
      {c?.whatsapps
        .filter((w) => w !== n.whatsapp)
        .map((w) => (
          <Contato key={w} href={`https://wa.me/${w}`} titulo="WhatsApp achado no site">
            WhatsApp {formatar(w)}
          </Contato>
        ))}
      {c?.emails.map((e) => (
        <Contato key={e} onClick={() => copiar(e)} titulo="Copiar e-mail">
          {copiado === e ? "Copiado" : e}
        </Contato>
      ))}
      {c?.instagram && <Contato href={c.instagram}>Instagram {usuario(c.instagram)}</Contato>}
      {c?.facebook && <Contato href={c.facebook}>Facebook</Contato>}
      {c?.tiktok && <Contato href={c.tiktok}>TikTok {usuario(c.tiktok)}</Contato>}
      {c?.linkedin && <Contato href={c.linkedin}>LinkedIn</Contato>}
      {c?.youtube && <Contato href={c.youtube}>YouTube</Contato>}
      {!c?.instagram && c?.status !== "pendente" && (
        <Contato href={buscaInsta} titulo="Procurar o Instagram no Google">
          Procurar Instagram
        </Contato>
      )}
    </div>
  );
}

function Contato({
  children, href, onClick, titulo,
}: { children: React.ReactNode; href?: string; onClick?: () => void; titulo?: string }) {
  const cls = "ligacao max-w-full truncate py-1 text-left tabular-nums max-lg:py-2";
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" title={titulo} className={cls}>{children}</a>
  ) : (
    <button onClick={onClick} title={titulo} aria-live="polite" className={cls}>{children}</button>
  );
}
