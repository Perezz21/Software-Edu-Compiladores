import cors from "cors";
import express from "express";
import { analisarLexicamente } from "./scanner.js";
import { analisarSintaticamente } from "./parser.js";
import { analisarSemanticamente, semanticaNaoExecutada, LIMITE_CODIGO, LIMITE_TOKENS } from "./semantica.js";

export const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/hello", (_request, response) => {
  response.json({ message: "Hello, World!" });
});

app.post("/api/analisar", (request, response) => {
  const { codigo } = request.body ?? {};

  if (typeof codigo !== "string") {
    return response.status(400).json({
      sucesso: false,
      message: 'Envie o campo obrigatório "codigo" em formato de texto.',
      tokens: [], erros: [], lexico: null, sintatico: null, semantico: null
    });
  }
  if (codigo.trim().length === 0) {
    return response.status(400).json({
      sucesso: false,
      message: "Informe um código-fonte antes de solicitar a análise.",
      tokens: [], erros: [], lexico: null, sintatico: null, semantico: null
    });
  }

  if (codigo.length > LIMITE_CODIGO) {
    return response.status(400).json({ sucesso: false, message: "Limite de 4000 caracteres por análise.",
      tokens: [], erros: [], lexico: null, sintatico: null, semantico: null });
  }
  const lexico = analisarLexicamente(codigo);
  if (lexico.tokens.length > LIMITE_TOKENS) {
    return response.status(400).json({ sucesso: false, message: "Limite de 600 tokens por análise.",
      tokens: [], erros: [], lexico: null, sintatico: null, semantico: null });
  }
  // Limita o aninhamento antes de chamar o parser recursivo.
  let profundidade = 0;
  for (const token of lexico.tokens) {
    if (token.lexema === "(" || token.lexema === "{") profundidade++;
    if (token.lexema === ")" || token.lexema === "}") profundidade = Math.max(0, profundidade - 1);
    if (profundidade > 48) {
      return response.status(400).json({ sucesso: false, message: "Limite de 48 níveis de aninhamento por análise.",
        tokens: [], erros: [], lexico: null, sintatico: null, semantico: null });
    }
  }
  const possuiErrosLexicos = lexico.erros.length > 0;
  const sintatico = possuiErrosLexicos
    ? { sucesso: false, executada: false, ast: null, erros: [] }
    : { ...analisarSintaticamente(lexico.tokens), executada: true };

  const semantico = sintatico.sucesso && sintatico.ast
    ? analisarSemanticamente(sintatico.ast, lexico.tokens)
    : semanticaNaoExecutada();
  const sucesso = !possuiErrosLexicos && sintatico.sucesso && semantico.sucesso;
  const message = possuiErrosLexicos
    ? "A análise encontrou erros léxicos. A análise sintática não foi executada."
    : !sintatico.sucesso
      ? "A análise encontrou erros sintáticos. A análise semântica não foi executada."
      : semantico.sucesso
        ? "Análises léxica, sintática e semântica concluídas. Explore os resultados."
        : "A análise encontrou erros semânticos. Consulte as regras e sugestões abaixo.";

  return response.status(sucesso ? 200 : 422).json({
    sucesso, message,
    tokens: lexico.tokens,
    erros: lexico.erros,
    lexico: { sucesso: !possuiErrosLexicos, tokens: lexico.tokens, erros: lexico.erros },
    sintatico, semantico
  });
});

export function startServer(port = 3000) {
  return app.listen(port, "0.0.0.0", () => {
    console.log("Backend disponível em http://localhost:" + port);
  });
}

if (process.env.NODE_ENV !== "test") startServer();
