// =============================================================
// CADASTRO DE PACIENTES (RF01, UC05)
// Pelo próprio paciente (com senha) ou pela Recepcionista (sem
// senha: o paciente recebe um link para defini-la).
// =============================================================

import { listar, salvar } from '../dados/repositorio.js';
import { Paciente } from '../modelo/paciente.js';
import * as auditoria from './auditoria.js';
import * as mensagens from './mensagens.js';
import { gerarHash, senhaAtendePadrao, MENSAGEM_PADRAO_SENHA } from './seguranca.js';
import { criarTokenSenha } from './autenticacao.js';

export async function cadastrarPaciente(dados, { pelaRecepcao }) {
  const email = dados.email.trim().toLowerCase();
  const cpf = dados.cpf.trim();

  // UC05 E3
  if (!dados.aceitouPolitica) {
    return erro('aceite', 'É necessário aceitar a política de privacidade para concluir o cadastro.');
  }
  // UC05 E2
  if (!pelaRecepcao && !senhaAtendePadrao(dados.senha)) {
    return erro('senha', MENSAGEM_PADRAO_SENHA);
  }

  const usuarios = listar('usuarios');

  // UC05 E4
  if (usuarios.some((u) => u instanceof Paciente && u.cpf === cpf)) {
    return erro('cpf', 'Este CPF já possui cadastro. Faça login ou procure a recepção da clínica.');
  }
  // O login é por e-mail (RF02), então o e-mail não pode se repetir
  if (usuarios.some((u) => u.email === email)) {
    return erro('email', 'Este e-mail já está em uso por outro cadastro.');
  }

  const paciente = new Paciente({
    nome: dados.nome.trim(),
    cpf,
    telefone: dados.telefone.trim(),
    email,
  });
  paciente.aceitarPoliticaPrivacidade();

  if (!pelaRecepcao) {
    paciente.senhaHash = await gerarHash(dados.senha);
  }

  salvar('usuarios', paciente);

  if (!pelaRecepcao) {
    auditoria.registrar('Cadastro de paciente', 'Autocadastro', paciente.email);
    return { ok: true, paciente };
  }

  auditoria.registrar('Cadastro de paciente', `Paciente ${paciente.id}`);

  // UC05 A1: link para o paciente definir a própria senha
  const token = criarTokenSenha(paciente);
  const enviado = await mensagens.enviar({
    destinatario: paciente,
    canal: 'email',
    assunto: 'MedClient: defina sua senha',
    texto: `Olá, ${paciente.nome}. Seu cadastro na clínica foi realizado. ` +
      'Para acessar o MedClient, defina sua senha pelo link abaixo.',
    link: `#/definir-senha?token=${token}`,
    rotuloLink: 'Definir minha senha',
  });

  return { ok: true, paciente, mensagemEnviada: enviado };
}

function erro(campo, mensagem) {
  return { ok: false, campo, mensagem };
}
