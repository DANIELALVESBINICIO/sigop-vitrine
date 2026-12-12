/* Dados 100% fictícios, gerados de forma determinística. Nenhum nome, obra ou número real. */
(function () {
  const R = window.RegrasCiclo;
  const h = R.novoHistorico();
  let s = 7; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const obras = ['Obra A', 'Obra B', 'Obra C'];
  const areas = ['Área 1', 'Área 2', 'Área 3', 'Pátio'];
  const equip = ['Equipamento 1', 'Equipamento 2', 'Equipamento 3', 'Tubulação', 'Estrutura', 'Passarela'];
  const resp = ['Responsável 1', 'Responsável 2', 'Responsável 3', 'Responsável 4'];
  const setores = ['Mecânica', 'Inspeção', 'Operação', 'Elétrica'];
  const t0 = Date.UTC(2026, 0, 12, 8, 0);
  const iso = (ms) => new Date(ms).toISOString();
  let n = 0;
  const ids = [];
  ['A', 'B', 'C', 'D', 'E'].forEach((t, ti) => { for (let i = 1; i <= (t === 'A' ? 12 : 3); i++) ids.push(`AND-${t}-${String(i).padStart(3, '0')}`); });
  ids.forEach((id, k) => {
    const ciclos = rnd() < 0.35 ? 2 + (rnd() < 0.3 ? 1 : 0) : 1;
    for (let c = 1; c <= ciclos; c++) {
      const ini = t0 + (k * 3 + c * 40) * 864e5 / 3 + Math.floor(rnd() * 5) * 36e5;
      const dados = { id, obra: pick(obras), piso: String(1 + Math.floor(rnd() * 8)).padStart(2, '0'), local: pick(areas),
        equipamento: pick(equip), setor: pick(setores), responsavel: pick(resp), turno: rnd() < 0.7 ? 'Dia' : 'Noite',
        localMontagem: rnd() < 0.6 ? 'Externo' : 'Interno', status: rnd() < 0.8 ? 'Liberado' : 'Pendente de liberação' };
      R.cadastrar(h, dados, iso(ini));
      const dur = (2 + Math.floor(rnd() * 40)) * 36e5;
      const r = rnd();
      if (r < 0.85) R.atualizar(h, id, { concluirMontagem: true }, iso(ini + dur));
      if (c < ciclos) { if (rnd() < 0.5) R.atualizar(h, id, { situacao: 'Desativado', statusDesmontagem: 'Desmontado' }, iso(ini + dur + 20 * 864e5 / 3)); }
      else if (rnd() < 0.3) R.atualizar(h, id, { situacao: 'Desativado', statusDesmontagem: 'Desmontado' }, iso(ini + dur + 9 * 864e5));
      if (rnd() < 0.6) R.ligarFotos(h, id, 1 + Math.floor(rnd() * 3), new Date(ini + dur + 36e5));
    }
  });
  window.HISTORICO = h;
})();
