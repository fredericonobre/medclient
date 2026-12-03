# MedClient — Cadastro de Pacientes

Aplicação web de página única (SPA) para cadastro e gerenciamento de pacientes de uma clínica médica, com CRUD completo e persistência no `localStorage` do navegador.

Projeto final de **Programação Web** — TADS, IFPR Cascavel. Baseado na Especificação de Requisitos de Software (SRS) do MedClient, elaborada na disciplina de Engenharia de Software.

**Acesse:** https://fredericonobre.github.io/medclient/

## Funcionalidades

- [x] Cadastrar paciente (Create)
- [x] Listar pacientes em tabela (Read)
- [x] Editar paciente (Update)
- [x] Excluir paciente, com confirmação (Delete)
- [x] Persistência no localStorage
- [x] Preenchimento automático de endereço pelo CEP (API ViaCEP)
- [x] Resumo com total de pacientes e idade média
- [ ] Testes automatizados end-to-end (Playwright + Python)

## Regras de validação

| Campo | Regra |
|---|---|
| Nome completo | Obrigatório, mínimo de 3 caracteres |
| CPF | Obrigatório, 11 dígitos, **único** no cadastro |
| Data de nascimento | Obrigatória, entre 01/01/1900 e a data de hoje |
| E-mail | Obrigatório, formato de e-mail válido |
| Telefone | Obrigatório, DDD + número (10 ou 11 dígitos) |
| CEP | Obrigatório, 8 dígitos, deve existir na base do ViaCEP |
| Rua e bairro | Obrigatórios; preenchidos pelo CEP e editáveis |
| Número | Obrigatório, maior ou igual a 1 |
| Cidade e UF | Preenchidas apenas pelo CEP (somente leitura) |

CPF, telefone e CEP são armazenados como texto, para preservar zeros à esquerda.

## Tecnologias

- HTML5 semântico (`header`, `main`, `section`, `form`, `fieldset`, `footer`)
- Validação nativa de formulários (`required`, `pattern`, `type="email"`, `type="number"`, `min`/`max`)
- CSS3 com Grid (formulário) e Flexbox (layout e botões), responsivo
- JavaScript moderno (ES6+) e manipulação do DOM
- localStorage com `JSON.stringify()` e `JSON.parse()`
- API pública ViaCEP, consumida com `fetch()`

## Como funciona

**Dados.** Cada paciente é um objeto guardado em um array. O array inteiro é salvo no localStorage, na chave `medclient_pacientes`, a cada alteração, e carregado ao abrir a página.

```javascript
{
  id: 1764619200000,          // Date.now(), identificador único
  nome: "Maria Silva",
  cpf: "01234567890",
  nascimento: "1990-05-10",
  email: "maria@exemplo.com",
  telefone: "45999998888",
  cep: "85810000",
  logradouro: "Rua Paraná",
  numero: "100",
  bairro: "Centro",
  cidade: "Cascavel",
  uf: "PR"
}
```

**Métodos de array utilizados:**

| Método | Uso |
|---|---|
| `.forEach()` | Renderiza as linhas da tabela |
| `.filter()` | Exclui um paciente |
| `.map()` | Atualiza um paciente editado |
| `.reduce()` | Calcula a idade média |
| `.some()` | Verifica se o CPF já existe |
| `.find()` | Localiza o paciente a editar ou excluir |

**Criar e editar no mesmo formulário.** Um campo oculto guarda o `id` do paciente em edição. Vazio, o envio cria um paciente novo; preenchido, atualiza o existente.

## Estrutura dos arquivos

```
medclient/
├── index.html   # Estrutura da página e formulário
├── style.css    # Layout, responsividade e estados visuais
├── script.js    # CRUD, localStorage e consulta ao ViaCEP
└── README.md
```

## Como executar

**Online:** acesse https://fredericonobre.github.io/medclient/

**Localmente:**

1. Clone o repositório:
   ```bash
   git clone https://github.com/fredericonobre/medclient.git
   ```
2. Abra o arquivo `index.html` no navegador.

A consulta de CEP exige conexão com a internet.

## Casos de teste

Casos verificados manualmente, com base nas técnicas de partição de equivalência e análise de valor-limite.

| # | Cenário | Entrada | Resultado esperado |
|---|---|---|---|
| CT01 | Cadastro válido | Todos os campos corretos | Paciente aparece na tabela |
| CT02 | Persistência | Cadastrar e recarregar a página | Paciente continua na tabela |
| CT03 | CPF duplicado | CPF de um paciente já cadastrado | Cadastro recusado com mensagem |
| CT04 | Editar mantendo o CPF | Alterar o telefone de um paciente | Alteração salva |
| CT05 | Editar com CPF de outro | Trocar pelo CPF de outro paciente | Edição recusada com mensagem |
| CT06 | CPF no limite | 10, 11 e 12 dígitos | Apenas 11 dígitos são aceitos |
| CT07 | CEP inexistente | `00000000` | Mensagem "CEP não encontrado" |
| CT08 | CEP de código único | CEP de cidade sem logradouro | Cidade e UF preenchidas; foco vai para a rua |
| CT09 | Salvar sem CEP consultado | CEP inválido, cidade vazia | Cadastro bloqueado com mensagem |
| CT10 | Data no limite | Data de amanhã; 31/12/1899 | Ambas recusadas |
| CT11 | Exclusão | Excluir e confirmar | Paciente removido, inclusive após recarregar |
| CT12 | Texto com HTML | Nome `<b>Teste</b>` | Exibido como texto, sem formatação |
| CT13 | Responsividade | Tela de 375 px | Campos empilhados; tabela rola na horizontal |

## Melhorias futuras

- Testes automatizados end-to-end com Playwright e Python
- Máscaras de exibição para CPF e telefone
- Validação dos dígitos verificadores do CPF
- Backend com banco de dados (MySQL), substituindo o localStorage

## Autor

[fredericonobre](https://github.com/fredericonobre)
