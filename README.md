# MedClient — Agendamento de Consultas (versão 2.0)

Aplicação web de página única (SPA) que implementa a Especificação de Requisitos de Software (SRS) do MedClient, versão 4.0: um sistema de agendamento de consultas para uma clínica médica com cinco consultórios e quinze profissionais de saúde.

Projeto que une **Programação Web** e **Engenharia de Software** — TADS, IFPR Cascavel.

**Acesse:** https://fredericonobre.github.io/medclient/

## Histórico

A versão 1 foi o trabalho final de Programação Web: um cadastro de pacientes (CRUD) com preenchimento de endereço pelo CEP. O histórico de commits deste repositório mostra a evolução dela para a versão 2, e a tag `v1.0` marca o ponto exato da entrega.

## Etapas de desenvolvimento

O sistema é construído em etapas. Cada etapa termina com uma versão funcionando e publicada. A versão 2.0 reúne as etapas 1 a 3, que formam o fluxo principal do SRS: cadastrar, agendar e cancelar.

| Etapa | Entrega | Requisitos | Situação |
|---|---|---|---|
| 1 | Login, perfis e cadastro de paciente | RF01, RF02, RF08 (parcial) | Concluída (v2.0) |
| 2 | Agendar consulta com bloqueio de horário | RF03, RF04 | Concluída (v2.0) |
| 3 | Cancelar e reaproveitar horários vagos | RF06, RF07 | Concluída (v2.0) |
| 4 | Lembretes, confirmação de presença e comparecimento | RF05 | Planejada (v2.1) |
| 5 | Relatórios, auditoria e gestão de usuários | RF09, RF08 (completo) | Planejada (v2.1) |

## Usuários de demonstração

Todos usam a senha **demo1234**. A tela de login lista os principais, com um botão que preenche o formulário.

| Perfil | Nome | E-mail |
|---|---|---|
| Gestor | Helena Vasconcelos | helena.vasconcelos@medclient.demo |
| Recepcionista | Sandra Oliveira | sandra.oliveira@medclient.demo |
| Profissional de saúde | Ana Paula Ribeiro (médica) | ana.ribeiro@medclient.demo |
| Profissional de saúde | Luciana Barros (enfermeira) | luciana.barros@medclient.demo |
| Paciente | Maria Santos | maria.santos@email.demo |
| Paciente | João Souza | joao.souza@email.demo |

Os demais profissionais seguem o padrão `nome.sobrenome@medclient.demo`. Todos os nomes, registros, CPFs e contatos são fictícios.

## Roteiro de demonstração

Este roteiro mostra, passo a passo, as principais funções do sistema. Cada demonstração pode ser feita sozinha, em qualquer ordem.

### Antes de começar

- **Onde fica o painel "Modo demonstração":** no fim de todas as telas, logo acima do rodapé, há uma faixa amarela com borda tracejada e o título **"▸ Modo demonstração (clique para abrir)"**. O painel sempre começa **fechado**: clique no título para abri-lo. Lá dentro estão o relógio simulado e os botões **"Ver mensagens enviadas"** e **"Restaurar dados de demonstração"**.
- **Como entrar com um usuário:** na tela "Entrar", a tabela "Usuários de demonstração" tem um botão **"Usar"** em cada linha. Ele preenche o e-mail e a senha; depois, basta clicar em **"Entrar"**.
- **Como trocar de usuário:** clique em **"Sair"**, no canto direito do menu verde.
- **Como recomeçar do zero:** no fim da página, abra o painel "Modo demonstração". O botão **"Restaurar dados de demonstração"** apaga tudo o que foi feito e recria as consultas de exemplo, com datas a partir de hoje. Use-o depois da demonstração 3, que muda as consultas de Maria e de João.

As consultas de exemplo são marcadas para a **próxima segunda-feira** e a **terça-feira seguinte**, contadas a partir do dia em que o sistema foi aberto pela primeira vez (ou em que os dados foram restaurados).

### Demonstração 1: agendar uma consulta (UC01)

1. Entre como **Maria Santos**.
2. No menu verde, clique em **"Agendar consulta"**.
3. Em "Especialidade", escolha **Cardiologia**. Deixe "Profissional" em **"Qualquer profissional da especialidade"**.
4. Clique em **"Ver horários"**. Os horários livres aparecem agrupados por dia, 5 dias por vez; o botão **"Ver mais datas"** mostra os próximos.
5. Clique em qualquer horário.
6. Confira o resumo e clique em **"Confirmar agendamento"**.

**O que observar:**
- A mensagem "Consulta agendada com sucesso" e o comprovante, com o consultório escolhido pelo sistema e o número de protocolo.
- No menu, em **"Minhas consultas"**, a nova consulta aparece em "Próximas consultas".
- No fim da página, clique no título **"Modo demonstração"** para abrir o painel e, depois, em **"Ver mensagens enviadas"**: lá está o comprovante enviado a Maria. Ele traz data, horário e consultório, mas não a especialidade nem o profissional: o SRS proíbe enviar informações de saúde.

### Demonstração 2: horário retirado porque os consultórios estão lotados (UC01 E4)

Na próxima segunda-feira, às 07:00, os cinco consultórios já estão ocupados por consultas de exemplo. A pediatra Juliana Mendes atende nesse dia a partir das 07:00, mas não há consultório livre para ela nesse horário.

1. Entre como **Maria Santos** e clique em **"Agendar consulta"**.
2. Em "Especialidade", escolha **Pediatria**. Em "Profissional", escolha **Juliana Mendes**.
3. Clique em **"Ver horários"** e procure a próxima segunda-feira. Se ela não aparecer, clique em **"Ver mais datas"**.

**O que observar:** na segunda-feira, a lista começa às **07:30**. O horário das 07:00 não é oferecido.

### Demonstração 3: cancelar e reaproveitar a vaga (UC02 e RF07)

Maria tem Clínica Geral na próxima segunda, às 07:00. João tem Clínica Geral na terça seguinte, às 10:00. Quando Maria cancela, o sistema oferece a vaga a João, que pode antecipar a consulta.

**Parte A: Maria cancela**

1. Entre como **Maria Santos**.
2. No menu, clique em **"Minhas consultas"**.
3. Na consulta de **segunda-feira, 07:00 (Clínica Geral)**, clique em **"Cancelar consulta"**.
4. Confira os dados e clique em **"Confirmar cancelamento"**.

**O que observar:** a mensagem "Consulta cancelada com sucesso" e a lista dos próximos horários livres com o mesmo profissional.

**Parte B: João recebe a vaga e aceita**

5. Clique em **"Sair"** para desconectar Maria.
6. No fim da página, clique no título **"Modo demonstração"** para abrir o painel e, depois, clique em **"Ver mensagens enviadas"**. Essa tela simula as caixas de e-mail dos pacientes e não exige login.
7. Procure a mensagem **"Para: João Souza"**, com o assunto **"horário disponível para antecipar sua consulta"**, e clique no botão **"Ver horário disponível"**. Isso simula João abrindo o link no celular.
8. A tela mostra o horário que abriu e a consulta atual de João. Clique em **"Remarcar para este horário"**.

**Parte C: conferir o resultado**

9. Entre como **João Souza** e clique em **"Minhas consultas"**.

**O que observar:**
- Em "Próximas consultas": a nova consulta de João, na **segunda-feira às 07:00**, com a nota "Antecipada a partir da consulta de terça-feira...".
- Em "Histórico": a consulta de **terça-feira às 10:00**, com status "Cancelada" e a nota "Remarcada para segunda-feira...".
- No painel "Modo demonstração" → **"Ver mensagens enviadas"**: a confirmação da remarcação enviada a João.

### Demonstração 4: a recepção agenda, cadastra e cancela

**Parte A: agendar em nome de um paciente (UC01 A1)**

1. Entre como **Sandra Oliveira** (Recepcionista).
2. No menu, clique em **"Pacientes"**.
3. Na linha de **Rosa Batista**, clique em **"Agendar"**.
4. Repita os passos 3 a 6 da demonstração 1.

**O que observar:** o agendamento tem 4 etapas, e a primeira, "Paciente", já aparece concluída. O nome de Rosa aparece em todas as etapas.

**Parte B: paciente ainda não cadastrado (UC01 A2)**

1. Como Sandra, clique em **"Agendar consulta"** no menu.
2. Em "Nome ou CPF do paciente", digite **Carlos Teste** e clique em **"Buscar"**.
3. Aparece "Nenhum paciente encontrado." Clique em **"Cadastrar paciente"**.
4. Preencha nome, CPF (11 números), telefone (DDD + número) e e-mail, marque **"O paciente leu e aceitou a política de privacidade"** e clique em **"Cadastrar"**.

**O que observar:** o sistema volta sozinho para o agendamento, já com Carlos Teste escolhido. No painel "Modo demonstração" → **"Ver mensagens enviadas"**, está o e-mail para Carlos definir a própria senha.

**Parte C: cancelar por iniciativa da clínica (UC02 A2)**

1. Como Sandra, clique em **"Pacientes"** e, na linha de **Rosa Batista**, clique em **"Consultas"**.
2. Na consulta agendada na Parte A, clique em **"Cancelar consulta"**.
3. Em "Quem pede o cancelamento?", marque **"Iniciativa da clínica"**.
4. Clique em **"Confirmar cancelamento"** sem escrever o motivo.
5. Aparece "Informe o motivo do cancelamento." Escreva um motivo, por exemplo **"Consulta marcada por engano"**, e clique de novo em **"Confirmar cancelamento"**.

**O que observar:** no painel "Modo demonstração" → **"Ver mensagens enviadas"**, a mensagem de cancelamento para Rosa traz o motivo informado.

### Demonstração 5: retomar um agendamento interrompido (UC01 A3)

1. Entre como **Maria Santos** e clique em **"Agendar consulta"**.
2. Escolha uma especialidade e clique em **"Ver horários"**, mas não escolha nenhum horário.
3. No menu, clique em **"Início"**.
4. Clique de novo em **"Agendar consulta"**.

**O que observar:** aparece "Você tem um agendamento não concluído", com os botões **"Continuar de onde parei"**, que volta à lista de horários, e **"Começar de novo"**. As escolhas ficam guardadas por 30 minutos.

### Demonstração 6: feriados e expediente reduzido

1. Entre como **Maria Santos** e clique em **"Agendar consulta"**.
2. Escolha **Enfermagem** e clique em **"Ver horários"**.
3. Clique em **"Ver mais datas"** até chegar ao fim de dezembro.

**O que observar** (funciona enquanto o fim de dezembro estiver dentro dos próximos 60 dias): no dia **25/12** (Natal) não há horários. Em **24/12** e **31/12**, o último horário é **12:30**, porque a clínica fecha às 13h.

### Demonstração 7: segurança do acesso (RNF05)

**Bloqueio por tentativas inválidas**

1. Na tela "Entrar", digite `maria.santos@email.demo` e uma senha errada, e clique em **"Entrar"** 5 vezes.
2. Na quinta vez, aparece "Conta bloqueada por 15 minutos após 5 tentativas inválidas".
3. Mesmo com a senha certa (`demo1234`), o acesso continua bloqueado.
4. No fim da página, abra o painel **"Modo demonstração"** (clique no título) e clique em **"+1 hora"**. Agora a senha certa funciona.

**Sessão encerrada por inatividade**

1. Entre com qualquer usuário.
2. No fim da página, abra o painel **"Modo demonstração"** (clique no título) e clique em **"+1 hora"**. Isso simula uma hora sem nenhuma atividade.

**O que observar:** o sistema volta à tela "Entrar" com a mensagem "Sua sessão expirou. Entre novamente." No fim, clique em **"Voltar ao horário real"**.

### Demonstração 8: permissões por perfil (RF08)

1. Entre como **Maria Santos**. O menu mostra apenas "Início", "Agendar consulta", "Minhas consultas" e "Meus dados".
2. Na barra de endereço do navegador, troque o final do endereço por `#/pacientes` e aperte Enter.

**O que observar:** aparece "Você não tem permissão para esta operação." Cada perfil (Paciente, Recepcionista, Profissional de saúde e Gestor) vê apenas as suas funções.

## Modo demonstração

Um painel no fim de todas as telas (a faixa amarela tracejada, que abre ao clicar no título) reúne as ferramentas para demonstrar e testar o sistema:

- **Relógio simulado:** avança a data e a hora do sistema em 1 hora ou 1 dia. Permite testar, sem esperar, o bloqueio de 15 minutos, a expiração da sessão e, na versão 2.1, os lembretes de consulta.
- **Simular falha do Serviço de Mensagens:** faz todo envio falhar, para testar os fluxos de exceção (UC05 E5, UC01 E5, UC02 E4).
- **Mensagens enviadas:** caixa de saída do Serviço de Mensagens simulado (ver abaixo).
- **Restaurar dados de demonstração:** apaga tudo e recarrega o cenário inicial, com datas recalculadas.

### Serviço de Mensagens simulado

O SRS prevê um serviço externo de e-mail e SMS. Nesta versão, o envio é simulado: em vez de chegar ao paciente, cada mensagem é gravada numa caixa de saída, que a tela "Mensagens enviadas" exibe. Os links dentro das mensagens funcionam como se o paciente os abrisse no celular. As mensagens contêm apenas nome, contato, datas, horários e consultório, nunca informações de saúde (SRS, seção 2.3): nem a especialidade, nem o profissional.

## Como executar

**Online:** https://fredericonobre.github.io/medclient/

**Localmente:** o sistema usa módulos JavaScript (`import`/`export`), que os navegadores não carregam ao abrir o arquivo com duplo clique. É preciso um servidor local, por exemplo a extensão **Live Server** do VS Code (botão direito no `index.html` → "Open with Live Server").

## Requisitos implementados

| Requisito | Como foi atendido |
|---|---|
| RF01 / UC05 | Autocadastro com senha; cadastro pela Recepcionista sem senha, com link de definição de senha enviado por mensagem; aceite da política de privacidade registrado com data e hora; CPF único |
| RF02 / UC06 | Login por e-mail e senha; sessão por perfil; saída pelo botão "Sair" |
| RF03 / UC01 | Agendamento pelo paciente ou pela Recepcionista, em no máximo 4 telas: especialidade (e, se quiser, profissional), data e horário, resumo e comprovante. Horários exibidos dentro do funcionamento da clínica (segunda a sexta, 07h às 19h, exceto feriados nacionais; em 24/12 e 31/12, até as 13h), em consultas de 30 minutos |
| RF04 | Uma consulta por profissional e por consultório em cada horário; o paciente não pode ter duas consultas no mesmo horário; reserva exclusiva com a Web Locks API do navegador, que trata solicitações simultâneas em várias abas |
| RF06 / UC02 | Cancelamento pelo paciente (só as próprias consultas), pela Recepcionista ou pelo Gestor, a pedido do paciente ou por iniciativa da clínica (motivo obrigatório); solicitante, data e hora registrados; consulta mantida no histórico |
| RF07 | Após o cancelamento: sugestão dos próximos horários livres do profissional; aviso aos pacientes da mesma especialidade com consulta nos próximos 7 dias úteis; o primeiro que aceitar fica com o horário, o horário anterior dele é liberado (e oferecido de novo), e os demais são avisados |
| RF08 (parcial) | Matriz de permissões por perfil; menu e tela inicial mostram apenas as funções do perfil; acesso indevido exibe "Você não tem permissão para esta operação" |
| RNF05 | Senha com no mínimo 8 caracteres, letras e números; bloqueio por 15 minutos após 5 tentativas inválidas; sessão encerrada após 15 minutos sem atividade; senhas guardadas apenas como hash com salt |
| RNF06 (parcial) | Log de auditoria de logins, bloqueios, cadastros, agendamentos, cancelamentos, remarcações, consultas a dados de pacientes e acessos negados (a tela de consulta ao log vem na versão 2.1) |
| RNF07 | Textos com no mínimo 16 px, botões e links com no mínimo 44 × 44 px, contraste mínimo de 4,5:1; agendamento em até 4 telas |
| RNF09 (parcial) | Agendamento interrompido pode ser retomado em até 30 minutos, inclusive depois de a sessão expirar |
| RNF10 | Layout responsivo; nas telas estreitas, as tabelas viram cartões, sem rolagem horizontal em 360 px |

### Fluxos dos casos de uso

| Caso de uso | Fluxo principal | Alternativos | Exceção |
|---|---|---|---|
| UC01 Agendar Consulta | Implementado | A1, A2, A3, A4 | E1 a E7 |
| UC02 Cancelar Consulta | Implementado | A1, A2, A4 (A3 depende do UC04, na versão 2.1) | E1 a E6 |
| UC05 Cadastrar Paciente | Implementado | A1, A3 | E1 a E6 |

## Do diagrama de classes ao código

As classes do modelo seguem a Figura 2 do SRS, com os mesmos nomes de classes, atributos e métodos.

| Classe (SRS) | Arquivo | Métodos implementados |
|---|---|---|
| Usuario (abstrata) | `js/modelo/usuario.js` | `bloquearAcesso`, `autenticar`, `alterarSenha` |
| Paciente | `js/modelo/paciente.js` | `aceitarPoliticaPrivacidade`, `possuiConsultaNoHorario` |
| UsuarioInterno | `js/modelo/usuario-interno.js` | `alterarPerfil` |
| ProfissionalSaude | `js/modelo/profissional-saude.js` | `verificarDisponibilidade`, `adicionarHorario` |
| Perfil | `js/modelo/perfil.js` | `possuiPermissao`, `concederPermissao` |
| Especialidade | `js/modelo/especialidade.js` | `possuiProfissionalDisponivel`, `incluirProfissional` |
| Consultorio | `js/modelo/consultorio.js` | `estaLivre` |
| HorarioAtendimento | `js/modelo/horario-atendimento.js` | `contem` |
| Consulta | `js/modelo/consulta.js` | `cancelar`, `remarcar`, `confirmar`, `registrarComparecimento` |
| StatusConsulta (enumeração) | `js/modelo/status-consulta.js` | — |
| Lembrete | Versão 2.1 | `tokenValido`, `enviar`, `registrarResposta` |

Relacionamentos no código:

- **Generalização:** `Paciente` e `UsuarioInterno` estendem `Usuario` (`extends`); `ProfissionalSaude` estende `UsuarioInterno`. `Usuario` recusa ser criada diretamente, como classe abstrata.
- **Composição** (`ProfissionalSaude` define `HorarioAtendimento`): os horários são guardados dentro do próprio profissional.
- **Agregação** (`Especialidade` reúne `ProfissionalSaude`): a especialidade guarda apenas os identificadores dos profissionais, que existem por conta própria.
- **Associações** (`Usuario` possui `Perfil`; `Consulta` com `Paciente`, `ProfissionalSaude`, `Consultorio` e `Especialidade`): guardadas como identificadores.
- **Associação reflexiva** (`Consulta` é remarcada para `Consulta`): `remarcadaParaId` na consulta original e `originadaDeId` na nova.

## Decisões de implementação

- **O modelo não acessa o armazenamento.** Métodos que dependem das consultas, como `verificarDisponibilidade(dataHora)`, recebem a lista de consultas como segundo parâmetro. Assim, as classes do diagrama não dependem do localStorage.
- **Senhas:** PBKDF2 com SHA-256, salt aleatório de 16 bytes e 600 mil iterações, pela Web Crypto API do navegador. O SRS cita bcrypt e Argon2 como exemplos; o PBKDF2 atende ao mesmo requisito (hash com salt) sem biblioteca externa.
- **E-mail único:** o login é feito por e-mail (RF02), então dois usuários não podem ter o mesmo e-mail. O SRS não declara essa regra explicitamente.
- **Link de definição de senha:** de uso único. O SRS não define prazo de validade para esse link.
- **"Qualquer profissional":** ao escolher só a especialidade, cada horário aparece uma vez e fica com o primeiro profissional livre, em ordem alfabética. Os horários são exibidos para os próximos 60 dias, 5 dias por vez.
- **Feriados:** a clínica não atende nos feriados nacionais (1º/1, Sexta-feira Santa, 21/4, 1º/5, 7/9, 12/10, 2/11, 15/11, 20/11 e 25/12). Carnaval e Corpus Christi são pontos facultativos e não entram; feriados municipais também não. Em 24/12 e 31/12, o atendimento vai só até as 13h (última consulta às 12:30). O SRS não trata de feriados nem de expediente reduzido.
- **Consultório:** alocado automaticamente no momento da confirmação, o primeiro livre em ordem numérica.
- **Horários vagos (RF07):** são avisados os pacientes cuja consulta é **depois** do horário liberado, para que possam antecipá-la. O SRS não define esse critério.
- **Datas:** guardadas como texto no formato ISO (o localStorage só armazena texto). O dia da semana segue o padrão do JavaScript (0 = domingo, 1 = segunda-feira).
- **Visibilidade:** os atributos privados do diagrama (`-`) são públicos no código. Os campos privados do JavaScript (`#campo`) não são gravados pelo `JSON.stringify`, o que exigiria conversão manual de cada classe.

## Limitações desta versão

Todo o sistema roda no navegador, sem servidor. Por isso:

- **O controle de acesso é simulado.** Quem abrir as ferramentas de desenvolvedor do navegador pode alterar o localStorage. Num sistema real, as regras de acesso ficariam no servidor.
- **Os dados ficam em cada navegador.** O que é cadastrado no Chrome não aparece no Safari, nem em outro computador. Por isso, a disputa por um mesmo horário (RF04) só acontece entre abas do mesmo navegador.

Situação de cada requisito não funcional:

| RNF | Situação nesta versão |
|---|---|
| RNF01 Tempo de resposta | Não verificado: o volume do SRS (20 mil pacientes) exige servidor e banco de dados |
| RNF02 Capacidade de carga | Não aplicável: não há usuários simultâneos num sistema que roda em cada navegador |
| RNF03 Disponibilidade | Depende da hospedagem (GitHub Pages) |
| RNF04 Criptografia | Parcial: o GitHub Pages usa HTTPS (TLS); não há criptografia em repouso (AES-256) no localStorage |
| RNF05 Autenticação e sessão | Atendido |
| RNF06 Controle de acesso e auditoria | Parcial: perfis e log implementados, mas sem proteção de servidor |
| RNF07 Usabilidade para idosos | Atendido nos critérios mensuráveis de tela (texto, contraste, tamanho dos botões, número de telas) |
| RNF08 Usabilidade para funcionários | Depende de teste com usuários |
| RNF09 Tolerância a falhas | Parcial: retomada do agendamento implementada; cópias de segurança dependem de servidor |
| RNF10 Portabilidade | Atendido (telas de 360, 768 e 1366 px) |
| RNF11 Manutenibilidade | Requisito de processo, fora do escopo do código |

## Estrutura dos arquivos

```
medclient/
├── index.html                  # Estrutura da página e templates das telas
├── style.css                   # Identidade visual, acessibilidade e responsividade
├── README.md
└── js/
    ├── main.js                 # Ponto de entrada
    ├── modelo/                 # Classes do diagrama de classes (SRS, Figura 2)
    ├── dados/
    │   ├── repositorio.js      # Leitura e gravação no localStorage
    │   └── dados-demonstracao.js
    ├── servicos/               # Regras de negócio e serviços
    │   ├── agendamento.js      # Horários livres, agendamento e retomada
    │   ├── cancelamento.js     # Cancelamento, horários vagos e remarcação
    │   ├── calendario.js       # Feriados e expediente reduzido
    │   ├── autenticacao.js     # Login, bloqueio e definição de senha
    │   ├── pacientes.js        # Cadastro de pacientes
    │   ├── sessao.js           # Sessão e permissões
    │   ├── auditoria.js        # Log de auditoria
    │   ├── mensagens.js        # Serviço de Mensagens simulado
    │   ├── relogio.js          # Relógio simulado
    │   └── seguranca.js        # Hash de senhas
    ├── telas/                  # Uma tela por arquivo, roteador e menu
    └── util/                   # Funções auxiliares de interface e formatação
```

## Autor

[fredericonobre](https://github.com/fredericonobre)
