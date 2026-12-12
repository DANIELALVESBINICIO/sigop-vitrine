begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into public.papeis_usuarios (user_id, papel) values
  ('00000000-0000-0000-0000-00000000000a', 'lanca'),
  ('00000000-0000-0000-0000-00000000000b', 'consulta');
insert into public.movimentos (item, quantidade, criado_por)
values ('peca', 5, '00000000-0000-0000-0000-00000000000b');

set local role authenticated;

-- sem nenhum papel
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000c"}';
select throws_ok($$ insert into public.movimentos (item, quantidade) values ('peca', 1) $$,
  '42501', null, 'sem papel nao lanca');

-- só consulta
set local request.jwt.claims to '{"sub":"00000000-0000-0000-0000-00000000000b"}';
select results_eq($$ select saldo from public.saldos where item = 'peca' $$, array[5::numeric],
  'consulta ve o proprio saldo');
select throws_ok($$ insert into public.movimentos (item, quantidade) values ('peca', 1) $$,
  '42501', null, 'consulta nao lanca');

-- ninguém se concede papel nem apaga papel alheio
select throws_ok($$ insert into public.papeis_usuarios values (auth.uid(), 'lanca') $$,
  '42501', null, 'nao se autoconcede papel');
select throws_ok($$ delete from public.papeis_usuarios $$,
  '42501', null, 'nao remove papel');
select results_eq($$ select count(*)::int from public.papeis_usuarios $$, array[1],
  'cada um ve so os proprios papeis');

-- visitante sem login
reset role;
set local role anon;
select throws_ok($$ select * from public.movimentos $$, '42501', null, 'anonimo nao ve nada');

select * from finish();
rollback;
