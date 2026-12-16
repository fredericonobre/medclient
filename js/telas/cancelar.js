// =============================================================
// TELA DE CANCELAMENTO (RF06, UC02)
// =============================================================

import { buscarPorId } from '../dados/repositorio.js';
import { Paciente } from '../modelo/paciente.js';
import { usuarioLogado } from '../servicos/sessao.js';
import * as auditoria from '../servicos/auditoria.js';
import { cancelarConsulta } from '../servicos/cancelamento.js';
import { protocolo } from '../servicos/agendamento.js';
import { clonarTemplate, criar, listaDados, mostrarMensagem, limparMensagem, comBotaoOcupado } from '../util/dom.js';
import { formatarData, formatarHora } from '../util/formato.js';
import { irPara } from './navegacao.js';

export function telaCancelar(container, parametros) {
  container.appendChild(clonarTemplate('tpl-cancelar'));

  const usuario = usuarioLogado();
  const ehPaciente = usuario instanceof Paciente;
  const areaMensagem = container.querySelector('[data-mensagem]');
  const conteudo = container.querySelector('[data-conteudo]');
  const consulta = buscarPorId('consultas', parametros.get('id'));

  const destinoVoltar = () => (ehPaciente || !consulta)
    ? (ehPaciente ? '/minhas-consultas' : '/pacientes')
    : `/pacientes/consultas?id=${consulta.pacienteId}`;

  const linkVoltar = () => criar('a', {
    texto: 'Voltar',
    classe: 'btn-secundario',
    atributos: { href: `#${destinoVoltar()}` },
  });

  if (!consulta) {
    mostrarMensagem(areaMensagem, 'Consulta não encontrada.');
    conteudo.appendChild(linkVoltar());
    return;
  }

  // UC02 E2: paciente tentando cancelar a consulta de outro
  if (ehPaciente && consulta.pacienteId !== usuario.id) {
    auditoria.registrar('Tentativa de cancelar consulta de outro paciente', `Consulta ${consulta.id}`);
    mostrarMensagem(areaMensagem, 'Você não tem permissão para cancelar esta consulta.');
    conteudo.appendChild(linkVoltar());
    return;
  }

  // UC02 E1
  if (!consulta.podeSerCancelada()) {
    mostrarMensagem(areaMensagem, 'Esta consulta não pode mais ser cancelada.');
    conteudo.appendChild(linkVoltar());
    return;
  }

  // Passo 4: dados da consulta e pedido de confirmação
  const paciente = buscarPorId('usuarios', consulta.pacienteId);
  const profissional = buscarPorId('usuarios', consulta.profissionalId);
  const especialidade = buscarPorId('especialidades', consulta.especialidadeId);
  const consultorio = buscarPorId('consultorios', consulta.consultorioId);
  const dataHora = new Date(consulta.dataHora);

  conteudo.appendChild(listaDados([
    ['Paciente', paciente.nome],
    ['Especialidade', especialidade.nome],
    ['Profissional', profissional.nome],
    ['Data', formatarData(dataHora)],
    ['Horário', formatarHora(dataHora)],
    ['Consultório', `Consultório ${consultorio.numero}`],
    ['Protocolo', protocolo(consulta)],
  ]));

  const form = criar('form');
  let campoMotivo = null;
  let opcaoClinica = null;

  // UC02 A2: Recepcionista e Gestor informam quem pede o cancelamento
  if (!ehPaciente) {
    const fieldset = criar('fieldset', { classe: 'uma-coluna' });
    fieldset.appendChild(criar('legend', { texto: 'Quem pede o cancelamento?' }));

    const opcaoPaciente = criarOpcao('iniciativa', 'paciente', 'A pedido do paciente', true);
    const opcaoClinicaRotulo = criarOpcao('iniciativa', 'clinica', 'Iniciativa da clínica', false);
    opcaoClinica = opcaoClinicaRotulo.querySelector('input');
    fieldset.append(opcaoPaciente, opcaoClinicaRotulo);

    const rotuloMotivo = criar('label', { texto: 'Motivo do cancelamento', atributos: { for: 'cancelar-motivo' } });
    campoMotivo = criar('textarea', { atributos: { id: 'cancelar-motivo', rows: '3', maxlength: '200' } });
    rotuloMotivo.hidden = true;
    campoMotivo.hidden = true;
    fieldset.append(rotuloMotivo, campoMotivo);

    fieldset.addEventListener('change', () => {
      const clinica = opcaoClinica.checked;
      rotuloMotivo.hidden = !clinica;
      campoMotivo.hidden = !clinica;
      if (clinica) campoMotivo.focus();
    });
    form.appendChild(fieldset);
  }

  form.appendChild(criar('p', { texto: 'Deseja realmente cancelar esta consulta?', classe: 'destaque' }));
  const botoes = criar('div', { classe: 'botoes' });
  const confirmar = criar('button', { texto: 'Confirmar cancelamento', classe: 'btn-perigo', atributos: { type: 'submit' } });
  const voltar = criar('button', { texto: 'Voltar', classe: 'btn-secundario', atributos: { type: 'button' } });
  voltar.addEventListener('click', () => irPara(destinoVoltar())); // UC02 A4
  botoes.append(confirmar, voltar);
  form.appendChild(botoes);
  conteudo.appendChild(form);

  form.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    limparMensagem(areaMensagem);

    let resultado;
    try {
      resultado = await comBotaoOcupado(confirmar, 'Cancelando...', () => cancelarConsulta({
        consultaId: consulta.id,
        pelaClinica: opcaoClinica?.checked ?? false,
        motivo: campoMotivo?.value ?? '',
      }));
    } catch {
      mostrarMensagem(areaMensagem, 'Erro de conexão. Tente novamente em alguns minutos.'); // UC02 E6
      return;
    }

    if (!resultado.ok) {
      mostrarMensagem(areaMensagem, resultado.mensagem);
      if (resultado.campo === 'motivo') campoMotivo.focus(); // UC02 E3
      return;
    }

    mostrarResultado(resultado);
  });

  // Passo 11: confirmação e próximos horários livres do mesmo profissional
  function mostrarResultado({ sugestoes, mensagemEnviada, notificados }) {
    conteudo.replaceChildren();
    mostrarMensagem(areaMensagem, 'Consulta cancelada com sucesso.', 'sucesso');

    if (!mensagemEnviada) {
      conteudo.appendChild(criar('p', {
        texto: 'Consulta cancelada, mas não foi possível enviar a confirmação por mensagem.', // UC02 E4
        classe: 'mensagem alerta',
      }));
    }

    conteudo.appendChild(criar('h3', { texto: `Próximos horários livres com ${profissional.nome}` }));
    if (sugestoes.length === 0) {
      conteudo.appendChild(criar('p', { texto: 'Nenhum horário livre nos próximos dias.', classe: 'vazio' }));
    } else {
      const lista = criar('ul', { classe: 'lista-simples' });
      sugestoes.forEach((s) => {
        lista.appendChild(criar('li', { texto: `${formatarData(s.dataHora)}, ${formatarHora(s.dataHora)}` }));
      });
      conteudo.appendChild(lista);
    }

    if (!ehPaciente && notificados > 0) {
      conteudo.appendChild(criar('p', {
        texto: `${notificados} paciente(s) da mesma especialidade, com consulta nos próximos 7 dias úteis, ` +
          'foram avisados do horário vago e podem antecipar a consulta.',
      }));
    }

    const acoes = criar('div', { classe: 'botoes' });
    const parametrosAgendar = `especialidade=${consulta.especialidadeId}&profissional=${consulta.profissionalId}` +
      (ehPaciente ? '' : `&paciente=${consulta.pacienteId}`);
    if (sugestoes.length > 0 && (ehPaciente || usuario.perfil === 'Recepcionista')) {
      acoes.appendChild(criar('a', {
        texto: 'Agendar um novo horário',
        classe: 'btn-primario',
        atributos: { href: `#/agendar?${parametrosAgendar}` },
      }));
    }
    acoes.appendChild(linkVoltar());
    conteudo.appendChild(acoes);
  }
}

function criarOpcao(nome, valor, texto, marcada) {
  const rotulo = criar('label', { classe: 'opcao' });
  const entrada = criar('input', { atributos: { type: 'radio', name: nome, value: valor } });
  entrada.checked = marcada;
  rotulo.append(entrada, document.createTextNode(` ${texto}`));
  return rotulo;
}
