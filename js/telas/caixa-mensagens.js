// =============================================================
// TELA "MENSAGENS ENVIADAS (SIMULAÇÃO)"
// Mostra a caixa de saída do Serviço de Mensagens simulado.
// =============================================================

import { listar } from '../dados/repositorio.js';
import { clonarTemplate, criar } from '../util/dom.js';
import { formatarDataHora } from '../util/formato.js';

export function telaCaixaMensagens(container) {
  container.appendChild(clonarTemplate('tpl-mensagens'));
  const lista = container.querySelector('[data-lista]');

  // Mais recentes primeiro
  const mensagens = listar('mensagens').sort((a, b) => b.dataHora.localeCompare(a.dataHora));

  if (mensagens.length === 0) {
    lista.appendChild(criar('p', { texto: 'Nenhuma mensagem enviada ainda.', classe: 'vazio' }));
    return;
  }

  mensagens.forEach((mensagem) => lista.appendChild(criarCartao(mensagem)));
}

function criarCartao(mensagem) {
  const falhou = mensagem.status !== 'Entregue';
  const cartao = criar('article', { classe: falhou ? 'cartao-mensagem falhou' : 'cartao-mensagem' });

  const cabecalho = document.createElement('header');
  cabecalho.appendChild(criar('span', {
    texto: mensagem.canal === 'email' ? 'E-mail' : 'SMS',
    classe: 'etiqueta',
  }));
  cabecalho.appendChild(criar('span', {
    texto: `Para: ${mensagem.destinatario.nome} <${mensagem.destinatario.contato}>`,
  }));
  cabecalho.appendChild(criar('span', { texto: formatarDataHora(mensagem.dataHora) }));
  cabecalho.appendChild(criar('span', {
    texto: falhou ? `${mensagem.status} (${mensagem.tentativas} tentativas)` : mensagem.status,
    classe: falhou ? 'etiqueta falha' : 'etiqueta',
  }));
  cartao.appendChild(cabecalho);

  cartao.appendChild(criar('h3', { texto: mensagem.assunto }));
  cartao.appendChild(criar('p', { texto: mensagem.texto }));

  // Mensagem que não foi entregue não chega ao paciente: sem link
  if (mensagem.link && !falhou) {
    cartao.appendChild(criar('a', {
      texto: mensagem.rotuloLink ?? 'Abrir link',
      classe: 'btn-primario',
      atributos: { href: mensagem.link },
    }));
  }

  return cartao;
}
