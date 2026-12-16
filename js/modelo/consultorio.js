// =============================================================
// Classe Consultorio (SRS, Figura 2)
// Cada um dos cinco consultórios em que as consultas ocorrem.
// =============================================================

export class Consultorio {
  constructor({ id, numero, descricao = '', ativo = true }) {
    this.id = id ?? crypto.randomUUID();
    this.numero = numero;
    this.descricao = descricao;
    this.ativo = ativo;
  }

  // Nenhuma consulta ativa ocupa este consultório no horário? (RF04)
  estaLivre(dataHora, consultas) {
    return this.ativo && !consultas.some((consulta) =>
      consulta.consultorioId === this.id && consulta.ocupaHorario() && consulta.eNoHorario(dataHora)
    );
  }
}
