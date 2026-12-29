// MOTOR: as regras do jogo, sem nada de tela. Roda também no Node, para testes.
const POS = ['GOL', 'DEF', 'MEI', 'ATA'];
const FORMACOES = { '4-4-2':[4,4,2], '4-3-3':[4,3,3], '3-5-2':[3,5,2], '4-5-1':[4,5,1], '5-3-2':[5,3,2], '3-4-3':[3,4,3], '5-4-1':[5,4,1] };
const ESTILOS = { def:['Defensivo', .78], eq:['Equilibrado', 1], ofe:['Ofensivo', 1.25] };
const SOBEM = 4; // quantos clubes trocam de série por temporada
// Prêmio no fim do campeonato, em milhões, do 1º lugar para baixo.
// Série A: valores de 2024 publicados pela imprensa; os 4 rebaixados não recebem. Série B: escala criada para o jogo
const PREMIO_A = [48.1, 45.7, 43.3, 40.9, 38.5, 36.1, 33.7, 31.3, 28.8, 26.4, 20.7, 19.2, 17.8, 17.3, 16.8, 16.3];
const premioDaLiga = (serie, pos) => serie === 'A' ? PREMIO_A[pos - 1] || 0 : (21 - pos) * .5;
const NIVEL_INICIAL = 75; // clubes deste nível para cima não aceitam técnico estreante
const CONF_CONVITE = 87; // confiança para clubes melhores chamarem o técnico
const CONF_VAGA = 40; // confiança para ser chamado por um clube que acabou de demitir o técnico
const CONF_DEMISSAO = 10; // com esta confiança ou menos, o técnico é demitido
const PESO_DERROTA = 4, PESO_CRISE = 3; // confiança perdida por derrota, e a mais a partir da 3ª seguida
const ESPERA_CONVITE = 6, FIM_CONVITE = 5; // rodadas entre um convite e outro, e quantas precisam faltar para o fim
const RODADA_SELECAO = 35; // depois desta rodada, as seleções chamam o técnico
const SELECOES_BOAS = 12; // quantas das que convidam só chamam quem tem CONF_CONVITE; as outras aceitam menos
const MAX_CONVITES = 3; // quantos clubes podem chamar o técnico ao mesmo tempo
const VAGA_ABERTA = 3; // por quantas rodadas um clube que demitiu continua procurando técnico
const PESO_DA_FORCA = 21; // quanto maior, menos a diferença de força decide o jogo
// Fase do time pelos últimos resultados: pontos a mais (ou a menos) no ataque e na defesa
const FASES_DO_TIME = { embalado:2, abatido:-2, pressionado:4 };
const ENERGIA_PARA_REAGIR = 75; // energia média dos titulares para a cobrança da torcida virar reação
// Clubes grandes do Brasil: lista fixa, não depende da força do elenco. Só contam enquanto estão na Série A
const GRANDES = ['fla', 'pal', 'san', 'sao', 'cam', 'cru', 'gre', 'int', 'flu', 'vas'];
const JOGOS_NO_GRANDE = 19; // jogos da liga num clube grande para o técnico virar consolidado
const CANSADO = 75; // com menos energia que isso, o jogador entra em campo cansado
const RODADAS = 38, MAX_TROCAS = 5, MIN_ELENCO = 18, MAX_ELENCO = 40;
const rnd = (a, b) => a + Math.random() * (b - a);
const sorteia = v => v[Math.floor(Math.random() * v.length)];
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const media = v => v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0;

const JOVEM = 23, VETERANO = 30, FORCA_MAX = 92; // até JOVEM o jogador cresce; de VETERANO em diante, cai
const TETO_COMUM = 82, TETO_PROMESSA = [84, 91]; // até onde chega um jovem comum e uma promessa
const CHANCE_PROMESSA = .035; // de um garoto da base ser promessa
const idade = j => S.ano - j.nasc;
const promessa = j => idade(j) <= JOVEM && j.pot >= TETO_PROMESSA[0] && j.f < j.pot;
const precoDaForca = f => Math.exp((f - 65) * .17);
// Em milhões: jovem com potencial vale mais, veterano vale menos a cada ano
function valor(j) {
  const i = idade(j), peso = i <= JOVEM ? precoDaForca(65 + (j.pot - j.f) * .4) : i >= VETERANO ? .85 ** (i - VETERANO + 1) : 1;
  return Math.max(.1, Math.round(10 * precoDaForca(j.f) * peso) / 10);
}
const salario = j => .008 + precoDaForca(j.f) * .006; // por rodada, em milhões

let S; // o jogo salvo inteiro mora aqui

// Carreira do técnico: uma passagem por clube comandado. O total é a soma das passagens
const novaPassagem = (clube, ano) => ({ clube, ano, v:0, e:0, d:0, titulos:[], grande:0 });
const passagemAtual = () => S.tecnico.passagens[S.tecnico.passagens.length - 1];
function numerosDaCarreira() {
  const soma = k => S.tecnico.passagens.reduce((s, p) => s + p[k], 0), v = soma('v'), e = soma('e'), d = soma('d'), j = v + e + d;
  return { j, v, e, d, aproveitamento:j ? Math.round((v * 3 + e) / (j * 3) * 100) : 0 };
}
function novoJogo(clubes, meu, nome = 'Treinador') {
  S = { v:2, ano:2027, rodada:0, meu, clubes:{}, jog:{}, conf:55, estilo:'eq', formacao:'4-3-3', titulares:[], titulos:[], propostas:[], recusas:{}, extrato:[], fim:null, ultima:null, salva:null, convites:[], espera:0, semTecnico:[], demissoes:{} };
  S.tecnico = { nome, passagens:[novaPassagem(meu, S.ano)] };
  clubes.forEach(insereClube);
  marcaAposentadorias();
  iniciaTemporada();
  return S;
}

// serie: A, B ou L (clubes de fora do Brasil, que só jogam a Libertadores)
function insereClube(c) {
  let id = Math.max(0, ...Object.keys(S.jog)) + 1;
  S.clubes[c.id] = { id:c.id, n:c.n, cid:c.cid, est:c.est, cap:c.cap, base:c.base, serie:c.serie, caixa:c.caixa, c:c.c, p:c.p, preco:60 };
  for (const pos of POS) c[pos].split(',').forEach((txt, i) => {
    const d = leJogador(txt), f = d.f || c.base - 2 - i % 4, nasc = d.nasc || nascEstimado(f, c.base);
    S.jog[id] = { id, n:d.n, pos, f, nasc, pot:d.pot || potencial(f, S.ano - nasc), clube:c.id, en:100, am:0, susp:0, les:0, gols:0, jogos:0 };
    id++;
  });
}

// ---------- Idade, evolução e aposentadoria ----------
// Lê "Nome 85 1999 90": força, ano de nascimento e potencial, os três opcionais
function leJogador(txt) {
  const m = txt.trim().match(/^(.*?)(?:\s+(\d{2}))?(?:\s+(\d{4}))?(?:\s+(\d{2}))?$/);
  return { n:m[1], f:+m[2] || 0, nasc:+m[3] || 0, pot:+m[4] || 0 };
}
// Quem não tem data nos elencos: os bem abaixo do nível do clube são garotos, os outros têm idade comum de profissional
const nascEstimado = (f, base) => S.ano - Math.floor(f <= base - 5 ? rnd(18, 22) : rnd(22, 33));
// Promessa só vem marcada nos elencos ou da base; os outros jovens param no teto comum
const potencial = (f, i) => i > JOVEM ? f : Math.max(f, Math.min(TETO_COMUM, Math.round(f + Math.random() * (JOVEM + 2 - i) * 2.2)));

// Jogos salvos antes de existir idade: procura a data nos elencos pelo nome
function completaIdades(clubes) {
  const datas = {};
  for (const c of clubes) for (const pos of POS) c[pos].split(',').map(leJogador).forEach(d => { datas[d.n + pos] = d; });
  for (const j of Object.values(S.jog)) if (!j.nasc) {
    const d = datas[j.n + j.pos] || {};
    j.nasc = d.nasc || nascEstimado(j.f, S.clubes[j.clube].base);
    j.pot = Math.max(j.f, d.pot || potencial(j.f, idade(j)));
  }
  marcaAposentadorias();
}

// Goleiro dura mais: conta como se fosse 3 anos mais novo na queda e na aposentadoria
const idadeDeCampo = j => idade(j) - (j.pos === 'GOL' ? 3 : 0);

function evolui(j) {
  const i = idadeDeCampo(j), falta = j.pot - j.f;
  const muda = idade(j) <= JOVEM && falta > 0 ? Math.floor(rnd(0, Math.min(j.pot >= TETO_PROMESSA[0] ? 7 : 4, falta) + 1))
    : i < VETERANO ? sorteia([-1, 0, 0, 0, 1]) : i < 33 ? sorteia([-2, -1, -1, 0, 0]) : sorteia([-4, -3, -2, -2, -1]);
  // No auge ainda oscila, mas quem não é craque não passa do teto comum
  j.f = limita(j.f + muda, 55, Math.max(j.f, j.pot, TETO_COMUM));
}

const CHANCE_PARAR = { 34:.1, 35:.25, 36:.4, 37:.6, 38:.8 };
const chanceDeParar = i => i > 38 ? 1 : CHANCE_PARAR[i] || 0;
const vaiParar = j => Math.random() < chanceDeParar(idadeDeCampo(j));
// Nos clubes, a decisão sai antes, para o técnico poder se planejar: j.ult é o último ano em que o jogador entra em campo.
// Vale para quem tem 30 anos ou mais. Jogos salvos antigos ganham esse campo ao abrir
function marcaAposentadorias() {
  for (const j of Object.values(S.jog)) if (!j.ult && idade(j) >= VETERANO) {
    let ano = S.ano;
    while (Math.random() >= chanceDeParar(idadeDeCampo(j) + ano + 1 - S.ano)) ano++;
    j.ult = ano;
  }
}
// Quantas temporadas ele ainda joga, contando esta. Só avisa quando faltam três ou menos; antes disso, 0
const temporadasQueFaltam = j => j.ult && j.ult - S.ano < 3 ? Math.max(1, j.ult - S.ano + 1) : 0;

const NOMES = 'Caio,Davi,Enzo,Felipe,Gustavo,Heitor,Igor,João Pedro,Kauê,Lucas,Matheus,Nicolas,Otávio,Pedro,Rafael,Ryan,Samuel,Thiago,Vitor,Wesley,Yuri,Breno,Danilo,Erick,Guilherme,Luan,Murilo,Renan,Bernardo,Arthur'.split(',');
const SOBRENOMES = 'Almeida,Barros,Cardoso,Dias,Esteves,Farias,Gomes,Lacerda,Macedo,Nogueira,Pacheco,Queiroz,Ramalho,Sampaio,Tavares,Vasconcelos,Xavier,Bastos,Cunha,Duarte,Freitas,Guedes,Leal,Moura,Peixoto,Rezende,Siqueira,Teles,Viana,Borges'.split(',');
// Garoto da base, com nome inventado. Alguns são promessas, que podem virar craques
function revela(clube, pos) {
  const base = S.clubes[clube].base, usados = new Set(Object.values(S.jog).map(j => j.n)), id = Math.max(...Object.keys(S.jog)) + 1;
  let n; do n = sorteia(NOMES) + ' ' + sorteia(SOBRENOMES); while (usados.has(n) && Math.random() < .99);
  const f = Math.round(base - rnd(5, 11)), pot = Math.round(Math.random() < CHANCE_PROMESSA ? rnd(...TETO_PROMESSA) : Math.min(TETO_COMUM, rnd(base - 4, base + 6)));
  return S.jog[id] = { id, n, pos, f, nasc:S.ano - Math.floor(rnd(17, 20)), pot:limita(pot, f, FORCA_MAX), clube, en:100, am:0, susp:0, les:0, gols:0, jogos:0, nac:S.clubes[clube].nac ?? 'BRA' };
}

// Na virada do ano: todos envelhecem, uns param e um garoto da base ocupa cada vaga
function passaOAno() {
  const pararam = [], subiram = [];
  for (const j of Object.values(S.jog)) {
    evolui(j);
    if (j.ult ? j.ult >= S.ano : !vaiParar(j)) continue;
    delete S.jog[j.id];
    const novo = revela(j.clube, j.pos);
    if (j.clube === S.meu || j.f >= 78) pararam.push({ n:j.n, clube:j.clube, idade:idade(j) });
    if (j.clube === S.meu) subiram.push(novo.id);
  }
  S.ultima.pararam = pararam; S.ultima.subiram = subiram;
  marcaAposentadorias();
  if (S.sel) envelheceSelecoes();
}

// ---------- Seleções: quem são os jogadores de cada país ----------
// S.sel[id] = { base, jog }. jog tem só quem NÃO está num clube do jogo; os outros ficam em S.jog, com nac = país.
// Assim ninguém existe em dobro, e quem é só da seleção não aparece no mercado nem na artilharia
const ANO_DOS_ELENCOS = 2027;
const MINIMO_SEL = { GOL:3, DEF:9, MEI:8, ATA:6 }; // 26 no total: o país nunca fica sem gente para convocar
// Vêm de selecoes.js toda vez que o jogo abre, então não precisam ir para o jogo salvo
let nomesDoPais = {}, queConvidam = [], listaDaCopa = {}, dadosDoPais = {};

const elencoDaSelecao = id => [...S.sel[id].jog, ...Object.values(S.jog).filter(j => j.nac === id)];
// Os 26 que vão à Copa. Vale a lista da última Copa: só sai quem parou ou caiu demais (LIMITE_QUEDA abaixo do nível
// do país). No lugar entra o melhor da mesma posição
const LIMITE_QUEDA = 8;
function convocados(id) {
  const todos = elencoDaSelecao(id).sort((a, b) => b.f - a.f), lista = [];
  for (const pos of POS) {
    const nomes = listaDaCopa[id][pos], daPos = todos.filter(j => j.pos === pos);
    const fica = j => nomes.includes(j.n) && j.f >= S.sel[id].base - LIMITE_QUEDA;
    lista.push(...[...daPos.filter(fica), ...daPos.filter(j => !fica(j))].slice(0, nomes.length));
  }
  // Se faltou gente numa posição, completa com os melhores que sobraram
  return [...lista, ...todos.filter(j => !lista.includes(j)).slice(0, 26 - lista.length)];
}
// Média do melhor time no 4-3-3
const forcaDaSelecao = id => {
  const js = convocados(id).sort((a, b) => b.f - a.f), melhores = (pos, n) => js.filter(j => j.pos === pos).slice(0, n);
  return media([...melhores('GOL', 1), ...melhores('DEF', 4), ...melhores('MEI', 3), ...melhores('ATA', 3)].map(j => j.f));
};

// Cria as seleções numa carreira nova e também nos jogos salvos que ainda não têm
function completaSelecoes(selecoes, clubes) {
  nomesDoPais = Object.fromEntries(selecoes.map(s => [s.id, s.nomes || [NOMES, SOBRENOMES]]));
  dadosDoPais = Object.fromEntries(selecoes.map(s => [s.id, { id:s.id, n:s.n, c:s.c, p:s.p, serie:'M' }]));
  queConvidam = selecoes.filter(s => !s.f).map(s => s.id);
  listaDaCopa = Object.fromEntries(selecoes.map(s => [s.id, Object.fromEntries(POS.map(pos => [pos, s[pos].split(',').map(x => leJogador(x.trim().split('@')[0]).n)]))]));
  if (S.sel) return;
  // País dos clubes de fora do Brasil, para os garotos da base deles. Fica vazio se o país não está na Copa
  clubes.filter(c => c.pais).forEach(c => { S.clubes[c.id].nac = (selecoes.find(s => s.n === c.pais) || { id:'' }).id; });
  S.sel = {};
  const hoje = S.ano, todos = Object.values(S.jog);
  S.ano = ANO_DOS_ELENCOS;
  for (const s of selecoes) {
    const jog = [];
    for (const pos of POS) s[pos].split(',').forEach((txt, i) => {
      const [n, clube] = txt.trim().split('@');
      if (clube) { // já existe num clube: só ganha a nacionalidade
        const iguais = todos.filter(j => j.n === n && j.pos === pos), j = iguais.find(x => x.clube === clube) || (iguais.length === 1 && iguais[0]);
        if (j) j.nac = s.id;
        return;
      }
      const d = leJogador(txt), f = d.f || s.f - 2 - i % 4;
      jog.push({ n:d.n, pos, f, nasc:d.nasc, pot:d.pot || potencial(f, S.ano - d.nasc) });
    });
    S.sel[s.id] = { base:0, jog };
    S.sel[s.id].base = Math.round(forcaDaSelecao(s.id));
  }
  // Carreira que já passou de 2027: vive os anos que faltam
  while (S.ano < hoje) { S.ano++; envelheceSelecoes(); }
}

// A situação do técnico decide quem chama: com 87 ou mais, as seleções boas; de 40 a 86, as mais modestas
function selecoesInteressadas() {
  const daMelhorParaPior = [...queConvidam].sort((a, b) => forcaDaSelecao(b) - forcaDaSelecao(a));
  if (S.conf >= CONF_CONVITE) return daMelhorParaPior.slice(0, SELECOES_BOAS);
  if (S.conf >= CONF_VAGA) return daMelhorParaPior.slice(SELECOES_BOAS);
  return [];
}
// A Copa do Mundo é em toda temporada, depois da última rodada da liga.
// S.convitesSel guarda até duas seleções que chamaram; S.selecao, a que o técnico aceitou
function geraConvitesDaSelecao() {
  if (!S.sel || S.fim || S.selecao || S.rodada !== RODADA_SELECAO) return;
  S.convitesSel = mistura(selecoesInteressadas()).slice(0, 2);
}
// O técnico continua no clube e passa a dirigir também a seleção
const aceitaSelecao = id => { S.selecao = id; S.convitesSel = []; };
const recusaSelecoes = () => { S.convitesSel = []; };

// Jovem que surge no país, com nome inventado. Chega cru e cresce até o potencial, que depende do nível do país
function revelaNaSelecao(id, pos) {
  const { base, jog } = S.sel[id], [nomes, sobrenomes] = nomesDoPais[id], usados = new Set(elencoDaSelecao(id).map(j => j.n));
  let n; do n = sorteia(nomes) + ' ' + sorteia(sobrenomes); while (usados.has(n) && Math.random() < .99);
  const pot = Math.round(limita(base + (Math.random() < .2 ? rnd(2, 6) : rnd(-5, 3)), 60, FORCA_MAX));
  jog.push({ n, pos, f:Math.max(55, Math.round(pot - rnd(8, 15))), nasc:S.ano - Math.floor(rnd(18, 21)), pot });
}

// Todos envelhecem como nos clubes. Quem para dá lugar a um jovem da mesma posição
function envelheceSelecoes() {
  for (const id in S.sel) {
    const pais = S.sel[id];
    pais.jog.forEach(evolui);
    const param = pais.jog.filter(vaiParar);
    pais.jog = pais.jog.filter(j => !param.includes(j));
    param.forEach(j => revelaNaSelecao(id, j.pos));
    // Quem jogava num clube e parou também faz falta. Garoto da base ainda fraco não conta
    const prontos = elencoDaSelecao(id).filter(j => j.f >= pais.base - 12);
    for (const pos of POS) for (let k = prontos.filter(j => j.pos === pos).length; k < MINIMO_SEL[pos]; k++) revelaNaSelecao(id, pos);
  }
}

// Técnico estreante só começa na Série B, e não nos clubes grandes demais para ela
const podeComecar = c => c.serie === 'B' && c.base < NIVEL_INICIAL;
const daSerie = serie => Object.keys(S.clubes).filter(id => S.clubes[id].serie === serie);
// Meta da diretoria: um pouco abaixo da posição que a força do elenco sugere dentro da série
function metaDe(id) {
  const ordem = daSerie(S.clubes[id].serie).sort((a, b) => forca(b) - forca(a));
  return limita(ordem.indexOf(id) + 3, 1, 16);
}

const novaLinha = () => ({ p:0, j:0, v:0, e:0, d:0, gp:0, gc:0, u:[] });
function iniciaTemporada() {
  const ids = Object.keys(S.clubes);
  S.rodada = 0; S.fim = null; S.convites = []; S.semTecnico = []; S.demissoes = {}; S.propostas = []; S.recusas = {};
  S.tab = {}; ids.forEach(i => S.tab[i] = novaLinha());
  // As duas séries jogam juntas: cada rodada tem os 10 jogos da A e os 10 da B
  const a = montaTabela(daSerie('A')), b = montaTabela(daSerie('B'));
  S.jogos = a.map((jogos, r) => [...jogos, ...b[r]]); S.res = [];
  Object.values(S.jog).forEach(j => Object.assign(j, { en:100, am:0, susp:0, amLib:0, suspLib:0, les:0, gols:0, jogos:0 }));
  S.tv = Object.fromEntries(ids.map(i => [i, elenco(i).reduce((s, j) => s + salario(j), 0) * .62]));
  S.meta = metaDe(S.meu);
  S.titulares = escalaAuto(S.meu, S.formacao);
  S.lib = daSerie('L').length ? criaCopa(S.classificados) : null;
}

// Turno e returno pelo método do círculo
function montaTabela(ids) {
  const v = [...ids].sort(() => Math.random() - .5), n = v.length, turno = [];
  for (let r = 0; r < n - 1; r++) {
    const jogos = [];
    for (let i = 0; i < n / 2; i++) {
      const a = v[i], b = v[n - 1 - i];
      jogos.push((i === 0 ? r % 2 : i % 2) ? [b, a] : [a, b]);
    }
    turno.push(jogos);
    v.splice(1, 0, v.pop());
  }
  return [...turno, ...turno.map(j => j.map(([a, b]) => [b, a]))];
}

const elenco = c => Object.values(S.jog).filter(j => j.clube === c);
// Cartões contam separado: am e susp são da liga (e da Copa do Mundo), amLib e suspLib são da Libertadores.
// Quem é expulso numa competição só fica fora do próximo jogo dela. Já a lesão vale para todas
const suspenso = j => !!(!noMundial() && temDiaDeCopa() ? j.suspLib : j.susp); // no próximo jogo do calendário
const apto = j => !suspenso(j) && !j.les;
const rende = j => j.f * (.8 + .2 * j.en / 100);
const forca = c => media(elenco(c).sort((a, b) => b.f - a.f).slice(0, 14).map(j => j.f));
const vagas = f => ['GOL', ...FORMACOES[f].flatMap((n, i) => Array(n).fill(POS[i + 1]))];

// Nota para escalar sozinho: quem está abaixo de 85 de energia perde pontos, para descansar.
// O desconto para de crescer em 70: entre dois cansados, joga quem rende mais
const notaParaJogar = j => rende(j) - limita(85 - j.en, 0, 15) * .5;

function escalaAuto(clube, formacao) {
  const livres = elenco(clube).filter(apto).sort((a, b) => notaParaJogar(b) - notaParaJogar(a)), usados = new Set();
  const onze = vagas(formacao).map(pos => {
    const j = livres.find(x => x.pos === pos && !usados.has(x.id));
    if (j) usados.add(j.id);
    return j ? j.id : null;
  });
  return onze.map(id => {
    if (id) return id;
    const j = livres.find(x => !usados.has(x.id));
    if (!j) return null;
    usados.add(j.id); return j.id;
  });
}

// Arruma os mesmos jogadores em outra formação, sem escolher ninguém de fora
function encaixa(onze, formacao) {
  const vs = vagas(formacao), novo = vs.map(() => null);
  novo[0] = onze[0]; // o goleiro não muda
  const linha = onze.slice(1).filter(Boolean).map(id => S.jog[id]).sort((a, b) => rende(b) - rende(a));
  // Primeiro, cada um na sua posição, começando pelos que rendem mais
  const sobra = linha.filter(j => {
    const v = vs.findIndex((pos, i) => i > 0 && pos === j.pos && !novo[i]);
    if (v < 0) return true;
    novo[v] = j.id; return false;
  });
  // Quem sobrou ocupa as vagas livres, da defesa para o ataque
  sobra.sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos)).forEach(j => { novo[novo.findIndex((x, i) => i > 0 && !x)] = j.id; });
  return novo;
}

// ---------- Escalações salvas ----------
// O técnico guarda dois times: S.salva são os titulares e S.reservas, o time para poupar. Cada um tem a sua formação.
// Jogos salvos antigos não têm S.reservas. O jogo nunca troca de time sozinho: só quando o técnico escolhe
const salvaEscalacao = (qual = 'titulares') => { S[qual === 'reservas' ? 'reservas' : 'salva'] = { formacao:S.formacao, titulares:[...S.titulares] }; };
const doClube = ids => ids.map(i => S.jog[i] && S.jog[i].clube === S.meu ? i : null);

// Quem está vendido, machucado ou suspenso dá lugar ao melhor disponível. O time salvo não muda, então ele volta quando puder.
// evita: quem só entra se não houver outro, para os titulares descansarem de verdade
function completaTime({ formacao, titulares }, evita = []) {
  const vs = vagas(formacao), onze = doClube(titulares).map(id => id && apto(S.jog[id]) ? id : null);
  onze.forEach((id, i) => {
    if (id) return;
    const nota = j => rendeNaVaga(j, vs[i]) - (evita.includes(j.id) ? 20 : 0);
    const entra = elenco(S.meu).filter(j => apto(j) && !onze.includes(j.id)).sort((a, b) => nota(b) - nota(a))[0];
    onze[i] = entra ? entra.id : null;
  });
  return { formacao, titulares:onze };
}
// O time pronto para entrar em campo. Sem reservas salvas, o jogo monta: ninguém dos titulares, na mesma formação
function timeSalvo(qual) {
  if (qual === 'titulares') return S.salva ? completaTime(S.salva) : null;
  const base = S.salva || { formacao:S.formacao, titulares:S.titulares };
  return completaTime(S.reservas || { formacao:base.formacao, titulares:base.titulares.map(() => null) }, base.titulares);
}
function usaEscalacao(qual) {
  const time = timeSalvo(qual);
  if (!time) return false;
  if (!S.salva) salvaEscalacao(); // foi para as reservas sem ter salvo os titulares: guarda, para poder voltar
  Object.assign(S, time); return true;
}
// Quanto o time rende hoje, já contando o cansaço e quem joga fora de posição
const rendimento = onze => Math.round(media(onze.map((id, i) => id ? rendeNaVaga(S.jog[id], vagas(S.formacao)[i]) : 0)));

function problemasEscalacao() {
  const js = S.titulares.map(i => S.jog[i]);
  if (js.some(j => !j || j.clube !== S.meu)) return 'Tem vaga vazia no time.';
  const fora = js.filter(j => !apto(j));
  return fora.length ? fora.map(j => j.n).join(', ') + (fora.length > 1 ? ' não podem' : ' não pode') + ' jogar esta rodada.' : '';
}

const rendeNaVaga = (j, pos) => rende(j) - (j.pos === pos ? 0 : (j.pos === 'GOL' || pos === 'GOL') ? 35 : 7);

// 3 vitórias seguidas embalam e 3 derrotas abatem. Com 5 derrotas a torcida cobra, e o time entra com mais força,
// se tiver pernas para isso. Quem não joga a liga (seleções e clubes de fora) não tem fase
function faseDoTime(clube, onze) {
  const u = ((S.tab[clube] || {}).u || []).join('');
  if (u.endsWith('DDDDD')) return media(onze.filter(Boolean).map(id => S.jog[id].en)) >= ENERGIA_PARA_REAGIR ? 'pressionado' : 'abatido';
  return u.endsWith('VVV') ? 'embalado' : u.endsWith('DDD') ? 'abatido' : '';
}

function montaLado(clube) {
  const eu = clube === S.meu;
  const formacao = eu ? S.formacao : sorteia(['4-3-3', '4-4-2', '4-3-3', '3-5-2', '4-5-1']);
  const onze = eu ? [...S.titulares] : escalaAuto(clube, formacao);
  return { clube, formacao, estilo:eu ? S.estilo : 'eq', vagas:vagas(formacao), onze, fase:faseDoTime(clube, onze), jogou:new Set(onze), g:0, trocas:0, expulsos:[], machucados:[], amarelos:[] };
}

function setores(l) {
  const s = { GOL:[], DEF:[], MEI:[], ATA:[] };
  l.onze.forEach((id, i) => { if (id) s[l.vagas[i]].push(rendeNaVaga(S.jog[id], l.vagas[i])); });
  const [d, m, a] = FORMACOES[l.formacao], falta = 11 - l.onze.filter(Boolean).length;
  const med = p => s[p].length ? media(s[p]) : 45, fase = FASES_DO_TIME[l.fase] || 0;
  return {
    ata: med('ATA') * .55 + med('MEI') * .45 + (a - 2) * 2 + (m - 4) * .8 - falta * 5 + fase,
    def: med('DEF') * .5 + med('GOL') * .3 + med('MEI') * .2 + (d - 4) * 2 + (m - 4) * .8 - falta * 5 + fase
  };
}

function novaPartida([a, b]) { return { a:montaLado(a), b:montaLado(b), min:0, lances:[] }; }

// Joga um minuto e devolve o lance, se houver
function minuto(P) {
  P.min++;
  const A = setores(P.a), B = setores(P.b);
  const ritmo = ESTILOS[P.a.estilo][1] * ESTILOS[P.b.estilo][1];
  const [casa, visita] = P.neutro ? [1.22, 1.22] : [1.38, 1.08]; // o mandante leva vantagem, menos em campo neutro
  const la = casa * Math.exp((A.ata - B.def) / PESO_DA_FORCA) * ritmo, lb = visita * Math.exp((B.ata - A.def) / PESO_DA_FORCA) * ritmo;
  const r = Math.random(), emCampo = l => l.onze.filter(Boolean);
  let e = null;
  const ataque = l => {
    const cand = l.onze.flatMap((id, i) => id ? Array({ GOL:0, DEF:1, MEI:3, ATA:7 }[l.vagas[i]]).fill(id) : []);
    return sorteia(cand.length ? cand : emCampo(l));
  };
  const pa = la / 90, pb = lb / 90;
  if (r < pa + pb) {
    const l = r < pa ? P.a : P.b, id = ataque(l); l.g++;
    e = { t:'gol', l, id };
  } else if (r < pa + pb + .05) {
    const l = Math.random() < la / (la + lb) ? P.a : P.b;
    e = { t:'quase', l, id:ataque(l) };
  } else if (r < pa + pb + .092) {
    const l = Math.random() < .5 ? P.a : P.b, id = sorteia(emCampo(l));
    if (l.amarelos.includes(id) || Math.random() < .025) { l.onze[l.onze.indexOf(id)] = null; l.expulsos.push(id); e = { t:'vermelho', l, id }; }
    else { l.amarelos.push(id); e = { t:'amarelo', l, id }; }
  } else if (r < pa + pb + .0945) {
    const l = Math.random() < .5 ? P.a : P.b, id = sorteia(emCampo(l)), i = l.onze.indexOf(id);
    l.machucados.push(id); l.onze[i] = null; e = { t:'lesao', l, id, vaga:i };
    if (l.clube !== S.meu && l.trocas < MAX_TROCAS) {
      const sub = banco(l).sort((x, y) => rendeNaVaga(y, l.vagas[i]) - rendeNaVaga(x, l.vagas[i]))[0];
      if (sub) { l.onze[i] = sub.id; l.jogou.add(sub.id); l.trocas++; }
    }
  }
  if (e) { e.min = P.min; P.lances.push(e); }
  return e;
}

const banco = l => elenco(l.clube).filter(j => apto(j) && !l.jogou.has(j.id));

function troca(l, vaga, entra) {
  if (l.trocas >= MAX_TROCAS || l.jogou.has(entra)) return false;
  l.onze[vaga] = entra; l.jogou.add(entra); l.trocas++; return true;
}
// Muda a formação com o jogo em andamento: não gasta troca, porque ninguém entra nem sai
function mudaFormacaoNoJogo(l, formacao) { l.onze = encaixa(l.onze, formacao); l.formacao = formacao; l.vagas = vagas(formacao); }
// Uma vaga vazia só pode ser preenchida se o jogador saiu machucado, nunca expulso
const vagasAbertas = l => l.onze.filter(x => !x).length - l.expulsos.length;

function publico(c) {
  const t = S.tab[c.id], forma = t.u.length ? media(t.u.map(x => ({ V:1, E:.5, D:0 }[x]))) : .5;
  const atrai = limita((c.base - 60) / 24, .3, .85) + (forma - .5) * .3;
  return Math.round(c.cap * limita(atrai * (1.75 - c.preco / 80), .05, 1));
}

function lanca(txt, v) { S.clubes[S.meu].caixa += v; S.extrato.unshift({ r:S.rodada + 1, txt, v }); S.extrato.length = Math.min(S.extrato.length, 40); }

// Cansaço, cartões e lesões de um time depois de um jogo, na liga ou na copa
function contaElenco(l, am = 'am', susp = 'susp') {
  for (const j of elenco(l.clube)) {
    if (l.jogou.has(j.id)) {
      j.en = limita(j.en - rnd(13, 21), 30, 100);
      if (idade(j) <= JOVEM && j.f < j.pot && Math.random() < .06) j.f++; // garoto que joga cresce mais rápido
    } else j.en = limita(j.en + 14, 0, 100);
    j.en = limita(j.en + 7, 0, 100);
  }
  l.amarelos.forEach(id => { const j = S.jog[id]; if (l.expulsos.includes(id)) return; j[am] = (j[am] || 0) + 1; if (j[am] >= 3) { j[am] = 0; j[susp] = 1; } });
  l.expulsos.forEach(id => S.jog[id][susp] = 1);
  l.machucados.forEach(id => S.jog[id].les = 1 + Math.floor(rnd(0, 6)));
}
const resultado = (l, o) => l.g > o.g ? 'V' : l.g < o.g ? 'D' : 'E';
const desfalques = (susp = 'susp', onde = '') => elenco(S.meu).flatMap(j => [...(j[susp] ? [`${j.n} está suspenso${onde}.`] : []), ...(j.les ? [j.n + ' machucado: ' + j.les + (j.les > 1 ? ' rodadas.' : ' rodada.')] : [])]);
function bilheteria() { const c = S.clubes[S.meu], p = publico(c); lanca('Bilheteria: ' + p.toLocaleString('pt-BR') + ' pagantes', p * c.preco / 1e6); return p; }

function fechaRodada(partidas) {
  const eu = S.meu, resumo = { itens:[] };
  Object.values(S.jog).forEach(j => { if (j.susp) j.susp--; if (j.les) j.les--; });
  for (const P of partidas) {
    for (const [l, o] of [[P.a, P.b], [P.b, P.a]]) {
      const t = S.tab[l.clube], r = resultado(l, o);
      t.j++; t.gp += l.g; t.gc += o.g; t.p += { V:3, E:1, D:0 }[r]; t[r.toLowerCase()]++;
      t.u.push(r); if (t.u.length > 5) t.u.shift();
      elenco(l.clube).forEach(j => { if (l.jogou.has(j.id)) j.jogos++; });
      contaElenco(l);
      if (l.clube === eu) {
        const dif = forca(o.clube) - forca(eu);
        S.conf += r === 'V' ? 4 + Math.max(0, dif * .4) : r === 'E' ? dif * .3 : -PESO_DERROTA + limita(dif * .3, -2, 2);
        // Só conta a sequência deste técnico, não a crise que ele herdou
        const ps = passagemAtual(), meus = ps.v + ps.e + ps.d + 1;
        if (meus >= 3 && t.u.slice(-3).join('') === 'DDD') S.conf -= PESO_CRISE;
        resumo.r = r;
        if (grandes().includes(S.meu)) ps.grande = jogosEmGrande(ps) + 1;
        ps[r.toLowerCase()]++;
        resumo.itens.push(...desfalques('susp', ' na próxima rodada'));
      }
    }
    P.lances.filter(e => e.t === 'gol').forEach(e => S.jog[e.id].gols++);
  }
  const c = S.clubes[eu], minha = partidas.find(P => P.a.clube === eu || P.b.clube === eu);
  if (minha.a.clube === eu) resumo.publico = bilheteria();
  lanca('Cota de TV e patrocínio', S.tv[eu]);
  lanca('Salários', -elenco(eu).reduce((s, j) => s + salario(j), 0));
  if (c.caixa < 0) { S.conf -= 3; resumo.itens.push('Caixa no vermelho: a diretoria está irritada.'); }
  S.res.push(partidas.map(P => [P.a.clube, P.a.g, P.b.g, P.b.clube]));
  S.rodada++; S.recusas = {};
  if (S.rodada > 5) S.conf += limita((S.meta - posicao(eu)) * .25, -1.5, 1.5);
  S.conf = limita(S.conf, 0, 100);
  geraPropostas();
  S.titulares = doClube(S.titulares);
  if (S.rodada >= RODADAS) S.fim = 'temporada';
  if (S.conf <= CONF_DEMISSAO) S.fim = 'demitido';
  demiteTecnicos();
  geraConvites();
  geraConvitesDaSelecao();
  adiantaCopa();
  return resumo;
}

function classificacao(serie = S.clubes[S.meu].serie) {
  return daSerie(serie).map(id => ({ id, ...S.tab[id], sg:S.tab[id].gp - S.tab[id].gc }))
    .sort((a, b) => b.p - a.p || b.v - a.v || b.sg - a.sg || b.gp - a.gp || S.clubes[a.id].n.localeCompare(S.clubes[b.id].n));
}
const posicao = id => classificacao(S.clubes[id].serie).findIndex(t => t.id === id) + 1;

// ---------- Reputação do técnico ----------
// Vem do que ele já fez na carreira e não zera ao trocar de clube. No Brasil não trava convite nenhum:
// serve para a Europa, que só vai chamar quem está na Série A e já é consolidado.
// 1 Iniciante | 2 Conhecido: cumpriu a meta na Série A | 3 Consolidado: passou por um grande e jogou uma Copa do Mundo
// 4 Elite: consolidado que ganhou um título grande e fez uma boa Copa. É quem os gigantes da Europa vão poder chamar
const grandes = () => daSerie('A').filter(id => GRANDES.includes(id));
// Jogo salvo antigo não contava os jogos em clube grande: valem todos os da passagem, se o clube é grande hoje
const jogosEmGrande = p => p.grande ?? (grandes().includes(p.clube) ? p.v + p.e + p.d : 0);
const TITULOS_GRANDES = ['A', 'L', 'M']; // Série A, Libertadores e Copa do Mundo
// Boa Copa: chegou pelo menos até onde se esperava da seleção. Copa salva sem essa conta: das quartas em diante
const boaCopa = c => c.boa ?? c.foi >= 3;
const cumpriuNaA = () => S.clubes[S.meu].serie === 'A' && posicao(S.meu) <= S.meta;
function reputacao() {
  const tec = S.tecnico, jogos = tec.passagens.reduce((s, p) => s + jogosEmGrande(p), 0);
  const meta = !!tec.metas || jogos > 0 || grandes().includes(S.meu) || S.titulos.some(t => t.serie === 'A') || (S.fim === 'temporada' && !S.campanhaFechada && cumpriuNaA());
  const grande = jogos >= JOGOS_NO_GRANDE, copa = (S.copas || []).length > 0;
  const titulo = S.titulos.some(t => TITULOS_GRANDES.includes(t.serie)), boa = (S.copas || []).some(boaCopa);
  const nivel = !meta ? 1 : !(grande && copa) ? 2 : !(titulo && boa) ? 3 : 4;
  return { nivel, jogos, grande, copa, titulo, boa };
}

// Clubes que podem chamar o técnico: na Série B, qualquer um da A, até os grandes; na Série A, os mais fortes que o clube atual
function clubesInteressados() {
  const eu = S.meu, daA = daSerie('A').filter(id => id !== eu).sort((a, b) => forca(a) - forca(b));
  if (S.clubes[eu].serie === 'B') return daA;
  const acima = daA.filter(id => forca(id) > forca(eu));
  return acima.length >= MAX_CONVITES ? acima : daA.slice(-3); // já está no topo: só os maiores interessam
}

// Os outros clubes também demitem: poucos pontos nos últimos 5 jogos e abaixo da meta.
// S.semTecnico tem quem demitiu nesta rodada; S.demissoes guarda a rodada, para o técnico novo ter tempo de trabalhar
function demiteTecnicos() {
  S.demissoes = S.demissoes || {}; S.semTecnico = []; // jogos salvos antigos não têm esses campos
  if (S.fim) return;
  for (const serie of ['A', 'B']) classificacao(serie).forEach((t, i) => {
    const pontos = t.u.reduce((s, r) => s + { V:3, E:1, D:0 }[r], 0), recente = S.rodada - (S.demissoes[t.id] ?? -99) < 8;
    if (t.id === S.meu || t.u.length < 5 || recente || pontos > 3 || i + 1 <= metaDe(t.id)) return;
    if (Math.random() < .15) { S.semTecnico.push(t.id); S.demissoes[t.id] = S.rodada; }
  });
}

// Clubes sem técnico que topariam o seu nome: nem muito abaixo do seu, nem bons demais para a sua confiança
const procurando = () => Object.keys(S.demissoes || {}).filter(id => id !== S.meu && S.rodada - S.demissoes[id] < VAGA_ABERTA);
const vagasParaMim = () => [...new Set([...S.semTecnico, ...procurando()])].filter(id => {
  const dif = forca(id) - forca(S.meu);
  return dif >= -6 && dif <= 1 + (S.conf - CONF_VAGA) / 10;
});

// S.convites guarda os clubes que chamaram (de um a MAX_CONVITES); S.espera conta as rodadas até poder chegar outro convite
function geraConvites() {
  S.espera = Math.max(0, (S.espera || 0) - 1); // jogos salvos antigos não têm esse campo
  if (S.fim || S.espera || S.conf < CONF_VAGA || RODADAS - S.rodada < FIM_CONVITE) return;
  if (S.conf < CONF_CONVITE) {
    S.convites = mistura(vagasParaMim()).slice(0, MAX_CONVITES);
    if (S.convites.length) S.espera = ESPERA_CONVITE;
    return;
  }
  S.convites = mistura(clubesInteressados()).slice(0, MAX_CONVITES); S.espera = ESPERA_CONVITE;
}
const recusaConvites = () => { S.convites = []; };

// Quem compra: um dos 12 clubes com vaga no elenco e força mais parecida com a do jogador
const comprador = j => sorteia(Object.keys(S.clubes).filter(c => c !== S.meu && elenco(c).length < MAX_ELENCO).sort((a, b) => Math.abs(forca(a) - j.f) - Math.abs(forca(b) - j.f)).slice(0, 12));
// Às vezes um clube quer alguém do seu time e paga acima do valor. A proposta vale por duas rodadas
function geraPropostas() {
  S.propostas = S.propostas.filter(p => p.ate > S.rodada && S.jog[p.j].clube === S.meu);
  for (const j of elenco(S.meu)) {
    if (S.propostas.some(p => p.j === j.id)) continue;
    if (Math.random() < .008) {
      const quem = comprador(j);
      if (!quem) continue;
      S.propostas.push({ j:j.id, c:quem, v:Math.round(valor(j) * rnd(1.15, 1.6) * 10) / 10, ate:S.rodada + 2 });
    }
  }
}

function vende(p) {
  if (elenco(S.meu).length <= MIN_ELENCO) return 'Seu elenco já está no mínimo de ' + MIN_ELENCO + ' jogadores.';
  const j = S.jog[p.j];
  if (j.pos === 'GOL' && elenco(S.meu).filter(x => x.pos === 'GOL').length < 2) return 'Você ficaria sem goleiro.';
  j.clube = p.c; lanca('Venda de ' + j.n, p.v);
  S.propostas = S.propostas.filter(x => x.j !== p.j);
  S.titulares = S.titulares.map(i => i === j.id ? null : i);
  return '';
}

// Venda na hora, pelo valor do jogador. Devolve o motivo se não puder
function vendeAgora(id) {
  const j = S.jog[id], c = j && j.clube === S.meu && comprador(j);
  return c ? vende({ j:j.id, c, v:valor(j) }) : 'Nenhum clube tem vaga no elenco agora.';
}

// Preço pedido: titular importante custa mais caro
function pedida(j) {
  const rank = elenco(j.clube).sort((a, b) => b.f - a.f).findIndex(x => x.id === j.id);
  return Math.round(valor(j) * (rank < 5 ? 1.6 : rank < 12 ? 1.35 : 1.1) * 10) / 10;
}

function oferta(id, v) {
  const j = S.jog[id], c = S.clubes[S.meu];
  if (!(v > 0)) return { ok:false, txt:'Digite um valor.' };
  if (S.recusas[id] >= 2) return { ok:false, txt:'O clube encerrou a conversa. Tente na próxima rodada.' };
  if (v > c.caixa) return { ok:false, txt:'Você não tem esse dinheiro em caixa.' };
  if (elenco(S.meu).length >= MAX_ELENCO) return { ok:false, txt:'Elenco cheio: o máximo é ' + MAX_ELENCO + '.' };
  const deles = elenco(j.clube);
  if (deles.length <= MIN_ELENCO || deles.filter(x => x.pos === j.pos).length <= (j.pos === 'GOL' ? 1 : 4)) return { ok:false, txt:'O clube não tem reposição e não vende agora.' };
  if (v >= pedida(j) * rnd(.86, 1)) {
    lanca('Compra de ' + j.n, -v); j.clube = S.meu;
    return { ok:true, txt:j.n + ' é seu! Já pode ser escalado.' };
  }
  S.recusas[id] = (S.recusas[id] || 0) + 1;
  return { ok:false, txt:S.recusas[id] >= 2 ? 'Recusado de novo. Agora só na próxima rodada.' : 'Oferta recusada. Você tem mais uma tentativa.' };
}

const custoObra = 6, lugaresObra = 2000;
function ampliaEstadio() {
  const c = S.clubes[S.meu];
  if (c.caixa < custoObra) return false;
  lanca('Obra: mais ' + lugaresObra.toLocaleString('pt-BR') + ' lugares', -custoObra); c.cap += lugaresObra; return true;
}

// Título, premiação e confiança: sempre do clube que o usuário comandou no campeonato
function fechaCampanha() {
  const pos = posicao(S.meu), serie = S.clubes[S.meu].serie;
  if (pos === 1) { S.titulos.push({ ano:S.ano, serie }); passagemAtual().titulos.push(S.ano); }
  if (cumpriuNaA()) S.tecnico.metas = (S.tecnico.metas || 0) + 1;
  lanca('Premiação: ' + pos + 'º lugar', premioDaLiga(serie, pos));
  S.conf = limita(S.conf + (S.meta - pos) * 2, 35, 85);
  S.campanhaFechada = true;
}

// Título que ainda não teve festa: { serie, ano, n }, em que n diz qual é na carreira. S.festas guarda os já comemorados.
// O da liga só entra em S.titulos na virada do ano, por isso é conferido pela tabela
function tituloSemFesta() {
  const falta = serie => !(S.festas || []).includes(serie + S.ano), i = S.titulos.findIndex(t => t.ano === S.ano && falta(t.serie)), serie = S.clubes[S.meu].serie;
  if (i >= 0) return { ...S.titulos[i], n:i + 1 };
  return S.fim === 'temporada' && !S.campanhaFechada && posicao(S.meu) === 1 && falta(serie) ? { serie, ano:S.ano, n:S.titulos.length + 1 } : null;
}
const festeja = t => { S.festas = [...(S.festas || []), t.serie + t.ano]; };

// Os 4 últimos da A trocam de lugar com os 4 primeiros da B
function trocaDeSerie() {
  const a = classificacao('A').map(t => t.id), b = classificacao('B').map(t => t.id), sobem = b.slice(0, SOBEM), caem = a.slice(-SOBEM);
  S.classificados = a.slice(0, VAGAS_LIB);
  S.ultima = { ano:S.ano, campeaoA:a[0], campeaoB:b[0], sobem, caem, campeaoLib:S.lib && S.lib.campeao };
  sobem.forEach(id => S.clubes[id].serie = 'A');
  caem.forEach(id => S.clubes[id].serie = 'B');
}

function viraTemporada() {
  if (!S.campanhaFechada) fechaCampanha(); // quem trocou de clube depois da última rodada já fechou em assume()
  S.campanhaFechada = false;
  while (S.lib && !S.lib.campeao) simulaDiaDaCopa();
  trocaDeSerie();
  S.selecao = null; S.convitesSel = []; S.posCopa = null; // cada convite vale para uma Copa
  S.ano++; passaOAno(); iniciaTemporada();
}
const vagasDeEmprego = () => Object.keys(S.clubes).filter(c => c !== S.meu && S.clubes[c].serie !== 'L').sort((a, b) => forca(a) - forca(b)).slice(0, 8).sort(() => Math.random() - .5).slice(0, 3);
function assume(id) {
  const fim = S.rodada >= RODADAS;
  if (fim && !S.campanhaFechada) fechaCampanha(); // antes de trocar S.meu, para valer o clube antigo
  // Foi demitido, arrumou clube e trocou de novo depois da Copa: a passagem que nem começou não conta
  const p = passagemAtual(); if (p.ano > S.ano && !(p.v + p.e + p.d)) S.tecnico.passagens.pop();
  S.meu = id; S.conf = 50; S.fim = fim ? 'temporada' : null; S.convites = []; S.espera = ESPERA_CONVITE; S.propostas = []; S.recusas = {}; S.extrato = [];
  S.meta = metaDe(id);
  S.titulares = escalaAuto(id, S.formacao); S.salva = null; S.reservas = null;
  S.tecnico.passagens.push(novaPassagem(id, fim ? S.ano + 1 : S.ano));
  adiantaCopa(); // o clube novo pode estar fora da copa
}

// ---------- Libertadores: mata-mata com 16 clubes ----------
const VAGAS_LIB = 4; // quantos da Série A se classificam para o ano seguinte
const FASES = ['Oitavas de final', 'Quartas de final', 'Semifinal', 'Final'];
const DATAS_LIB = [14, 16, 20, 22, 26, 28, 33]; // depois de qual rodada da liga cai cada dia: ida e volta de cada fase, e a final
const PREMIO_FASE = [3, 4, 6, 8], PREMIO_LIB = 50; // em milhões: por chegar a cada fase, e pelo título

const mistura = v => { const r = [...v]; for (let i = r.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [r[i], r[k]] = [r[k], r[i]]; } return r; };
// Confronto: a joga em casa primeiro. jogos guarda [gols de a, gols de b] de cada partida
const confronto = ([a, b]) => ({ a, b, jogos:[], pen:null, passa:null });

function criaCopa(classificados) {
  const brasil = classificados || daSerie('A').sort((x, y) => forca(y) - forca(x)).slice(0, VAGAS_LIB), fora = mistura(daSerie('L'));
  // Nas oitavas os brasileiros não se enfrentam: cada um pega um clube de fora
  const pares = brasil.map(id => [id, fora.pop()]);
  while (fora.length) pares.push([fora.pop(), fora.pop()]);
  if (brasil.includes(S.meu)) lanca('Libertadores: vaga nas oitavas', PREMIO_FASE[0]);
  return { ano:S.ano, dia:0, fases:[mistura(pares).map(p => confronto(mistura(p)))], campeao:null };
}

const faseDaCopa = () => S.lib.fases.length - 1;
const confrontosDaVez = () => S.lib.fases[faseDaCopa()];
const meuConfronto = () => S.lib && !S.lib.campeao ? confrontosDaVez().find(c => c.a === S.meu || c.b === S.meu) : null;
const temDiaDeCopa = () => !!S.lib && !S.lib.campeao && S.rodada >= DATAS_LIB[S.lib.dia];
const copaAgora = () => temDiaDeCopa() && !!meuConfronto(); // o próximo jogo do usuário é da copa

function partidasDaCopa() {
  const final = faseDaCopa() === FASES.length - 1;
  // Os clubes de fora jogam a liga deles, então também chegam com algum cansaço
  confrontosDaVez().flatMap(c => [c.a, c.b]).filter(id => S.clubes[id].serie === 'L').flatMap(elenco).forEach(j => { j.en = rnd(75, 100); });
  return confrontosDaVez().map(c => {
    const volta = c.jogos.length === 1, P = novaPartida(volta ? [c.b, c.a] : [c.a, c.b]);
    return Object.assign(P, { copa:c, volta, decide:volta || final, neutro:final });
  });
}

// Gols somados de cada lado da partida, contando o jogo de ida
function placarSomado(P) {
  const [ga, gb] = P.copa.jogos[0] || [0, 0];
  return P.volta ? [P.a.g + gb, P.b.g + ga] : [P.a.g, P.b.g];
}
const vaiAosPenaltis = P => P.decide && placarSomado(P)[0] === placarSomado(P)[1];

// Guarda o placar no confronto e, se for o jogo que decide, quem passa
function registraConfronto(P) {
  const c = P.copa;
  if (P.decide) {
    let [x, y] = placarSomado(P);
    if (x === y) { const pen = P.pen || simulaPenaltis(P); c.pen = P.volta ? [pen[1], pen[0]] : pen; [x, y] = pen; }
    c.passa = x > y ? P.a.clube : P.b.clube;
  }
  c.jogos.push(P.volta ? [P.b.g, P.a.g] : [P.a.g, P.b.g]);
}
// O vencedor do jogo 0 pega o do jogo 1, o do 2 pega o do 3, e assim por diante
const proximaFase = passam => Array.from({ length:passam.length / 2 }, (_, i) => confronto(mistura([passam[i * 2], passam[i * 2 + 1]])));

function fechaDiaDaCopa(partidas) {
  const resumo = { itens:[] }, fase = faseDaCopa();
  for (const P of partidas) {
    const c = P.copa, lados = [P.a, P.b];
    lados.flatMap(l => elenco(l.clube)).forEach(j => { if (j.suspLib) j.suspLib--; if (j.les) j.les--; }); // lesão conta em qualquer jogo
    lados.forEach(l => contaElenco(l, 'amLib', 'suspLib'));
    registraConfronto(P);
    const eu = lados.find(l => l.clube === S.meu);
    if (!eu) continue;
    resumo.r = resultado(eu, lados.find(l => l !== eu));
    passagemAtual()[resumo.r.toLowerCase()]++;
    S.conf += { V:3, E:0, D:-2 }[resumo.r];
    if (P.a === eu && !P.neutro) resumo.publico = bilheteria();
    if (P.decide) { resumo.passou = c.passa === S.meu; S.conf += resumo.passou ? 5 : -4; }
    resumo.itens.push(...desfalques('suspLib', ' no próximo jogo da Libertadores'));
  }
  S.lib.dia++;
  if (partidas[0].decide) {
    const passam = confrontosDaVez().map(c => c.passa), meu = passam.includes(S.meu);
    if (passam.length === 1) {
      S.lib.campeao = passam[0];
      if (meu) { S.titulos.push({ ano:S.ano, serie:'L' }); passagemAtual().titulos.push(S.ano); lanca('Campeão da Libertadores', PREMIO_LIB); S.conf += 15; resumo.campeao = true; }
    } else {
      S.lib.fases.push(proximaFase(passam));
      if (meu) lanca('Libertadores: ' + FASES[fase + 1], PREMIO_FASE[fase + 1]);
    }
  }
  S.conf = limita(S.conf, 0, 100);
  if (resumo.r && S.conf <= CONF_DEMISSAO) S.fim = 'demitido';
  adiantaCopa();
  return resumo;
}

function simulaDiaDaCopa() {
  const ps = partidasDaCopa();
  for (let i = 0; i < 90; i++) ps.forEach(minuto);
  fechaDiaDaCopa(ps);
}
// Sem o clube do usuário, a copa anda sozinha quando chega a data
function adiantaCopa() { if (temDiaDeCopa() && !meuConfronto()) simulaDiaDaCopa(); }

// Jogo salvo antes de os cartões serem separados: se o último jogo foi da Libertadores, as suspensões vieram dela
function separaCartoes() {
  const js = Object.values(S.jog), dia = S.lib ? S.lib.dia - 1 : -1;
  if (js.some(j => j.suspLib !== undefined)) return;
  const fase = dia >= 0 && S.rodada === DATAS_LIB[dia] ? S.lib.fases[dia >> 1] : [], daLib = new Set(fase.flatMap(c => [c.a, c.b]));
  js.forEach(j => { j.amLib = 0; j.suspLib = 0; if (j.susp && daLib.has(j.clube)) { j.suspLib = j.susp; j.susp = 0; } });
}

// Jogos salvos antes da Libertadores: entram os clubes de fora. Se a data das oitavas já passou, a copa começa no ano seguinte
function completaCopa(clubes) {
  const faltam = clubes.filter(c => !S.clubes[c.id]);
  faltam.forEach(insereClube);
  faltam.forEach(c => { S.tab[c.id] = novaLinha(); S.tv[c.id] = 0; });
  if (S.lib === undefined) S.lib = S.rodada < DATAS_LIB[0] ? criaCopa() : null;
}

// ---------- Copa do Mundo: 48 seleções em 12 grupos de 4 ----------
// Durante a Copa o jogo troca de mundo: S.clubes, S.jog e o time do técnico passam a ser os das seleções, e os do
// clube ficam guardados em S.mundial.outro. Assim a partida e a escalação funcionam iguais nos dois.
// Os jogadores são cópias: cansaço, cartão e lesão da Copa não voltam para o clube
const DO_MUNDO = ['clubes', 'jog', 'meu', 'titulares', 'formacao', 'estilo', 'salva', 'reservas', 'fim'];
const JOGOS_DO_GRUPO = [[[0, 1], [2, 3]], [[0, 2], [3, 1]], [[3, 0], [1, 2]]]; // quem pega quem em cada um dos 3 dias
const MELHORES_TERCEIROS = 8;
const FASES_COPA = ['16 avos de final', ...FASES];
const noMundial = () => !!S.mundial;
function trocaDeMundo() { for (const k of DO_MUNDO) [S[k], S.mundial.outro[k]] = [S.mundial.outro[k], S[k]]; }

function comecaMundial() {
  const clubes = {}, jog = {}; let id = 0;
  for (const pais in S.sel) {
    clubes[pais] = { ...dadosDoPais[pais], base:Math.round(forcaDaSelecao(pais)) };
    for (const { n, pos, f, nasc, pot } of convocados(pais)) jog[++id] = { id, n, pos, f, nasc, pot, clube:pais, en:100, am:0, susp:0, les:0, gols:0, jogos:0 };
  }
  // Sorteio: 4 potes por força, e cada grupo recebe uma seleção de cada pote
  const ordem = Object.keys(clubes).sort((a, b) => forcaDaSelecao(b) - forcaDaSelecao(a)), potes = [0, 1, 2, 3].map(p => mistura(ordem.slice(p * 12, p * 12 + 12)));
  const grupos = Array.from({ length:12 }, (_, g) => potes.map(pote => pote[g]));
  S.mundial = { ano:S.ano, jogos:[], fases:[], campeao:null, grupos, outro:{ clubes, jog, meu:S.selecao, titulares:[], formacao:'4-3-3', estilo:'eq', salva:null, reservas:null, fim:null } };
  trocaDeMundo();
  S.titulares = escalaAuto(S.meu, S.formacao);
}
const grupoDe = id => S.mundial.grupos.find(g => g.includes(id));
const diaDoMundial = () => S.mundial.jogos.length; // 0, 1 ou 2; com 3, a fase de grupos acabou

// O confronto do técnico na fase atual do mata-mata, se ele ainda está na Copa
const faseDoMundial = () => S.mundial.fases[S.mundial.fases.length - 1];
const meuMataMata = () => S.mundial.fases.length ? faseDoMundial().find(c => [c.a, c.b].includes(S.meu)) : null;

// 16 avos: 8 primeiros pegam os terceiros, 4 primeiros pegam segundos, e os outros segundos jogam entre si.
// Sorteia de novo até ninguém repetir um adversário do próprio grupo
function comecaMataMata() {
  const tabelas = S.mundial.grupos.map(g => classificaGrupo(g).map(t => t.id)), terceiros = terceirosQuePassam();
  let pares;
  do {
    const primeiros = mistura(tabelas.map(t => t[0])), segundos = mistura(tabelas.map(t => t[1])), resto = [...mistura(terceiros), ...segundos.splice(0, 4)];
    pares = [...primeiros.map((id, i) => [id, resto[i]]), ...[0, 2, 4, 6].map(i => [segundos[i], segundos[i + 1]])];
  } while (pares.some(([a, b]) => grupoDe(a) === grupoDe(b)));
  S.mundial.fases = [mistura(pares).map(p => confronto(mistura(p)))];
}

function partidasDoMundial() {
  if (S.mundial.fases.length) return faseDoMundial().map(c => Object.assign(novaPartida([c.a, c.b]), { copa:c, volta:false, decide:true, neutro:true }));
  const meu = grupoDe(S.meu), grupos = [meu, ...S.mundial.grupos.filter(g => g !== meu)]; // o grupo do técnico vem primeiro
  return grupos.flatMap(g => JOGOS_DO_GRUPO[diaDoMundial()].map(([a, b]) => Object.assign(novaPartida([g[a], g[b]]), { neutro:true })));
}

// Desempate: pontos, saldo e gols feitos. agora são os placares de um dia que ainda não acabou
const ordemDoGrupo = (a, b) => b.p - a.p || b.sg - a.sg || b.gp - a.gp || S.clubes[a.id].n.localeCompare(S.clubes[b.id].n);
function classificaGrupo(grupo, agora = []) {
  const linhas = Object.fromEntries(grupo.map(id => [id, { id, ...novaLinha(), sg:0 }]));
  for (const [a, ga, gb, b] of [...S.mundial.jogos.flat(), ...agora]) if (linhas[a]) for (const [id, fez, levou] of [[a, ga, gb], [b, gb, ga]]) {
    const t = linhas[id], r = fez > levou ? 'V' : fez < levou ? 'D' : 'E';
    t.j++; t.gp += fez; t.gc += levou; t.sg += fez - levou; t.p += { V:3, E:1, D:0 }[r]; t[r.toLowerCase()]++; t.u.push(r);
  }
  return Object.values(linhas).sort(ordemDoGrupo);
}
// Passam os 2 primeiros de cada grupo e os 8 melhores terceiros: 32 seleções
const terceirosQuePassam = () => S.mundial.grupos.map(g => classificaGrupo(g)[2]).sort(ordemDoGrupo).slice(0, MELHORES_TERCEIROS).map(t => t.id);
const passaramDoGrupo = () => [...S.mundial.grupos.flatMap(g => classificaGrupo(g).slice(0, 2).map(t => t.id)), ...terceirosQuePassam()];

function fechaDiaDoMundial(partidas) {
  const resumo = { itens:[] };
  Object.values(S.jog).forEach(j => { if (j.susp) j.susp--; if (j.les) j.les--; });
  for (const P of partidas) {
    for (const l of [P.a, P.b]) { l.jogou.forEach(id => { if (id) S.jog[id].jogos++; }); contaElenco(l); }
    P.lances.filter(e => e.t === 'gol').forEach(e => S.jog[e.id].gols++);
    if (P.a.clube === S.meu) resumo.r = resultado(P.a, P.b);
    if (P.b.clube === S.meu) resumo.r = resultado(P.b, P.a);
  }
  resumo.itens.push(...desfalques());
  if (S.mundial.fases.length) {
    partidas.forEach(registraConfronto);
    const passam = faseDoMundial().map(c => c.passa);
    resumo.passou = passam.includes(S.meu);
    if (passam.length > 1) S.mundial.fases.push(proximaFase(passam));
    else {
      S.mundial.campeao = passam[0];
      if (resumo.passou) { S.titulos.push({ ano:S.ano, serie:'M', selecao:S.clubes[S.meu].n }); resumo.campeao = true; }
    }
  } else {
    S.mundial.jogos.push(partidas.map(P => [P.a.clube, P.a.g, P.b.g, P.b.clube]));
    if (diaDoMundial() === JOGOS_DO_GRUPO.length) { comecaMataMata(); resumo.passou = !!meuMataMata(); }
  }
  if (S.mundial.campeao || resumo.passou === false) S.fim = 'copa'; // acabou para o técnico
  if (S.fim) while (!S.mundial.campeao) simulaDiaDoMundial(); // o resto da Copa anda sozinho
  return resumo;
}
function simulaDiaDoMundial() {
  const ps = partidasDoMundial();
  for (let i = 0; i < 90; i++) ps.forEach(minuto);
  return fechaDiaDoMundial(ps);
}
// Jogos salvos quando a Copa só tinha a fase de grupos
function completaMundial() {
  if (S.mundial.fases) return;
  S.mundial.fases = []; S.mundial.campeao = null;
  if (diaDoMundial() < JOGOS_DO_GRUPO.length) return;
  comecaMataMata(); S.fim = meuMataMata() ? null : 'copa';
  if (S.fim) while (!S.mundial.campeao) simulaDiaDoMundial();
}

// Até onde a seleção foi: 0 é cair no grupo, 1 é cair nos 16 avos... 5 é o vice e 6 o título
const campanhaNaCopa = () => S.mundial.campeao === S.meu ? 6 : S.mundial.fases.filter(f => f.some(c => [c.a, c.b].includes(S.meu))).length;
// O que se espera dela pela força: as 4 melhores na semifinal, as 8 nas quartas, as 16 nas oitavas e as 32 fora do grupo
function esperadoNaCopa() {
  const lugar = Object.values(S.clubes).filter(s => s.base > S.clubes[S.meu].base).length;
  return lugar < 4 ? 4 : lugar < 8 ? 3 : lugar < 16 ? 2 : lugar < 32 ? 1 : 0;
}
// Clubes que chamam o técnico depois da Copa: foi além do esperado, os maiores; fez o esperado, os mesmos de clubesInteressados
function clubesDepoisDaCopa(saldo) {
  if (saldo < 0) return [];
  const caem = classificacao('A').slice(-SOBEM).map(t => t.id), fica = id => !caem.includes(id);
  const maiores = daSerie('A').filter(id => id !== S.meu && fica(id)).sort((a, b) => forca(b) - forca(a)).slice(0, 5);
  return mistura((saldo > 0 ? maiores : clubesInteressados().filter(fica))).slice(0, MAX_CONVITES);
}
// Acabou a Copa: o clube volta do jeito que estava. S.posCopa guarda a campanha enquanto o técnico decide o futuro
function voltaAoClube() {
  const foi = campanhaNaCopa(), saldo = foi === 6 ? 1 : foi - esperadoNaCopa(), copa = { ano:S.ano, selecao:S.clubes[S.meu].n, foi, boa:saldo >= 0 };
  S.copas = [...(S.copas || []), copa];
  trocaDeMundo(); S.mundial = null; S.selecao = null;
  S.convites = clubesDepoisDaCopa(saldo);
  if (S.convites.length) S.posCopa = { ...copa, saldo }; else viraTemporada();
}
// clube vazio é ficar onde está
function decideDepoisDaCopa(clube) { if (clube) assume(clube); viraTemporada(); }

// ---------- Pênaltis ----------
const CANTOS = { ea:'Esquerda no alto', eb:'Esquerda embaixo', m:'Meio', da:'Direita no alto', db:'Direita embaixo' };
const cantoSorteado = () => sorteia(Object.keys(CANTOS));

// O que acontece numa cobrança: 'gol' ou 'defesa'. A bola sempre vai no canto escolhido
function cobranca(bola, pulo, forcaBatedor, forcaGoleiro) {
  if (bola === pulo) return 'defesa'; // acertou o canto, defendeu: sem sorteio
  const mesmoLado = bola !== 'm' && bola[0] === pulo[0];
  // Errou o canto: ainda pode defender se foi para o lado certo ou, na bola no meio, com o pé
  const chance = mesmoLado ? .35 : bola === 'm' && pulo[1] === 'b' ? .12 : 0;
  return chance && Math.random() < limita(chance + (forcaGoleiro - forcaBatedor) / 100, .03, .97) ? 'defesa' : 'gol';
}

// Disputa: cada lado tem a fila de batedores e as marcas (true = gol). vez diz quem cobra agora
function novaDisputa(P) {
  const lado = l => ({ l, fila:l.onze.filter(Boolean).sort((a, b) => batida(b) - batida(a)), marcas:[] });
  return { lados:mistura([lado(P.a), lado(P.b)]), vez:0, ultima:null };
}
const batida = id => { const j = S.jog[id]; return j.f + { GOL:-30, DEF:-6, MEI:0, ATA:3 }[j.pos]; };
const golsDe = lado => lado.marcas.filter(Boolean).length;
function batedoresLivres(lado) { const n = lado.fila.length, ja = lado.marcas.length % n, bateram = (lado.usados || []).slice(-ja || n * 9); return lado.fila.filter(id => !bateram.includes(id)); }
function acabouDisputa({ lados:[x, y] }) {
  const falta = l => Math.max(0, 5 - l.marcas.length), gx = golsDe(x), gy = golsDe(y);
  if (x.marcas.length < 5 || y.marcas.length < 5) return gx > gy + falta(y) || gy > gx + falta(x);
  return x.marcas.length === y.marcas.length && gx !== gy;
}
// batedor, bola e pulo podem vir do usuário; o que faltar é escolhido pelo jogo
function bate(D, { batedor, bola = cantoSorteado(), pulo = cantoSorteado() } = {}) {
  const lado = D.lados[D.vez], outro = D.lados[1 - D.vez], id = batedor || batedoresLivres(lado)[0];
  const goleiro = S.jog[outro.l.onze[0]], r = cobranca(bola, pulo, batida(id), goleiro ? rendeNaVaga(goleiro, 'GOL') : 45);
  lado.usados = [...(lado.usados || []), id]; lado.marcas.push(r === 'gol');
  D.ultima = { id, bola, pulo, r, l:lado.l }; D.vez = 1 - D.vez;
  return D.ultima;
}
const placarDosPenaltis = (D, P) => [P.a, P.b].map(l => golsDe(D.lados.find(x => x.l === l)));
function simulaPenaltis(P, D = novaDisputa(P)) { while (!acabouDisputa(D)) bate(D); return placarDosPenaltis(D, P); }

if (typeof module !== 'undefined') module.exports = { novoJogo, novaPartida, minuto, fechaRodada, classificacao, escalaAuto, encaixa, salvaEscalacao, usaEscalacao, timeSalvo, rendimento, mudaFormacaoNoJogo, geraConvites, demiteTecnicos, completaCopa, copaAgora, partidasDaCopa, placarSomado, vaiAosPenaltis, fechaDiaDaCopa, cobranca, cantoSorteado, novaDisputa, bate, acabouDisputa, placarDosPenaltis, simulaPenaltis, idade, evolui, passaOAno, suspenso, separaCartoes, premioDaLiga, temporadasQueFaltam, completaIdades, completaSelecoes, geraConvitesDaSelecao, aceitaSelecao, recusaSelecoes, elencoDaSelecao, convocados, tituloSemFesta, festeja, faseDoTime, setores, reputacao, grandes, clubesInteressados, clubesDepoisDaCopa, vendeAgora, comecaMundial, noMundial, partidasDoMundial, classificaGrupo, passaramDoGrupo, fechaDiaDoMundial, simulaDiaDoMundial, completaMundial, meuMataMata, campanhaNaCopa, esperadoNaCopa, voltaAoClube, decideDepoisDaCopa, trocaDeMundo, forcaDaSelecao, leJogador, recusaConvites, viraTemporada, elenco, posicao, valor, assume, numerosDaCarreira, podeComecar, estado:() => S, RODADAS };
