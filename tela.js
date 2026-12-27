// TELA: desenha o jogo e responde aos cliques. As regras ficam em motor.js.
{
const $ = id => document.getElementById(id);
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const din = v => (v < 0 ? '-' : '') + 'R$ ' + (Math.abs(v) >= 1 ? Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits:1, maximumFractionDigits:1 }) + ' mi' : Math.round(Math.abs(v) * 1000) + ' mil');
const CHAVE = 'dono-da-prancheta';
const curto = n => n.length > 9 ? n.split(' ').pop() : n;
let aba = 'time', sel = null, aviso = '', filtro = { pos:'', max:'', q:'' }, L = null;

const guarda = () => { try { localStorage.setItem(CHAVE, JSON.stringify(S)); } catch (e) {} };
const le = () => { try { return JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { return null; } };
const valido = s => s && s.v === 1 && s.clubes && s.jog && s.clubes[s.meu] && Array.isArray(s.jogos) && Array.isArray(s.titulares);

// Camisa genérica nas cores do clube
let nCam = 0;
function camisa(c, txt = '') {
  const cor = x => /^#[0-9a-f]{6}$/i.test(x) ? x : '#888888', [a, b] = c.c.map(cor), id = 'k' + nCam++;
  const est = { liso:`<path d="M15 4h10l-5 7z" fill="${b}"/><path d="M2 14l6 5 2-4L5 9zM38 14l-6 5-2-4 5-6z" fill="${b}"/>`, listras:`<path d="M11 0h4v40h-4zM18 0h4v40h-4zM25 0h4v40h-4z" fill="${b}"/>`, faixas:`<path d="M0 13h40v5H0zM0 23h40v5H0zM0 33h40v5H0z" fill="${b}"/>`, diagonal:`<path d="M6 4h8l20 34h-8z" fill="${b}"/>`, metade:`<path d="M20 0h20v40H20z" fill="${b}"/>` }[c.p] || '';
  const d = 'M13 4q7 5 14 0l7 3 5 9-6 4-3-3v20H10V17l-3 3-6-4 5-9z';
  return `<svg class="cam" viewBox="0 0 40 40" aria-hidden="true"><clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${a}"/>${est}<path d="M26 0h14v40H26z" opacity=".12"/></g><path d="${d}" fill="none" stroke="#8d97c4" stroke-width="1.5"/>${txt ? `<circle cx="20" cy="24" r="8.5" fill="#10163a"/><text x="20" y="28" font-size="11" font-weight="700" text-anchor="middle" fill="#fff">${txt}</text>` : ''}</svg>`;
}

function capa() {
  $('capa').hidden = false; $('jogo').hidden = true; $('vivo').hidden = true;
  const salvo = le(); $('continuar').hidden = !valido(salvo);
  $('clubes').innerHTML = CLUBES.map(c => `<button data-a="escolhe" data-v="${c.id}">${camisa(c)}<span>${c.n}<small>${c.est}</small><small>Caixa: ${din(c.caixa)}</small></span></button>`).join('');
}

function desenha() {
  if (S.fim && aba === 'time') aba = 'tabela'; // sem próximo jogo, a tela Time não tem o que mostrar
  $('capa').hidden = true; $('jogo').hidden = false;
  const c = S.clubes[S.meu];
  $('quem').innerHTML = camisa(c) + `<div><div class="nome">${esc(c.n)}</div>Série A ${+S.ano}</div>`;
  $('nums').innerHTML = `<div><dt>Rodada</dt><dd>${Math.min(S.rodada + 1, RODADAS)} de ${RODADAS}</dd></div><div><dt>Posição</dt><dd>${S.rodada ? posicao(S.meu) + 'º' : 'Estreia'}</dd></div><div><dt>Caixa</dt><dd>${din(c.caixa)}</dd></div><div><dt>Diretoria</dt><dd><div id="conf" role="img" aria-label="Confiança ${Math.round(S.conf)} de 100"><i style="width:${+S.conf}%"></i></div></dd></div>`;
  const abas = { time:'Time', tabela:'Tabela', mercado:'Mercado' + (S.propostas.length ? ` (${S.propostas.length})` : ''), clube:'Clube' };
  $('abas').innerHTML = Object.entries(abas).map(([k, t]) => `<button data-a="aba" data-v="${k}" class="${aba === k ? 'on' : ''}" ${aba === k ? 'aria-current="page"' : ''}>${t}</button>`).join('');
  $('tela').innerHTML = { time:telaTime, tabela:telaTabela, mercado:telaMercado, clube:telaClube }[aba]();
  guarda();
}

const status = j => j.les ? `<span class="ruim">Lesão, ${+j.les} rod.</span>` : j.susp ? '<span class="ruim">Suspenso</span>' : `<span class="en" role="img" aria-label="Energia ${Math.round(j.en)}%"><i style="width:${Math.round(j.en)}%"></i></span>`;
const botoes = (a, obj, atual) => Object.entries(obj).map(([k, t]) => `<button data-a="${a}" data-v="${k}" class="${k === atual ? 'on' : ''}" aria-pressed="${k === atual}">${t}</button>`).join('');

function telaTime() {
  const jogo = (S.jogos[S.rodada] || []).find(j => j.includes(S.meu)), c = S.clubes[S.meu];
  const casa = jogo && jogo[0] === S.meu, adv = jogo && S.clubes[jogo[casa ? 1 : 0]], prob = problemasEscalacao(), vs = vagas(S.formacao);
  const linhas = [1, ...FORMACOES[S.formacao]], ys = [90, 69, 43, 16]; let k = 0;
  const campo = linhas.map((n, li) => Array.from({ length:n }, (_, i) => {
    const v = k++, j = S.jog[S.titulares[v]], x = (i + .5) / n * (n < 3 ? 60 : 100) + (n < 3 ? 20 : 0);
    return `<button data-a="vaga" data-v="${v}" class="${sel === v ? 'sel' : ''}" style="left:${x}%;top:${ys[li]}%" aria-label="${vs[v]}: ${j ? esc(j.n) : 'vazia'}">${camisa(c, j ? Math.round(rendeNaVaga(j, vs[v])) : '?')}<b>${j ? esc(curto(j.n)) : 'Vazia'}</b></button>`;
  }).join('')).join('');
  const js = elenco(S.meu).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.f - a.f);
  return `<div class="prox row sp"><div><h2>${casa ? 'Em casa' : 'Fora'} contra ${esc(adv.n)}</h2><span class="mut">${esc(S.clubes[jogo[0]].est)}. Adversário: força ${forca(adv.id).toFixed(0)}${S.rodada ? ', ' + posicao(adv.id) + 'º lugar' : ''}. Você: força ${forca(S.meu).toFixed(0)}.</span></div><button class="go" data-a="jogar" ${prob ? 'disabled' : ''}>Jogar a rodada</button></div>
  ${prob ? `<p class="aviso">${esc(prob)} Troque na prancheta ou use Escalar os melhores.</p>` : ''}
  <div class="time"><section><div class="row" style="margin-bottom:10px"><select id="formacao" aria-label="Formação">${Object.keys(FORMACOES).map(f => `<option ${f === S.formacao ? 'selected' : ''}>${f}</option>`).join('')}</select><button data-a="auto">Escalar os melhores</button></div>
  <div class="campo"><svg class="l" viewBox="0 0 80 100" preserveAspectRatio="none" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width=".5" aria-hidden="true"><path d="M3 2H77V98H3zM3 50H77M20 98V84H60V98M20 2V16H60V2M31 98v-6h18v6M31 2v6h18V2"/><ellipse cx="40" cy="50" rx="11" ry="9"/></svg>${campo}</div>
  <div class="row" style="margin-top:12px">${botoes('estilo', Object.fromEntries(Object.entries(ESTILOS).map(([a, b]) => [a, b[0]])), S.estilo)}</div></section>
  <section><h3>Elenco: ${js.length} jogadores</h3><p class="mut" style="margin:4px 0 6px">${sel === null ? 'Toque numa camisa e depois no jogador que entra no lugar.' : 'Agora escolha quem fica nessa vaga (' + vs[sel] + ').'}</p>
  <table class="lista"><thead><tr><th class="l">Pos.</th><th class="l">Jogador</th><th>Força</th><th>Gols</th><th>Energia</th></tr></thead><tbody>${js.map(j => `<tr data-a="jogador" data-v="${+j.id}" class="${S.titulares.includes(j.id) ? 't' : ''}"><td class="l">${j.pos}</td><td class="l"><button class="n">${esc(j.n)}</button>${j.am ? ` <span class="mut">${+j.am} am.</span>` : ''}</td><td><b>${+j.f}</b></td><td>${+j.gols}</td><td>${status(j)}</td></tr>`).join('')}</tbody></table></section></div>`;
}

function telaTabela() {
  const art = Object.values(S.jog).filter(j => j.gols).sort((a, b) => b.gols - a.gols).slice(0, 10), ult = S.res[S.res.length - 1];
  return `<h2>Classificação</h2><table style="margin-top:8px"><thead><tr><th class="l">#</th><th class="l">Clube</th><th>P</th><th>J</th><th>V</th><th class="so">E</th><th class="so">D</th><th>SG</th><th class="so">Últimos</th></tr></thead><tbody>${classificacao().map((t, i) => `<tr class="${i < 4 ? 'g4' : i > 15 ? 'z4' : ''} ${t.id === S.meu ? 'eu' : ''}"><td class="l" style="padding-left:12px">${i + 1}</td><td class="l">${esc(S.clubes[t.id].n)}</td><td><b>${t.p}</b></td><td>${t.j}</td><td>${t.v}</td><td class="so">${t.e}</td><td class="so">${t.d}</td><td>${t.sg}</td><td class="so">${t.u.map(r => `<span class="vdE ${esc(r)}">${esc(r)}</span>`).join('')}</td></tr>`).join('')}</tbody></table>
  <p class="mut" style="margin-top:8px">Faixa azul: Libertadores. Faixa vermelha: zona de rebaixamento.</p>
  <div class="duas" style="margin-top:26px"><section><h3>Artilharia</h3>${art.length ? art.map(j => `<div class="lin"><span>${esc(j.n)} <span class="mut">${esc(S.clubes[j.clube].n)}</span></span><b>${+j.gols}</b></div>`).join('') : '<p class="mut">Os gols aparecem depois da primeira rodada.</p>'}</section>
  <section><h3>${ult ? 'Resultados da rodada ' + S.rodada : 'Primeira rodada'}</h3>${(ult || S.jogos[0].map(([a, b]) => [a, '', '', b])).map(([a, x, y, b]) => `<div class="jg"><span>${esc(S.clubes[a].n)}</span><b>${esc(x)} x ${esc(y)}</b><span>${esc(S.clubes[b].n)}</span></div>`).join('')}</section></div>`;
}

const achados = () => Object.values(S.jog).filter(j => j.clube !== S.meu && (!filtro.pos || j.pos === filtro.pos) && (!filtro.max || pedida(j) <= +filtro.max) && (!filtro.q || (j.n + ' ' + S.clubes[j.clube].n).toLocaleLowerCase('pt').includes(filtro.q.toLocaleLowerCase('pt')))).sort((a, b) => b.f - a.f);
function listaMercado() {
  const v = achados();
  return v.length ? `<table class="lista"><thead><tr><th class="l">Pos.</th><th class="l">Jogador</th><th>Força</th><th>Pedida</th></tr></thead><tbody>${v.slice(0, 40).map(j => `<tr data-a="negocia" data-v="${+j.id}"><td class="l">${j.pos}</td><td class="l"><button class="n">${esc(j.n)}</button> <span class="mut">${esc(S.clubes[j.clube].n)}</span></td><td><b>${+j.f}</b></td><td>${din(pedida(j))}</td></tr>`).join('')}</tbody></table>${v.length > 40 ? `<p class="mut">Mostrando 40 de ${v.length}. Use os filtros para achar os outros.</p>` : ''}` : '<p class="mut">Ninguém com esses filtros. Aumente o preço máximo ou mude a posição.</p>';
}
function telaMercado() {
  const meus = elenco(S.meu).sort((a, b) => b.f - a.f);
  return `${aviso ? `<p class="aviso" style="margin:0 0 14px">${esc(aviso)}</p>` : ''}${S.propostas.length ? `<h2>Propostas na mesa</h2>${S.propostas.map((p, i) => `<div class="lin row"><span>${esc(S.clubes[p.c].n)} oferece <b>${din(p.v)}</b> por ${esc(S.jog[p.j].n)} <span class="mut">força ${+S.jog[p.j].f}, vale ${din(valor(S.jog[p.j]))}</span></span><span class="row"><button class="go" data-a="vende" data-v="${i}">Vender</button><button data-a="recusa" data-v="${i}">Recusar</button></span></div>`).join('')}<br>` : ''}
  <div class="duas"><section><h2>Contratar</h2><div class="row" style="margin:10px 0"><input id="fq" placeholder="Nome ou clube" aria-label="Buscar por nome ou clube" value="${esc(filtro.q)}" style="flex:2 1 150px"><select id="fpos" aria-label="Posição"><option value="">Posição</option>${POS.map(p => `<option ${p === filtro.pos ? 'selected' : ''}>${p}</option>`).join('')}</select><input id="fmax" type="number" min="0" inputmode="decimal" placeholder="Até R$ mi" aria-label="Preço máximo em milhões" value="${esc(filtro.max)}" style="flex:1 1 110px"></div><div id="achados">${listaMercado()}</div></section>
  <section><h2>Vender</h2><p class="mut" style="margin:10px 0">Anuncie um jogador e as propostas chegam depois das rodadas.</p>${meus.map(j => `<div class="lin"><span>${j.pos} ${esc(j.n)} <span class="mut">força ${+j.f}, ${din(valor(j))}</span></span><button data-a="anuncia" data-v="${+j.id}" class="${j.venda ? 'on' : ''}" aria-pressed="${!!j.venda}">${j.venda ? 'À venda' : 'Anunciar'}</button></div>`).join('')}</section></div>`;
}

function telaClube() {
  const c = S.clubes[S.meu], folha = elenco(S.meu).reduce((s, j) => s + salario(j), 0), pub = publico(c);
  return `<div class="duas"><section><h2>${esc(c.est)}</h2><p class="num" style="margin-top:12px">${c.cap.toLocaleString('pt-BR')} lugares</p>
  <div class="lin"><span>Público esperado</span><b id="pub">${pub.toLocaleString('pt-BR')}</b></div><div class="lin"><span>Renda por jogo em casa</span><b id="renda">${din(pub * c.preco / 1e6)}</b></div>
  <p style="margin-top:14px"><label for="preco">Ingresso: <b id="vpreco">R$ ${+c.preco}</b></label><input id="preco" type="range" min="20" max="140" step="5" value="${+c.preco}" style="width:100%;padding:0;accent-color:var(--azul)"></p>
  <button data-a="obra" ${c.caixa < custoObra ? 'disabled' : ''}>Ampliar ${lugaresObra.toLocaleString('pt-BR')} lugares por ${din(custoObra)}</button></section>
  <section><h2>Diretoria</h2><p style="margin-top:12px">Meta: terminar até o <b>${+S.meta}º lugar</b>. Confiança em <b>${Math.round(S.conf)} de 100</b>; se zerar, você é demitido.</p>${S.titulos.length ? `<p class="aviso">Títulos da Série A: ${S.titulos.map(Number).join(', ')}</p>` : ''}
  <div class="lin"><span>TV e patrocínio por rodada</span><b class="bom">${din(S.tv[S.meu])}</b></div><div class="lin"><span>Salários por rodada</span><b class="ruim">${din(-folha)}</b></div>
  <h3 style="margin-top:22px">Extrato</h3>${S.extrato.length ? S.extrato.slice(0, 12).map(x => `<div class="lin"><span><span class="mut">Rod. ${+x.r}</span> ${esc(x.txt)}</span><b class="${x.v < 0 ? 'ruim' : 'bom'}">${din(x.v)}</b></div>`).join('') : '<p class="mut">As contas aparecem depois da primeira rodada.</p>'}
  <h3 style="margin-top:22px">Jogo salvo</h3><p class="mut" style="margin:6px 0 10px">O progresso fica só neste navegador. Para levar a outro aparelho, copie o código.</p><div class="row"><button data-a="copia">Copiar código</button><button data-a="carrega">Carregar código</button><button data-a="novo">Começar outro jogo</button></div></section></div>`;
}

const dialogo = html => { $('dlg').innerHTML = html; if (!$('dlg').open) $('dlg').showModal(); };

function negocia(id, msg = '') {
  const j = S.jog[id];
  dialogo(`<h2>${esc(j.n)}</h2><p>${j.pos}, ${esc(S.clubes[j.clube].n)}. Força ${+j.f}, salário de ${din(salario(j))} por rodada.</p><p>O clube pede <b>${din(pedida(j))}</b>. Você tem ${din(S.clubes[S.meu].caixa)}.</p>${msg ? `<p class="aviso">${esc(msg)}</p>` : ''}<label for="lance">Sua oferta, em milhões de reais</label><input id="lance" type="number" step="0.1" min="0" value="${pedida(j)}"><div class="row" style="margin-top:14px"><button class="go" data-a="oferece" data-v="${+id}">Fazer oferta</button><button data-a="fecha">Fechar</button></div>`);
}

// ---------- Rodada ao vivo ----------
function comeca() {
  const ps = S.jogos[S.rodada].map(novaPartida), P = ps.find(p => p.a.clube === S.meu || p.b.clube === S.meu);
  L = { ps, P, eu:P.a.clube === S.meu ? P.a : P.b, vel:180, pausa:false, timer:0, vaga:null, abertas:[], fim:false, resumo:null }; // abertas: vagas de quem saiu machucado e ainda não foi substituído
  $('vivo').hidden = false; $('vivo').scrollTop = 0; document.body.style.overflow = 'hidden';
  for (const [el, l] of [['ca', P.a], ['cb', P.b]]) $(el).innerHTML = camisa(S.clubes[l.clube]) + esc(S.clubes[l.clube].n);
  $('lances').innerHTML = '<p>Bola rolando em ' + esc(S.clubes[P.a.clube].est) + '.</p>';
  $('outros').innerHTML = ps.map((p, i) => p === P ? '' : `<div class="jg" id="jg${i}"><span>${esc(S.clubes[p.a.clube].n)}</span><b>0 x 0</b><span>${esc(S.clubes[p.b.clube].n)}</span></div>`).join('');
  vivo(); relogio();
}
const relogio = () => { clearTimeout(L.timer); if (!L.pausa && !L.fim) L.timer = setTimeout(passo, L.vel); };
const frases = {
  gol:n => sorteia([`GOL! ${n} manda pra rede!`, `GOL! ${n} não perdoa!`, `GOL! ${n} aparece livre e marca!`, `GOL! Golaço de ${n}!`]),
  quase:n => sorteia([`${n} arrisca e a bola passa raspando.`, `${n} chuta e o goleiro espalma!`, `Na trave! Quase gol de ${n}.`, `${n} cabeceia por cima.`]),
  amarelo:n => `Cartão amarelo para ${n}.`, vermelho:n => `Expulso! ${n} vai mais cedo pro chuveiro.`, lesao:n => `${n} sente e não consegue continuar.`
};
function narra(txt, cls = '') { const p = document.createElement('p'); p.textContent = txt; p.className = cls; $('lances').prepend(p); }

function passo() {
  let para = false;
  L.ps.forEach((p, i) => {
    const e = minuto(p);
    if (!e) return;
    if (p === L.P) {
      narra(`${e.min}' ${S.clubes[e.l.clube].n}: ${frases[e.t](S.jog[e.id].n)}`, e.t === 'gol' ? 'gol' : '');
      if (e.l === L.eu && e.t === 'lesao') {
        L.abertas.push(e.vaga);
        if (L.eu.trocas < MAX_TROCAS) { para = true; L.vaga = e.vaga; }
      }
    } else if (e.t === 'gol') {
      const d = $('jg' + i); d.querySelector('b').textContent = `${p.a.g} x ${p.b.g}`; d.classList.remove('gol'); void d.offsetWidth; d.classList.add('gol');
    }
  });
  if (L.P.min === 45) { para = true; narra('Intervalo. Hora de mexer, professor.'); }
  if (L.P.min >= 90) { L.fim = true; narra('Fim de jogo!'); L.resumo = fechaRodada(L.ps); guarda(); }
  if (para) L.pausa = true;
  vivo(); relogio();
}

function vivo() {
  const { P } = L;
  $('pl').textContent = `${P.a.g} x ${P.b.g}`; $('tempo').firstChild.style.width = P.min / .9 + '%';
  $('rel').textContent = L.fim ? 'Fim de jogo' : P.min === 45 && L.pausa ? 'Intervalo' : L.pausa ? `Parado aos ${P.min} minutos` : `${P.min} minutos`;
  const ctl = L.fim ? '<button class="go" data-a="sai">Continuar</button>' : `<button class="go" data-a="pausa">${L.pausa ? 'Seguir o jogo' : 'Pausar e mexer'}</button>` + botoes('vel', { 180:'Normal', 50:'Rápido' }, String(L.vel));
  if ($('ctl').dataset.h !== ctl) { $('ctl').innerHTML = ctl; $('ctl').dataset.h = ctl; }
  const m = $('mexe'); m.hidden = !(L.pausa || L.fim);
  if (L.fim) {
    const r = L.resumo;
    m.innerHTML = `<h3>${{ V:'Vitória!', E:'Empate', D:'Derrota' }[r.r]}</h3><p style="margin:8px 0">Você está em ${posicao(S.meu)}º lugar. ${r.publico ? r.publico.toLocaleString('pt-BR') + ' pagantes no estádio.' : ''}</p>${r.itens.map(t => `<div class="lin">${esc(t)}</div>`).join('')}`;
  } else if (L.pausa) {
    const l = L.eu, pode = l.trocas < MAX_TROCAS;
    const linhas = l.onze.map((id, i) => { const j = S.jog[id]; return j ? `<button data-a="sub" data-v="${i}" class="${L.vaga === i ? 'on' : ''}" ${pode ? '' : 'disabled'}>${l.vagas[i]} ${esc(j.n)} ${Math.round(rendeNaVaga(j, l.vagas[i]))}</button>` : pode && L.abertas.includes(i) ? `<button data-a="sub" data-v="${i}">${l.vagas[i]} vaga aberta</button>` : ''; }).join('');
    m.innerHTML = `<h3>Mexer no time</h3><div class="row" style="margin:10px 0">${botoes('estiloV', Object.fromEntries(Object.entries(ESTILOS).map(([a, b]) => [a, b[0]])), l.estilo)}</div><p class="mut">${!pode ? 'Você já fez as 5 trocas.' : L.vaga === null ? `Trocas: ${l.trocas} de ${MAX_TROCAS}. Escolha quem sai.` : 'Quem entra?'}</p><div class="row" style="margin-top:8px">${L.vaga === null || !pode ? linhas : banco(l).sort((a, b) => rendeNaVaga(b, l.vagas[L.vaga]) - rendeNaVaga(a, l.vagas[L.vaga])).slice(0, 12).map(j => `<button data-a="entra" data-v="${+j.id}">${j.pos} ${esc(j.n)} ${Math.round(rendeNaVaga(j, l.vagas[L.vaga]))}</button>`).join('') + '<button data-a="sub" data-v="">Voltar</button>'}</div>`;
  }
}

function fimDeFase() {
  if (S.fim === 'demitido') {
    dialogo(`<h2>Você foi demitido</h2><p>A diretoria do ${esc(S.clubes[S.meu].n)} perdeu a paciência. Três clubes querem conversar:</p><div class="row">${vagasDeEmprego().map(c => `<button data-a="emprego" data-v="${c}">${camisa(S.clubes[c])}${esc(S.clubes[c].n)}</button>`).join('')}</div>`);
  } else if (S.fim === 'temporada') {
    const t = classificacao(), pos = posicao(S.meu), art = Object.values(S.jog).sort((a, b) => b.gols - a.gols)[0], nome = x => esc(S.clubes[x.id].n);
    dialogo(`<h2>${pos === 1 ? 'Campeão brasileiro!' : 'Fim da Série A ' + S.ano}</h2><p>Você terminou em <b>${pos}º lugar</b>. A meta era o ${+S.meta}º.</p><p>Campeão: <b>${nome(t[0])}</b>, com ${t[0].p} pontos. Artilheiro: ${esc(art.n)}, com ${+art.gols} gols.</p><p>Zona de rebaixamento: ${t.slice(16).map(nome).join(', ')}. Como a Série B ainda não existe no jogo, todos seguem na próxima temporada.</p><button class="go" data-a="${pos > 16 ? 'cai' : 'vira'}">${pos > 16 ? 'Encarar a diretoria' : 'Começar ' + (S.ano + 1)}</button>`);
  }
}

const acoes = {
  escolhe(v) { if (valido(le())) return dialogo(`<h2>Começar do zero?</h2><p>O jogo salvo neste navegador será apagado.</p><div class="row"><button class="go" data-a="confirma" data-v="${esc(v)}">Começar do zero</button><button data-a="fecha">Voltar</button></div>`); acoes.confirma(v); },
  confirma(v) { $('dlg').close(); novoJogo(CLUBES, v); aba = 'time'; sel = null; desenha(); scrollTo(0, 0); },
  continuar() { S = le(); desenha(); fimDeFase(); },
  aba(v) { aba = v; sel = null; aviso = ''; desenha(); },
  vaga(v) { v = +v; if (sel !== null && sel !== v) { [S.titulares[sel], S.titulares[v]] = [S.titulares[v], S.titulares[sel]]; sel = null; } else sel = sel === v ? null : v; desenha(); },
  jogador(v) {
    v = +v; const i = S.titulares.indexOf(v);
    if (sel === null) { if (i >= 0) sel = i; else { const livre = S.titulares.findIndex(x => !x); if (livre >= 0) S.titulares[livre] = v; } }
    else { if (i >= 0) S.titulares[i] = S.titulares[sel]; S.titulares[sel] = v; sel = null; }
    desenha();
  },
  auto() { S.titulares = escalaAuto(S.meu, S.formacao); sel = null; desenha(); },
  estilo(v) { S.estilo = v; desenha(); },
  jogar() { if (!problemasEscalacao() && !S.fim) { sel = null; comeca(); } },
  pausa() { L.pausa = !L.pausa; L.vaga = null; vivo(); relogio(); },
  vel(v) { L.vel = +v; vivo(); relogio(); },
  estiloV(v) { L.eu.estilo = v; vivo(); },
  sub(v) { L.vaga = v === '' ? null : +v; vivo(); },
  entra(v) { const sai = L.eu.onze[L.vaga], ent = S.jog[v]; if (troca(L.eu, L.vaga, +v)) { L.abertas = L.abertas.filter(i => i !== L.vaga); narra(`${L.P.min}' Troca: entra ${ent.n}${sai ? ', sai ' + S.jog[sai].n : ''}.`); } L.vaga = null; vivo(); },
  sai() { $('vivo').hidden = true; document.body.style.overflow = ''; L = null; aba = S.fim ? 'tabela' : 'time'; desenha(); scrollTo(0, 0); fimDeFase(); },
  negocia(v) { negocia(+v); },
  oferece(v) { const r = oferta(+v, +$('lance').value); if (r.ok) { $('dlg').close(); aviso = r.txt; } else negocia(+v, r.txt); desenha(); },
  vende(v) { const p = S.propostas[v], n = S.jog[p.j].n; aviso = vende(p) || n + ' foi vendido por ' + din(p.v) + '.'; desenha(); },
  recusa(v) { S.propostas.splice(v, 1); desenha(); },
  anuncia(v) { S.jog[v].venda = !S.jog[v].venda; desenha(); },
  obra() { ampliaEstadio(); desenha(); },
  fecha() { $('dlg').close(); },
  vira() { $('dlg').close(); viraTemporada(); aba = 'time'; desenha(); },
  cai() { S.fim = 'demitido'; S.conf = 0; guarda(); fimDeFase(); },
  emprego(v) { $('dlg').close(); assume(v); aba = 'time'; if (S.fim === 'temporada') viraTemporada(); desenha(); },
  novo() { capa(); scrollTo(0, 0); },
  async copia() { const t = JSON.stringify(S); try { await navigator.clipboard.writeText(t); dialogo('<h2>Código copiado</h2><p>Guarde num arquivo de texto e use Carregar código no outro aparelho.</p><button data-a="fecha">Fechar</button>'); } catch (e) { dialogo('<h2>Copie o código</h2><textarea id="cod" rows="6" readonly></textarea><button data-a="fecha">Fechar</button>'); $('cod').value = t; $('cod').select(); } },
  carrega() { dialogo('<h2>Carregar jogo</h2><p>Cole o código salvo. Ele substitui o jogo atual.</p><textarea id="cod" rows="6" aria-label="Código"></textarea><p id="erro" class="ruim"></p><div class="row"><button class="go" data-a="usa">Carregar</button><button data-a="fecha">Fechar</button></div>'); },
  usa() { try { const s = JSON.parse($('cod').value); if (!valido(s)) throw 0; S = s; $('dlg').close(); desenha(); fimDeFase(); } catch (e) { $('erro').textContent = 'Esse código não é de um jogo salvo. Copie de novo, inteiro.'; } }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) acoes[b.dataset.a](b.dataset.v); });
$('continuar').addEventListener('click', acoes.continuar);
$('dlg').addEventListener('cancel', e => { if (S && S.fim) e.preventDefault(); });
document.addEventListener('input', e => {
  const { id, value } = e.target;
  if (id === 'fq' || id === 'fmax' || id === 'fpos') { filtro[id === 'fq' ? 'q' : id === 'fmax' ? 'max' : 'pos'] = value; $('achados').innerHTML = listaMercado(); }
  if (id === 'preco') { const c = S.clubes[S.meu]; c.preco = +value; const p = publico(c); $('vpreco').textContent = 'R$ ' + value; $('pub').textContent = p.toLocaleString('pt-BR'); $('renda').textContent = din(p * c.preco / 1e6); guarda(); }
  if (id === 'formacao') { S.formacao = value; S.titulares = escalaAuto(S.meu, value); sel = null; desenha(); }
});

// Se a página for atualizada com o jogo aberto, volta para onde estava
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ S:S && !L ? S : le(), aba, dentro:!$('jogo').hidden }));
const inicia = d => { if (d && d.dentro && valido(d.S)) { S = d.S; aba = d.aba || 'time'; desenha(); fimDeFase(); } else capa(); };
if (hot && hot.ready) hot.ready(inicia); else inicia(hot && hot.data);
}
