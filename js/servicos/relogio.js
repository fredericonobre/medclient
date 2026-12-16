// =============================================================
// RELÓGIO SIMULADO
// Todo o sistema pergunta "que horas são?" a este módulo, nunca
// direto ao Date. Assim, o modo demonstração pode adiantar o tempo
// para testar lembretes, bloqueios e expiração de sessão.
// Hora simulada = hora real + deslocamento (em milissegundos).
// =============================================================

const CHAVE = 'medclient.relogio.deslocamento';
const ouvintes = [];

function deslocamento() {
  return Number(localStorage.getItem(CHAVE)) || 0;
}

// Data e hora atuais do sistema (já com o deslocamento aplicado)
export function agora() {
  return new Date(Date.now() + deslocamento());
}

export function avancar(minutos) {
  localStorage.setItem(CHAVE, String(deslocamento() + minutos * 60 * 1000));
  notificar();
}

export function voltarAoHorarioReal() {
  localStorage.removeItem(CHAVE);
  notificar();
}

export function estaSimulado() {
  return deslocamento() !== 0;
}

// Permite que outras partes do sistema reajam quando o tempo muda
export function aoMudar(funcao) {
  ouvintes.push(funcao);
}

function notificar() {
  ouvintes.forEach((funcao) => funcao());
}
