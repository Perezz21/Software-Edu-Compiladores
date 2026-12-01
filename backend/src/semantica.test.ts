import { describe, expect, it } from "vitest";
import { analisarLexicamente } from "./scanner.js";
import { analisarSintaticamente } from "./parser.js";
import { analisarSemanticamente } from "./semantica.js";

function analisar(codigo: string) {
  const l = analisarLexicamente(codigo);
  expect(l.erros).toEqual([]);
  const s = analisarSintaticamente(l.tokens);
  expect(s.sucesso).toBe(true);
  if (!s.ast) throw new Error("AST esperada");
  const antes = JSON.stringify(s.ast);
  const resultado = analisarSemanticamente(s.ast, l.tokens);
  expect(JSON.stringify(s.ast)).toBe(antes);
  return resultado;
}
describe("análise semântica", () => {
  it("registra símbolo e posição exata do nome; relaciona leitura e escrita", () => {
    const r = analisar("int x = 10;\nx = x + 5;");
    expect(r.sucesso).toBe(true);
    expect(r.tabelaSimbolos).toEqual([{ id: "s1", nome: "x", tipo: "int", escopo: "global", linha: 1, coluna: 5, inicializado: true, sombreia: null }]);
    expect(r.referencias.map(x => [x.simboloId,x.papel,x.linha,x.coluna])).toEqual([
      ["s1","declaracao",1,5], ["s1","escrita",2,1], ["s1","leitura",2,5]
    ]);
  });
  it("rejeita escrita sem declaração", () => {
    const r = analisar("int x = 10;\ntotal = x + 5;");
    expect(r.erros).toHaveLength(1);
    expect(r.erros[0]).toMatchObject({ regra:"IDENTIFICADOR_NAO_DECLARADO", linha:2, coluna:1, comprimento:5, noTipo:"ATRIBUICAO" });
    expect(r.erros[0].sugestao).toContain("Declare");
    expect(r.sucesso).toBe(false);
  });
  it("rejeita leitura antes da declaração, sem erros em cascata", () => {
    const r = analisar("int a = b + 1; int b = 2;");
    expect(r.erros).toHaveLength(1);
    expect(r.erros[0]).toMatchObject({ regra:"IDENTIFICADOR_NAO_DECLARADO", linha:1, coluna:9 });
    expect(r.tabelaSimbolos[0].inicializado).toBe(false);
  });
  it("rejeita redeclaração no mesmo escopo e mantém o primeiro símbolo", () => {
    const r = analisar("int x; int x = 2;");
    expect(r.tabelaSimbolos).toHaveLength(1);
    expect(r.erros[0]).toMatchObject({ regra:"REDECLARACAO", linha:1,coluna:12 });
  });
  it("aceita sombreamento e restaura a resolução externa ao sair do bloco", () => {
    const r = analisar("int x = 1; { int x = 2; x = x + 1; } x = x + 1;");
    expect(r.sucesso).toBe(true);
    expect(r.tabelaSimbolos[1]).toMatchObject({ sombreia:"s1", nome:"x" });
    expect(r.referencias.map(x => x.simboloId)).toEqual(["s1","s2","s2","s2","s1","s1"]);
  });
  it("rejeita variável fora do bloco e aceita nomes iguais em blocos irmãos", () => {
    const r = analisar("{ int x = 1; } { int x = 2; } x = 3;");
    expect(r.tabelaSimbolos).toHaveLength(2);
    expect(r.tabelaSimbolos[0].escopo).not.toBe(r.tabelaSimbolos[1].escopo);
    expect(r.erros).toHaveLength(1);
    expect(r.referencias[r.referencias.length - 1]?.simboloId).toBeNull();
  });
  it("aceita inteiros em condições e operadores relacionais/lógicos", () => {
    expect(analisar("int x = 1; int y = x > 0 && !0; if (x) { while (y) y = y - 1; } return y;").sucesso).toBe(true);
  });
  it("detecta usos inválidos em condições, retorno e expressões aninhadas", () => {
    const r = analisar("if (a) { int x = b * 2; } while (c) return d;");
    expect(r.erros.map(e=>e.regra)).toEqual(Array(4).fill("IDENTIFICADOR_NAO_DECLARADO"));
    expect(r.referencias.filter(x=>x.simboloId===null).map(x=>x.nome)).toEqual(["a","b","c","d"]);
  });
  it("aceita programa sem tokens e declaração sem inicializador", () => {
    expect(analisar("// comentário").tabelaSimbolos).toEqual([]);
    expect(analisar("int x;").tabelaSimbolos[0].inicializado).toBe(false);
  });
});
