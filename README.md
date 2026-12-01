# Software Educacional para o Ensino de Compiladores

Aplicação web educacional para apoiar estudantes na compreensão das etapas iniciais de compilação. A versão desta etapa implementa análise léxica, análise sintática descendente recursiva, construção de uma Árvore Sintática Abstrata (AST) e análise semântica para um subconjunto didático de C.

## Objetivo da versão atual

O estudante pode escrever, editar ou carregar um exemplo em C e solicitar a análise. O frontend envia o código ao backend; o scanner produz tokens, o parser verifica a estrutura gramatical e, quando a sintaxe é válida, constrói uma AST apresentada hierarquicamente na interface. A análise semântica percorre essa AST e resolve os identificadores.

A Etapa 5 acrescenta análise semântica, tabela de símbolos, escopos e vínculos entre código, tokens e AST.

## Linguagem analisada: C

C foi escolhida por ser recorrente na formação em Computação e permitir relacionar exemplos conhecidos de programação aos conceitos de compiladores.

### Subconjunto léxico suportado

| Categoria | Regra ou exemplos reconhecidos |
| --- | --- |
| Palavras reservadas | int, if, else, while, return |
| Identificadores | Começam com letra ou _. Podem conter letras, dígitos e _, como numero, resultado e _x1 |
| Literais inteiros | Sequências de dígitos, como 0, 10 e 42 |
| Operadores | +, -, *, /, =, ==, !=, >, <, >=, <=, !, &&, || |
| Delimitadores | (, ), {, }, [, ], ; e , |
| Comentários | // comentário e /* comentário */ |
| Espaços em branco | São ignorados e não geram tokens |
| Caracteres inválidos | Geram erro léxico com caractere, linha, coluna e mensagem didática |

Literais reais, strings, caracteres, diretivas de pré-processador, ponteiros, funções, vetores e outros recursos de C ficam fora do escopo atual.

## Como o scanner foi implementado

O scanner foi implementado em TypeScript no arquivo backend/src/scanner.ts, sem dependência externa. Ele percorre o código-fonte caractere a caractere, agrupa lexemas e produz:

- tokens com tipo, lexema, linha e coluna;
- erros léxicos acumulados, sem interromper a análise;
- tratamento para comentários de linha e bloco;
- mensagens para caracteres não reconhecidos, números malformados e comentários de bloco não fechados.

A implementação manual é adequada ao objetivo educacional porque permite associar diretamente o código digitado pelo estudante à lista de tokens exibida pela aplicação.

## Análise sintática e AST

O parser está implementado em `backend/src/parser.ts` por meio de descida recursiva. Cada função representa um nível da gramática documentada em `docs/gramatica.md`. A precedência, da maior para a menor, é: operadores unários, multiplicação/divisão, adição/subtração, relacionais, igualdade, AND lógico e OR lógico. Operadores binários de um mesmo nível são associativos à esquerda.

A AST utiliza nós com tipo, atributos, posições inicial/final e lista de filhos. São representadas declarações de variáveis inteiras, atribuições, blocos, condicionais `if/else`, repetição `while`, comandos `return`, identificadores, literais e expressões unárias/binárias.

**Tratamento de erros:** o parser só é executado quando não há erros léxicos. Essa decisão evita analisar uma sequência de tokens incompleta ou ambígua. Erros léxicos e sintáticos são retornados separadamente. O parser informa o primeiro erro sintático encontrado e sua linha/coluna; recuperação para múltiplos erros sintáticos ainda não foi implementada.

A AST é exibida na interface como um diagrama de blocos expansível, permitindo explorar os nós e seus atributos. A etapa semântica só é executada com AST válida. Consulte a tabela de símbolos e os diagnósticos semânticos.

## Etapa 5 — Análise semântica e laboratório visual

Uma passada manual em TypeScript percorre a AST com uma pilha de escopos. Identificadores usados sem declaração anterior e redeclarações no mesmo escopo geram diagnósticos com posição, regra e sugestão. Sombreamento é permitido; a tabela mantém os símbolos de todos os escopos. O subconjunto possui apenas int; operações relacionais e lógicas também produzem int e condições inteiras são aceitas como em C. Não se implementam funções, outros tipos nem análise de inicialização por fluxo.

**Diferencial proposto:** seleção cruzada por ID de símbolo entre código, tokens, AST e tabela de símbolos, com cores, contornos, rótulos e posições. O estudante pode explorar o exemplo de sombreamento e clicar nas duas declarações de x para distinguir seus usos. Trata-se de uma proposta didática, não de uma alegação de ineditismo ou eficácia comprovada.

- [Escopo, estratégia, contrato, fluxograma e proposta para o artigo](docs/semantica.md)
- [Plano de testes da Etapa 5](docs/plano-testes-etapa-5.md)
- [Registro de testes](docs/registro-testes.md)

## Exploração visual e minigame

A AST é desenhada em blocos conectados por linhas, com categorias visuais para estrutura, comandos, operações e valores. A árvore permite zoom de 15% a 200%, ajuste ao espaço visível, arraste/rolagem, ampliação da área de trabalho, expansão e recolhimento de ramos. Cada bloco abre um painel com função didática, atributos, posição, filhos e vínculo semântico quando existente, preservando a seleção cruzada com o código e os símbolos.

No menu **Caça ao Símbolo · Desafios**, há 48 perguntas de escolha única, quatro módulos de 12: léxica, sintática, semântica e integração. O aluno pode jogar um módulo ou todos, recebe explicação imediata, vê o progresso, revisa as respostas ao final e pode enviar exemplos ao laboratório sem perder a sessão. Não é necessário login; a pontuação fica apenas na memória da página. As questões são originais, alinhadas ao subconjunto suportado, e não medem aprendizagem de forma validada.

- [Guia da AST interativa e do minigame](docs/experiencia-didatica.md)

## Documentação da Etapa 4

- [Gramática do subconjunto de C](docs/gramatica.md)
- [Fluxograma do processamento (documentação)](docs/fluxograma-etapa-4.md)
- [Fluxograma em SVG para o artigo](docs/fluxograma-etapa-4.svg)
- [Plano de testes](docs/plano-testes-etapa-4.md)
- [Registro de testes e validações](docs/registro-testes.md)

## Tecnologias

- Frontend: React + TypeScript + Vite
- Backend: Node.js + Express + TypeScript
- Testes: Vitest, Testing Library e Supertest
- Containers: Docker e Docker Compose

## Estrutura do projeto

~~~text
Software-Edu-Compiladores/
├── frontend/          # Interface, exemplos e testes de interface
├── backend/           # API, scanner, parser, AST e testes unitários
├── docs/              # Gramática, fluxograma e registro de testes
├── docker-compose.yml # Orquestra frontend e backend
└── README.md
~~~

## Pré-requisitos

- Docker 24 ou superior
- Docker Compose v2 ou superior

Verifique a instalação:

~~~bash
docker --version
docker compose version
~~~

## Como executar

Na raiz do projeto, execute:

~~~bash
docker compose up --build
~~~

Depois, acesse http://localhost:5173 no navegador.

Para encerrar:

~~~bash
docker compose down
~~~

## Como usar a interface

1. Escolha um exemplo ou escreva um trecho do subconjunto de C.
2. Edite o código livremente no editor.
3. Clique em Analisar código.
4. Leia a explicação de token e lexema, a contagem por categoria e a tabela gerada.
5. Se a análise léxica e sintática for válida, explore a AST hierárquica, expandindo os nós para consultar tipos, atributos e posições.
6. Caso existam erros, consulte a seção correspondente: erros léxicos e sintáticos são apresentados separadamente, com localização e orientação de correção.

A numeração de linhas e a coloração do editor facilitam a leitura, mas a classificação exibida nos resultados é produzida pelo scanner do backend.

### Exemplos disponíveis

| Exemplo | Construção demonstrada |
| --- | --- |
| Declaração de variável | int numero = 10; |
| Operação aritmética | int resultado = 10 + 5; |
| Comparação condicional | if (resultado >= 10) { return; } |
| Repetição | int contador = 3; while (contador > 0) { contador = contador - 1; } |

## Comunicação entre frontend e backend

Ao clicar no botão, o frontend envia uma requisição POST para:

~~~text
http://localhost:3000/api/analisar
~~~

Corpo da requisição:

~~~json
{ "codigo": "int numero = 10;" }
~~~

Resposta para uma análise bem-sucedida (exemplo para o código \`int x;\`):

~~~json
{
  "sucesso": true,
  "message": "Análises léxica, sintática e semântica concluídas. Explore os resultados.",
  "tokens": [
    { "tipo": "PALAVRA_RESERVADA", "lexema": "int", "linha": 1, "coluna": 1 },
    { "tipo": "IDENTIFICADOR", "lexema": "x", "linha": 1, "coluna": 5 },
    { "tipo": "DELIMITADOR", "lexema": ";", "linha": 1, "coluna": 6 }
  ],
  "erros": [],
  "lexico": { "sucesso": true, "tokens": [
    { "tipo": "PALAVRA_RESERVADA", "lexema": "int", "linha": 1, "coluna": 1 },
    { "tipo": "IDENTIFICADOR", "lexema": "x", "linha": 1, "coluna": 5 },
    { "tipo": "DELIMITADOR", "lexema": ";", "linha": 1, "coluna": 6 }
  ], "erros": [] },
  "sintatico": {
    "sucesso": true,
    "executada": true,
    "ast": {
      "tipo": "PROGRAMA", "linha": 1, "coluna": 1,
      "linhaFinal": 1, "colunaFinal": 6, "atributos": {},
      "filhos": [{
        "tipo": "DECLARACAO_VARIAVEL", "linha": 1, "coluna": 1,
        "linhaFinal": 1, "colunaFinal": 6,
        "atributos": { "tipoDado": "int", "nome": "x" }, "filhos": []
      }]
    },
    "erros": []
  },
  "semantico": {
    "sucesso": true, "executada": true,
    "tabelaSimbolos": [{ "id": "s1", "nome": "x", "tipo": "int", "escopo": "global", "linha": 1, "coluna": 5, "inicializado": false, "sombreia": null }],
    "referencias": [{ "simboloId": "s1", "nome": "x", "papel": "declaracao", "linha": 1, "coluna": 5, "comprimento": 1, "noTipo": "DECLARACAO_VARIAVEL", "noLinha": 1, "noColuna": 1 }],
    "erros": []
  }
}
~~~

Quando existem erros léxicos, o endpoint responde com HTTP 422, sucesso igual a false, os tokens reconhecidos e a lista de erros. Nesse caso, `sintatico.executada` será `false`, e o parser não será chamado. Quando a análise léxica termina sem erros, `sintatico.executada` será `true`; a propriedade `sintatico` conterá `sucesso`, `ast` e `erros` sintáticos. Se a sintaxe estiver incorreta, a API retorna HTTP 422 e `ast: null`.

~~~json
{
  "sucesso": false,
  "message": "A análise encontrou erros léxicos. A análise sintática não foi executada.",
  "tokens": [],
  "erros": [
    {
      "tipo": "ERRO_LEXICO",
      "lexema": "@",
      "linha": 1,
      "coluna": 5,
      "mensagem": "Caractere não reconhecido: '@'. Verifique se ele faz parte do subconjunto de C suportado."
    }
  ]
}
~~~

Os campos de compatibilidade das etapas anteriores são preservados. O exemplo léxico acima é abreviado: a resposta completa inclui lexico, sintatico e semantico. O objeto semantico contém executada, sucesso, tabelaSimbolos, referencias e erros. Em erro léxico ou sintático, executada=false e as listas ficam vazias. Em erro semântico, HTTP 422, a AST e os tokens são preservados, a tabela pode ser parcial e erros inclui regra, linha, coluna, mensagem e sugestao. HTTP 200 significa sucesso nas três fases. Detalhes em [docs/semantica.md](docs/semantica.md).

Para campo ausente, texto inválido, código vazio ou acima de 4000 caracteres/600 tokens/48 níveis de aninhamento, o backend retorna HTTP 400, com as três fases nulas.

## Testes automatizados

Os testes cobrem:

- scanner: palavras reservadas, identificadores, inteiros, operadores, delimitadores, comentários, posições e erros léxicos;
- endpoint: retorno de tokens, retorno de erros, validação de entrada e regressão de /api/hello;
- parser: declarações, precedência e associatividade, comandos, blocos, AST e diagnósticos sintáticos;
- endpoint: contrato de resposta para sucesso, erros léxicos, erros sintáticos e validação de entrada;
- interface: exemplos, tabela de tokens, separação de erros, visualização da AST e numeração dinâmica;
- regressão: os testes das Etapas 1 e 2 continuam incluídos.

Execute os testes em terminais separados:

~~~bash
cd backend
npm ci
npm test
~~~

~~~bash
cd frontend
npm ci
npm test
npm run build
~~~

Consulte `docs/plano-testes-etapa-4.md` para os cenários sintáticos e `docs/registro-testes.md` para os resultados registrados. O fluxograma do processamento está em `docs/fluxograma-etapa-4.md`.

## Testes de integração da Etapa 5

Com os serviços Docker ativos, execute na raiz:

~~~bash
node scripts/verificar-etapa5.mjs
~~~

O GitHub Actions executa as suítes de scanner, parser, semântica, API e frontend, o build e a verificação TypeScript, além do smoke test Docker. A execução manual no navegador deve ser registrada separadamente. Confira [Actions](https://github.com/Perezz21/Software-Edu-Compiladores/actions).

## Teste manual da API

Com os contêineres em execução:

~~~bash
curl -X POST http://localhost:3000/api/analisar \
  -H "Content-Type: application/json" \
  -d "{\"codigo\":\"int numero = 10;\"}"
~~~

Para observar um erro léxico:

~~~bash
curl -X POST http://localhost:3000/api/analisar \
  -H "Content-Type: application/json" \
  -d "{\"codigo\":\"int @numero = 10;\"}"
~~~

## Limitações conhecidas e próxima etapa

- O sistema não executa programas em C.
- Literais reais, strings, caracteres, funções, chamadas, parâmetros, `for`, vetores, ponteiros e pré-processador não fazem parte da gramática atual.
- O parser reporta o primeiro erro sintático e não realiza recuperação para continuar a análise.
- A semântica cobre declaração anterior, redeclaração, escopos e resolução dos tipos do domínio int; não inclui análise de fluxo de inicialização nem funções.
- A AST isolada representa a sintaxe; a tabela de símbolos e os diagnósticos da Etapa 5 representam a análise semântica. A Etapa 6 poderá ampliar a representação e a experiência didática.

**Ajustes da interface:** os exemplos agora ficam em um seletor dentro do editor; os painéis de código e resultados ocupam duas colunas e a AST tem uma área própria. A tela ampliada ajusta e centraliza a árvore automaticamente. Selecionar um nó destaca apenas sua ocorrência representativa; os vínculos completos de um símbolo são acessados pela tabela ou pelo botão específico no inspetor.
