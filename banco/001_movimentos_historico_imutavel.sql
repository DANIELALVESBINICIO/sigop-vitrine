-- Histórico só de inclusão. Correção = novo movimento, com motivo.
-- Neste exemplo cada pessoa tem o próprio estoque; estoque compartilhado depende de papéis.
create table public.movimentos (
  id          bigint generated always as identity primary key,
  item        text not null check (btrim(item) <> ''),
  quantidade  numeric not null check (quantidade <> 0 and quantidade <> 'NaN'),
  corrige_id  bigint references public.movimentos (id),
  motivo      text,
  criado_por  uuid not null default auth.uid(),
  criado_em   timestamptz not null default now(),
  check (corrige_id is null or coalesce(btrim(motivo), '') <> '')
);

create index movimentos_saldo_idx on public.movimentos (criado_por, item);
create index movimentos_corrige_idx on public.movimentos (corrige_id);

alter table public.movimentos enable row level security;
revoke all on public.movimentos from anon, authenticated;
grant select on public.movimentos to authenticated;
-- criado_por e criado_em não podem ser escolhidos por quem lança
grant insert (item, quantidade, corrige_id, motivo) on public.movimentos to authenticated;

create policy movimentos_ler on public.movimentos
  for select to authenticated using ((select auth.uid()) = criado_por);
create policy movimentos_incluir on public.movimentos
  for insert to authenticated with check ((select auth.uid()) = criado_por);

create function public.bloquear_alteracao() returns trigger
language plpgsql set search_path = '' as $$
begin
  raise exception 'historico: % nao e permitido', tg_op;
end $$;

create trigger movimentos_sem_alteracao
  before update or delete or truncate on public.movimentos
  for each statement execute function public.bloquear_alteracao();

-- Regra de negócio: o saldo não fica negativo
create function public.conferir_movimento() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- um lançamento por vez para a mesma pessoa e item
  perform pg_advisory_xact_lock(hashtextextended(new.criado_por::text || new.item, 0));

  if new.corrige_id is not null and not exists (
    select 1 from public.movimentos m
    where m.id = new.corrige_id and m.item = new.item and m.criado_por = new.criado_por
  ) then
    raise exception 'correcao invalida';
  end if;

  if new.quantidade + coalesce((
    select sum(m.quantidade) from public.movimentos m
    where m.criado_por = new.criado_por and m.item = new.item
  ), 0) < 0 then
    raise exception 'saldo insuficiente';
  end if;
  return new;
end $$;

create trigger movimentos_conferir
  before insert on public.movimentos
  for each row execute function public.conferir_movimento();

create view public.saldos with (security_invoker = true) as
  select item, sum(quantidade) as saldo
  from public.movimentos
  group by item;

revoke all on public.saldos from anon, authenticated;
grant select on public.saldos to authenticated;
