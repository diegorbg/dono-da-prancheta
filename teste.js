// Simula uma temporada com cada clube e confere se as contas fecham.
// Uso: node teste.js
const assert = require('assert');
const CLUBES = [...require('./elencos.js').map(c => ({ ...c, serie:'A' })), ...require('./elencos-b.js').map(c => ({ ...c, serie:'B' }))];
const M = require('./motor.js');

const campeoes = { A:{}, B:{} };
let gols = 0, partidas = 0;

// Metade dos clubes de cada série, para o teste continuar rápido
for (const clube of CLUBES.filter((_, i) => i % 2 === 0)) {
  M.novoJogo(CLUBES, clube.id);
  const S = M.estado();

  for (let r = 0; r < M.RODADAS; r++) {
    S.titulares = M.escalaAuto(clube.id, S.formacao);
    const rodada = S.jogos[r].map(M.novaPartida);
    for (let min = 0; min < 90; min++) rodada.forEach(M.minuto);
    rodada.forEach(p => { gols += p.a.g + p.b.g; partidas++; });
    M.fechaRodada(rodada);
  }

  for (const serie of ['A', 'B']) {
  const tabela = M.classificacao(serie);
  assert.strictEqual(tabela.length, 20, 'cada série tem 20 clubes');
  for (const t of tabela) {
    assert.strictEqual(t.j, 38, 'todo clube joga 38 vezes');
    assert.strictEqual(t.v + t.e + t.d, t.j, 'vitórias, empates e derrotas somam os jogos');
    assert.strictEqual(t.p, t.v * 3 + t.e, 'pontos batem com os resultados');
  }
  assert.strictEqual(tabela.reduce((s, t) => s + t.sg, 0), 0, 'a soma dos saldos de gols é zero');

  const campeao = S.clubes[tabela[0].id].n;
  campeoes[serie][campeao] = (campeoes[serie][campeao] || 0) + 1;
  }

  const n = M.numerosDaCarreira(), minha = S.tab[clube.id];
  assert.deepStrictEqual([n.j, n.v, n.e, n.d], [38, minha.v, minha.e, minha.d], 'a carreira do técnico bate com a tabela');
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
  assert.strictEqual(S.jogos[0].length, 20, 'cada rodada tem 20 jogos, 10 por série');
  S.fim = 'temporada'; S.conf = 50; S.meta = 3;
  const caixa = S.clubes.fla.caixa;
  M.viraTemporada();
  assert.deepStrictEqual(S.titulos, [{ ano:2027, serie:'A' }], 'o campeão ganha um título, uma vez só');
  assert.strictEqual(S.clubes.fla.caixa, caixa + 30, 'o 1º lugar recebe 30 milhões, uma vez só');
  assert.strictEqual(S.conf, 54, 'a confiança sobe 2 por posição acima da meta');
  assert.strictEqual(S.ano, 2028, 'o ano avança');
  assert.strictEqual(S.rodada, 0, 'a rodada volta ao começo');
  assert.strictEqual(S.fim, null, 'a nova temporada está aberta');
  assert.strictEqual(S.jogos.length, M.RODADAS, 'a nova tabela tem 38 rodadas');
  assert.ok(Object.values(S.tab).every(t => t.j === 0 && t.p === 0), 'a classificação é zerada');
  assert.ok(Object.values(S.jog).every(j => j.gols === 0 && j.jogos === 0 && j.en === 100 && !j.susp && !j.les), 'os jogadores começam zerados');
  assert.ok(Object.values(S.jog).every(j => j.f >= 55 && j.f <= 92), 'as forças ficam entre 55 e 92');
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
  assert.deepStrictEqual(S.titulos, [{ ano:2028, serie:'A' }], 'o título seguinte, no clube novo, conta');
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
  assert.deepStrictEqual(S.titulos, [{ ano:2027, serie:'A' }], 'quem assume no meio e é campeão ganha o título');
}

// ---------- Acesso e rebaixamento ----------
{
  const S = temporadaPronta('mar', 'fla', 'vil');
  S.tab.mar.p = 200; S.conf = 50; S.fim = 'temporada';
  const caixa = S.clubes.mar.caixa, sobem = M.classificacao('B').slice(0, 4).map(t => t.id), caem = M.classificacao('A').slice(-4).map(t => t.id);
  M.viraTemporada();
  assert.ok(sobem.includes('mar') && sobem.every(id => S.clubes[id].serie === 'A'), 'os 4 primeiros da B sobem');
  assert.ok(caem.includes('vil') && caem.every(id => S.clubes[id].serie === 'B'), 'os 4 últimos da A caem');
  assert.deepStrictEqual(S.titulos, [{ ano:2027, serie:'B' }], 'ganhar a Série B é título da Série B');
  assert.strictEqual(S.clubes.mar.caixa, caixa + 10, 'o campeão da B recebe 10 milhões');
  for (const serie of ['A', 'B']) {
    const ids = M.classificacao(serie).map(t => t.id);
    assert.strictEqual(ids.length, 20, 'as séries continuam com 20 clubes');
    for (const id of ids) {
      const jogos = S.jogos.flat().filter(j => j.includes(id));
      assert.strictEqual(jogos.length, 38, 'todo clube tem 38 jogos marcados');
      assert.ok(jogos.every(j => j.every(x => ids.includes(x))), 'ninguém joga contra clube de outra série');
    }
  }
}
assert.strictEqual(CLUBES.filter(M.podeComecar).length, 18, 'dá para começar em 18 clubes da Série B');
assert.ok(!CLUBES.filter(M.podeComecar).some(c => c.id === 'bot' || c.id === 'int'), 'Botafogo e Inter ficam bloqueados');

// ---------- Técnico ----------
{
  M.novoJogo(CLUBES, 'san', 'Ana');
  const S = M.estado();
  assert.strictEqual(S.tecnico.nome, 'Ana', 'o nome do técnico é guardado');
  assert.strictEqual(M.numerosDaCarreira().aproveitamento, 0, 'sem jogos, o aproveitamento é zero');
  Object.assign(S.tecnico.passagens[0], { v:2, e:1, d:1 });
  assert.strictEqual(M.numerosDaCarreira().aproveitamento, 58, '7 pontos em 12 são 58%');
}

// ---------- Escalação ----------
{
  M.novoJogo(CLUBES, 'crb');
  const S = M.estado(), ordem = v => [...v].sort((a, b) => a - b), time = ordem(S.titulares);
  for (const f of ['5-4-1', '4-4-2', '3-4-3']) {
    const novo = M.encaixa(S.titulares, f);
    assert.deepStrictEqual(ordem(novo), time, 'mudar a formação mantém os mesmos 11');
    assert.strictEqual(novo[0], S.titulares[0], 'o goleiro continua no gol');
  }

  const zagas = M.elenco('crb').filter(j => j.pos === 'DEF'), [cansado, descansado] = zagas;
  zagas.forEach(j => { j.f = 60; }); Object.assign(cansado, { f:75, en:70 }); Object.assign(descansado, { f:70, en:100 });
  zagas.slice(2, 5).forEach(j => { j.f = 72; });
  const auto = M.escalaAuto('crb', '4-3-3');
  assert.ok(auto.includes(descansado.id) && !auto.includes(cansado.id), 'escalar os melhores prefere o descansado ao cansado um pouco mais forte');
  // Caso real: os dois no vermelho, um rende 64 e o outro 63. Joga o de 64, mesmo com menos energia
  zagas.slice(2).forEach(j => { j.f = 60; j.en = 30; }); Object.assign(cansado, { f:71, en:50 }); Object.assign(descansado, { f:69, en:58 });
  zagas.slice(2, 5).forEach(j => { j.f = 75; j.en = 100; });
  const dois = M.escalaAuto('crb', '4-3-3');
  assert.ok(dois.includes(cansado.id) && !dois.includes(descansado.id), 'entre dois cansados, joga quem rende mais');
  M.elenco('crb').forEach(j => { j.en = 100; }); cansado.f = 80;
  assert.ok(M.escalaAuto('crb', '4-3-3').includes(cansado.id), 'descansado, o mais forte volta ao time');

  const reserva = M.elenco('crb').find(j => !S.titulares.includes(j.id)).id;
  S.titulares[10] = reserva; M.salvaEscalacao();
  const guardada = [...S.titulares];
  S.titulares = M.escalaAuto('crb', '4-4-2'); S.formacao = '4-4-2';
  M.usaSalva();
  assert.deepStrictEqual([S.formacao, S.titulares], ['4-3-3', guardada], 'a escalação salva volta igual');
  S.jog[reserva].clube = 'fla'; M.usaSalva();
  assert.strictEqual(S.titulares[10], null, 'quem saiu do clube deixa a vaga vazia');
  M.assume('cea');
  assert.strictEqual(S.salva, null, 'a escalação salva não vai para outro clube');

  const P = M.novaPartida(['cea', 'crb']), antes = P.a.onze[5];
  P.a.onze[5] = null; P.a.expulsos.push(antes);
  M.mudaFormacaoNoJogo(P.a, '5-4-1');
  assert.strictEqual(P.a.onze.filter(Boolean).length, 10, 'mudar a formação não devolve o expulso');
  assert.ok(P.a.trocas === 0 && P.a.vagas.filter(v => v === 'DEF').length === 5, 'a formação muda sem gastar troca');
  for (let min = 0; min < 45; min++) M.minuto(P);
}

// ---------- Demissão ----------
for (const [conf, fim] of [[25, null], [12, 'demitido']]) {
  M.novoJogo(CLUBES, 'nau');
  const S = M.estado(), P = S.jogos[0].map(M.novaPartida), meu = P.find(p => p.a.clube === 'nau' || p.b.clube === 'nau');
  S.conf = conf; (meu.a.clube === 'nau' ? meu.b : meu.a).g = 1; // derrota por 1 a 0
  M.fechaRodada(P);
  assert.strictEqual(S.fim, fim, `perder com ${conf} de confiança: ${fim || 'continua no cargo'}`);
  assert.ok(S.conf > 0, 'a demissão vem antes de a confiança zerar');
}
{
  // Perde a 3ª seguida: pesa mais para quem perdeu as três do que para quem acabou de chegar
  const perde = derrotasDoTecnico => {
    M.novoJogo(CLUBES, 'nau');
    const S = M.estado(), P = M.novaPartida(['nau', 'mar']); // sempre o mesmo adversário, para comparar
    S.tab.nau.u = ['D', 'D']; S.tecnico.passagens[0].d = derrotasDoTecnico; S.conf = 60;
    P.b.g = 1; M.fechaRodada([P]);
    return S.conf;
  };
  assert.ok(Math.abs(perde(0) - perde(2) - 3) < .3, 'a 3ª derrota seguida tira 3 pontos a mais, só de quem viveu a sequência');
}

// ---------- Convites para o técnico ----------
{
  M.novoJogo(CLUBES, 'nau');
  const S = M.estado();
  S.rodada = 10; S.conf = 86; M.geraConvites();
  assert.strictEqual(S.convites.length, 0, 'abaixo de 87, sem ninguém demitido, não chega convite');
  S.conf = 87; M.geraConvites();
  assert.strictEqual(new Set(S.convites).size, 2, 'com 87 chegam convites de dois clubes diferentes');
  assert.ok(S.convites.every(id => S.clubes[id].serie === 'A'), 'quem está na B é chamado por clubes da A');
  M.recusaConvites();
  assert.strictEqual(S.meu, 'nau', 'recusar mantém o técnico no clube');
  for (let r = 0; r < 5; r++) M.geraConvites();
  assert.strictEqual(S.convites.length, 0, 'depois de recusar, demora para chegar outro');
  M.geraConvites();
  assert.strictEqual(S.convites.length, 2, 'na sexta rodada pode chegar outro');
  const novo = S.convites[0]; M.assume(novo);
  assert.deepStrictEqual([S.meu, S.convites.length, S.conf, S.rodada], [novo, 0, 50, 10], 'aceitar muda de clube sem mudar a rodada');
  S.rodada = 34; S.conf = 100; M.geraConvites();
  assert.strictEqual(S.convites.length, 0, 'na reta final ninguém chama');
  M.novoJogo(CLUBES, 'fla'); const F = M.estado(); F.conf = 100; F.rodada = 10; delete F.espera; delete F.convites; M.geraConvites();
  assert.ok(F.convites.length === 2 && !F.convites.includes('fla'), 'o próprio clube nunca chama, nem num jogo salvo antigo');
}

// ---------- Demissões nos outros clubes ----------
{
  M.novoJogo(CLUBES, 'nau');
  const S = M.estado(), chama = (conf, ...ids) => { S.conf = conf; S.espera = 0; S.convites = []; S.semTecnico = ids; M.geraConvites(); return S.convites; };
  S.rodada = 10;
  assert.deepStrictEqual(chama(50, 'mar'), ['mar'], 'com 50, um clube modesto que demitiu o técnico chama');
  assert.deepStrictEqual(chama(39, 'mar'), [], 'abaixo de 40 ninguém chama');
  assert.deepStrictEqual(chama(80, 'fla'), [], 'clube grande não chama antes dos 87');

  Object.values(S.tab).forEach(t => { t.u = ['V', 'V', 'V', 'V', 'V']; });
  for (let i = 0; i < 50; i++) { M.demiteTecnicos(); assert.strictEqual(S.semTecnico.length, 0, 'time que vence não demite'); }
  Object.values(S.tab).forEach(t => { t.u = ['D', 'D', 'D', 'D', 'D']; });
  let demitiram = [];
  for (let i = 0; i < 50; i++) { M.demiteTecnicos(); demitiram.push(...S.semTecnico); }
  assert.ok(demitiram.length > 0 && !demitiram.includes('nau'), 'time em crise demite, menos o seu, que tem regra própria');
  assert.strictEqual(new Set(demitiram).size, demitiram.length, 'ninguém demite duas vezes em menos de 8 rodadas');
}

// ---------- Idade e aposentadoria ----------
{
  assert.deepStrictEqual(M.leJogador('Zé Maria 85 1999 90'), { n:'Zé Maria', f:85, nasc:1999, pot:90 }, 'lê força, nascimento e potencial');
  assert.deepStrictEqual(M.leJogador('Zé Maria'), { n:'Zé Maria', f:0, nasc:0, pot:0 }, 'os três números são opcionais');

  M.novoJogo(CLUBES, 'nau');
  const S = M.estado(), js = () => Object.values(S.jog), total = js().length;
  const garoto = M.elenco('nau').find(j => j.pos === 'ATA'), velho = M.elenco('nau').find(j => j.pos === 'MEI');
  Object.assign(garoto, { nasc:2009, f:65, pot:85 }); Object.assign(velho, { nasc:1980 });
  const media0 = js().reduce((s, j) => s + j.f, 0) / total;
  S.ultima = {}; S.ano++; M.passaOAno();
  assert.ok(!S.jog[velho.id], 'aos 48 ninguém mais joga');
  assert.ok(S.ultima.subiram.some(id => S.jog[id].pos === 'MEI' && M.idade(S.jog[id]) <= 19), 'um garoto da mesma posição ocupa a vaga');

  for (let a = 0; a < 15; a++) { S.ano++; M.passaOAno(); }
  assert.strictEqual(js().length, total, 'o número de jogadores não muda com os anos');
  assert.strictEqual(new Set(js().map(j => j.id)).size, total, 'ninguém repete o número de registro');
  assert.ok(js().every(j => M.idade(j) <= 42 && j.f >= 55 && j.f <= 92), 'idades e forças ficam dentro do limite');
  const media1 = js().reduce((s, j) => s + j.f, 0) / total;
  assert.ok(Math.abs(media1 - media0) < 3, `a força média não dispara nem despenca (${media0.toFixed(1)} para ${media1.toFixed(1)})`);

  // 200 garotos de cada tipo: a maior força de cada um, dos 18 aos 29 anos
  const auges = pot => Array.from({ length:200 }, () => {
    const j = { pos:'MEI', nasc:S.ano - 18, f:70, pot }; let maior = 0;
    for (let i = 0; i < 12; i++) { M.evolui(j); j.nasc--; maior = Math.max(maior, j.f); }
    return maior;
  });
  const comuns = auges(82), joias = auges(90), mediaDe = v => v.reduce((s, x) => s + x, 0) / v.length;
  assert.ok(Math.max(...comuns) <= 82, 'jovem comum nunca passa de 82');
  assert.ok(Math.max(...joias) <= 90 && mediaDe(joias) > 84, 'promessa costuma passar do teto comum e respeita o potencial dela');
  console.log('Auge médio: jovem comum', mediaDe(comuns).toFixed(1) + ', promessa', mediaDe(joias).toFixed(1));
  assert.ok(js().filter(j => M.idade(j) <= 23).every(j => j.pot <= 82 || j.pot >= 84), 'todo jovem é comum ou promessa');

  const antigo = js()[0]; delete antigo.nasc; delete antigo.pot;
  M.completaIdades(CLUBES);
  assert.ok(antigo.nasc && antigo.pot >= antigo.f, 'jogo salvo antigo ganha idade');
}

console.log('Tudo certo:', CLUBES.length / 2, 'temporadas simuladas.');
console.log('Virada de temporada e troca de clube: certo.');
console.log('Acesso e rebaixamento: certo.');
console.log('Carreira do técnico: certo.');
console.log('Escalação e formação: certo.');
console.log('Demissão: certo.');
console.log('Convites para o técnico: certo.');
console.log('Demissões nos outros clubes: certo.');
console.log('Idade e aposentadoria: certo.');
console.log('Média de gols por jogo:', (gols / partidas).toFixed(2));
console.log('Campeões:', campeoes);
