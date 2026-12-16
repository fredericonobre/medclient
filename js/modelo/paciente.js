// =============================================================
// Classe Paciente (SRS, Figura 2) — especialização de Usuario
// Guarda os dados cadastrais e o aceite da política de
// privacidade (RF01, LGPD).
// =============================================================

import { Usuario } from './usuario.js';
import { agora } from '../servicos/relogio.js';

export class Paciente extends Usuario {
  constructor(dados) {
    super({ ...dados, perfil: 'Paciente' });
    this.cpf = dados.cpf;
    this.telefone = dados.telefone;
    this.dataAceitePrivacidade = dados.dataAceitePrivacidade ?? null;
  }

  aceitarPoliticaPrivacidade() {
    this.dataAceitePrivacidade = agora().toISOString();
  }

  // O paciente já tem consulta ativa neste horário? (RF04, UC01 E3)
  // As classes do modelo não acessam o armazenamento: a lista de
  // consultas é recebida como parâmetro.
  possuiConsultaNoHorario(dataHora, consultas) {
    return consultas.some((consulta) =>
      consulta.pacienteId === this.id && consulta.ocupaHorario() && consulta.eNoHorario(dataHora)
    );
  }
}
