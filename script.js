// =============================================================
// 1. SELEÇÃO DOS ELEMENTOS DO DOM
// =============================================================
const form = document.querySelector('#form-paciente');
const tituloFormulario = document.querySelector('#titulo-formulario');
const inputId = document.querySelector('#paciente-id');
const inputNome = document.querySelector('#nome');
const inputCpf = document.querySelector('#cpf');
const inputNascimento = document.querySelector('#nascimento');
const inputEmail = document.querySelector('#email');
const inputTelefone = document.querySelector('#telefone');
const inputCep = document.querySelector('#cep');
const inputLogradouro = document.querySelector('#logradouro');
const inputNumero = document.querySelector('#numero');
const inputBairro = document.querySelector('#bairro');
const inputCidade = document.querySelector('#cidade');
const inputUf = document.querySelector('#uf');
const msgErro = document.querySelector('#msg-erro');
const btnCancelar = document.querySelector('#btn-cancelar');
const listaPacientes = document.querySelector('#lista-pacientes');
const resumo = document.querySelector('#resumo');

const CHAVE_STORAGE = 'medclient_pacientes';

// =============================================================
// 2. PERSISTÊNCIA (localStorage)
// =============================================================

// Lê o array salvo. Se não houver nada (ou o dado estiver corrompido),
// começa com um array vazio.
function carregarPacientes() {
  try {
    const dados = localStorage.getItem(CHAVE_STORAGE);
    return dados ? JSON.parse(dados) : [];
  } catch (erro) {
    return [];
  }
}

// Grava o array inteiro como texto JSON
function salvarPacientes() {
  localStorage.setItem(CHAVE_STORAGE, JSON.stringify(pacientes));
}

// Array principal em memória, já carregado com o que estava salvo
let pacientes = carregarPacientes();

// =============================================================
// 3. FUNÇÕES AUXILIARES
// =============================================================

// Devolve a data de hoje no formato AAAA-MM-DD, no fuso LOCAL.
// (toISOString() usaria o fuso UTC e, depois das 21h no Brasil,
// devolveria a data de amanhã.)
function dataDeHoje() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

// Calcula a idade a partir de "AAAA-MM-DD"
function calcularIdade(nascimento) {
  const [ano, mes, dia] = nascimento.split('-').map(Number);
  const hoje = new Date();
  let idade = hoje.getFullYear() - ano;
  const aindaNaoFezAniversario =
    hoje.getMonth() + 1 < mes ||
    (hoje.getMonth() + 1 === mes && hoje.getDate() < dia);
  if (aindaNaoFezAniversario) {
    idade--;
  }
  return idade;
}

function mostrarErro(mensagem) {
  msgErro.textContent = mensagem;
}

function limparErro() {
  msgErro.textContent = '';
}

// =============================================================
// 4. RENDERIZAÇÃO (Read)
// =============================================================

// Recria todas as linhas da tabela a partir do array "pacientes"
function renderizarPacientes() {
  listaPacientes.innerHTML = '';

  if (pacientes.length === 0) {
    const linha = document.createElement('tr');
    const celula = document.createElement('td');
    celula.colSpan = 5;
    celula.classList.add('vazio');
    celula.textContent = 'Nenhum paciente cadastrado.';
    linha.appendChild(celula);
    listaPacientes.appendChild(linha);
    resumo.textContent = '';
    return;
  }

  pacientes.forEach((paciente) => {
    const linha = document.createElement('tr');

    // textContent (e não innerHTML) impede que um texto digitado
    // pelo usuário seja interpretado como código HTML
    const colunas = [
      paciente.nome,
      paciente.cpf,
      paciente.telefone,
      `${paciente.cidade}/${paciente.uf}`
    ];

    colunas.forEach((valor) => {
      const celula = document.createElement('td');
      celula.textContent = valor;
      linha.appendChild(celula);
    });

    // Célula de ações com os botões Editar e Excluir
    const celulaAcoes = document.createElement('td');
    const divAcoes = document.createElement('div');
    divAcoes.classList.add('acoes');

    const btnEditar = document.createElement('button');
    btnEditar.type = 'button';
    btnEditar.textContent = 'Editar';
    btnEditar.classList.add('btn-editar');
    btnEditar.addEventListener('click', () => iniciarEdicao(paciente.id));

    const btnExcluir = document.createElement('button');
    btnExcluir.type = 'button';
    btnExcluir.textContent = 'Excluir';
    btnExcluir.classList.add('btn-excluir');
    btnExcluir.addEventListener('click', () => excluirPaciente(paciente.id));

    divAcoes.appendChild(btnEditar);
    divAcoes.appendChild(btnExcluir);
    celulaAcoes.appendChild(divAcoes);
    linha.appendChild(celulaAcoes);

    listaPacientes.appendChild(linha);
  });

  atualizarResumo();
}

// Mostra o total de pacientes e a idade média (uso do .reduce())
function atualizarResumo() {
  const somaIdades = pacientes.reduce(
    (soma, paciente) => soma + calcularIdade(paciente.nascimento),
    0
  );
  const idadeMedia = Math.round(somaIdades / pacientes.length);
  resumo.textContent =
    `Total: ${pacientes.length} paciente(s) · Idade média: ${idadeMedia} anos`;
}

// =============================================================
// 5. OPERAÇÕES DO CRUD (Create, Update, Delete)
// =============================================================

// Chamada no envio do formulário: cria ou atualiza, conforme o id oculto
function salvarPaciente(evento) {
  evento.preventDefault();
  limparErro();

  // Id vazio = cadastro novo; id preenchido = edição
  const idEmEdicao = inputId.value ? Number(inputId.value) : null;
  const cpf = inputCpf.value.trim();

  // Cidade e UF são readonly (o navegador não valida "required" neles),
  // então a verificação acontece aqui
  if (inputCidade.value === '' || inputUf.value === '') {
    mostrarErro('CEP não encontrado ou ainda não consultado.');
    inputCep.focus();
    return;
  }

  // CPF único: ignora o próprio paciente que está sendo editado
  const cpfDuplicado = pacientes.some(
    (paciente) => paciente.cpf === cpf && paciente.id !== idEmEdicao
  );
  if (cpfDuplicado) {
    mostrarErro('Já existe um paciente cadastrado com este CPF.');
    inputCpf.focus();
    return;
  }

  // Monta o objeto com os dados do formulário.
  // CPF, telefone e CEP ficam como texto para não perder zeros à esquerda.
  const dadosPaciente = {
    id: idEmEdicao ?? Date.now(),
    nome: inputNome.value.trim(),
    cpf: cpf,
    nascimento: inputNascimento.value,
    email: inputEmail.value.trim(),
    telefone: inputTelefone.value.trim(),
    cep: inputCep.value.trim(),
    logradouro: inputLogradouro.value.trim(),
    numero: inputNumero.value,
    bairro: inputBairro.value.trim(),
    cidade: inputCidade.value,
    uf: inputUf.value
  };

  if (idEmEdicao === null) {
    // Create: adiciona ao fim do array
    pacientes.push(dadosPaciente);
  } else {
    // Update: substitui só o paciente com o mesmo id
    pacientes = pacientes.map((paciente) =>
      paciente.id === idEmEdicao ? dadosPaciente : paciente
    );
  }

  salvarPacientes();
  renderizarPacientes();
  limparFormulario();
}

// Carrega os dados de um paciente de volta no formulário
function iniciarEdicao(id) {
  const paciente = pacientes.find((p) => p.id === id);
  if (!paciente) {
    return;
  }

  inputId.value = paciente.id;
  inputNome.value = paciente.nome;
  inputCpf.value = paciente.cpf;
  inputNascimento.value = paciente.nascimento;
  inputEmail.value = paciente.email;
  inputTelefone.value = paciente.telefone;
  inputCep.value = paciente.cep;
  inputLogradouro.value = paciente.logradouro;
  inputNumero.value = paciente.numero;
  inputBairro.value = paciente.bairro;
  inputCidade.value = paciente.cidade;
  inputUf.value = paciente.uf;

  tituloFormulario.textContent = 'Editar paciente';
  btnCancelar.hidden = false;
  limparErro();
  form.scrollIntoView({ behavior: 'smooth' });
  inputNome.focus();
}

// Delete: mantém no array todos, exceto o paciente com este id
function excluirPaciente(id) {
  const paciente = pacientes.find((p) => p.id === id);
  if (!confirm(`Excluir o paciente ${paciente.nome}?`)) {
    return;
  }

  pacientes = pacientes.filter((p) => p.id !== id);
  salvarPacientes();
  renderizarPacientes();

  // Se o paciente excluído estava aberto para edição, limpa o formulário
  if (Number(inputId.value) === id) {
    limparFormulario();
  }
}

// Volta o formulário ao modo "Novo paciente"
function limparFormulario() {
  form.reset();
  // reset() não limpa campos hidden alterados pelo script; limpamos à mão
  inputId.value = '';
  tituloFormulario.textContent = 'Novo paciente';
  btnCancelar.hidden = true;
  limparErro();
}

// =============================================================
// 6. CONSULTA DE CEP (ViaCEP) — bônus
// =============================================================

function limparEndereco() {
  inputLogradouro.value = '';
  inputBairro.value = '';
  inputCidade.value = '';
  inputUf.value = '';
}

async function buscarCep() {
  const cep = inputCep.value.trim();

  // Qualquer mudança no CEP invalida o endereço anterior
  limparEndereco();
  limparErro();

  // Só consulta quando o CEP tiver exatamente 8 dígitos
  if (!/^\d{8}$/.test(cep)) {
    return;
  }

  try {
    const resposta = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const dados = await resposta.json();

    // Ignora a resposta se o usuário mudou o CEP enquanto esperava
    if (inputCep.value.trim() !== cep) {
      return;
    }

    // CEP com formato válido, mas inexistente
    if (dados.erro) {
      mostrarErro('CEP não encontrado.');
      return;
    }

    inputLogradouro.value = dados.logradouro;
    inputBairro.value = dados.bairro;
    inputCidade.value = dados.localidade;
    inputUf.value = dados.uf;

    // CEP de cidade com código único vem sem rua: o cursor vai para a rua
    if (dados.logradouro === '') {
      inputLogradouro.focus();
    } else {
      inputNumero.focus();
    }
  } catch (erro) {
    mostrarErro('Não foi possível consultar o CEP. Verifique sua conexão.');
  }
}

// =============================================================
// 7. EVENTOS
// =============================================================
form.addEventListener('submit', salvarPaciente);
btnCancelar.addEventListener('click', limparFormulario);
inputCep.addEventListener('input', buscarCep);

// =============================================================
// 8. INICIALIZAÇÃO
// =============================================================

// A data máxima de nascimento é sempre "hoje", por isso é definida aqui
inputNascimento.max = dataDeHoje();
renderizarPacientes();
