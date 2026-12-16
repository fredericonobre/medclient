// =============================================================
// SESSÃO (RF02, RNF05) E AUTORIZAÇÃO (RF08)
// A sessão fica no sessionStorage: some ao fechar a aba.
// Expira após 15 minutos sem atividade, medidos pelo relógio do
// sistema (o simulado, no modo demonstração).
// =============================================================

import { agora } from './relogio.js';
import { listar, buscarPorId } from '../dados/repositorio.js';

const CHAVE = 'medclient.sessao';
export const MINUTOS_INATIVIDADE = 15;

function ler() {
  try {
    return JSON.parse(sessionStorage.getItem(CHAVE));
  } catch {
    return null;
  }
}

function gravar(sessao) {
  sessionStorage.setItem(CHAVE, JSON.stringify(sessao));
}

export function iniciar(usuario) {
  gravar({ usuarioId: usuario.id, ultimaAtividade: agora().getTime() });
}

export function encerrar() {
  sessionStorage.removeItem(CHAVE);
}

export function usuarioLogado() {
  const sessao = ler();
  return sessao ? buscarPorId('usuarios', sessao.usuarioId) : null;
}

export function expirou() {
  const sessao = ler();
  if (sessao === null) {
    return false;
  }
  const inativoMs = agora().getTime() - sessao.ultimaAtividade;
  return inativoMs > MINUTOS_INATIVIDADE * 60 * 1000;
}

// Renova o prazo a cada clique ou tecla. Uma sessão já expirada
// não é renovada: o primeiro clique depois do prazo não a "ressuscita".
export function registrarAtividade() {
  const sessao = ler();
  if (sessao === null || expirou()) {
    return false;
  }
  sessao.ultimaAtividade = agora().getTime();
  gravar(sessao);
  return true;
}

export function perfilDoUsuario(usuario) {
  return listar('perfis').find((perfil) => perfil.nome === usuario.perfil) ?? null;
}

// O usuário logado pode executar esta operação? (RF08)
export function temPermissao(operacao) {
  const usuario = usuarioLogado();
  if (usuario === null) {
    return false;
  }
  return perfilDoUsuario(usuario)?.possuiPermissao(operacao) ?? false;
}
