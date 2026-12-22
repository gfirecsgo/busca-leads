-- Lista na nuvem do Radar de Negócios (Supabase).
-- Rode no SQL Editor do seu projeto e troque o e-mail no fim pelo seu.

-- Quem pode usar a lista na nuvem. Ninguém lê esta tabela pela API.
create table public.donos (email text primary key);
alter table public.donos enable row level security;
revoke all on table public.donos from anon, authenticated;

create or replace function public.e_dono() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.donos where lower(email) = lower(auth.jwt() ->> 'email'));
$$;
revoke all on function public.e_dono() from public, anon;
grant execute on function public.e_dono() to authenticated;

-- Um contato da Minha lista por linha. "dados" é o Lead do app.
-- Nada é apagado: tirar da lista marca "removido", para o outro aparelho saber.
create table public.leads (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  dados jsonb not null,
  removido boolean not null default false,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.leads enable row level security;
revoke all on table public.leads from anon, authenticated;
grant select, insert, update on table public.leads to authenticated;

create policy "dono le os seus" on public.leads for select to authenticated
  using ((select auth.uid()) = user_id and (select public.e_dono()));
create policy "dono grava os seus" on public.leads for insert to authenticated
  with check ((select auth.uid()) = user_id and (select public.e_dono()));
create policy "dono muda os seus" on public.leads for update to authenticated
  using ((select auth.uid()) = user_id and (select public.e_dono()))
  with check ((select auth.uid()) = user_id and (select public.e_dono()));

-- Troque pelo e-mail com que você vai entrar no app.
insert into public.donos (email) values ('seu-email@exemplo.com');
