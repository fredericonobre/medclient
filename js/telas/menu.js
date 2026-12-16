// =============================================================
// MENU PRINCIPAL
// Mostra apenas os itens que o perfil pode usar (RF08).
// =============================================================

import { usuarioLogado, temPermissao } from '../servicos/sessao.js';
import { sair } from '../servicos/autenticacao.js';
import { criar } from '../util/dom.js';
import { definirAviso } from './aviso.js';
import { irPara } from './navegacao.js';

const ITENS = [
  { texto: 'Início', rota: '/inicio' },
  { texto: 'Agendar consulta', rota: '/agendar', permissao: 'consulta.agendar' },
  { texto: 'Minhas consultas', rota: '/minhas-consultas', permissao: 'historico.agendamentos.proprio' },
  { texto: 'Pacientes', rota: '/pacientes', permissao: 'paciente.consultar' },
  { texto: 'Meus dados', rota: '/meus-dados', permissao: 'dados.proprios' },
];

export function atualizarMenu(caminhoAtual) {
  const nav = document.getElementById('menu');
  const conteudo = criar('div', { classe: 'menu-conteudo' });
  const usuario = usuarioLogado();

  if (usuario === null) {
    conteudo.appendChild(link('Entrar', '/login', caminhoAtual));
    conteudo.appendChild(link('Criar conta', '/cadastro', caminhoAtual));
  } else {
    ITENS
      .filter((item) => !item.permissao || temPermissao(item.permissao))
      .forEach((item) => conteudo.appendChild(link(item.texto, item.rota, caminhoAtual)));

    const areaUsuario = criar('div', { classe: 'menu-usuario' });
    areaUsuario.appendChild(criar('span', { texto: `${usuario.nome} · ${usuario.perfil}` }));

    const botaoSair = criar('button', { texto: 'Sair', atributos: { type: 'button' } });
    botaoSair.addEventListener('click', () => {
      sair();
      definirAviso('Você saiu do sistema.');
      irPara('/login');
    });
    areaUsuario.appendChild(botaoSair);
    conteudo.appendChild(areaUsuario);
  }

  nav.replaceChildren(conteudo);
}

function link(texto, rota, caminhoAtual) {
  const atributos = { href: `#${rota}` };
  if (caminhoAtual === rota || (rota !== '/inicio' && caminhoAtual.startsWith(`${rota}/`))) {
    atributos['aria-current'] = 'page';
  }
  return criar('a', { texto, atributos });
}
