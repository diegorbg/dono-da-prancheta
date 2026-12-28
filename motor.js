// MOTOR: as regras do jogo, sem nada de tela. Roda também no Node, para testes.
const POS = ['GOL', 'DEF', 'MEI', 'ATA'];
const FORMACOES = { '4-4-2':[4,4,2], '4-3-3':[4,3,3], '3-5-2':[3,5,2], '4-5-1':[4,5,1], '5-3-2':[5,3,2], '3-4-3':[3,4,3], '5-4-1':[5,4,1] };
const ESTILOS = { def:['Defensivo', .78], eq:['Equilibrado', 1], ofe:['Ofensivo', 1.25] };
const SOBEM = 4; // quantos clubes trocam de série por temporada
const PREMIO = { A:1.5, B:.5 }; // em milhões, por posição acima do último
const NIVEL_INICIAL = 75; // clubes deste nível para cima não aceitam técnico estreante
const CONF_CONVITE = 87; // confiança para clubes melhores chamarem o técnico
const CONF_VAGA = 40; // confiança para ser chamado por um clube que acabou de demitir o técnico
const CONF_DEMISSAO = 10; // com esta confiança ou menos, o técnico é demitido
const PESO_DERROTA = 4, PESO_CRISE = 3; // confiança perdida por derrota, e a mais a partir da 3ª seguida
const ESPERA_CONVITE = 6, FIM_CONVITE = 5; // rodadas entre um convite e outro, e quantas precisam faltar para o fim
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
const novaPassagem = (clube, ano) => ({ clube, ano, v:0, e:0, d:0, titulos:[] });
const passagemAtual = () => S.tecnico.passagens[S.tecnico.passagens.length - 1];
function numerosDaCarreira() {
  const soma = k => S.tecnico.passagens.reduce((s, p) => s + p[k], 0), v = soma('v'), e = soma('e'), d = soma('d'), j = v + e + d;
  return { j, v, e, d, aproveitamento:j ? Math.round((v * 3 + e) / (j * 3) * 100) : 0 };
}
function novoJogo(clubes, meu, nome = 'Treinador') {
  S = { v:2, ano:2027, rodada:0, meu, clubes:{}, jog:{}, conf:55, estilo:'eq', formacao:'4-3-3', titulares:[], titulos:[], propostas:[], recusas:{}, extrato:[], fim:null, ultima:null, salva:null, convites:[], espera:0, semTecnico:[], demissoes:{} };
  S.tecnico = { nome, passagens:[novaPassagem(meu, S.ano)] };
  let id = 1;
  for (const c of clubes) {
    S.clubes[c.id] = { id:c.id, n:c.n, cid:c.cid, est:c.est, cap:c.cap, base:c.base, serie:c.serie, caixa:c.caixa, c:c.c, p:c.p, preco:60 };
    for (const pos of POS) c[pos].split(',').forEach((txt, i) => {
      const d = leJogador(txt), f = d.f || c.base - 2 - i % 4, nasc = d.nasc || nascEstimado(f, c.base);
      S.jog[id] = { id, n:d.n, pos, f, nasc, pot:d.pot || potencial(f, S.ano - nasc), clube:c.id, en:100, am:0, susp:0, les:0, gols:0, jogos:0, venda:false };
      id++;
    });
  }
  iniciaTemporada();
  return S;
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
const vaiParar = j => { const i = idadeDeCampo(j); return i > 38 || Math.random() < (CHANCE_PARAR[i] || 0); };

const NOMES = 'Caio,Davi,Enzo,Felipe,Gustavo,Heitor,Igor,João Pedro,Kauê,Lucas,Matheus,Nicolas,Otávio,Pedro,Rafael,Ryan,Samuel,Thiago,Vitor,Wesley,Yuri,Breno,Danilo,Erick,Guilherme,Luan,Murilo,Renan,Bernardo,Arthur'.split(',');
const SOBRENOMES = 'Almeida,Barros,Cardoso,Dias,Esteves,Farias,Gomes,Lacerda,Macedo,Nogueira,Pacheco,Queiroz,Ramalho,Sampaio,Tavares,Vasconcelos,Xavier,Bastos,Cunha,Duarte,Freitas,Guedes,Leal,Moura,Peixoto,Rezende,Siqueira,Teles,Viana,Borges'.split(',');
// Garoto da base, com nome inventado. Alguns são promessas, que podem virar craques
function revela(clube, pos) {
  const base = S.clubes[clube].base, usados = new Set(Object.values(S.jog).map(j => j.n)), id = Math.max(...Object.keys(S.jog)) + 1;
  let n; do n = sorteia(NOMES) + ' ' + sorteia(SOBRENOMES); while (usados.has(n) && Math.random() < .99);
  const f = Math.round(base - rnd(5, 11)), pot = Math.round(Math.random() < CHANCE_PROMESSA ? rnd(...TETO_PROMESSA) : Math.min(TETO_COMUM, rnd(base - 4, base + 6)));
  return S.jog[id] = { id, n, pos, f, nasc:S.ano - Math.floor(rnd(17, 20)), pot:limita(pot, f, FORCA_MAX), clube, en:100, am:0, susp:0, les:0, gols:0, jogos:0, venda:false };
}

// Na virada do ano: todos envelhecem, uns param e um garoto da base ocupa cada vaga
function passaOAno() {
  const pararam = [], subiram = [];
  for (const j of Object.values(S.jog)) {
    evolui(j);
    if (!vaiParar(j)) continue;
    delete S.jog[j.id];
    const novo = revela(j.clube, j.pos);
    if (j.clube === S.meu || j.f >= 78) pararam.push({ n:j.n, clube:j.clube, idade:idade(j) });
    if (j.clube === S.meu) subiram.push(novo.id);
  }
  S.ultima.pararam = pararam; S.ultima.subiram = subiram;
}

// Técnico estreante só começa na Série B, e não nos clubes grandes demais para ela
const podeComecar = c => c.serie === 'B' && c.base < NIVEL_INICIAL;
const daSerie = serie => Object.keys(S.clubes).filter(id => S.clubes[id].serie === serie);
// Meta da diretoria: um pouco abaixo da posição que a força do elenco sugere dentro da série
function metaDe(id) {
  const ordem = daSerie(S.clubes[id].serie).sort((a, b) => forca(b) - forca(a));
  return limita(ordem.indexOf(id) + 3, 1, 16);
}

function iniciaTemporada() {
  const ids = Object.keys(S.clubes);
  S.rodada = 0; S.fim = null; S.convites = []; S.semTecnico = []; S.demissoes = {}; S.propostas = []; S.recusas = {};
  S.tab = {}; ids.forEach(i => S.tab[i] = { p:0, j:0, v:0, e:0, d:0, gp:0, gc:0, u:[] });
  // As duas séries jogam juntas: cada rodada tem os 10 jogos da A e os 10 da B
  const a = montaTabela(daSerie('A')), b = montaTabela(daSerie('B'));
  S.jogos = a.map((jogos, r) => [...jogos, ...b[r]]); S.res = [];
  Object.values(S.jog).forEach(j => Object.assign(j, { en:100, am:0, susp:0, les:0, gols:0, jogos:0 }));
  S.tv = Object.fromEntries(ids.map(i => [i, elenco(i).reduce((s, j) => s + salario(j), 0) * .62]));
  S.meta = metaDe(S.meu);
  S.titulares = escalaAuto(S.meu, S.formacao);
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
const apto = j => !j.susp && !j.les;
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

// S.salva é a escalação que o técnico guardou; jogos salvos antigos não têm esse campo
const salvaEscalacao = () => { S.salva = { formacao:S.formacao, titulares:[...S.titulares] }; };
const doClube = ids => ids.map(i => S.jog[i] && S.jog[i].clube === S.meu ? i : null);
function usaSalva() {
  if (!S.salva) return;
  S.formacao = S.salva.formacao; S.titulares = doClube(S.salva.titulares); // quem foi vendido deixa a vaga vazia
}

function problemasEscalacao() {
  const js = S.titulares.map(i => S.jog[i]);
  if (js.some(j => !j || j.clube !== S.meu)) return 'Tem vaga vazia no time.';
  const fora = js.filter(j => !apto(j));
  return fora.length ? fora.map(j => j.n).join(', ') + (fora.length > 1 ? ' não podem' : ' não pode') + ' jogar esta rodada.' : '';
}

const rendeNaVaga = (j, pos) => rende(j) - (j.pos === pos ? 0 : (j.pos === 'GOL' || pos === 'GOL') ? 35 : 7);

function montaLado(clube) {
  const eu = clube === S.meu;
  const formacao = eu ? S.formacao : sorteia(['4-3-3', '4-4-2', '4-3-3', '3-5-2', '4-5-1']);
  const onze = eu ? [...S.titulares] : escalaAuto(clube, formacao);
  return { clube, formacao, estilo:eu ? S.estilo : 'eq', vagas:vagas(formacao), onze, jogou:new Set(onze), g:0, trocas:0, expulsos:[], machucados:[], amarelos:[] };
}

function setores(l) {
  const s = { GOL:[], DEF:[], MEI:[], ATA:[] };
  l.onze.forEach((id, i) => { if (id) s[l.vagas[i]].push(rendeNaVaga(S.jog[id], l.vagas[i])); });
  const [d, m, a] = FORMACOES[l.formacao], falta = 11 - l.onze.filter(Boolean).length;
  const med = p => s[p].length ? media(s[p]) : 45;
  return {
    ata: med('ATA') * .55 + med('MEI') * .45 + (a - 2) * 2 + (m - 4) * .8 - falta * 5,
    def: med('DEF') * .5 + med('GOL') * .3 + med('MEI') * .2 + (d - 4) * 2 + (m - 4) * .8 - falta * 5
  };
}

function novaPartida([a, b]) { return { a:montaLado(a), b:montaLado(b), min:0, lances:[] }; }

// Joga um minuto e devolve o lance, se houver
function minuto(P) {
  P.min++;
  const A = setores(P.a), B = setores(P.b);
  const ritmo = ESTILOS[P.a.estilo][1] * ESTILOS[P.b.estilo][1];
  const la = 1.38 * Math.exp((A.ata - B.def) / 17) * ritmo, lb = 1.08 * Math.exp((B.ata - A.def) / 17) * ritmo;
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

function fechaRodada(partidas) {
  const eu = S.meu, resumo = { itens:[] };
  Object.values(S.jog).forEach(j => { if (j.susp) j.susp--; if (j.les) j.les--; });
  for (const P of partidas) {
    for (const [l, o] of [[P.a, P.b], [P.b, P.a]]) {
      const t = S.tab[l.clube], r = l.g > o.g ? 'V' : l.g < o.g ? 'D' : 'E';
      t.j++; t.gp += l.g; t.gc += o.g; t.p += { V:3, E:1, D:0 }[r]; t[r.toLowerCase()]++;
      t.u.push(r); if (t.u.length > 5) t.u.shift();
      for (const j of elenco(l.clube)) {
        if (l.jogou.has(j.id)) {
          j.jogos++; j.en = limita(j.en - rnd(13, 21), 30, 100);
          if (idade(j) <= JOVEM && j.f < j.pot && Math.random() < .06) j.f++; // garoto que joga cresce mais rápido
        } else j.en = limita(j.en + 14, 0, 100);
        j.en = limita(j.en + 7, 0, 100);
      }
      l.amarelos.forEach(id => { const j = S.jog[id]; if (!l.expulsos.includes(id) && ++j.am >= 3) { j.am = 0; j.susp = 1; } });
      l.expulsos.forEach(id => S.jog[id].susp = 1);
      l.machucados.forEach(id => S.jog[id].les = 1 + Math.floor(rnd(0, 6)));
      if (l.clube === eu) {
        const dif = forca(o.clube) - forca(eu);
        S.conf += r === 'V' ? 4 + Math.max(0, dif * .4) : r === 'E' ? dif * .3 : -PESO_DERROTA + limita(dif * .3, -2, 2);
        // Só conta a sequência deste técnico, não a crise que ele herdou
        const ps = passagemAtual(), meus = ps.v + ps.e + ps.d + 1;
        if (meus >= 3 && t.u.slice(-3).join('') === 'DDD') S.conf -= PESO_CRISE;
        resumo.r = r;
        passagemAtual()[r.toLowerCase()]++;
        elenco(eu).forEach(j => { if (j.susp) resumo.itens.push(j.n + ' está suspenso.'); if (j.les) resumo.itens.push(j.n + ' machucado: ' + j.les + (j.les > 1 ? ' rodadas.' : ' rodada.')); });
      }
    }
    P.lances.filter(e => e.t === 'gol').forEach(e => S.jog[e.id].gols++);
  }
  const c = S.clubes[eu], minha = partidas.find(P => P.a.clube === eu || P.b.clube === eu);
  if (minha.a.clube === eu) { const p = publico(c); resumo.publico = p; lanca('Bilheteria: ' + p.toLocaleString('pt-BR') + ' pagantes', p * c.preco / 1e6); }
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
  return resumo;
}

function classificacao(serie = S.clubes[S.meu].serie) {
  return daSerie(serie).map(id => ({ id, ...S.tab[id], sg:S.tab[id].gp - S.tab[id].gc }))
    .sort((a, b) => b.p - a.p || b.v - a.v || b.sg - a.sg || b.gp - a.gp || S.clubes[a.id].n.localeCompare(S.clubes[b.id].n));
}
const posicao = id => classificacao(S.clubes[id].serie).findIndex(t => t.id === id) + 1;

// Clubes que podem chamar o técnico: na Série B, os mais modestos da A; na Série A, os logo acima do clube atual
function clubesInteressados() {
  const eu = S.meu, daA = daSerie('A').filter(id => id !== eu).sort((a, b) => forca(a) - forca(b));
  if (S.clubes[eu].serie === 'B') return daA.slice(0, 8);
  const acima = daA.filter(id => forca(id) > forca(eu)).slice(0, 6);
  return acima.length > 1 ? acima : daA.slice(-3); // já está no topo: só os maiores interessam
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
const vagasParaMim = () => S.semTecnico.filter(id => {
  const dif = forca(id) - forca(S.meu);
  return dif >= -6 && dif <= 1 + (S.conf - CONF_VAGA) / 10;
});

// S.convites guarda os clubes que chamaram (um ou dois); S.espera conta as rodadas até poder chegar outro convite
function geraConvites() {
  S.espera = Math.max(0, (S.espera || 0) - 1); // jogos salvos antigos não têm esse campo
  if (S.fim || S.espera || S.conf < CONF_VAGA || RODADAS - S.rodada < FIM_CONVITE) return;
  if (S.conf < CONF_CONVITE) {
    S.convites = vagasParaMim().sort(() => Math.random() - .5).slice(0, 2);
    if (S.convites.length) S.espera = ESPERA_CONVITE;
    return;
  }
  const um = sorteia(clubesInteressados()), outro = sorteia(clubesInteressados().filter(id => id !== um));
  S.convites = [um, outro]; S.espera = ESPERA_CONVITE;
}
const recusaConvites = () => { S.convites = []; };

function geraPropostas() {
  S.propostas = S.propostas.filter(p => p.ate > S.rodada && S.jog[p.j].clube === S.meu);
  for (const j of elenco(S.meu)) {
    if (S.propostas.some(p => p.j === j.id)) continue;
    if (Math.random() < (j.venda ? .45 : .008)) {
      const quem = sorteia(Object.keys(S.clubes).filter(c => c !== S.meu && elenco(c).length < MAX_ELENCO));
      S.propostas.push({ j:j.id, c:quem, v:Math.round(valor(j) * (j.venda ? rnd(.75, 1.1) : rnd(1.15, 1.6)) * 10) / 10, ate:S.rodada + 2 });
    }
  }
}

function vende(p) {
  if (elenco(S.meu).length <= MIN_ELENCO) return 'Seu elenco já está no mínimo de ' + MIN_ELENCO + ' jogadores.';
  const j = S.jog[p.j];
  if (j.pos === 'GOL' && elenco(S.meu).filter(x => x.pos === 'GOL').length < 2) return 'Você ficaria sem goleiro.';
  j.clube = p.c; j.venda = false; lanca('Venda de ' + j.n, p.v);
  S.propostas = S.propostas.filter(x => x.j !== p.j);
  S.titulares = S.titulares.map(i => i === j.id ? null : i);
  return '';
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
    lanca('Compra de ' + j.n, -v); j.clube = S.meu; j.venda = false;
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
  lanca('Premiação: ' + pos + 'º lugar', (21 - pos) * PREMIO[serie]);
  S.conf = limita(S.conf + (S.meta - pos) * 2, 35, 85);
  S.campanhaFechada = true;
}

// Os 4 últimos da A trocam de lugar com os 4 primeiros da B
function trocaDeSerie() {
  const a = classificacao('A').map(t => t.id), b = classificacao('B').map(t => t.id), sobem = b.slice(0, SOBEM), caem = a.slice(-SOBEM);
  S.ultima = { ano:S.ano, campeaoA:a[0], campeaoB:b[0], sobem, caem };
  sobem.forEach(id => S.clubes[id].serie = 'A');
  caem.forEach(id => S.clubes[id].serie = 'B');
}

function viraTemporada() {
  if (!S.campanhaFechada) fechaCampanha(); // quem trocou de clube depois da última rodada já fechou em assume()
  S.campanhaFechada = false;
  trocaDeSerie();
  S.ano++; passaOAno(); iniciaTemporada();
}
const vagasDeEmprego = () => Object.keys(S.clubes).filter(c => c !== S.meu).sort((a, b) => forca(a) - forca(b)).slice(0, 8).sort(() => Math.random() - .5).slice(0, 3);
function assume(id) {
  const fim = S.rodada >= RODADAS;
  if (fim) fechaCampanha(); // antes de trocar S.meu, para valer o clube antigo
  S.meu = id; S.conf = 50; S.fim = fim ? 'temporada' : null; S.convites = []; S.espera = ESPERA_CONVITE; S.propostas = []; S.recusas = {}; S.extrato = [];
  S.meta = metaDe(id);
  S.titulares = escalaAuto(id, S.formacao); S.salva = null;
  S.tecnico.passagens.push(novaPassagem(id, fim ? S.ano + 1 : S.ano));
}

if (typeof module !== 'undefined') module.exports = { novoJogo, novaPartida, minuto, fechaRodada, classificacao, escalaAuto, encaixa, salvaEscalacao, usaSalva, mudaFormacaoNoJogo, geraConvites, demiteTecnicos, idade, evolui, passaOAno, completaIdades, leJogador, recusaConvites, viraTemporada, elenco, posicao, valor, assume, numerosDaCarreira, podeComecar, estado:() => S, RODADAS };
