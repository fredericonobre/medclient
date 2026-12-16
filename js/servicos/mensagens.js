// =============================================================
// SERVIÇO DE MENSAGENS — SIMULADO (ator externo do SRS)
// Num sistema real, esta função chamaria um provedor de e-mail ou
// SMS pela internet. Aqui, ela grava a mensagem numa "caixa de
// saída" no localStorage, que pode ser vista na tela
// "Mensagens enviadas (simulação)".
//
// Restrições do SRS (seção 2.3): o serviço recebe apenas o nome e
// o contato do destinatário, nunca informações de saúde.
// =============================================================

import { agora } from './relogio.js';
import { listar, salvarTodos, lerConfiguracao } from '../dados/repositorio.js';

export const MAX_REENVIOS = 3; // UC01 E5, UC02 E4: "tenta reenviar até 3 vezes"

// Envia (simula) uma mensagem. Devolve true se foi entregue.
export async function enviar({ destinatario, canal = 'email', assunto, texto, link = null, rotuloLink = null }) {
  // No modo demonstração, é possível forçar a falha do provedor
  const falhaSimulada = lerConfiguracao().simularFalhaMensagens === true;

  let tentativas = 0;
  let entregue = false;
  do {
    tentativas++;
    entregue = !falhaSimulada;
  } while (!entregue && tentativas <= MAX_REENVIOS);

  const mensagem = {
    id: crypto.randomUUID(),
    dataHora: agora().toISOString(),
    canal,
    destinatario: {
      nome: destinatario.nome,
      contato: canal === 'email' ? destinatario.email : destinatario.telefone,
    },
    assunto,
    texto,
    link,
    rotuloLink,
    status: entregue ? 'Entregue' : 'Falha no envio',
    tentativas,
  };

  const caixa = listar('mensagens');
  caixa.push(mensagem);
  salvarTodos('mensagens', caixa);

  return entregue;
}
