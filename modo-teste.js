// MODO DE TESTE: abre o jogo direto num momento difícil de alcançar jogando.
// Uso: index.html?teste=oitavas, ?teste=penaltis, ?teste=final, ?teste=campeao, ?teste=brasileirao, ?teste=selecao, ?teste=copa ou ?teste=finalcopa
// Usa outra chave no localStorage, então não mexe na carreira de verdade.
const TESTES = { oitavas:'Oitavas', penaltis:'Pênaltis', final:'Final', campeao:'Campeão da Libertadores', brasileirao:'Campeão da Série A', selecao:'Convite da seleção', copa:'Copa do Mundo', finalcopa:'Final da Copa' };
const modoTeste = (t => TESTES[t] ? t : null)(new URLSearchParams(location.search).get('teste'));

// Monta uma carreira pronta no Flamengo e simula a liga até o dia certo da Libertadores
function preparaTeste(tipo, clubes) {
  const simula = ps => { for (let i = 0; i < 90; i++) ps.forEach(minuto); return ps; };
  novoJogo(clubes, 'fla', 'Técnico de teste');
  completaSelecoes(SELECOES, clubes);
  if (tipo === 'selecao') return testaConvite(simula, RODADA_SELECAO);
  if (tipo === 'copa' || tipo === 'finalcopa') {
    testaConvite(simula, RODADAS); S.fim = 'temporada'; S.festas = ['A', 'B', 'L'].map(s => s + S.ano); aceitaSelecao('BRA');
    return tipo === 'finalcopa' ? testaFinalDaCopa(simula) : undefined;
  }
  if (tipo === 'brasileirao') return testaTituloDaLiga(simula);
  const alvo = { oitavas:0, penaltis:1, final:6, campeao:6 }[tipo];
  while (S.rodada < DATAS_LIB[alvo]) {
    S.conf = 60; S.titulares = escalaAuto(S.meu, S.formacao);
    if (!copaAgora()) { fechaRodada(simula(S.jogos[S.rodada].map(novaPartida))); continue; }
    const ps = simula(partidasDaCopa()), minha = ps.find(p => p.copa === meuConfronto());
    // Para chegar à final, o time do teste sempre passa de fase; nos pênaltis, a ida termina 0 a 0
    if ((tipo === 'final' || tipo === 'campeao') && minha.decide) { const eu = minha.a.clube === S.meu ? minha.a : minha.b; eu.g += 9; }
    if (tipo === 'penaltis') minha.a.g = minha.b.g = 0;
    fechaDiaDaCopa(ps);
  }
  if (tipo === 'campeao') { // joga a final e garante a vitória
    const ps = simula(partidasDaCopa()), { a, b } = ps[0], [eu, outro] = a.clube === S.meu ? [a, b] : [b, a];
    eu.g = Math.max(eu.g, outro.g + 1); fechaDiaDaCopa(ps);
  }
  Object.values(S.jog).filter(j => j.clube === S.meu).forEach(j => { j.en = 100; j.susp = 0; j.suspLib = 0; j.les = 0; });
  S.conf = 60; S.convites = []; S.fim = null; S.titulares = escalaAuto(S.meu, S.formacao);
}

// Joga as 38 rodadas ganhando todas, para ver a festa e a premiação da Série A
function testaTituloDaLiga(simula) {
  while (S.rodada < RODADAS) {
    S.conf = 60; S.titulares = escalaAuto(S.meu, S.formacao);
    if (copaAgora()) { fechaDiaDaCopa(simula(partidasDaCopa())); continue; }
    const ps = simula(S.jogos[S.rodada].map(novaPartida)), { a, b } = ps.find(p => [p.a.clube, p.b.clube].includes(S.meu)), [eu, outro] = a.clube === S.meu ? [a, b] : [b, a];
    eu.g = Math.max(eu.g, outro.g + 1); fechaRodada(ps);
  }
  S.convites = []; S.convitesSel = []; S.fim = 'temporada'; S.festas = ['L' + S.ano]; // aqui só interessa a festa da liga
}

// Joga a Copa até a final: a seleção do teste ganha sempre por um gol, se não ganhar por mais
function testaFinalDaCopa(simula) {
  comecaMundial();
  while (S.mundial.fases.length < 5) {
    const ps = simula(partidasDoMundial()), { a, b } = ps.find(p => [p.a.clube, p.b.clube].includes(S.meu)), [eu, outro] = a.clube === S.meu ? [a, b] : [b, a];
    eu.g = Math.max(eu.g, outro.g + 1); fechaDiaDoMundial(ps);
    S.titulares = escalaAuto(S.meu, S.formacao);
  }
  elenco(S.meu).forEach(j => { j.en = 100; j.susp = 0; j.les = 0; }); S.titulares = escalaAuto(S.meu, S.formacao);
}

// Vai até a rodada 35 e recebe o convite. ?teste=selecao&conf=60 mostra quem chama com 60 de confiança
function testaConvite(simula, ate) {
  while (S.rodada < ate) {
    S.conf = 60; S.titulares = escalaAuto(S.meu, S.formacao);
    if (copaAgora()) fechaDiaDaCopa(simula(partidasDaCopa()));
    else fechaRodada(simula(S.jogos[S.rodada].map(novaPartida)));
  }
  S.conf = +new URLSearchParams(location.search).get('conf') || 90;
  S.convites = []; S.fim = null; S.titulares = escalaAuto(S.meu, S.formacao);
  geraConvitesDaSelecao();
}
