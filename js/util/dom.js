// =============================================================
// FUNÇÕES AUXILIARES DE INTERFACE
// =============================================================

// Copia o conteúdo de um <template> do index.html
export function clonarTemplate(id) {
  return document.getElementById(id).content.cloneNode(true);
}

// Cria um elemento com texto (sempre via textContent, nunca HTML)
export function criar(tag, { texto = '', classe = '', atributos = {} } = {}) {
  const elemento = document.createElement(tag);
  if (texto) elemento.textContent = texto;
  if (classe) elemento.className = classe;
  Object.entries(atributos).forEach(([nome, valor]) => elemento.setAttribute(nome, valor));
  return elemento;
}

// Lista de termos e valores: [['Nome', 'Maria'], ['CPF', '...']]
export function listaDados(itens) {
  const lista = criar('dl', { classe: 'dados' });
  itens.forEach(([termo, valor]) => {
    lista.appendChild(criar('dt', { texto: termo }));
    lista.appendChild(criar('dd', { texto: valor }));
  });
  return lista;
}

// tipo: 'erro', 'sucesso' ou 'alerta'
export function mostrarMensagem(elemento, texto, tipo = 'erro') {
  elemento.textContent = texto;
  elemento.className = `mensagem ${tipo}`;
}

export function limparMensagem(elemento) {
  elemento.textContent = '';
  elemento.className = 'mensagem';
}

// Troca as mensagens padrão do navegador pelas do SRS (UC05 E1):
// "Campo obrigatório" ou "Valor inválido", ou o texto definido no
// atributo data-msg-obrigatorio / data-msg-invalido do campo.
export function aplicarMensagensValidacao(formulario) {
  formulario.addEventListener('invalid', (evento) => {
    const campo = evento.target;
    if (campo.validity.customError) {
      return;
    }
    if (campo.validity.valueMissing) {
      campo.setCustomValidity(campo.dataset.msgObrigatorio ?? 'Campo obrigatório');
    } else {
      campo.setCustomValidity(campo.dataset.msgInvalido ?? 'Valor inválido');
    }
  }, true); // "invalid" não sobe pela árvore: é preciso capturá-lo

  const limpar = (evento) => evento.target.setCustomValidity?.('');
  formulario.addEventListener('input', limpar);
  formulario.addEventListener('change', limpar);
}

// Caixas "Mostrar senha": data-mostrar-senha="id-do-campo"
export function configurarMostrarSenha(raiz) {
  raiz.querySelectorAll('[data-mostrar-senha]').forEach((caixa) => {
    const campo = raiz.querySelector(`#${caixa.dataset.mostrarSenha}`);
    caixa.addEventListener('change', () => {
      campo.type = caixa.checked ? 'text' : 'password';
    });
  });
}

// Desativa o botão enquanto uma operação demorada acontece
export async function comBotaoOcupado(botao, textoOcupado, operacao) {
  const textoOriginal = botao.textContent;
  botao.disabled = true;
  botao.textContent = textoOcupado;
  try {
    return await operacao();
  } finally {
    botao.disabled = false;
    botao.textContent = textoOriginal;
  }
}
