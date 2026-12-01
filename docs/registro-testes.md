# Registro de testes

Este arquivo registra as execuções relevantes dos testes automatizados e das verificações da aplicação. Resultados automatizados e verificações manuais são identificados separadamente.

## Etapa 2 — Interface e entrada de código-fonte

| Data | Funcionalidade | Tipo de verificação | Comando ou ação | Resultado | Observações |
| --- | --- | --- | --- | --- | --- |
| 19/10/2026 | Frontend | Testes de interface | `npm test` | Aprovado | 6 testes aprovados: tela, seleção de exemplo, entrada vazia, envio ao backend, falha de comunicação e numeração dinâmica de linhas. |
| 19/10/2026 | Frontend | Build | `npm run build` | Aprovado | Compilação TypeScript e build Vite concluídos. |
| 19/10/2026 | Backend | Testes de endpoint e TypeScript | `npm test` e `npx tsc --noEmit` | Aprovado | 4 testes aprovados: envio válido, entrada vazia, campo ausente e regressão de `/api/hello`. |
| 19/10/2026 | Aplicação completa | Docker Compose | `docker compose up --build` | Aprovado | Frontend acessível em `http://localhost:5173`; exemplos, edição do código e envio ao backend verificados. |

## Etapa 3 — Análise léxica

| Data | Funcionalidade | Tipo de verificação | Comando ou ação | Resultado | Observações |
| --- | --- | --- | --- | --- | --- |
| 22/10/2026 | Scanner | Testes unitários | `cd backend` e `npm test` | Aprovado | GitHub Actions validou palavras reservadas, identificadores, inteiros, comentários, operadores compostos, posições e erros léxicos. |
| 22/10/2026 | API | Testes de endpoint | `cd backend` e `npm test` | Aprovado | GitHub Actions validou retorno de tokens, erro léxico com HTTP 422, entrada vazia, campo ausente e regressão de `/api/hello`. |
| 22/10/2026 | Interface | Testes de interface | `cd frontend` e `npm test` | Aprovado | GitHub Actions executou 7 testes: tabela de tokens, erros, exemplos, comunicação, validação e numeração dinâmica. |
| 22/10/2026 | Frontend | Build de produção | `cd frontend` e `npm run build` | Aprovado | GitHub Actions confirmou a compilação TypeScript e o build do Vite. |
| 22/10/2026 | Aplicação completa | Docker Compose | `docker compose up --build` | Aprovado | Reconstrução e execução integradas registradas na etapa anterior. |

## Etapa 4 — Análise sintática e AST

### Testes automatizados locais

| Data | Componente | Comando | Resultado | Observações |
| --- | --- | --- | --- | --- |
| 18/11/2026 | Backend | `cd backend && npm test` | Aprovado | 22 testes aprovados em 3 arquivos: scanner (6), parser (11) e servidor/API (5). |
| 18/11/2026 | Frontend | `cd frontend && npm test` | Aprovado | 8 testes aprovados em `App.test.tsx`, incluindo AST, erros léxicos/sintáticos e falha de comunicação. |

### Integração manual local

| Data | Cenário | Ambiente/ação | Resultado | Observações |
| --- | --- | --- | --- | --- |
| 18/11/2026 | Inicialização do backend | `npm run dev` em terminal próprio | Aprovado | Servidor disponível em `http://localhost:3000`. |
| 18/11/2026 | Inicialização do frontend | `npm run dev` em terminal próprio | Aprovado | Vite disponível em `http://localhost:5173`. |
| 18/11/2026 | Declaração simples | `int numero = 10;` no navegador | Aprovado | Tokens e AST exibidos. |
| 18/11/2026 | Erro sintático | `int numero = ;` no navegador | Aprovado | Erro sintático apresentado separadamente. |
| 18/11/2026 | Erro léxico | `int numero = 10 @ 5;` no navegador | Aprovado | Caractere inválido identificado; parser não executado. |
| 18/11/2026 | Precedência aritmética | `int resultado = 10 + 5 * 2;` no navegador | Aprovado | AST representa multiplicação como subárvore da adição. |
| 18/11/2026 | Condicional | Exemplo com `if/else` no navegador | Aprovado | Condição, blocos e atribuições representados na AST. |
| 18/11/2026 | Repetição | Exemplo com `while` no navegador | Aprovado | Condição, bloco e atribuição representados na AST. |
| 18/11/2026 | Integração Docker da Etapa 4 | `docker compose down` e `docker compose up --build` | Aprovado | Imagens reconstruídas com `npm ci`; backend iniciou e ficou saudável; frontend Vite ficou disponível. Casos válido e inválido foram retestados nos contêineres. |

### Integração contínua (GitHub Actions)

| Data | Workflow | Backend | Frontend | Resultado |
| --- | --- | --- | --- | --- |
| 18/11/2026 | Testes automatizados — execução associada ao commit da Etapa 4 | Testes e verificação TypeScript aprovados | Testes e build aprovados | Aprovado |

### Observação sobre avaliação com participantes

Não há registro de coleta de respostas ou avaliação com participantes nesta versão. Essa atividade deve ser realizada somente se estiver explicitamente exigida no enunciado; não deve ser declarada como concluída sem evidências.

**Nota:** os testes automatizados, a integração manual nos servidores de desenvolvimento e a integração em Docker são verificações distintas. O CI confirmou os testes do backend, a verificação TypeScript, os testes do frontend e o build. A avaliação com participantes não está registrada.

## Etapa 5 — Análise semântica e interface visual

A versão anterior de referência tinha 30 testes aprovados no CI nº 52. A nova suíte acrescenta 9 testes unitários de semântica, 2 testes de endpoint e 3 testes de interface, além de reforçar asserções existentes. Total executado: 44 testes (33 backend, 11 frontend). O workflow usa npm ci e inclui integração Docker com scripts/verificar-etapa5.mjs.

A avaliação em navegador com participantes permanece uma atividade independente, a registrar após execução. Não há dados de avaliação por pares nesta etapa do repositório.

### Evidência da validação automatizada em 01/12/2026

Commit de implementação: `db457d835cc167e8a3b8c67c7f094876755ecd30`. [GitHub Actions — execução 54](https://github.com/Perezz21/Software-Edu-Compiladores/actions/runs/46707970636): conclusão **success**, três jobs aprovados. Logs conferidos.

| Verificação | Comando / evidência | Resultado |
| --- | --- | --- |
| Scanner | npm test | 6/6 aprovados |
| Parser | npm test | 11/11 aprovados |
| Análise semântica | npm test | 9/9 aprovados |
| API | npm test | 7/7 aprovados |
| Interface | npm test | 11/11 aprovados |
| TypeScript backend | npx tsc --noEmit | Aprovado |
| Frontend | npm run build | Aprovado |
| Docker | docker compose up -d --build --wait | Aprovado; serviços saudáveis |
| Integração HTTP | node scripts/verificar-etapa5.mjs | S01, S02, S04, S05, S10, S11, S12 aprovados; página frontend servida |

Total: 44/44 testes automatizados de Vitest aprovados, além do smoke test HTTP/Docker. Os testes de interface utilizam respostas simuladas; a integração Docker usa a API real e verifica a disponibilidade da página. A inspeção visual em navegador real, a avaliação por pares e a hospedagem pública não foram executadas nesta validação. Nenhuma falha foi registrada nessa execução.

## Ampliação da experiência didática — AST e minigame

Acrescentados 5 testes do explorador da AST, 4 testes do minigame/banco e 1 teste de navegação no App. A suíte passou a 54 testes (33 backend e 21 frontend). A inspeção visual manual e a avaliação com participantes continuam separadas.

Validação de 01/12/2026: commit `256065d544e0f17222c265f6da51222d52e6b68e`, [GitHub Actions nº 56](https://github.com/Perezz21/Software-Edu-Compiladores/actions/runs/46711947015), conclusão **success**. Backend: 33/33; frontend: 21/21 (12 App, 5 AstGraph, 4 MiniGame). TypeScript, build e integração Docker aprovados. O smoke test confirma a API e a disponibilidade da página; os testes de componentes executam em ambiente simulado. Nenhuma avaliação por pares ou inspeção visual em navegador real foi realizada nesta rodada.

## Refinamento da interface e seleção da AST

Acrescentados testes para zoom e centralização ao ampliar, seleção precisa de operadores em expressões encadeadas e manutenção dos vínculos semânticos por ação explícita. Os testes existentes de exemplos foram adaptados ao seletor nativo. A suíte contém 57 testes (33 backend e 24 frontend). A inspeção visual em navegador real é uma validação distinta.

Validação de 01/12/2026: commit `8f344bab2f866906505d806146c5652e9eb40738`, [GitHub Actions nº 58](https://github.com/Perezz21/Software-Edu-Compiladores/actions/runs/46716144707), conclusão **success**. Backend 33/33; frontend 24/24 (13 App, 7 AstGraph, 4 MiniGame); TypeScript, build e integração HTTP/Docker aprovados. Os testes de centralização verificam a geometria calculada e a escala em DOM simulado; não substituem inspeção visual em navegador real.
