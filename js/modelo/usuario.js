// =============================================================
// Classe abstrata Usuario (SRS, Figura 2)
// Reúne os dados comuns a todos que acessam o sistema e o controle
// de bloqueio por tentativas inválidas (RF02, RNF05).
// =============================================================

import { agora } from '../servicos/relogio.js';
import { gerarHash, verificarSenha } from '../servicos/seguranca.js';

export const LIMITE_TENTATIVAS = 5;
export const MINUTOS_BLOQUEIO = 15;

export class Usuario {
  constructor(dados) {
    // Usuario é abstrata: só pode ser criada por meio de uma subclasse
    if (new.target === Usuario) {
      throw new Error('Usuario é uma classe abstrata.');
    }

    this.id = dados.id ?? crypto.randomUUID();
    this.tipo = new.target.name; // nome da subclasse, usado ao ler do localStorage
    this.nome = dados.nome;
    this.email = dados.email;
    this.senhaHash = dados.senhaHash ?? null;
    this.ativo = dados.ativo ?? true;
    this.tentativasInvalidas = dados.tentativasInvalidas ?? 0;
    this.bloqueadoAte = dados.bloqueadoAte ?? null; // data e hora em texto ISO

    // Associação "possui" com Perfil: guarda o nome do perfil
    this.perfil = dados.perfil;
  }

  bloquearAcesso(minutos) {
    const fim = new Date(agora().getTime() + minutos * 60 * 1000);
    this.bloqueadoAte = fim.toISOString();
  }

  // Método auxiliar (não está no diagrama): o bloqueio ainda vale?
  estaBloqueado() {
    return this.bloqueadoAte !== null && new Date(this.bloqueadoAte) > agora();
  }

  // Confere e-mail e senha. Após 5 falhas seguidas, bloqueia a conta
  // por 15 minutos (RNF05). Um acerto zera a contagem.
  async autenticar(email, senha) {
    if (!this.ativo || this.estaBloqueado() || this.senhaHash === null) {
      return false;
    }
    if (email.trim().toLowerCase() !== this.email) {
      return false;
    }

    const senhaCorreta = await verificarSenha(senha, this.senhaHash);

    if (senhaCorreta) {
      this.tentativasInvalidas = 0;
      this.bloqueadoAte = null;
      return true;
    }

    this.tentativasInvalidas++;
    if (this.tentativasInvalidas >= LIMITE_TENTATIVAS) {
      this.bloquearAcesso(MINUTOS_BLOQUEIO);
      this.tentativasInvalidas = 0;
    }
    return false;
  }

  async alterarSenha(senhaAtual, novaSenha) {
    if (this.senhaHash !== null && !(await verificarSenha(senhaAtual, this.senhaHash))) {
      return false;
    }
    this.senhaHash = await gerarHash(novaSenha);
    return true;
  }
}
