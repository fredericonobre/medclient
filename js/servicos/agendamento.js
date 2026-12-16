// =============================================================
// AGENDAMENTO DE CONSULTAS (RF03, RF04, UC01)
// =============================================================

import { listar, salvarTodos, buscarPorId } from '../dados/repositorio.js';
import { Consulta } from '../modelo/consulta.js';
import { Paciente } from '../modelo/paciente.js';
import { ProfissionalSaude } from '../modelo/profissional-saude.js';
import { agora } from './relogio.js';
import { usuarioLogado } from './sessao.js';
import * as auditoria from './auditoria.js';
import * as mensagens from './mensagens.js';
import { formatarData, formatarHora } from '../util/formato.js';

export const DIAS_PESQUISADOS = 60; // até quantos dias à frente os horários são exibidos

// ---------- Consultas e cadastros ----------

export function profissionais() {
  return listar('usuarios').filter((u) => u instanceof ProfissionalSaude);
}

export function profissionaisDaEspecialidade(especialidade) {
  return profissionais()
    .filter((p) => especialidade.profissionalIds.includes(p.id))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export function consultorioPorId(id) {
  return buscarPorId('consultorios', id);
}

// ---------- RF04: execução exclusiva ----------
// A Web Locks API do navegador garante que só uma operação de agenda
// rode por vez, mesmo com o sistema aberto em várias abas. Assim, duas
// solicitações para o mesmo horário nunca são gravadas juntas.
export function comBloqueioExclusivo(operacao) {
  if (navigator.locks) {
    return navigator.locks.request('medclient-agenda', operacao);
  }
  return operacao();
}

// ---------- Horários livres (UC01, passo 4) ----------

// Lista os horários livres dos profissionais informados, a partir de
// agora. Um horário só aparece se o profissional estiver livre e houver
// ao menos um consultório livre (UC01 E4: "retira o horário da lista").
// Com vários profissionais, cada horário aparece uma vez, atribuído ao
// primeiro profissional livre em ordem alfabética.
export function horariosLivres(listaProfissionais, dias = DIAS_PESQUISADOS) {
  const consultas = listar('consultas');
  const consultorios = listar('consultorios');
  const inicio = agora();
  const porHorario = new Map();

  for (let d = 0; d <= dias; d++) {
    const dia = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + d);

    listaProfissionais.forEach((profissional) => {
      profissional.horarios
        .filter((horario) => horario.diaSemana === dia.getDay())
        .forEach((horario) => {
          const [hIni, mIni] = horario.horaInicio.split(':').map(Number);
          const [hFim, mFim] = horario.horaFim.split(':').map(Number);
          const fim = hFim * 60 + mFim;

          for (let m = hIni * 60 + mIni; m + horario.duracaoConsultaMin <= fim; m += horario.duracaoConsultaMin) {
            const dataHora = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), Math.floor(m / 60), m % 60);
            const chave = dataHora.getTime();

            if (dataHora <= inicio || porHorario.has(chave)) continue;
            if (!profissional.verificarDisponibilidade(dataHora, consultas)) continue;
            if (!consultorios.some((consultorio) => consultorio.estaLivre(dataHora, consultas))) continue;

            porHorario.set(chave, { dataHora, profissional });
          }
        });
    });
  }

  return [...porHorario.values()].sort((a, b) => a.dataHora - b.dataHora);
}

// Agrupa os horários por dia: [{ dia: Date, horarios: [...] }]
export function agruparPorDia(horarios) {
  const dias = new Map();
  horarios.forEach((horario) => {
    const chave = horario.dataHora.toDateString();
    if (!dias.has(chave)) {
      dias.set(chave, { dia: horario.dataHora, horarios: [] });
    }
    dias.get(chave).horarios.push(horario);
  });
  return [...dias.values()];
}

// ---------- Agendar (UC01, passos 8 a 11) ----------

export async function agendar({ pacienteId, profissionalId, especialidadeId, dataHora }) {
  return comBloqueioExclusivo(async () => {
    const usuario = usuarioLogado();
    const pelaRecepcao = !(usuario instanceof Paciente);
    const consultas = listar('consultas');
    const paciente = buscarPorId('usuarios', pacienteId);
    const profissional = buscarPorId('usuarios', profissionalId);
    const momento = new Date(dataHora);

    // Passo 8: o horário continua livre? (E2)
    if (momento <= agora() || !profissional.verificarDisponibilidade(momento, consultas)) {
      return { ok: false, codigo: 'E2', mensagem: 'Este horário acabou de ser ocupado. Escolha outro horário.' };
    }
    // Passo 8: o paciente já tem consulta neste horário? (E3)
    if (paciente.possuiConsultaNoHorario(momento, consultas)) {
      return {
        ok: false,
        codigo: 'E3',
        mensagem: pelaRecepcao
          ? 'O paciente já possui uma consulta neste horário.'
          : 'Você já possui uma consulta neste horário.',
      };
    }
    // Passo 9: aloca o primeiro consultório livre (E4)
    const consultorio = listar('consultorios')
      .sort((a, b) => a.numero - b.numero)
      .find((c) => c.estaLivre(momento, consultas));
    if (!consultorio) {
      return { ok: false, codigo: 'E4', mensagem: 'Não há consultório disponível neste horário. Escolha outro horário.' };
    }

    // Passo 10: registra a consulta (E7: a gravação pode falhar)
    const consulta = new Consulta({
      dataHora: momento.toISOString(),
      pacienteId,
      profissionalId,
      especialidadeId,
      consultorioId: consultorio.id,
      agendadaPor: usuario.email,
    });
    consultas.push(consulta);
    salvarTodos('consultas', consultas);
    auditoria.registrar('Agendamento de consulta', `Consulta ${consulta.id}`);

    // Passo 11: comprovante (E5). Os lembretes (RF05) entram na etapa 4.
    const comprovanteEnviado = await enviarComprovante(paciente, consulta, consultorio);

    return { ok: true, consulta, consultorio, comprovanteEnviado };
  });
}

// A mensagem não traz informação de saúde (nem especialidade, nem
// profissional): apenas data, horário e consultório (SRS, seção 2.3)
export function enviarComprovante(paciente, consulta, consultorio, titulo = 'agendada') {
  const momento = new Date(consulta.dataHora);
  return mensagens.enviar({
    destinatario: paciente,
    canal: 'email',
    assunto: `MedClient: consulta ${titulo}`,
    texto: `Olá, ${paciente.nome}. Sua consulta foi ${titulo} para ${formatarData(momento)}, às ` +
      `${formatarHora(momento)}, no Consultório ${consultorio.numero}. ` +
      `Protocolo ${protocolo(consulta)}. Os detalhes estão em "Minhas consultas".`,
    link: '#/minhas-consultas',
    rotuloLink: 'Ver minhas consultas',
  });
}

// Identificador curto para mostrar ao paciente
export function protocolo(consulta) {
  return consulta.id.slice(0, 8).toUpperCase();
}

// ---------- Rascunho do agendamento (RNF09, UC01 A3 e E6) ----------
// As escolhas ficam guardadas por até 30 minutos. Se o agendamento for
// interrompido (sessão expirada, aba fechada), o usuário pode
// "continuar de onde parou".

const MINUTOS_RASCUNHO = 30;
const chaveRascunho = (usuarioId) => `medclient.rascunho.${usuarioId}`;

export function salvarRascunho(usuarioId, estado) {
  localStorage.setItem(chaveRascunho(usuarioId), JSON.stringify({
    ...estado,
    atualizadoEm: agora().getTime(),
  }));
}

export function lerRascunho(usuarioId) {
  try {
    const rascunho = JSON.parse(localStorage.getItem(chaveRascunho(usuarioId)));
    if (!rascunho) return null;
    const idadeMin = (agora().getTime() - rascunho.atualizadoEm) / 60000;
    return idadeMin <= MINUTOS_RASCUNHO ? rascunho : null;
  } catch {
    return null;
  }
}

export function descartarRascunho(usuarioId) {
  localStorage.removeItem(chaveRascunho(usuarioId));
}
