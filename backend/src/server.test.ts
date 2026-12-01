import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "./server.js";

describe("POST /api/analisar", () => {
  it("retorna tokens e AST para código sintaticamente válido", async () => {
    const response = await request(app).post("/api/analisar").send({
      codigo: "int numero = 10 + 5 * 2;"
    });
    expect(response.status).toBe(200);
    expect(response.body.sucesso).toBe(true);
    expect(response.body.erros).toEqual([]);
    expect(response.body.semantico).toMatchObject({ executada: true, sucesso: true, tabelaSimbolos: [{ nome: "numero", tipo: "int", linha: 1, coluna: 5 }], erros: [] });
    expect(response.body.sintatico).toMatchObject({
      sucesso: true, executada: true, erros: [],
      ast: { tipo: "PROGRAMA", filhos: [{ tipo: "DECLARACAO_VARIAVEL" }] }
    });
  });

  it("retorna erro sintático localizado para código malformado", async () => {
    const response = await request(app).post("/api/analisar").send({ codigo: "int numero = 10" });
    expect(response.status).toBe(422);
    expect(response.body.semantico).toMatchObject({ executada: false, erros: [], tabelaSimbolos: [] });
    expect(response.body.sintatico).toMatchObject({
      sucesso: false, executada: true, ast: null,
      erros: [expect.objectContaining({ tipo: "ERRO_SINTATICO", esperado: [";"] })]
    });
  });

  it("não executa parser quando existem erros léxicos", async () => {
    const response = await request(app).post("/api/analisar").send({ codigo: "int @numero = 10;" });
    expect(response.status).toBe(422);
    expect(response.body.erros).toHaveLength(1);
    expect(response.body.semantico.executada).toBe(false);
    expect(response.body.sintatico).toEqual({
      sucesso: false, executada: false, ast: null, erros: []
    });
  });

  it("rejeita entrada vazia ou sem codigo", async () => {
    const vazio = await request(app).post("/api/analisar").send({ codigo: " " });
    const ausente = await request(app).post("/api/analisar").send({});
    expect(vazio.status).toBe(400);
    expect(ausente.status).toBe(400);
  });

  it("mantém endpoint de saúde disponível", async () => {
    const response = await request(app).get("/api/hello");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ message: "Hello, World!" });
  });
});

describe("contrato semântico", () => {
  it("mantém tokens e AST quando há erro semântico", async () => {
    const r = await request(app).post("/api/analisar").send({ codigo: "int x = 10; total = x + 5;" });
    expect(r.status).toBe(422);
    expect(r.body).toMatchObject({ sucesso: false, erros: [], lexico: { sucesso: true },
      sintatico: { sucesso: true, ast: { tipo: "PROGRAMA" } },
      semantico: { executada: true, sucesso: false, tabelaSimbolos: [{ nome: "x" }],
        erros: [{ regra: "IDENTIFICADOR_NAO_DECLARADO", linha: 1, coluna: 13 }] } });
  });
  it("recusa entradas acima do limite sem interromper o serviço", async () => {
    const grande = await request(app).post("/api/analisar").send({ codigo: "x".repeat(4001) });
    expect(grande.status).toBe(400);
    expect(grande.body.semantico).toBeNull();
    const muitos = await request(app).post("/api/analisar").send({ codigo: "int x; ".repeat(201) });
    expect(muitos.status).toBe(400);
    const profundo = await request(app).post("/api/analisar").send({ codigo: "int x = " + "(".repeat(49) + "1" + ")".repeat(49) + ";" });
    expect(profundo.status).toBe(400);
    expect((await request(app).get("/api/hello")).status).toBe(200);
  });
});
