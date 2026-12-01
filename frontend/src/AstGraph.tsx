import { useMemo, useRef, useState, useEffect, useLayoutEffect, type PointerEvent } from "react";
import type { NoAST, Ref, Selecao, Simbolo } from "./App";

const W=184,H=76,GAP=34,STEP=140,PAD=32;
const labels:Record<string,string>={
  PROGRAMA:"Programa",DECLARACAO_VARIAVEL:"Declaração",ATRIBUICAO:"Atribuição",BLOCO:"Bloco",
  CONDICIONAL:"Condicional",REPETICAO_WHILE:"Repetição",RETORNO:"Retorno",IDENTIFICADOR:"Identificador",
  LITERAL_INTEIRO:"Literal inteiro",ADICAO:"Adição",SUBTRACAO:"Subtração",MULTIPLICACAO:"Multiplicação",
  DIVISAO:"Divisão",COMPARACAO:"Comparação",OPERACAO_LOGICA:"Operação lógica",
  NEGACAO_LOGICA:"Negação lógica",NEGACAO_ARITMETICA:"Negação aritmética"
};
const label=(t:string)=>labels[t]??t.toLowerCase().split("_").join(" ");
const rawLabel=(t:string)=>t.toLowerCase().split("_").join(" ");
const prettyAttr:Record<string,string>={nome:"Nome",tipoDado:"Tipo de dado",operador:"Operador",valor:"Valor",possuiSenao:"Possui else"};
function nodeContent(n:NoAST){
  const a=n.atributos;
  if(n.tipo==="DECLARACAO_VARIAVEL")return String(a.tipoDado??"int")+" "+String(a.nome??"");
  if(n.tipo==="ATRIBUICAO")return String(a.nome??"")+" =";
  if(n.tipo==="IDENTIFICADOR")return String(a.nome??"");
  if(n.tipo==="LITERAL_INTEIRO")return a.valor===undefined?"Inteiro":String(a.valor);
  if(typeof a.operador==="string")return a.operador;
  if(n.tipo==="CONDICIONAL")return a.possuiSenao?"if / else":"if";
  if(n.tipo==="REPETICAO_WHILE")return "while";
  if(n.tipo==="RETORNO")return "return";
  if(n.tipo==="BLOCO")return "{ … }";
  return n.filhos.length+" "+(n.filhos.length===1?"elemento":"elementos");
}
export function fitTreeZoom(width:number,height:number,treeWidth:number,treeHeight:number) {
  return Math.max(.15,Math.min(2,Math.floor(Math.min((width-24)/treeWidth,(height-24)/treeHeight)*100)/100));
}
export function centeredScroll(viewWidth:number,viewHeight:number,treeWidth:number,treeHeight:number,zoom:number){
  return {left:Math.max(0,(treeWidth*zoom-viewWidth)/2),top:Math.max(0,(treeHeight*zoom-viewHeight)/2)};
}
const definitions:Record<string,string>={
  PROGRAMA:"Raiz da árvore: reúne declarações e comandos na ordem em que aparecem.",
  DECLARACAO_VARIAVEL:"Introduz uma variável no escopo atual. O filho, quando presente, é seu inicializador.",
  ATRIBUICAO:"Associa o resultado de uma expressão a uma variável já declarada.",
  BLOCO:"Agrupa comandos e abre um novo escopo para declarações.",
  CONDICIONAL:"O primeiro filho é a condição, o segundo é o ramo verdadeiro e o terceiro, quando existe, é o ramo else.",
  REPETICAO_WHILE:"O primeiro filho é a condição; o segundo é o corpo da repetição.",
  RETORNO:"Representa return, com uma expressão opcional. O laboratório não executa o programa.",
  IDENTIFICADOR:"Representa uma leitura de variável; a semântica procura sua declaração visível.",
  LITERAL_INTEIRO:"Representa um valor inteiro escrito diretamente no código.",
  ADICAO:"Soma dois operandos. O filho esquerdo e o direito preservam a ordem sintática.",
  SUBTRACAO:"Subtrai o segundo operando do primeiro.",
  MULTIPLICACAO:"Multiplica os operandos; tem precedência sobre adição e subtração.",
  DIVISAO:"Representa uma divisão entre operandos inteiros; a aplicação não calcula o resultado.",
  COMPARACAO:"Compara dois valores. No subconjunto de C, a expressão relacional produz int.",
  OPERACAO_LOGICA:"Combina condições; zero representa falso e não zero representa verdadeiro.",
  NEGACAO_LOGICA:"Inverte a interpretação lógica de um operando.",
  NEGACAO_ARITMETICA:"Representa a mudança de sinal de um operando."
};
type LayoutNode={id:string;node:NoAST;x:number;y:number;parent:string|null;role:string};
type Layout={nodes:LayoutNode[];width:number;height:number};
function childRole(n:NoAST,i:number) {
  if(n.tipo==="CONDICIONAL")return ["condição","então","senão"][i]??"filho";
  if(n.tipo==="REPETICAO_WHILE")return i===0?"condição":"corpo";
  if(n.tipo==="DECLARACAO_VARIAVEL")return "inicializador";
  if(n.tipo==="ATRIBUICAO")return "valor";
  if(n.tipo==="RETORNO")return "valor retornado";
  if(["PROGRAMA","BLOCO"].includes(n.tipo))return "comando "+(i+1);
  return n.filhos.length===1?"operando":i===0?"esquerda":"direita";
}
export function layoutAST(root:NoAST,collapsed:ReadonlySet<string>=new Set()):Layout {
  const nodes:LayoutNode[]=[];let cursor=0,maxDepth=0;
  function walk(node:NoAST,id:string,parent:string|null,depth:number,role:string):number {
    maxDepth=Math.max(maxDepth,depth);
    const children=collapsed.has(id)?[]:node.filhos;
    let center:number;
    if(!children.length){center=PAD+W/2+cursor*(W+GAP);cursor++;}
    else {
      const centers=children.map((n,i)=>walk(n,id+"."+i,id,depth+1,childRole(node,i)));
      center=(centers[0]+centers[centers.length-1])/2;
    }
    nodes.push({id,node,x:center-W/2,y:PAD+depth*STEP,parent,role});
    return center;
  }
  walk(root,"root",null,0,"raiz");
  nodes.sort((a,b)=>a.y-b.y||a.x-b.x);
  return {nodes,width:2*PAD+Math.max(1,cursor)*(W+GAP)-GAP,height:2*PAD+maxDepth*STEP+H};
}
const key=(n:NoAST)=>n.tipo+":"+n.linha+":"+n.coluna;
const tone=(id?:string|null)=>id?"tone-"+((Number(id.slice(1))-1)%5+5)%5:"tone-unresolved";
function category(n:NoAST) {
  if(n.tipo==="PROGRAMA"||n.tipo==="BLOCO")return "group";
  if(["DECLARACAO_VARIAVEL","ATRIBUICAO","CONDICIONAL","REPETICAO_WHILE","RETORNO"].includes(n.tipo))return "statement";
  if(["IDENTIFICADOR","LITERAL_INTEIRO"].includes(n.tipo))return "value";
  return "expression";
}
export default function AstGraph({root,refs,symbols,selection,onSelect,onSymbolSelect}:{root:NoAST;refs:Ref[];symbols:Simbolo[];selection:Selecao|null;onSelect:(node:NoAST,ref?:Ref)=>void;onSymbolSelect?:(symbol:Simbolo)=>void}) {
  const [collapsed,setCollapsed]=useState<Set<string>>(new Set());
  const [zoom,setZoom]=useState(0.85);
  const [expanded,setExpanded]=useState(false);
  const [chosen,setChosen]=useState<string|null>(null);
  const viewport=useRef<HTMLDivElement>(null);
  const expandButton=useRef<HTMLButtonElement>(null);
  const normalZoom=useRef(.85);
  const wasExpanded=useRef(false);
  const pan=useRef<{id:number;x:number;y:number;left:number;top:number}|null>(null);
  const layout=useMemo(()=>layoutAST(root,collapsed),[root,collapsed]);
  const byId=new Map(layout.nodes.map(n=>[n.id,n]));
  const refMap=new Map(refs.map(r=>[r.noTipo+":"+r.noLinha+":"+r.noColuna,r]));
  const refOf=(n:NoAST)=>refMap.get(key(n));
  const exact=(n:NoAST)=>Boolean(selection&&n.tipo===selection.noTipo&&n.linha===selection.noLinha&&n.coluna===selection.noColuna&&
    (selection.noLinhaFinal===undefined||(n.linhaFinal===selection.noLinhaFinal&&n.colunaFinal===selection.noColunaFinal)));
  const match=(n:NoAST)=>Boolean(selection&&(selection.modo==="simbolo"?(refOf(n)?.simboloId&&refOf(n)?.simboloId===selection.simboloId):exact(n)));
  const picked=layout.nodes.find(n=>n.id===chosen&&exact(n.node))??layout.nodes.find(n=>exact(n.node))??layout.nodes.find(n=>match(n.node));
  const linkedRef=picked?refOf(picked.node):undefined;
  const linkedSymbol=symbols.find(s=>s.id===linkedRef?.simboloId);
  useEffect(()=>{setCollapsed(new Set());setChosen(null);setZoom(.85);},[root]);
  useEffect(()=>{
    if(!expanded)return;
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape"){setExpanded(false);expandButton.current?.focus();}};
    document.addEventListener("keydown",close);
    return ()=>document.removeEventListener("keydown",close);
  },[expanded]);
  function changeZoom(z:number){setZoom(Math.max(.15,Math.min(2,Math.round(z*100)/100)));}
  function center(z:number){
    const el=viewport.current;if(!el)return;
    const target=centeredScroll(el.clientWidth,el.clientHeight,layout.width,layout.height,z);
    el.scrollLeft=target.left;el.scrollTop=target.top;
  }
  function fit(){
    const el=viewport.current;if(!el||!el.clientWidth||!el.clientHeight)return;
    const next=fitTreeZoom(el.clientWidth,el.clientHeight,layout.width,layout.height);
    changeZoom(next);if(next===zoom)center(next);
  }
  // useLayoutEffect mede a área ampliada depois da mudança de layout, antes de pintar.
  useLayoutEffect(()=>{
    if(expanded){wasExpanded.current=true;fit();}
    else if(wasExpanded.current){wasExpanded.current=false;changeZoom(normalZoom.current);}
  },[expanded]);
  useLayoutEffect(()=>{center(zoom);},[zoom,expanded,layout.width,layout.height]);
  function toggleExpanded(){
    if(!expanded)normalZoom.current=zoom;
    setExpanded(v=>!v);
  }
  function select(item:LayoutNode){
    setChosen(item.id);onSelect(item.node,refOf(item.node));
  }
  function toggle(id:string){setCollapsed(old=>{const next=new Set(old);if(next.has(id))next.delete(id);else next.add(id);return next;});}
  function startPan(e:PointerEvent<HTMLDivElement>){
    if(e.button!==0||e.pointerType==="touch"||(e.target as Element).closest("button"))return;
    const el=e.currentTarget;pan.current={id:e.pointerId,x:e.clientX,y:e.clientY,left:el.scrollLeft,top:el.scrollTop};el.setPointerCapture?.(e.pointerId);
  }
  function movePan(e:PointerEvent<HTMLDivElement>){
    const p=pan.current;if(!p||p.id!==e.pointerId)return;
    e.currentTarget.scrollLeft=p.left+p.x-e.clientX;e.currentTarget.scrollTop=p.top+p.y-e.clientY;
  }
  function stopPan(e:PointerEvent<HTMLDivElement>){if(pan.current?.id===e.pointerId)pan.current=null;}
  return <div className={"ast-explorer"+(expanded?" ast-expanded":"")} aria-label="Explorador da AST" role={expanded?"dialog":undefined} aria-modal={expanded||undefined}>
    <div className="ast-toolbar">
      <div className="ast-tools" aria-label="Controles de zoom">
        <button type="button" aria-label="Diminuir zoom" onClick={()=>changeZoom(zoom-.15)} disabled={zoom<=.15}>−</button>
        <output aria-label="Zoom da árvore">{Math.round(zoom*100)}%</output>
        <button type="button" aria-label="Aumentar zoom" onClick={()=>changeZoom(zoom+.15)} disabled={zoom>=2}>+</button>
        <button type="button" onClick={fit}>Ajustar</button>
        <button type="button" onClick={()=>changeZoom(1)}>100%</button>
      </div>
      <div className="ast-tools">
        <button type="button" onClick={()=>setCollapsed(new Set())}>Expandir nós</button>
        <button ref={expandButton} type="button" aria-pressed={expanded} onClick={toggleExpanded}>{expanded?"Fechar tela ampliada":"Ampliar árvore"}</button>
      </div>
    </div>
    <div className="ast-legend"><span className="legend-group">Estrutura</span><span className="legend-statement">Comando</span><span className="legend-expression">Operação</span><span className="legend-value">Valor / nome</span></div>
    <div className="ast-viewport" ref={viewport} tabIndex={0} aria-label="Diagrama da AST; use a rolagem para navegar" onPointerDown={startPan} onPointerMove={movePan} onPointerUp={stopPan} onPointerCancel={stopPan} onLostPointerCapture={stopPan}>
      <div className="ast-size" style={{width:layout.width*zoom,height:layout.height*zoom}}>
        <div className="ast-canvas" style={{width:layout.width,height:layout.height,transform:"translate(-50%, -50%) scale("+zoom+")"}}>
          <svg className="ast-edges" width={layout.width} height={layout.height} aria-hidden="true">{layout.nodes.map(n=>{
            const p=n.parent?byId.get(n.parent):undefined;if(!p)return null;
            const x1=p.x+W/2,y1=p.y+H,x2=n.x+W/2,y2=n.y,mid=(y1+y2)/2;
            return <g key={n.id} className={match(n.node)&&match(p.node)?"edge-selected":""}><path d={`M ${x1} ${y1} V ${mid} H ${x2} V ${y2}`} /><circle cx={x2} cy={y2-3} r={3}/></g>;
          })}</svg>
          {layout.nodes.map(item=>{
            const n=item.node,r=refOf(n),active=match(n);
            const detail=nodeContent(n);
            return <div key={item.id} className={"ast-block ast-"+category(n)} style={{left:item.x,top:item.y,width:W,height:H}}>
              <button type="button" className={"node-link graph-node "+(r?tone(r.simboloId):"")+(active?" linked":"")} onClick={()=>select(item)} aria-pressed={active} title={label(n.tipo)+" · "+detail} aria-label={label(n.tipo)+" · "+detail+" · "+item.role}>
                <span className="graph-role">{item.role}</span><strong>{label(n.tipo)}</strong><span className="graph-attrs">{detail}</span>
              </button>
              {n.filhos.length>0&&<button type="button" className="ast-collapse" aria-label={(collapsed.has(item.id)?"Expandir ":"Recolher ")+rawLabel(n.tipo)+" "+item.id} aria-expanded={!collapsed.has(item.id)} onClick={()=>toggle(item.id)}>{collapsed.has(item.id)?"+ "+n.filhos.length:"−"}</button>}
            </div>;
          })}
        </div>
      </div>
    </div>
    <p className="ast-help-text">{layout.nodes.length} nós visíveis · Arraste o fundo ou role para navegar. Clique em um bloco para inspecionar somente esse nó; use +/− para recolher ramos.</p>
    <div className="ast-inspector" aria-live="polite">
      <h4>Informações do nó</h4>
      {picked?<><strong className="inspector-type">{label(picked.node.tipo)}</strong><p>{definitions[picked.node.tipo]??"Construção da gramática do laboratório."}</p>
        <dl><div><dt>Posição inicial</dt><dd>L{picked.node.linha}:C{picked.node.coluna}</dd></div><div><dt>Posição final</dt><dd>L{picked.node.linhaFinal}:C{picked.node.colunaFinal}</dd></div><div><dt>Filhos</dt><dd>{picked.node.filhos.length}</dd></div><div><dt>Papel</dt><dd>{picked.role}</dd></div>
          {Object.entries(picked.node.atributos).map(([k,v])=><div key={k}><dt>{prettyAttr[k]??k}</dt><dd>{typeof v==="boolean"?(v?"Sim":"Não"):String(v)}</dd></div>)}
          {linkedRef&&<div><dt>Vínculo semântico</dt><dd>{linkedRef.simboloId??"Não resolvido"} · {linkedRef.papel}</dd></div>}
          {linkedSymbol&&<div><dt>Declaração / escopo</dt><dd>L{linkedSymbol.linha}:C{linkedSymbol.coluna} · {linkedSymbol.escopo}</dd></div>}
        </dl>{linkedSymbol&&onSymbolSelect&&<button className="ast-related-button" type="button" onClick={()=>onSymbolSelect(linkedSymbol)}>Ver todos os usos de {linkedSymbol.nome}</button>}</>:<p>Selecione um bloco para ver sua função e detalhes. Para relacionar todas as ocorrências, selecione um símbolo na tabela.</p>}
    </div>
  </div>;
}
