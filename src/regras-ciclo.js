/* Regras de ciclo do SIGOP: funções puras, sem tela e sem banco.
 *
 * Ideia central: o histórico só cresce. Nada é editado nem apagado; cada mudança é um
 * evento novo, e o estado atual de um andaime/ciclo é calculado a partir dos eventos.
 * (É a mesma ideia da tabela `movimentos` da versão 2, em banco/001_...sql.)
 *
 * Regras:
 *  1. Um ID de andaime pode ser reutilizado. Cada reutilização abre um CICLO novo (1, 2, 3...).
 *  2. Ao abrir um ciclo novo, o ciclo anterior ainda ativo é encerrado automaticamente.
 *  3. A duração real da montagem vem de início e fim; datas inválidas são marcadas, não "consertadas".
 *  4. Fotos são ligadas ao ID e ao ciclo, no máximo 3 por envio, com nome padronizado.
 */
(function (raiz, fabrica) {
  if (typeof module === 'object' && module.exports) module.exports = fabrica();
  else raiz.RegrasCiclo = fabrica();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const TIPOS = {
    A: { nome: 'Apoiado simples', memorial: false },
    B: { nome: 'Apoiado especial', memorial: true },
    C: { nome: 'Balanço', memorial: true },
    D: { nome: 'Suspenso', memorial: true },
    E: { nome: 'Pau de carga · tipo trave', memorial: true },
    F: { nome: 'Pau de carga · tipo Y', memorial: true },
  };
  const MAX_FOTOS = 3;

  const tipoDoId = (id) => (/^AND-([A-F])-\d{3}$/.exec(id || '') || [])[1] || '';
  const idValido = (id) => tipoDoId(id) !== '';

  /* ---------- histórico: só acrescenta ---------- */

  function novoHistorico() {
    return { eventos: [] };
  }

  function registrar(h, evento) {
    // congela o evento: quem tem a referência também não consegue alterá-lo
    const e = Object.freeze({ seq: h.eventos.length + 1, ...evento });
    h.eventos.push(e);
    return e;
  }

  /* Estado de um ciclo = soma dos eventos daquele (id, ciclo), em ordem. */
  function estadoDoCiclo(h, id, ciclo) {
    const evs = h.eventos.filter((e) => e.id === id && e.ciclo === ciclo);
    if (!evs.length) return null;
    const s = { id, ciclo, fotos: [], eventos: evs.length };
    for (const e of evs) {
      if (e.tipo === 'FOTOS_LIGADAS') s.fotos = s.fotos.concat(e.nomes);
      else Object.assign(s, e.campos || {});
      s.atualizadoEm = e.em;
    }
    return s;
  }

  function ciclosDoId(h, id) {
    const n = new Set(h.eventos.filter((e) => e.id === id).map((e) => e.ciclo));
    return [...n].sort((a, b) => a - b).map((c) => estadoDoCiclo(h, id, c));
  }

  function cicloAtual(h, id) {
    const c = ciclosDoId(h, id);
    return c.length ? c[c.length - 1] : null;
  }

  function todosOsIds(h) {
    return [...new Set(h.eventos.map((e) => e.id))].sort();
  }

  /* ---------- operações ---------- */

  /* Cadastro: calcula o ciclo e encerra o anterior (se ainda ativo) com um evento próprio. */
  function cadastrar(h, dados, em) {
    if (!idValido(dados.id)) throw new Error('ID inválido (use AND-A-001 … AND-F-999)');
    const anterior = cicloAtual(h, dados.id);
    const ciclo = anterior ? anterior.ciclo + 1 : 1;
    let encerrouAnterior = false;
    if (anterior && anterior.situacao !== 'Desativado') {
      registrar(h, {
        id: dados.id, ciclo: anterior.ciclo, tipo: 'CICLO_ENCERRADO_AUTO', em,
        campos: { situacao: 'Desativado', ativo: 'Não', fimDoCiclo: em },
      });
      encerrouAnterior = true;
    }
    registrar(h, {
      id: dados.id, ciclo, tipo: 'CICLO_ABERTO', em,
      campos: {
        ...dados, tipoAndaime: tipoDoId(dados.id), statusDesmontagem: 'Montado',
        situacao: 'Ativo', ativo: 'Sim', inicio: em, fim: '',
      },
    });
    return { ciclo, encerrouAnterior };
  }

  /* Atualização: sempre no ciclo mais recente; grava só o que mudou, com a hora. */
  function atualizar(h, id, mudancas, em) {
    const atual = cicloAtual(h, id);
    if (!atual) throw new Error('andaime não cadastrado');
    const campos = { ...mudancas };
    if (campos.situacao) campos.ativo = campos.situacao === 'Desativado' ? 'Não' : 'Sim';
    if (campos.concluirMontagem && !atual.fim) campos.fim = em;
    delete campos.concluirMontagem;
    registrar(h, { id, ciclo: atual.ciclo, tipo: 'ATUALIZADO', em, campos });
    return { ciclo: atual.ciclo };
  }

  /* Fotos: ligadas ao ID e ao ciclo; nomes gerados pelo sistema. */
  function nomeDaFoto(id, ciclo, carimbo, n) {
    return `${id}_CICLO_${String(ciclo).padStart(2, '0')}_${carimbo}_${String(n).padStart(2, '0')}.jpg`;
  }
  function carimbo(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }
  function ligarFotos(h, id, quantidade, quando) {
    const atual = cicloAtual(h, id);
    if (!atual) throw new Error('andaime não cadastrado');
    if (quantidade < 1) throw new Error('escolha ao menos uma foto');
    const n = Math.min(quantidade, MAX_FOTOS);
    const ja = atual.fotos.length;
    const nomes = Array.from({ length: n }, (_, i) => nomeDaFoto(id, atual.ciclo, carimbo(quando), ja + i + 1));
    registrar(h, { id, ciclo: atual.ciclo, tipo: 'FOTOS_LIGADAS', em: quando.toISOString(), nomes });
    return { ciclo: atual.ciclo, nomes };
  }

  /* ---------- duração da montagem ---------- */

  function duracao(c) {
    const i = c.inicio && new Date(c.inicio), f = c.fim && new Date(c.fim);
    if (!i || !f || isNaN(i) || isNaN(f)) return { k: 'sem' };
    const h = (f - i) / 36e5;
    return h < 0 ? { k: 'invertida', h } : h === 0 ? { k: 'zero', h } : { k: 'ok', h };
  }
  function formatarHoras(h) {
    h = Math.abs(h);
    const d = Math.floor(h / 24), hh = Math.floor(h % 24), mm = Math.round((h - Math.floor(h)) * 60);
    return [d ? d + ' d' : '', hh || (!d && !mm) ? hh + ' h' : '', mm ? String(mm).padStart(2, '0') + ' min' : ''].filter(Boolean).join(' ');
  }
  function mediana(v) {
    const a = v.slice().sort((x, y) => x - y);
    if (!a.length) return null;
    const m = a.length / 2;
    return a.length % 2 ? a[(a.length - 1) / 2] : (a[m - 1] + a[m]) / 2;
  }

  return {
    TIPOS, MAX_FOTOS, tipoDoId, idValido,
    novoHistorico, registrar, estadoDoCiclo, ciclosDoId, cicloAtual, todosOsIds,
    cadastrar, atualizar, ligarFotos, nomeDaFoto, carimbo,
    duracao, formatarHoras, mediana,
  };
});
