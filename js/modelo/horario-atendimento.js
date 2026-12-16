// =============================================================
// Classe HorarioAtendimento (SRS, Figura 2)
// Dia e faixa de horário em que um profissional atende, e a
// duração de cada consulta. É parte do ProfissionalSaude
// (composição "define").
//
// diaSemana segue o padrão do JavaScript: 0 = domingo,
// 1 = segunda-feira ... 6 = sábado.
// =============================================================

export class HorarioAtendimento {
  constructor({ diaSemana, horaInicio, horaFim, duracaoConsultaMin = 30 }) {
    this.diaSemana = diaSemana;
    this.horaInicio = horaInicio; // "HH:MM"
    this.horaFim = horaFim;       // "HH:MM"
    this.duracaoConsultaMin = duracaoConsultaMin;
  }

  // A data e hora informada é o início de uma consulta dentro desta
  // faixa? (mesmo dia da semana, dentro do intervalo e alinhada à
  // duração: 07:00, 07:30, 08:00...)
  contem(dataHora) {
    if (dataHora.getDay() !== this.diaSemana) {
      return false;
    }
    const minutos = dataHora.getHours() * 60 + dataHora.getMinutes();
    const inicio = paraMinutos(this.horaInicio);
    const fim = paraMinutos(this.horaFim);

    return (
      minutos >= inicio &&
      minutos + this.duracaoConsultaMin <= fim &&
      (minutos - inicio) % this.duracaoConsultaMin === 0
    );
  }
}

export function paraMinutos(horaTexto) {
  const [horas, minutos] = horaTexto.split(':').map(Number);
  return horas * 60 + minutos;
}
