# Etapa 5 — Análise semântica

## Escopo e decisão de projeto

O subconjunto de C das Etapas 3 e 4 permanece inalterado. A análise percorre a AST em TypeScript, manualmente, numa única passada em ordem de fonte. Não reexecuta o scanner ou o parser. Tokens são usados somente para localizar o nome da declaração com precisão (o nó de declaração começa em `int`). A análise não executa o código.

| Regra | Comportamento |
| --- | --- |
| IDENTIFICADOR_NAO_DECLARADO | Exige declaração anterior no escopo corrente ou externo, para leituras e destinos de atribuição, inclusive em expressões, condições e retornos. A declaração entra no escopo antes de analisar seu inicializador. |
| REDECLARACAO | Proíbe nova declaração com o mesmo nome no mesmo escopo. Mantém o primeiro símbolo. |
| Escopos | Cada bloco abre um escopo; ao sair, a busca volta aos escopos externos. Nomes iguais em blocos irmãos são independentes. |
| Sombreamento | Um bloco interno pode declarar o mesmo nome de um escopo externo; a resolução escolhe o símbolo mais interno e registra qual símbolo é sombreado. |
| Tipos e expressões | Todos os valores admitidos pela gramática são inteiros. A passagem infere int para literais, identificadores resolvidos e operações aritméticas, relacionais e lógicas com operandos válidos. Condições inteiras são permitidas: zero é falso e valores não nulos são verdadeiros em C. Tipo desconhecido por nome não declarado não gera diagnóstico derivado. |

Não há tipos reais/strings/booleanos separados, funções, parâmetros, verificação de retorno de função, coerções entre tipos, verificação de inicialização por fluxo de controle, avaliação de constantes, divisão por zero em execução ou análise de alcance. A compatibilidade de tipos é trivial no domínio int; não há casos sintaticamente válidos de incompatibilidade entre tipos distintos. O campo inicializado indica somente a presença de um inicializador da declaração com expressão semanticamente reconhecida, não o estado em tempo de execução. A instrução return é mantida como trecho didático; seus operandos são analisados, sem inventar um contexto de função.

## Estruturas e percurso

A pilha começa com o escopo global. Cada escopo contém um Map de nome para símbolo. A busca percorre a pilha do mais interno para o mais externo. Ao encontrar uma declaração, registra-se um ID sequencial estável dentro daquela análise; ao encontrar uso, associa-se ao ID resolvido, não ao texto do nome. A lista de símbolos preserva as declarações de escopos já fechados para apresentação. A lista de referências inclui declaração, leitura e escrita, a posição precisa e o tipo/posição inicial do nó da AST. Um ID nulo significa vínculo não resolvido (inclui redeclaração rejeitada). O parser e a AST permanecem inalterados.

Campos de símbolo: id, nome, tipo, escopo, linha, coluna (posição do identificador), inicializado e sombreia (ID externo ou null). Escopos de bloco recebem número e posição de abertura. A tabela é agrupada por escopo na interface. Diagnósticos independentes são acumulados; erros léxicos/sintáticos interrompem as fases dependentes.

Exemplo:

```c
int x = 10;
{
  int x = 20;
  x = x + 1;
}
x = x + 5;
```

A tabela tem s1 (global, L1:C5) e s2 (bloco 1, L3:C7, sombreia s1). Os usos internos resolvem s2 e o último comando resolve s1.

## Contrato de comunicação

POST /api/analisar mantém sucesso, message, tokens, erros (léxicos), lexico e sintatico. Acrescenta semantico: { executada, sucesso, tabelaSimbolos, referencias, erros }. Para entrada inválida HTTP 400, lexico, sintatico e semantico são null. Para erro léxico ou sintático, HTTP 422, semantico.executada=false, sucesso=false e listas vazias. Para erro semântico, HTTP 422, AST e tokens são mantidos, a tabela é parcial e os diagnósticos incluem regra, posição, comprimento, mensagem, sugestao e identificação do nó. Para sucesso HTTP 200, as três fases foram concluídas. A API limita o código a 4000 caracteres, 600 tokens e 48 níveis de aninhamento por análise; mensagens de limite retornam 400.

Exemplo de retorno da propriedade semantico para `int x = 1;`:

```json
{
  "executada": true,
  "sucesso": true,
  "tabelaSimbolos": [
    {"id":"s1","nome":"x","tipo":"int","escopo":"global","linha":1,"coluna":5,"inicializado":true,"sombreia":null}
  ],
  "referencias": [
    {"simboloId":"s1","nome":"x","papel":"declaracao","linha":1,"coluna":5,"comprimento":1,"noTipo":"DECLARACAO_VARIAVEL","noLinha":1,"noColuna":1}
  ],
  "erros": []
}
```

Para `int x = 10; total = x + 5;`, o scanner e parser têm sucesso, mas a semântica informa IDENTIFICADOR_NAO_DECLARADO em L1:C13 (total), sugere declaração anterior e preserva o símbolo x. Para `int x; int x;`, REDECLARACAO na segunda declaração.

## Experiência didática e novidade candidata

O laboratório apresenta as fases léxica (ciano), sintática (violeta) e semântica (âmbar), com rótulos e estados textuais. No mapa de relações, na tabela de tokens, na AST e na tabela de símbolos, o estudante seleciona um elemento e visualiza seus vínculos por contornos coloridos, IDs e posição; símbolos homônimos em escopos distintos permanecem independentes. Diagnósticos são selecionáveis e levam à posição no editor. A seleção é invalidada quando o código muda. Cores não são o único meio de identificação. O recurso constitui uma proposta de diferencial educacional; não demonstra superioridade nem ineditismo sem comparação bibliográfica e avaliação empírica.

Pergunta para avaliação por pares (Likert de 1 a 5): "A conexão visual entre o código, a AST e a tabela de símbolos ajudou você a distinguir declarações e usos de variáveis em escopos diferentes?"

Registro para Materiais e Métodos do artigo: "A análise semântica utiliza uma passagem sobre a AST e uma pilha de dicionários de escopo. Identificadores são associados a IDs e localizações do código-fonte. A interface reúne tokens, AST, símbolos e diagnósticos, com seleção cruzada baseada nos vínculos de declaração. O recurso será avaliado quanto à clareza e utilidade didática; não se presume ganho de aprendizagem nem exclusividade em relação à literatura."

## Fluxograma

```mermaid
flowchart TD
  A[Entrada de código] --> B[Validação da entrada]
  B --> C[Scanner / tokens]
  C --> D{Erros léxicos?}
  D -- Sim --> R[Apresentar resultados e diagnósticos]
  D -- Não --> E[Parser / AST]
  E --> F{Erros sintáticos?}
  F -- Sim --> R
  F -- Não --> G[Semântica / pilha de escopos]
  G --> H[Tabela de símbolos, referências e diagnósticos]
  H --> R
  R --> I[Interface / seleção cruzada]
```

## Demonstração e verificação

1. Execute docker compose up --build, acesse http://localhost:5173.
2. Selecione "Escopos e sombreamento", analise e clique em cada x na tabela de símbolos. Confira os vínculos diferentes e as posições.
3. Selecione "Identificador não declarado", analise e clique no diagnóstico; confira a regra, sugestão e AST preservada.
4. Selecione "Redeclaração", "Erro léxico" e "Erro sintático". Confirme a etapa de erro e as fases não executadas.
5. Execute os testes automatizados em backend/frontend com npm ci e npm test; execute npx tsc --noEmit no backend e npm run build no frontend.
6. Com Docker ativo, execute node scripts/verificar-etapa5.mjs na raiz. O workflow da main executa as mesmas verificações de regressão e o smoke test Docker.

Os resultados observados devem ser conferidos no GitHub Actions; a execução manual em navegador e a avaliação por pares não são substituídas por testes automatizados. A Etapa 6 poderá ampliar a representação semântica e a experiência didática.

## Ideia futura de minigame (não implementado)

"Caça ao símbolo": o estudante recebe um trecho com blocos aninhados e deve selecionar a declaração correta de cada identificador, incluindo um caso de uso fora do escopo. A correção usa os IDs e referências reais da análise semântica; mostra o caminho da busca do escopo interno ao externo e explica os erros. Fases progressivas, tentativas sem penalização e feedback imediato. O minigame fica reservado para uma etapa posterior.
