// MODO DE TESTE: abre o jogo direto num momento difícil de alcançar jogando.
// Uso: index.html?teste=oitavas, ?teste=penaltis ou ?teste=final
// Usa outra chave no localStorage, então não mexe na carreira de verdade.
const TESTES = { oitavas:'Oitavas', penaltis:'Pênaltis', final:'Final' };
const modoTeste = (t => TESTES[t] ? t : null)(new URLSearchParams(location.search).get('teste'));

// Monta uma carreira pronta no Flamengo e simula a liga até o dia certo da Libertadores
function preparaTeste(tipo, clubes) {
  const simula = ps => { for (let i = 0; i < 90; i++) ps.forEach(minuto); return ps; };
  novoJogo(clubes, 'fla', 'Técnico de teste');
  const alvo = { oitavas:0, penaltis:1, final:6 }[tipo];
  while (S.rodada < DATAS_LIB[alvo]) {
    S.conf = 60; S.titulares = escalaAuto(S.meu, S.formacao);
    if (!copaAgora()) { fechaRodada(simula(S.jogos[S.rodada].map(novaPartida))); continue; }
    const ps = simula(partidasDaCopa()), minha = ps.find(p => p.copa === meuConfronto());
    // Para chegar à final, o time do teste sempre passa de fase; nos pênaltis, a ida termina 0 a 0
    if (tipo === 'final' && minha.decide) { const eu = minha.a.clube === S.meu ? minha.a : minha.b; eu.g += 9; }
    if (tipo === 'penaltis') minha.a.g = minha.b.g = 0;
    fechaDiaDaCopa(ps);
  }
  Object.values(S.jog).filter(j => j.clube === S.meu).forEach(j => { j.en = 100; j.susp = 0; j.les = 0; });
  S.conf = 60; S.convites = []; S.fim = null; S.titulares = escalaAuto(S.meu, S.formacao);
}
