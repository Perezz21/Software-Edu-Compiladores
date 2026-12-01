# Plano de testes — Etapa 5

| ID | Entrada / ação | Resultado esperado | Evidência |
| --- | --- | --- | --- |
| S01 | int x = 10; x = x + 5; | Um símbolo; declaração, escrita e leitura vinculadas | semantica.test.ts |
| S02 | int x = 10; total = x + 5; | Erro de nome não declarado no destino, AST mantida e tabela parcial | unitário, API e smoke |
| S03 | int a = b + 1; int b = 2; | Erro de leitura antes da declaração; sem cascata | unitário |
| S04 | int x; int x = 2; | REDECLARACAO, mantém primeira declaração | unitário e smoke |
| S05 | int x = 1; { int x = 2; x = x + 1; } x = x + 1; | Dois IDs; vínculo interno e externo corretos | unitário e smoke |
| S06 | { int x = 1; } { int x = 2; } x = 3; | Símbolos irmãos independentes; uso externo inválido | unitário |
| S07 | int x = 1; int y = x > 0 && !0; if (x) { while (y) y = y - 1; } return y; | Expressões inteiras e condições C válidas | unitário |
| S08 | if (a) { int x = b * 2; } while (c) return d; | Quatro erros independentes | unitário |
| S09 | comentário isolado / int x; | Tabela vazia / inicializador ausente | unitário |
| S10 | int @x = 1; | Erro léxico; parser e semântica não executados | API e smoke |
| S11 | int x = 1 | Erro sintático; semântica não executada | API e smoke |
| S12 | entrada vazia ou acima dos limites | HTTP 400; serviço permanece disponível | API, interface e smoke |
| S13 | Selecionar símbolo e editar código | Destaque cruzado, seleção de fonte e invalidação do resultado | App.test.tsx |
| S14 | Erro semântico | Regra e sugestão exibidas, separado de erro sintático | App.test.tsx |
| S15 | Testes anteriores, build e Docker | Regressão preservada, serviços e endpoint acessíveis | workflow da main |

O subconjunto só permite int: casos de incompatibilidade entre tipos diferentes, funções e análise de fluxo não se aplicam. O teste de frontend usa respostas simuladas; a integração Docker testa o endpoint real e a página servida, não a interação visual em navegador. Não atribuir aprovação a verificações manuais ainda não executadas.
