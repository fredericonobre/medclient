// =============================================================
// NAVEGAÇÃO ENTRE TELAS
// A aplicação tem uma única página (SPA). A "tela" atual fica no
// fragmento do endereço, depois do #: index.html#/login,
// index.html#/pacientes... Mudar o fragmento dispara o evento
// "hashchange", que o roteador escuta para desenhar a tela.
// =============================================================

export function irPara(caminho) {
  if (location.hash === `#${caminho}`) {
    // Mesmo endereço: o navegador não dispara o evento, então disparamos
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  } else {
    location.hash = caminho;
  }
}
