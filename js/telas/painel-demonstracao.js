// =============================================================
// PAINEL DO MODO DEMONSTRAÇÃO
// Relógio simulado, falha simulada do Serviço de Mensagens e
// restauração dos dados de demonstração.
// =============================================================

import * as relogio from '../servicos/relogio.js';
import { lerConfiguracao, gravarConfiguracao, apagarTudo } from '../dados/repositorio.js';
import { carregarDadosDemonstracao } from '../dados/dados-demonstracao.js';
import { encerrar } from '../servicos/sessao.js';
import { clonarTemplate } from '../util/dom.js';
import { formatarDataHora } from '../util/formato.js';
import { definirAviso } from './aviso.js';
import { irPara } from './navegacao.js';

export function iniciarPainelDemonstracao() {
  const painel = document.getElementById('painel-demonstracao');
  painel.appendChild(clonarTemplate('tpl-painel-demonstracao'));

  const exibirRelogio = () => {
    painel.querySelector('[data-relogio]').textContent =
      formatarDataHora(relogio.agora().toISOString());
    painel.querySelector('[data-relogio-estado]').textContent =
      relogio.estaSimulado() ? '(simulada)' : '(real)';
  };
  exibirRelogio();
  relogio.aoMudar(exibirRelogio);
  setInterval(exibirRelogio, 30 * 1000);

  painel.querySelectorAll('[data-avancar]').forEach((botao) => {
    botao.addEventListener('click', () => relogio.avancar(Number(botao.dataset.avancar)));
  });

  painel.querySelector('[data-horario-real]').addEventListener('click', () => {
    relogio.voltarAoHorarioReal();
  });

  const caixaFalha = painel.querySelector('[data-falha-mensagens]');
  const sincronizarCaixa = () => {
    caixaFalha.checked = lerConfiguracao().simularFalhaMensagens === true;
  };
  sincronizarCaixa();
  caixaFalha.addEventListener('change', () => {
    gravarConfiguracao({ ...lerConfiguracao(), simularFalhaMensagens: caixaFalha.checked });
  });

  painel.querySelector('[data-restaurar]').addEventListener('click', () => {
    if (!confirm('Apagar todos os dados e restaurar os dados de demonstração?')) {
      return;
    }
    apagarTudo();
    encerrar();
    carregarDadosDemonstracao();
    sincronizarCaixa();
    exibirRelogio();
    definirAviso('Dados de demonstração restaurados.');
    irPara('/login');
  });
}
