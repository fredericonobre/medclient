// =============================================================
// SEGURANÇA DAS SENHAS (RNF05)
// As senhas nunca são guardadas em texto puro: guarda-se apenas o
// resultado de uma função de hash com salt (PBKDF2 com SHA-256),
// que já vem pronta no navegador (Web Crypto API).
//
// Formato guardado em senhaHash:
//   pbkdf2$<iterações>$<salt em base64>$<hash em base64>
// =============================================================

const ITERACOES = 600000; // valor recomendado pelo OWASP para PBKDF2-SHA256
const TAMANHO_SALT = 16;  // bytes
const TAMANHO_HASH = 256; // bits

// Padrão de senha do RNF05: mínimo de 8 caracteres, com letras e números
export const MENSAGEM_PADRAO_SENHA =
  'A senha deve ter no mínimo 8 caracteres, com letras e números.';

export function senhaAtendePadrao(senha) {
  return senha.length >= 8 && /[A-Za-z]/.test(senha) && /\d/.test(senha);
}

export async function gerarHash(senha) {
  const salt = crypto.getRandomValues(new Uint8Array(TAMANHO_SALT));
  const hash = await derivar(senha, salt, ITERACOES);
  return `pbkdf2$${ITERACOES}$${paraBase64(salt)}$${paraBase64(hash)}`;
}

export async function verificarSenha(senha, senhaHash) {
  const [algoritmo, iteracoes, saltBase64, hashBase64] = senhaHash.split('$');
  if (algoritmo !== 'pbkdf2') {
    return false;
  }
  const hashCalculado = await derivar(senha, deBase64(saltBase64), Number(iteracoes));
  return compararComSeguranca(hashCalculado, deBase64(hashBase64));
}

// Deriva o hash da senha combinada com o salt
async function derivar(senha, salt, iteracoes) {
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(senha),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: iteracoes, hash: 'SHA-256' },
    chave,
    TAMANHO_HASH
  );
  return new Uint8Array(bits);
}

// Compara todos os bytes, sem parar no primeiro diferente, para não
// revelar pelo tempo de resposta quantos bytes estavam certos
function compararComSeguranca(a, b) {
  if (a.length !== b.length) {
    return false;
  }
  let diferenca = 0;
  for (let i = 0; i < a.length; i++) {
    diferenca |= a[i] ^ b[i];
  }
  return diferenca === 0;
}

function paraBase64(bytes) {
  return btoa(String.fromCharCode(...bytes));
}

function deBase64(texto) {
  return Uint8Array.from(atob(texto), (caractere) => caractere.charCodeAt(0));
}
