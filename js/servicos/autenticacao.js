// =============================================================
// AUTENTICAÇÃO (RF02, UC06) E DEFINIÇÃO DE SENHA (RF01)
// =============================================================

import { listar, salvar, salvarTodos } from '../dados/repositorio.js';
import { agora } from './relogio.js';
import * as sessao from './sessao.js';
import * as auditoria from './auditoria.js';
import { gerarHash, senhaAtendePadrao, MENSAGEM_PADRAO_SENHA } from './seguranca.js';
import { MINUTOS_BLOQUEIO, LIMITE_TENTATIVAS } from '../modelo/usuario.js';

const MENSAGEM_CREDENCIAIS = 'E-mail ou senha inválidos.';

export async function entrar(email, senha) {
  const emailNormalizado = email.trim().toLowerCase();
  const usuario = listar('usuarios').find((u) => u.email === emailNormalizado);

  // A mesma mensagem para e-mail inexistente e senha errada evita
  // revelar quais e-mails estão cadastrados
  if (!usuario) {
    auditoria.registrar('Login recusado', 'E-mail não cadastrado', emailNormalizado);
    return { ok: false, mensagem: MENSAGEM_CREDENCIAIS };
  }
  if (!usuario.ativo) {
    auditoria.registrar('Login recusado', 'Conta inativa', emailNormalizado);
    return { ok: false, mensagem: 'Conta inativa. Procure a recepção da clínica.' };
  }
  if (usuario.estaBloqueado()) {
    auditoria.registrar('Login recusado', 'Conta bloqueada', emailNormalizado);
    return { ok: false, mensagem: mensagemBloqueio(usuario) };
  }
  if (usuario.senhaHash === null) {
    return {
      ok: false,
      mensagem: 'Sua senha ainda não foi definida. Use o link enviado ao seu e-mail.',
    };
  }

  const autenticado = await usuario.autenticar(emailNormalizado, senha);
  salvar('usuarios', usuario); // grava tentativas e bloqueio

  if (!autenticado) {
    if (usuario.estaBloqueado()) {
      auditoria.registrar('Conta bloqueada', `${LIMITE_TENTATIVAS} tentativas inválidas`, emailNormalizado);
      return { ok: false, mensagem: mensagemBloqueio(usuario) };
    }
    auditoria.registrar('Login recusado', 'Senha inválida', emailNormalizado);
    return { ok: false, mensagem: MENSAGEM_CREDENCIAIS };
  }

  sessao.iniciar(usuario);
  auditoria.registrar('Login', `Perfil ${usuario.perfil}`, emailNormalizado);
  return { ok: true, usuario };
}

export function sair() {
  auditoria.registrar('Logout');
  sessao.encerrar();
}

function mensagemBloqueio(usuario) {
  const ate = new Date(usuario.bloqueadoAte).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `Conta bloqueada por ${MINUTOS_BLOQUEIO} minutos após ${LIMITE_TENTATIVAS} tentativas inválidas. Tente novamente após as ${ate}.`;
}

// ---------- Link de definição de senha (cadastro pela recepção) ----------

export function criarTokenSenha(usuario) {
  const token = crypto.randomUUID();
  const tokens = listar('tokensSenha');
  tokens.push({ token, usuarioId: usuario.id, criadoEm: agora().toISOString(), usado: false });
  salvarTodos('tokensSenha', tokens);
  return token;
}

// Devolve o usuário dono do token, ou null se o link não vale mais
export function validarTokenSenha(token) {
  const registro = listar('tokensSenha').find((t) => t.token === token && !t.usado);
  if (!registro) {
    return null;
  }
  return listar('usuarios').find((u) => u.id === registro.usuarioId) ?? null;
}

export async function definirSenha(token, novaSenha) {
  const usuario = validarTokenSenha(token);
  if (usuario === null) {
    return { ok: false, mensagem: 'Este link não é mais válido.' };
  }
  if (!senhaAtendePadrao(novaSenha)) {
    return { ok: false, mensagem: MENSAGEM_PADRAO_SENHA };
  }

  usuario.senhaHash = await gerarHash(novaSenha);
  salvar('usuarios', usuario);

  // Link de uso único
  const tokens = listar('tokensSenha').map((t) => (t.token === token ? { ...t, usado: true } : t));
  salvarTodos('tokensSenha', tokens);

  auditoria.registrar('Definição de senha', 'Primeiro acesso', usuario.email);
  return { ok: true };
}
