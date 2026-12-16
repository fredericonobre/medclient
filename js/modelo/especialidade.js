// =============================================================
// Classe Especialidade (SRS, Figura 2)
// Agregação "reúne": a especialidade reúne profissionais, que
// continuam existindo sem ela e podem pertencer a mais de uma.
// =============================================================

export class Especialidade {
  constructor({ id, nome, descricao = '', ativa = true, profissionalIds = [] }) {
    this.id = id ?? crypto.randomUUID();
    this.nome = nome;
    this.descricao = descricao;
    this.ativa = ativa;
    this.profissionalIds = [...profissionalIds];
  }

  // Algum profissional desta especialidade está livre no horário?
  possuiProfissionalDisponivel(dataHora, profissionais, consultas) {
    return profissionais
      .filter((profissional) => this.profissionalIds.includes(profissional.id))
      .some((profissional) => profissional.verificarDisponibilidade(dataHora, consultas));
  }

  incluirProfissional(profissional) {
    if (!this.profissionalIds.includes(profissional.id)) {
      this.profissionalIds.push(profissional.id);
    }
  }
}
