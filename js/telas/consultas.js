// =============================================================
// TELAS DE CONSULTAS
// - "Minhas consultas" (Paciente): UC02, passos 1 e 2
// - Consultas de um paciente (Recepcionista e Gestor): UC02 A1
// =============================================================

import { listar, buscarPorId } from '../dados/repositorio.js';
import { Paciente } from '../modelo/paciente.js';
import { StatusConsulta } from '../modelo/status-consulta.js';
import { usuarioLogado, temPermissao } from '../servicos/sessao.js';
import { protocolo } from '../servicos/agendamento.js';
import * as auditoria from '../servicos/auditoria.js';
import { clonarTemplate, criar, mostrarMensagem } from '../util/dom.js';
import { formatarData, formatarHora, formatarDataHora, formatarCpf, formatarTelefone } from '../util/formato.js';

export function telaMinhasConsultas(container) {
  montar(container, usuarioLogado(), { proprio: true });
}

export function telaConsultasPaciente(container, parametros) {
  const paciente = buscarPorId('usuarios', parametros.get('id'));
  if (!(paciente instanceof Paciente)) {
    const secao = criar('section');
    secao.appendChild(criar('h2', { texto: 'Consultas do paciente' }));
    const aviso = criar('p');
    mostrarMensagem(aviso, 'Paciente não encontrado.');
    secao.appendChild(aviso);
    container.appendChild(secao);
    return;
  }
  auditoria.registrar('Consulta às consultas do paciente', `Paciente ${paciente.id}`);
  montar(container, paciente, { proprio: false });
}

function montar(container, paciente, { proprio }) {
  container.appendChild(clonarTemplate('tpl-consultas'));

  if (!proprio) {
    container.querySelector('[data-titulo]').textContent = `Consultas de ${paciente.nome}`;
    container.querySelector('[data-subtitulo]').textContent =
      `CPF ${formatarCpf(paciente.cpf)} · Telefone ${formatarTelefone(paciente.telefone)} · ${paciente.email}`;
  } else {
    container.querySelector('[data-subtitulo]').remove();
  }

  const acoes = container.querySelector('[data-acoes]');
  if (temPermissao('consulta.agendar')) {
    acoes.appendChild(criar('a', {
      texto: 'Agendar nova consulta',
      classe: 'btn-primario',
      atributos: { href: proprio ? '#/agendar' : `#/agendar?paciente=${paciente.id}` },
    }));
  }
  if (!proprio) {
    acoes.appendChild(criar('a', { texto: 'Voltar para pacientes', classe: 'btn-secundario', atributos: { href: '#/pacientes' } }));
  }

  // Tabelas de apoio para mostrar nomes em vez de identificadores
  const referencias = {
    usuarios: new Map(listar('usuarios').map((u) => [u.id, u])),
    especialidades: new Map(listar('especialidades').map((e) => [e.id, e])),
    consultorios: new Map(listar('consultorios').map((c) => [c.id, c])),
    consultas: new Map(listar('consultas').map((c) => [c.id, c])),
  };

  const consultas = [...referencias.consultas.values()].filter((c) => c.pacienteId === paciente.id);
  const proximas = consultas
    .filter((c) => c.podeSerCancelada())
    .sort((a, b) => a.dataHora.localeCompare(b.dataHora));
  const historico = consultas
    .filter((c) => !c.podeSerCancelada())
    .sort((a, b) => b.dataHora.localeCompare(a.dataHora));

  preencher(container.querySelector('[data-proximas]'), proximas, referencias, 'Nenhuma consulta agendada.');
  preencher(container.querySelector('[data-historico]'), historico, referencias, 'Nenhuma consulta no histórico.');
}

function preencher(area, consultas, referencias, textoVazio) {
  if (consultas.length === 0) {
    area.appendChild(criar('p', { texto: textoVazio, classe: 'vazio' }));
    return;
  }
  consultas.forEach((consulta) => area.appendChild(criarCartao(consulta, referencias)));
}

const CLASSE_STATUS = {
  [StatusConsulta.AGENDADA]: 'etiqueta',
  [StatusConsulta.CONFIRMADA]: 'etiqueta',
  [StatusConsulta.REALIZADA]: 'etiqueta neutra',
  [StatusConsulta.CANCELADA]: 'etiqueta falha',
  [StatusConsulta.FALTA]: 'etiqueta pendente',
};

function criarCartao(consulta, { usuarios, especialidades, consultorios, consultas }) {
  const dataHora = new Date(consulta.dataHora);
  const profissional = usuarios.get(consulta.profissionalId);
  const cartao = criar('article', { classe: 'cartao-consulta' });

  const topo = criar('div', { classe: 'cartao-topo' });
  topo.appendChild(criar('strong', { texto: `${formatarData(dataHora)}, ${formatarHora(dataHora)}` }));
  topo.appendChild(criar('span', { texto: consulta.status, classe: CLASSE_STATUS[consulta.status] }));
  cartao.appendChild(topo);

  cartao.appendChild(criar('p', {
    texto: `${especialidades.get(consulta.especialidadeId)?.nome} · ${profissional?.nome}`,
  }));
  cartao.appendChild(criar('p', {
    texto: `Consultório ${consultorios.get(consulta.consultorioId)?.numero} · Protocolo ${protocolo(consulta)}`,
  }));

  if (consulta.status === StatusConsulta.CANCELADA) {
    const quem = consulta.canceladaPelaClinica ? 'pela clínica' : 'a pedido do paciente';
    let texto = `Cancelada ${quem} em ${formatarDataHora(consulta.dataHoraCancelamento)}.`;
    if (consulta.motivoCancelamento) texto += ` Motivo: ${consulta.motivoCancelamento}.`;
    cartao.appendChild(criar('p', { texto, classe: 'dica' }));
  }
  if (consulta.remarcadaParaId) {
    const nova = consultas.get(consulta.remarcadaParaId);
    if (nova) {
      cartao.appendChild(criar('p', {
        texto: `Remarcada para ${formatarData(nova.dataHora)}, ${formatarHora(nova.dataHora)}.`,
        classe: 'dica',
      }));
    }
  }
  if (consulta.originadaDeId) {
    const anterior = consultas.get(consulta.originadaDeId);
    if (anterior) {
      cartao.appendChild(criar('p', {
        texto: `Antecipada a partir da consulta de ${formatarData(anterior.dataHora)}, ${formatarHora(anterior.dataHora)}.`,
        classe: 'dica',
      }));
    }
  }

  if (consulta.podeSerCancelada() && temPermissao('consulta.cancelar')) {
    cartao.appendChild(criar('a', {
      texto: 'Cancelar consulta',
      classe: 'btn-perigo',
      atributos: { href: `#/cancelar?id=${consulta.id}` },
    }));
  }
  return cartao;
}
