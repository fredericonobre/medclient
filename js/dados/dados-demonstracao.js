// =============================================================
// DADOS DE DEMONSTRAÇÃO
// Carregados na primeira vez que o sistema abre (ou pelo botão
// "Restaurar dados de demonstração"). Reproduzem o cenário do SRS:
// 5 consultórios, 15 profissionais de saúde, atendimento de
// segunda a sexta, das 07h às 19h, com consultas de 30 minutos.
// Todos os nomes, registros, CPFs e contatos são fictícios.
//
// Todos os usuários de demonstração usam a senha "demo1234".
// Abaixo está apenas o hash de cada senha (PBKDF2 com salt).
// =============================================================

import { salvarTodos, gravarConfiguracao } from './repositorio.js';
import { Perfil } from '../modelo/perfil.js';
import { Paciente } from '../modelo/paciente.js';
import { UsuarioInterno } from '../modelo/usuario-interno.js';
import { ProfissionalSaude } from '../modelo/profissional-saude.js';
import { Especialidade } from '../modelo/especialidade.js';
import { Consultorio } from '../modelo/consultorio.js';
import { Consulta } from '../modelo/consulta.js';
import { StatusConsulta } from '../modelo/status-consulta.js';
import { agora } from '../servicos/relogio.js';

export const SENHA_DEMONSTRACAO = 'demo1234';

const HASHES = {
  'gestor': 'pbkdf2$600000$kGjrWF53vtDP3EGMBBS2pg==$A43xYYQnUonj0S1NZMK2WPzuWLLwkZkY4DYzfHY7vSs=',
  'recepcao': 'pbkdf2$600000$2ewgYusu7Q5mclfRA0S8RQ==$blSBHvdtfPoxwEB2NiTDVtz0xnol6uFdHR99/l4euDU=',
  'prof-01': 'pbkdf2$600000$0Cp1XVLa7bFDrTPeGjjLeQ==$A5cMrCkx1Pm8R/DZT7xlS9mIozVe/ubU+PrPzqN0Arc=',
  'prof-02': 'pbkdf2$600000$kwXDDJFDm+94QNGjlBUyhg==$MhNgVPvNttfR9FEUDflchSlubi+3E8XNIy23dmg6L2A=',
  'prof-03': 'pbkdf2$600000$ENCShpUOTkTbyNUYPcbFpQ==$+d7ybmv4g6JcQqthJiN1UHUQwDSm1ArqF9iu3uzUCKE=',
  'prof-04': 'pbkdf2$600000$N5h2rqcknvF1/2Z5sb5Yfg==$oTWJOMY8dsKe8MbgWbCoOeedCXOri6nmqbh0cGW6n4s=',
  'prof-05': 'pbkdf2$600000$Nww6JgKPojxvQnWwU2D2+A==$NsOOx3f1MBq4uBnkHooOjRdZ9wMp8nUhdVk2N2oAxbY=',
  'prof-06': 'pbkdf2$600000$6rekal+ZMxzOa26i224gzg==$IujGkYsss6a0irJgfiCF/T9AhFDgPaVr/C+No5U41V8=',
  'prof-07': 'pbkdf2$600000$uybqN7LJ8hBZYCxAlyctQw==$228X7+UBi2g/cZwwcpouYUnllQzHemrXm1Y4xyipx6U=',
  'prof-08': 'pbkdf2$600000$GR2MDPvmee624+tAXyPi8g==$irQtNRAHMRPTQ8xrR4Egc5+qPV5nDjE08l9ZES0bdFM=',
  'prof-09': 'pbkdf2$600000$eRjWDhdy3ekWaAndctLLZQ==$hSPylCkBSIx541lptxz1/DTILFVIMdTnMENfBkPr6go=',
  'prof-10': 'pbkdf2$600000$fqViexiQUPWPSQC7NvXDKg==$e/hCoZWuogpJFjKca424vFYSHaYP5VYfIUiBYT8epZ0=',
  'prof-11': 'pbkdf2$600000$dmIR8eQkoNGxk2LZBJSsLw==$k8Pc9QM99K17kQ05nRk32lURx7ctqiwBq6rYPEFBd74=',
  'prof-12': 'pbkdf2$600000$BXSSWguuj7NT2Q5cIz8Yrw==$VmkiVNqGj9YZcH8wgZcn0eZ41ZolfiztWmiXvseyhB0=',
  'prof-13': 'pbkdf2$600000$ElxQcMooPloof1dRvkbmgw==$f7BSlXlNb/P8/0o9VwBviA32tMw+7s5qvIl8bmgTQGA=',
  'prof-14': 'pbkdf2$600000$nItKu8dIOSATNOsMx60/2g==$d4f06X74Z8WfNfYhcNMJVcXA8Jwt0CQxCzKxtXuMAPU=',
  'prof-15': 'pbkdf2$600000$PMgULPWrPvxdQ4fN1C5X3g==$1UlcaW0V++yUfxIDIDhmgOsrsDzuyDXuuwYHM+zEpzg=',
  'pac-01': 'pbkdf2$600000$WWehENKOiCokghsEIJoEiA==$oz3gzca/xhvuWYpGy/eQTMmKxX3oMQvwLxm15WDG7vw=',
  'pac-02': 'pbkdf2$600000$OGxFVbsphRzKIJQxdhjRfg==$T0OMPa0XMk5N/RZTR3ferRdW8VtJZelraLBGtzTmdgw=',
  'pac-03': 'pbkdf2$600000$oxiXnKNzc+DbTZnwXjgcIA==$HaDrDRSkqK5s7aS/OuQWSOAInFMc3qgN6UphKaCZbmc=',
  'pac-04': 'pbkdf2$600000$AuIpYLI+eF0x7IX2tfLR5Q==$IF1wckhPZSNuL2sZxCxuXRfjse4YlJITD+clMxbMfPU=',
  'pac-05': 'pbkdf2$600000$hjRG4rrujYQPZrlyTeAyxQ==$pv+rQaIvkQ47ixH23gfTIrpy/bZSXKX6v5GIYzTF2YU=',
  'pac-06': 'pbkdf2$600000$i01cKt8seF/vXWPlWO8W3g==$y44kIu0dnYIXO9zPxRumY5RoidPf12MSXe3Cl/nH7NM=',
};

// Matriz de permissões por perfil (RF08, princípio do menor privilégio)
const PERFIS = [
  {
    nome: 'Paciente',
    descricao: 'Acessa apenas os próprios dados e agendamentos',
    permissoes: [
      'dados.proprios',
      'consulta.agendar',
      'consulta.cancelar',
      'consulta.confirmar',
      'historico.agendamentos.proprio',
    ],
  },
  {
    nome: 'Recepcionista',
    descricao: 'Cadastro de pacientes, agendamento e agenda',
    permissoes: [
      'paciente.consultar',
      'paciente.cadastrar',
      'consulta.agendar',
      'consulta.cancelar',
      'agenda.consultar',
      'consulta.registrar-comparecimento',
    ],
  },
  {
    nome: 'Profissional de saúde',
    descricao: 'Própria agenda e histórico dos pacientes atendidos',
    permissoes: ['agenda.propria', 'historico.paciente'],
  },
  {
    nome: 'Gestor',
    descricao: 'Relatórios, agenda, cancelamentos e gestão de usuários',
    permissoes: [
      'paciente.consultar',
      'agenda.consultar',
      'consulta.cancelar',
      'relatorio.ocupacao',
      'usuario.gerenciar',
      'auditoria.consultar',
    ],
  },
];

const ESPECIALIDADES = [
  { id: 'esp-cg', nome: 'Clínica Geral', descricao: 'Atendimento clínico geral' },
  { id: 'esp-card', nome: 'Cardiologia', descricao: 'Coração e sistema circulatório' },
  { id: 'esp-ped', nome: 'Pediatria', descricao: 'Atendimento a crianças e adolescentes' },
  { id: 'esp-gin', nome: 'Ginecologia e Obstetrícia', descricao: 'Saúde da mulher e gestação' },
  { id: 'esp-enf', nome: 'Enfermagem', descricao: 'Consultas de enfermagem' },
];

const SEG = 1, TER = 2, QUA = 3, QUI = 4, SEX = 5;
const MANHA = ['07:00', '13:00'];
const TARDE = ['13:00', '19:00'];

// [id, nome, e-mail, cargo, conselho, registro, especialidades, horários]
// Segunda de manhã há 6 profissionais para 5 consultórios: cenário
// do UC01 E4 (nenhum consultório livre no horário).
const PROFISSIONAIS = [
  ['prof-01', 'Ana Paula Ribeiro', 'ana.ribeiro', 'Médica', 'CRM', '10101', ['esp-cg'], [[SEG, MANHA], [QUA, MANHA], [SEX, MANHA]]],
  ['prof-02', 'Carlos Eduardo Lima', 'carlos.lima', 'Médico', 'CRM', '10202', ['esp-cg'], [[TER, MANHA], [QUI, MANHA], [SEG, TARDE]]],
  ['prof-03', 'Marcos Vinícius Rocha', 'marcos.rocha', 'Médico', 'CRM', '10303', ['esp-cg', 'esp-card'], [[SEG, TARDE], [QUA, TARDE], [SEX, MANHA]]],
  ['prof-04', 'Ricardo Alves Pereira', 'ricardo.pereira', 'Médico', 'CRM', '10404', ['esp-card'], [[SEG, MANHA], [TER, MANHA], [QUI, MANHA]]],
  ['prof-05', 'Fernanda Costa Martins', 'fernanda.martins', 'Médica', 'CRM', '10505', ['esp-card'], [[TER, TARDE], [QUA, TARDE], [SEX, TARDE]]],
  ['prof-06', 'Juliana Mendes', 'juliana.mendes', 'Médica', 'CRM', '10606', ['esp-ped'], [[SEG, MANHA], [QUA, MANHA], [SEX, MANHA]]],
  ['prof-07', 'Paulo Henrique Duarte', 'paulo.duarte', 'Médico', 'CRM', '10707', ['esp-ped'], [[TER, TARDE], [QUI, TARDE]]],
  ['prof-08', 'Camila Torres', 'camila.torres', 'Médica', 'CRM', '10808', ['esp-ped'], [[SEG, TARDE], [SEX, TARDE]]],
  ['prof-09', 'Beatriz Nogueira', 'beatriz.nogueira', 'Médica', 'CRM', '10909', ['esp-gin'], [[SEG, MANHA], [QUA, MANHA]]],
  ['prof-10', 'Patrícia Moreira', 'patricia.moreira', 'Médica', 'CRM', '11010', ['esp-gin'], [[TER, MANHA], [QUI, MANHA]]],
  ['prof-11', 'Rafael Santana', 'rafael.santana', 'Médico', 'CRM', '11111', ['esp-gin'], [[QUA, TARDE], [SEX, TARDE]]],
  ['prof-12', 'Luciana Barros', 'luciana.barros', 'Enfermeira', 'COREN', '20101', ['esp-enf'], [[SEG, MANHA], [TER, MANHA], [QUA, MANHA], [QUI, MANHA], [SEX, MANHA]]],
  ['prof-13', 'Thiago Ferreira', 'thiago.ferreira', 'Enfermeiro', 'COREN', '20202', ['esp-enf'], [[SEG, TARDE], [TER, TARDE], [QUA, TARDE], [QUI, TARDE], [SEX, TARDE]]],
  ['prof-14', 'Aline Cardoso', 'aline.cardoso', 'Enfermeira', 'COREN', '20303', ['esp-enf'], [[SEG, MANHA], [QUA, MANHA], [SEX, MANHA]]],
  ['prof-15', 'Roberto Dias', 'roberto.dias', 'Enfermeiro', 'COREN', '20404', ['esp-enf'], [[TER, MANHA], [QUI, MANHA]]],
];

// Usuários mostrados na tela de login para facilitar a demonstração
export const USUARIOS_DEMONSTRACAO = [
  { perfil: 'Gestor', nome: 'Helena Vasconcelos', email: 'helena.vasconcelos@medclient.demo' },
  { perfil: 'Recepcionista', nome: 'Sandra Oliveira', email: 'sandra.oliveira@medclient.demo' },
  { perfil: 'Profissional de saúde', nome: 'Ana Paula Ribeiro (médica)', email: 'ana.ribeiro@medclient.demo' },
  { perfil: 'Profissional de saúde', nome: 'Luciana Barros (enfermeira)', email: 'luciana.barros@medclient.demo' },
  { perfil: 'Paciente', nome: 'Maria Santos', email: 'maria.santos@email.demo' },
  { perfil: 'Paciente', nome: 'João Souza', email: 'joao.souza@email.demo' },
];

export function carregarDadosDemonstracao() {
  salvarTodos('perfis', PERFIS.map((dados) => new Perfil(dados)));

  salvarTodos(
    'consultorios',
    [1, 2, 3, 4, 5].map((numero) => new Consultorio({
      id: `cons-${numero}`,
      numero,
      descricao: `Consultório ${numero}`,
    }))
  );

  const especialidades = ESPECIALIDADES.map((dados) => new Especialidade(dados));
  const usuarios = [];

  usuarios.push(new UsuarioInterno({
    id: 'gestor',
    nome: 'Helena Vasconcelos',
    email: 'helena.vasconcelos@medclient.demo',
    senhaHash: HASHES.gestor,
    perfil: 'Gestor',
    matricula: 'MC-0001',
    cargo: 'Gestora',
    dataAdmissao: '2019-03-01',
  }));

  usuarios.push(new UsuarioInterno({
    id: 'recepcao',
    nome: 'Sandra Oliveira',
    email: 'sandra.oliveira@medclient.demo',
    senhaHash: HASHES.recepcao,
    perfil: 'Recepcionista',
    matricula: 'MC-0002',
    cargo: 'Recepcionista',
    dataAdmissao: '2021-07-12',
  }));

  PROFISSIONAIS.forEach(([id, nome, usuarioEmail, cargo, conselho, registro, especialidadeIds, horarios], indice) => {
    const profissional = new ProfissionalSaude({
      id,
      nome,
      email: `${usuarioEmail}@medclient.demo`,
      senhaHash: HASHES[id],
      matricula: `MC-${String(indice + 3).padStart(4, '0')}`,
      cargo,
      dataAdmissao: '2020-02-03',
      conselho,
      numeroRegistro: registro,
      ufRegistro: 'PR',
    });

    horarios.forEach(([diaSemana, [inicio, fim]]) => {
      profissional.adicionarHorario(diaSemana, inicio, fim);
    });

    especialidadeIds.forEach((especialidadeId) => {
      especialidades.find((e) => e.id === especialidadeId).incluirProfissional(profissional);
    });

    usuarios.push(profissional);
  });

  const pacientes = [
    ['pac-01', 'Maria Santos', '01234567890', '45999990001', 'maria.santos@email.demo'],
    ['pac-02', 'João Souza', '98765432100', '45999990002', 'joao.souza@email.demo'],
    ['pac-03', 'Lúcia Almeida', '23456789012', '45999990003', 'lucia.almeida@email.demo'],
    ['pac-04', 'Pedro Costa', '34567890123', '45999990004', 'pedro.costa@email.demo'],
    ['pac-05', 'Rosa Batista', '45678901234', '45999990005', 'rosa.batista@email.demo'],
    ['pac-06', 'Antônio Lopes', '56789012345', '45999990006', 'antonio.lopes@email.demo'],
  ];
  pacientes.forEach(([id, nome, cpf, telefone, email]) => {
    const paciente = new Paciente({ id, nome, cpf, telefone, email, senhaHash: HASHES[id] });
    paciente.aceitarPoliticaPrivacidade();
    usuarios.push(paciente);
  });

  salvarTodos('especialidades', especialidades);
  salvarTodos('usuarios', usuarios);
  salvarTodos('consultas', criarConsultasDemonstracao());
  salvarTodos('ofertasVaga', []);
  salvarTodos('mensagens', []);
  salvarTodos('auditoria', []);
  salvarTodos('tokensSenha', []);
  gravarConfiguracao({ simularFalhaMensagens: false });
}

// -------------------------------------------------------------
// Consultas de exemplo, com datas calculadas a partir de hoje:
// - Na próxima segunda-feira, às 07:00, os 5 consultórios estão
//   ocupados. Por isso, o horário das 07:00 não aparece para a
//   pediatra Juliana Mendes, que também atende nesse horário
//   (UC01 E4).
// - Maria tem Clínica Geral na segunda às 07:00, e João na terça
//   às 10:00. Se Maria cancelar, João é avisado do horário vago
//   e pode antecipar a consulta (RF07).
// - Maria tem uma consulta já realizada, que aparece no histórico.
// -------------------------------------------------------------
function proximoDiaDaSemana(diaSemana) {
  const hoje = agora();
  const data = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  do {
    data.setDate(data.getDate() + 1);
  } while (data.getDay() !== diaSemana);
  return data;
}

function em(dia, deslocamentoDias, hora, minuto = 0) {
  return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + deslocamentoDias, hora, minuto).toISOString();
}

function criarConsultasDemonstracao() {
  const segunda = proximoDiaDaSemana(SEG);
  const agendadaPor = 'sandra.oliveira@medclient.demo';

  return [
    ['demo0001', 'pac-01', 'prof-01', 'esp-cg', 'cons-1', em(segunda, 0, 7)],
    ['demo0002', 'pac-06', 'prof-04', 'esp-card', 'cons-2', em(segunda, 0, 7)],
    ['demo0003', 'pac-03', 'prof-14', 'esp-enf', 'cons-3', em(segunda, 0, 7)],
    ['demo0004', 'pac-04', 'prof-09', 'esp-gin', 'cons-4', em(segunda, 0, 7)],
    ['demo0005', 'pac-05', 'prof-12', 'esp-enf', 'cons-5', em(segunda, 0, 7)],
    ['demo0006', 'pac-02', 'prof-02', 'esp-cg', 'cons-1', em(segunda, 1, 10)],
  ].map(([id, pacienteId, profissionalId, especialidadeId, consultorioId, dataHora]) =>
    new Consulta({ id, pacienteId, profissionalId, especialidadeId, consultorioId, dataHora, agendadaPor })
  ).concat(new Consulta({
    id: 'demo0007',
    pacienteId: 'pac-01',
    profissionalId: 'prof-02',
    especialidadeId: 'esp-cg',
    consultorioId: 'cons-2',
    dataHora: em(segunda, -13, 9), // uma terça-feira entre 6 e 12 dias atrás
    status: StatusConsulta.REALIZADA,
    agendadaPor,
  }));
}
