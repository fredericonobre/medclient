// =============================================================
// Classe Consulta (SRS, Figura 2)
// A consulta agendada: data e hora, status, dados do
// cancelamento e a ligação com a consulta remarcada.
//
// Associações guardadas como identificadores:
// - "agenda" (Paciente)        -> pacienteId
// - "atende" (ProfissionalSaude) -> profissionalId
// - "ocorre em" (Consultorio)  -> consultorioId
// - "pertence a" (Especialidade) -> especialidadeId
// - "é remarcada para" (Consulta, reflexiva) -> remarcadaParaId / originadaDeId
// =============================================================

import { StatusConsulta } from './status-consulta.js';
import { agora } from '../servicos/relogio.js';

export class Consulta {
  constructor(dados) {
    this.id = dados.id ?? crypto.randomUUID();
    this.dataHora = dados.dataHora; // texto ISO
    this.status = dados.status ?? StatusConsulta.AGENDADA;
    this.motivoCancelamento = dados.motivoCancelamento ?? '';
    this.canceladaPelaClinica = dados.canceladaPelaClinica ?? false;
    this.dataHoraCancelamento = dados.dataHoraCancelamento ?? null;
    this.canceladaPor = dados.canceladaPor ?? null;  // e-mail do solicitante (RF06)
    this.agendadaPor = dados.agendadaPor ?? null;    // e-mail de quem agendou
    this.pacienteId = dados.pacienteId;
    this.profissionalId = dados.profissionalId;
    this.consultorioId = dados.consultorioId;
    this.especialidadeId = dados.especialidadeId;
    this.remarcadaParaId = dados.remarcadaParaId ?? null;
    this.originadaDeId = dados.originadaDeId ?? null;
  }

  // Auxiliar: a consulta ocupa o horário na agenda? (RF04)
  ocupaHorario() {
    return this.status === StatusConsulta.AGENDADA || this.status === StatusConsulta.CONFIRMADA;
  }

  // Auxiliar: é no mesmo horário que esta data e hora?
  eNoHorario(dataHora) {
    return new Date(this.dataHora).getTime() === dataHora.getTime();
  }

  // Auxiliar: pode ser cancelada? Status "Agendada" ou "Confirmada"
  // e horário ainda não iniciado (RF06, UC02 E1)
  podeSerCancelada() {
    return this.ocupaHorario() && new Date(this.dataHora) > agora();
  }

  confirmar() {
    if (this.status === StatusConsulta.AGENDADA) {
      this.status = StatusConsulta.CONFIRMADA;
    }
  }

  registrarComparecimento(compareceu) {
    this.status = compareceu ? StatusConsulta.REALIZADA : StatusConsulta.FALTA;
  }

  // Devolve true se cancelou; false se a consulta não podia ser cancelada
  cancelar(motivo, pelaClinica) {
    if (!this.podeSerCancelada()) {
      return false;
    }
    this.status = StatusConsulta.CANCELADA;
    this.motivoCancelamento = motivo ?? '';
    this.canceladaPelaClinica = pelaClinica;
    this.dataHoraCancelamento = agora().toISOString();
    return true;
  }

  // RF07: a consulta original é cancelada e mantida no histórico;
  // a nova consulta fica ligada a ela ("é remarcada para").
  remarcar(novaDataHora) {
    const nova = new Consulta({
      dataHora: novaDataHora.toISOString(),
      pacienteId: this.pacienteId,
      profissionalId: this.profissionalId,
      especialidadeId: this.especialidadeId,
      consultorioId: this.consultorioId,
      agendadaPor: this.agendadaPor,
      originadaDeId: this.id,
    });
    this.cancelar('Remarcada pelo paciente', false);
    this.remarcadaParaId = nova.id;
    return nova;
  }
}
