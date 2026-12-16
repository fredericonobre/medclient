// =============================================================
// PONTO DE ENTRADA DO MEDCLIENT
// =============================================================

import { possuiDados } from './dados/repositorio.js';
import { carregarDadosDemonstracao } from './dados/dados-demonstracao.js';
import * as relogio from './servicos/relogio.js';
import * as sessao from './servicos/sessao.js';
import { iniciarRoteador, navegar } from './telas/roteador.js';
import { iniciarPainelDemonstracao } from './telas/painel-demonstracao.js';
import { irPara } from './telas/navegacao.js';

// 1. Primeira visita: carrega os dados de demonstração
if (!possuiDados()) {
  carregarDadosDemonstracao();
}

// 2. Painel do modo demonstração
iniciarPainelDemonstracao();

// 3. Inatividade (RNF05): cada clique ou tecla renova a sessão.
// O "true" (fase de captura) faz isto rodar ANTES do clique chegar
// ao botão: assim, "+1 hora" no painel conta como tempo parado.
function aoInteragir() {
  if (!sessao.registrarAtividade() && sessao.expirou()) {
    navegar();
  }
}
document.addEventListener('click', aoInteragir, true);
document.addEventListener('keydown', aoInteragir, true);

// Confere a cada 15 segundos e sempre que o relógio simulado muda
setInterval(() => {
  if (sessao.expirou()) navegar();
}, 15 * 1000);
relogio.aoMudar(() => {
  if (sessao.expirou()) navegar();
});

// 4. Link para a própria tela atual (ex.: "Agendar consulta" estando no
// comprovante): o endereço não muda, então o navegador não avisa o
// roteador. Aqui, forçamos a tela a recomeçar.
document.addEventListener('click', (evento) => {
  const link = evento.target.closest('a[href^="#/"]');
  if (link && link.getAttribute('href') === location.hash) {
    evento.preventDefault();
    irPara(location.hash.slice(1));
  }
});

// 5. Desenha a primeira tela
iniciarRoteador();
