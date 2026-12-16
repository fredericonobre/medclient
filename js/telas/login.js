// =============================================================
// TELA DE LOGIN (RF02, UC06)
// =============================================================

import { entrar } from '../servicos/autenticacao.js';
import { lerRascunho } from '../servicos/agendamento.js';
import { USUARIOS_DEMONSTRACAO, SENHA_DEMONSTRACAO } from '../dados/dados-demonstracao.js';
import {
  clonarTemplate, criar, mostrarMensagem, limparMensagem,
  aplicarMensagensValidacao, configurarMostrarSenha, comBotaoOcupado,
} from '../util/dom.js';
import { irPara } from './navegacao.js';

export function telaLogin(container) {
  container.appendChild(clonarTemplate('tpl-login'));

  const form = container.querySelector('#form-login');
  const campoEmail = form.querySelector('#login-email');
  const campoSenha = form.querySelector('#login-senha');
  const areaMensagem = form.querySelector('[data-mensagem]');
  const botaoEntrar = form.querySelector('button[type="submit"]');

  aplicarMensagensValidacao(form);
  configurarMostrarSenha(container);
  preencherUsuariosDemonstracao(container, campoEmail, campoSenha);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparMensagem(areaMensagem);

    // O cálculo do hash da senha leva cerca de meio segundo
    const resultado = await comBotaoOcupado(botaoEntrar, 'Entrando...', () =>
      entrar(campoEmail.value, campoSenha.value)
    );

    if (resultado.ok) {
      // UC01 E6: se havia um agendamento interrompido, volta para ele
      irPara(lerRascunho(resultado.usuario.id) ? '/agendar' : '/inicio');
    } else {
      mostrarMensagem(areaMensagem, resultado.mensagem);
      campoSenha.value = '';
      campoSenha.focus();
    }
  });
}

function preencherUsuariosDemonstracao(container, campoEmail, campoSenha) {
  container.querySelector('[data-senha-demo]').textContent = SENHA_DEMONSTRACAO;
  const corpo = container.querySelector('[data-usuarios-demo]');

  USUARIOS_DEMONSTRACAO.forEach(({ perfil, nome, email }) => {
    const linha = document.createElement('tr');
    linha.appendChild(criar('td', { texto: perfil, atributos: { 'data-label': 'Perfil' } }));
    linha.appendChild(criar('td', { texto: nome, atributos: { 'data-label': 'Nome' } }));
    linha.appendChild(criar('td', { texto: email, atributos: { 'data-label': 'E-mail' } }));

    const celulaAcao = document.createElement('td');
    const botao = criar('button', {
      texto: 'Usar',
      classe: 'btn-secundario',
      atributos: { type: 'button', 'aria-label': `Usar o login de ${nome}` },
    });
    botao.addEventListener('click', () => {
      campoEmail.value = email;
      campoSenha.value = SENHA_DEMONSTRACAO;
      campoEmail.scrollIntoView({ behavior: 'smooth', block: 'center' });
      campoEmail.focus();
    });
    celulaAcao.appendChild(botao);
    linha.appendChild(celulaAcao);

    corpo.appendChild(linha);
  });
}
