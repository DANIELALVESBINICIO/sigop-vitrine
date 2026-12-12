-- Papéis: quem lança e quem só consulta.
-- Quem administra concede o papel por SQL (ou pela chave secreta, no servidor). Ninguém se autoconcede.
create schema if not exists private;  -- fora da API: o Supabase só expõe o schema public

create table public.papeis_usuarios (
  user_id uuid not null,
  papel   text not null check (papel in ('lanca', 'consulta')),
  primary key (user_id, papel)
);

alter table public.papeis_usuarios enable row level security;
revoke all on public.papeis_usuarios from anon, authenticated;
grant select on public.papeis_usuarios to authenticated;
create policy papeis_ver_os_proprios on public.papeis_usuarios
  for select to authenticated using ((select auth.uid()) = user_id);

-- SECURITY DEFINER de propósito: precisa ler a tabela de papéis. Fica fora do schema exposto,
-- tem search_path fixo e só devolve verdadeiro ou falso sobre o próprio usuário.
create function private.tem_papel(p text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.papeis_usuarios
    where user_id = (select auth.uid()) and papel = p
  );
$$;
revoke all on function private.tem_papel(text) from public;
grant usage on schema private to authenticated;
grant execute on function private.tem_papel(text) to authenticated;

-- Movimentos: ver exige consulta ou lança; incluir exige lança.
drop policy movimentos_ler on public.movimentos;
drop policy movimentos_incluir on public.movimentos;

create policy movimentos_ler on public.movimentos
  for select to authenticated
  using (
    (select auth.uid()) = criado_por
    and (private.tem_papel('consulta') or private.tem_papel('lanca'))
  );

create policy movimentos_incluir on public.movimentos
  for insert to authenticated
  with check (
    (select auth.uid()) = criado_por
    and private.tem_papel('lanca')
  );
