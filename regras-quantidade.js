// Regras de quantidade, dinheiro e cliente do Reservas — um arquivo só para o app (Node), o site (navegador) e o Apps Script
// da planilha (Fase 2, S2, 2026-12-09). Só JavaScript puro (nada do Node): roda nos três. Em Node vem por require; no navegador e no
// Apps Script fica em RegrasQuantidade. Unidades: kg em milésimos (1,5 kg = 1500), unidade em inteiros, dinheiro em centavos.
// Regras: R4/R5 (celular e nome, 09/12), R13 (quantidades). Testes: test/regras.test.js e test/regras-quantidade.test.js.
(function (raiz) {
  'use strict';
  var ehKg = function (p) { return p.tipo === 'kg' || p.tipo === 'botoes'; };

  // R4: telefone (só dígitos, com 55; sem DDD ganha o padrão). 09/12 (Suzimar): só celular — DDD (sem 0) + 9 + 8 números.
  function normalizarTelefone(t, dddPadrao) {
    var d = String(t == null ? '' : t).replace(/\D/g, '');
    if ((d.length === 12 || d.length === 13) && d.indexOf('55') === 0) d = d.slice(2);
    else if (d.length === 8 || d.length === 9) d = String(dddPadrao == null ? '17' : dddPadrao) + d;
    if (!/^[1-9][1-9]9\d{8}$/.test(d)) return null;
    return '55' + d;
  }
  // 09/12: nome com pelo menos 2 letras.
  var nomeValido = function (n) { return (String(n || '').match(/\p{L}/gu) || []).length >= 2; };
  function formatarTelefone(t) {
    var d = String(t || '').replace(/^55/, '');
    if (d.length < 10) return String(t || '');
    var n = d.slice(2);
    return '(' + d.slice(0, 2) + ') ' + n.slice(0, n.length - 4) + '-' + n.slice(-4);
  }

  // R13: quantidade digitada -> { qtd } (milésimos no kg, inteiro no resto) ou { erro: 'quantidade' | 'inteiro' }.
  function lerQuantidade(p, v) {
    if (v == null || v === '') return { qtd: 0 };
    var kg = ehKg(p);
    if (typeof v === 'number') {
      if (!isFinite(v) || v < 0) return { erro: 'quantidade' };
      if (!kg) return Math.floor(v) === v ? { qtd: v } : { erro: 'inteiro' };
      var r = Math.round(v * 1000);
      return Math.abs(v * 1000 - r) < 1e-6 ? { qtd: r } : { erro: 'quantidade' };
    }
    var s = String(v).trim().replace(',', '.');
    if (!kg) {
      if (/^\d+$/.test(s)) return { qtd: Number(s) };
      return /^\d*\.\d+$/.test(s) ? { erro: 'inteiro' } : { erro: 'quantidade' };
    }
    var m = /^(\d+)(?:\.(\d{0,3}))?$/.exec(s);
    if (!m) return { erro: 'quantidade' };
    return { qtd: Number(m[1]) * 1000 + Number((m[2] || '').padEnd(3, '0')) };
  }
  var somarBotoes = function (l) { return (l || []).reduce(function (s, x) { return s + x; }, 0); };
  function formatarQtd(p, qtd) {
    return ehKg(p) ? (qtd / 1000).toFixed(3).replace('.', ',') + ' kg' : qtd + ' un';
  }
  function formatarReais(c) {
    var neg = c < 0, v = Math.abs(Math.round(c));
    var int = String(Math.floor(v / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (neg ? '-' : '') + 'R$ ' + int + ',' + String(v % 100).padStart(2, '0');
  }
  // Dinheiro digitado ('15,00', '15.5', 15) -> centavos; vazio = null; inválido = undefined.
  function lerReais(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') return isFinite(v) && v >= 0 ? Math.round(v * 100) : undefined;
    var s = String(v).trim().replace(/^R\$\s*/, '').replace(',', '.');
    if (s === '') return null;
    return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : undefined;
  }
  var valorItem = function (tipo, preco, qtd) { return ehKg({ tipo: tipo }) ? Math.round(preco * qtd / 1000) : preco * qtd; };

  var api = { ehKg: ehKg, normalizarTelefone: normalizarTelefone, nomeValido: nomeValido, formatarTelefone: formatarTelefone,
    lerQuantidade: lerQuantidade, somarBotoes: somarBotoes, formatarQtd: formatarQtd, formatarReais: formatarReais,
    lerReais: lerReais, valorItem: valorItem };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.RegrasQuantidade = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
