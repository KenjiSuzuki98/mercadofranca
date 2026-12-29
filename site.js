// Site de reservas (Fase 2, 2026-12-09; Reservas\docs\ESCOPO-FASE2-SITE.md S1–S4, S7, S8, S11). Lê o cardápio no programinha
// da planilha (config.js -> url), monta o carrinho (carrinho.js, mesmas contas do app) e envia a reserva. Nenhum dado de cliente
// fica aqui: só o celular da própria pessoa guarda o carrinho e o último número (localStorage).
// Visual v2 (09/12, imagens da Suzimar): categorias, busca, cartões com −/+, "Minha Reserva" (barra verde no celular, painel à
// direita no computador), data de retirada no cardápio, 4 passos.
(function () {
  'use strict';
  var CFG = window.RESERVAS_CONFIG || {};
  var R = window.RegrasQuantidade, C = window.Carrinho;
  var LS = 'reservas-site:';
  var ICONE = { Kibe: '🥙', Carnes: '🍖', 'Carnes e Assados': '🍖', Massas: '🍝', 'Massas Recheadas': '🍝', Nhoques: '🥟',
    Acompanhamentos: '🥗', 'Pães e Entradas': '🥖', Bebidas: '🥤', Sobremesas: '🍰', Onigiri: '🍙', Outros: '🍽️' };
  // Ícones das categorias da ceia (26/12): traço vermelho com fundo dourado claro.
  var DESENHO = {
    Todos: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    'Pratos Principais': '<path class="d" d="M4 16a8 8 0 0 1 16 0z"/><path d="M2 19h20M12 8V6M10.5 5.5h3"/>',
    Acompanhamentos: '<path class="d" d="M3 12h18a9 8 0 0 1-6 7.500h-6A9 8 0 0 1 3 12z"/><path d="M6 12c0-4 3-5 6-5s6 1 6 5M9 21h6"/>',
    Massas: '<path class="d" d="M3 14h18c-1 4-4 6-9 6s-8-2-9-6z"/><path d="M6 14c0-5 3-7 6-7s6 2 6 7M9 14c0-3 1-4.500 3-4.500s3 1.500 3 4.500M17 3l-4 5"/>',
    Onigiri: '<path class="d" d="M12 4c2 0 3 1.500 4 3.500l4.500 8.500c1 2-.5 4-2.500 4H6c-2 0-3.500-2-2.500-4L8 7.500C9 5.500 10 4 12 4z"/><path d="M9 20v-6h6v6"/>',
    Salgados: '<path class="d" d="M3 18c0-3 2-4 4-4 0-4 2-7 5-7s5 3 5 7c2 0 4 1 4 4 0 1-1 2-2 2H5c-1 0-2-1-2-2z"/><path d="M7 14c2 0 3 1 3 3M17 14c-2 0-3 1-3 3"/>',
    'Pães': '<path class="d" d="M3 15c0-5 5-9 11-9 4 0 7 2 7 5 0 5-6 8-12 8-4 0-6-1.500-6-4z"/><path d="M8 10l2 3M12 8l2 3M16 7.500l2 3"/>',
    Adicionais: '<path class="d" d="M3 12L15 5c4 0 6 3 6 7v7H3z"/><path d="M3 12h18"/><circle cx="8" cy="16" r="1.200"/><circle cx="15" cy="15.500" r="1.500"/>',
    Bebidas: '<path class="d" d="M6 8h12l-1.500 13h-9z"/><path d="M4.500 8h15M12 8l1.500-5H17"/>',
  };
  function iconeCat(nome) {
    if (Temas.atual() !== 'ano-novo') return el('span', 'em', nome === 'Todos' ? '▦' : ICONE[nome] || '🍽️');
    var s = el('span', 'em des'); s.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (DESENHO[nome] || DESENHO['Pratos Principais']) + '</svg>'; return s;
  }
  var secaoDe = function (p) { return Temas.secaoDe(cardapio.campanha, p); };
  var DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  var cardapio = null, carrinho = null, tela = 'cardapio', escolha = { data: null, forma: null }, errosProd = {}, outraAberta = {};
  var tocou = {}, categoria = '', busca = '', dataAberta = false, enviando = false;
  var aceitou = false, faltaAceite = false; // autorização do cliente (26/12): a caixinha fica acima do botão verde e acende se faltar

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function botao(txt, cls, fn) { var b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; }
  var SVG = {
    carrinho: '<path d="M3 4h2l2.4 11h10.2L20 7H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/>',
    lixo: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7 14h2M11 14h2M15 14h2M7 17h2M11 17h2"/>',
    lapis: '<path d="M4 20l4-1 11-11-3-3L5 16z"/>', whats: '<path d="M20 11.5a8 8 0 0 1-11.7 7.1L4 20l1.4-4.1A8 8 0 1 1 20 11.5z"/>',
    fone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', local: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    insta: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>',
  };
  function icone(nome) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ic'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = SVG[nome]; return s; }
  var lsLer = function (k, p) { try { var v = localStorage.getItem(LS + k); return v ? JSON.parse(v) : p; } catch (_) { return p; } };
  var lsGravar = function (k, v) { try { if (v == null) localStorage.removeItem(LS + k); else localStorage.setItem(LS + k, JSON.stringify(v)); } catch (_) { /* sem espaço */ } };
  var reais = C.reais;
  var kgTxt = function (q) { return (q / 1000).toFixed(3).replace('.', ',') + ' kg'; };
  var qtdTxt = function (kg, q) { return kg ? (q / 1000).toFixed(3).replace('.', ',').replace(/,?0+$/, '').replace(/,$/, '') + ' kg' : q + (q === 1 ? ' unidade' : ' unidades'); };
  function diaTxt(iso) { var d = new Date(iso + 'T12:00:00'); return DIAS[d.getDay()] + ' ' + iso.slice(8, 10) + '/' + iso.slice(5, 7); }
  var whats = function () { return (cardapio && cardapio.whatsapp) || CFG.whatsapp || ''; };
  var nomeMercado = function () { return (cardapio && cardapio.mercado) || 'Mercado França e Filhos'; };
  var nomeCurto = function () { return ((cardapio && cardapio.campanha && cardapio.campanha.nome) || Temas.TEMAS[Temas.atual()].nome).replace(/\s*\d{4}$/, ''); };
  var nomeTitulo = function () { return Temas.atual() === 'ano-novo' ? Temas.nomeAno(cardapio.campanha) : nomeCurto(); };
  function fone(t) { var d = String(t || '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, ''); return d.length < 10 ? t : '(' + d.slice(0, 2) + ') ' + d.slice(2, -4) + '-' + d.slice(-4); }

  function aviso(tipo, titulo, texto, extra) {
    var a = $('aviso'); a.textContent = '';
    if (!tipo) return;
    var d = el('div', 'aviso ' + tipo);
    if (titulo) d.append(el('b', null, titulo));
    if (texto) d.append(el('span', null, texto));
    if (extra) d.append(extra);
    a.append(d);
  }
  // O alerta fica junto do botão (barra verde no celular, painel no computador); a tela não rola sozinha.
  function erroForm(txt) {
    $('erroForm').textContent = txt || '';
    Array.prototype.forEach.call(document.querySelectorAll('.erroPainel'), function (e) { e.textContent = txt || ''; });
  }

  // ---------- carregar ----------
  function chamar(metodo, corpo) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = ctl ? setTimeout(function () { ctl.abort(); }, 25000) : null;
    var op = metodo === 'GET' ? { method: 'GET' } : { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo) };
    if (ctl) op.signal = ctl.signal;
    var url = metodo === 'GET' ? CFG.url + (CFG.url.indexOf('?') >= 0 ? '&' : '?') + 'acao=cardapio&_=' + Date.now() : CFG.url;
    return fetch(url, op).then(function (r) { return r.json(); }).finally(function () { if (t) clearTimeout(t); });
  }

  function carregar() {
    $('carregando').classList.remove('oculto');
    return chamar('GET').then(function (c) {
      $('carregando').classList.add('oculto');
      cardapio = c;
      if (c.campanha) Temas.aplicar(c.campanha);
      rodape(); topoWhats();
      if (!c.aberto || !c.campanha || !(c.campanha.produtos || []).length) return fechado();
      titulos();
      carrinho = C.criar(c, R);
      if (!escolha.data) escolha.data = lsLer('data', null); // a data vai junto com o carrinho guardado
      var saiu = escolha.data && c.campanha.datas.indexOf(escolha.data) < 0 ? escolha.data : null;
      if (!escolha.data || saiu) escolha.data = c.campanha.dataPadrao;
      carrinho.definirData(escolha.data);
      carrinho.importar(lsLer('carrinho', null));
      var ult = lsLer('ultima', null);
      if (ult && ult.campanha === c.campanha.id && tela === 'cardapio') {
        aviso('info', 'Você já tem a reserva nº ' + ult.numero, 'Para mudar alguma coisa nela, fale com a gente no WhatsApp. Se quiser, pode fazer outra reserva abaixo.',
          whats() ? linkWhats('Falar no WhatsApp', 'Olá! Quero mudar a minha reserva nº ' + ult.numero + '.') : null);
      }
      desenharTudo();
      if (saiu) avisarDiaFechado(saiu); else conferirCarrinho();
    }).catch(function () {
      $('carregando').classList.add('oculto');
      aviso('erro', 'Não conseguimos abrir o cardápio', 'Confira a internet e tente de novo.', botao('Tentar de novo', 'btClaro', function () { aviso(); carregar(); }));
      $('rodapeFixo').classList.add('oculto');
    });
  }

  function titulos() {
    var curto = nomeTitulo(), camp = cardapio.campanha;
    document.title = 'Reserva de ' + curto + ' · ' + nomeMercado();
    var h1em = document.querySelector('.hero h1 em'); if (h1em) h1em.textContent = 'Reserva de ' + curto + '!';
    var txs = document.querySelectorAll('.selo-natal.so-natal text');
    if (txs[1]) { txs[1].textContent = curto; txs[1].setAttribute('font-size', curto.length > 6 ? String(Math.max(40, 420 / curto.length)) : '70'); }
    $('cardapio').querySelector('h2').textContent = 'Cardápio de ' + curto;
    var nav = document.querySelector('.navTopo [data-texto="nome"]'); if (nav) nav.textContent = nomeCurto();
    var p = document.querySelector('.hero p'); if (p) p.textContent = 'Garanta os seus pratos favoritos com a qualidade do ' + nomeMercado() + '.';
    if (camp.fecharEm) { /* o programinha recusa depois disso; aqui só avisa */ }
  }

  function fechado() {
    $('rodapeFixo').classList.add('oculto');
    $('grade').textContent = ''; $('cats').textContent = ''; $('ladoCat').textContent = ''; $('ladoDir').textContent = ''; $('cxDataMovel').textContent = '';
    $('buscaMovel').classList.add('oculto');
    aviso('info', 'Reservas pelo site encerradas', 'Fale com a gente pelo WhatsApp ou passe na loja.', whats() ? linkWhats('Falar no WhatsApp', 'Olá! Queria fazer uma encomenda.') : null);
  }

  // ---------- produto que não tem na data escolhida (23/12, pedido da Suzimar) ----------
  // Cobre a tela e só sai tirando do carrinho ou mudando para uma data que tem tudo. volta = a data de antes, se acabou de trocar.
  function hojeIso() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function conferirCarrinho(volta) {
    var velho = $('avisoData'), l = carrinho ? carrinho.conflitos() : [];
    if (velho) velho.remove();
    if (!l.length) return false;
    var f = el('div', 'fundoAviso'), box = el('div', 'avisoData'); f.id = 'avisoData';
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Produto indisponível para a data escolhida');
    var cab = el('div', 'cabAviso'); cab.append(el('span', 'sinal', '⛔'), el('b', null, 'Não temos para ' + diaTxt(escolha.data) + '!')); box.append(cab);
    var corpo = el('div', 'corpoAviso'), ul = el('ul');
    corpo.append(el('p', null, 'Para retirar nesse dia, tire do carrinho:'));
    l.forEach(function (x) {
      var li = el('li'), kg = R.ehKg(x);
      li.append(el('b', null, x.nome + (x.rotulo ? ' ' + x.rotulo : '')), el('span', null, x.fica ? 'Você escolheu ' + qtdTxt(kg, x.qtd) + ' e só temos ' + qtdTxt(kg, x.fica) + '.' : 'Esgotado nesse dia (você escolheu ' + qtdTxt(kg, x.qtd) + ').'));
      ul.append(li);
    });
    corpo.append(ul);
    var tirar = botao('Tirar do carrinho', 'btTirar', function () {
      carrinho.ajustar(); errosProd = {}; f.remove(); lsGravar('carrinho', carrinho.exportar());
      if (tela === 'dados' && carrinho.vazio()) mostrar('cardapio');
      desenharTudo(); if (tela === 'dados') resumo($('resumo'));
    });
    corpo.append(tirar);
    if (l.some(function (x) { return x.fica; })) corpo.append(el('p', 'desc', 'Do que ainda tem, deixamos no carrinho a quantidade que temos.'));
    var datas = carrinho.datasLivres().filter(function (d) { return d >= hojeIso(); });
    if (volta && datas.indexOf(volta) >= 0) datas = [volta];
    datas.slice(0, 2).forEach(function (d) { corpo.append(botao((d === volta ? 'Voltar para ' : 'Mudar a retirada para ') + diaTxt(d), 'btClaro', function () { f.remove(); trocarData(d); })); });
    box.append(corpo); f.append(box); document.body.append(f);
    tirar.focus({ preventScroll: true });
    return true;
  }
  // 23/12: o dia que o cliente tinha escolhido não recebe mais reservas: cobre a tela até ele escolher outro (nunca troca calado).
  function avisarDiaFechado(dia) {
    var velho = $('avisoData'); if (velho) velho.remove();
    var f = el('div', 'fundoAviso'), box = el('div', 'avisoData'), corpo = el('div', 'corpoAviso'); f.id = 'avisoData';
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Dia de retirada encerrado');
    var cab = el('div', 'cabAviso'); cab.append(el('span', 'sinal', '⛔'), el('b', null, 'Não aceitamos mais reservas para ' + diaTxt(dia) + '!')); box.append(cab);
    corpo.append(el('p', null, 'Escolha outro dia para a retirada:'));
    cardapio.campanha.datas.forEach(function (d) { corpo.append(botao('Retirar em ' + diaTxt(d), 'btClaro', function () { f.remove(); trocarData(d); })); });
    box.append(corpo); f.append(box); document.body.append(f);
    var b = corpo.querySelector('button'); if (b) b.focus({ preventScroll: true });
  }
  function trocarData(d) {
    var antes = escolha.data;
    escolha.data = d; dataAberta = false; errosProd = {}; lsGravar('data', d);
    carrinho.definirData(d);
    desenharGrade(); desenharData(); desenharPainel(); barra();
    if (tela === 'dados') { chipsDados(); validar(false); }
    conferirCarrinho(antes);
  }

  function linkWhats(txt, msg) {
    var a = el('a', 'btVerde'); a.append(icone('whats'), txt);
    a.href = C.linkWhatsApp(whats(), msg); a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  function topoWhats() {
    var b = $('btWhats');
    if (whats()) { b.href = C.linkWhatsApp(whats(), 'Olá!'); b.target = '_blank'; b.rel = 'noopener'; } else b.classList.add('oculto');
    var ch = $('chamadaWhats'); ch.textContent = ''; if (whats()) ch.append(linkWhats('Falar no WhatsApp', 'Olá! Queria falar sobre a minha reserva de ' + nomeCurto() + '.')); $('chamada').classList.toggle('oculto', !whats());
  }

  function rodape() {
    var r = $('rodape'); r.textContent = '';
    var col = function (titulo) { var d = el('div'); if (titulo) d.append(el('h4', null, titulo)); r.append(d); return d; };
    var lin = function (box, ic, conteudo) { var p = el('p'); if (ic) p.append(icone(ic)); p.append(conteudo); box.append(p); return p; };
    var m = col(null); m.className = 'marca';
    var logo = el('img'); logo.src = Temas.TEMAS[Temas.atual()].logo || 'img/logo.png'; logo.alt = nomeMercado(); logo.width = 172; logo.height = 56; m.append(logo);
    m.append(el('p', 'script', 'Tradição, qualidade e sabor na sua ceia de ' + nomeCurto() + '!'));
    if (whats() || CFG.telefone || CFG.instagram) {
      var c = col('Contato e Reservas');
      if (whats()) { var a = el('a', null, fone(whats())); a.href = C.linkWhatsApp(whats(), 'Olá!'); a.target = '_blank'; a.rel = 'noopener'; lin(c, 'whats', a); }
      if (CFG.telefone) { var t = el('a', null, fone(CFG.telefone)); t.href = 'tel:' + String(CFG.telefone).replace(/\D/g, ''); lin(c, 'fone', t); }
      if (CFG.instagram) { var i = el('a', null, '@' + CFG.instagram); i.href = 'https://instagram.com/' + encodeURIComponent(CFG.instagram); i.target = '_blank'; i.rel = 'noopener'; lin(c, 'insta', i); }
    }
    if (CFG.horario) { var h = col('Horário de Atendimento'); String(CFG.horario).split(/\s*[·|]\s*/).forEach(function (x, n) { lin(h, n ? null : 'relogio', x); }); }
    if (CFG.endereco) {
      var e = col('Nosso Endereço'); lin(e, 'local', CFG.endereco);
      if (CFG.mapa) { var mp = el('a', 'btComoChegar', 'Como chegar'); mp.href = CFG.mapa; mp.target = '_blank'; mp.rel = 'noopener'; mp.prepend(icone('local')); e.append(mp); }
    }
    var priv = el('p', 'priv', nomeMercado() + (CFG.cnpj ? ' · CNPJ ' + CFG.cnpj : '') + ' · Seu nome e WhatsApp são usados só para as suas reservas.'); priv.style.gridColumn = '1 / -1'; r.append(priv);
  }

  // ---------- cardápio ----------
  function secoes() {
    return Temas.secoes(cardapio.campanha);
  }
  function desenharTudo() { desenharCats(); desenharGrade(); desenharData(); desenharPainel(); barra(); }

  function desenharCats() {
    var lista = [['', 'Todos', 'Todos']].concat(secoes().map(function (s) { return [s, s, s]; }));
    var faz = function (box, cls, curto) {
      box.textContent = '';
      lista.forEach(function (x) {
        var b = botao('', cls + (categoria === x[0] ? ' ativa' : ''), function () { categoria = x[0]; desenharCats(); desenharGrade(); });
        b.setAttribute('aria-pressed', categoria === x[0] ? 'true' : 'false');
        b.append(iconeCat(x[2]), el('span', null, curto ? x[1] : (x[0] ? x[1] : 'Todos os produtos')));
        box.append(b);
      });
    };
    faz($('cats'), 'cat', true); faz($('ladoCat'), '', false);
  }

  function semAcento(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function visiveis() {
    var b = semAcento(busca.trim());
    return cardapio.campanha.produtos.filter(function (p) {
      if (categoria && secaoDe(p) !== categoria) return false;
      return !b || semAcento(p.nome + ' ' + (p.descricao || '') + ' ' + secaoDe(p)).indexOf(b) >= 0;
    });
  }
  function desenharGrade() {
    var g = $('grade'); g.textContent = '';
    var ps = visiveis();
    if (!ps.length) { g.append(el('div', 'vazio', busca ? 'Nenhum produto com "' + busca + '".' : 'Nenhum produto nesta categoria.')); return; }
    // 29/12: a faixa (onigiris) vem depois dos disponíveis e antes dos esgotados; toda esgotada, vai para o fim.
    var l = C.agrupar(carrinho.ordenar(ps)), fora = function (x) { return (x.produtos || [x.produto]).every(carrinho.indisponivel); };
    l.filter(function (x) { return !fora(x); }).concat(l.filter(fora)).forEach(function (x) { g.append(x.faixa ? cartaoFaixa(x) : cartao(x.produto)); }); // 23/12: esgotados no fim
  }
  function mudou(p) {
    lsGravar('carrinho', carrinho.exportar());
    if (p) { var velho = document.querySelector('[data-prod="' + p.id + '"]'); if (velho) velho.replaceWith(p.faixa ? saborFaixa(p) : cartao(p)); }
    desenharPainel(); barra();
    if (tela === 'dados') resumo($('resumo'));
  }
  function tentar(p, chave, r) {
    if (r.erro === 'limite') errosProd[chave] = 'Temos só mais ' + qtdTxt(carrinho.ehKg(chave), r.resta) + '.';
    else if (r.erro === 'esgotado') errosProd[chave] = 'Indisponível.';
    else if (r.erro === 'quantidade') errosProd[chave] = 'Quantidade inválida (ex.: 1,5).';
    else if (r.erro === 'inteiro') errosProd[chave] = 'Só números inteiros.';
    else delete errosProd[chave];
    mudou(p);
    return !r.erro;
  }
  function selo(chave) {
    var s = carrinho.situacao(chave);
    return s === 'esgotado' ? el('span', 'selo esgotado', 'Indisponível' + (carrinho.datasCom(chave).length ? ' em ' + escolha.data.slice(8, 10) + '/' + escolha.data.slice(5, 7) : '')) : s === 'ultimas' ? el('span', 'selo ultimas', 'Últimas unidades') : null;
  }
  function passoKg(p) { var b = (p.botoes && p.botoes.length ? p.botoes : [500]).slice().sort(function (a, c) { return a - c; }); return b[0] || 500; }

  // Esgotado na data escolhida, mas tem em outra: diz qual (23/12).
  function temOutraData(p, o) {
    var ks = o ? [p.id + ':' + o.id] : p.tipo === 'opcoes' ? p.opcoes.map(function (x) { return p.id + ':' + x.id; }) : [p.id];
    var ds = cardapio.campanha.datas.filter(function (d) { return d >= hojeIso() && ks.some(function (k) { return carrinho.datasCom(k).indexOf(d) >= 0; }); });
    return ds.length ? 'Tem para retirar em ' + ds.map(function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }).join(' e ') : '';
  }
  // 29/12 (pedido da Suzimar): cartão largo com os produtos da mesma faixa lado a lado (no celular, um embaixo do outro).
  var FAIXAS = { onigiri: { titulo: 'Kits de Onigiri', sub: 'Kiicooking · para dividir e compartilhar · 60 g cada', foto: 'img/faixa-onigiri.jpg', cada: 'cada', tira: /^Onigiri\s+/ } };
  function cartaoFaixa(x) {
    var f = FAIXAS[x.faixa] || { titulo: x.faixa, sub: '', cada: 'cada' }, p0 = x.produtos[0], c = el('article', 'faixaCard'), topo = el('div', 'faixaTopo'), t = el('div', 'faixaTit');
    if (f.foto) { var img = el('img'); img.src = f.foto; img.alt = ''; img.loading = 'lazy'; img.width = 900; img.height = 296; topo.append(img); }
    t.append(el('h3', null, f.titulo), el('p', null, f.sub)); topo.append(t); c.append(topo);
    var dm = function (d) { return d.slice(8, 10) + '/' + d.slice(5, 7); }, av = el('div', 'faixaAviso');
    if (p0.pedirAte) av.append(el('span', null, carrinho.encerrado(p0) ? 'Encomendas encerradas' : 'Encomendas até ' + dm(p0.pedirAte)));
    if (p0.datas && p0.datas.length) av.append(el('span', null, 'Retirada só em ' + p0.datas.map(dm).join(' e ')));
    if (av.firstChild) c.append(av);
    var g = el('div', 'faixaGrade'); x.produtos.forEach(function (p) { g.append(saborFaixa(p)); }); c.append(g);
    return c;
  }
  function saborFaixa(p) {
    var f = FAIXAS[p.faixa] || { cada: 'cada' }, fora = carrinho.indisponivel(p), c = el('section', 'sabor' + (fora ? ' esgotado' : '')), cab = el('div', 'saborCab'), tx = el('div'); c.dataset.prod = p.id;
    var img = el('img'); img.src = 'fotos/' + p.id + '.jpg'; img.alt = p.nome; img.loading = 'lazy'; img.width = 96; img.height = 72; cab.append(img);
    var nome = p.nome.replace(f.tira || /^$/, ''), o0 = p.opcoes[0], pr = el('div', 'preco', reais(o0.preco / (Number(o0.id) || 1)));
    pr.append(el('small', null, ' ' + f.cada)); tx.append(el('h4', null, nome.charAt(0).toUpperCase() + nome.slice(1)), pr); cab.append(tx); c.append(cab);
    if (fora) { var tem = temOutraData(p); c.append(el('div', 'temOutra', carrinho.encerrado(p) ? 'Encomendas encerradas' : 'Indisponível em ' + escolha.data.slice(8, 10) + '/' + escolha.data.slice(5, 7) + (tem ? '. ' + tem : ''))); return c; }
    p.opcoes.forEach(function (o) { c.append(controle(p, p.id + ':' + o.id, o)); });
    return c;
  }
  function semSaldo(p, o) { return carrinho.situacao(p.id + ':' + o.id) === 'esgotado' ? 1 : 0; }
  function cartao(p) {
    var fora = carrinho.indisponivel(p), c = el('article', 'prod' + (fora ? ' esgotado' : '')); c.dataset.prod = p.id;
    var img = el('img', 'foto'); img.src = 'fotos/' + p.id + '.jpg'; img.alt = p.nome; img.loading = 'lazy'; img.width = 116; img.height = 116;
    img.onerror = function () { img.replaceWith(el('div', 'semFoto', ICONE[p.secao] || '🍽️')); };
    c.append(img);
    var info = el('div', 'info');
    if (secaoDe(p)) info.append(el('span', 'pill', secaoDe(p)));
    if (!fora && Temas.ehTopo(cardapio.campanha, p)) c.append(el('span', 'topVendas', 'Top de Vendas'));
    info.append(el('h3', null, p.nome));
    if (p.descricao) info.append(el('div', 'desc', p.descricao));
    if (fora) { var tem = temOutraData(p); if (tem) info.append(el('div', 'temOutra', tem)); }
    if (p.tipo === 'opcoes') {
      var pr = el('div', 'preco', 'a partir de ' + reais(Math.min.apply(null, p.opcoes.map(function (o) { return o.preco; }))).replace(/^R\$ /, 'R$\u00a0')); info.append(pr);
      if (fora) c.append(selo(p.id + ':' + p.opcoes[0].id));
      p.opcoes.slice().sort(function (a, b) { return semSaldo(p, a) - semSaldo(p, b); }).forEach(function (o) { info.append(controle(p, p.id + ':' + o.id, o)); });
    } else {
      var pc = el('div', 'preco', reais(p.preco)); pc.append(el('small', null, R.ehKg(p) ? ' / kg' : ' / un')); info.append(pc);
      var s = selo(p.id); if (s) c.append(s);
      if (!fora) info.append(controle(p, p.id, null));
    }
    c.append(info);
    return c;
  }

  // −  quantidade  +   (kg: passo do menor botão, toque no número abre "Outra"; unidade e apresentações: de 1 em 1)
  function controle(p, k, opc) {
    var box = el('div', opc ? 'opc' : ''), kg = !opc && R.ehKg(p), q = carrinho.qtd(k), esg = carrinho.situacao(k) === 'esgotado';
    if (opc) {
      var lin = el('div', 'lin'); var esq = el('span', null, opc.rotulo); var s = selo(k); if (s) { s.style.position = 'static'; s.style.marginLeft = '6px'; esq.append(s); }
      lin.append(esq, el('span', null, reais(opc.preco))); box.append(lin);
      if (esg && !q) { box.classList.add('esgotado'); var to = carrinho.indisponivel(p) ? '' : temOutraData(p, opc); if (to) box.append(el('div', 'temOutra', to)); return box; }
    }
    var passo = kg ? passoKg(p) : 1;
    var linha = el('div', 'passo');
    var menos = botao('−', 'pm', function () { delete errosProd[k]; tentar(p, k, carrinho.somar(k, -Math.min(passo, q))); });
    menos.disabled = !q; menos.setAttribute('aria-label', 'Menos ' + p.nome);
    var meio = botao(kg ? kgTxt(q) : q + ' un', 'qtd' + (q ? '' : ' zero'), function () { if (kg && !esg) { outraAberta[k] = !outraAberta[k]; mudou(p); } });
    if (kg) meio.setAttribute('aria-label', 'Digitar outra quantidade de ' + p.nome); else meio.tabIndex = -1;
    var mais = botao('+', 'pm', function () { tentar(p, k, carrinho.somar(k, passo)); });
    mais.disabled = esg; mais.setAttribute('aria-label', 'Mais ' + p.nome);
    linha.append(menos, meio, mais); box.append(linha);
    if (kg && outraAberta[k] && !esg) {
      var o = el('div', 'outra'), inp = el('input'); inp.type = 'text'; inp.inputMode = 'decimal'; inp.placeholder = 'Quantos kg? ex.: 2,3'; inp.setAttribute('aria-label', 'Quantos kg');
      if (q) inp.value = (q / 1000).toFixed(3).replace('.', ',');
      var ok = botao('OK', null, function () { if (tentar(p, k, carrinho.definir(k, inp.value))) { outraAberta[k] = false; mudou(p); } });
      inp.onkeydown = function (e) { if (e.key === 'Enter') ok.click(); };
      o.append(inp, ok); box.append(o);
      setTimeout(function () { inp.focus({ preventScroll: true }); }, 0);
    }
    if (errosProd[k]) box.append(el('div', 'erroProd', errosProd[k]));
    return box;
  }

  // ---------- data de retirada (passo 3, no cardápio) ----------
  function caixaData() {
    var camp = cardapio.campanha, box = el('div', 'cxData');
    box.append(icone('agenda'));
    var t = el('div', 't', 'Data de retirada:'); t.append(el('b', null, (escolha.data ? diaTxt(escolha.data) : '—') + (escolha.data === camp.dataPadrao ? ' (padrão)' : '')));
    box.append(t);
    if (camp.datas.length > 1) {
      var alt = botao('', 'lnk', function () { dataAberta = !dataAberta; desenharData(); }); alt.append(icone('lapis'), dataAberta ? 'Fechar' : 'Alterar');
      box.append(alt);
      if (dataAberta) {
        var ch = el('div', 'chips');
        camp.datas.forEach(function (d) {
          var b = botao(diaTxt(d), 'chip', function () { trocarData(d); });
          b.setAttribute('aria-pressed', escolha.data === d ? 'true' : 'false'); ch.append(b);
        });
        box.append(ch);
      }
    }
    var fechadas = (camp.datasFechadas || []).filter(function (d) { return d >= hojeIso(); });
    if (fechadas.length) { var av = el('div', null, 'Reservas encerradas para ' + fechadas.map(diaTxt).join(', ') + '.'); av.style.width = '100%'; av.style.fontSize = '14px'; av.style.fontWeight = '700'; box.append(av); }
    return box;
  }
  function desenharData() {
    var m = $('cxDataMovel'); m.textContent = ''; m.className = ''; m.append(caixaData());
    var d = $('ladoDir').querySelector('.slotData'); if (d) { d.textContent = ''; d.append(caixaData()); }
  }

  // ---------- Minha Reserva ----------
  function painel(movel) {
    var box = el('div', 'painel');
    var cab = el('div', 'cab'); cab.append(icone('carrinho'), el('span', null, 'Minha Reserva'));
    var n = carrinho.itens().length; cab.append(el('span', 'n', String(n)));
    if (movel) cab.append(botao('×', 'fechar', fecharCamada));
    box.append(cab);
    var lista = el('div', 'lista');
    if (!n) lista.append(el('p', 'vazio', 'Nenhum produto ainda. Escolha no cardápio e toque em +.'));
    carrinho.itens().forEach(function (i) {
      var it = el('div', 'it'), nm = el('div', 'nm');
      nm.append(i.nome + (i.rotulo ? ' ' + i.rotulo : '') + ' ', el('small', null, '(' + (R.ehKg(i) ? kgTxt(i.qtd) : i.qtd + ' un') + ')'), el('span', 'vl', reais(i.valor)));
      var x = botao('', null, function () { carrinho.definir(i.chave, '0'); delete errosProd[i.chave]; var p = produto(i.chave); mudou(p); if (movel) abrirPainel(); });
      x.append(icone('lixo')); x.setAttribute('aria-label', 'Tirar ' + i.nome);
      it.append(nm, x); lista.append(it);
    });
    box.append(lista);
    var tot = el('div', 'tot'); tot.append(el('span', null, 'Total da Reserva'), el('b', null, reais(carrinho.total()))); box.append(tot);
    var ac = el('div', 'acoes');
    if (tela !== 'pronto') {
      if (tela === 'dados') ac.append(caixaAceite());
      var bt = botao('', 'btVerde', function () { if (movel) fecharCamada(); acaoPrincipal(); });
      bt.append(icone('carrinho'), tela === 'dados' ? (enviando ? 'Enviando…' : 'Enviar reserva') : 'Finalizar Reserva');
      bt.disabled = !n || enviando; ac.append(bt);
      if (!movel) ac.append(el('div', 'erroPainel msgCampo'));
    }
    box.append(ac);
    return box;
  }
  function produto(chave) { var id = String(chave).split(':')[0]; return cardapio.campanha.produtos.filter(function (p) { return p.id === id; })[0]; }
  function desenharPainel() {
    var d = $('ladoDir'); d.textContent = '';
    if (!carrinho || tela === 'pronto') return;
    d.append(painel(false));
    var slot = el('div', 'slotData'); slot.append(caixaData()); d.append(slot);
    erroForm($('erroForm').textContent);
  }
  function abrirPainel() {
    var c = $('camadaPainel'); c.textContent = '';
    var f = el('div', 'fundoPainel'); f.onclick = fecharCamada;
    var p = el('div', 'painelMovel'); p.append(painel(true)); p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Minha Reserva');
    c.append(f, p);
  }
  function abrirMenu() {
    var c = $('camadaPainel'); c.textContent = '';
    var f = el('div', 'fundoPainel'); f.onclick = fecharCamada;
    var p = el('div', 'painelMovel'), box = el('div', 'painel');
    var cab = el('div', 'cab'); cab.append(el('span', null, 'Menu'), botao('×', 'fechar', fecharCamada)); cab.lastChild.style.marginLeft = 'auto';
    var l = el('div', 'lista');
    [['inicio', 'Início'], ['cardapio', 'Cardápio'], ['reserva', 'Minha Reserva'], ['como', 'Como Funciona'], ['contato', 'Contato']].forEach(function (x) {
      var b = botao(x[1], 'it', function () { fecharCamada(); ir(x[0]); }); b.style.width = '100%'; b.style.fontSize = '18px'; b.style.fontWeight = '700'; l.append(b);
    });
    box.append(cab, l); p.append(box); c.append(f, p);
  }
  function fecharCamada() { $('camadaPainel').textContent = ''; }
  function ir(onde) {
    Array.prototype.forEach.call(document.querySelectorAll('.navBaixo button'), function (b) { b.classList.toggle('ativo', b.dataset.ir === onde); });
    if (onde === 'inicio') return window.scrollTo(0, 0);
    if (onde === 'reserva') return carrinho ? abrirPainel() : null;
    if (onde === 'cardapio') { if (tela === 'dados') mostrar('cardapio'); return $('cardapio').scrollIntoView(); }
    if (onde === 'como') return $('comoFunciona').scrollIntoView();
    if (onde === 'contato') return $('contato').scrollIntoView();
  }

  // ---------- autorização (26/12, pedido da Suzimar) ----------
  // A mesma escolha aparece na barra (celular), no painel (computador) e no "Minha Reserva" aberto.
  function caixaAceite() {
    var l = el('label', 'aceite'), i = el('input'), t = el('span');
    i.type = 'checkbox'; i.checked = aceitou;
    i.onchange = function () { aceitou = i.checked; validar(false); };
    t.append(el('strong', 'pede', '⚠ Marque aqui para finalizar'), 'Autorizo usar meu nome e WhatsApp para ', el('b', null, 'essa e futuras reservas'));
    l.append(i, t); pintarAceite(l);
    return l;
  }
  function pintarAceite(l) {
    l.querySelector('input').checked = aceitou;
    l.classList.toggle('falta', faltaAceite && !aceitou); l.classList.toggle('ok', aceitou);
    l.querySelector('input').setAttribute('aria-invalid', faltaAceite && !aceitou ? 'true' : 'false');
  }
  function atualizarAceite() { Array.prototype.forEach.call(document.querySelectorAll('.aceite'), pintarAceite); }

  // ---------- barra verde (celular) e passos ----------
  function acaoPrincipal() { if (tela === 'cardapio') irDados(); else if (tela === 'dados') enviar(); }
  function barra() {
    var f = $('rodapeFixo');
    if (tela === 'pronto' || !carrinho) { f.classList.add('oculto'); $('slotAceite').textContent = ''; document.body.classList.remove('naTelaDados'); return; }
    f.classList.remove('oculto');
    var n = carrinho.itens().length;
    $('barraN').textContent = String(n);
    var sl = $('slotAceite');
    if (tela !== 'dados') sl.textContent = ''; else if (!sl.firstChild) sl.append(caixaAceite());
    document.body.classList.toggle('naTelaDados', tela === 'dados');
    $('barraTotal').textContent = 'Total: ' + reais(carrinho.total());
    var bt = $('barraBotao');
    bt.textContent = tela === 'dados' ? (enviando ? 'Enviando…' : 'Enviar ›') : 'Finalizar ›';
    bt.disabled = !n || enviando;
  }
  function passos(n) {
    Array.prototype.forEach.call(document.querySelectorAll('#passos li[data-p]'), function (li) {
      var p = Number(li.dataset.p);
      li.classList.toggle('atual', p === n); li.classList.toggle('feito', p < n);
      if (p === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
  function mostrar(t) {
    tela = t;
    $('telaCardapio').classList.toggle('oculto', t !== 'cardapio');
    $('telaDados').classList.toggle('oculto', t !== 'dados');
    $('telaPronto').classList.toggle('oculto', t !== 'pronto');
    $('layout').classList.toggle('semLado', t !== 'cardapio');
    passos(t === 'cardapio' ? 1 : t === 'dados' ? 2 : 4);
    $('passos').scrollIntoView();
    desenharPainel(); barra();
  }

  // ---------- seus dados ----------
  function irDados() {
    if (conferirCarrinho()) return;
    aviso(); erroForm('');
    var cli = lsLer('cliente', {});
    if (!$('nome').value && cli.nome) $('nome').value = cli.nome;
    if (!$('telefone').value && cli.telefone) $('telefone').value = cli.telefone;
    resumo($('resumo'));
    chipsDados();
    tocou = {}; faltaAceite = false; validar(false);
    mostrar('dados');
  }
  function chipsDados() {
    var camp = cardapio.campanha;
    opcoes($('datas'), camp.datas.map(function (d) { return [d, diaTxt(d) + (d === camp.dataPadrao ? ' (padrão)' : '')]; }), 'data');
    opcoes($('formas'), (camp.formas || []).map(function (f) { return [f, f === 'Na retirada' ? 'Pagar na retirada' : f]; }), 'forma');
  }
  function resumo(box) {
    box.textContent = '';
    carrinho.itens().forEach(function (i) {
      var l = el('div', 'linha');
      l.append(el('span', null, i.nome + (i.rotulo ? ' ' + i.rotulo : '') + ' — ' + qtdTxt(R.ehKg(i), i.qtd)), el('span', null, reais(i.valor)));
      box.append(l);
    });
    var t = el('div', 'linha total'); t.append(el('span', null, 'Total'), el('span', null, reais(carrinho.total()))); box.append(t);
  }
  function opcoes(box, lista, campo) {
    box.textContent = '';
    lista.forEach(function (x) {
      var b = botao(x[1], 'chip', function () { if (campo === 'data') return trocarData(x[0]); escolha[campo] = x[0]; opcoes(box, lista, campo); validar(false); });
      b.setAttribute('aria-pressed', escolha[campo] === x[0] ? 'true' : 'false');
      box.append(b);
    });
  }
  function validar(tudo) {
    var nome = $('nome').value.trim(), tel = $('telefone').value;
    var eNome = !R.nomeValido(nome) ? 'Digite seu nome.' : '';
    var eTel = !R.normalizarTelefone(tel, '17') ? 'Celular com DDD, ex.: (17) 99123-4567.' : '';
    var mostraN = tudo || tocou.nome, mostraT = tudo || tocou.tel;
    $('erroNome').textContent = mostraN ? eNome : ''; $('nome').classList.toggle('invalido', !!(mostraN && eNome));
    $('erroTel').textContent = mostraT ? eTel : ''; $('telefone').classList.toggle('invalido', !!(mostraT && eTel));
    var f = C.faltas({ nome: nome, telefone: tel, data: escolha.data, forma: escolha.forma, aceite: aceitou }, R), erros = f.campos;
    if (tudo) faltaAceite = f.aceite; else if (aceitou) faltaAceite = false;
    atualizarAceite();
    if (tudo) erroForm(erros.length ? 'Falta: ' + erros.join(', ') + '.' : '');
    else if (!erros.length) erroForm('');
    return !erros.length && !f.aceite;
  }
  $('nome').addEventListener('blur', function () { tocou.nome = true; validar(false); });
  $('telefone').addEventListener('blur', function () {
    tocou.tel = true; var n = R.normalizarTelefone($('telefone').value, '17'); if (n) $('telefone').value = fone(n); validar(false);
  });
  $('nome').addEventListener('input', function () { validar(false); });
  $('telefone').addEventListener('input', function () { validar(false); });
  $('voltar1').onclick = function () { aviso(); erroForm(''); mostrar('cardapio'); desenharGrade(); };
  $('busca').addEventListener('input', function () { busca = $('busca').value; if (cardapio && carrinho) desenharGrade(); });
  $('barraBotao').onclick = acaoPrincipal;
  $('btCarrinho').onclick = function () { if (carrinho) abrirPainel(); };
  $('btResumo').onclick = function () { if (carrinho) abrirPainel(); };
  $('btMenu').onclick = abrirMenu;
  Array.prototype.forEach.call(document.querySelectorAll('.navBaixo button'), function (b) { b.onclick = function () { ir(b.dataset.ir); }; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fecharCamada(); });

  var MSG = {
    nome: 'Confira o seu nome.', telefone: 'Confira o celular (com DDD).', aceite: 'Marque a autorização para continuar.', vazio: 'Escolha pelo menos um produto.',
    data: 'Escolha o dia da retirada.', fechado: 'As reservas pelo site acabaram de ser encerradas.', muitas: 'Muita gente reservando agora. Tente de novo em 1 minuto.',
  };
  function fimEnvio() { enviando = false; barra(); desenharPainel(); }
  function enviar() {
    if (enviando || conferirCarrinho() || !validar(true)) return;
    enviando = true; barra(); desenharPainel();
    var nome = $('nome').value.trim(), tel = $('telefone').value;
    lsGravar('cliente', { nome: nome, telefone: tel });
    var corpo = carrinho.pedido({ nome: nome, telefone: tel, dataRetirada: escolha.data, forma: escolha.forma, aceite: true, site: $('site').value });
    chamar('POST', corpo).then(function (r) {
      enviando = false;
      if (r.ok) {
        var ult = { numero: r.numero, total: r.total, campanha: cardapio.campanha.id, data: r.dataRetirada, forma: escolha.forma, nome: nome, itens: carrinho.itens() };
        lsGravar('ultima', ult); lsGravar('carrinho', null); lsGravar('data', null);
        carrinho.limpar();
        pronto(ult);
        return;
      }
      if (r.erro === 'esgotado' || r.erro === 'produto') {
        var p = (cardapio.campanha.produtos || []).filter(function (x) { return x.id === r.produto; })[0];
        return carregar().then(function () {
          mostrar('cardapio');
          if (conferirCarrinho()) return; // o aviso grande já diz o que tirar
          aviso('erro', 'Um produto acabou de esgotar', (p ? p.nome : 'Um item') + ' não tem mais a quantidade escolhida. Ajuste e continue.');
        });
      }
      if (r.erro === 'data') return carregar().then(function () { mostrar('cardapio'); }); // o dia fechou com a página aberta: o aviso pede outro
      if (r.erro === 'fechado') return carregar().then(function () { mostrar('cardapio'); });
      fimEnvio(); erroForm(MSG[r.erro] || 'Não foi possível enviar. Tente de novo.');
    }).catch(function () {
      fimEnvio(); erroForm('Sem conexão. Confira a internet e toque em Enviar de novo.');
    });
  }

  // ---------- pronto (passo 4) ----------
  function pronto(u) {
    var box = $('telaPronto'); box.textContent = '';
    var c1 = el('div', 'cartao');
    c1.append(el('div', 'aviso ok', '✅ Reserva feita! Guarde o número abaixo.'));
    c1.append(el('div', null, 'Número da sua reserva'), el('div', 'numeroRes', 'nº ' + u.numero));
    c1.append(el('div', null, 'Retirada: ' + diaTxt(u.data) + ' · ' + nomeMercado()));
    var lista = el('div'); lista.style.marginTop = '12px';
    u.itens.forEach(function (i) { var l = el('div', 'linha'); l.append(el('span', null, i.nome + (i.rotulo ? ' ' + i.rotulo : '') + ' — ' + qtdTxt(R.ehKg(i), i.qtd)), el('span', null, reais(i.valor))); lista.append(l); });
    var t = el('div', 'linha total'); t.append(el('span', null, 'Total'), el('span', null, reais(u.total))); lista.append(t);
    c1.append(lista);
    box.append(c1);
    var c2 = el('div', 'cartao');
    if (u.forma === 'Pix' && cardapio.pix) {
      c2.append(el('h2', null, 'Pague com Pix'), el('div', null, 'Valor: ' + reais(u.total)), el('div', null, 'Chave Pix:'));
      c2.append(el('div', 'pix', cardapio.pix));
      var copiou = el('div', 'msgCampo'), pilha = el('div', 'pilha');
      pilha.append(botao('📋 Copiar chave Pix', 'btClaro', function () {
        var fim = function () { copiou.style.color = '#11542D'; copiou.textContent = 'Chave copiada! Cole no app do seu banco.'; };
        if (navigator.clipboard) navigator.clipboard.writeText(cardapio.pix).then(fim, function () { copiou.textContent = 'Segure o dedo na chave para copiar.'; });
        else copiou.textContent = 'Segure o dedo na chave para copiar.';
      }), copiou);
      if (whats()) pilha.append(linkWhats('Enviar comprovante pelo WhatsApp', C.mensagemComprovante(u, cardapio, u.nome)));
      c2.append(pilha);
    } else {
      c2.append(el('h2', null, u.forma === 'Pix' ? 'Pagamento' : 'Pague na retirada'),
        el('div', null, u.forma === 'Pix' ? 'Vamos mandar a chave Pix pelo WhatsApp.' : 'É só pagar no caixa quando buscar a sua encomenda.'));
      if (whats()) { var w = linkWhats('Falar com o mercado', 'Olá! Fiz a reserva nº ' + u.numero + ' pelo site.'); w.style.marginTop = '12px'; c2.append(w); }
    }
    c2.append(el('p', 'desc', 'Vamos confirmar a sua reserva pelo WhatsApp. Qualquer mudança, é só chamar a gente.'));
    box.append(c2);
    box.append(botao('Fazer outra reserva', 'btClaro', function () { aviso(); mostrar('cardapio'); desenharTudo(); }));
    mostrar('pronto');
  }

  if (!CFG.url || !R || !C) { aviso('erro', 'Site em manutenção', 'Tente mais tarde.'); return; }
  carregar();
})();
