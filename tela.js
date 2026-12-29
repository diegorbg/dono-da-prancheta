// TELA: desenha o jogo e responde aos cliques. As regras ficam em motor.js.
{
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const din = v => (v < 0 ? '-' : '') + 'R$ ' + (Math.abs(v) >= 1 ? Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits:1, maximumFractionDigits:1 }) + ' mi' : Math.round(Math.abs(v) * 1000) + ' mil');
const CHAVE = modoTeste ? 'dono-da-prancheta-teste' : 'dono-da-prancheta';
const curto = n => n.length > 9 ? n.split(' ').pop() : n;
let aba = 'visao', sel = null, aviso = '', recado = null, filtro = { pos:'', max:'', q:'' }, L = null, serieVista = '';
// Todos os clubes do jogo, cada um com a série em que começa
const TODOS = [...CLUBES.map(c => ({ ...c, serie:'A' })), ...CLUBES_B.map(c => ({ ...c, serie:'B' })), ...CLUBES_LIB.map(c => ({ ...c, serie:'L', caixa:40 }))];
const minhaSerie = () => S.clubes[S.meu].serie;
const nomeSerie = s => s === 'L' ? 'Libertadores' : s === 'M' ? 'Copa do Mundo' : 'Série ' + esc(s);

const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} };
const le = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { return null; } };
// Todo jogo salvo entra por aqui, para completar o que versões antigas não tinham
const abre = s => {
  S = s;
  const copa = noMundial(); if (copa) completaMundial();
  if (copa) trocaDeMundo(); // salvo no meio da Copa: completa o clube, não as seleções
  completaCopa(TODOS); separaCartoes(); completaIdades(TODOS); completaSelecoes(SELECOES, TODOS);
  if (copa) trocaDeMundo();
};
const valido = s => s && s.v === 2 && s.clubes && s.jog && s.clubes[s.meu] && Array.isArray(s.jogos) && Array.isArray(s.titulares);

// Camisa genérica nas cores do clube
let nCam = 0;
function camisa(c, txt = '') {
  const cor = x => /^#[0-9a-f]{6}$/i.test(x) ? x : '#888888', [a, b] = c.c.map(cor), id = 'k' + nCam++;
  const est = { liso:`<path d="M15 4h10l-5 7z" fill="${b}"/><path d="M2 14l6 5 2-4L5 9zM38 14l-6 5-2-4 5-6z" fill="${b}"/>`, listras:`<path d="M11 0h4v40h-4zM18 0h4v40h-4zM25 0h4v40h-4z" fill="${b}"/>`, faixas:`<path d="M0 13h40v5H0zM0 23h40v5H0zM0 33h40v5H0z" fill="${b}"/>`, diagonal:`<path d="M6 4h8l20 34h-8z" fill="${b}"/>`, metade:`<path d="M20 0h20v40H20z" fill="${b}"/>` }[c.p] || '';
  const d = 'M13 4q7 5 14 0l7 3 5 9-6 4-3-3v20H10V17l-3 3-6-4 5-9z';
  return `<svg class="cam" viewBox="0 0 40 40" aria-hidden="true"><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${a}"/>${est}<path d="M26 0h14v40H26z" opacity=".12"/></g><path d="${d}" fill="none" stroke="#77847d" stroke-width="1.5"/>${txt ? `<circle cx="20" cy="24" r="8.5" fill="#0e1110"/><text x="20" y="28" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">${txt}</text>` : ''}</svg>`;
}

// ---------- Peças usadas em várias telas ----------
const ICONES = {
  visao:'<path d="M4 4h7v9H4zM14 4h6v5h-6zM14 12h6v8h-6zM4 16h7v4H4z"/>',
  elenco:'<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6M16 5.2a3 3 0 0 1 0 5.6M18 14.6c1.9.8 3 2.7 3 5.4"/>',
  time:'<path d="M8 4c2.5 2 5.5 2 8 0l5 3-2 5-3-1v9H8v-9l-3 1-2-5z"/>',
  taticas:'<path d="m4 5 4 4M8 5 4 9M15 15l4 4M19 15l-4 4M6 19c0-5 2-8 7-9"/><circle cx="17" cy="7" r="2.6"/>',
  mercado:'<path d="M4 8h15l-3.5-3.5M20 16H5l3.5 3.5"/>',
  tabela:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 3 1 4.5 3.3 5M17 6h3c0 3-1 4.5-3.3 5M12 14v5M8 20h8"/>',
  calendario:'<path d="M4 6h16v14H4zM4 10.5h16M8 3.5V8M16 3.5V8"/>',
  clube:'<path d="M3 20h18M6 20v-8M12 20V5M18 20v-5"/>',
  noticias:'<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7.5 9h6M7.5 12.5h6M7.5 16h3"/>',
  historico:'<path d="M4.6 13a7.5 7.5 0 1 0 2-6.2L4 9M4 4.5V9h4.5M12 8v4.5l3 1.8"/>',
  mais:'<path d="M5 12h.01M12 12h.01M19 12h.01"/>',
  gol:'<circle cx="12" cy="12" r="8.2"/><path d="m12 8.3 3.5 2.6-1.3 4H9.8l-1.3-4z"/>',
  lesao:'<path d="M12 5v14M5 12h14"/>',
  troca:'<path d="M8 20V5L4.5 8.5M16 4v15l3.5-3.5"/>',
  alerta:'<path d="M12 4 3 20h18zM12 10v4.5M12 17.3v.2"/>',
  som:'<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  mudo:'<path d="M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
  amarelo:'<path class="cartao-am" d="M7.5 4h9v16h-9z"/>',
  vermelho:'<path class="cartao-vm" d="M7.5 4h9v16h-9z"/>'
};
const icone = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n] || ''}</svg>`;
const MENU = { visao:'Visão geral', elenco:'Elenco', time:'Escalação', taticas:'Táticas', mercado:'Mercado', tabela:'Competições', calendario:'Calendário', clube:'Finanças', noticias:'Notícias', historico:'Histórico da carreira' };
const MENU_COPA = { visao:'Seleção', elenco:'Convocados', time:'Escalação', taticas:'Táticas', tabela:'Copa' }; // durante a Copa do Mundo
const NO_CELULAR = ['visao', 'time', 'mercado', 'tabela']; // o resto fica em "Mais"
const titulo = (t, sub = '', acao = '') => `<div class="titulo"><div><h1>${t}</h1>${sub ? `<p class="mut">${sub}</p>` : ''}</div>${acao}</div>`;
const card = (t, corpo, extra = '', cls = '') => `<section class="card ${cls}"><div class="cab"><h2>${t}</h2>${extra}</div>${corpo}</section>`;
const numero = (t, v, cls = '') => `<div class="numero"><span>${t}</span><b class="${cls}">${v}</b></div>`;
const pilula = r => `<span class="vdE ${esc(r)}">${esc(r)}</span>`;
const irPara = (k, t) => `<button class="link" data-a="aba" data-v="${k}">${t}</button>`;
const folha = () => elenco(S.meu).reduce((s, j) => s + salario(j), 0);

// Jogo do clube numa rodada, com o resultado se já foi disputado
function jogoDaRodada(r) {
  const jogo = (S.jogos[r] || []).find(x => x.includes(S.meu));
  if (!jogo) return null;
  const casa = jogo[0] === S.meu, adv = S.clubes[jogo[casa ? 1 : 0]], res = (S.res[r] || []).find(x => x[0] === S.meu || x[3] === S.meu);
  if (!res) return { r, casa, adv, est:S.clubes[jogo[0]].est };
  const gf = casa ? res[1] : res[2], gc = casa ? res[2] : res[1];
  return { r, casa, adv, est:S.clubes[jogo[0]].est, gf, gc, v:gf > gc ? 'V' : gf < gc ? 'D' : 'E' };
}

// Onde cada vaga fica: x é a lateral do campo, linha vai do goleiro (0) ao ataque (3)
const lugares = f => [1, ...FORMACOES[f]].flatMap((n, linha) => Array.from({ length:n }, (_, i) => ({ linha, x:(i + .5) / n * (n < 3 ? 60 : 100) + (n < 3 ? 20 : 0) })));
const nivel = en => en < 60 ? 'baixa' : en < 80 ? 'media' : '';
const barra = en => `<span class="en ${nivel(en)}" role="img" aria-label="Energia ${Math.round(en)}%"><i style="width:${Math.round(en)}%"></i></span>`;

// Um jogador no campo: número da vaga na camisa, nome, posição, força naquela vaga e energia
function noCampo({ j, vaga, pos, clube, x, y, acao = '', cls = '', vazio = 'Vazia', selo = '' }) {
  const tag = acao ? 'button' : 'div', forcaVaga = j ? Math.round(rendeNaVaga(j, pos)) : 0;
  const rotulo = `${vaga + 1}, ${pos}: ${j ? `${esc(j.n)}, força ${forcaVaga}, energia ${Math.round(j.en)}%` : vazio}`;
  return `<${tag} ${acao} class="jc ${cls} ${j ? '' : 'vazia'}" style="--x:${x}%;--y:${y}%" ${acao ? `aria-label="${rotulo}"` : ''} title="${rotulo}">${camisa(clube, vaga + 1)}${selo}<b>${j ? esc(curto(j.n)) : vazio}</b><small>${pos}${j ? ` <em class="${j.pos === pos ? '' : 'fora'}">${forcaVaga}</em>` : ''}</small>${j ? barra(j.en) : ''}</${tag}>`;
}

function capa() {
  $('capa').hidden = false; $('jogo').hidden = true; $('vivo').hidden = true;
  const salvo = le(); $('continuar').hidden = !valido(salvo); $('antigo').hidden = !salvo || valido(salvo);
  if (!$('nome').value && valido(salvo) && salvo.tecnico) $('nome').value = salvo.tecnico.nome;
  $('clubes').innerHTML = TODOS.filter(podeComecar).map(c => `<button data-a="escolhe" data-v="${c.id}">${camisa(c)}<span><b>${c.n}</b><small>${c.est}</small><small>Caixa: ${din(c.caixa)}</small></span></button>`).join('');
}

function desenha() {
  if (S.fim && ['visao', 'time'].includes(aba)) aba = 'tabela'; // sem próximo jogo, essas telas não têm o que mostrar
  $('capa').hidden = true; $('jogo').hidden = false;
  const c = S.clubes[S.meu];
  $('quem').innerHTML = camisa(c) + `<div><div class="nome">${esc(c.n)}</div><span class="mut">Técnico: ${esc(S.tecnico.nome)}</span></div>`;
  const copa = noMundial(), menu = copa ? MENU_COPA : MENU;
  $('nums').innerHTML = copa ? numerosDoMundial() : `<div class="so"><dt>${nomeSerie(c.serie)}</dt><dd>${+S.ano}</dd></div><div><dt>Rodada</dt><dd>${Math.min(S.rodada + 1, RODADAS)} de ${RODADAS}</dd></div><div><dt>Posição</dt><dd>${S.rodada ? posicao(S.meu) + 'º' : 'Estreia'}</dd></div><div><dt>Caixa</dt><dd class="${c.caixa < 0 ? 'ruim' : ''}">${din(c.caixa)}</dd></div><div><dt>Diretoria</dt><dd><div id="conf" class="${S.conf < 30 ? 'baixa' : ''}" role="img" aria-label="Confiança ${Math.round(S.conf)} de 100"><i style="width:${+S.conf}%"></i></div></dd></div>`;
  const item = k => `<button data-a="aba" data-v="${k}" class="${aba === k ? 'on' : ''} ${copa || NO_CELULAR.includes(k) ? '' : 'extra'}" ${aba === k ? 'aria-current="page"' : ''}>${icone(k)}<span>${menu[k]}</span>${k === 'mercado' && S.propostas.length ? `<i class="conta" aria-label="${S.propostas.length} propostas">${S.propostas.length}</i>` : ''}</button>`;
  $('abas').innerHTML = Object.keys(menu).map(item).join('') + (copa ? '' : `<button data-a="mais" class="mais ${NO_CELULAR.includes(aba) ? '' : 'on'}">${icone('mais')}<span>Mais</span></button>`);
  const tela = $('tela'), mudou = tela.dataset.aba !== aba;
  tela.innerHTML = { visao:copa ? telaSelecao : telaVisao, elenco:telaElenco, time:telaTime, taticas:telaTaticas, mercado:telaMercado, tabela:copa ? telaMundial : telaTabela, calendario:telaCalendario, clube:telaClube, noticias:telaNoticias, historico:telaHistorico }[aba]();
  if (mudou) { tela.dataset.aba = aba; tela.classList.remove('entra'); void tela.offsetWidth; tela.classList.add('entra'); }
  guarda();
}

// Aviso de aposentadoria: vermelho na última temporada, dourado se ainda faltam uma ou duas
const seloFim = j => { const n = temporadasQueFaltam(j); return n ? ` <span class="fim-carreira ${n === 1 ? 'ultima' : ''}">${n === 1 ? 'Última temporada' : `Aposenta em ${n} temporadas`}</span>` : ''; };
const selo = j => promessa(j) ? ' <span class="joia" title="Jovem com muito a crescer">Promessa</span>' : seloFim(j);
const status = j => j.les ? `<span class="ruim">Lesão, ${+j.les} rod.</span>` : suspenso(j) ? '<span class="ruim">Suspenso</span>' : barra(j.en);
const botoes = (a, obj, atual) => Object.entries(obj).map(([k, t]) => `<button data-a="${a}" data-v="${k}" class="${k === atual ? 'on' : ''}" aria-pressed="${k === atual}">${t}</button>`).join('');
const nomesEstilo = Object.fromEntries(Object.entries(ESTILOS).map(([k, v]) => [k, v[0]]));
const alerta = prob => prob ? `<p class="aviso">${icone('alerta')}<span>${esc(prob)}</span><button data-a="resolve">Escolher quem entra</button></p>` : '';

// ---------- Visão geral ----------
// Próximo jogo da copa, no mesmo formato de jogoDaRodada
function jogoDaCopa() {
  const c = meuConfronto(), volta = c.jogos.length === 1, mandante = volta ? c.b : c.a, casa = mandante === S.meu, final = faseDaCopa() === 3;
  const ida = volta ? c.jogos[0] : null, meus = ida && (c.a === S.meu ? ida : [ida[1], ida[0]]);
  return { casa, adv:S.clubes[c.a === S.meu ? c.b : c.a], est:final ? 'campo neutro' : S.clubes[mandante].est, final, quando:`Libertadores, ${FASES[faseDaCopa()].toLowerCase()}${final ? '' : volta ? `, volta. Na ida: ${meus[0]} x ${meus[1]}` : ', ida'}` };
}
// Fase do time: a etiqueta ao lado dos últimos resultados e a frase que abre a narração
const TEXTO_FASE = {
  embalado:['Embalado', n => `${n} vem embalado por 3 vitórias seguidas.`],
  abatido:['Abatido', n => `${n} entra abatido pela sequência de derrotas.`],
  pressionado:['Torcida cobrando', n => `Pressão! Depois de 5 derrotas, a torcida exige a vitória e ${n} entra com tudo.`]
};
const etiquetaDaFase = fase => fase ? `<span class="fase ${fase}">${TEXTO_FASE[fase][0]}</span>` : '';
const rotuloJogar = () => noMundial() ? 'Jogar a Copa' : copaAgora() ? 'Jogar a Libertadores' : 'Jogar a rodada';

// Diz quando vem o convite, ou qual seleção você dirige
function cartaoDaCopa() {
  const s = S.selecao && daCopa(S.selecao);
  const texto = s ? `<b>Você é o técnico da seleção: ${esc(s.n)}</b><span class="mut">A Copa começa depois da rodada ${RODADAS}.</span>`
    : S.rodada < RODADA_SELECAO ? `<b>Copa do Mundo de ${+S.ano}</b><span class="mut">As seleções escolhem técnico depois da rodada ${RODADA_SELECAO}. Com confiança ${CONF_CONVITE} ou mais, as melhores podem chamar você; a partir de ${CONF_VAGA}, as mais modestas.</span>`
    : '<b>Você está fora desta Copa</b><span class="mut">A próxima chance é na temporada que vem.</span>';
  return `<section class="card solto ano-copa">${s ? camisa(s) : icone('tabela')}<div>${texto}</div></section>`;
}

function telaVisao() {
  const copa = copaAgora(), g = copa ? jogoDaCopa() : jogoDaRodada(S.rodada), c = S.clubes[S.meu], prob = problemasEscalacao(), cl = classificacao(), eu = posicao(S.meu) - 1;
  const [ca, cb] = g.casa ? [c, g.adv] : [g.adv, c];
  const lado = x => `<div class="lado">${camisa(x)}<b>${esc(x.n)}</b><span class="mut">Força ${forca(x.id).toFixed(0)}${S.rodada && x.serie !== 'L' ? `, ${posicao(x.id)}º lugar` : ''}</span><span class="forma">${S.tab[x.id].u.map(pilula).join('')}</span>${etiquetaDaFase(faseDoTime(x.id, x.id === S.meu ? S.titulares : escalaAuto(x.id, '4-3-3')))}</div>`;
  const ultimos = Array.from({ length:S.rodada }, (_, r) => jogoDaRodada(r)).filter(x => x && x.v).slice(-5).reverse();
  const ini = limita(eu - 2, 0, cl.length - 5), js = elenco(S.meu);
  const fora = js.filter(j => j.les || suspenso(j)), cansados = js.filter(j => S.titulares.includes(j.id) && j.en < 70).sort((a, b) => a.en - b.en);
  const giro = S.extrato.filter(x => x.r === S.rodada).reduce((s, x) => s + x.v, 0);
  return `${titulo('Visão geral')}
  <section class="card proximo"><div class="cab"><h2>Próximo jogo</h2><span class="mut ${copa ? 'ouro' : ''}">${copa ? g.quando + (g.final ? '' : '. ') : `Rodada ${S.rodada + 1}, `}${g.final ? ', ' : copa ? (g.casa ? 'Em casa, ' : 'Fora de casa, ') : g.casa ? 'em casa, ' : 'fora de casa, '}${esc(g.est)}</span></div>
    <div class="duelo">${lado(ca)}<span class="versus">x</span>${lado(cb)}</div>${alerta(prob)}
    <div class="row centro-x"><button class="go" data-a="jogar" ${prob ? 'disabled' : ''}>${rotuloJogar()}</button><button data-a="aba" data-v="time">Ajustar escalação</button></div></section>
  ${cartaoDaCopa()}
  <div class="grade">
    ${card('Últimos resultados', ultimos.length ? ultimos.map(x => `<div class="lin">${pilula(x.v)}<span class="cresce">${esc(x.adv.n)} <span class="mut">${x.casa ? 'casa' : 'fora'}</span></span><b>${x.gf} x ${x.gc}</b></div>`).join('') : '<p class="mut">Os resultados aparecem depois da primeira rodada.</p>', irPara('calendario', 'Calendário'))}
    ${card('Classificação', cl.slice(ini, ini + 5).map((t, i) => `<div class="lin ${t.id === S.meu ? 'eu' : ''}"><b class="pos">${ini + i + 1}</b><span class="cresce">${esc(S.clubes[t.id].n)}</span><b>${t.p} pts</b></div>`).join(''), irPara('tabela', 'Tabela completa'))}
    ${card('Situação do elenco', (fora.map(j => `<div class="lin"><span class="cresce">${esc(j.n)}</span>${status(j)}</div>`).join('') + cansados.slice(0, 4).map(j => `<div class="lin"><span class="cresce">${esc(j.n)} <span class="mut">cansado</span></span>${barra(j.en)}</div>`).join('')) || '<p class="mut">Todos à disposição e descansados.</p>', irPara('elenco', 'Ver elenco'))}
    ${card('Diretoria', `<div class="numeros">${numero('Meta', `Até o ${+S.meta}º`)}${numero('Confiança', `${Math.round(S.conf)} de 100`, S.conf < 30 ? 'ruim' : '')}</div><p class="mut">A partir de ${CONF_VAGA}, clubes que demitiram o técnico podem chamar você. A partir de ${CONF_CONVITE}, os clubes melhores também. Com ${CONF_DEMISSAO} ou menos, você é demitido.</p>`)}
    ${card('Finanças', `<div class="numeros">${numero('Em caixa', din(c.caixa), c.caixa < 0 ? 'ruim' : '')}${numero('Última rodada', S.rodada ? din(giro) : 'Sem jogos', giro < 0 ? 'ruim' : giro > 0 ? 'bom' : '')}</div>`, irPara('clube', 'Ver finanças'))}
    ${card('Propostas', S.propostas.length ? S.propostas.map(p => `<div class="lin"><span class="cresce">${esc(S.jog[p.j].n)} <span class="mut">${esc(S.clubes[p.c].n)}</span></span><b class="ouro">${din(p.v)}</b></div>`).join('') : '<p class="mut">Nenhuma proposta na mesa.</p>', irPara('mercado', 'Ir ao mercado'))}
  </div>`;
}

// ---------- Elenco ----------
// Ordem das listas de jogadores: goleiros, defensores, meias e atacantes; em cada posição, do mais forte ao mais fraco
const porPosicao = (a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.f - a.f;
function telaElenco() {
  const js = elenco(S.meu).sort(porPosicao);
  if (noMundial()) return telaConvocados(js);
  return `${titulo('Elenco', 'O ponto verde marca quem está entre os titulares.')}
  <div class="faixa">${numero('Jogadores', js.length)}${numero('Força média', media(js.map(j => j.f)).toFixed(1).replace('.', ','))}${numero('Valor do elenco', din(js.reduce((s, j) => s + valor(j), 0)))}${numero('Salários por rodada', din(folha()))}</div>
  <section class="card"><table class="lista"><thead><tr><th class="l">Pos.</th><th class="l">Jogador</th><th>Idade</th><th>Força</th><th>Situação</th><th class="so">Jogos</th><th>Gols</th><th class="so">Amarelos</th><th class="so">Valor</th><th class="so">Salário</th></tr></thead>
  <tbody>${js.map((j, i) => `<tr class="${i && js[i - 1].pos !== j.pos ? 'grupo' : ''}"><td class="l"><span class="tag">${esc(j.pos)}</span></td><td class="l"><span class="${S.titulares.includes(j.id) ? 'titular' : ''}">${esc(j.n)}</span>${selo(j)}</td><td>${idade(j)}</td><td><b>${+j.f}</b></td><td>${status(j)}</td><td class="so">${+j.jogos}</td><td>${+j.gols}</td><td class="so">${+j.am}</td><td class="so">${din(valor(j))}</td><td class="so">${din(salario(j))}</td></tr>`).join('')}</tbody></table></section>`;
}

// ---------- Copa do Mundo ----------
const LETRAS = 'ABCDEFGHIJKL', letraDoGrupo = g => LETRAS[S.mundial.grupos.indexOf(g)];
const lugarNoGrupo = () => classificaGrupo(grupoDe(S.meu)).findIndex(t => t.id === S.meu) + 1;
const jogoDoGrupo = () => Math.min(diaDoMundial() + 1, JOGOS_DO_GRUPO.length);
const jogoDaVez = () => S.mundial.fases.length ? FASES_COPA[S.mundial.fases.length - 1] : `Grupo ${letraDoGrupo(grupoDe(S.meu))}, jogo ${jogoDoGrupo()} de ${JOGOS_DO_GRUPO.length}`;
// Até onde a seleção foi, para o aviso do fim e o histórico
const CAMPANHAS = ['Fase de grupos', ...FASES_COPA.slice(0, 4), 'Vice-campeão', 'Campeão'];
function numerosDoMundial() {
  const { clubes, meu } = S.mundial.outro, mata = S.mundial.fases.length;
  const fase = mata ? `<div><dt>Fase</dt><dd>${S.fim ? CAMPANHAS[campanhaNaCopa()] : FASES_COPA[mata - 1].replace(' de final', '')}</dd></div>` : `<div><dt>Grupo ${letraDoGrupo(grupoDe(S.meu))}</dt><dd>${diaDoMundial() ? lugarNoGrupo() + 'º lugar' : 'Estreia'}</dd></div>`;
  return `<div class="so"><dt>Copa do Mundo</dt><dd>${+S.mundial.ano}</dd></div>${fase}<div><dt>Jogo</dt><dd>${S.fim ? 'Encerrada' : diaDoMundial() + mata + (mata ? 0 : 1) + ' de 8'}</dd></div><div><dt>Seu clube</dt><dd>${esc(clubes[meu].n)}</dd></div>`;
}
// Os 3 jogos do técnico no grupo: adversário e, se já foi, o placar
function meusJogosNoGrupo() {
  const g = grupoDe(S.meu);
  return JOGOS_DO_GRUPO.map((pares, dia) => {
    const [a, b] = pares.map(p => p.map(i => g[i])).find(p => p.includes(S.meu)), r = (S.mundial.jogos[dia] || []).find(j => j.includes(S.meu));
    return { dia, adv:S.clubes[a === S.meu ? b : a], placar:r && (a === S.meu ? [r[1], r[2]] : [r[2], r[1]]) };
  });
}
// O mesmo no mata-mata; as fases a que ele ainda não chegou ficam vazias
function meusMataMatas() {
  return FASES_COPA.map((nome, f) => {
    const k = S.mundial.fases[f] && S.mundial.fases[f].find(x => [x.a, x.b].includes(S.meu)); if (!k) return { nome };
    const lado = v => v && (k.a === S.meu ? v : [v[1], v[0]]);
    return { nome, adv:S.clubes[k.a === S.meu ? k.b : k.a], placar:lado(k.jogos[0]), pen:lado(k.pen) };
  });
}
function caminhoNaCopa() {
  const casas = [...meusJogosNoGrupo().map(j => ({ ...j, nome:`Grupo, jogo ${j.dia + 1}` })), ...meusMataMatas()], agora = S.fim ? -1 : casas.findIndex(j => !j.placar);
  const casa = ({ nome, adv, placar, pen }, i) => adv
    ? `<li class="${i === agora ? 'agora' : ''}"><small>${nome}</small>${camisa(adv)}<span>${esc(adv.n)}</span><b>${placar ? `${+placar[0]} x ${+placar[1]}` : i === agora ? 'Agora' : 'A jogar'}</b>${pen ? `<small class="ouro">${+pen[0]} x ${+pen[1]} pên.</small>` : ''}</li>`
    : `<li class="falta"><small>${nome}</small><span class="interroga">?</span><span>A definir</span></li>`;
  return card('Seu caminho na Copa', `<ol class="caminho">${casas.map(casa).join('')}</ol>`, '<span class="mut">8 jogos até o título</span>', 'solto');
}
// Tabela de um grupo. Verde passa direto; dourado é um dos melhores terceiros
function tabelaDoGrupo(g, linhas = classificaGrupo(g), terceiros = diaDoMundial() ? terceirosQuePassam() : []) {
  return `<table class="grupo-copa"><thead><tr><th class="l">Grupo ${letraDoGrupo(g)}</th><th>P</th><th>J</th><th>SG</th><th>GP</th></tr></thead><tbody>${linhas.map((t, i) => `<tr class="${i < 2 ? 'passa' : terceiros.includes(t.id) ? 'terceiro' : ''} ${t.id === S.meu ? 'eu' : ''}"><td class="l"><span class="clube">${camisa(S.clubes[t.id])}${esc(S.clubes[t.id].n)}</span></td><td><b>${t.p}</b></td><td>${t.j}</td><td>${t.sg > 0 ? '+' : ''}${t.sg}</td><td>${t.gp}</td></tr>`).join('')}</tbody></table>`;
}

// No mata-mata: o jogo de onde sai o próximo adversário
function quemVemDepois(meu) {
  const fase = faseDoMundial(), outro = fase[fase.indexOf(meu) ^ 1];
  return card(outro ? 'Se passar, você pega' : 'É a final!', outro ? `<p class="mut">Quem vencer este jogo:</p>${chave(outro)}` : '<p class="mut">Só falta este jogo para o título.</p>', irPara('tabela', 'Ver a chave'));
}

function telaSelecao() {
  const eu = S.clubes[S.meu], mata = meuMataMata(), adv = mata ? S.clubes[mata.a === S.meu ? mata.b : mata.a] : meusJogosNoGrupo()[diaDoMundial()].adv, prob = problemasEscalacao(), g = grupoDe(S.meu), js = elenco(S.meu);
  // Resultados do grupo e do mata-mata; quem passou nos pênaltis conta como vitória
  const forma = id => [...classificaGrupo(grupoDe(id)).find(t => t.id === id).u, ...S.mundial.fases.flat().filter(c => c.passa === id).map(() => 'V')].slice(-5).map(pilula).join('');
  const lado = x => `<div class="lado">${camisa(x)}<b>${esc(x.n)}</b><span class="mut">Força ${+x.base}</span><span class="forma">${forma(x.id)}</span></div>`;
  const fora = js.filter(j => j.les || suspenso(j)), destaques = [...js].sort((a, b) => b.f - a.f).slice(0, 5);
  return `${titulo(`Copa do Mundo ${+S.mundial.ano}`, 'Escale a seleção e jogue. O seu clube espera por você.')}
  <section class="card proximo"><div class="cab"><h2>Próximo jogo</h2><span class="mut ouro">${jogoDaVez()}, ${mata ? 'jogo único em ' : ''}campo neutro</span></div>
    <div class="duelo">${lado(eu)}<span class="versus">x</span>${lado(adv)}</div>${alerta(prob)}
    <div class="row centro-x"><button class="go" data-a="jogar" ${prob ? 'disabled' : ''}>${rotuloJogar()}</button><button data-a="aba" data-v="time">Ajustar escalação</button></div></section>
  ${caminhoNaCopa()}
  <div class="grade">
    ${mata ? quemVemDepois(mata) : card('Seu grupo', tabelaDoGrupo(g), irPara('tabela', 'Ver os 12 grupos'))}
    ${card('Destaques', destaques.map(j => `<div class="lin"><span class="tag">${esc(j.pos)}</span><span class="cresce">${esc(j.n)}</span><b>${+j.f}</b></div>`).join(''), irPara('elenco', 'Ver os 26'))}
    ${card('Situação do elenco', fora.map(j => `<div class="lin"><span class="cresce">${esc(j.n)}</span>${status(j)}</div>`).join('') || '<p class="mut">Todos à disposição.</p>', irPara('time', 'Escalação'))}
  </div>`;
}
function telaConvocados(js) {
  return `${titulo('Convocados', 'Os 26 da seleção. O ponto verde marca quem está entre os titulares.')}
  <section class="card"><table class="lista"><thead><tr><th class="l">Pos.</th><th class="l">Jogador</th><th>Idade</th><th>Força</th><th>Situação</th><th>Gols</th></tr></thead>
  <tbody>${js.map((j, i) => `<tr class="${i && js[i - 1].pos !== j.pos ? 'grupo' : ''}"><td class="l"><span class="tag">${esc(j.pos)}</span></td><td class="l"><span class="${S.titulares.includes(j.id) ? 'titular' : ''}">${esc(j.n)}</span></td><td>${idade(j)}</td><td><b>${+j.f}</b></td><td>${status(j)}</td><td>${+j.gols}</td></tr>`).join('')}</tbody></table></section>`;
}
function telaMundial() {
  const { fases, campeao, ano } = S.mundial, mata = fases.length && serieVista !== 'grupos';
  const abas = fases.length ? `<div class="grupo-b">${botoes('serie', { grupos:'Grupos', mata:'Mata-mata' }, mata ? 'mata' : 'grupos')}</div>` : '';
  const topo = titulo(`Copa do Mundo ${+ano}`, mata ? 'Mata-mata em jogo único. Pênaltis entre parênteses.' : `Fase de grupos, ${diaDoMundial()} de ${JOGOS_DO_GRUPO.length} jogos disputados. Passam 32 das 48 seleções.`, abas)
    + (S.fim ? '<p class="aviso"><span>A sua Copa acabou.</span><button class="go" data-a="voltaClube">Voltar ao clube</button></p>' : '');
  if (!mata) return `${topo}<p class="mut legenda acima"><i class="g"></i>Passam direto <i class="o"></i>${MELHORES_TERCEIROS} melhores terceiros</p>
  <div class="grupos">${S.mundial.grupos.map(g => `<section class="card ${g.includes(S.meu) ? 'meu-grupo' : ''}">${tabelaDoGrupo(g)}</section>`).join('')}</div>`;
  // A chave vai das oitavas à final. Os 16 avos ficam em lista, senão a árvore teria 16 jogos de altura
  const i = fases[0].findIndex(c => [c.a, c.b].includes(S.meu));
  const arvore = chaveamento({ nomes:FASES, fases:fases.slice(1), quando:() => 'Jogo único', times:S.clubes, meu:S.meu, campeao, entrada:i < 0 ? -1 : i >> 1 });
  const lista = `<div class="cab solto"><h2>16 avos de final</h2><span class="mut">Quem passa entra na chave das oitavas</span></div><div class="jogos-copa">${fases[0].map(c => chave(c)).join('')}</div>`;
  return topo + (fases.length > 1 ? arvore + lista : lista + arvore);
}
function fimDaCopa() {
  const foi = campanhaNaCopa(), lugar = lugarNoGrupo(), nome = esc(S.clubes[S.meu].n), { outro, campeao } = S.mundial, clube = esc(outro.clubes[outro.meu].n);
  const como = foi === 6 ? `${nome} venceu a Copa do Mundo de ${+S.ano} com você no comando.` : foi === 5 ? `${nome} foi até a final e ficou com o vice.`
    : foi ? `${nome} caiu nas ${FASES_COPA[foi - 1].toLowerCase()}.`.replace('nas semifinal', 'na semifinal').replace('nas 16', 'nos 16') : `${nome} terminou em ${lugar}º lugar do Grupo ${letraDoGrupo(grupoDe(S.meu))}${lugar === 3 ? ', fora dos 8 melhores terceiros' : ''}.`;
  dialogo(`<h2>${foi === 6 ? 'Campeão do mundo!' : foi === 5 ? 'Vice-campeão do mundo' : 'Fim da sua Copa'}</h2><p>${como}</p>${foi === 6 ? '' : `<p>Título: <b>${esc(S.clubes[campeao].n)}</b>.</p>`}<div class="row"><button class="go" data-a="voltaClube">Voltar ao ${clube}</button><button data-a="verMundial">Ver a chave</button></div>`);
}
// Depois da Copa, uma boa campanha rende propostas de clubes para a temporada seguinte
function mostraPropostasDaCopa() {
  const meu = S.clubes[S.meu], { selecao, saldo, foi } = S.posCopa;
  const opcao = id => { const c = S.clubes[id]; return `<button data-a="depoisDaCopa" data-v="${esc(id)}">${camisa(c)}<span><b>${esc(c.n)}</b><small>Série ${c.serie}, ${posicao(id)}º lugar em ${+S.ano}<br>Força ${forca(id).toFixed(0)}, caixa de ${din(c.caixa)}<br>${contasDoClube(id)}</small></span></button>`; };
  dialogo(`<h2>${quantosQuerem(S.convites.length)}</h2><p>Sua campanha na Copa (${esc(selecao)}, ${CAMPANHAS[foi].toLowerCase()}) ${saldo > 0 ? 'impressionou' : 'chamou a atenção'}. Se aceitar, você começa ${+S.ano + 1} no clube novo.</p><div class="convites">${S.convites.map(opcao).join('')}</div><button data-a="depoisDaCopa" data-v="">Ficar no ${esc(meu.n)}</button>`);
}

// ---------- Escalação ----------
const LINHAS_CAMPO = '<svg class="l deitado" viewBox="0 0 105 68" preserveAspectRatio="none" aria-hidden="true"><path d="M1.5 1.5h102v65h-102zM52.5 1.5v65M1.5 15h15v38h-15M103.5 15h-15v38h15M1.5 25h5.5v18H1.5M103.5 25H98v18h5.5"/><ellipse cx="52.5" cy="34" rx="8.5" ry="8.5"/></svg><svg class="l em-pe" viewBox="0 0 68 105" preserveAspectRatio="none" aria-hidden="true"><path d="M1.5 1.5h65v102h-65zM1.5 52.5h65M15 1.5v15h38v-15M15 103.5v-15h38v15M25 1.5V7h18V1.5M25 103.5V98h18v5.5"/><ellipse cx="34" cy="52.5" rx="8.5" ry="8.5"/></svg>';

// O que o botão Escalar os melhores fez: um bloco para quem entrou, um para quem saiu e um para quem joga cansado
function resumoDaEscalacao({ entram, saem, cansados, titulo = 'Este já é o melhor time para hoje', nota = '', extra = '' }) {
  const motivo = j => j.les ? ' <small>machucado</small>' : suspenso(j) ? ' <small>suspenso</small>' : '';
  const bloco = (cls, nome, ids) => ids.length ? `<div class="${cls}"><h3>${nome}</h3><ul>${ids.map(i => S.jog[i]).map(j => `<li>${esc(curto(j.n))}${motivo(j)}</li>`).join('')}</ul></div>` : '';
  return `<section class="card resumo" role="status">${entram.length ? '' : `<div class="entrou"><h3>${titulo}</h3></div>`}${bloco('entrou', 'Entraram', entram)}${bloco('saiu', 'Saíram', saem)}${bloco('cansou', 'Vão jogar cansados', cansados)}${nota || extra ? `<p class="mut">${[nota, extra].filter(Boolean).join('<br>')}</p>` : ''}</section>`;
}

function telaTime() {
  const c = S.clubes[S.meu], prob = problemasEscalacao(), vs = vagas(S.formacao), ys = [88, 64, 39, 14];
  const campo = lugares(S.formacao).map(({ linha, x }, v) => noCampo({ j:S.jog[S.titulares[v]], vaga:v, pos:vs[v], clube:c, x, y:ys[linha], acao:`data-a="vaga" data-v="${v}"`, cls:`${sel === v ? 'sel' : ''} ${S.jog[S.titulares[v]] && !apto(S.jog[S.titulares[v]]) ? 'fora-do-jogo' : ''}` })).join('');
  // Na lista só ficam os reservas: os titulares já estão no campo
  const js = elenco(S.meu).filter(j => !S.titulares.includes(j.id)).sort(porPosicao), naVaga = j => sel === null ? j.f : Math.round(rendeNaVaga(j, vs[sel]));
  // Com uma vaga escolhida, a posição dela vem primeiro, depois as mais próximas no campo, e o goleiro por último.
  // Dentro de cada posição, machucados e suspensos ficam no fim
  const daVaga = POS.indexOf(vs[sel]), ordem = j => { const p = POS.indexOf(j.pos); return p === daVaga ? 0 : p === 0 ? 9 : Math.abs(p - daVaga) - p / 10; };
  if (sel !== null) js.sort((a, b) => ordem(a) - ordem(b) || apto(b) - apto(a) || naVaga(b) - naVaga(a));
  const dito = recado; recado = null; // aparece uma vez só, logo depois do clique
  // Qual dos times está em campo agora, para destacar o botão
  const igual = x => x && x.formacao === S.formacao && String(x.titulares) === String(S.titulares);
  const emCampo = igual(timeSalvo('titulares')) ? 'titulares' : igual(S.salva && timeSalvo('reservas')) ? 'reservas' : igual({ formacao:S.formacao, titulares:escalaAuto(S.meu, S.formacao) }) ? 'melhores' : '';
  return `${titulo('Escalação', sel === null ? 'Toque numa camisa e depois no jogador que entra no lugar.' : `Agora escolha quem fica na vaga ${sel + 1} (${vs[sel]}).`, `<button class="go" data-a="jogar" ${prob ? 'disabled' : ''}>${rotuloJogar()}</button>`)}
  ${alerta(prob)}${dito ? resumoDaEscalacao(dito) : ''}
  <div class="time"><section class="card"><div class="cab"><div class="row"><select id="formacao" aria-label="Formação">${Object.keys(FORMACOES).map(f => `<option ${f === S.formacao ? 'selected' : ''}>${f}</option>`).join('')}</select><div class="grupo-b" role="group" aria-label="Escolher o time">${botoes('usaTime', { titulares:'Titulares', reservas:'Reservas', melhores:'Melhores' }, emCampo)}</div><button data-a="querSalvar">Salvar escalação</button></div>${irPara('taticas', 'Táticas')}</div>
  <div class="campo solo">${LINHAS_CAMPO}${campo}</div></section>
  <section class="card"><div class="cab"><h2>Reservas</h2><span class="mut">${js.length} no banco</span></div>
  <table class="lista clica"><thead><tr><th class="l">Pos.</th><th class="l">Jogador</th><th>${sel === null ? 'Força' : 'Na vaga'}</th><th>Situação</th></tr></thead><tbody>${js.map((j, i) => `<tr data-a="jogador" data-v="${+j.id}" class="${i && js[i - 1].pos !== j.pos ? 'grupo' : ''}"><td class="l"><span class="tag">${esc(j.pos)}</span></td><td class="l"><button class="n">${esc(j.n)}</button></td><td><b>${naVaga(j)}</b></td><td>${status(j)}</td></tr>`).join('')}</tbody></table></section></div>`;
}

// ---------- Táticas ----------
// Faz uma troca automática no time e conta o que mudou
function trocaTime(faz, textos = {}) {
  const antes = S.titulares.filter(Boolean), rendia = rendimento(S.titulares);
  faz(); sel = null;
  const time = S.titulares.filter(Boolean), rende = rendimento(S.titulares);
  recado = { entram:time.filter(i => !antes.includes(i)), saem:antes.filter(i => !time.includes(i)), cansados:time.filter(i => S.jog[i].en < CANSADO), nota:!time.some(i => !antes.includes(i)) ? '' : rende === rendia ? `Rendimento do time para hoje: continua em <b>${rende}</b>.` : `Rendimento do time para hoje: de ${rendia} para <b>${rende}</b>.`, ...textos };
  desenha();
}
const mudaFormacao = f => { S.formacao = f; S.titulares = encaixa(S.titulares, f); sel = null; desenha(); };
function telaTaticas() {
  const mini = f => { const ys = [92, 70, 44, 16]; return `<svg class="mini" viewBox="0 0 100 100" aria-hidden="true"><path d="M2 2h96v96H2zM2 50h96"/>${lugares(f).map(({ linha, x }) => `<circle cx="${x}" cy="${ys[linha]}" r="5"/>`).join('')}</svg>`; };
  // Usa a mesma conta do motor, com os titulares de agora em cada formação
  const opcoes = Object.keys(FORMACOES).map(f => { const s = setores({ formacao:f, vagas:vagas(f), onze:encaixa(S.titulares, f) }); return `<button data-a="formacao" data-v="${f}" class="opcao ${f === S.formacao ? 'on' : ''}" aria-pressed="${f === S.formacao}">${mini(f)}<b>${f}</b><small>Ataque ${s.ata.toFixed(0)}<br>Defesa ${s.def.toFixed(0)}</small></button>`; }).join('');
  const efeito = m => m === 1 ? 'Ritmo normal: não muda a média de gols do jogo.' : `Jogo ${m > 1 ? 'aberto' : 'travado'}: cerca de ${Math.round(Math.abs(m - 1) * 100)}% ${m > 1 ? 'mais' : 'menos'} gols esperados, para os dois times.`;
  return `${titulo('Táticas', 'Valem a partir da próxima partida. Durante o jogo, pause para mudar a formação.')}
  ${card('Formação', `<div class="opcoes">${opcoes}</div><p class="mut">Ataque e defesa calculados com os seus titulares. Trocar de formação mantém os mesmos jogadores.</p>`)}
  ${card('Estilo de jogo', `<div class="opcoes largas">${Object.entries(ESTILOS).map(([k, [n, m]]) => `<button data-a="estilo" data-v="${k}" class="opcao ${k === S.estilo ? 'on' : ''}" aria-pressed="${k === S.estilo}"><b>${n}</b><small>${efeito(m)}</small></button>`).join('')}</div>`)}`;
}

// ---------- Competições ----------
const artilheiros = serie => Object.values(S.jog).filter(j => j.gols && S.clubes[j.clube].serie === serie).sort((a, b) => b.gols - a.gols);
// ---------- Chaveamento: serve para qualquer mata-mata ----------
// Um confronto: os dois times, os gols de cada jogo e quem passou. cima é o time que fica na linha de cima
function chave(c, times = S.clubes, meu = S.meu, cima = c.a) {
  const gols = i => c.jogos.map(j => j[i]).join(' + ') + (c.pen ? ` <small>(${c.pen[i]})</small>` : '');
  const linha = (id, i) => `<div class="${c.passa === id ? 'passou' : c.passa ? 'caiu' : ''}">${camisa(times[id])}<span class="cresce" title="${esc(times[id].n)}">${esc(times[id].n)}</span><b>${gols(i)}</b></div>`;
  const linhas = [linha(c.a, 0), linha(c.b, 1)];
  return `<div class="chave ${[c.a, c.b].includes(meu) ? 'minha' : ''}">${(cima === c.b ? linhas.reverse() : linhas).join('')}</div>`;
}
// A árvore inteira. nomes: as fases, na ordem. fases: os confrontos já definidos de cada uma; o vencedor do
// jogo i vai para o jogo i / 2 da fase seguinte. quando: a data de cada fase. A última fase é a final.
// entrada: se a primeira fase ainda não saiu, em qual jogo dela o técnico pode entrar
function chaveamento({ nomes, fases, quando, times, meu, campeao, entrada = -1 }) {
  const ultima = nomes.length - 1, tem = (c, id) => !!c && [c.a, c.b].includes(id);
  // Caminho do técnico: os jogos que fez e, se ainda está vivo, os que faltam até a final
  const caminho = [];
  for (let f = 0; f <= ultima; f++) {
    const i = fases[f] ? fases[f].findIndex(c => tem(c, meu)) : !f ? entrada : caminho[f - 1] >= 0 ? caminho[f - 1] >> 1 : -1;
    const antes = f && fases[f - 1] && fases[f - 1][caminho[f - 1]];
    caminho.push(antes && antes.passa && antes.passa !== meu ? -1 : i);
  }
  const vazio = '<div><i class="sem-time"></i><span class="cresce">A definir</span></div>';
  const no = (f, i) => {
    const c = fases[f] && fases[f][i], meuNo = caminho[f] === i;
    const classe = `${meuNo && f && caminho[f - 1] >= 0 ? 'chega' : ''} ${meuNo && caminho[f + 1] >= 0 ? 'segue' : ''}`;
    const cima = c && f ? fases[f - 1][i * 2].passa : undefined;
    return `<li class="${classe}">${c ? chave(c, times, meu, cima) : `<div class="chave vaga ${meuNo ? 'minha' : ''}">${vazio}${vazio}</div>`}${f === ultima ? taca : ''}</li>`;
  };
  const taca = `<div class="taca ${campeao ? 'ganha' : ''}">${icone('tabela')}${campeao ? `${camisa(times[campeao])}<b>${esc(times[campeao].n)}</b>` : ''}<span class="mut">${campeao ? 'Campeão' : 'Campeão a definir'}</span></div>`;
  return `<div class="arvore" style="--fases:${nomes.length}" tabindex="0" role="region" aria-label="Chaveamento">${nomes.map((nome, f) =>
    `<section class="${f === fases.length - 1 ? 'atual' : ''}"><h2>${nome}</h2><p class="mut">${quando(f)}</p><ol>${Array.from({ length:2 ** (ultima - f) }, (_, i) => no(f, i)).join('')}</ol></section>`).join('')}</div>`;
}
// Em tela estreita a árvore rola para o lado: já abre na fase atual
const mostraFaseAtual = () => { const a = document.querySelector('.arvore'), fase = a && a.querySelector('.atual'); if (fase) a.scrollLeft = fase.offsetLeft - a.offsetLeft; };
const abasCompeticoes = atual => `<div class="grupo-b">${botoes('serie', { A:'Série A', B:'Série B', L:'Libertadores' }, atual)}</div>`;
function telaCopa() {
  const l = S.lib;
  if (!l) return `${titulo('Competições', 'Libertadores', abasCompeticoes('L'))}<section class="card"><p class="mut">A Libertadores começa na próxima temporada, com os ${VAGAS_LIB} primeiros da Série A.</p></section>`;
  const quando = f => f === 3 ? `Jogo único, após a rodada ${DATAS_LIB[6]}` : `Após as rodadas ${DATAS_LIB[f * 2]} e ${DATAS_LIB[f * 2 + 1]}`;
  return `${titulo('Competições', `Libertadores ${+l.ano}, mata-mata em ida e volta. Pênaltis entre parênteses.`, abasCompeticoes('L'))}
  ${chaveamento({ nomes:FASES, fases:l.fases, quando, times:S.clubes, meu:S.meu, campeao:l.campeao })}`;
}

function telaTabela() {
  if (serieVista === 'L') return telaCopa();
  const serie = serieVista || minhaSerie(), daqui = x => S.clubes[x[0]].serie === serie;
  const art = artilheiros(serie).slice(0, 10), ult = S.rodada ? S.res[S.rodada - 1].filter(daqui) : null;
  return `${titulo('Competições', `Temporada ${+S.ano}, pontos corridos em ${RODADAS} rodadas`, abasCompeticoes(serie))}
  <div class="tabela-lado"><section class="card"><div class="cab"><h2>Classificação</h2></div><table class="cla"><thead><tr><th class="l">#</th><th class="l">Clube</th><th>P</th><th>J</th><th>V</th><th class="so">E</th><th class="so">D</th><th class="so">GP</th><th class="so">GC</th><th>SG</th><th class="so">Últimos</th></tr></thead><tbody>${classificacao(serie).map((t, i) => `<tr class="${i < 4 ? 'g4' : i > 15 ? 'z4' : ''} ${t.id === S.meu ? 'eu' : ''}"><td class="l">${i + 1}</td><td class="l"><span class="clube">${camisa(S.clubes[t.id])}${esc(S.clubes[t.id].n)}</span></td><td><b>${t.p}</b></td><td>${t.j}</td><td>${t.v}</td><td class="so">${t.e}</td><td class="so">${t.d}</td><td class="so">${t.gp}</td><td class="so">${t.gc}</td><td>${t.sg}</td><td class="so"><span class="forma">${t.u.map(pilula).join('')}</span></td></tr>`).join('')}</tbody></table>
  <p class="mut legenda"><i class="g"></i>${serie === 'A' ? 'Libertadores' : 'Sobem para a Série A'} <i class="z"></i>${serie === 'A' ? 'Caem para a Série B' : 'Zona de demissão do técnico'}</p></section>
  <div class="pilha">${card(ult ? 'Resultados da rodada ' + S.rodada : 'Primeira rodada', (ult || S.jogos[0].filter(daqui).map(([a, b]) => [a, '', '', b])).map(([a, x, y, b]) => `<div class="jg ${[a, b].includes(S.meu) ? 'meu' : ''}"><span>${esc(S.clubes[a].n)}</span><b>${esc(x)} x ${esc(y)}</b><span>${esc(S.clubes[b].n)}</span></div>`).join(''))}
  ${card('Artilharia', art.length ? art.map((j, i) => `<div class="lin"><b class="pos">${i + 1}</b><span class="cresce">${esc(j.n)} <span class="mut">${esc(S.clubes[j.clube].n)}</span></span><b>${+j.gols}</b></div>`).join('') : '<p class="mut">Os gols aparecem depois da primeira rodada.</p>')}</div></div>`;
}

// ---------- Calendário ----------
function jogosNaCopa() {
  const meus = S.lib ? S.lib.fases.map((f, i) => [i, f.find(c => c.a === S.meu || c.b === S.meu)]).filter(x => x[1]) : [];
  return meus.length ? card('Libertadores', meus.map(([i, c]) => `<div class="lin"><span class="cresce">${FASES[i]} <span class="mut">${c.passa ? (c.passa === S.meu ? 'passou' : 'eliminado') : 'depois da rodada ' + DATAS_LIB[i * 2 + c.jogos.length]}</span></span></div>${chave(c)}`).join(''), '<button class="link" data-a="verCopa">Ver a chave</button>', 'solto') : '';
}

function telaCalendario() {
  const linha = r => { const g = jogoDaRodada(r); return `<div class="lin ${r === S.rodada ? 'eu' : ''}"><b class="pos">${r + 1}</b>${camisa(g.adv)}<span class="cresce">${esc(g.adv.n)} <span class="mut">${g.casa ? 'casa' : 'fora'}</span></span>${g.v ? `<b>${g.gf} x ${g.gc}</b>${pilula(g.v)}` : `<span class="mut">${r === S.rodada ? 'Próximo' : 'A jogar'}</span>`}</div>`; };
  const parte = (t, de) => card(t, Array.from({ length:RODADAS / 2 }, (_, i) => linha(de + i)).join(''));
  return `${titulo('Calendário', `Os ${RODADAS} jogos do ${esc(S.clubes[S.meu].n)} na ${nomeSerie(minhaSerie())} ${+S.ano}. O placar mostra primeiro os seus gols.`)}${jogosNaCopa()}<div class="meio-a-meio">${parte('Turno', 0)}${parte('Returno', RODADAS / 2)}</div>`;
}

// ---------- Notícias: só fatos que o jogo já registrou ----------
function telaNoticias() {
  const n = [], c = S.clubes[S.meu], por = (tema, ico, t, txt = '') => n.push({ tema, ico, t, txt }), cl = classificacao();
  const g = S.rodada ? jogoDaRodada(S.rodada - 1) : null;
  if (g && g.v) por('Rodada ' + S.rodada, 'gol', `${c.n} ${{ V:'vence', E:'empata com', D:'perde para' }[g.v]} o ${g.adv.n}: ${g.gf} x ${g.gc}`, `Jogo no ${g.est}. O time está em ${posicao(S.meu)}º lugar.`);
  if (S.rodada) {
    por('Série ' + c.serie, 'tabela', `${S.clubes[cl[0].id].n} lidera com ${cl[0].p} pontos`, `${S.clubes[cl[1].id].n} vem em segundo, com ${cl[1].p}.`);
    const maior = S.res[S.res.length - 1].filter(x => S.clubes[x[0]].serie === c.serie).sort((a, b) => Math.abs(b[1] - b[2]) - Math.abs(a[1] - a[2]))[0];
    if (Math.abs(maior[1] - maior[2]) > 1) por('Rodada ' + S.rodada, 'gol', `Maior vitória da rodada: ${S.clubes[maior[0]].n} ${maior[1]} x ${maior[2]} ${S.clubes[maior[3]].n}`);
    const art = artilheiros(c.serie)[0];
    if (art) por('Artilharia', 'gol', `${art.n} é o artilheiro, com ${art.gols} ${art.gols > 1 ? 'gols' : 'gol'}`, S.clubes[art.clube].n);
  } else {
    por('Série ' + c.serie, 'tabela', `Começa a Série ${c.serie} ${S.ano}`, `O ${c.n} estreia contra o ${jogoDaRodada(0).adv.n}.`);
    const u = S.ultima, nomes = ids => ids.map(id => S.clubes[id].n).join(', ');
    if (u) {
      por('Acesso', 'tabela', `Sobem para a Série A: ${nomes(u.sobem)}`, `${S.clubes[u.campeaoB].n} foi o campeão da Série B de ${u.ano}.`);
      por('Rebaixamento', 'alerta', `Caem para a Série B: ${nomes(u.caem)}`);
      (u.pararam || []).filter(x => S.clubes[x.clube]).forEach(x => por('Aposentadoria', 'elenco', `${x.n} se aposenta aos ${x.idade} anos`, `O último clube foi o ${S.clubes[x.clube].n}.`));
      (u.subiram || []).map(id => S.jog[id]).filter(j => j && j.clube === S.meu).forEach(j => por('Base', 'elenco', `${j.n}, ${idade(j)} anos, sobe para o profissional`, promessa(j) ? 'A comissão técnica vê nele uma promessa.' : `Posição: ${j.pos}. Força ${j.f}.`));
      por('Título', 'tabela', `${S.clubes[u.campeaoA].n} foi o campeão brasileiro de ${u.ano}`);
    }
  }
  const lib = S.lib, nomeDe = id => S.clubes[id].n;
  if (!S.rodada && S.ultima && S.ultima.campeaoLib) por('Libertadores', 'tabela', `${nomeDe(S.ultima.campeaoLib)} é o campeão da Libertadores de ${S.ultima.ano}`);
  if (lib && lib.campeao && S.rodada < DATAS_LIB[6] + 3) por('Libertadores', 'tabela', `${nomeDe(lib.campeao)} conquista a Libertadores`);
  else if (lib && !lib.campeao) {
    const vez = confrontosDaVez(), meu = meuConfronto();
    if (meu) por('Libertadores', 'tabela', `${c.n} enfrenta o ${nomeDe(meu.a === S.meu ? meu.b : meu.a)} pela Libertadores`, `${FASES[faseDaCopa()]}, depois da rodada ${DATAS_LIB[lib.dia]}.`);
    else if (faseDaCopa() > 1) por('Libertadores', 'tabela', `${FASES[faseDaCopa()]} da Libertadores: ${vez.map(x => nomeDe(x.a) + ' x ' + nomeDe(x.b)).join(', ')}`);
  }
  const ps = S.tecnico.passagens[S.tecnico.passagens.length - 1];
  if (!(ps.v + ps.e + ps.d)) por('Técnico', 'elenco', `${S.tecnico.nome} é o novo técnico do ${c.n}`);
  if (S.conf < 30) por('Diretoria', 'alerta', `Diretoria do ${c.n} demonstra insatisfação`, `A confiança no técnico caiu para ${Math.round(S.conf)} de 100.`);
  else if (S.conf >= 75 && S.rodada) por('Técnico', 'elenco', `Trabalho de ${S.tecnico.nome} chama a atenção de outros clubes`, `A confiança da diretoria do ${c.n} está em ${Math.round(S.conf)} de 100.`);
  else if (!S.rodada) por('Diretoria', 'clube', `Diretoria do ${c.n} define a meta: terminar até o ${S.meta}º lugar`);
  (S.semTecnico || []).forEach(id => por('Técnicos', 'alerta', `${S.clubes[id].n} demite o técnico`, `O time está em ${posicao(id)}º lugar na Série ${S.clubes[id].serie}.`));
  if (c.caixa < 0) por('Finanças', 'alerta', `${c.n} está com o caixa no vermelho`, `O saldo é de ${din(c.caixa)}.`);
  elenco(S.meu).filter(j => j.les).forEach(j => por('Lesão', 'lesao', `${j.n} está machucado`, `Volta em ${j.les} ${j.les > 1 ? 'rodadas' : 'rodada'}.`));
  elenco(S.meu).filter(j => j.susp).forEach(j => por('Suspensão', 'vermelho', `${j.n} está suspenso para a próxima rodada do campeonato`));
  elenco(S.meu).filter(j => j.suspLib).forEach(j => por('Suspensão', 'vermelho', `${j.n} está suspenso para o próximo jogo da Libertadores`));
  S.propostas.forEach(p => por('Mercado', 'mercado', `${S.clubes[p.c].n} quer ${S.jog[p.j].n}`, `A proposta é de ${din(p.v)}.`));
  // O extrato guarda a temporada passada também: para na última premiação
  const corte = S.extrato.findIndex(x => x.txt.startsWith('Premiação'));
  S.extrato.slice(0, corte < 0 ? undefined : corte).filter(x => /^(Compra|Venda) de /.test(x.txt)).forEach(x => { const nome = x.txt.replace(/^(Compra|Venda) de /, ''); por('Transferência', 'mercado', x.v < 0 ? `${c.n} contrata ${nome}` : `${c.n} vende ${nome}`, `Valor: ${din(Math.abs(x.v))}, antes da rodada ${x.r}.`); });
  return `${titulo('Notícias', 'O que está acontecendo no campeonato e no seu clube.')}<div class="noticias">${n.map((x, i) => `<article class="card ${i ? '' : 'manchete'}"><span class="tema">${icone(x.ico)}${esc(x.tema)}</span><h2>${esc(x.t)}</h2>${x.txt ? `<p class="mut">${esc(x.txt)}</p>` : ''}</article>`).join('')}</div>`;
}

// ---------- Histórico da carreira ----------
const NIVEIS = [
  ['Iniciante', 'Com uma boa temporada, qualquer clube da Série A pode chamar você, até os grandes.'],
  ['Conhecido', 'Você já mostrou trabalho na Série A.'],
  ['Consolidado', 'Seu nome é respeitado em todo o país.'],
  ['Elite', 'Você está entre os melhores técnicos do mundo.']
];
function cartaoDaReputacao() {
  const r = reputacao(), item = (txt, feito) => `<div class="lin"><span class="cresce">${txt}</span><b class="${feito ? 'bom' : 'mut'}">${feito ? 'Feito' : 'Falta'}</b></div>`;
  const falta = [
    item('Cumprir a meta da diretoria numa temporada da Série A', false),
    item(`Comandar um grande da Série A por ${JOGOS_NO_GRANDE} jogos <span class="mut">${Math.min(r.jogos, JOGOS_NO_GRANDE)} de ${JOGOS_NO_GRANDE}</span>`, r.grande) + item('Disputar uma Copa do Mundo', r.copa),
    item('Ganhar a Série A, a Libertadores ou a Copa do Mundo', r.titulo) + item('Fazer uma boa Copa do Mundo <span class="mut">chegar até onde se espera da seleção, ou além</span>', r.boa)
  ][r.nivel - 1];
  return card('Reputação', `<ol class="niveis">${NIVEIS.map(([n], i) => `<li class="${i < r.nivel ? 'on' : ''}"${i + 1 === r.nivel ? ' aria-current="step"' : ''}>${n}</li>`).join('')}</ol><p class="mut">${NIVEIS[r.nivel - 1][1]}</p>${falta ? `<h3>Para chegar a ${NIVEIS[r.nivel][0]}</h3>${falta}` : ''}`, '', 'inteiro');
}
function telaHistorico() {
  const t = S.tab[S.meu], ap = t.j ? Math.round(t.p / (t.j * 3) * 100) + '%' : 'Sem jogos';
  const n = numerosDaCarreira(), tec = S.tecnico;
  const passagens = [...tec.passagens].reverse().map((p, i) => `<tr class="${i ? '' : 'eu'}"><td class="l"><span class="clube">${camisa(S.clubes[p.clube])}${esc(S.clubes[p.clube].n)}</span></td><td>${+p.ano}</td><td>${p.v + p.e + p.d}</td><td>${+p.v}</td><td>${+p.e}</td><td>${+p.d}</td><td>${p.titulos.length}</td></tr>`).join('');
  return `${titulo('Histórico da carreira')}
  <div class="grade duas">${card(esc(tec.nome), `<div class="numeros">${numero('Jogos', n.j)}${numero('Vitórias', n.v)}${numero('Empates', n.e)}${numero('Derrotas', n.d)}${numero('Aproveitamento', n.j ? n.aproveitamento + '%' : 'Sem jogos')}${numero('Títulos', S.titulos.length, S.titulos.length ? 'ouro' : '')}</div>
  <table class="cla"><thead><tr><th class="l">Clube</th><th>Desde</th><th>J</th><th>V</th><th>E</th><th>D</th><th>Títulos</th></tr></thead><tbody>${passagens}</tbody></table>`, '<button class="link" data-a="renomeia">Mudar nome</button>', 'inteiro')}
  ${cartaoDaReputacao()}
  ${card('Títulos', S.titulos.length ? S.titulos.map(x => `<div class="lin"><span class="ouro">${icone('tabela')}</span><span class="cresce">Campeão da ${nomeSerie(x.serie)}${x.selecao ? ` <span class="mut">${esc(x.selecao)}</span>` : ''}</span><b>${+x.ano}</b></div>`).join('') : '<p class="mut">Nenhum título ainda. O primeiro aparece aqui.</p>')}
  ${(S.copas || []).length ? card('Copas do Mundo', S.copas.map(x => `<div class="lin"><span class="cresce">${esc(x.selecao)} <span class="mut">${CAMPANHAS[x.foi]}</span></span><b>${+x.ano}</b></div>`).join('')) : ''}
  ${card(`Campanha de ${+S.ano}`, `<div class="numeros">${numero('Clube', esc(S.clubes[S.meu].n))}${numero('Posição', t.j ? posicao(S.meu) + 'º' : 'Estreia')}${numero('Aproveitamento', ap)}${numero('Vitórias', t.v)}${numero('Empates', t.e)}${numero('Derrotas', t.d)}${numero('Gols feitos', t.gp)}${numero('Gols sofridos', t.gc)}${numero('Saldo', t.gp - t.gc)}</div>`)}
  ${card('Jogo salvo', '<p class="mut">O progresso fica só neste navegador. Para levar a outro aparelho, copie o código.</p><div class="row"><button data-a="copia">Copiar código</button><button data-a="carrega">Carregar código</button><button data-a="novo">Começar outro jogo</button></div>', '', 'inteiro')}</div>`;
}

// ---------- Mercado ----------
const achados = () => Object.values(S.jog).filter(j => j.clube !== S.meu && (!filtro.pos || j.pos === filtro.pos) && (!filtro.max || pedida(j) <= +filtro.max) && (!filtro.q || (j.n + ' ' + S.clubes[j.clube].n).toLocaleLowerCase('pt').includes(filtro.q.toLocaleLowerCase('pt')))).sort((a, b) => b.f - a.f);
function listaMercado() {
  const v = achados();
  return v.length ? `<table class="lista clica"><thead><tr><th class="l">Pos.</th><th class="l">Jogador</th><th>Idade</th><th>Força</th><th>Pedida</th></tr></thead><tbody>${v.slice(0, 40).map(j => `<tr data-a="negocia" data-v="${+j.id}"><td class="l"><span class="tag">${esc(j.pos)}</span></td><td class="l"><button class="n">${esc(j.n)}</button> <span class="mut">${esc(S.clubes[j.clube].n)}</span>${selo(j)}</td><td>${idade(j)}</td><td><b>${+j.f}</b></td><td class="nq">${din(pedida(j))}</td></tr>`).join('')}</tbody></table>${v.length > 40 ? `<p class="mut">Mostrando 40 de ${v.length}. Use os filtros para achar os outros.</p>` : ''}` : '<p class="mut">Ninguém com esses filtros. Aumente o preço máximo ou mude a posição.</p>';
}
function telaMercado() {
  const meus = elenco(S.meu).sort(porPosicao), nomes = { GOL:'Goleiros', DEF:'Defensores', MEI:'Meias', ATA:'Atacantes' };
  return `${titulo('Mercado', `Você tem ${din(S.clubes[S.meu].caixa)} em caixa e ${meus.length} jogadores.`)}
  ${aviso ? `<p class="aviso">${esc(aviso)}</p>` : ''}
  ${S.propostas.length ? card('Propostas na mesa', S.propostas.map((p, i) => `<div class="lin proposta"><span class="cresce">${esc(S.clubes[p.c].n)} oferece <b class="ouro">${din(p.v)}</b> por <b>${esc(S.jog[p.j].n)}</b> <span class="mut">força ${+S.jog[p.j].f}, vale ${din(valor(S.jog[p.j]))}</span></span><span class="row"><button class="go" data-a="vende" data-v="${i}">Vender</button><button data-a="recusa" data-v="${i}">Recusar</button></span></div>`).join(''), '', 'destaque') : ''}
  <div class="meio-a-meio">${card('Contratar', `<div class="filtros"><input id="fq" placeholder="Nome ou clube" aria-label="Buscar por nome ou clube" value="${esc(filtro.q)}"><select id="fpos" aria-label="Posição"><option value="">Posição</option>${POS.map(p => `<option ${p === filtro.pos ? 'selected' : ''}>${p}</option>`).join('')}</select><input id="fmax" type="number" min="0" inputmode="decimal" placeholder="Até R$ mi" aria-label="Preço máximo em milhões" value="${esc(filtro.max)}"></div><div id="achados">${listaMercado()}</div>`)}
  ${card('Vender', `<p class="mut">A venda é na hora, pelo valor do jogador. Às vezes um clube oferece mais por alguém do seu time.</p>${meus.map((j, i) => `${i && meus[i - 1].pos === j.pos ? '' : `<h3 class="posicao">${nomes[j.pos]}</h3>`}<div class="lin"><span class="tag">${esc(j.pos)}</span><span class="cresce">${esc(j.n)} <span class="mut">força ${+j.f}, ${din(valor(j))}</span>${seloFim(j)}</span><button data-a="querVender" data-v="${+j.id}" class="curto" aria-label="Vender ${esc(j.n)}">Vender</button></div>`).join('')}`)}</div>`;
}

// ---------- Finanças ----------
function telaClube() {
  const c = S.clubes[S.meu], pub = publico(c);
  return `${titulo('Finanças')}
  <div class="faixa">${numero('Em caixa', din(c.caixa), c.caixa < 0 ? 'ruim' : '')}${numero('TV e patrocínio por rodada', din(S.tv[S.meu]), 'bom')}${numero('Salários por rodada', din(-folha()), 'ruim')}${numero('Renda por jogo em casa', `<span id="renda">${din(pub * c.preco / 1e6)}</span>`, 'bom')}</div>
  <div class="meio-a-meio">${card(esc(c.est), `<div class="numeros">${numero('Capacidade', c.cap.toLocaleString('pt-BR'))}${numero('Público esperado', `<span id="pub">${pub.toLocaleString('pt-BR')}</span>`)}</div>
  <label for="preco">Ingresso: <b id="vpreco">R$ ${+c.preco}</b></label><input id="preco" type="range" min="20" max="140" step="5" value="${+c.preco}">
  <button data-a="obra" ${c.caixa < custoObra ? 'disabled' : ''}>Ampliar ${lugaresObra.toLocaleString('pt-BR')} lugares por ${din(custoObra)}</button>`)}
  ${card('Extrato', S.extrato.length ? S.extrato.slice(0, 12).map(x => `<div class="lin"><span class="mut rod">${x.r > RODADAS ? 'Final' : 'Rod. ' + +x.r}</span><span class="cresce">${esc(x.txt)}</span><b class="${x.v < 0 ? 'ruim' : 'bom'}">${din(x.v)}</b></div>`).join('') : '<p class="mut">As contas aparecem depois da primeira rodada.</p>')}</div>`;
}

const dialogo = html => { $('dlg').innerHTML = html; if (!$('dlg').open) $('dlg').showModal(); };

const fraseDoFim = j => {
  const n = temporadasQueFaltam(j);
  return !n ? '' : `<p class="aviso">${n === 1 ? `Esta é a última temporada dele. Ele se aposenta no fim de ${+j.ult}.` : `Ele joga esta temporada e mais ${n === 2 ? 'uma' : 'duas'}. Se aposenta no fim de ${+j.ult}.`}</p>`;
};
function negocia(id, msg = '') {
  const j = S.jog[id];
  dialogo(`<h2>${esc(j.n)}</h2><p>${j.pos}, ${esc(S.clubes[j.clube].n)}. ${idade(j)} anos, força ${+j.f}, salário de ${din(salario(j))} por rodada.</p>${fraseDoFim(j)}<p>O clube pede <b>${din(pedida(j))}</b>. Você tem ${din(S.clubes[S.meu].caixa)}.</p>${msg ? `<p class="aviso">${esc(msg)}</p>` : ''}<label for="lance">Sua oferta, em milhões de reais</label><input id="lance" type="number" step="0.1" min="0" value="${pedida(j)}"><div class="row"><button class="go" data-a="oferece" data-v="${+id}">Fazer oferta</button><button data-a="fecha">Fechar</button></div>`);
}

// ---------- Rodada ao vivo ----------
function comeca() {
  const mundial = noMundial(), copa = !mundial && copaAgora(), tab = mundial ? null : classificacao(), ps = mundial ? partidasDoMundial() : copa ? partidasDaCopa() : S.jogos[S.rodada].map(novaPartida), P = ps.find(p => p.a.clube === S.meu || p.b.clube === S.meu);
  L = { ps, P, eu:P.a.clube === S.meu ? P.a : P.b, vel:180, pausa:false, timer:0, vaga:null, abertas:[], fim:false, resumo:null, copa, mundial, pen:null, tab, rodada:S.rodada + 1, novo:null }; // abertas: vagas de quem saiu machucado e ainda não foi substituído
  pintado.clear();
  $('vivo').classList.toggle('na-copa', mundial);
  $('vivo').hidden = false; $('vivo').scrollTop = 0; document.body.style.overflow = 'hidden';
  for (const [el, l] of [['ca', P.a], ['cb', P.b]]) $(el).innerHTML = camisa(S.clubes[l.clube]) + `<span>${esc(S.clubes[l.clube].n)}</span>`;
  $('lances').innerHTML = '<p>Bola rolando em ' + esc(P.neutro ? 'campo neutro' : S.clubes[P.a.clube].est) + '.</p>';
  $('outros').innerHTML = ps.map((p, i) => p === P || !copa && !mundial && S.clubes[p.a.clube].serie !== minhaSerie() ? '' : `<div class="jg" id="jg${i}"><span>${esc(S.clubes[p.a.clube].n)}</span><b>0 x 0</b><span>${esc(S.clubes[p.b.clube].n)}</span></div>`).join('') || '<p class="mut">Hoje só tem a final.</p>';
  for (const l of [P.a, P.b]) if (l.fase) narra(TEXTO_FASE[l.fase][1](S.clubes[l.clube].n));
  Som.apito('inicio'); vivo(); relogio();
}
function encerra() { L.fim = true; narra('Fim de jogo!', 'marco'); L.resumo = L.mundial ? fechaDiaDoMundial(L.ps) : L.copa ? fechaDiaDaCopa(L.ps) : fechaRodada(L.ps); guarda(); }
const relogio = () => { clearTimeout(L.timer); if (!L.pausa && !L.fim) L.timer = setTimeout(passo, L.vel); };
const frases = {
  gol:n => sorteia([`GOL! ${n} manda pra rede!`, `GOL! ${n} não perdoa!`, `GOL! ${n} aparece livre e marca!`, `GOL! Golaço de ${n}!`]),
  quase:n => sorteia([`${n} arrisca e a bola passa raspando.`, `${n} chuta e o goleiro espalma!`, `Na trave! Quase gol de ${n}.`, `${n} cabeceia por cima.`]),
  amarelo:n => `Cartão amarelo para ${n}.`, vermelho:n => `Expulso! ${n} vai mais cedo pro chuveiro.`, lesao:n => `${n} sente e não consegue continuar.`
};
function narra(txt, cls = '') {
  const p = document.createElement('p'); p.className = cls;
  if (ICONES[cls]) p.innerHTML = icone(cls);
  const t = document.createElement('span'); t.textContent = txt; p.append(t); $('lances').prepend(p);
}
const pisca = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

function passo() {
  let para = false;
  L.ps.forEach((p, i) => {
    const e = minuto(p);
    if (!e) return;
    if (p === L.P) {
      narra(`${e.min}' ${S.clubes[e.l.clube].n}: ${frases[e.t](S.jog[e.id].n)}`, e.t);
      if (e.t === 'gol') { pisca($('pl'), 'gol'); Som.gol(e.l === L.eu); }
      if (e.t === 'lesao' && e.l !== L.eu && e.l.onze[e.vaga]) narra(`${e.min}' ${S.clubes[e.l.clube].n}: entra ${S.jog[e.l.onze[e.vaga]].n}.`, 'troca');
      if (e.l === L.eu && e.t === 'lesao') {
        L.abertas.push(e.vaga);
        if (L.eu.trocas < MAX_TROCAS) { para = true; L.vaga = e.vaga; }
      }
    } else if (e.t === 'gol') {
      const d = $('jg' + i); if (!d) return; // jogo da outra série não aparece
      d.querySelector('b').textContent = `${p.a.g} x ${p.b.g}`; pisca(d, 'gol');
    }
  });
  if (L.P.min === 45) { para = true; narra('Intervalo. Hora de mexer, professor.', 'marco'); Som.apito('intervalo'); }
  if (L.P.min >= 90) {
    Som.apito('fim');
    if ((L.copa || L.mundial) && vaiAosPenaltis(L.P)) { para = true; comecaPenaltis(); }
    else encerra();
  }
  if (para) L.pausa = true;
  vivo(); relogio();
}

// Só redesenha um pedaço quando a chave muda; senão os botões seriam refeitos a cada minuto
const pintado = new Map();
function pinta(id, chave, html) { const k = JSON.stringify(chave); if (pintado.get(id) !== k) { pintado.set(id, k); $(id).innerHTML = html(); } }

function campoAoVivo() {
  const { P } = L, mexer = L.pausa && !L.fim && !L.pen && L.eu.trocas < MAX_TROCAS, ys = [6.5, 18.5, 31, 43.5];
  const lado = (l, casa) => lugares(l.formacao).map(({ linha, x }, v) => {
    const j = S.jog[l.onze[v]], meu = l === L.eu, aberta = meu && L.abertas.includes(v);
    return noCampo({
      j, vaga:v, pos:l.vagas[v], clube:S.clubes[l.clube], x:casa ? x : 100 - x, y:casa ? ys[linha] : 100 - ys[linha],
      acao:mexer && meu && (j || aberta) ? `data-a="sub" data-v="${v}"` : '', vazio:aberta ? 'Vaga' : 'Fora',
      cls:`${meu && L.vaga === v ? 'sel' : ''} ${j && L.novo === j.id ? 'novo' : ''}`, selo:j && l.amarelos.includes(j.id) ? '<i class="selo"></i>' : ''
    });
  }).join('');
  const nome = l => `<span>${esc(S.clubes[l.clube].n)} <b>${l.formacao}</b></span>`;
  return `<div class="nomes">${nome(P.a)}${nome(P.b)}</div><div class="caixa-campo"><div class="campo duplo">${LINHAS_CAMPO}${lado(P.a, true)}${lado(P.b, false)}</div></div>`;
}

function vivo() {
  const { P } = L, l = L.eu, pode = l.trocas < MAX_TROCAS, conta = (x, ...ts) => P.lances.filter(e => e.l === x && ts.includes(e.t)).length;
  $('pl').textContent = `${P.a.g} x ${P.b.g}`; $('tempo').firstChild.style.width = P.min / .9 + '%';
  $('rel').textContent = L.fim ? 'Fim de jogo' : L.pen ? 'Pênaltis' : P.min === 45 && L.pausa ? 'Intervalo' : L.pausa ? `Parado aos ${P.min} minutos` : `${P.min} minutos`;
  $('rel').className = L.fim || L.pausa ? 'parado' : 'rolando';
  const ctl = L.fim ? '<button class="go" data-a="sai">Continuar</button>' : L.pen ? '<button data-a="simulaPen">Simular os pênaltis</button>' : `<button class="go" data-a="pausa">${L.pausa ? 'Seguir o jogo' : 'Pausar e mexer'}</button><div class="grupo-b">${botoes('vel', { 180:'Normal' }, String(L.vel))}${botoes('vel', { 50:'Rápido' }, String(L.vel))}</div><button data-a="som" class="so-icone" aria-pressed="${Som.ligado}" aria-label="Som da partida" title="${Som.ligado ? 'Desligar' : 'Ligar'} o som da partida">${icone(Som.ligado ? 'som' : 'mudo')}</button>`;
  if ($('ctl').dataset.h !== ctl) { $('ctl').innerHTML = ctl; $('ctl').dataset.h = ctl; }

  for (const [id, x] of [['ga', P.a], ['gb', P.b]]) pinta(id, [x.g], () => P.lances.filter(e => e.t === 'gol' && e.l === x).map(e => `<span>${esc(curto(S.jog[e.id].n))} ${e.min}'</span>`).join(''));
  const dados = [['Chances', 'gol', 'quase'], ['Amarelos', 'amarelo'], ['Vermelhos', 'vermelho']].map(([t, ...ts]) => [t, conta(P.a, ...ts), conta(P.b, ...ts)]).concat([['Trocas', P.a.trocas, P.b.trocas]]);
  pinta('numeros', dados, () => dados.map(([t, a, b]) => `<div class="cmp"><b>${a}</b><span>${t}</span><b>${b}</b></div>`).join(''));
  $('estrategia').hidden = L.fim || !!L.pen;
  pinta('estrategia', [l.estilo, l.formacao, L.pausa], () => `<h3>Estratégia</h3><div class="row"><select id="formacaoV" aria-label="Formação" ${L.pausa ? '' : 'disabled title="Pause o jogo para mudar a formação"'}>${Object.keys(FORMACOES).map(f => `<option ${f === l.formacao ? 'selected' : ''}>${f}</option>`).join('')}</select><div class="grupo-b">${botoes('estiloV', nomesEstilo, l.estilo)}</div></div>`);
  pinta('campoV', [l.formacao, P.a.onze, P.b.onze, P.a.amarelos, P.b.amarelos, L.abertas, L.pausa, L.vaga, L.fim, l.trocas], campoAoVivo);
  $('bancos').hidden = L.pausa || L.fim;
  pinta('bancos', [P.a.trocas, P.b.trocas], () => [P.a, P.b].map(x => `<div><h3>Banco: ${esc(S.clubes[x.clube].n)}</h3><div class="fichas">${banco(x).sort((a, b) => b.f - a.f).slice(0, 12).map(j => `<span><small>${esc(j.pos)}</small> ${esc(curto(j.n))} <b>${+j.f}</b></span>`).join('')}</div></div>`).join(''));
  if (L.mundial && P.copa) pinta('tabV', [L.fim], () => `<h3>${FASES_COPA[S.mundial.fases.findIndex(f => f.includes(P.copa))]}</h3><p class="mut">Jogo único. Empate vai para os pênaltis.</p>${L.ps.map(p => chave(p.copa)).join('')}`);
  else if (L.mundial) {
    // Tabela do grupo ao vivo: conta os placares deste minuto como se o jogo acabasse agora
    const g = grupoDe(S.meu), agora = L.fim ? [] : L.ps.filter(p => g.includes(p.a.clube)).map(p => [p.a.clube, p.a.g, p.b.g, p.b.clube]);
    pinta('tabV', [L.fim, agora], () => `<h3>${L.fim ? 'Seu grupo' : 'Se acabasse agora'}</h3>${tabelaDoGrupo(g, classificaGrupo(g, agora), [])}`);
  } else if (L.copa) pinta('tabV', [L.fim], () => `<h3>Libertadores</h3><p class="mut">${FASES[S.lib.fases.findIndex(f => f.includes(P.copa))]}${P.neutro ? ', jogo único' : P.volta ? ', jogo de volta' : ', jogo de ida'}. ${L.fim ? 'Gols de cada jogo.' : 'Só os jogos já encerrados.'}</p>${L.ps.map(p => chave(p.copa)).join('')}`);
  else pinta('tabV', [L.fim], () => { const t = L.fim ? classificacao() : L.tab; return `<h3>${L.fim ? 'Classificação atual' : 'Classificação antes da rodada'}</h3><p class="mut">${nomeSerie(minhaSerie())} ${+S.ano}, rodada ${L.rodada} de ${RODADAS}</p><table class="cla"><thead><tr><th class="l">#</th><th class="l">Clube</th><th>P</th><th>SG</th></tr></thead><tbody>${t.map((x, i) => `<tr class="${i < 4 ? 'g4' : i > 15 ? 'z4' : ''} ${x.id === S.meu ? 'eu' : ''}"><td class="l">${i + 1}</td><td class="l">${esc(S.clubes[x.id].n)}</td><td><b>${x.p}</b></td><td>${x.sg}</td></tr>`).join('')}</tbody></table>`; });

  $('vivo').classList.toggle('em-penaltis', !!L.pen && !L.fim);
  const m = $('mexe'); m.hidden = !(L.pausa || L.fim); m.className = 'card' + (L.fim ? ' fim' : L.pen ? ' pen' : '');
  if (L.fim) {
    const r = L.resumo;
    m.innerHTML = `<h2 class="${{ V:'bom', E:'', D:'ruim' }[r.r]}">${{ V:'Vitória!', E:'Empate', D:'Derrota' }[r.r]}</h2><p>${L.mundial ? fraseDoMundial(r) : L.copa ? fraseDaCopa(r) : `Você está em ${posicao(S.meu)}º lugar.`} ${r.publico ? r.publico.toLocaleString('pt-BR') + ' pagantes no estádio.' : ''}</p>${r.itens.map(t => `<div class="lin">${esc(t)}</div>`).join('')}`;
  } else if (L.pen) {
    if (!$('cena')) { m.innerHTML = montaCena(); pintaPlacarPen(); $('vivo').scrollTop = 0; }
  } else if (L.pausa) {
    const quem = (j, pos) => `<small>${pos}</small> ${esc(j.n)} <b>${Math.round(rendeNaVaga(j, pos))}</b>`;
    const linhas = l.onze.map((id, i) => { const j = S.jog[id]; return j ? `<button data-a="sub" data-v="${i}" ${pode ? '' : 'disabled'}>${quem(j, l.vagas[i])}</button>` : pode && L.abertas.includes(i) ? `<button data-a="sub" data-v="${i}" class="aberta">${l.vagas[i]} vaga aberta</button>` : ''; }).join('');
    const reservas = () => banco(l).sort((a, b) => rendeNaVaga(b, l.vagas[L.vaga]) - rendeNaVaga(a, l.vagas[L.vaga])).slice(0, 12).map(j => `<button data-a="entra" data-v="${+j.id}"><small>${esc(j.pos)}</small> ${esc(j.n)} <b>${Math.round(rendeNaVaga(j, l.vagas[L.vaga]))}</b></button>`).join('');
    const escolhendo = L.vaga !== null && pode, sai = escolhendo && S.jog[l.onze[L.vaga]];
    m.innerHTML = `<div class="cab"><h3>${escolhendo ? `Banco: quem entra ${sai ? 'no lugar de ' + esc(sai.n) : 'na vaga aberta'}?` : 'Substituições'}</h3><span class="mut">${pode ? `${l.trocas} de ${MAX_TROCAS} trocas` : 'Você já fez as 5 trocas.'}</span></div>${escolhendo ? '' : pode ? '<p class="mut">Escolha quem sai, aqui ou no campo.</p>' : ''}<div class="fichas">${escolhendo ? reservas() + '<button data-a="sub" data-v="" class="link">Voltar</button>' : linhas}</div>`;
  }
}

function fraseDoMundial(r) {
  const pen = L.pen ? placarDosPenaltis(L.pen, L.P) : null, meuA = L.eu === L.P.a, nosPen = pen ? ` Nos pênaltis: ${meuA ? pen[0] : pen[1]} x ${meuA ? pen[1] : pen[0]}.` : '';
  return (r.campeao ? '<b class="ouro">Você é campeão do mundo!</b>' : r.passou === undefined ? `${esc(S.clubes[S.meu].n)} está em ${lugarNoGrupo()}º lugar do grupo.` : r.passou ? `<b class="bom">Classificado para ${L.P.copa ? 'a próxima fase' : 'o mata-mata'}!</b>` : '<b class="ruim">Eliminado da Copa do Mundo.</b>') + nosPen;
}
function fraseDaCopa(r) {
  const [x, y] = placarSomado(L.P), meuA = L.eu === L.P.a, soma = L.P.volta ? ` Na soma dos dois jogos: ${meuA ? x : y} x ${meuA ? y : x}.` : '';
  const pen = L.pen ? placarDosPenaltis(L.pen, L.P) : null, nosPen = pen ? ` Nos pênaltis: ${meuA ? pen[0] : pen[1]} x ${meuA ? pen[1] : pen[0]}.` : '';
  return (r.campeao ? '<b class="ouro">Você é campeão da Libertadores!</b>' : r.passou === true ? '<b class="bom">Classificado para a próxima fase!</b>' : r.passou === false ? '<b class="ruim">Eliminado da Libertadores.</b>' : 'A vaga será decidida no jogo de volta.') + soma + nosPen;
}

// ---------- Pênaltis: a cena ----------
// Cada cobrança passa por: escolha (5 segundos) > corrida > chute > resultado. L.cena guarda em que ponto está
const SEGUNDOS = 5, TEMPO_CENA = { corrida:750, chute:650, resultado:2200 };
// Onde fica cada canto na cena, em % da largura e da altura
const ALVOS = { ea:[31, 25], eb:[31, 48], m:[50, 36], da:[69, 25], db:[69, 48] };

// Um desenho só para os dois: o goleiro está de frente, com luvas; o batedor, de costas, com o número
const PELE = '#b98563', CABELO = '#221710';
const claro = cor => { const n = parseInt(cor.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 150; };
function silhueta(cor, calcao, numero = '', deFrente = !numero) {
  const perna = (lado, x) => `<g class="perna ${lado}"><path d="M${40 + x * 5} 70 ${40 + x * 8} 92" stroke="${PELE}"/><path d="M${40 + x * 8} 92 ${40 + x * 9} 110" stroke="${cor}"/><path d="M${40 + x * 9} 114h${x * 4}" stroke="#f2f5f3" stroke-width="5"/></g>`;
  const braco = (lado, x) => `<g class="braco ${lado}"><path d="M${40 + x * 21} 43 ${40 + x * 27} 53" stroke="${numero ? PELE : cor}" stroke-width="6"/><path d="M${40 + x * 13} 31 ${40 + x * 21} 43" stroke="${cor}" stroke-width="8"/><circle cx="${40 + x * 28}" cy="55" r="${numero ? 3.2 : 5}" fill="${numero ? PELE : '#f2f5f3'}"/></g>`;
  return `<svg viewBox="0 0 80 120" aria-hidden="true">${perna('e', -1)}${perna('d', 1)}${braco('e', -1)}${braco('d', 1)}
  <path d="M40 16v10" stroke="${PELE}"/><path d="M28 58h24l3 21H42l-2-8-2 8H25z" fill="${calcao}"/>
  <path d="M27 27q13-5 26 0l3 7-4 28H28l-4-28z" fill="${cor}"/><path d="M46 25l7 2 3 7-4 28h-8z" fill="#0002"/>
  <ellipse cx="40" cy="12" rx="6.8" ry="8.4" fill="${deFrente ? PELE : CABELO}"/>${!deFrente ? `<text x="40" y="49" text-anchor="middle" font-size="15" font-weight="700" fill="${claro(cor) ? '#16201b' : '#fff'}">${numero}</text>` : `<path d="M33 12q-1-10 7-10t7 10q-2-5-7-5t-7 5z" fill="${CABELO}"/>`}</svg>`;
}

// Estádio à noite: refletores, torcida nas cores dos dois clubes (mandante à esquerda) e placas atrás do gol
function desenhaEstadio(casa, fora, nome = 'LIBERTADORES') {
  const cores = [casa.c[0], casa.c[1], fora.c[0], fora.c[1], '#8fa39a'], grupos = cores.map(() => '');
  for (let fila = 0; fila < 13; fila++) for (let x = (fila % 2) * 1.3; x < 200; x += 2.6) {
    const sorte = Math.random();
    if (sorte < .12 || Math.abs(x % 40 - 20) < 1.4) continue; // cadeira vazia ou escada
    const lado = x + (Math.random() - .5) * 24 < 100 ? 0 : 2;
    grupos[sorte > .72 ? 4 : lado + (sorte > .5)] += `M${x.toFixed(1)} ${(12 + fila * 3 + Math.random() * .7).toFixed(1)}h0`;
  }
  const refletor = x => `<circle cx="${x}" cy="6" r="26" fill="url(#luz-pen)"/><path d="M${x - 6} 5h12M${x - 6} 7.2h12" stroke="#f4fff9" stroke-width="1.3" stroke-dasharray="1.3 1.37"/>`;
  const placa = (x, largura, cor, ...textos) => `<path d="M${x} 53h${largura}v7H${x}z" fill="${cor}"/>` + textos.map((texto, i) => `<text x="${x + largura * (i + .5) / textos.length}" y="57.6" text-anchor="middle" font-size="2.9" font-weight="600" letter-spacing=".3" fill="#dfeee6" fill-opacity=".6">${texto}</text>`).join('');
  return `<defs><radialGradient id="luz-pen"><stop offset="0" stop-color="#d9ffec" stop-opacity=".42"/><stop offset="1" stop-color="#d9ffec" stop-opacity="0"/></radialGradient>
  <linearGradient id="grama-pen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f7048"/><stop offset="1" stop-color="#0d3d28"/></linearGradient>
  <linearGradient id="noite-pen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06140f" stop-opacity=".85"/><stop offset=".45" stop-color="#06140f" stop-opacity=".3"/><stop offset="1" stop-color="#06140f" stop-opacity=".5"/></linearGradient></defs>
  <path d="M0 0h200v60H0z" fill="#0a1d17"/><path d="M0 10h200v42H0z" fill="#10281f"/>
  <g class="torcida">${grupos.map((d, i) => `<path d="${d}" stroke="${cores[i]}"/>`).join('')}</g>
  <path d="M0 29.6h200v2H0z" fill="#0a1d17"/><path d="M0 0h200v52H0z" fill="url(#noite-pen)"/>${refletor(22)}${refletor(178)}
  ${placa(0, 43, '#123a29', 'DONO DA PRANCHETA')}${placa(43.4, 113.2, '#16323d', nome, nome)}${placa(157, 43, '#123a29', 'DONO DA PRANCHETA')}
  <path d="M0 60h200v40H0z" fill="url(#grama-pen)"/>`;
}

// Campo e gol num desenho de 200 x 100. A rede de trás é menor que a trave, e é isso que dá profundidade
function desenhaGol() {
  const fio = (x1, y1, x2, y2) => `M${x1} ${y1} ${x2} ${y2}`, conta = (n, f) => Array.from({ length:n + 1 }, (_, i) => f(i / n)).join('');
  const fundo = conta(18, p => fio(52 + 96 * p, 20, 52 + 96 * p, 55)) + conta(7, p => fio(52, 20 + 35 * p, 148, 20 + 35 * p));
  const teto = conta(18, p => fio(44 + 112 * p, 15, 52 + 96 * p, 20));
  const lados = conta(7, p => fio(44, 15 + 45 * p, 52, 20 + 35 * p) + fio(156, 15 + 45 * p, 148, 20 + 35 * p)) + conta(2, p => fio(44 + 8 * p, 15 + 5 * p, 44 + 8 * p, 60 - 5 * p) + fio(156 - 8 * p, 15 + 5 * p, 156 - 8 * p, 60 - 5 * p));
  return `<svg class="campo-pen" viewBox="0 0 200 100" aria-hidden="true">${desenhaEstadio(S.clubes[L.P.a.clube], S.clubes[L.P.b.clube], L.mundial ? 'COPA DO MUNDO' : 'LIBERTADORES')}
  <path d="M0 60h200v7H0zM0 77h200v11H0z" fill="#ffffff0b"/>
  <path d="M0 60h200M32 60 18 73h164L168 60" class="linha"/><ellipse cx="100" cy="88.5" rx="2.6" ry=".8" fill="#ffffff80"/>
  <path class="rede" d="${fundo + teto + lados}"/><path class="trave" d="M44 60V15h112v45"/></svg>`;
}
// A bola: um gomo preto no centro, cinco na borda (cortados pelo círculo) e as costuras ligando um ao outro
const BOLA = (() => {
  const ponto = (raio, graus, x = 12, y = 12) => [x + raio * Math.cos(graus * Math.PI / 180), y + raio * Math.sin(graus * Math.PI / 180)];
  const gomo = (x, y, giro) => 'M' + [0, 1, 2, 3, 4].map(k => ponto(3.6, giro + 72 * k, x, y).map(n => n.toFixed(2)).join(' ')).join('L') + 'z';
  const linha = (a, b) => `M${a.map(n => n.toFixed(2)).join(' ')}L${b.map(n => n.toFixed(2)).join(' ')}`;
  const voltas = [0, 1, 2, 3, 4].map(k => 72 * k - 90);
  const gomos = gomo(12, 12, -90) + voltas.map(g => gomo(...ponto(10.6, g), g + 180)).join('');
  const costuras = voltas.map(g => linha(ponto(3.6, g), ponto(7, g)) + linha(ponto(10.1, g + 20.4), ponto(10.1, g + 51.6))).join('');
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><defs><clipPath id="bola-corte"><circle cx="12" cy="12" r="11.5"/></clipPath><radialGradient id="bola-luz" cx=".36" cy=".3" r=".78"><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#04120c" stop-opacity=".6"/></radialGradient></defs>
  <g clip-path="url(#bola-corte)"><circle cx="12" cy="12" r="11.5" fill="#fbfcfb"/><path d="${costuras}" stroke="#8d9893" stroke-width=".7"/><path d="${gomos}" fill="#18201c" stroke="#18201c" stroke-width=".5" stroke-linejoin="round"/><circle cx="12" cy="12" r="11.5" fill="url(#bola-luz)"/></g></svg>`;
})();

const minhaCobranca = () => L.pen.lados[L.pen.vez].l === L.eu;

function comecaPenaltis() {
  L.vaga = null; L.pen = novaDisputa(L.P); L.cena = { fase:'inicio' };
  narra(`Tudo igual${L.P.volta ? ' na soma' : ''}. A decisão vai para os pênaltis!`, 'marco');
}

// Monta a cena uma vez só. Depois só mudam classes e posições, para as animações não recomeçarem
function montaCena() {
  return `<div class="placar-pen" id="placarPen"></div>
  <div class="chamada" id="chamada"></div>
  <div class="cena" id="cena">
    ${desenhaGol()}
    <i class="sombra" id="sombra"></i><div class="goleiro" id="goleiro"></div><div class="batedor" id="batedor"></div>
    <div class="bola-pen" id="bolaPen">${BOLA}</div>
    ${Object.entries(ALVOS).map(([k, [x, y]]) => `<button data-a="canto" data-v="${k}" class="mira" style="left:${x}%;top:${y}%" aria-label="${CANTOS[k]}"></button>`).join('')}
    <div class="relogio" id="contagem" aria-hidden="true"></div>
    <div class="grito" id="grito" role="status"></div>
    <div class="convite-pen" id="convitePen"><b>Disputa de pênaltis</b><p>São 5 cobranças para cada lado. Você tem ${SEGUNDOS} segundos para escolher o canto, batendo ou defendendo.</p><button class="go" data-a="vaiPen">Começar</button></div>
  </div>`;
}

function pintaPlacarPen() {
  const D = L.pen, daVez = L.cena.fase === 'resultado' ? D.ultima.l : D.lados[D.vez].l, total = Math.max(5, ...D.lados.map(x => x.marcas.length));
  // Na morte súbita aparecem só as 5 últimas cobranças
  const lado = l => { const x = D.lados.find(y => y.l === l), c = S.clubes[l.clube]; return `<div class="${l === daVez && L.cena.fase !== 'inicio' ? 'vez' : ''}"><span class="time">${camisa(c)}${esc(c.n)}</span><span class="marcas" role="img" aria-label="${golsDe(x)} de ${x.marcas.length} convertidos">${Array.from({ length:5 }, (_, i) => { const n = total - 5 + i, m = x.marcas[n]; return `<i class="${m === undefined ? n === x.marcas.length && L.cena.fase === 'escolha' ? 'agora' : '' : m ? 'fez' : 'perdeu'}">${m === undefined ? n + 1 : m ? '✓' : '✕'}</i>`; }).join('')}</span></div>`; };
  const [ga, gb] = placarDosPenaltis(D, L.P);
  $('placarPen').innerHTML = `${lado(L.P.a)}<b class="soma">${ga} <i>–</i> ${gb}</b>${lado(L.P.b)}`;
}

function pintaChamada() {
  const minha = minhaCobranca(), j = S.jog[L.batedor], outro = batedoresLivres(L.pen.lados[L.pen.vez]).length > 1;
  $('chamada').className = 'chamada ' + (minha ? 'ataca' : 'defende');
  $('chamada').innerHTML = `<div><b>${minha ? 'Você bate' : 'Você defende'}</b><span>${minha ? 'Escolha o canto do chute' : 'Escolha para onde o goleiro pula'}</span></div><div class="quem"><span>Na bola: <b>${esc(j.n)}</b> ${+j.f}</span>${minha && outro ? '<button data-a="trocaBatedor">Trocar</button>' : ''}</div>`;
}

function pintaBatedor() {
  const { l } = L.pen.lados[L.pen.vez], [cor, calcao] = S.clubes[l.clube].c;
  $('batedor').innerHTML = silhueta(cor, calcao, l.onze.indexOf(L.batedor) + 1);
}

const poe = (id, x, y) => { $(id).style.left = x + '%'; $(id).style.top = y + '%'; };
const depois = (ms, f) => { clearTimeout(L.timer); L.timer = setTimeout(f, ms); };

// Prepara a próxima cobrança e liga a contagem
function novaCobranca() {
  const D = L.pen, lado = D.lados[D.vez], outro = D.lados[1 - D.vez];
  L.cena = { fase:'escolha', resta:SEGUNDOS }; L.batedor = batedoresLivres(lado)[0];
  $('goleiro').innerHTML = silhueta(outro.l === L.eu ? '#e5a53a' : '#7f9fb8', '#13211b');
  pintaBatedor(); poe('batedor', 38, 92);
  $('cena').className = 'cena parada ' + (lado.l === L.eu ? 'ataca' : 'defende');
  poe('bolaPen', 50, 86);
  $('goleiro').className = 'goleiro'; $('sombra').style.left = '50%'; $('grito').className = 'grito'; $('grito').textContent = ''; $('convitePen').hidden = true;
  void $('cena').offsetWidth; $('cena').classList.remove('parada'); // volta ao lugar sem animar
  pintaPlacarPen(); pintaChamada(); conta();
}

function conta() {
  const r = $('contagem'), n = L.cena.resta;
  r.textContent = n; r.className = 'relogio' + (n <= 2 ? ' acaba' : ''); void r.offsetWidth; r.classList.add('bate');
  if (n <= 0) return bateNoCanto(cantoSorteado()); // não escolheu: vai para qualquer canto
  Som.tique(n <= 2);
  depois(1000, () => { L.cena.resta--; conta(); });
}

function bateNoCanto(canto) {
  if (!L.pen || L.cena.fase !== 'escolha') return;
  const minha = minhaCobranca();
  L.cena = { fase:'corrida', minha };
  $('cena').classList.add('valendo'); $('contagem').className = 'relogio';
  document.querySelectorAll('.mira').forEach(b => { b.classList.remove('entrou-aqui'); b.classList.toggle('escolhida', b.dataset.v === canto); });
  Som.apito('penalti'); poe('batedor', 46, 90);
  depois(TEMPO_CENA.corrida, () => chuta(bate(L.pen, minha ? { batedor:L.batedor, bola:canto } : { batedor:L.batedor, pulo:canto })));
}

const ladoDe = x => x < 50 ? -1 : x > 50 ? 1 : 0;
// Calcula até onde o goleiro voa e quanto o corpo gira. O salto em si é a animação "salto", no CSS
function pulaGoleiro(u) {
  const defendeu = u.r === 'defesa', comPe = defendeu && u.bola === 'm' && u.pulo !== 'm';
  const canto = defendeu && !comPe ? u.bola : u.pulo, [x, y] = ALVOS[canto], lado = ladoDe(x), alto = canto[1] === 'a';
  // Distância do meio do corpo até as luvas: é o que falta para a mão, e não a barriga, chegar no canto
  let gx = x - lado * (alto ? 5.3 : 6.6), gy = y + (!lado ? 11.5 : alto ? 8.3 : 2.8);
  if (comPe) { gx = 50 + lado * 6; gy = 41; } // caiu para o lado e salvou com a perna
  else if (u.r === 'gol' && u.bola === u.pulo) { gx -= lado * 4; gy += 5; } // foi no canto certo, mas não alcançou
  const g = $('goleiro'), giro = lado * (alto ? 52 : 78);
  Object.entries({ x:gx + '%', y:gy + '%', giro:giro + 'deg', 'x-chao':gx + lado * 1.5 + '%', 'y-chao':(lado ? 56.5 : 47.5) + '%', 'giro-chao':lado * 86 + 'deg' }).forEach(([k, v]) => g.style.setProperty('--' + k, v));
  g.className = 'goleiro pula ' + (lado < 0 ? 'pra-esq' : lado > 0 ? 'pra-dir' : 'reto');
  $('sombra').style.left = gx + '%';
}

function chuta(u) {
  L.cena.fase = 'chute'; $('cena').classList.add('chutou'); Som.chute();
  const [bx, by] = ALVOS[u.bola];
  pulaGoleiro(u);
  poe('bolaPen', bx, by);
  document.querySelectorAll('.mira').forEach(b => b.classList.toggle('entrou-aqui', u.r === 'gol' && b.dataset.v === u.bola));
  depois(TEMPO_CENA.chute, () => mostraResultado(u));
}

function mostraResultado(u) {
  L.cena.fase = 'resultado';
  const gol = u.r === 'gol', bom = gol === (u.l === L.eu), n = S.jog[u.id].n;
  $('cena').classList.add(gol ? 'balanca' : u.r);
  if (u.r === 'defesa') poe('bolaPen', ALVOS[u.bola][0] < 50 ? 18 : 82, 74); // rebate para o lado
  $('grito').className = 'grito aparece ' + (bom ? 'bom' : 'ruim');
  $('grito').innerHTML = `<b>${{ gol:'GOL!', defesa:'DEFENDEU!' }[u.r]}</b>`;
  const lugar = c => `<b>${CANTOS[c].toLowerCase()}</b>`;
  $('chamada').innerHTML = `<div><b>${esc(n)}</b><span>Chutou: ${lugar(u.bola)}. Goleiro: ${lugar(u.pulo)}.</span></div>`;
  narra(`Pênalti: ${n} ${{ gol:'marca!', defesa:'bate e o goleiro defende!' }[u.r]}`, gol ? 'gol' : 'quase');
  if (bom) Som.gol(true); else Som.gol(false);
  pintaPlacarPen();
  depois(TEMPO_CENA.resultado, () => acabouDisputa(L.pen) ? terminaPenaltis() : novaCobranca());
}
function terminaPenaltis() { clearTimeout(L.timer); L.P.pen = placarDosPenaltis(L.pen, L.P); encerra(); vivo(); }

const quantosQuerem = n => ['Um clube quer', 'Dois clubes querem', 'Três clubes querem'][n - 1] + ' você';
const contasDoClube = id => `Por rodada: recebe ${din(S.tv[id])} de TV e paga ${din(elenco(id).reduce((s, j) => s + salario(j), 0))} de salários`;
function mostraConvites() {
  const meu = S.clubes[S.meu], demitiu = id => S.demissoes && S.demissoes[id] !== undefined && S.rodada - S.demissoes[id] < VAGA_ABERTA;
  const opcao = id => { const c = S.clubes[id]; return `<button data-a="convite" data-v="${esc(id)}">${camisa(c)}<span><b>${esc(c.n)}</b><small>Série ${c.serie}, ${posicao(id)}º lugar<br>Força ${forca(id).toFixed(0)}, caixa de ${din(c.caixa)}<br>${contasDoClube(id)}${demitiu(id) ? '<br>Demitiu o técnico há pouco' : ''}</small></span></button>`; };
  dialogo(`<h2>${quantosQuerem(S.convites.length)}</h2><p>Seu trabalho no ${esc(meu.n)} chamou a atenção. Se aceitar, você assume o novo clube agora, no meio do campeonato.</p><div class="convites">${S.convites.map(opcao).join('')}</div><button data-a="fica">Ficar no ${esc(meu.n)}</button>`);
}

const daCopa = id => SELECOES.find(s => s.id === id);
function mostraConvitesDaSelecao() {
  const duas = S.convitesSel.length > 1;
  const opcao = id => { const s = daCopa(id), craque = convocados(id).sort((a, b) => b.f - a.f)[0]; return `<button data-a="selecao" data-v="${s.id}">${camisa(s)}<span><b>${esc(s.n)}</b><small>Força ${forcaDaSelecao(id).toFixed(0)}<br>Destaque: ${esc(craque.n)}, ${+craque.f}</small></span></button>`; };
  dialogo(`<h2>${duas ? 'Duas seleções querem' : 'Uma seleção quer'} você na Copa</h2><p>A Copa do Mundo de ${+S.ano} começa depois da última rodada. Você continua no ${esc(S.clubes[S.meu].n)} e dirige também a seleção.</p><div class="convites">${S.convitesSel.map(opcao).join('')}</div><button data-a="semSelecao">Recusar e ficar fora desta Copa</button>`);
}

// ---------- Festa do título: vale para qualquer campeonato ----------
const TACA = `<svg class="trofeu" viewBox="0 0 60 80" aria-hidden="true"><defs><linearGradient id="ouro-festa"><stop offset="0" stop-color="#b07d1e"/><stop offset=".35" stop-color="#ffe9a3"/><stop offset=".6" stop-color="#e5b94a"/><stop offset="1" stop-color="#8f6212"/></linearGradient></defs>
  <path d="M15 12H5q0 20 15 23M45 12h10q0 20-15 23" fill="none" stroke="url(#ouro-festa)" stroke-width="4" stroke-linecap="round"/>
  <path d="M12 5h36q1 32-13 39l-1 14h-8l-1-14Q11 37 12 5z" fill="url(#ouro-festa)"/><path d="M12 5h36v5H12z" fill="#fff3c4"/><path d="M19 14q0 17 6 23" fill="none" stroke="#fff8dc" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>
  <path d="M20 58h20l3 7H17z" fill="url(#ouro-festa)"/><path d="M14 65h32v11H14z" fill="#12251c"/><path d="M21 70.5h18" stroke="#e5b94a" stroke-width="2"/></svg>`;
function mostraFesta(t) {
  const clube = S.clubes[S.meu], [cor, calcao] = clube.c, sorteio = (de, ate) => (de + Math.random() * (ate - de)).toFixed(2);
  const jogador = i => `<div class="pula" style="--i:${i}">${silhueta(cor, calcao, ' ', true)}</div>`;
  const papel = () => `<i style="left:${sorteio(0, 100)}%;background:${sorteia([cor, calcao, '#e5b94a', '#f2f5f3'])};animation-delay:-${sorteio(0, 6)}s;animation-duration:${sorteio(3.5, 6.5)}s"></i>`;
  $('festa').innerHTML = `<svg class="fundo-festa" viewBox="0 0 200 100" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${desenhaEstadio(clube, clube, nomeSerie(t.serie).toUpperCase()).replaceAll('-pen', '-festa')}</svg>
  <div class="papeis" aria-hidden="true">${Array.from({ length:80 }, papel).join('')}</div>
  <div class="letreiro"><span class="ouro">${nomeSerie(t.serie)} ${+t.ano}</span><h2>Campeão!</h2><b>${camisa(clube)}${esc(clube.n)}</b><p>Técnico: ${esc(S.tecnico.nome)}<br>${t.n === 1 ? 'Primeiro título da carreira' : `${+t.n}º título da carreira`}</p></div>
  <div class="equipe" aria-hidden="true">${[0, 1, 2, 3].map(jogador).join('')}<div class="chefe">${TACA}${silhueta('#26332e', '#1a2420', ' ', true)}</div>${[4, 5, 6, 7].map(jogador).join('')}</div>
  <button class="go" data-a="festejou">Continuar</button>`;
  if (!$('festa').open) $('festa').showModal();
  Som.festa();
}

function fimDeFase() {
  const titulo = tituloSemFesta();
  if (titulo) return mostraFesta(titulo); // depois da festa, o "Continuar" volta para cá
  if (noMundial()) return S.fim ? fimDaCopa() : undefined;
  if (S.posCopa) return mostraPropostasDaCopa();
  if (!S.fim && S.convites && S.convites.length) return mostraConvites();
  if (!S.fim && S.convitesSel && S.convitesSel.length) return mostraConvitesDaSelecao();
  if (S.fim === 'demitido') {
    dialogo(`<h2>Você foi demitido</h2><p>A diretoria do ${esc(S.clubes[S.meu].n)} perdeu a paciência. Três clubes querem conversar:</p><div class="row">${vagasDeEmprego().map(c => `<button data-a="emprego" data-v="${c}">${camisa(S.clubes[c])}${esc(S.clubes[c].n)}</button>`).join('')}</div>`);
  } else if (S.fim === 'temporada') {
    const serie = minhaSerie(), t = classificacao(serie), pos = posicao(S.meu), art = artilheiros(serie)[0], nome = x => esc(S.clubes[x.id].n);
    const sobem = classificacao('B').slice(0, SOBEM), caem = classificacao('A').slice(-SOBEM), subiu = serie === 'B' && pos <= SOBEM;
    const manchete = pos === 1 ? `Campeão da ${nomeSerie(serie)}!` : subiu ? 'Subiu para a Série A!' : `Fim da ${nomeSerie(serie)} ${+S.ano}`;
    dialogo(`<h2>${manchete}</h2><p>Você terminou em <b>${pos}º lugar</b>. A meta era o ${+S.meta}º.${pos === 1 && subiu ? ' O clube está na Série A!' : ''}</p><p>Premiação pela posição: ${premioDaLiga(minhaSerie(), pos) ? `<b class="ouro">${din(premioDaLiga(minhaSerie(), pos))}</b> para o caixa do clube.` : 'os rebaixados da Série A não recebem.'}</p><p>Campeão: <b>${nome(t[0])}</b>, com ${t[0].p} pontos.${art ? ` Artilheiro: ${esc(art.n)}, com ${+art.gols} gols.` : ''}</p><p><b class="bom">Sobem:</b> ${sobem.map(nome).join(', ')}.</p><p><b class="ruim">Caem:</b> ${caem.map(nome).join(', ')}.</p><button class="go" data-a="${pos > 16 ? 'cai' : S.selecao ? 'mundial' : 'vira'}">${pos > 16 ? 'Encarar a diretoria' : S.selecao ? 'Ir para a Copa do Mundo' : 'Começar ' + (S.ano + 1)}</button>`);
  }
}

function formacaoNoJogo(f) {
  const l = L.eu, gol = L.abertas.includes(0), n = L.abertas.length - gol;
  mudaFormacaoNoJogo(l, f);
  // As vagas de quem saiu machucado mudaram de lugar no campo
  const vazias = l.onze.map((id, i) => i && !id ? i : 0).filter(Boolean).slice(0, n);
  L.abertas = gol ? [0, ...vazias] : vazias; L.vaga = null;
  narra(`${L.P.min}' ${S.clubes[l.clube].n} passa a jogar no ${f}.`, 'troca'); vivo();
}

const limpaNome = t => t.trim().replace(/\s+/g, ' ');
// Devolve o nome digitado na capa; se estiver vazio, avisa e devolve ''
function pedeNome() {
  const nome = limpaNome($('nome').value);
  $('nome').classList.toggle('falta', !nome);
  $('erro-nome').textContent = nome ? '' : 'Digite seu nome antes de escolher o clube.';
  if (!nome) $('nome').focus();
  return nome;
}

const acoes = {
  escolhe(v) { if (!pedeNome()) return; if (valido(le())) return dialogo(`<h2>Começar do zero?</h2><p>O jogo salvo neste navegador será apagado.</p><div class="row"><button class="go" data-a="confirma" data-v="${esc(v)}">Começar do zero</button><button data-a="fecha">Voltar</button></div>`); acoes.confirma(v); },
  confirma(v) { $('dlg').close(); novoJogo(TODOS, v, pedeNome()); completaSelecoes(SELECOES, TODOS); aba = 'visao'; sel = null; desenha(); scrollTo(0, 0); },
  renomeia() { dialogo(`<h2>Mudar nome</h2><label for="novo-nome">Seu nome de treinador</label><input id="novo-nome" maxlength="30" autocomplete="off" value="${esc(S.tecnico.nome)}"><div class="row"><button class="go" data-a="salvaNome">Salvar</button><button data-a="fecha">Cancelar</button></div>`); },
  salvaNome() { const nome = limpaNome($('novo-nome').value); if (!nome) return $('novo-nome').focus(); S.tecnico.nome = nome; $('dlg').close(); desenha(); },
  continuar() { abre(le()); desenha(); fimDeFase(); },
  aba(v) { serieVista = ''; if ($('dlg').open) $('dlg').close(); aba = v; sel = null; aviso = ''; desenha(); mostraFaseAtual(); scrollTo(0, 0); },
  mais() { dialogo(`<h2>Mais</h2><div class="mais-lista">${Object.keys(MENU).filter(k => !NO_CELULAR.includes(k)).map(k => `<button data-a="aba" data-v="${k}" class="${aba === k ? 'on' : ''}">${icone(k)}${MENU[k]}</button>`).join('')}</div><button data-a="fecha">Fechar</button>`); },
  formacao(v) { mudaFormacao(v); },
  serie(v) { serieVista = v; desenha(); mostraFaseAtual(); },
  verCopa() { aba = 'tabela'; serieVista = 'L'; desenha(); mostraFaseAtual(); scrollTo(0, 0); },
  canto(v) { bateNoCanto(v); },
  vaiPen() { novaCobranca(); },
  trocaBatedor() {
    if (L.cena.fase !== 'escolha') return;
    const fila = batedoresLivres(L.pen.lados[L.pen.vez]); L.batedor = fila[(fila.indexOf(L.batedor) + 1) % fila.length];
    pintaBatedor(); pintaChamada();
  },
  simulaPen() { clearTimeout(L.timer); simulaPenaltis(L.P, L.pen); terminaPenaltis(); },
  vaga(v) { v = +v; if (sel !== null && sel !== v) { [S.titulares[sel], S.titulares[v]] = [S.titulares[v], S.titulares[sel]]; sel = null; } else sel = sel === v ? null : v; desenha(); },
  // Clique num reserva: entra na vaga escolhida ou, se nenhuma foi escolhida, na primeira vazia
  jogador(v) {
    if (!apto(S.jog[v])) return; // machucado ou suspenso não entra
    const vaga = sel === null ? S.titulares.findIndex(x => !x) : sel;
    if (vaga >= 0) { S.titulares[vaga] = +v; sel = null; }
    desenha();
  },
  resolve() { aba = 'time'; const i = S.titulares.findIndex(x => !S.jog[x] || !apto(S.jog[x])); sel = i < 0 ? null : i; desenha(); scrollTo(0, 0); },
  querSalvar() {
    const opcao = (v, nome, texto, ja) => `<button data-a="salvaTime" data-v="${v}"><span><b>${nome}</b><small>${texto}${ja ? '<br>Troca o que você salvou antes' : ''}</small></span></button>`;
    dialogo(`<h2>Salvar este time como</h2><div class="convites">${opcao('titulares', 'Titulares', 'O time principal, para os jogos importantes', S.salva)}${opcao('reservas', 'Reservas', 'O time para poupar os titulares', S.reservas)}</div><button data-a="fecha">Cancelar</button>`);
  },
  salvaTime(v) { $('dlg').close(); trocaTime(() => salvaEscalacao(v), { titulo:`Este time ficou salvo como ${v === 'reservas' ? 'Reservas' : 'Titulares'}` }); },
  usaTime(v) {
    if (v === 'melhores') return trocaTime(() => { S.titulares = escalaAuto(S.meu, S.formacao); });
    if (!timeSalvo(v)) { recado = { entram:[], saem:[], cansados:[], titulo:'Você ainda não salvou os titulares. Monte o time e clique em Salvar escalação' }; return desenha(); }
    const extra = v === 'reservas' && !S.reservas ? 'O jogo montou este time. Para usar o seu, monte e salve como Reservas.' : '';
    trocaTime(() => usaEscalacao(v), { titulo:`O time de ${v} já está em campo`, extra });
  },
  estilo(v) { S.estilo = v; desenha(); },
  jogar() { if (!problemasEscalacao() && !S.fim) { sel = null; comeca(); } },
  pausa() { L.pausa = !L.pausa; L.vaga = null; vivo(); relogio(); },
  som() { Som.alterna(); vivo(); },
  vel(v) { L.vel = +v; vivo(); relogio(); },
  estiloV(v) { L.eu.estilo = v; vivo(); },
  sub(v) { L.vaga = v === '' ? null : +v; vivo(); },
  entra(v) { const sai = L.eu.onze[L.vaga], ent = S.jog[v]; if (troca(L.eu, L.vaga, +v)) { L.abertas = L.abertas.filter(i => i !== L.vaga); L.novo = +v; narra(`${L.P.min}' Troca: entra ${ent.n}${sai ? ', sai ' + S.jog[sai].n : ''}.`, 'troca'); } L.vaga = null; vivo(); },
  sai() { $('vivo').hidden = true; document.body.style.overflow = ''; L = null; aba = S.fim ? 'tabela' : 'visao'; desenha(); scrollTo(0, 0); fimDeFase(); },
  negocia(v) { negocia(+v); },
  oferece(v) { const r = oferta(+v, +$('lance').value); if (r.ok) { $('dlg').close(); aviso = r.txt; } else negocia(+v, r.txt); desenha(); },
  vende(v) { const p = S.propostas[v], n = S.jog[p.j].n; aviso = vende(p) || n + ' foi vendido por ' + din(p.v) + '.'; desenha(); },
  recusa(v) { S.propostas.splice(v, 1); desenha(); },
  querVender(v) {
    const j = S.jog[v], oferta = S.propostas.find(p => p.j === j.id);
    dialogo(`<h2>Vender ${esc(j.n)}?</h2><p>${j.pos}, ${idade(j)} anos, força ${+j.f}${S.titulares.includes(j.id) ? '. <b>É titular do seu time</b>' : ''}.</p><p>Você recebe <b class="ouro">${din(valor(j))}</b> agora.</p>${oferta && oferta.v > valor(j) ? `<p class="aviso">O ${esc(S.clubes[oferta.c].n)} oferece ${din(oferta.v)} por ele. Veja em Propostas na mesa.</p>` : ''}<div class="row"><button class="go" data-a="vendeAgora" data-v="${+j.id}">Vender por ${din(valor(j))}</button><button data-a="fecha">Ficar com ele</button></div>`);
  },
  vendeAgora(v) { const j = S.jog[v], preco = valor(j), erro = vendeAgora(v); $('dlg').close(); aviso = erro || `${j.n} foi vendido ao ${S.clubes[j.clube].n} por ${din(preco)}.`; desenha(); if (erro) scrollTo(0, 0); },
  obra() { ampliaEstadio(); desenha(); },
  fecha() { $('dlg').close(); },
  mundial() { $('dlg').close(); comecaMundial(); aba = 'visao'; sel = null; desenha(); scrollTo(0, 0); },
  verMundial() { $('dlg').close(); aba = 'tabela'; serieVista = ''; desenha(); mostraFaseAtual(); scrollTo(0, 0); },
  voltaClube() { if ($('dlg').open) $('dlg').close(); voltaAoClube(); aba = 'visao'; serieVista = ''; sel = null; desenha(); scrollTo(0, 0); fimDeFase(); },
  depoisDaCopa(v) { $('dlg').close(); decideDepoisDaCopa(v); aba = 'visao'; sel = null; desenha(); scrollTo(0, 0); },
  vira() { $('dlg').close(); viraTemporada(); aba = 'visao'; desenha(); },
  cai() { S.fim = 'demitido'; S.conf = 0; guarda(); fimDeFase(); },
  convite(v) { $('dlg').close(); assume(v); aba = 'visao'; sel = null; aviso = ''; desenha(); scrollTo(0, 0); fimDeFase(); },
  fica() { recusaConvites(); $('dlg').close(); desenha(); fimDeFase(); },
  festejou() { festeja(tituloSemFesta()); $('festa').close(); desenha(); fimDeFase(); },
  selecao(v) { aceitaSelecao(v); $('dlg').close(); aba = 'visao'; desenha(); scrollTo(0, 0); },
  semSelecao() { recusaSelecoes(); $('dlg').close(); desenha(); },
  emprego(v) { $('dlg').close(); assume(v); aba = 'visao'; if (S.fim === 'temporada') S.selecao ? comecaMundial() : viraTemporada(); desenha(); },
  novo() { capa(); scrollTo(0, 0); },
  async copia() { const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); dialogo('<h2>Código copiado</h2><p>Guarde num arquivo de texto e use Carregar código no outro aparelho.</p><button data-a="fecha">Fechar</button>'); } catch (e) { dialogo('<h2>Copie o código</h2><textarea id="cod" rows="6" readonly></textarea><button data-a="fecha">Fechar</button>'); $('cod').value = t; $('cod').select(); } },
  carrega() { dialogo('<h2>Carregar jogo</h2><p>Cole o código salvo. Ele substitui o jogo atual.</p><textarea id="cod" rows="6" aria-label="Código"></textarea><p id="erro" class="ruim"></p><div class="row"><button class="go" data-a="usa">Carregar</button><button data-a="fecha">Fechar</button></div>'); },
  usa() { try { const s = JSON.parse($('cod').value); if (!valido(s)) throw 0; abre(s); $('dlg').close(); desenha(); fimDeFase(); } catch (e) { $('erro').textContent = 'Esse código não é de um jogo salvo. Copie de novo, inteiro.'; } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) acoes[b.dataset.a](b.dataset.v); });
$('continuar').addEventListener('click', acoes.continuar);
$('dlg').addEventListener('cancel', e => { if (S && (S.fim || (S.convites && S.convites.length) || (S.convitesSel && S.convitesSel.length) || S.posCopa)) e.preventDefault(); });
$('festa').addEventListener('cancel', e => { e.preventDefault(); acoes.festejou(); });
document.addEventListener('input', e => {
  const { id, value } = e.target;
  if (id === 'fq' || id === 'fmax' || id === 'fpos') { filtro[id === 'fq' ? 'q' : id === 'fmax' ? 'max' : 'pos'] = value; $('achados').innerHTML = listaMercado(); }
  if (id === 'nome' && limpaNome(value)) { $('nome').classList.remove('falta'); $('erro-nome').textContent = ''; }
  if (id === 'preco') { const c = S.clubes[S.meu]; c.preco = +value; const p = publico(c); $('vpreco').textContent = 'R$ ' + value; $('pub').textContent = p.toLocaleString('pt-BR'); $('renda').textContent = din(p * c.preco / 1e6); guarda(); }
  if (id === 'formacao') mudaFormacao(value);
  if (id === 'formacaoV') formacaoNoJogo(value);
});

// ---------- Modo de teste (modo-teste.js) ----------
function iniciaTeste() {
  const barra = document.createElement('div'); barra.className = 'barra-teste';
  barra.innerHTML = `<b>Modo de teste</b><span>Não mexe na sua carreira.</span>${Object.entries(TESTES).map(([k, t]) => `<a href="?teste=${k}" class="${k === modoTeste ? 'on' : ''}">${t}</a>`).join('')}<a href="?">Sair do teste</a>`;
  document.body.prepend(barra);
  preparaTeste(modoTeste, TODOS); aba = 'visao'; desenha();
  if (['selecao', 'campeao', 'brasileirao', 'copa'].includes(modoTeste)) return fimDeFase();
  if (modoTeste !== 'penaltis') return;
  comeca(); clearTimeout(L.timer);
  for (let i = 0; i < 90; i++) L.ps.filter(p => p !== L.P).forEach(minuto);
  L.ps.forEach((p, i) => { const d = $('jg' + i); if (d) d.querySelector('b').textContent = `${p.a.g} x ${p.b.g}`; });
  L.P.min = 90; L.pausa = true; comecaPenaltis(); vivo();
}
if (modoTeste) iniciaTeste();
else capa();
}
