// =============================================================
// LOG DE AUDITORIA (RNF06)
// Registra quem fez o quê e quando. Cada registro: data e hora,
// usuário, operação e um detalhe sem dados de saúde.
// =============================================================

import { agora } from './relogio.js';
import { listar, salvarTodos } from '../dados/repositorio.js';
import { usuarioLogado } from './sessao.js';

export function registrar(operacao, detalhe = '', emailUsuario = null) {
  const usuario = emailUsuario ?? usuarioLogado()?.email ?? 'anônimo';
  const registros = listar('auditoria');
  registros.push({
    dataHora: agora().toISOString(),
    usuario,
    operacao,
    detalhe,
  });
  salvarTodos('auditoria', registros);
}
