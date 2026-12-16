// =============================================================
// TELA DE REMARCAÇÃO PARA HORÁRIO VAGO (RF07)
// Aberta pelo link da mensagem "horário disponível". O horário
// fica com o primeiro paciente que aceitar.
// =============================================================

import { buscarPorId } from '../dados/repositorio.js';
import { lerOferta, aceitarOferta } from '../servicos/cancelamento.js';
import { clonarTemplate, criar, listaDados, mostrarMensagem, comBotaoOcupado } from '../util/dom.js';
import { formatarData, formatarHora } from '../util/formato.js';

export function telaRemarcar(container, parametros) {
  container.appendChild(clonarTemplate('tpl-remarcar'));
  const areaMensagem = container.querySelector('[data-mensagem]');
  const conteudo = container.querySelector('[data-conteudo]');

  const oferta = lerOferta(parametros.get('token') ?? '');
  if (!oferta || oferta.status !== 'Pendente') {
    mostrarMensagem(areaMensagem, 'Este horário não está mais disponível.');
    return;
  }

  const consultaAtual = buscarPorId('consultas', oferta.consultaId);
  const paciente = buscarPorId('usuarios', oferta.pacienteId);
  const profissionalNovo = buscarPorId('usuarios', oferta.profissionalId);
  const profissionalAtual = buscarPorId('usuarios', consultaAtual.profissionalId);
  const novo = new Date(oferta.dataHora);
  const atual = new Date(consultaAtual.dataHora);

  conteudo.appendChild(criar('p', {
    texto: `Olá, ${paciente.nome}. Abriu um horário que permite antecipar a sua consulta.`,
  }));
  conteudo.appendChild(listaDados([
    ['Horário disponível', `${formatarData(novo)}, ${formatarHora(novo)}, com ${profissionalNovo.nome}`],
    ['Sua consulta atual', `${formatarData(atual)}, ${formatarHora(atual)}, com ${profissionalAtual.nome}`],
  ]));

  const botoes = criar('div', { classe: 'botoes' });
  const aceitar = criar('button', { texto: 'Remarcar para este horário', classe: 'btn-primario', atributos: { type: 'button' } });
  const manter = criar('button', { texto: 'Manter minha consulta', classe: 'btn-secundario', atributos: { type: 'button' } });
  botoes.append(aceitar, manter);
  conteudo.appendChild(botoes);

  manter.addEventListener('click', () => {
    conteudo.replaceChildren();
    mostrarMensagem(areaMensagem, 'Sua consulta continua como estava.', 'sucesso');
  });

  aceitar.addEventListener('click', async () => {
    const resultado = await comBotaoOcupado(aceitar, 'Remarcando...', () => aceitarOferta(oferta.token));
    conteudo.replaceChildren();
    if (!resultado.ok) {
      mostrarMensagem(areaMensagem, resultado.mensagem);
      return;
    }
    mostrarMensagem(
      areaMensagem,
      `Consulta remarcada para ${formatarData(novo)}, às ${formatarHora(novo)}, no Consultório ` +
        `${resultado.consultorio.numero}. Protocolo ${resultado.protocolo}.`,
      'sucesso'
    );
  });
}
