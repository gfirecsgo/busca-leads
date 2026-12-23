-- Preferências na nuvem do Radar de Negócios (Supabase): o seu WhatsApp, os textos das mensagens,
-- os bairros varridos e a contagem de mensagens do dia. Rode no SQL Editor depois do lista.sql.
-- Uma linha por assunto ("chave"). Só o dono lê e grava, como na tabela leads.
create table public.preferencias (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  chave text not null check (chave in ('mensagem', 'varreduras', 'envios')),
  dados jsonb not null,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, chave)
);
alter table public.preferencias enable row level security;
revoke all on table public.preferencias from anon, authenticated;
grant select, insert, update on table public.preferencias to authenticated;

create policy "dono le as suas" on public.preferencias for select to authenticated
  using ((select auth.uid()) = user_id and (select public.e_dono()));
create policy "dono grava as suas" on public.preferencias for insert to authenticated
  with check ((select auth.uid()) = user_id and (select public.e_dono()));
create policy "dono muda as suas" on public.preferencias for update to authenticated
  using ((select auth.uid()) = user_id and (select public.e_dono()))
  with check ((select auth.uid()) = user_id and (select public.e_dono()));
