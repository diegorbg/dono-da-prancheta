// Simula uma temporada com cada clube e confere se as contas fecham.
// Uso: node teste.js
const assert = require('assert');
const CLUBES = require('./elencos.js');
const M = require('./motor.js');

const campeoes = {};
let gols = 0, partidas = 0;

for (const clube of CLUBES) {
  M.novoJogo(CLUBES, clube.id);
  const S = M.estado();

  for (let r = 0; r < M.RODADAS; r++) {
    S.titulares = M.escalaAuto(clube.id, S.formacao);
    const rodada = S.jogos[r].map(M.novaPartida);
    for (let min = 0; min < 90; min++) rodada.forEach(M.minuto);
    rodada.forEach(p => { gols += p.a.g + p.b.g; partidas++; });
    M.fechaRodada(rodada);
  }

  const tabela = M.classificacao();
  for (const t of tabela) {
    assert.strictEqual(t.j, 38, 'todo clube joga 38 vezes');
    assert.strictEqual(t.v + t.e + t.d, t.j, 'vitórias, empates e derrotas somam os jogos');
    assert.strictEqual(t.p, t.v * 3 + t.e, 'pontos batem com os resultados');
  }
  assert.strictEqual(tabela.reduce((s, t) => s + t.sg, 0), 0, 'a soma dos saldos de gols é zero');

  const campeao = S.clubes[tabela[0].id].n;
  campeoes[campeao] = (campeoes[campeao] || 0) + 1;
}

console.log('Tudo certo:', CLUBES.length, 'temporadas simuladas.');
console.log('Média de gols por jogo:', (gols / partidas).toFixed(2));
console.log('Campeões:', campeoes);
