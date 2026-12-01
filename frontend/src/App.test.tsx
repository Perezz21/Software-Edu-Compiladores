import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

const respostaSucesso = {
  sucesso: true,
  message: "Análises léxica e sintática concluídas. Consulte os tokens e a AST.",
  erros: [],
  tokens: [
    { tipo: "PALAVRA_RESERVADA", lexema: "int", linha: 1, coluna: 1 },
    { tipo: "IDENTIFICADOR", lexema: "numero", linha: 1, coluna: 5 }
  ],
  sintatico: {
    sucesso: true, executada: true, erros: [],
    ast: {
      tipo: "PROGRAMA", linha: 1, coluna: 1, linhaFinal: 1, colunaFinal: 10,
      atributos: {}, filhos: [{
        tipo: "DECLARACAO_VARIAVEL", linha: 1, coluna: 1, linhaFinal: 1, colunaFinal: 10,
        atributos: { tipoDado: "int", nome: "numero" }, filhos: []
      }]
    }
  }
};

afterEach(() => vi.restoreAllMocks());

describe("App", () => {
  it("apresenta os elementos principais da tela", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Laboratório de Compiladores" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Exemplos de código" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Declaração de variável" })).toBeInTheDocument();
    expect(screen.queryByText(/C · ETAPA 05/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Editor de código-fonte em C")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Analisar código" })).toBeInTheDocument();
  });

  it("carrega exemplo no editor", async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Exemplos de código" }), "operacao");
    expect(screen.getByLabelText("Editor de código-fonte em C")).toHaveValue("int resultado = 10 + 5 * 2;");
  });

  it("orienta quando o código está vazio", () => {
    render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Analisar código" }));
    expect(screen.getByText("Informe um código-fonte antes de solicitar a análise.")).toBeInTheDocument();
  });

  it("envia o código e exibe tokens e AST", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => respostaSucesso });
    vi.stubGlobal("fetch", fetchMock);
    render(<App />);
    fireEvent.change(screen.getByLabelText("Editor de código-fonte em C"), { target: { value: "int numero = 10;" } });
    fireEvent.click(screen.getByRole("button", { name: "Analisar código" }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:3000/api/analisar", expect.objectContaining({ method: "POST" })
    ));
    expect(await screen.findByText("Tokens identificados")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("palavra reservada")).toBeInTheDocument();
    expect(within(screen.getByRole("table")).getByText("identificador")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Árvore sintática abstrata (AST)" })).toBeInTheDocument();
    expect(screen.getByText("Declaração",{selector:".graph-node strong"})).toBeInTheDocument();
  });

  it("exibe erros léxicos e informa que o parser não foi executado", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        sucesso: false, message: "A análise encontrou erros léxicos. A análise sintática não foi executada.",
        tokens: [], erros: [{ tipo: "ERRO_LEXICO", lexema: "@", linha: 2, coluna: 4, mensagem: "Caractere não reconhecido." }],
        sintatico: { sucesso: false, executada: false, ast: null, erros: [] }
      })
    }));
    render(<App />);
    fireEvent.change(screen.getByLabelText("Editor de código-fonte em C"), { target: { value: "int @numero = 10;" } });
    fireEvent.click(screen.getByRole("button", { name: "Analisar código" }));
    expect(await screen.findByText("Erros léxicos")).toBeInTheDocument();
    expect(screen.getByText(/Linha 2, coluna 4:/)).toBeInTheDocument();
    expect(screen.getByText(/parser possa receber uma sequência válida de tokens/)).toBeInTheDocument();
  });

  it("exibe erro sintático separado de erros léxicos", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({
        sucesso: false, message: "A análise encontrou erros sintáticos.",
        tokens: [], erros: [],
        sintatico: { sucesso: false, executada: true, ast: null,
          erros: [{ tipo: "ERRO_SINTATICO", linha: 1, coluna: 11, mensagem: "Era esperado ;." }] }
      })
    }));
    render(<App />);
    fireEvent.change(screen.getByLabelText("Editor de código-fonte em C"), { target: { value: "int numero = 10" } });
    fireEvent.click(screen.getByRole("button", { name: "Analisar código" }));
    expect(await screen.findByText("Erros sintáticos")).toBeInTheDocument();
    expect(screen.getByText(/Linha 1, coluna 11:/)).toBeInTheDocument();
  });

  it("apresenta mensagem quando não consegue acessar o servidor", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Falha de rede")));
    render(<App />);
    fireEvent.change(screen.getByLabelText("Editor de código-fonte em C"), { target: { value: "int numero = 10;" } });
    fireEvent.click(screen.getByRole("button", { name: "Analisar código" }));
    expect(await screen.findByText("Não foi possível comunicar com o servidor. Verifique a conexão e tente novamente.")).toBeInTheDocument();
  });

  it("atualiza numeração conforme as linhas digitadas", () => {
    const { container } = render(<App />);
    fireEvent.change(screen.getByLabelText("Editor de código-fonte em C"), {
      target: { value: "int primeiro = 1;\nint segundo = 2;" }
    });
    const lines = container.querySelectorAll(".line-numbers span");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toHaveTextContent("1");
    expect(lines[1]).toHaveTextContent("2");
  });
});

describe("visualização semântica", () => {
  it("relaciona símbolo, uso, AST e seleção do código", async () => {
    const codigo = "int x; x = 1;";
    const resposta = {
      ...respostaSucesso,
      tokens: [{tipo:"IDENTIFICADOR",lexema:"x",linha:1,coluna:5},{tipo:"IDENTIFICADOR",lexema:"x",linha:1,coluna:8}],
      sintatico:{sucesso:true,executada:true,erros:[],ast:{tipo:"PROGRAMA",linha:1,coluna:1,linhaFinal:1,colunaFinal:13,atributos:{},filhos:[
        {tipo:"DECLARACAO_VARIAVEL",linha:1,coluna:1,linhaFinal:1,colunaFinal:6,atributos:{nome:"x",tipoDado:"int"},filhos:[]},
        {tipo:"ATRIBUICAO",linha:1,coluna:8,linhaFinal:1,colunaFinal:13,atributos:{nome:"x"},filhos:[]}
      ]}},
      semantico:{sucesso:true,executada:true,erros:[],tabelaSimbolos:[{id:"s1",nome:"x",tipo:"int",escopo:"global",linha:1,coluna:5,inicializado:false,sombreia:null}],referencias:[
        {simboloId:"s1",nome:"x",papel:"declaracao",linha:1,coluna:5,comprimento:1,noTipo:"DECLARACAO_VARIAVEL",noLinha:1,noColuna:1},
        {simboloId:"s1",nome:"x",papel:"escrita",linha:1,coluna:8,comprimento:1,noTipo:"ATRIBUICAO",noLinha:1,noColuna:8}
      ]}
    };
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue({json:async()=>resposta}));
    const {container}=render(<App/>);
    const editor=screen.getByLabelText("Editor de código-fonte em C") as HTMLTextAreaElement;
    fireEvent.change(editor,{target:{value:codigo}});
    fireEvent.click(screen.getByRole("button",{name:"Analisar código"}));
    const botao=await screen.findByRole("button",{name:"Selecionar símbolo x s1"});
    expect(screen.getByRole("heading",{name:"Tabela de símbolos"})).toBeInTheDocument();
    fireEvent.click(botao);
    expect(editor.selectionStart).toBe(4);
    expect(editor.selectionEnd).toBe(5);
    expect(container.querySelectorAll(".map-token.linked")).toHaveLength(2);
    expect(container.querySelectorAll(".node-link.linked")).toHaveLength(2);
    expect(container.querySelectorAll(".token-chip.linked")).toHaveLength(2);
    // Um clique na atribuição deve selecionar apenas a ocorrência da linha/coluna do nó.
    fireEvent.click(screen.getByRole("button",{name:/Atribuição · x =/}));
    expect(editor.selectionStart).toBe(7);
    expect(editor.selectionEnd).toBe(8);
    expect(container.querySelectorAll(".map-token.linked")).toHaveLength(1);
    expect(container.querySelectorAll(".node-link.linked")).toHaveLength(1);
    expect(container.querySelectorAll(".token-chip.linked")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button",{name:"Ver todos os usos de x"}));
    expect(container.querySelectorAll(".map-token.linked")).toHaveLength(2);
    expect(container.querySelectorAll(".node-link.linked")).toHaveLength(2);
    fireEvent.change(editor,{target:{value:"int y;"}});
    expect(screen.queryByRole("heading",{name:"Tabela de símbolos"})).not.toBeInTheDocument();
  });
  it("exibe regra semântica e sugestão, sem confundir com erro sintático", async () => {
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue({json:async()=>({...respostaSucesso,sucesso:false,semantico:{sucesso:false,executada:true,tabelaSimbolos:[],referencias:[],erros:[{tipo:"ERRO_SEMANTICO",regra:"IDENTIFICADOR_NAO_DECLARADO",linha:1,coluna:1,mensagem:"Identificador não declarado.",sugestao:"Declare antes do uso.",comprimento:1}]}})}));
    render(<App/>);
    fireEvent.change(screen.getByLabelText("Editor de código-fonte em C"),{target:{value:"x = 1;"}});
    fireEvent.click(screen.getByRole("button",{name:"Analisar código"}));
    expect(await screen.findByText("IDENTIFICADOR_NAO_DECLARADO")).toBeInTheDocument();
    expect(screen.getByText(/Como corrigir: Declare antes do uso/)).toBeInTheDocument();
    expect(screen.queryByRole("heading",{name:/Erros sintáticos/})).not.toBeInTheDocument();
  });
  it("orienta sobre entradas acima do limite, sem chamar API", () => {
    const f=vi.fn();vi.stubGlobal("fetch",f);
    render(<App/>);
    fireEvent.change(screen.getByLabelText("Editor de código-fonte em C"),{target:{value:"x".repeat(4001)}});
    fireEvent.click(screen.getByRole("button",{name:"Analisar código"}));
    expect(screen.getByText("Limite de 4000 caracteres por análise.")).toBeInTheDocument();
    expect(f).not.toHaveBeenCalled();
  });
});

describe("navegação para o minigame",()=>{
  it("abre exemplo no laboratório e mantém a sessão de desafios",()=>{
    render(<App/>);
    fireEvent.click(screen.getByRole("button",{name:"Caça ao Símbolo · Desafios"}));
    fireEvent.click(screen.getByRole("button",{name:"Jogar todos os 48"}));
    fireEvent.click(screen.getByRole("button",{name:/^B int$/}));
    fireEvent.click(screen.getByRole("button",{name:"Experimentar no laboratório ↗"}));
    expect(screen.getByLabelText("Editor de código-fonte em C")).toHaveValue("int valor = 10;");
    fireEvent.click(screen.getByRole("button",{name:"Caça ao Símbolo · Desafios"}));
    expect(screen.getByText("Resposta correta!")).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","1");
  });
});

describe("seleção precisa de operações",()=>{
  it("seleciona apenas o operador de cada nó, mesmo com expressões de mesma posição inicial",async()=>{
    const codigo="int x = 1 + 2 + 3;";
    const no=(tipo:string,coluna:number,colunaFinal:number,atributos:Record<string,string|number>,filhos:unknown[]=[])=>({tipo,linha:1,coluna,linhaFinal:1,colunaFinal,atributos,filhos});
    const a=no("LITERAL_INTEIRO",9,9,{valor:1}),b=no("LITERAL_INTEIRO",13,13,{valor:2}),c=no("LITERAL_INTEIRO",17,17,{valor:3});
    const inner=no("ADICAO",9,13,{operador:"+"},[a,b]),outer=no("ADICAO",9,17,{operador:"+"},[inner,c]);
    const ast=no("PROGRAMA",1,18,{},[no("DECLARACAO_VARIAVEL",1,18,{nome:"x",tipoDado:"int"},[outer])]);
    const tokens=[["int",1],["x",5],["=",7],["1",9],["+",11],["2",13],["+",15],["3",17],[";",18]].map(([lexema,coluna])=>({lexema,coluna,linha:1,tipo:lexema==="x"?"IDENTIFICADOR":"OPERADOR"}));
    vi.stubGlobal("fetch",vi.fn().mockResolvedValue({json:async()=>({...respostaSucesso,tokens,sintatico:{sucesso:true,executada:true,erros:[],ast}})}));
    const {container}=render(<App/>);
    const editor=screen.getByLabelText("Editor de código-fonte em C") as HTMLTextAreaElement;
    fireEvent.change(editor,{target:{value:codigo}});fireEvent.click(screen.getByRole("button",{name:"Analisar código"}));
    const additions=await screen.findAllByRole("button",{name:/^Adição ·/});
    fireEvent.click(additions[0]);
    expect(editor.selectionStart).toBe(14);
    expect(editor.selectionEnd).toBe(15);
    expect(container.querySelectorAll(".graph-node.linked")).toHaveLength(1);
    expect(container.querySelectorAll(".map-token.linked")).toHaveLength(1);
    fireEvent.click(additions[1]);
    expect(editor.selectionStart).toBe(10);
    expect(editor.selectionEnd).toBe(11);
    expect(container.querySelectorAll(".graph-node.linked")).toHaveLength(1);
  });
});
