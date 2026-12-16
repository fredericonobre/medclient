// =============================================================
// Classe Perfil (SRS, Figura 2)
// Guarda o perfil de acesso e as permissões que definem o que
// cada usuário pode fazer (RF08).
// =============================================================

export class Perfil {
  constructor({ nome, descricao = '', permissoes = [] }) {
    this.nome = nome;
    this.descricao = descricao;
    this.permissoes = [...permissoes];
  }

  possuiPermissao(operacao) {
    return this.permissoes.includes(operacao);
  }

  concederPermissao(operacao) {
    if (!this.possuiPermissao(operacao)) {
      this.permissoes.push(operacao);
    }
  }
}
