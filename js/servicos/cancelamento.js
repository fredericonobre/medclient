// =============================================================
// CANCELAMENTO (RF06, UC02) E HORÁRIOS VAGOS (RF07)
// =============================================================

import { listar, salvarTodos, buscarPorId } from '../dados/repositorio.js';
import { Paciente } from '../modelo/paciente.js';
import { agora } from './relogio.js';
import { usuarioLogado } from './sessao.js';
import * as auditoria from './auditoria.js';
import * as mensagens from './mensagens.js';
import { comBloqueioExclusivo, horariosLivres, enviarComprovante, protocolo } from './agendamento.js';
import { formatarData, formatarHora } from '../util/formato.js';

const DIAS_UTEIS_NOTIFICACAO = 7; // RF07
const QUANTIDADE_SUGESTOES = 5;

// ---------- Cancelar (UC02) ----------

export async function cancelarConsulta({ consultaId, pelaClinica = false, motivo = '' }) {
  return comBloqueioExclusivo(async () => {
    const usuario = usuarioLogado();
    const consultas = listar('consultas');
    const consulta = consultas.find((c) => c.id === consultaId);

    if (!consulta) {
      return { ok: false, mensagem: 'Consulta não encontrada.' };
    }
    // E2: o paciente só cancela as próprias consultas
    if (usuario instanceof Paciente && consulta.pacienteId !== usuario.id) {
      auditoria.registrar('Tentativa de cancelar consulta de outro paciente', `Consulta ${consulta.id}`);
      return { ok: false, mensagem: 'Você não tem permissão para cancelar esta consulta.' };
    }
    // E3: motivo obrigatório quando a iniciativa é da clínica
    if (pelaClinica && motivo.trim() === '') {
      return { ok: false, campo: 'motivo', mensagem: 'Informe o motivo do cancelamento.' };
    }
    // E1: status e data permitem o cancelamento?
    if (!consulta.cancelar(motivo.trim(), pelaClinica)) {
      return { ok: false, mensagem: 'Esta consulta não pode mais ser cancelada.' };
    }

    consulta.canceladaPor = usuario.email;
    salvarTodos('consultas', consultas); // passo 7: o horário fica livre
    auditoria.registrar(
      'Cancelamento de consulta',
      `Consulta ${consulta.id}${pelaClinica ? ' (iniciativa da clínica)' : ''}`
    );

    const paciente = buscarPorId('usuarios', consulta.pacienteId);
    const profissional = buscarPorId('usuarios', consulta.profissionalId);

    // Passo 11 e RF07: próximos horários livres do mesmo profissional
    const sugestoes = horariosLivres([profissional]).slice(0, QUANTIDADE_SUGESTOES);

    // Passo 8: confirmação ao paciente, com as sugestões (E4)
    const momento = new Date(consulta.dataHora);
    const textoSugestoes = sugestoes.length
      ? ` Próximos horários livres com o mesmo profissional: ${sugestoes
        .map((s) => `${formatarData(s.dataHora)} às ${formatarHora(s.dataHora)}`)
        .join('; ')}. Para agendar, acesse "Agendar consulta".`
      : '';
    const mensagemEnviada = await mensagens.enviar({
      destinatario: paciente,
      canal: 'email',
      assunto: 'MedClient: consulta cancelada',
      texto: `Olá, ${paciente.nome}. Sua consulta de ${formatarData(momento)}, às ${formatarHora(momento)}, ` +
        `foi cancelada${pelaClinica ? ` pela clínica. Motivo: ${motivo.trim()}.` : '.'}` + textoSugestoes,
    });

    // Passo 9: UC07, oferece a vaga a outros pacientes
    const notificados = await oferecerHorarioVago({
      profissionalId: consulta.profissionalId,
      especialidadeId: consulta.especialidadeId,
      dataHora: momento,
      excluirPacienteId: consulta.pacienteId,
    });

    return { ok: true, consulta, sugestoes, mensagemEnviada, notificados, profissional };
  });
}

// ---------- Horários vagos (RF07, UC07) ----------

// Soma n dias úteis (segunda a sexta) e devolve o fim desse dia
export function somarDiasUteis(data, n) {
  const resultado = new Date(data);
  let contados = 0;
  while (contados < n) {
    resultado.setDate(resultado.getDate() + 1);
    const dia = resultado.getDay();
    if (dia !== 0 && dia !== 6) contados++;
  }
  resultado.setHours(23, 59, 59, 999);
  return resultado;
}

// Notifica os pacientes da mesma especialidade com consulta nos próximos
// 7 dias úteis, marcada para DEPOIS do horário vago (para que possam
// antecipá-la). Devolve quantos pacientes foram notificados.
async function oferecerHorarioVago({ profissionalId, especialidadeId, dataHora, excluirPacienteId }) {
  if (dataHora <= agora()) {
    return 0;
  }
  const consultas = listar('consultas');
  const limite = somarDiasUteis(agora(), DIAS_UTEIS_NOTIFICACAO);

  // A consulta mais próxima de cada paciente elegível
  const porPaciente = new Map();
  consultas
    .filter((c) =>
      c.ocupaHorario() &&
      c.especialidadeId === especialidadeId &&
      c.pacienteId !== excluirPacienteId &&
      new Date(c.dataHora) > dataHora &&
      new Date(c.dataHora) <= limite
    )
    .sort((a, b) => a.dataHora.localeCompare(b.dataHora))
    .forEach((c) => {
      if (!porPaciente.has(c.pacienteId)) porPaciente.set(c.pacienteId, c);
    });

  const ofertas = listar('ofertasVaga');
  let notificados = 0;

  for (const [pacienteId, consultaAtual] of porPaciente) {
    const paciente = buscarPorId('usuarios', pacienteId);
    if (paciente.possuiConsultaNoHorario(dataHora, consultas)) continue;

    const token = crypto.randomUUID();
    ofertas.push({
      token,
      profissionalId,
      especialidadeId,
      dataHora: dataHora.toISOString(),
      pacienteId,
      consultaId: consultaAtual.id,
      status: 'Pendente',
      criadaEm: agora().toISOString(),
    });

    const atual = new Date(consultaAtual.dataHora);
    await mensagens.enviar({
      destinatario: paciente,
      canal: 'email',
      assunto: 'MedClient: horário disponível para antecipar sua consulta',
      texto: `Olá, ${paciente.nome}. Abriu um horário em ${formatarData(dataHora)}, às ${formatarHora(dataHora)}. ` +
        `Sua consulta está marcada para ${formatarData(atual)}, às ${formatarHora(atual)}. ` +
        'Se quiser antecipá-la, use o link abaixo. O horário fica com quem aceitar primeiro.',
      link: `#/remarcar?token=${token}`,
      rotuloLink: 'Ver horário disponível',
    });
    notificados++;
  }

  salvarTodos('ofertasVaga', ofertas);
  if (notificados > 0) {
    auditoria.registrar('Oferta de horário vago', `${notificados} paciente(s) notificado(s)`);
  }
  return notificados;
}

// ---------- Aceite da oferta: remarcação (RF07) ----------

export function lerOferta(token) {
  return listar('ofertasVaga').find((oferta) => oferta.token === token) ?? null;
}

export async function aceitarOferta(token) {
  return comBloqueioExclusivo(async () => {
    const ofertas = listar('ofertasVaga');
    const oferta = ofertas.find((o) => o.token === token);
    const indisponivel = { ok: false, mensagem: 'Este horário não está mais disponível.' };

    if (!oferta || oferta.status !== 'Pendente') {
      return indisponivel;
    }

    const consultas = listar('consultas');
    const consultaAtual = consultas.find((c) => c.id === oferta.consultaId);
    const paciente = buscarPorId('usuarios', oferta.pacienteId);
    const profissional = buscarPorId('usuarios', oferta.profissionalId);
    const dataHora = new Date(oferta.dataHora);

    const expirar = () => {
      oferta.status = 'Expirada';
      salvarTodos('ofertasVaga', ofertas);
    };

    if (!consultaAtual || !consultaAtual.podeSerCancelada()) {
      expirar();
      return { ok: false, mensagem: 'Sua consulta não pode mais ser remarcada.' };
    }
    if (dataHora <= agora() ||
        !profissional.verificarDisponibilidade(dataHora, consultas) ||
        paciente.possuiConsultaNoHorario(dataHora, consultas)) {
      expirar();
      return indisponivel;
    }
    const consultorio = listar('consultorios')
      .sort((a, b) => a.numero - b.numero)
      .find((c) => c.estaLivre(dataHora, consultas));
    if (!consultorio) {
      expirar();
      return indisponivel;
    }

    // Remarcação: a consulta original é cancelada e ligada à nova
    const horarioAnterior = new Date(consultaAtual.dataHora);
    const profissionalAnteriorId = consultaAtual.profissionalId;
    const nova = consultaAtual.remarcar(dataHora);
    consultaAtual.canceladaPor = paciente.email;
    nova.profissionalId = oferta.profissionalId;
    nova.consultorioId = consultorio.id;
    consultas.push(nova);
    salvarTodos('consultas', consultas);

    // O horário fica com o primeiro que aceitou; os demais são avisados
    oferta.status = 'Aceita';
    const outras = ofertas.filter((o) =>
      o !== oferta && o.status === 'Pendente' &&
      o.profissionalId === oferta.profissionalId && o.dataHora === oferta.dataHora
    );
    outras.forEach((o) => { o.status = 'Expirada'; });
    salvarTodos('ofertasVaga', ofertas);
    auditoria.registrar('Remarcação de consulta', `Consulta ${consultaAtual.id} → ${nova.id}`, paciente.email);

    for (const outra of outras) {
      const outroPaciente = buscarPorId('usuarios', outra.pacienteId);
      await mensagens.enviar({
        destinatario: outroPaciente,
        canal: 'email',
        assunto: 'MedClient: horário não está mais disponível',
        texto: `Olá, ${outroPaciente.nome}. O horário de ${formatarData(dataHora)}, às ${formatarHora(dataHora)}, ` +
          'não está mais disponível. Sua consulta continua como estava.',
      });
    }

    await enviarComprovante(paciente, nova, consultorio, 'remarcada');

    // O horário anterior do paciente vira uma nova vaga (RF07, efeito colateral)
    await oferecerHorarioVago({
      profissionalId: profissionalAnteriorId,
      especialidadeId: consultaAtual.especialidadeId,
      dataHora: horarioAnterior,
      excluirPacienteId: paciente.id,
    });

    return { ok: true, consulta: nova, consultorio, protocolo: protocolo(nova) };
  });
}
