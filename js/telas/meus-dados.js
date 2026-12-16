// =============================================================
// TELA "MEUS DADOS" (Paciente)
// O paciente vê apenas os próprios dados (RF08).
// =============================================================

import { usuarioLogado } from '../servicos/sessao.js';
import { clonarTemplate, criar } from '../util/dom.js';
import { formatarCpf, formatarTelefone, formatarDataHora } from '../util/formato.js';

export function telaMeusDados(container) {
  container.appendChild(clonarTemplate('tpl-meus-dados'));
  const paciente = usuarioLogado();
  const lista = container.querySelector('[data-dados]');

  const itens = [
    ['Nome', paciente.nome],
    ['CPF', formatarCpf(paciente.cpf)],
    ['Telefone', formatarTelefone(paciente.telefone)],
    ['E-mail', paciente.email],
    ['Aceite da política de privacidade', formatarDataHora(paciente.dataAceitePrivacidade)],
  ];

  itens.forEach(([termo, valor]) => {
    lista.appendChild(criar('dt', { texto: termo }));
    lista.appendChild(criar('dd', { texto: valor }));
  });
}
