// =============================================================
// TELA DE DEFINIÇÃO DE SENHA (UC05 A1)
// Aberta pelo link que o paciente recebe quando é cadastrado pela
// recepção. O link é de uso único.
// =============================================================

import { validarTokenSenha, definirSenha } from '../servicos/autenticacao.js';
import {
  clonarTemplate, mostrarMensagem, limparMensagem,
  aplicarMensagensValidacao, configurarMostrarSenha, comBotaoOcupado,
} from '../util/dom.js';
import { definirAviso } from './aviso.js';
import { irPara } from './navegacao.js';

export function telaDefinirSenha(container, parametros) {
  container.appendChild(clonarTemplate('tpl-definir-senha'));

  const token = parametros.get('token') ?? '';
  const usuario = validarTokenSenha(token);
  const form = container.querySelector('#form-definir-senha');
  const instrucao = container.querySelector('[data-instrucao]');

  if (usuario === null) {
    form.remove();
    const aviso = document.createElement('p');
    mostrarMensagem(aviso, 'Este link não é mais válido. Se você já definiu sua senha, entre pela tela de login.');
    instrucao.replaceWith(aviso);
    return;
  }

  instrucao.textContent = `Olá, ${usuario.nome}. Crie a senha que você usará para entrar no MedClient com o e-mail ${usuario.email}.`;

  const campoSenha = form.querySelector('#nova-senha');
  const areaMensagem = form.querySelector('[data-mensagem]');
  const botao = form.querySelector('button[type="submit"]');

  aplicarMensagensValidacao(form);
  configurarMostrarSenha(container);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparMensagem(areaMensagem);

    const resultado = await comBotaoOcupado(botao, 'Salvando...', () =>
      definirSenha(token, campoSenha.value)
    );

    if (!resultado.ok) {
      mostrarMensagem(areaMensagem, resultado.mensagem);
      campoSenha.focus();
      return;
    }

    definirAviso('Senha definida com sucesso. Entre com seu e-mail e a nova senha.');
    irPara('/login');
  });
}
