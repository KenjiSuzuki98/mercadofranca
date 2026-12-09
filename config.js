// Configuração do site de reservas (Fase 2, 2026-12-09). Tudo aqui é PÚBLICO (vai para o GitHub): nunca pôr chave nem senha.
// url = endereço do "app da Web" da planilha (docs\ROTEIRO-FASE2.md, passo 6). Os outros campos aparecem no rodapé se preenchidos.
// O WhatsApp vem da planilha (⚙ Parâmetros do app). Dados da loja passados pela Suzimar em 09/12.
window.RESERVAS_CONFIG = {
  url: 'https://script.google.com/macros/s/AKfycbyM05-edHq9wfYwDoHxd47fZ_IsJ7BAU3Gu0lx-N0ZHOrkK7iU2Lw8uI2eQBgBBKTKb/exec',
  endereco: 'Av. 19, 2306 — América — Barretos/SP',
  mapa: 'https://www.google.com/maps/place/Mercado+Fran%C3%A7a+e+Filhos/@-20.5663047,-48.5818436,716m/data=!3m2!1e3!4b1!4m6!3m5!1s0x94bb85144efd0bb9:0xde8581aa2508d547!8m2!3d-20.5663047!4d-48.5818436!16s%2Fg%2F11cmh9mr5r',
  cnpj: '02.161.841/0001-06',
  horario: 'Seg a sex 8h às 20h · Sáb 8h às 19h · Dom 8h às 13h', // cada parte separada por · vira uma linha
  whatsapp: '5517982122571', // reserva: vale quando a planilha ainda não mandou o do app (site fechado)
  telefone: '',   // telefone fixo da loja, ex.: '1733225587'
  instagram: 'mercadofrancaefilhos', // sem @
};
