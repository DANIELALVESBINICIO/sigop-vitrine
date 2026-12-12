begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

-- quem lança precisa do papel
insert into public.papeis_usuarios (user_id, papel)
values ('00000000-0000-0000-0000-000000000001', 'lanca');

set local role authenticated;
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000001"}';

select lives_ok($$ insert into public.movimentos (item, quantidade) values ('peca-teste', 10) $$,
  'entrada aceita');
select throws_ok($$ insert into public.movimentos (item, quantidade) values ('peca-teste', -11) $$,
  'P0001', 'saldo insuficiente', 'saida maior que o saldo');
select lives_ok($$ insert into public.movimentos (item, quantidade) values ('peca-teste', -10) $$,
  'saida igual ao saldo');
select throws_ok($$ insert into public.movimentos (item, quantidade, criado_por)
  values ('peca-teste', 1, '00000000-0000-0000-0000-000000000002') $$,
  '42501', null, 'nao lanca em nome de outro');
select throws_ok($$ insert into public.movimentos (item, quantidade, corrige_id, motivo)
  select 'outro-item', 1, id, 'teste' from public.movimentos limit 1 $$,
  'P0001', 'correcao invalida', 'correcao de outro item');
select throws_ok($$ delete from public.movimentos $$, '42501', null, 'nao apaga');

set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-000000000002"}';
select is_empty($$ select * from public.saldos $$, 'outro usuario nao ve o saldo');

select * from finish();
rollback;
