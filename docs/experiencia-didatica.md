# Explorador da AST e Caça ao Símbolo

## Árvore visual

O frontend utiliza React, CSS e SVG, sem nova dependência. A AST retornada pelo parser não é alterada. O layout é obtido por percurso recursivo: folhas recebem posições horizontais distintas e cada pai é centralizado entre seus filhos visíveis. Conexões ortogonais indicam a relação pai-filho; as categorias e o papel dos filhos são rotulados. Um conjunto de IDs de caminho representa ramos recolhidos. O zoom aplica escala ao diagrama mantendo área rolável; controles permitem 15–200%, ajuste, reset para 100%, arraste por mouse, rolagem por toque/teclado e modo ampliado (Escape para fechar).

O clique no nó apresenta descrição didática, atributos, posição inicial/final, quantidade de filhos, papel na árvore, símbolo e escopo quando disponíveis. O vínculo por ID é resolvido pelo backend e preserva a diferenciação de homônimos. Cores são complementadas por rótulos e identificadores. As linhas representam a estrutura sintática, não fluxo de execução. Para árvores grandes, ajuste e recolha ramos; ajuste integral pode exigir zoom inferior ao mínimo permitido.

## Minigame Caça ao Símbolo

| Módulo | Perguntas | Conteúdo |
| --- | --- | --- |
| Decifrador de tokens | 12 | Scanner, lexema, categoria e localização |
| Arquiteto da AST | 12 | Gramática, precedência, associatividade e nós |
| Caçador de símbolos | 12 | Declarações, escopos, sombreamento e tipos |
| Detetive do compilador | 12 | Integração, regras de erro e interpretação dos resultados |
| Total | 48 | Quatro alternativas e uma resposta por pergunta |

Banco original em frontend/src/questions.ts. Cada questão contém ID, módulo, enunciado, quatro alternativas, índice da resposta e explicação; quando pertinente contém um exemplo de C. Não há sorteio nem geração automática de perguntas. Respostas são bloqueadas após a primeira tentativa, com retorno imediato; há progresso, revisão final, pontuação e possibilidade de reiniciar. O modo completo percorre os quatro módulos na ordem acima. O botão de experimentar copia o código para o laboratório sem executar automaticamente, e a sessão continua enquanto a página permanecer aberta. Nenhum resultado é enviado ou armazenado no servidor, não há coleta de identidade, e recarregar a página reinicia a sessão.

A pontuação é um recurso formativo, não uma medida validada de ganho de aprendizagem. A interface não executa programas; explica análise estática do subconjunto de C. O banco é curado manualmente; a validação automatizada verifica estrutura, navegação, progresso e pontuação, não certifica a qualidade pedagógica de cada item.

## Demonstração

1. Analise int x = 10 + 5 * 2; no laboratório.
2. Abra a AST e observe a adição acima da multiplicação. Clique nos blocos, altere o zoom, amplie e recolha ramos.
3. Analise o exemplo de sombreamento. Selecione cada símbolo e verifique a correspondência entre mapa, AST e tabela.
4. Abra Caça ao Símbolo; escolha um módulo ou todos os 48 desafios.
5. Responda, leia o feedback, teste um exemplo e volte ao desafio.

Pergunta sugerida para a avaliação acadêmica: "O diagrama interativo da AST, com seus blocos e conexões, ajudou você a compreender a estrutura do programa?" (Likert 1–5). Caso seja avaliado o minigame, registrar separadamente a utilidade percebida e o desempenho nos desafios. Não substituir os resultados reais do formulário da Tarefa acadêmica nem presumir novidade absoluta em relação à literatura.

## Validação

Os testes AstGraph.test.tsx verificam layout, conexões, zoom, recolhimento, inspeção e modo ampliado; MiniGame.test.tsx verifica as 48 questões, feedback, progresso, transferência de código e pontuação; App.test.tsx verifica a navegação e a seleção cruzada. Executar npm ci, npm test e npm run build em frontend; o workflow também executa as regressões do backend e integração Docker. A avaliação visual em navegador e por pares deve ser registrada separadamente.
