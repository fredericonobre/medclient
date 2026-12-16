// =============================================================
// TELA DE PACIENTES (Recepcionista e Gestor)
// Busca por nome ou CPF (UC01 A1, UC02 A1) e acesso ao cadastro.
// =============================================================

import { listar } from '../dados/repositorio.js';
import { Paciente } from '../modelo/paciente.js';
import { temPermissao } from '../servicos/sessao.js';
import * as auditoria from '../servicos/auditoria.js';
import { clonarTemplate, criar } from '../util/dom.js';
import { formatarCpf, formatarTelefone, normalizar } from '../util/formato.js';

export function telaPacientes(container) {
  container.appendChild(clonarTemplate('tpl-pacientes'));

  // Só quem pode cadastrar vê o botão "Novo paciente"
  if (!temPermissao('paciente.cadastrar')) {
    container.querySelector('[data-novo-paciente]').parentElement.remove();
  }

  const formBusca = container.querySelector('#form-busca');
  const campoBusca = container.querySelector('#busca-paciente');

  formBusca.addEventListener('submit', (evento) => {
    evento.preventDefault();
    desenharLista(container, campoBusca.value);
  });

  desenharLista(container, '');
}

function desenharLista(container, termo) {
  const corpo = container.querySelector('[data-lista]');
  const resumo = container.querySelector('[data-resumo]');
  corpo.replaceChildren();

  const pacientes = listar('usuarios')
    .filter((usuario) => usuario instanceof Paciente)
    .filter((paciente) => correspondeBusca(paciente, termo))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

  // RNF06: todo acesso a dados de pacientes fica registrado
  auditoria.registrar('Consulta à lista de pacientes', termo ? `Busca: "${termo}"` : 'Lista completa');

  if (pacientes.length === 0) {
    const linha = document.createElement('tr');
    linha.appendChild(criar('td', {
      texto: 'Nenhum paciente encontrado.',
      classe: 'vazio',
      atributos: { colspan: '6' },
    }));
    corpo.appendChild(linha);
    resumo.textContent = '';
    return;
  }

  pacientes.forEach((paciente) => {
    const linha = document.createElement('tr');
    const celulas = [
      ['Nome', paciente.nome],
      ['CPF', formatarCpf(paciente.cpf)],
      ['Telefone', formatarTelefone(paciente.telefone)],
      ['E-mail', paciente.email],
    ];
    celulas.forEach(([rotulo, valor]) => {
      linha.appendChild(criar('td', { texto: valor, atributos: { 'data-label': rotulo } }));
    });

    const celulaSituacao = criar('td', { atributos: { 'data-label': 'Situação' } });
    celulaSituacao.appendChild(paciente.senhaHash
      ? criar('span', { texto: 'Ativo', classe: 'etiqueta' })
      : criar('span', { texto: 'Aguardando senha', classe: 'etiqueta pendente' }));
    linha.appendChild(celulaSituacao);

    // Ações: ver consultas (UC02 A1) e agendar em nome do paciente (UC01 A1)
    const celulaAcoes = criar('td', { atributos: { 'data-label': 'Ações' } });
    const acoes = criar('div', { classe: 'acoes' });
    acoes.appendChild(criar('a', {
      texto: 'Consultas',
      classe: 'btn-secundario',
      atributos: { href: `#/pacientes/consultas?id=${paciente.id}`, 'aria-label': `Consultas de ${paciente.nome}` },
    }));
    if (temPermissao('consulta.agendar')) {
      acoes.appendChild(criar('a', {
        texto: 'Agendar',
        classe: 'btn-primario',
        atributos: { href: `#/agendar?paciente=${paciente.id}`, 'aria-label': `Agendar consulta para ${paciente.nome}` },
      }));
    }
    celulaAcoes.appendChild(acoes);
    linha.appendChild(celulaAcoes);

    corpo.appendChild(linha);
  });

  resumo.textContent = `${pacientes.length} paciente(s) ${termo ? 'encontrado(s)' : 'cadastrado(s)'}.`;
}

function correspondeBusca(paciente, termo) {
  const busca = normalizar(termo);
  if (busca === '') {
    return true;
  }
  const apenasDigitos = busca.replace(/\D/g, '');
  return normalizar(paciente.nome).includes(busca) ||
    (apenasDigitos !== '' && paciente.cpf.includes(apenasDigitos));
}
