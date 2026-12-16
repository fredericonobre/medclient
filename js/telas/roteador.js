// =============================================================
// ROTEADOR
// Decide qual tela desenhar conforme o endereço (#/login,
// #/pacientes...) e aplica as regras de acesso:
// - sessão expirada por inatividade (RNF05)
// - tela que exige login (RF02)
// - tela que exige permissão do perfil (RF08)
// =============================================================

import * as sessao from '../servicos/sessao.js';
import * as auditoria from '../servicos/auditoria.js';
import { clonarTemplate } from '../util/dom.js';
import { definirAviso, exibirAvisoPendente, haAvisoPendente } from './aviso.js';
import { atualizarMenu } from './menu.js';
import { irPara } from './navegacao.js';
import { telaLogin } from './login.js';
import { telaAutocadastro, telaCadastroPelaRecepcao } from './cadastro-paciente.js';
import { telaInicio } from './inicio.js';
import { telaPacientes } from './pacientes.js';
import { telaMeusDados } from './meus-dados.js';
import { telaDefinirSenha } from './definir-senha.js';
import { telaCaixaMensagens } from './caixa-mensagens.js';
import { telaAgendar } from './agendar.js';
import { telaMinhasConsultas, telaConsultasPaciente } from './consultas.js';
import { telaCancelar } from './cancelar.js';
import { telaRemarcar } from './remarcar.js';

// publica: abre sem login; apenasVisitante: só para quem não entrou
const ROTAS = {
  '/login': { tela: telaLogin, publica: true, apenasVisitante: true, titulo: 'Entrar' },
  '/cadastro': { tela: telaAutocadastro, publica: true, apenasVisitante: true, titulo: 'Criar conta' },
  '/definir-senha': { tela: telaDefinirSenha, publica: true, titulo: 'Definir senha' },
  '/mensagens': { tela: telaCaixaMensagens, publica: true, titulo: 'Mensagens enviadas' },
  '/inicio': { tela: telaInicio, titulo: 'Início' },
  '/pacientes': { tela: telaPacientes, permissao: 'paciente.consultar', titulo: 'Pacientes' },
  '/pacientes/novo': { tela: telaCadastroPelaRecepcao, permissao: 'paciente.cadastrar', titulo: 'Novo paciente' },
  '/meus-dados': { tela: telaMeusDados, permissao: 'dados.proprios', titulo: 'Meus dados' },
  '/agendar': { tela: telaAgendar, permissao: 'consulta.agendar', titulo: 'Agendar consulta' },
  '/minhas-consultas': { tela: telaMinhasConsultas, permissao: 'historico.agendamentos.proprio', titulo: 'Minhas consultas' },
  '/pacientes/consultas': { tela: telaConsultasPaciente, permissao: 'paciente.consultar', titulo: 'Consultas do paciente' },
  '/cancelar': { tela: telaCancelar, permissao: 'consulta.cancelar', titulo: 'Cancelar consulta' },
  '/remarcar': { tela: telaRemarcar, publica: true, titulo: 'Horário disponível' },
};

export function iniciarRoteador() {
  window.addEventListener('hashchange', navegar);
  navegar();
}

// Encerra a sessão expirada antes de qualquer tela ser desenhada
export function verificarSessao() {
  if (sessao.expirou()) {
    auditoria.registrar('Sessão encerrada por inatividade');
    sessao.encerrar();
    // UC01 E6: no meio de um agendamento, as escolhas ficam guardadas
    const texto = lerEndereco().caminho === '/agendar'
      ? 'Sua sessão expirou. Entre novamente para continuar o agendamento.'
      : 'Sua sessão expirou. Entre novamente.';
    definirAviso(texto, 'alerta');
    return true;
  }
  return false;
}

export function navegar() {
  verificarSessao();

  const { caminho, parametros } = lerEndereco();
  const rota = ROTAS[caminho];
  const usuario = sessao.usuarioLogado();

  if (!rota) {
    irPara(usuario ? '/inicio' : '/login');
    return;
  }
  if (!rota.publica && usuario === null) {
    if (!haAvisoPendente()) {
      definirAviso('Faça login para continuar.', 'alerta');
    }
    irPara('/login');
    return;
  }
  if (rota.apenasVisitante && usuario !== null) {
    irPara('/inicio');
    return;
  }

  const app = document.getElementById('app');
  app.replaceChildren();

  if (rota.permissao && !sessao.temPermissao(rota.permissao)) {
    auditoria.registrar('Acesso negado', `Tela ${caminho}`);
    app.appendChild(clonarTemplate('tpl-sem-permissao'));
  } else {
    rota.tela(app, parametros);
  }

  document.title = `${rota.titulo} — MedClient`;
  atualizarMenu(caminho);
  exibirAvisoPendente();
  app.focus(); // leitores de tela anunciam a nova tela
}

function lerEndereco() {
  const fragmento = location.hash.slice(1) || '/login';
  const [caminho, consulta = ''] = fragmento.split('?');
  return { caminho, parametros: new URLSearchParams(consulta) };
}
