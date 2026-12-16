// =============================================================
// AVISOS ENTRE TELAS
// Uma mensagem guardada agora e exibida na próxima tela
// (ex.: "Cadastro realizado com sucesso" na tela de login).
// =============================================================

import { mostrarMensagem } from '../util/dom.js';

const CHAVE = 'medclient.aviso';

export function definirAviso(texto, tipo = 'sucesso') {
  sessionStorage.setItem(CHAVE, JSON.stringify({ texto, tipo }));
}

export function haAvisoPendente() {
  return sessionStorage.getItem(CHAVE) !== null;
}

// Mostra o aviso pendente (se houver) e o apaga
export function exibirAvisoPendente() {
  const area = document.getElementById('aviso');
  area.replaceChildren();

  const guardado = sessionStorage.getItem(CHAVE);
  if (!guardado) {
    return;
  }
  sessionStorage.removeItem(CHAVE);

  const { texto, tipo } = JSON.parse(guardado);
  const paragrafo = document.createElement('p');
  mostrarMensagem(paragrafo, texto, tipo);
  area.appendChild(paragrafo);
}
