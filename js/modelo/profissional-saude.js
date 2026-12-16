// =============================================================
// Classe ProfissionalSaude (SRS, Figura 2)
// Especialização de UsuarioInterno: médico ou enfermeiro, com o
// registro no conselho e os horários de atendimento.
// =============================================================

import { UsuarioInterno } from './usuario-interno.js';
import { HorarioAtendimento, paraMinutos } from './horario-atendimento.js';

// Funcionamento da clínica (SRS, seção 2.4)
export const DIAS_FUNCIONAMENTO = [1, 2, 3, 4, 5]; // segunda a sexta
export const ABERTURA = '07:00';
export const FECHAMENTO = '19:00';

export class ProfissionalSaude extends UsuarioInterno {
  constructor(dados) {
    super({ ...dados, perfil: dados.perfil ?? 'Profissional de saúde' });
    this.conselho = dados.conselho;             // CRM ou COREN
    this.numeroRegistro = dados.numeroRegistro;
    this.ufRegistro = dados.ufRegistro;

    // Composição "define": os horários só existem dentro do profissional
    this.horarios = (dados.horarios ?? []).map((h) => new HorarioAtendimento(h));
  }

  // O profissional atende neste horário e ainda não tem consulta nele?
  verificarDisponibilidade(dataHora, consultas) {
    const atendeNoHorario = this.horarios.some((horario) => horario.contem(dataHora));
    const ocupado = consultas.some((consulta) =>
      consulta.profissionalId === this.id && consulta.ocupaHorario() && consulta.eNoHorario(dataHora)
    );
    return atendeNoHorario && !ocupado;
  }

  adicionarHorario(diaSemana, inicio, fim) {
    const dentroDoFuncionamento =
      DIAS_FUNCIONAMENTO.includes(diaSemana) &&
      paraMinutos(inicio) >= paraMinutos(ABERTURA) &&
      paraMinutos(fim) <= paraMinutos(FECHAMENTO) &&
      paraMinutos(inicio) < paraMinutos(fim);

    if (!dentroDoFuncionamento) {
      throw new Error('Horário fora do funcionamento da clínica.');
    }
    this.horarios.push(new HorarioAtendimento({ diaSemana, horaInicio: inicio, horaFim: fim }));
  }
}
