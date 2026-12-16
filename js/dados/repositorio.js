// =============================================================
// REPOSITÓRIO (localStorage)
// O localStorage só guarda texto. Ao gravar, os objetos viram JSON;
// ao ler, o JSON é convertido de volta em objetos das classes do
// modelo, para que os métodos (autenticar, contem...) funcionem.
// Cada coleção fica numa chave própria: medclient.usuarios,
// medclient.perfis, medclient.mensagens...
// =============================================================

import { Perfil } from '../modelo/perfil.js';
import { Paciente } from '../modelo/paciente.js';
import { UsuarioInterno } from '../modelo/usuario-interno.js';
import { ProfissionalSaude } from '../modelo/profissional-saude.js';
import { Especialidade } from '../modelo/especialidade.js';
import { Consultorio } from '../modelo/consultorio.js';
import { Consulta } from '../modelo/consulta.js';

const PREFIXO = 'medclient.';

// Como reconstruir os objetos de cada coleção. Coleções que não
// aparecem aqui (mensagens, auditoria...) são objetos simples.
const CONSTRUTORES = {
  perfis: (dados) => new Perfil(dados),
  usuarios: (dados) => criarUsuario(dados),
  especialidades: (dados) => new Especialidade(dados),
  consultorios: (dados) => new Consultorio(dados),
  consultas: (dados) => new Consulta(dados),
};

// O campo "tipo" diz qual subclasse de Usuario recriar
function criarUsuario(dados) {
  switch (dados.tipo) {
    case 'Paciente':
      return new Paciente(dados);
    case 'ProfissionalSaude':
      return new ProfissionalSaude(dados);
    default:
      return new UsuarioInterno(dados);
  }
}

export function listar(colecao) {
  let dados = [];
  try {
    const texto = localStorage.getItem(PREFIXO + colecao);
    dados = texto ? JSON.parse(texto) : [];
  } catch {
    dados = []; // texto corrompido: começa vazio em vez de quebrar a página
  }
  const construir = CONSTRUTORES[colecao];
  return construir ? dados.map(construir) : dados;
}

export function salvarTodos(colecao, lista) {
  localStorage.setItem(PREFIXO + colecao, JSON.stringify(lista));
}

export function buscarPorId(colecao, id) {
  return listar(colecao).find((item) => item.id === id) ?? null;
}

// Insere ou atualiza um item, pelo id
export function salvar(colecao, item) {
  const lista = listar(colecao);
  const posicao = lista.findIndex((existente) => existente.id === item.id);
  if (posicao >= 0) {
    lista[posicao] = item;
  } else {
    lista.push(item);
  }
  salvarTodos(colecao, lista);
}

export function lerConfiguracao() {
  try {
    return JSON.parse(localStorage.getItem(PREFIXO + 'configuracao')) ?? {};
  } catch {
    return {};
  }
}

export function gravarConfiguracao(configuracao) {
  localStorage.setItem(PREFIXO + 'configuracao', JSON.stringify(configuracao));
}

export function possuiDados() {
  return localStorage.getItem(PREFIXO + 'usuarios') !== null;
}

// Apaga tudo do MedClient (inclusive o relógio simulado)
export function apagarTudo() {
  Object.keys(localStorage)
    .filter((chave) => chave.startsWith(PREFIXO))
    .forEach((chave) => localStorage.removeItem(chave));
}
