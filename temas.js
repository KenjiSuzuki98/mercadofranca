// Visual do site por época (26/12, pedido da Suzimar): escolhido no ⚙ do app Reservas > 🌐 Site > Visual do site; vem em
// cardapio.campanha.visual. As cores e os desenhos de cada um estão no index.html ([data-tema="..."], .so-natal, .so-ano-novo).
// Visual novo: uma linha em TEMAS, as cores no index.html e o nome em EPOCAS (app\public\cartao-reserva.js).
// Carregado no <head>: até a planilha responder, vale o último visto neste celular ou, na 1ª visita, o da época do ano.
(function (raiz, fabrica) {
  var m = fabrica();
  if (typeof module === 'object' && module.exports) module.exports = m; else { raiz.Temas = m; m.aoAbrir(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var LS = 'reservas-site:visual';
  var TEMAS = {
    natal: { nome: 'Natal', cor: '#ED1E24', sub: 'Selecione os produtos, informe as quantidades e reserve o seu Natal!', beneficio: 'Pratos Especiais de Natal' },
    'ano-novo': { nome: 'Ano Novo', comAno: true, cor: '#B0060F', logo: 'img/logo-festa.png', sub: 'Selecione os produtos, informe as quantidades e reserve a sua ceia de Ano Novo!', beneficio: 'Pratos Especiais de Ano Novo',
      // Categorias da ceia (referência da Suzimar, 26/12). Só no site: as seções do app não mudam. Produto fora daqui = seção do app.
      secoes: { 'Pratos Principais': ['kibe-cru', 'coxa-sobrecoxa', 'frango-recheado', 'lombo-recheado', 'bife-role', 'pernil-paleta'],
        Acompanhamentos: ['coalhada', 'antepasto-berinjela', 'torradinha', 'mini-torradinha-tia-zuma', 'torradinha-pao-sirio-tia-zuma', 'salada-russa'],
        Massas: ['rondelli', 'canelone', 'sofiolli', 'nhoque-batata', 'nhoque-recheado'],
        Salgados: ['tartelete'], 'Pães': ['pao-sirio-mini', 'pao-sirio-tia-zuma'], Adicionais: ['molho-nana', 'queijo-ralado'], Bebidas: ['kit-coca-fanta', 'del-sole'],
        Onigiri: ['onigiri-salmao', 'onigiri-atum', 'onigiri-tradicional'] }, // 29/12: sempre a última
      topo: 'kibe-cru' }, // "Top de Vendas": o mais reservado de verdade (156 reservas até 26/12)
  };
  function valido(v) { return Object.prototype.hasOwnProperty.call(TEMAS, v); }
  function idDe(campanha) { var v = campanha && campanha.visual; return valido(v) ? v : 'natal'; }
  function anoDaVirada(d) { return String(d.getFullYear() + (d.getMonth() > 5 ? 1 : 0)); }
  function anoDe(campanha) { var m = /\d{4}$/.exec((campanha && campanha.nome) || ''); return m ? m[0] : anoDaVirada(new Date()); }
  function nomeAno(campanha) { var t = TEMAS[idDe(campanha)]; return t.nome + (t.comAno ? ' ' + anoDe(campanha) : ''); }
  function secaoDe(campanha, p) {
    var s = TEMAS[idDe(campanha)].secoes || {};
    return Object.keys(s).filter(function (k) { return s[k].indexOf(p.id) >= 0; })[0] || p.secao || '';
  }
  // Só as que têm produto, na ordem do visual e depois na do app.
  function secoes(campanha) {
    var ps = campanha.produtos || [], l = Object.keys(TEMAS[idDe(campanha)].secoes || {}).concat(campanha.secoes || [], ps.map(function (p) { return secaoDe(campanha, p); }));
    return l.filter(function (x, i) { return x && l.indexOf(x) === i && ps.some(function (p) { return secaoDe(campanha, p) === x; }); });
  }
  function ehTopo(campanha, p) { return TEMAS[idDe(campanha)].topo === p.id; }
  function daEpoca(d) { return (d.getMonth() === 11 && d.getDate() >= 26) || d.getMonth() === 0 ? 'ano-novo' : 'natal'; }
  function pintar(id, campanha) {
    var c = campanha || { visual: id }, valores = { nomeAno: nomeAno(c), ano: anoDe(c), nome: TEMAS[id].nome, sub: TEMAS[id].sub, beneficio: TEMAS[id].beneficio };
    document.documentElement.setAttribute('data-tema', id);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', TEMAS[id].cor);
    Array.prototype.forEach.call(document.querySelectorAll('[data-texto]'), function (e) { e.textContent = valores[e.getAttribute('data-texto')]; });
    var logo = document.querySelector('.topo .logo'); if (logo) logo.setAttribute('src', TEMAS[id].logo || 'img/logo.png');
  }
  function atual() { var v = document.documentElement.getAttribute('data-tema'); return valido(v) ? v : 'natal'; }
  function aplicar(campanha) { var id = idDe(campanha); try { localStorage.setItem(LS, id); } catch (_) { /* sem espaço */ } pintar(id, campanha); }
  function aoAbrir() {
    var v = null; try { v = localStorage.getItem(LS); } catch (_) { /* bloqueado */ }
    pintar(valido(v) ? v : daEpoca(new Date()));
    document.addEventListener('DOMContentLoaded', function () { pintar(atual()); });
  }
  return { TEMAS: TEMAS, idDe: idDe, anoDaVirada: anoDaVirada, nomeAno: nomeAno, secaoDe: secaoDe, secoes: secoes, ehTopo: ehTopo, daEpoca: daEpoca, atual: atual, aplicar: aplicar, aoAbrir: aoAbrir };
});
