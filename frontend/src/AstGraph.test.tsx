import {describe,expect,it,vi} from "vitest";
import {render,screen,fireEvent,within} from "@testing-library/react";
import AstGraph,{layoutAST} from "./AstGraph";
import type {NoAST,Selecao} from "./App";
import {useState} from "react";
const leaf=(tipo:string,coluna:number):NoAST=>({tipo,linha:1,coluna,linhaFinal:1,colunaFinal:coluna,atributos:{},filhos:[]});
const root:NoAST={...leaf("PROGRAMA",1),filhos:[
  {...leaf("DECLARACAO_VARIAVEL",1),atributos:{nome:"x",tipoDado:"int"},filhos:[{...leaf("ADICAO",9),filhos:[leaf("LITERAL_INTEIRO",9),leaf("LITERAL_INTEIRO",13)]}]},
  leaf("RETORNO",16)
]};
describe("explorador da AST",()=>{
  it("posiciona nós sem sobreposição por nível e conecta cada filho",()=>{
    const a=layoutAST(root);expect(a.nodes).toHaveLength(6);
    expect(a.nodes.filter(n=>n.parent)).toHaveLength(5);
    for(const n of a.nodes){if(n.parent){const parent=a.nodes.find(p=>p.id===n.parent)!;expect(parent.y).toBeLessThan(n.y);}}
    for(const n of a.nodes)for(const m of a.nodes)if(n.id!==m.id&&n.y===m.y)expect(Math.abs(n.x-m.x)).toBeGreaterThanOrEqual(184);
  });
  it("permite ampliar e reduzir zoom e resetar a escala",()=>{
    render(<AstGraph root={root} refs={[]} symbols={[]} selection={null} onSelect={vi.fn()}/>);
    expect(screen.getByLabelText("Zoom da árvore")).toHaveTextContent("85%");
    fireEvent.click(screen.getByRole("button",{name:"Aumentar zoom"}));
    expect(screen.getByLabelText("Zoom da árvore")).toHaveTextContent("100%");
    fireEvent.click(screen.getByRole("button",{name:"Diminuir zoom"}));
    expect(screen.getByLabelText("Zoom da árvore")).toHaveTextContent("85%");
    fireEvent.click(screen.getByRole("button",{name:"100%"}));
    expect(screen.getByLabelText("Zoom da árvore")).toHaveTextContent("100%");
  });
  it("recolhe um ramo sem alterar a AST e expande novamente",()=>{
    const {container}=render(<AstGraph root={root} refs={[]} symbols={[]} selection={null} onSelect={vi.fn()}/>);
    expect(container.querySelectorAll(".graph-node")).toHaveLength(6);
    fireEvent.click(screen.getByRole("button",{name:"Recolher declaracao variavel root.0"}));
    expect(container.querySelectorAll(".graph-node")).toHaveLength(3);
    expect(root.filhos[0].filhos).toHaveLength(1);
    fireEvent.click(screen.getByRole("button",{name:"Expandir nós"}));
    expect(container.querySelectorAll(".graph-node")).toHaveLength(6);
    expect(container.querySelectorAll(".ast-edges path")).toHaveLength(5);
  });
  it("inspeciona o nó selecionado e envia a posição ao laboratório",()=>{
    const onSelect=vi.fn();
    function Harness(){const [s,setS]=useState<Selecao|null>(null);return <AstGraph root={root} refs={[]} symbols={[]} selection={s} onSelect={n=>{onSelect(n);setS({inicio:0,fim:1,titulo:n.tipo,noTipo:n.tipo,noLinha:n.linha,noColuna:n.coluna});}}/>;}
    const {container}=render(<Harness/>);
    fireEvent.click(screen.getByRole("button",{name:/inicializador adicao/i}));
    expect(onSelect).toHaveBeenCalledWith(root.filhos[0].filhos[0]);
    const inspector=within(container.querySelector(".ast-inspector") as HTMLElement);
    expect(inspector.getByText("adicao")).toBeInTheDocument();
    expect(inspector.getByText(/Soma dois operandos/)).toBeInTheDocument();
  });
  it("abre e fecha a visualização ampliada pelo teclado",()=>{
    const {container}=render(<AstGraph root={root} refs={[]} symbols={[]} selection={null} onSelect={vi.fn()}/>);
    fireEvent.click(screen.getByRole("button",{name:"Ampliar árvore"}));
    expect(container.querySelector(".ast-expanded")).not.toBeNull();
    fireEvent.keyDown(document,{key:"Escape"});
    expect(container.querySelector(".ast-expanded")).toBeNull();
  });
});
