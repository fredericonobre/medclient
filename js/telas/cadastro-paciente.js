// =============================================================
// TELA DE CADASTRO DE PACIENTE (RF01, UC05)
// O mesmo formulário serve aos dois casos:
// - autocadastro (fluxo principal): o paciente cria a própria senha
// - pela Recepcionista (A1): sem senha; o paciente recebe um link
// =============================================================

import { cadastrarPaciente } from '../servicos/pacientes.js';
import {
  clonarTemplate, mostrarMensagem, limparMensagem,
  aplicarMensagensValidacao, configurarMostrarSenha, comBotaoOcupado,
} from '../util/dom.js';
import { definirAviso } from './aviso.js';
import { irPara } from './navegacao.js';

export function telaAutocadastro(container) {
  montarFormulario(container, { pelaRecepcao: false });
}

// ?retorno=agendar: veio do agendamento (UC01 A2) e volta para ele
export function telaCadastroPelaRecepcao(container, parametros) {
  montarFormulario(container, { pelaRecepcao: true, voltarAoAgendamento: parametros.get('retorno') === 'agendar' });
}

function montarFormulario(container, { pelaRecepcao, voltarAoAgendamento = false }) {
  container.appendChild(clonarTemplate('tpl-cadastro-paciente'));

  const form = container.querySelector('#form-paciente');
  const areaMensagem = form.querySelector('[data-mensagem]');
  const botaoCadastrar = form.querySelector('button[type="submit"]');
  const telaDeVolta = pelaRecepcao ? '/pacientes' : '/login';

  if (pelaRecepcao) {
    container.querySelector('[data-titulo]').textContent = 'Novo paciente';
    container.querySelector('[data-instrucao]').textContent =
      'O paciente receberá por e-mail um link para definir a própria senha.';
    form.querySelector('[data-grupo-senha]').remove();
    form.querySelector('[data-texto-aceite]').textContent =
      'O paciente leu e aceitou a política de privacidade.';
  } else {
    container.querySelector('[data-instrucao]').textContent =
      'Preencha seus dados para agendar consultas pela internet.';
  }

  aplicarMensagensValidacao(form);
  configurarMostrarSenha(container);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparMensagem(areaMensagem);

    const dados = {
      nome: form.querySelector('#pac-nome').value,
      cpf: form.querySelector('#pac-cpf').value,
      telefone: form.querySelector('#pac-telefone').value,
      email: form.querySelector('#pac-email').value,
      senha: pelaRecepcao ? null : form.querySelector('#pac-senha').value,
      aceitouPolitica: form.querySelector('#pac-aceite').checked,
    };

    let resultado;
    try {
      resultado = await comBotaoOcupado(botaoCadastrar, 'Cadastrando...', () =>
        cadastrarPaciente(dados, { pelaRecepcao })
      );
    } catch {
      // UC05 E6: falha ao gravar (ex.: armazenamento cheio). Os dados
      // preenchidos continuam no formulário.
      mostrarMensagem(areaMensagem, 'Erro de conexão. Tente novamente em alguns minutos.');
      return;
    }

    if (!resultado.ok) {
      mostrarMensagem(areaMensagem, resultado.mensagem);
      const campoComErro = { cpf: '#pac-cpf', email: '#pac-email', senha: '#pac-senha', aceite: '#pac-aceite' }[resultado.campo];
      form.querySelector(campoComErro)?.focus();
      return;
    }

    if (!pelaRecepcao) {
      definirAviso('Cadastro realizado com sucesso. Entre com seu e-mail e senha.');
    } else if (resultado.mensagemEnviada) {
      definirAviso(`Paciente ${resultado.paciente.nome} cadastrado. O link para definição de senha foi enviado ao e-mail informado.`);
    } else {
      // UC05 E5
      definirAviso('Paciente cadastrado, mas não foi possível enviar o link de definição de senha. Confira o contato informado.', 'alerta');
    }
    irPara(voltarAoAgendamento ? `/agendar?paciente=${resultado.paciente.id}` : telaDeVolta);
  });

  // UC05 A3: desistir do cadastro, com confirmação
  form.querySelector('[data-cancelar]').addEventListener('click', () => {
    const algoPreenchido = [...form.querySelectorAll('input[type="text"], input[type="tel"], input[type="email"], input[type="password"]')]
      .some((campo) => campo.value.trim() !== '');
    if (!algoPreenchido || confirm('Deseja descartar os dados preenchidos?')) {
      irPara(telaDeVolta);
    }
  });
}
