// =============================================================
// Enumeração StatusConsulta (SRS, Figura 2)
// Object.freeze impede que os valores sejam alterados.
// =============================================================

export const StatusConsulta = Object.freeze({
  AGENDADA: 'Agendada',
  CONFIRMADA: 'Confirmada',
  CANCELADA: 'Cancelada',
  REALIZADA: 'Realizada',
  FALTA: 'Falta',
});
