import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const R = createRequire(import.meta.url)('../src/regras-ciclo.js');

const base = { piso: '01', local: 'Área 1', equipamento: 'Equipamento 1' };

test('primeiro cadastro abre o ciclo 1', () => {
  const h = R.novoHistorico();
  const r = R.cadastrar(h, { id: 'AND-A-001', ...base }, '2026-01-10T08:00:00Z');
  assert.equal(r.ciclo, 1);
  assert.equal(r.encerrouAnterior, false);
});

test('reutilizar o ID abre o ciclo 2 e encerra o 1 sem apagar nada', () => {
  const h = R.novoHistorico();
  R.cadastrar(h, { id: 'AND-A-001', ...base }, '2026-01-10T08:00:00Z');
  const r = R.cadastrar(h, { id: 'AND-A-001', ...base }, '2026-02-10T08:00:00Z');
  assert.equal(r.ciclo, 2);
  assert.equal(r.encerrouAnterior, true);
  const [c1, c2] = R.ciclosDoId(h, 'AND-A-001');
  assert.equal(c1.situacao, 'Desativado');
  assert.equal(c2.situacao, 'Ativo');
  assert.equal(h.eventos.length, 3); // aberto, encerrado automático, aberto
});

test('ciclo anterior já desativado não gera encerramento automático', () => {
  const h = R.novoHistorico();
  R.cadastrar(h, { id: 'AND-B-002', ...base }, '2026-01-10T08:00:00Z');
  R.atualizar(h, 'AND-B-002', { situacao: 'Desativado' }, '2026-01-20T08:00:00Z');
  const r = R.cadastrar(h, { id: 'AND-B-002', ...base }, '2026-02-01T08:00:00Z');
  assert.equal(r.encerrouAnterior, false);
});

test('eventos são imutáveis', () => {
  const h = R.novoHistorico();
  R.cadastrar(h, { id: 'AND-A-001', ...base }, '2026-01-10T08:00:00Z');
  const e = h.eventos[0];
  assert.throws(() => { 'use strict'; e.ciclo = 99; }, TypeError);
  assert.equal(h.eventos[0].ciclo, 1);
});

test('ID inválido é recusado', () => {
  const h = R.novoHistorico();
  assert.throws(() => R.cadastrar(h, { id: 'AND-Z-001', ...base }, 'x'), /ID inválido/);
  assert.throws(() => R.cadastrar(h, { id: 'andaime 1', ...base }, 'x'), /ID inválido/);
});

test('atualização vale para o ciclo mais recente e calcula o fim da montagem', () => {
  const h = R.novoHistorico();
  R.cadastrar(h, { id: 'AND-C-003', ...base }, '2026-03-01T08:00:00Z');
  R.atualizar(h, 'AND-C-003', { concluirMontagem: true }, '2026-03-01T14:30:00Z');
  const c = R.cicloAtual(h, 'AND-C-003');
  assert.equal(R.duracao(c).k, 'ok');
  assert.equal(R.formatarHoras(R.duracao(c).h), '6 h 30 min');
});

test('duração com datas invertidas ou iguais é marcada, não corrigida', () => {
  assert.equal(R.duracao({ inicio: '2026-03-02T10:00:00Z', fim: '2026-03-01T10:00:00Z' }).k, 'invertida');
  assert.equal(R.duracao({ inicio: '2026-03-01T10:00:00Z', fim: '2026-03-01T10:00:00Z' }).k, 'zero');
  assert.equal(R.duracao({ inicio: '2026-03-01T10:00:00Z' }).k, 'sem');
});

test('fotos: nome padronizado, ligadas ao ciclo, no máximo 3 por envio', () => {
  const h = R.novoHistorico();
  R.cadastrar(h, { id: 'AND-A-010', ...base }, '2026-03-01T08:00:00Z');
  R.cadastrar(h, { id: 'AND-A-010', ...base }, '2026-04-01T08:00:00Z');
  const r = R.ligarFotos(h, 'AND-A-010', 5, new Date(2026, 3, 2, 9, 5, 7));
  assert.equal(r.ciclo, 2);
  assert.deepEqual(r.nomes, [
    'AND-A-010_CICLO_02_20260402_090507_01.jpg',
    'AND-A-010_CICLO_02_20260402_090507_02.jpg',
    'AND-A-010_CICLO_02_20260402_090507_03.jpg',
  ]);
  assert.equal(R.ciclosDoId(h, 'AND-A-010')[0].fotos.length, 0); // ciclo 1 intacto
  assert.throws(() => R.ligarFotos(h, 'AND-A-010', 0, new Date()), /ao menos uma/);
});

test('mediana', () => {
  assert.equal(R.mediana([]), null);
  assert.equal(R.mediana([3, 1, 2]), 2);
  assert.equal(R.mediana([4, 1, 2, 3]), 2.5);
});
