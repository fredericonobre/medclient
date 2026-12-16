// =============================================================
// TELA INICIAL
// Mostra as funções do perfil do usuário (RF08). As que ainda não
// foram implementadas aparecem como "Em desenvolvimento".
// =============================================================

import { usuarioLogado, temPermissao } from '../servicos/sessao.js';
import { clonarTemplate, criar } from '../util/dom.js';

const FUNCOES = [
  { titulo: 'Pacientes', descricao: 'Cadastrar e buscar pacientes', permissao: 'paciente.consultar', rota: '/pacientes' },
  { titulo: 'Meus dados', descricao: 'Ver seus dados cadastrais', permissao: 'dados.proprios', rota: '/meus-dados' },
  { titulo: 'Agendar consulta', descricao: 'Escolher especialidade, data e horário', permissao: 'consulta.agendar', rota: '/agendar' },
  { titulo: 'Minhas consultas', descricao: 'Ver e cancelar suas consultas', permissao: 'historico.agendamentos.proprio', rota: '/minhas-consultas' },
  { titulo: 'Agenda', descricao: 'Agenda do dia e da semana', permissao: 'agenda.consultar' },
  { titulo: 'Minha agenda', descricao: 'Seus atendimentos do dia e da semana', permissao: 'agenda.propria' },
  { titulo: 'Histórico do paciente', descricao: 'Consultas anteriores do paciente', permissao: 'historico.paciente' },
  { titulo: 'Relatório de ocupação', descricao: 'Ocupação dos consultórios por período', permissao: 'relatorio.ocupacao' },
  { titulo: 'Usuários e permissões', descricao: 'Cadastrar funcionários e alterar perfis', permissao: 'usuario.gerenciar' },
  { titulo: 'Log de auditoria', descricao: 'Acessos e alterações registrados', permissao: 'auditoria.consultar' },
];

export function telaInicio(container) {
  container.appendChild(clonarTemplate('tpl-inicio'));
  const usuario = usuarioLogado();

  container.querySelector('[data-saudacao]').textContent = `Olá, ${usuario.nome.split(' ')[0]}!`;
  container.querySelector('[data-perfil]').textContent = `Você entrou como ${usuario.perfil}.`;

  const area = container.querySelector('[data-funcoes]');

  FUNCOES
    .filter((funcao) => temPermissao(funcao.permissao))
    .forEach((funcao) => {
      const cartao = funcao.rota
        ? criar('a', { classe: 'cartao', atributos: { href: `#${funcao.rota}` } })
        : criar('div', { classe: 'cartao indisponivel' });

      cartao.appendChild(criar('strong', { texto: funcao.titulo }));
      cartao.appendChild(criar('span', { texto: funcao.rota ? funcao.descricao : 'Em desenvolvimento' }));
      area.appendChild(cartao);
    });
}
