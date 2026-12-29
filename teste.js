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
  assert.strictEqual(S.clubes.fla.caixa, caixa + 48.1, 'o 1º lugar recebe 48,1 milhões, uma vez só');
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
  assert.strictEqual(S.clubes.vil.caixa, antigo, 'o clube antigo, em 20º na Série A, não recebe premiação');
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
  M.usaEscalacao('titulares');
  assert.deepStrictEqual([S.formacao, S.titulares], ['4-3-3', guardada], 'a escalação salva volta igual');
  S.jog[reserva].clube = 'fla'; M.usaEscalacao('titulares');
  assert.ok(S.titulares[10] && S.titulares[10] !== reserva && S.jog[S.titulares[10]].clube === 'crb', 'quem saiu do clube dá lugar a outro do elenco');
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
  assert.strictEqual(new Set(S.convites).size, 3, 'com 87 chegam convites de três clubes diferentes');
  assert.ok(S.convites.every(id => S.clubes[id].serie === 'A'), 'quem está na B é chamado por clubes da A');
  M.recusaConvites();
  assert.strictEqual(S.meu, 'nau', 'recusar mantém o técnico no clube');
  for (let r = 0; r < 5; r++) M.geraConvites();
  assert.strictEqual(S.convites.length, 0, 'depois de recusar, demora para chegar outro');
  M.geraConvites();
  assert.strictEqual(S.convites.length, 3, 'na sexta rodada pode chegar outro');
  const novo = S.convites[0]; M.assume(novo);
  assert.deepStrictEqual([S.meu, S.convites.length, S.conf, S.rodada], [novo, 0, 50, 10], 'aceitar muda de clube sem mudar a rodada');
  S.rodada = 34; S.conf = 100; M.geraConvites();
  assert.strictEqual(S.convites.length, 0, 'na reta final ninguém chama');
  M.novoJogo(CLUBES, 'fla'); const F = M.estado(); F.conf = 100; F.rodada = 10; delete F.espera; delete F.convites; M.geraConvites();
  assert.ok(F.convites.length === 3 && !F.convites.includes('fla'), 'o próprio clube nunca chama, nem num jogo salvo antigo');
}

// ---------- Titulares e reservas ----------
{
  M.novoJogo(CLUBES, 'fla'); const S = M.estado(), A = [...S.titulares], pos = id => S.jog[id].pos, unicos = () => S.titulares.every(Boolean) && new Set(S.titulares).size === 11;
  assert.strictEqual(M.usaEscalacao('titulares'), false, 'sem titulares salvos, nada muda');
  M.usaEscalacao('reservas');
  assert.ok(unicos() && S.titulares.every((id, i) => !A.includes(id) && pos(id) === pos(A[i])), 'sem reservas salvas, o jogo monta um time sem nenhum titular');
  M.usaEscalacao('titulares'); assert.deepStrictEqual(S.titulares, A, 'os titulares foram guardados e voltam');
  // As duas salvas, cada uma com a sua formação
  M.usaEscalacao('reservas'); S.formacao = '4-4-2'; S.titulares = M.encaixa(S.titulares, '4-4-2'); const B = [...S.titulares]; M.salvaEscalacao('reservas');
  M.usaEscalacao('titulares'); assert.deepStrictEqual([S.formacao, S.titulares], ['4-3-3', A], 'titulares na formação deles');
  M.usaEscalacao('reservas'); assert.deepStrictEqual([S.formacao, S.titulares], ['4-4-2', B], 'reservas na formação delas');
  // Machucado sai só enquanto não pode jogar; vendido é trocado
  S.jog[A[1]].les = 2; S.jog[A[5]].clube = 'pal'; M.usaEscalacao('titulares');
  assert.ok(unicos() && S.titulares.every((id, i) => [1, 5].includes(i) ? id !== A[i] : id === A[i]), 'troca só quem não pode');
  S.jog[A[1]].les = 0; M.usaEscalacao('titulares'); assert.strictEqual(S.titulares[1], A[1], 'curado, volta sozinho ao time salvo');
  S.jog[B[2]].susp = 1; M.usaEscalacao('reservas'); assert.ok(unicos() && !A.includes(S.titulares[2]), 'nas reservas, quem entra também não é titular');
  // Elenco curto: titular completa, mas sem ficar vaga vazia
  M.elenco('fla').filter(j => !A.includes(j.id) && j.pos === 'GOL').forEach(j => { j.les = 3; }); M.usaEscalacao('reservas');
  assert.ok(unicos() && S.titulares[0] === A[0], 'sem outro goleiro, o titular joga');
  M.assume('vil'); assert.ok(!S.salva && !S.reservas, 'no clube novo começa do zero');
  console.log('Titulares e reservas: certo.');
}

// ---------- Premiação da liga ----------
{
  const paga = (serie, pos) => M.premioDaLiga(serie, pos);
  assert.deepStrictEqual([paga('A', 1), paga('A', 16), paga('A', 17), paga('A', 20), paga('B', 1), paga('B', 20)], [48.1, 16.3, 0, 0, 10, .5], 'prêmio por posição');
  for (const s of ['A', 'B']) for (let p = 2; p <= 20; p++) assert.ok(paga(s, p) <= paga(s, p - 1), 'quem termina acima nunca recebe menos');
  M.novoJogo(CLUBES, 'fla'); const S = M.estado(); S.rodada = 38; S.fim = 'temporada'; const pos = M.posicao('fla'), caixa = S.clubes.fla.caixa; M.viraTemporada();
  assert.ok(Math.abs(S.clubes.fla.caixa - caixa - paga('A', pos)) < 1e-9, 'o prêmio entra no caixa uma vez só');
  console.log('Premiação da liga: certo.');
}

// ---------- Cartões por competição ----------
{
  const FORA = require('./elencos-lib.js').map(c => ({ ...c, serie:'L', caixa:40 }));
  M.novoJogo([...CLUBES, ...FORA], 'fla'); const S = M.estado(), time = () => { S.conf = 60; S.fim = null; S.titulares = M.escalaAuto('fla', '4-3-3'); };
  const joga = marca => { // marca põe cartões no lado do Flamengo antes de fechar o jogo
    time(); const copa = M.copaAgora(), ps = copa ? M.partidasDaCopa() : S.jogos[S.rodada].map(M.novaPartida), l = ps.flatMap(p => [p.a, p.b]).find(x => x.clube === 'fla');
    if (marca) marca(l); return { copa, resumo:copa ? M.fechaDiaDaCopa(ps) : M.fechaRodada(ps) };
  };
  while (!M.copaAgora()) joga();
  const [expulso, amarelado] = S.titulares.slice(1, 3).map(id => S.jog[id]);
  amarelado.am = 2; amarelado.amLib = 0;
  const [curto, longo] = M.elenco('fla').filter(j => !S.titulares.includes(j.id)), semCopa = M.elenco('cui')[0]; curto.les = 1; longo.les = 3; semCopa.les = 2;
  const ida = joga(l => { l.expulsos.push(expulso.id); l.amarelos.push(amarelado.id); });
  assert.ok(ida.copa && ida.resumo.itens.some(x => x.includes('no próximo jogo da Libertadores')), 'o aviso diz em qual competição');
  assert.deepStrictEqual([expulso.susp, expulso.suspLib, amarelado.am, amarelado.amLib], [0, 1, 2, 1], 'cartão da Libertadores não conta na liga');
  assert.ok(!M.copaAgora() && !M.suspenso(expulso), 'expulso na Libertadores joga a rodada da liga');
  assert.deepStrictEqual([curto.les, longo.les, semCopa.les], [0, 2, 2], 'o jogo da Libertadores conta para a lesão de quem está nela');
  joga(l => { l.expulsos.push(amarelado.id); }); assert.strictEqual(longo.les, 1, 'e a rodada da liga também conta'); assert.ok(M.suspenso(amarelado) && expulso.suspLib === 1, 'a rodada da liga não cumpre a suspensão da Libertadores');
  while (!M.copaAgora()) joga();
  amarelado.susp = 1; assert.ok(M.suspenso(expulso) && !M.suspenso(amarelado), 'na volta é o contrário: fica fora só quem foi expulso na Libertadores');
  joga(); assert.deepStrictEqual([expulso.suspLib, amarelado.susp], [0, 1], 'a suspensão é cumprida no jogo da própria competição');
  // Jogo salvo antigo, logo depois da Libertadores
  Object.values(S.jog).forEach(j => { delete j.amLib; delete j.suspLib; j.susp = 0; }); expulso.susp = 1; M.separaCartoes();
  assert.deepStrictEqual([expulso.susp, expulso.suspLib], [0, 1], 'jogo salvo antigo: a suspensão passa para a Libertadores');
  expulso.susp = 1; M.separaCartoes(); assert.strictEqual(expulso.susp, 1, 'e isso só acontece uma vez');
  console.log('Cartões por competição: certo.');
}

// ---------- Venda na hora ----------
{
  M.novoJogo(CLUBES, 'nau'); const S = M.estado(), time = () => M.elenco('nau'), j = time().find(x => x.pos === 'ATA'), caixa = S.clubes.nau.caixa, preco = M.valor(j);
  S.titulares[10] = j.id; S.propostas = [{ j:j.id, c:'fla', v:9, ate:9 }];
  assert.strictEqual(M.vendeAgora(j.id), '', 'vende na hora');
  assert.ok(j.clube !== 'nau' && Math.abs(S.clubes.nau.caixa - caixa - preco) < 1e-9 && !S.titulares.includes(j.id) && !S.propostas.length, 'recebe o valor e o jogador sai do time');
  assert.ok(M.vendeAgora(j.id) && Math.abs(S.clubes.nau.caixa - caixa - preco) < 1e-9, 'não vende o mesmo jogador duas vezes');
  const gols = time().filter(x => x.pos === 'GOL'); gols.slice(1).forEach(g => M.vendeAgora(g.id));
  assert.ok(M.vendeAgora(gols[0].id) && gols[0].clube === 'nau', 'não fica sem goleiro');
  time().filter(x => x.pos !== 'GOL').forEach(x => M.vendeAgora(x.id)); assert.strictEqual(time().length, 18, 'para no elenco mínimo');
  console.log('Venda na hora: certo.');
}

// ---------- Reputação do técnico ----------
{
  M.novoJogo(CLUBES, 'nau'); const S = M.estado(), nivel = () => M.reputacao().nivel, G = M.grandes(), temGrande = v => v.some(id => G.includes(id)), daA = v => v.length >= 3 && v.every(id => S.clubes[id].serie === 'A');
  assert.strictEqual(nivel(), 1, 'na Série B começa como iniciante');
  assert.deepStrictEqual([G.length, G.includes('int')], [9, false], 'o Inter é grande, mas começa na Série B');
  S.clubes.int.serie = 'A'; assert.strictEqual(M.grandes().length, 10, 'subindo, ele conta'); S.clubes.int.serie = 'B';
  for (const v of [M.clubesInteressados(), M.clubesDepoisDaCopa(1)]) assert.ok(daA(v) && temGrande(v), 'quem está na B é chamado só por clubes da A, e os grandes também chamam');
  S.meu = 'mir'; assert.ok(S.clubes.mir.serie === 'A' && nivel() === 1, 'estar na Série A não basta');
  assert.ok(daA(M.clubesInteressados()) && temGrande(M.clubesInteressados()), 'um pequeno da A também é visto pelos grandes');
  S.tecnico.metas = 1; assert.strictEqual(nivel(), 2, 'cumprir a meta na A torna conhecido');
  S.copas = [{ ano:2027, foi:2, boa:false }]; assert.strictEqual(nivel(), 2, 'só a Copa não consolida');
  S.tecnico.passagens[0].grande = 18; assert.strictEqual(nivel(), 2, 'faltando um jogo no grande');
  S.tecnico.passagens[0].grande = 19; assert.strictEqual(nivel(), 3, 'grande e Copa: consolidado');
  S.titulos = [{ ano:2027, serie:'B' }]; S.copas.push({ ano:2028, foi:1, boa:true }); assert.strictEqual(nivel(), 3, 'boa Copa sem título grande não basta, e a Série B não conta');
  for (const serie of ['A', 'L', 'M']) { S.titulos = [{ ano:2028, serie }]; assert.strictEqual(nivel(), 4, 'título grande e boa Copa: elite'); }
  S.copas.pop(); assert.strictEqual(nivel(), 3, 'título sem boa Copa não basta');
  S.copas = [{ ano:2027, foi:3 }]; assert.strictEqual(nivel(), 4, 'Copa salva sem a conta: quartas valem como boa');
  S.meu = 'nau'; assert.strictEqual(nivel(), 4, 'a reputação não cai ao trocar de clube');
  // Jogo salvo antigo: sem os campos novos
  M.novoJogo(CLUBES, 'fla'); const V = M.estado(), p = V.tecnico.passagens[0]; delete p.grande; p.v = 20; V.copas = [{ ano:2027, foi:1 }];
  assert.deepStrictEqual([M.reputacao().jogos, M.reputacao().nivel], [20, 3], 'jogo salvo antigo aproveita o que já foi feito');
  // Jogando de verdade, os jogos no grande são contados
  M.novoJogo(CLUBES, 'fla'); const F = M.estado(); for (let r = 0; r < 3; r++) { F.titulares = M.escalaAuto('fla', '4-3-3'); const ps = F.jogos[F.rodada].map(M.novaPartida); for (let i = 0; i < 90; i++) ps.forEach(M.minuto); M.fechaRodada(ps); }
  assert.strictEqual(M.reputacao().jogos, 3, 'cada rodada num grande conta');
  console.log('Reputação do técnico: certo.');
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
  Object.assign(garoto, { nasc:2009, f:65, pot:85 }); Object.assign(velho, { nasc:1980, ult:0 });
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

// ---------- Libertadores e pênaltis ----------
{
  const COM_LIB = [...CLUBES, ...require('./elencos-lib.js').map(c => ({ ...c, serie:'L', caixa:40 }))];
  const joga = ps => { for (let i = 0; i < 90; i++) ps.forEach(M.minuto); return ps; };
  const daLib = S => S.lib.fases[0].flatMap(c => [c.a, c.b]);
  M.novoJogo(COM_LIB, 'fla');
  const S = M.estado();
  assert.strictEqual(new Set(daLib(S)).size, 16, 'a copa começa com 16 clubes diferentes');
  assert.ok(S.lib.fases[0].every(c => S.clubes[c.a].serie !== 'A' || S.clubes[c.b].serie !== 'A'), 'brasileiros não se enfrentam nas oitavas');

  let jogosDaCopa = 0;
  while (S.rodada < M.RODADAS) {
    S.conf = 60; S.titulares = M.escalaAuto('fla', S.formacao);
    if (M.copaAgora()) { M.fechaDiaDaCopa(joga(M.partidasDaCopa())); jogosDaCopa++; }
    else M.fechaRodada(joga(S.jogos[S.rodada].map(M.novaPartida)));
  }
  assert.deepStrictEqual(S.lib.fases.map(f => f.length), [8, 4, 2, 1], 'oitavas, quartas, semifinal e final');
  assert.ok(S.lib.campeao, 'a copa termina antes da liga');
  for (const c of S.lib.fases.flat()) {
    const soma = c.jogos.reduce(([x, y], [a, b]) => [x + a, y + b], [0, 0]), [x, y] = soma[0] === soma[1] ? c.pen : soma;
    assert.ok(x !== y && c.passa === (x > y ? c.a : c.b), 'passa quem fez mais gols na soma, ou quem ganhou nos pênaltis');
    assert.strictEqual(!!c.pen, soma[0] === soma[1], 'só tem pênaltis quando a soma empata');
  }
  assert.strictEqual(S.tab.fla.j, 38, 'jogo da copa não conta na tabela da liga');
  assert.strictEqual(M.numerosDaCarreira().j, 38 + jogosDaCopa, 'mas conta na carreira do técnico');
  assert.strictEqual(S.titulos.some(t => t.serie === 'L'), S.lib.campeao === 'fla', 'o título vai para quem foi campeão');

  const quatro = M.classificacao('A').slice(0, 4).map(t => t.id), campeao = S.lib.campeao;
  M.viraTemporada();
  assert.ok(quatro.every(id => daLib(S).includes(id)), 'os 4 primeiros da Série A jogam a copa do ano seguinte');
  assert.strictEqual(S.ultima.campeaoLib, campeao, 'o campeão fica guardado para as notícias');

  // Quem está fora só acompanha, e o jogo salvo antigo ganha a copa
  M.novoJogo(CLUBES, 'nau'); const N = M.estado(); delete N.lib;
  M.completaCopa(COM_LIB);
  assert.strictEqual(daLib(N).length, 16, 'jogo salvo antigo ganha a copa');
  while (N.rodada < 34) { N.conf = 60; N.titulares = M.escalaAuto('nau', N.formacao); assert.ok(!M.copaAgora()); M.fechaRodada(joga(N.jogos[N.rodada].map(M.novaPartida))); }
  assert.ok(N.lib.campeao, 'sem o usuário, a copa anda sozinha');

  // Volta: 2 a 1 na ida para o visitante de hoje, 1 a 0 para o mandante de hoje, tudo igual
  const P = M.novaPartida(['fla', 'boc']); Object.assign(P, { volta:true, decide:true, copa:{ a:'boc', b:'fla', jogos:[[2, 1]] } });
  P.a.g = 1; assert.deepStrictEqual(M.placarSomado(P), [2, 2]); assert.ok(M.vaiAosPenaltis(P), 'soma empatada leva aos pênaltis');
  P.a.g = 2; assert.ok(!M.vaiAosPenaltis(P), 'soma desempatada não leva');

  const total = 40000, conta = { gol:0, defesa:0 };
  for (let i = 0; i < total; i++) conta[M.cobranca(M.cantoSorteado(), M.cantoSorteado(), 78, 78)]++;
  assert.ok(conta.gol / total > .7 && conta.gol / total < .8, 'cerca de 75% das cobranças viram gol');
  assert.ok(Array.from({ length:200 }, () => M.cobranca('ea', 'db', 60, 90)).every(r => r !== 'defesa'), 'goleiro no lado errado nunca defende');
  for (const canto of ['ea', 'eb', 'm', 'da', 'db']) assert.ok(Array.from({ length:500 }, () => M.cobranca(canto, canto, 99, 40)).every(r => r === 'defesa'), 'goleiro que acerta o canto sempre defende');
  for (const canto of ['ea', 'eb', 'm']) {
    let gols = 0; for (let i = 0; i < 20000; i++) gols += M.cobranca(canto, M.cantoSorteado(), 78, 78) === 'gol';
    assert.ok(gols / 20000 > .7 && gols / 20000 < .8, 'nenhum canto é muito melhor que os outros: ' + canto);
  }
  for (let i = 0; i < 500; i++) {
    const D = M.novaDisputa(P), ids = []; let n = 0;
    while (!M.acabouDisputa(D)) { const u = M.bate(D); if (u.l === P.a) ids.push(u.id); n++; }
    const [x, y] = M.placarDosPenaltis(D, P);
    assert.ok(x !== y && n >= 6, 'a disputa sempre tem vencedor');
    assert.strictEqual(new Set(ids.slice(0, 11)).size, Math.min(ids.length, 11), 'ninguém bate duas vezes antes de todos baterem');
  }
  console.log('Pênaltis convertidos:', Math.round(conta.gol / total * 100) + '%');
}
{
  // O ano da aposentadoria é avisado antes, e o jogo cumpre
  M.novoJogo(CLUBES, 'nau'); const V = M.estado(), veteranos = Object.values(V.jog).filter(j => M.idade(j) >= 30).map(j => ({ id:j.id, n:j.n, ult:j.ult }));
  assert.ok(veteranos.length > 200 && veteranos.every(v => v.ult >= 2027) && Object.values(V.jog).every(j => M.idade(j) >= 30 || !j.ult), 'todo veterano já tem o último ano marcado');
  const jogaMais = (nasc, ult) => M.temporadasQueFaltam({ nasc, ult }); assert.deepStrictEqual([2027, 2028, 2029, 2030, undefined].map(u => jogaMais(1990, u)), [1, 2, 3, 0, 0], 'avisa nas três últimas temporadas');
  for (let a = 0; a < 6; a++) {
    V.ano++; V.ultima = {}; M.passaOAno();
    veteranos.forEach(v => { const j = V.jog[v.id]; assert.strictEqual(!!j && j.n === v.n, v.ult >= V.ano, 'para exatamente no fim do ano avisado'); });
  }
  M.novoJogo(CLUBES, 'nau'); const A = M.estado(); Object.values(A.jog).forEach(j => { delete j.ult; }); M.completaIdades(CLUBES);
  assert.ok(Object.values(A.jog).filter(j => M.idade(j) >= 30).every(j => j.ult >= 2027), 'jogo salvo antigo ganha o ano da aposentadoria');
  console.log('Aviso de aposentadoria: certo.');
}

// ---------- Seleções ----------
{
  const SEL = require('./selecoes.js'), clubes = [...CLUBES, ...require('./elencos-lib.js')], usados = new Set();
  assert.strictEqual(SEL.length, 48, 'a Copa tem 48 seleções');
  assert.strictEqual(new Set(SEL.map(s => s.id)).size, 48, 'nenhuma seleção repetida');
  assert.strictEqual(SEL.filter(s => !s.f).length, 21, '21 seleções podem convidar o técnico');
  for (const s of SEL) {
    assert.ok(s.c.length === 2 && s.c.every(c => /^#[0-9a-f]{6}$/.test(c)), 'cores: ' + s.n);
    assert.ok(!s.f || s.f >= 60 && s.f <= 90, 'força: ' + s.n);
    const quantos = {};
    for (const pos of ['GOL', 'DEF', 'MEI', 'ATA']) for (const txt of s[pos].split(',').map(t => t.trim())) {
      quantos[pos] = (quantos[pos] || 0) + 1;
      assert.ok(!usados.has(s.id + txt), 'repetido: ' + txt); usados.add(s.id + txt);
      const [nome, clube] = txt.split('@');
      if (clube) {
        assert.ok(!usados.has(txt), 'jogador em duas seleções: ' + txt); usados.add(txt);
        assert.ok(clubes.find(c => c.id === clube)[pos].split(',').some(t => M.leJogador(t).n === nome), `${txt} não está no clube como ${pos}`);
      } else { const j = M.leJogador(txt); assert.ok((j.f >= 60 || s.f && !j.f) && j.nasc > 1980 && (!j.pot || j.pot >= j.f), 'dados: ' + txt); }
    }
    assert.strictEqual(Object.values(quantos).reduce((a, b) => a + b), 26, '26 convocados: ' + s.n);
    assert.ok(quantos.GOL >= 3 && quantos.DEF >= 5 && quantos.MEI >= 4 && quantos.ATA >= 3, 'dá para montar o time: ' + s.n);
  }

  // Dentro do jogo: ninguém em dobro, ninguém some e o nível dos países se mantém com os anos
  const TODOS = [...CLUBES, ...require('./elencos-lib.js').map(c => ({ ...c, serie:'L', caixa:40 }))];
  M.novoJogo(TODOS, 'nau'); M.completaSelecoes(SEL, TODOS);
  const S = M.estado(), nivel = () => SEL.reduce((s, x) => s + M.forcaDaSelecao(x.id), 0) / 48;
  assert.ok(SEL.every(s => M.elencoDaSelecao(s.id).length === 26), 'cada seleção começa com os 26 convocados');
  const ney = M.elencoDaSelecao('BRA').find(j => j.n === 'Neymar');
  assert.ok(S.jog[ney.id] === ney && ney.clube === 'san' && !S.sel.BRA.jog.some(j => j.n === 'Neymar'), 'quem joga num clube é o mesmo jogador na seleção');
  const nivel0 = nivel(); S.ultima = {};
  for (let a = 0; a < 15; a++) {
    S.ano++; M.passaOAno();
    for (const s of SEL) {
      const js = M.elencoDaSelecao(s.id), conta = pos => js.filter(j => j.pos === pos).length;
      assert.ok(conta('GOL') >= 3 && conta('DEF') >= 9 && conta('MEI') >= 8 && conta('ATA') >= 6, 'sempre dá para convocar 26: ' + s.n);
      const vao = M.convocados(s.id);
      assert.ok(vao.length === 26 && new Set(vao).size === 26 && ['GOL', 'DEF', 'MEI', 'ATA'].every((p, i) => vao.filter(j => j.pos === p).length >= [3, 4, 3, 3][i]), '26 convocados: ' + s.n);
      assert.ok(S.sel[s.id].jog.every(j => M.idade(j) <= 42 && j.f >= 55 && j.f <= 95), 'idade e força dentro do limite: ' + s.n);
    }
  }
  assert.ok(!M.elencoDaSelecao('BRA').some(j => j.n === 'Neymar'), 'aos 50 o Neymar já parou');
  assert.ok(Math.abs(nivel() - nivel0) < 2.5, `o nível das seleções se mantém (${nivel0.toFixed(1)} para ${nivel().toFixed(1)})`);
  // Convite: só depois da rodada 35, em qualquer temporada, e a confiança decide quem chama
  const boas = SEL.filter(s => !s.f).map(s => s.id).sort((a, b) => M.forcaDaSelecao(b) - M.forcaDaSelecao(a)).slice(0, 12);
  const chama = (ano, rodada, conf) => { Object.assign(S, { ano, rodada, conf, fim:null, selecao:null, convitesSel:[] }); M.geraConvitesDaSelecao(); return S.convitesSel; };
  for (let i = 0; i < 30; i++) {
    const alta = chama(2030, 35, 87), media = chama(2031, 35, 86);
    assert.ok(alta.length === 2 && alta[0] !== alta[1] && alta.every(id => boas.includes(id)), 'com 87, duas seleções boas chamam');
    assert.ok(media.length === 2 && media.every(id => !boas.includes(id) && !SEL.find(s => s.id === id).f), 'com 86, chamam as mais modestas das que convidam');
  }
  assert.deepStrictEqual([chama(2030, 35, 39), chama(2030, 34, 95)], [[], []], 'sem confiança ou fora da rodada, ninguém chama');
  const clube = S.meu; chama(2030, 35, 90); M.aceitaSelecao(S.convitesSel[0]);
  assert.ok(S.selecao && S.meu === clube && !S.convitesSel.length, 'aceitar a seleção não tira o técnico do clube');

  // Jogo salvo antigo, já em 2030: as seleções aparecem três anos mais velhas
  M.novoJogo(TODOS, 'nau'); const V = M.estado(); V.ano = 2030; delete V.sel; M.completaSelecoes(SEL, TODOS);
  assert.ok(V.ano === 2030 && V.sel.NOR.jog.length >= 26 && M.idade(V.sel.NOR.jog.find(j => j.n === 'Erling Haaland')) === 30, 'jogo salvo antigo ganha as seleções');
  console.log('Seleções: certo.');
}
// ---------- Copa do Mundo: fase de grupos ----------
{
  const SEL = require('./selecoes.js'), TODOS = [...CLUBES, ...require('./elencos-lib.js').map(c => ({ ...c, serie:'L', caixa:40 }))];
  M.novoJogo(TODOS, 'nau'); M.completaSelecoes(SEL, TODOS); const S = M.estado();
  while (S.ano < 2030) { S.ano++; S.ultima = {}; M.passaOAno(); }
  M.aceitaSelecao('SEN');
  const foto = () => JSON.stringify([S.clubes, S.jog, S.meu, S.titulares, S.formacao, S.caixa, S.conf, S.tab]), antes = foto();
  M.comecaMundial();
  assert.ok(M.noMundial() && S.meu === 'SEN' && Object.keys(S.clubes).length === 48 && Object.keys(S.jog).length === 48 * 26, 'na Copa só existem as 48 seleções, com 26 cada');
  assert.ok(S.mundial.grupos.length === 12 && new Set(S.mundial.grupos.flat()).size === 48, '12 grupos sem repetir ninguém');
  assert.ok(S.titulares.every(id => S.jog[id].clube === 'SEN'), 'a escalação é da seleção');
  for (let dia = 0; dia < 3; dia++) {
    const ps = M.partidasDoMundial(); assert.ok(ps.length === 24 && ps.slice(0, 2).some(p => [p.a.clube, p.b.clube].includes('SEN')), '24 jogos, com o meu grupo na frente');
    for (let i = 0; i < 90; i++) ps.forEach(M.minuto);
    const r = M.fechaDiaDoMundial(ps); assert.ok(r.r && (r.passou === undefined) === (dia < 2), 'só sabe se passou no último dia');
    S.titulares = M.escalaAuto(S.meu, S.formacao);
  }
  for (const g of S.mundial.grupos) {
    const t = M.classificaGrupo(g);
    assert.ok(t.every(x => x.j === 3 && new Set(S.mundial.jogos.flat().filter(j => j.includes(x.id)).map(j => j[0] === x.id ? j[3] : j[0])).size === 3), 'cada um joga com os outros três');
    assert.ok(t.every((x, i) => !i || t[i - 1].p >= x.p) && t.reduce((s, x) => s + x.sg, 0) === 0, 'tabela em ordem');
  }
  const passam = M.passaramDoGrupo(), fase1 = S.mundial.fases[0], donoDoGrupo = id => S.mundial.grupos.findIndex(g => g.includes(id));
  assert.ok(passam.length === 32 && new Set(passam).size === 32 && S.mundial.grupos.every(g => passam.includes(M.classificaGrupo(g)[1].id)), 'passam 32');
  assert.deepStrictEqual(fase1.flatMap(c => [c.a, c.b]).sort(), [...passam].sort(), 'os 32 estão nos 16 avos');
  assert.ok(fase1.every(c => donoDoGrupo(c.a) !== donoDoGrupo(c.b)), 'ninguém repete adversário do grupo nos 16 avos');
  M.trocaDeMundo(); assert.strictEqual(foto(), antes, 'o clube volta igual'); M.trocaDeMundo();
  console.log('Copa do Mundo, grupos: certo.');

  // Mata-mata até o fim, várias vezes: cada campanha possível tem de fechar direito
  const vistas = new Set();
  for (let k = 0; k < 60; k++) {
    M.novoJogo(TODOS, 'nau'); M.completaSelecoes(SEL, TODOS); const S = M.estado();
    S.rodada = M.RODADAS; S.fim = 'temporada'; M.aceitaSelecao(['FRA', 'SEN', 'PAR', 'ESP'][k % 4]);
    const antes = JSON.stringify([S.clubes, S.jog, S.meu, S.fim]);
    M.comecaMundial();
    for (let n = 0; !S.fim; n++) { assert.ok(n < 8, 'são no máximo 8 jogos'); S.titulares = M.escalaAuto(S.meu, S.formacao); M.simulaDiaDoMundial(); }
    assert.strictEqual(S.mundial.fases.map(f => f.length).join(), '16,8,4,2,1', 'a Copa vai até a final');
    S.mundial.fases.forEach((f, i) => f.forEach((c, j) => {
      const [x, y] = c.pen || c.jogos[0];
      assert.ok(c.jogos.length === 1 && x !== y && c.passa === (x > y ? c.a : c.b) && (!c.pen || c.jogos[0][0] === c.jogos[0][1]), 'jogo único, com pênaltis só no empate');
      if (i < 4) { const prox = S.mundial.fases[i + 1][j >> 1]; assert.ok([prox.a, prox.b].includes(c.passa), 'quem passa segue na chave'); }
    }));
    const foi = M.campanhaNaCopa(), saldo = foi === 6 ? 1 : foi - M.esperadoNaCopa(); vistas.add(foi);
    assert.strictEqual(foi === 6, S.titulos.some(t => t.serie === 'M'), 'título só para o campeão');
    if (foi === 6) assert.strictEqual(M.tituloSemFesta().serie, 'M', 'o título da Copa tem festa');
    const mundo = [S.mundial.outro.clubes, S.mundial.outro.jog, S.mundial.outro.meu, S.mundial.outro.fim]; assert.strictEqual(JSON.stringify(mundo), antes, 'nada mudou no clube');
    M.voltaAoClube();
    assert.ok(!S.mundial && !S.selecao && S.copas.length === 1, 'a Copa acabou');
    if (saldo < 0) assert.ok(!S.posCopa && S.ano === 2028 && S.meu === 'nau', 'campanha ruim: ninguém chama');
    else {
      assert.ok(S.posCopa && S.convites.length === 3 && !S.convites.includes('nau'), 'três clubes chamam');
      const novo = k % 8 < 4 ? S.convites[0] : ''; M.decideDepoisDaCopa(novo);
      assert.ok(S.ano === 2028 && S.meu === (novo || 'nau') && !S.posCopa && !S.convites.length && !S.fim && S.tecnico.passagens.length === (novo ? 2 : 1), 'a carreira segue');
    }
  }
  assert.ok(vistas.size >= 5, 'campanhas variadas: ' + [...vistas]);
  // Uma Copa por temporada: quatro seguidas na mesma carreira, desde a primeira
  M.novoJogo(TODOS, 'nau'); M.completaSelecoes(SEL, TODOS); const C = M.estado();
  for (let k = 0; k < 4; k++) {
    C.rodada = 35; C.conf = 90; M.geraConvitesDaSelecao(); assert.strictEqual(C.convitesSel.length, 2, 'todo ano tem convite');
    M.aceitaSelecao(C.convitesSel[0]); C.rodada = M.RODADAS; C.fim = 'temporada'; M.comecaMundial();
    while (!C.fim) { C.titulares = M.escalaAuto(C.meu, C.formacao); M.simulaDiaDoMundial(); }
    M.voltaAoClube(); if (C.posCopa) M.decideDepoisDaCopa('');
  }
  assert.deepStrictEqual([C.ano, C.meu, C.copas.map(c => c.ano)], [2031, 'nau', [2027, 2028, 2029, 2030]], 'uma Copa em cada temporada');
  console.log('Copa do Mundo, mata-mata: certo.');
}

// ---------- Fase do time ----------
{
  M.novoJogo(CLUBES, 'nau'); const S = M.estado(), onze = S.titulares, fase = u => { S.tab.nau.u = [...u]; return M.faseDoTime('nau', onze); };
  assert.deepStrictEqual(['', 'VV', 'EVVV', 'DVVVE', 'DD', 'VDDD', 'DDDDD', 'EDDDD'].map(fase), ['', '', 'embalado', '', '', 'abatido', 'pressionado', 'abatido'], 'a fase vem dos últimos resultados');
  onze.forEach(id => { S.jog[id].en = 50; }); assert.strictEqual(fase('DDDDD'), 'abatido', 'time cansado não reage à cobrança');
  onze.forEach(id => { S.jog[id].en = 100; });
  const ataque = u => { S.tab.nau.u = [...u]; const P = M.novaPartida(['nau', 'fla']); return M.setores(P.a).ata; };
  assert.ok(ataque('DDDDD') > ataque('VVV') && ataque('VVV') > ataque('E') && ataque('E') > ataque('DDD'), 'a fase muda o rendimento');
  assert.strictEqual(M.faseDoTime('BRA', []), '', 'seleção não tem fase');
  console.log('Fase do time: certo.');
}

// ---------- Festa do título ----------
{
  M.novoJogo(CLUBES, 'nau'); const S = M.estado();
  assert.strictEqual(M.tituloSemFesta(), null, 'sem título não tem festa');
  S.titulos.push({ ano:S.ano - 1, serie:'B' }, { ano:S.ano, serie:'L' });
  const t = M.tituloSemFesta();
  assert.ok(t.serie === 'L' && t.n === 2, 'festa só do título deste ano, o segundo da carreira');
  M.festeja(t); assert.strictEqual(M.tituloSemFesta(), null, 'cada título tem uma festa só');
  Object.values(S.tab).forEach(x => { x.p = 0; }); S.tab.nau.p = 99;
  assert.strictEqual(M.tituloSemFesta(), null, 'líder no meio do campeonato ainda não é campeão');
  S.fim = 'temporada'; assert.strictEqual(M.tituloSemFesta().serie, S.clubes.nau.serie, 'campeão da liga na última rodada');
  M.festeja(M.tituloSemFesta()); M.viraTemporada();
  assert.strictEqual(M.tituloSemFesta(), null, 'a festa da liga não se repete no ano seguinte');
  console.log('Festa do título: certo.');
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
console.log('Libertadores e pênaltis: certo.');
console.log('Média de gols por jogo:', (gols / partidas).toFixed(2));
console.log('Campeões:', campeoes);
