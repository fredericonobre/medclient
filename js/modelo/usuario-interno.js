// =============================================================
// Classe UsuarioInterno (SRS, Figura 2) — especialização de Usuario
// Funcionário da clínica: Recepcionista, Gestor ou Profissional de
// saúde. Recepcionista e Gestor não são subclasses: diferenciam-se
// pelo Perfil, que o Gestor pode alterar (RF08).
// =============================================================

import { Usuario } from './usuario.js';

export class UsuarioInterno extends Usuario {
  constructor(dados) {
    super(dados);
    this.matricula = dados.matricula;
    this.cargo = dados.cargo;
    this.dataAdmissao = dados.dataAdmissao; // texto ISO (AAAA-MM-DD)
  }

  alterarPerfil(novoPerfil) {
    this.perfil = novoPerfil.nome;
  }
}
