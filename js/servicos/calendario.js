// =============================================================
// CALENDÁRIO DE FERIADOS
// A clínica não atende em feriados nacionais. A lista segue a lei
// federal (Leis 662/1949, 6.802/1980 e 14.759/2023), mais a
// Sexta-feira Santa, que muda de data a cada ano.
// Em 24/12 e 31/12, o atendimento vai só até as 13h.
// Carnaval e Corpus Christi são pontos facultativos, não feriados
// nacionais, e por isso não entram na lista. Feriados municipais
// de Cascavel não estão incluídos.
// =============================================================

// Dia e mês (fixos todos os anos)
const FERIADOS_FIXOS = [
  [1, 1],   // Confraternização Universal
  [21, 4],  // Tiradentes
  [1, 5],   // Dia do Trabalho
  [7, 9],   // Independência do Brasil
  [12, 10], // Nossa Senhora Aparecida
  [2, 11],  // Finados
  [15, 11], // Proclamação da República
  [20, 11], // Dia Nacional de Zumbi e da Consciência Negra
  [25, 12], // Natal
];

// Dias de expediente reduzido: a clínica fecha mais cedo
const FECHAMENTO_ANTECIPADO = [
  [24, 12, '13:00'], // Véspera de Natal
  [31, 12, '13:00'], // Véspera de Ano-Novo
];

// Horário de fechamento antecipado do dia ("HH:MM"), ou null se o
// dia tem expediente normal
export function fechamentoAntecipado(data) {
  const dia = data.getDate();
  const mes = data.getMonth() + 1;
  const registro = FECHAMENTO_ANTECIPADO.find(([d, m]) => d === dia && m === mes);
  return registro ? registro[2] : null;
}

export function ehFeriado(data) {
  const dia = data.getDate();
  const mes = data.getMonth() + 1;

  if (FERIADOS_FIXOS.some(([d, m]) => d === dia && m === mes)) {
    return true;
  }

  // Sexta-feira Santa: dois dias antes do domingo de Páscoa
  const sextaSanta = domingoDePascoa(data.getFullYear());
  sextaSanta.setDate(sextaSanta.getDate() - 2);
  return sextaSanta.getDate() === dia && sextaSanta.getMonth() + 1 === mes;
}

// Data da Páscoa no calendário gregoriano (algoritmo de Meeus/Jones/Butcher)
function domingoDePascoa(ano) {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}
