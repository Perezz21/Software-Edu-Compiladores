import type { NoAST } from "./parser.js";
import type { Token } from "./scanner.js";

export const LIMITE_CODIGO = 4000;
export const LIMITE_TOKENS = 600;
export type Simbolo = {
  id: string; nome: string; tipo: "int"; escopo: string;
  linha: number; coluna: number; inicializado: boolean; sombreia: string | null;
};
export type Referencia = {
  simboloId: string | null; nome: string; papel: "declaracao" | "leitura" | "escrita";
  linha: number; coluna: number; comprimento: number;
  noTipo: string; noLinha: number; noColuna: number;
};
export type ErroSemantico = {
  tipo: "ERRO_SEMANTICO"; regra: "IDENTIFICADOR_NAO_DECLARADO" | "REDECLARACAO";
  linha: number; coluna: number; comprimento: number; mensagem: string;
  sugestao: string; noTipo: string; noLinha: number; noColuna: number;
};
export type ResultadoSemantico = {
  executada: boolean; sucesso: boolean; tabelaSimbolos: Simbolo[];
  referencias: Referencia[]; erros: ErroSemantico[];
};
type Escopo = { id: string; simbolos: Map<string, Simbolo> };
type Posicao = { linha: number; coluna: number };
type TipoExpressao = "int" | "desconhecido";

export function semanticaNaoExecutada(): ResultadoSemantico {
  return { executada: false, sucesso: false, tabelaSimbolos: [], referencias: [], erros: [] };
}

/** Uma passada em ordem de fonte; a AST permanece intacta. Os tokens
 * localizam precisamente o nome na declaração, sem alterar o parser. */
export function analisarSemanticamente(ast: NoAST, tokens: Token[]): ResultadoSemantico {
  const tabelaSimbolos: Simbolo[] = [];
  const referencias: Referencia[] = [];
  const erros: ErroSemantico[] = [];
  const escopos: Escopo[] = [{ id: "global", simbolos: new Map() }];
  const indices = new Map(tokens.map((t, i) => [t.linha + ":" + t.coluna, i]));
  let sequenciaEscopo = 0;
  const atual = () => escopos[escopos.length - 1];
  function buscar(nome: string, limite = escopos.length - 1): Simbolo | undefined {
    for (let i = limite; i >= 0; i--) {
      const simbolo = escopos[i].simbolos.get(nome);
      if (simbolo) return simbolo;
    }
  }
  function posNome(no: NoAST, nome: string): Posicao {
    if (no.tipo !== "DECLARACAO_VARIAVEL") return no;
    const i = indices.get(no.linha + ":" + no.coluna);
    const t = i === undefined ? undefined : tokens[i + 1];
    return t?.lexema === nome ? t : no;
  }
  function referenciar(no: NoAST, nome: string, papel: Referencia["papel"], simbolo: Simbolo | undefined, pos: Posicao) {
    referencias.push({ simboloId: simbolo?.id ?? null, nome, papel,
      linha: pos.linha, coluna: pos.coluna, comprimento: nome.length,
      noTipo: no.tipo, noLinha: no.linha, noColuna: no.coluna });
  }
  function diagnostico(no: NoAST, nome: string, pos: Posicao, regra: ErroSemantico["regra"], mensagem: string, sugestao: string) {
    erros.push({ tipo: "ERRO_SEMANTICO", regra, linha: pos.linha, coluna: pos.coluna,
      comprimento: nome.length, mensagem, sugestao, noTipo: no.tipo, noLinha: no.linha, noColuna: no.coluna });
  }
  function uso(no: NoAST, papel: "leitura" | "escrita"): TipoExpressao {
    const nome = String(no.atributos.nome);
    const simbolo = buscar(nome);
    referenciar(no, nome, papel, simbolo, no);
    if (!simbolo) {
      diagnostico(no, nome, no, "IDENTIFICADOR_NAO_DECLARADO",
        "O identificador '" + nome + "' não foi declarado neste escopo nem em escopos externos antes do uso.",
        "Declare int " + nome + "; antes do uso, em um escopo acessível.");
      return "desconhecido";
    }
    return simbolo.tipo;
  }
  function expressao(no: NoAST): TipoExpressao {
    if (no.tipo === "IDENTIFICADOR") return uso(no, "leitura");
    if (no.tipo === "LITERAL_INTEIRO") return "int";
    // Todos os operadores do subconjunto recebem inteiros e retornam int,
    // inclusive comparações e operadores lógicos, como em C.
    const tipos = no.filhos.map(expressao);
    return tipos.every(t => t === "int") ? "int" : "desconhecido";
  }
  function visitar(no: NoAST): void {
    switch (no.tipo) {
      case "PROGRAMA": no.filhos.forEach(visitar); break;
      case "BLOCO": {
        escopos.push({ id: "bloco " + (++sequenciaEscopo) + " (L" + no.linha + ":C" + no.coluna + ")", simbolos: new Map() });
        try { no.filhos.forEach(visitar); } finally { escopos.pop(); }
        break;
      }
      case "DECLARACAO_VARIAVEL": {
        const nome = String(no.atributos.nome);
        const pos = posNome(no, nome);
        if (atual().simbolos.has(nome)) {
          referenciar(no, nome, "declaracao", undefined, pos);
          diagnostico(no, nome, pos, "REDECLARACAO",
            "O identificador '" + nome + "' já foi declarado neste mesmo escopo.",
            "Use a variável existente sem repetir int, ou escolha outro nome.");
          no.filhos.forEach(expressao);
          break;
        }
        const externo = buscar(nome, escopos.length - 2);
        const simbolo: Simbolo = { id: "s" + (tabelaSimbolos.length + 1), nome, tipo: "int",
          escopo: atual().id, linha: pos.linha, coluna: pos.coluna,
          inicializado: false, sombreia: externo?.id ?? null };
        atual().simbolos.set(nome, simbolo);
        tabelaSimbolos.push(simbolo);
        referenciar(no, nome, "declaracao", simbolo, pos);
        // Inicializado refere-se apenas ao inicializador da declaração, não a fluxo de controle.
        simbolo.inicializado = no.filhos.length > 0 && expressao(no.filhos[0]) === "int";
        break;
      }
      case "ATRIBUICAO":
        uso(no, "escrita"); no.filhos.forEach(expressao); break;
      case "CONDICIONAL":
      case "REPETICAO_WHILE":
        expressao(no.filhos[0]); no.filhos.slice(1).forEach(visitar); break;
      case "RETORNO": no.filhos.forEach(expressao); break;
      default: expressao(no);
    }
  }
  visitar(ast);
  return { executada: true, sucesso: erros.length === 0, tabelaSimbolos, referencias, erros };
}
