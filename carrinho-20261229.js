// Carrinho do site de reservas (Fase 2, 2026-12-09; docs/ESCOPO-FASE2-SITE.md S1, S2, S4, S8). JavaScript puro: roda no
// navegador (window.Carrinho) e no Node (testes: test/site-publico.test.js). As contas vêm de regras-quantidade.js, o mesmo
// arquivo do app e do programinha da planilha. Quantidades: kg em milésimos, unidade/apresentação inteiras; dinheiro em centavos.
(function (raiz) {
  'use strict';

  function hojeLocal() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function criar(cardapio, R, hoje) {
    hoje = hoje || hojeLocal;
    var camp = cardapio.campanha || { produtos: [] };
    var resta = cardapio.resta || {}, porData = cardapio.restaPorData || null, dataAtual = null; // 23/12: saldo por data de retirada
    var porChave = {}, ordem = [];
    (camp.produtos || []).forEach(function (p) {
      if (p.tipo === 'opcoes') (p.opcoes || []).forEach(function (o) {
        var k = p.id + ':' + o.id;
        porChave[k] = { chave: k, produto: p, opcao: o, preco: o.preco }; ordem.push(k);
      });
      else { porChave[p.id] = { chave: p.id, produto: p, opcao: null, preco: p.preco }; ordem.push(p.id); }
    });
    var qtd = {};

    var ehKg = function (k) { return !!porChave[k] && R.ehKg(porChave[k].produto); };
    // 29/12: onigiri só sai em certos dias (produto.datas) e tem prazo para encomendar (produto.pedirAte). Vale mesmo com a planilha antiga.
    var encerrado = function (p) { return !!p.pedirAte && hoje() > p.pedirAte; };
    var naoSai = function (k, d) { var p = porChave[k] && porChave[k].produto; return !!p && (encerrado(p) || !!(d && p.datas && p.datas.length && p.datas.indexOf(d) < 0)); };
    function saldoNa(k, d) { if (naoSai(k, d)) return 0; var m = porData && d ? porData[d] || {} : resta; return m[k] == null ? null : Math.max(0, m[k]); }
    var limite = function (k) { return saldoNa(k, dataAtual); };
    function definirData(d) { dataAtual = d || null; }
    // O que está no carrinho e não tem (tudo) na data: fica = quanto pode continuar.
    function conflitosNa(d) {
      return itens().filter(function (i) { var l = saldoNa(i.chave, d); return l != null && i.qtd > l; }).map(function (i) { return Object.assign({}, i, { fica: saldoNa(i.chave, d) }); });
    }
    var conflitos = function () { return conflitosNa(dataAtual); };
    function ajustar() { conflitos().forEach(function (x) { if (x.fica) qtd[x.chave] = x.fica; else delete qtd[x.chave]; }); }
    var outras = function (f) { return (camp.datas || []).filter(function (d) { return d !== dataAtual && f(d); }); };
    var datasLivres = function () { return outras(function (d) { return !conflitosNa(d).length; }); };       // o carrinho inteiro cabe
    var datasCom = function (k) { return outras(function (d) { var l = saldoNa(k, d); return l == null || l > 0; }); }; // tem o produto
    function situacao(k) {
      var l = limite(k);
      if (l == null) return 'ok';
      if (l <= 0) return 'esgotado';
      return l <= (ehKg(k) ? 3000 : 5) ? 'ultimas' : 'ok';
    }
    // Esgotados (23/12): sem nada restando em nenhuma apresentação = indisponível; vai para o fim da lista.
    function indisponivel(p) {
      var ks = p.tipo === 'opcoes' ? (p.opcoes || []).map(function (o) { return p.id + ':' + o.id; }) : [p.id];
      return ks.length > 0 && ks.every(function (k) { return situacao(k) === 'esgotado'; });
    }
    function ordenar(ps) { return ps.filter(function (p) { return !indisponivel(p); }).concat(ps.filter(indisponivel)); }
    function colocar(k, novo) {
      if (!porChave[k]) return { erro: 'produto' };
      if (novo < 0) novo = 0;
      var l = limite(k);
      if (novo > (qtd[k] || 0) && l != null) {
        if (l <= 0) return { erro: 'esgotado', resta: 0 };
        if (novo > l) return { erro: 'limite', resta: l };
      }
      if (novo) qtd[k] = novo; else delete qtd[k];
      return { ok: true };
    }
    var somar = function (k, delta) { return colocar(k, (qtd[k] || 0) + delta); };
    function definir(k, texto) {
      if (!porChave[k]) return { erro: 'produto' };
      var q = R.lerQuantidade(porChave[k].produto.tipo === 'opcoes' ? { tipo: 'unidade' } : porChave[k].produto, texto);
      if (q.erro) return q;
      return colocar(k, q.qtd);
    }
    function itens() {
      return ordem.filter(function (k) { return qtd[k] > 0; }).map(function (k) {
        var x = porChave[k];
        return { chave: k, produto: x.produto.id, opcao: x.opcao ? x.opcao.id : null, nome: x.produto.nome, rotulo: x.opcao ? x.opcao.rotulo : null,
          tipo: x.produto.tipo, qtd: qtd[k], valor: R.valorItem(x.produto.tipo, x.preco, qtd[k]) };
      });
    }
    var total = function () { return itens().reduce(function (t, i) { return t + i.valor; }, 0); };
    // Corpo do POST para o programinha: kg vai em quilos (número), o resto inteiro.
    function pedido(d) {
      return { acao: 'reservar', campanha: camp.id, nome: d.nome, telefone: d.telefone, dataRetirada: d.dataRetirada || '', forma: d.forma || '',
        aceite: d.aceite === true, jaPaguei: d.jaPaguei === true, site: d.site || '',
        itens: itens().map(function (i) { return { produto: i.produto, opcao: i.opcao || undefined, qtd: R.ehKg(i) ? i.qtd / 1000 : i.qtd }; }) };
    }
    return {
      qtd: function (k) { return qtd[k] || 0; }, somar: somar, definir: definir, situacao: situacao, definirData: definirData, conflitos: conflitos, ajustar: ajustar, datasLivres: datasLivres, datasCom: datasCom,
      encerrado: encerrado, indisponivel: indisponivel, ordenar: ordenar, limite: limite, ehKg: ehKg,
      itens: itens, total: total, pedido: pedido, vazio: function () { return !itens().length; },
      limpar: function () { qtd = {}; },
      exportar: function () { return { campanha: camp.id, qtd: Object.assign({}, qtd) }; },
      importar: function (g) {
        if (!g || g.campanha !== camp.id) return;
        Object.keys(g.qtd || {}).forEach(function (k) { if (porChave[k] && g.qtd[k] >= 1) qtd[k] = Math.floor(g.qtd[k]); /* sem cortar: o aviso mostra o que esgotou */ });
      },
    };
  }

  // 29/12: os produtos da mesma faixa (onigiris) viram um cartão largo só, no fim da lista.
  function agrupar(ps) {
    var l = [], faixas = {}, ordem = [];
    ps.forEach(function (p) {
      if (!p.faixa) return l.push({ produto: p });
      if (!faixas[p.faixa]) { faixas[p.faixa] = { faixa: p.faixa, produtos: [] }; ordem.push(p.faixa); }
      faixas[p.faixa].produtos.push(p);
    });
    return l.concat(ordem.map(function (f) { return faixas[f]; }));
  }

  function reais(c) {
    var v = Math.abs(Math.round(c));
    return 'R$ ' + String(Math.floor(v / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + String(v % 100).padStart(2, '0');
  }
  function mensagemComprovante(res, cardapio, nome) {
    return 'Olá! Sou ' + (nome || 'cliente') + '. Fiz a reserva nº ' + res.numero + ' (' + cardapio.campanha.nome + ') pelo site, no valor de ' +
      reais(res.total) + '. Segue o comprovante do Pix.';
  }
  var linkWhatsApp = function (numero, texto) { return 'https://api.whatsapp.com/send?phone=' + String(numero || '').replace(/\D/g, '') + '&text=' + encodeURIComponent(texto); };

  // O que falta para enviar (26/12): campos = texto do aviso; aceite = acender a caixinha de autorização.
  function faltas(d, R) {
    var l = [];
    if (!R.nomeValido(String(d.nome || '').trim())) l.push('nome');
    if (!R.normalizarTelefone(d.telefone, '17')) l.push('celular');
    if (!d.data) l.push('dia da retirada');
    if (!d.forma) l.push('pagamento');
    return { campos: l, aceite: d.aceite !== true };
  }

  var api = { criar: criar, agrupar: agrupar, faltas: faltas, reais: reais, mensagemComprovante: mensagemComprovante, linkWhatsApp: linkWhatsApp };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else raiz.Carrinho = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
