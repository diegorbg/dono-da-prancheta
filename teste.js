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

  const n = M.numerosDaCarreira(), minha = S.tab[clube.id];
  assert.deepStrictEqual([n.j, n.v, n.e, n.d], [38, minha.v, minha.e, minha.d], 'a carreira do técnico bate com a tabela');

  const campeao = S.clubes[tabela[0].id].n;
  campeoes[campeao] = (campeoes[campeao] || 0) + 1;
}

// ---------- Virada de temporada ----------
// Joga as 38 rodadas e depois força o campeão e o lanterna, para o teste não depender da sorte
function temporadaPronta(meu, campeao, lanterna) {
  M.novoJogo(CLUBES, meu);
  const S = M.estado();
  while (S.rodada < M.RODADAS) {
    S.titulares = M.escalaAuto(meu, S.formacao);
    const rodada = S.jogos[S.rodada].map(M.novaPartida);
    for (let min = 0; min < 90; min++) rodada.forEach(M.minuto);
    M.fechaRodada(rodada);
  }
  S.tab[campeao].p = 200;
  S.tab[lanterna].p = -1;
  return S;
}

// Sem demissão: o técnico campeão fica no clube
{
  const S = temporadaPronta('fla', 'fla', 'vil');
  S.fim = 'temporada'; S.conf = 50; S.meta = 3;
  const caixa = S.clubes.fla.caixa;
  M.viraTemporada();
  assert.deepStrictEqual(S.titulos, [2027], 'o campeão ganha um título, uma vez só');
  assert.strictEqual(S.clubes.fla.caixa, caixa + 30, 'o 1º lugar recebe 30 milhões, uma vez só');
  assert.strictEqual(S.conf, 54, 'a confiança sobe 2 por posição acima da meta');
  assert.strictEqual(S.ano, 2028, 'o ano avança');
  assert.strictEqual(S.rodada, 0, 'a rodada volta ao começo');
  assert.strictEqual(S.fim, null, 'a nova temporada está aberta');
  assert.strictEqual(S.jogos.length, M.RODADAS, 'a nova tabela tem 38 rodadas');
  assert.ok(Object.values(S.tab).every(t => t.j === 0 && t.p === 0), 'a classificação é zerada');
  assert.ok(Object.values(S.jog).every(j => j.gols === 0 && j.jogos === 0 && j.en === 100 && !j.susp && !j.les), 'os jogadores começam zerados');
  assert.ok(Object.values(S.jog).every(j => j.f >= 60 && j.f <= 90), 'as forças ficam entre 60 e 90');
  assert.strictEqual(new Set(S.titulares.filter(Boolean)).size, 11, 'o time começa com 11 titulares diferentes');
}

// Demitido na lanterna, assume o campeão: não herda título, premiação nem confiança
{
  const S = temporadaPronta('vil', 'fla', 'vil');
  S.fim = 'demitido'; S.conf = 0;
  const antigo = S.clubes.vil.caixa, novo = S.clubes.fla.caixa;
  M.assume('fla');
  M.viraTemporada();
  assert.strictEqual(S.meu, 'fla', 'o usuário comanda o clube novo');
  assert.deepStrictEqual(S.titulos, [], 'o título do clube novo não é do usuário');
  assert.strictEqual(S.clubes.vil.caixa, antigo + 1.5, 'a premiação do 20º lugar vai para o clube antigo');
  assert.strictEqual(S.clubes.fla.caixa, novo, 'o clube novo não recebe premiação pela campanha do usuário');
  assert.strictEqual(S.conf, 50, 'a confiança no clube novo começa em 50');
  assert.deepStrictEqual(S.tecnico.passagens.map(p => [p.clube, p.ano]), [['vil', 2027], ['fla', 2028]], 'a troca de clube abre uma passagem nova');
  assert.strictEqual(M.numerosDaCarreira().j, 38, 'os jogos do clube antigo continuam na carreira');

  // A temporada seguinte, já no clube novo, precisa fechar normalmente
  S.tab.fla.p = 200;
  M.viraTemporada();
  assert.deepStrictEqual(S.titulos, [2028], 'o título seguinte, no clube novo, conta');
  assert.deepStrictEqual(S.tecnico.passagens.map(p => p.titulos), [[], [2028]], 'o título fica na passagem certa');
}

// Demitido no meio do campeonato: vale o clube em que ele terminou
{
  M.novoJogo(CLUBES, 'vil');
  const S = M.estado();
  S.rodada = 10; S.fim = 'demitido';
  M.assume('fla');
  S.rodada = M.RODADAS; S.tab.fla.p = 200;
  M.viraTemporada();
  assert.deepStrictEqual(S.titulos, [2027], 'quem assume no meio e é campeão ganha o título');
}

// ---------- Técnico ----------
{
  M.novoJogo(CLUBES, 'san', 'Ana');
  const S = M.estado();
  assert.strictEqual(S.tecnico.nome, 'Ana', 'o nome do técnico é guardado');
  assert.strictEqual(M.numerosDaCarreira().aproveitamento, 0, 'sem jogos, o aproveitamento é zero');
  Object.assign(S.tecnico.passagens[0], { v:2, e:1, d:1 });
  assert.strictEqual(M.numerosDaCarreira().aproveitamento, 58, '7 pontos em 12 são 58%');

  // Jogo salvo antes de existir técnico
  delete S.tecnico;
  Object.assign(S.tab.san, { v:3, e:2, d:1 });
  M.completaSalvo(S);
  assert.strictEqual(M.numerosDaCarreira().j, 6, 'o jogo salvo antigo ganha a passagem da temporada atual');
}

console.log('Tudo certo:', CLUBES.length, 'temporadas simuladas.');
console.log('Virada de temporada e troca de clube: certo.');
console.log('Carreira do técnico: certo.');
console.log('Média de gols por jogo:', (gols / partidas).toFixed(2));
console.log('Campeões:', campeoes);
