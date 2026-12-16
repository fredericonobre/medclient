// =============================================================
// TELA DE AGENDAMENTO (RF03, RF04, UC01)
// Passos: [Paciente, só na recepção] → Especialidade →
// Data e horário → Resumo → Comprovante.
// As escolhas ficam num "rascunho" por 30 minutos (RNF09, UC01 A3).
// =============================================================

import { listar, buscarPorId } from '../dados/repositorio.js';
import { Paciente } from '../modelo/paciente.js';
import { usuarioLogado } from '../servicos/sessao.js';
import * as auditoria from '../servicos/auditoria.js';
import {
  horariosLivres, agruparPorDia, profissionaisDaEspecialidade, agendar,
  salvarRascunho, lerRascunho, descartarRascunho, protocolo, DIAS_PESQUISADOS,
} from '../servicos/agendamento.js';
import { clonarTemplate, criar, listaDados, mostrarMensagem, limparMensagem, comBotaoOcupado } from '../util/dom.js';
import { formatarData, formatarHora, formatarCpf, formatarTelefone, normalizar } from '../util/formato.js';
import { irPara } from './navegacao.js';

const DIAS_POR_PAGINA = 5;

export function telaAgendar(container, parametros) {
  container.appendChild(clonarTemplate('tpl-agendar'));

  const usuario = usuarioLogado();
  const pelaRecepcao = !(usuario instanceof Paciente);
  const areaMensagem = container.querySelector('[data-mensagem]');
  const conteudo = container.querySelector('[data-conteudo]');
  const listaPassos = container.querySelector('[data-passos]');

  const NOMES_PASSOS = pelaRecepcao
    ? { paciente: 'Paciente', escolha: 'Especialidade', horario: 'Data e horário', resumo: 'Resumo' }
    : { escolha: 'Especialidade', horario: 'Data e horário', resumo: 'Resumo' };

  const estadoInicial = () => ({
    passo: pelaRecepcao ? 'paciente' : 'escolha',
    pacienteId: pelaRecepcao ? null : usuario.id,
    especialidadeId: '',
    profissionalId: '', // vazio = qualquer profissional da especialidade
    diasExibidos: DIAS_POR_PAGINA,
    dataHora: null,
    profissionalHorarioId: null,
  });

  let estado = estadoInicial();

  // Parâmetros vindos de outras telas
  const pacienteParam = parametros.get('paciente');
  const especialidadeParam = parametros.get('especialidade');
  if (pelaRecepcao && buscarPorId('usuarios', pacienteParam) instanceof Paciente) {
    estado.pacienteId = pacienteParam;
    estado.passo = 'escolha';
  }
  if (especialidadeParam && estado.pacienteId) {
    estado.especialidadeId = especialidadeParam;
    estado.profissionalId = parametros.get('profissional') ?? '';
    estado.passo = 'horario';
  }

  // UC01 A3: retomar um agendamento interrompido há até 30 minutos
  const rascunho = lerRascunho(usuario.id);
  const veioComParametros = pacienteParam || especialidadeParam;
  if (rascunho && !veioComParametros && (rascunho.especialidadeId || (pelaRecepcao && rascunho.pacienteId))) {
    oferecerRetomada(rascunho);
  } else {
    desenhar();
  }

  // ---------------------------------------------------------------

  function irParaPasso(passo) {
    estado.passo = passo;
    limparMensagem(areaMensagem);
    desenhar();
  }

  function desenhar() {
    salvarRascunho(usuario.id, estado);
    desenharIndicador();
    conteudo.replaceChildren();
    ({ paciente: passoPaciente, escolha: passoEscolha, horario: passoHorario, resumo: passoResumo })[estado.passo]();
    container.querySelector('h2').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function desenharIndicador(concluido = false) {
    listaPassos.replaceChildren();
    const chaves = Object.keys(NOMES_PASSOS);
    const atual = chaves.indexOf(estado.passo);
    chaves.forEach((chave, indice) => {
      const item = criar('li', { texto: NOMES_PASSOS[chave] });
      if (concluido || indice < atual) item.classList.add('feito');
      if (!concluido && indice === atual) item.setAttribute('aria-current', 'step');
      listaPassos.appendChild(item);
    });
  }

  function oferecerRetomada(guardado) {
    desenharIndicador();
    conteudo.replaceChildren(
      criar('p', { texto: 'Você tem um agendamento não concluído.' })
    );
    const botoes = criar('div', { classe: 'botoes' });
    const continuar = criar('button', { texto: 'Continuar de onde parei', classe: 'btn-primario', atributos: { type: 'button' } });
    const recomecar = criar('button', { texto: 'Começar de novo', classe: 'btn-secundario', atributos: { type: 'button' } });
    continuar.addEventListener('click', () => {
      const { atualizadoEm, ...escolhas } = guardado;
      estado = { ...estadoInicial(), ...escolhas };
      desenhar();
    });
    recomecar.addEventListener('click', () => {
      descartarRascunho(usuario.id);
      estado = estadoInicial();
      desenhar();
    });
    botoes.append(continuar, recomecar);
    conteudo.appendChild(botoes);
  }

  // UC01 A4: desistir antes de confirmar
  function botaoDesistir() {
    const botao = criar('button', { texto: 'Cancelar', classe: 'btn-secundario', atributos: { type: 'button' } });
    botao.addEventListener('click', () => {
      if (confirm('Deseja desistir do agendamento? As escolhas feitas serão descartadas.')) {
        descartarRascunho(usuario.id);
        irPara(pelaRecepcao ? '/pacientes' : '/inicio');
      }
    });
    return botao;
  }

  function botaoVoltar(passo) {
    const botao = criar('button', { texto: 'Voltar', classe: 'btn-secundario', atributos: { type: 'button' } });
    botao.addEventListener('click', () => irParaPasso(passo));
    return botao;
  }

  function linhaPaciente() {
    const paciente = buscarPorId('usuarios', estado.pacienteId);
    return criar('p', { texto: `Paciente: ${paciente.nome} (CPF ${formatarCpf(paciente.cpf)})`, classe: 'destaque' });
  }

  // ---------- Passo da recepção: escolher o paciente (A1, A2) ----------
  function passoPaciente() {
    const form = criar('form', { classe: 'busca', atributos: { role: 'search' } });
    form.appendChild(criar('label', { texto: 'Nome ou CPF do paciente', atributos: { for: 'agendar-busca' } }));
    const linha = criar('div', { classe: 'busca-linha' });
    const campo = criar('input', { atributos: { type: 'search', id: 'agendar-busca', required: '' } });
    linha.append(campo, criar('button', { texto: 'Buscar', classe: 'btn-primario', atributos: { type: 'submit' } }));
    form.appendChild(linha);

    const resultados = criar('div', { classe: 'lista-consultas' });
    conteudo.append(form, resultados);
    const botoes = criar('div', { classe: 'botoes' });
    botoes.appendChild(botaoDesistir());
    conteudo.appendChild(botoes);

    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      resultados.replaceChildren();
      const termo = normalizar(campo.value);
      const digitos = termo.replace(/\D/g, '');
      const encontrados = listar('usuarios')
        .filter((u) => u instanceof Paciente)
        .filter((p) => normalizar(p.nome).includes(termo) || (digitos !== '' && p.cpf.includes(digitos)))
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

      auditoria.registrar('Busca de paciente para agendamento', `Busca: "${campo.value}"`);

      // A2: paciente ainda não cadastrado
      if (encontrados.length === 0) {
        resultados.appendChild(criar('p', { texto: 'Nenhum paciente encontrado.', classe: 'vazio' }));
        const cadastrar = criar('a', {
          texto: 'Cadastrar paciente',
          classe: 'btn-primario',
          atributos: { href: '#/pacientes/novo?retorno=agendar' },
        });
        resultados.appendChild(cadastrar);
        return;
      }

      encontrados.forEach((paciente) => {
        const cartao = criar('article', { classe: 'cartao-consulta' });
        cartao.appendChild(criar('strong', { texto: paciente.nome }));
        cartao.appendChild(criar('p', {
          texto: `CPF ${formatarCpf(paciente.cpf)} · Telefone ${formatarTelefone(paciente.telefone)} · ${paciente.email}`,
        }));
        const escolher = criar('button', {
          texto: 'Selecionar este paciente',
          classe: 'btn-primario',
          atributos: { type: 'button' },
        });
        escolher.addEventListener('click', () => {
          estado.pacienteId = paciente.id;
          irParaPasso('escolha');
        });
        cartao.appendChild(escolher);
        resultados.appendChild(cartao);
      });
    });
    campo.focus();
  }

  // ---------- Passos 2 e 3: especialidade ou profissional ----------
  function passoEscolha() {
    if (pelaRecepcao) conteudo.appendChild(linhaPaciente());

    const especialidades = listar('especialidades').filter((e) => e.ativa);
    const form = criar('form');
    const fieldset = criar('fieldset');
    fieldset.appendChild(criar('legend', { texto: 'O que você procura?' }));

    fieldset.appendChild(criar('label', { texto: 'Especialidade', atributos: { for: 'agendar-especialidade' } }));
    const selectEspecialidade = criar('select', { atributos: { id: 'agendar-especialidade', required: '' } });
    selectEspecialidade.appendChild(criar('option', { texto: 'Escolha a especialidade', atributos: { value: '' } }));
    especialidades.forEach((e) => {
      selectEspecialidade.appendChild(criar('option', { texto: e.nome, atributos: { value: e.id } }));
    });
    selectEspecialidade.value = estado.especialidadeId;
    fieldset.appendChild(selectEspecialidade);

    fieldset.appendChild(criar('label', { texto: 'Profissional', atributos: { for: 'agendar-profissional' } }));
    const selectProfissional = criar('select', { atributos: { id: 'agendar-profissional' } });
    fieldset.appendChild(selectProfissional);

    const preencherProfissionais = () => {
      selectProfissional.replaceChildren(
        criar('option', { texto: 'Qualquer profissional da especialidade', atributos: { value: '' } })
      );
      const especialidade = especialidades.find((e) => e.id === selectEspecialidade.value);
      if (!especialidade) return;
      profissionaisDaEspecialidade(especialidade).forEach((p) => {
        selectProfissional.appendChild(criar('option', { texto: p.nome, atributos: { value: p.id } }));
      });
    };
    preencherProfissionais();
    selectProfissional.value = estado.profissionalId;
    selectEspecialidade.addEventListener('change', preencherProfissionais);

    form.appendChild(fieldset);
    const botoes = criar('div', { classe: 'botoes' });
    botoes.appendChild(criar('button', { texto: 'Ver horários', classe: 'btn-primario', atributos: { type: 'submit' } }));
    if (pelaRecepcao) botoes.appendChild(botaoVoltar('paciente'));
    botoes.appendChild(botaoDesistir());
    form.appendChild(botoes);

    form.addEventListener('invalid', (e) => e.target.setCustomValidity('Campo obrigatório'), true);
    form.addEventListener('change', (e) => e.target.setCustomValidity(''));
    form.addEventListener('submit', (evento) => {
      evento.preventDefault();
      estado.especialidadeId = selectEspecialidade.value;
      estado.profissionalId = selectProfissional.value;
      estado.diasExibidos = DIAS_POR_PAGINA;
      irParaPasso('horario');
    });

    conteudo.appendChild(form);
  }

  // ---------- Passos 4 e 5: data e horário ----------
  function passoHorario() {
    if (pelaRecepcao) conteudo.appendChild(linhaPaciente());

    const especialidade = buscarPorId('especialidades', estado.especialidadeId);
    const profissional = estado.profissionalId ? buscarPorId('usuarios', estado.profissionalId) : null;
    const lista = profissional ? [profissional] : profissionaisDaEspecialidade(especialidade);

    conteudo.appendChild(criar('p', {
      texto: `${especialidade.nome} · ${profissional ? profissional.nome : 'Qualquer profissional'}`,
      classe: 'destaque',
    }));

    const dias = agruparPorDia(horariosLivres(lista));
    const botoes = criar('div', { classe: 'botoes' });

    if (dias.length === 0) {
      // UC01 E1
      if (profissional) {
        mostrarMensagem(areaMensagem, 'Não há horários disponíveis para este profissional. Escolha outro profissional ou outra data.');
        const alternativas = profissionaisDaEspecialidade(especialidade)
          .filter((p) => p.id !== profissional.id && horariosLivres([p], 14).length > 0);
        if (alternativas.length) {
          conteudo.appendChild(criar('p', { texto: 'Outros profissionais da mesma especialidade com horários livres:' }));
          const sugestoes = criar('div', { classe: 'botoes' });
          alternativas.forEach((p) => {
            const botao = criar('button', { texto: `Ver horários de ${p.nome}`, classe: 'btn-secundario', atributos: { type: 'button' } });
            botao.addEventListener('click', () => {
              estado.profissionalId = p.id;
              irParaPasso('horario');
            });
            sugestoes.appendChild(botao);
          });
          conteudo.appendChild(sugestoes);
        }
      } else {
        mostrarMensagem(areaMensagem, `Não há horários disponíveis nesta especialidade nos próximos ${DIAS_PESQUISADOS} dias.`);
      }
    } else {
      dias.slice(0, estado.diasExibidos).forEach(({ dia, horarios }) => {
        const bloco = criar('div', { classe: 'dia' });
        bloco.appendChild(criar('h3', { texto: formatarData(dia) }));
        const grade = criar('div', { classe: 'horarios' });
        horarios.forEach(({ dataHora, profissional: atende }) => {
          const botao = criar('button', {
            texto: formatarHora(dataHora),
            classe: 'btn-secundario',
            atributos: {
              type: 'button',
              'aria-label': `${formatarData(dataHora)}, ${formatarHora(dataHora)}, com ${atende.nome}`,
            },
          });
          botao.addEventListener('click', () => {
            estado.dataHora = dataHora.toISOString();
            estado.profissionalHorarioId = atende.id;
            irParaPasso('resumo');
          });
          grade.appendChild(botao);
        });
        bloco.appendChild(grade);
        conteudo.appendChild(bloco);
      });

      if (dias.length > estado.diasExibidos) {
        const mais = criar('button', { texto: 'Ver mais datas', classe: 'btn-secundario', atributos: { type: 'button' } });
        mais.addEventListener('click', () => {
          estado.diasExibidos += DIAS_POR_PAGINA;
          desenhar();
        });
        botoes.appendChild(mais);
      }
    }

    botoes.appendChild(botaoVoltar('escolha'));
    botoes.appendChild(botaoDesistir());
    conteudo.appendChild(botoes);
  }

  // ---------- Passos 6 e 7: resumo e confirmação ----------
  function passoResumo() {
    const paciente = buscarPorId('usuarios', estado.pacienteId);
    const especialidade = buscarPorId('especialidades', estado.especialidadeId);
    const profissional = buscarPorId('usuarios', estado.profissionalHorarioId);
    const dataHora = new Date(estado.dataHora);

    conteudo.appendChild(criar('p', { texto: 'Confira os dados e confirme o agendamento.' }));
    conteudo.appendChild(listaDados([
      ['Paciente', paciente.nome],
      ['Especialidade', especialidade.nome],
      ['Profissional', `${profissional.nome} (${profissional.conselho} ${profissional.numeroRegistro}/${profissional.ufRegistro})`],
      ['Data', formatarData(dataHora)],
      ['Horário', formatarHora(dataHora)],
      ['Consultório', 'Definido ao confirmar'],
    ]));

    const botoes = criar('div', { classe: 'botoes' });
    const confirmar = criar('button', { texto: 'Confirmar agendamento', classe: 'btn-primario', atributos: { type: 'button' } });
    botoes.append(confirmar, botaoVoltar('horario'), botaoDesistir());
    conteudo.appendChild(botoes);

    confirmar.addEventListener('click', async () => {
      limparMensagem(areaMensagem);
      let resultado;
      try {
        resultado = await comBotaoOcupado(confirmar, 'Agendando...', () => agendar({
          pacienteId: estado.pacienteId,
          profissionalId: estado.profissionalHorarioId,
          especialidadeId: estado.especialidadeId,
          dataHora: estado.dataHora,
        }));
      } catch {
        // UC01 E7: escolhas preservadas
        mostrarMensagem(areaMensagem, 'Erro de conexão. Tente novamente em alguns minutos.');
        return;
      }

      if (!resultado.ok) {
        // E2, E3, E4: volta à escolha de horário, mantendo as escolhas
        irParaPasso('horario');
        mostrarMensagem(areaMensagem, resultado.mensagem);
        return;
      }

      descartarRascunho(usuario.id);
      mostrarComprovante(resultado, paciente, especialidade, profissional);
    });
  }

  // ---------- Passo 12: comprovante ----------
  function mostrarComprovante({ consulta, consultorio, comprovanteEnviado }, paciente, especialidade, profissional) {
    desenharIndicador(true);
    conteudo.replaceChildren();
    mostrarMensagem(areaMensagem, 'Consulta agendada com sucesso.', 'sucesso');

    if (!comprovanteEnviado) {
      // UC01 E5
      conteudo.appendChild(criar('p', {
        texto: pelaRecepcao
          ? 'Consulta agendada, mas não foi possível enviar o comprovante. Ele está disponível nas consultas do paciente.'
          : 'Consulta agendada, mas não foi possível enviar o comprovante. Ele está disponível em Minhas consultas.',
        classe: 'mensagem alerta',
      }));
    }

    const dataHora = new Date(consulta.dataHora);
    conteudo.appendChild(criar('h3', { texto: 'Comprovante de agendamento' }));
    conteudo.appendChild(listaDados([
      ['Protocolo', protocolo(consulta)],
      ['Paciente', paciente.nome],
      ['Especialidade', especialidade.nome],
      ['Profissional', profissional.nome],
      ['Data', formatarData(dataHora)],
      ['Horário', formatarHora(dataHora)],
      ['Consultório', `Consultório ${consultorio.numero}`],
      ['Situação', consulta.status],
    ]));

    const botoes = criar('div', { classe: 'botoes' });
    botoes.appendChild(criar('a', {
      texto: pelaRecepcao ? 'Ver consultas do paciente' : 'Ver minhas consultas',
      classe: 'btn-primario',
      atributos: { href: pelaRecepcao ? `#/pacientes/consultas?id=${paciente.id}` : '#/minhas-consultas' },
    }));
    const outra = criar('button', {
      texto: pelaRecepcao ? 'Agendar para outro paciente' : 'Agendar outra consulta',
      classe: 'btn-secundario',
      atributos: { type: 'button' },
    });
    outra.addEventListener('click', () => {
      estado = estadoInicial();
      irParaPasso(estado.passo);
    });
    botoes.appendChild(outra);
    conteudo.appendChild(botoes);
  }
}
