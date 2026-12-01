import { FormEvent, ReactNode, useRef, useState } from "react";
import AstGraph from "./AstGraph";
import MiniGame from "./MiniGame";

type Pos = { linha: number; coluna: number };
type Token = Pos & { tipo: string; lexema: string };
type Erro = Pos & { tipo: string; lexema?: string; mensagem: string; regra?: string; sugestao?: string; comprimento?: number; noTipo?: string; noLinha?: number; noColuna?: number };
export type NoAST = Pos & { tipo: string; linhaFinal: number; colunaFinal: number; atributos: Record<string, string | number | boolean | null>; filhos: NoAST[] };
export type Simbolo = Pos & { id: string; nome: string; tipo: string; escopo: string; inicializado: boolean; sombreia: string | null };
export type Ref = Pos & { simboloId: string | null; nome: string; papel: "declaracao" | "leitura" | "escrita"; comprimento: number; noTipo: string; noLinha: number; noColuna: number };
type Semantico = { sucesso: boolean; executada: boolean; tabelaSimbolos: Simbolo[]; referencias: Ref[]; erros: Erro[] };
type ApiResponse = { sucesso: boolean; message: string; tokens: Token[]; erros: Erro[];
  sintatico: { sucesso: boolean; executada: boolean; ast: NoAST | null; erros: Erro[] } | null;
  semantico?: Semantico | null };
export type Selecao = { modo?: "no" | "simbolo" | "trecho"; inicio: number; fim: number; simboloId?: string | null; titulo: string; noTipo?: string; noLinha?: number; noColuna?: number; noLinhaFinal?: number; noColunaFinal?: number };
const apiUrl = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
const LIMITE = 4000;
const exemplos = [
  { id:"declaracao", title:"Declaração de variável", desc:"Do código à tabela de símbolos", code:"int numero = 10;" },
  { id:"operacao", title:"Operação aritmética", desc:"Prioridade dos operadores", code:"int resultado = 10 + 5 * 2;" },
  { id:"condicional", title:"Condicional", desc:"Condição e bloco", code:"int resultado = 10;\nif (resultado >= 10) { return; }" },
  { id:"repeticao", title:"Repetição", desc:"While e atribuição", code:"int contador = 3;\nwhile (contador > 0) {\n  contador = contador - 1;\n}" },
  { id:"escopo", title:"Escopos e sombreamento", desc:"Mesmo nome, símbolos diferentes", code:"int x = 10;\n{\n  int x = 20;\n  x = x + 1;\n}\nx = x + 5;" },
  { id:"naodeclarado", title:"Identificador não declarado", desc:"Diagnóstico semântico", code:"int x = 10;\ntotal = x + 5;" },
  { id:"redeclaracao", title:"Redeclaração", desc:"Nomes duplicados no mesmo bloco", code:"int x = 1;\nint x = 2;" },
  { id:"lexico", title:"Erro léxico", desc:"Caractere fora da linguagem", code:"int @numero = 10;" },
  { id:"sintatico", title:"Erro sintático", desc:"Declaração incompleta", code:"int numero = 10" }
];
const nomeTipo = (tipo: string) => tipo.toLowerCase().split("_").join(" ");
const chave = (p: Pos) => p.linha + ":" + p.coluna;
function offset(code: string, p: Pos) {
  const linhas = code.split("\n");
  if (p.linha < 1 || p.linha > linhas.length) return code.length;
  return linhas.slice(0,p.linha-1).reduce((n,l)=>n+l.length+1,0) + Math.max(0,Math.min(p.coluna-1,linhas[p.linha-1].length));
}
function tom(id?: string | null) { return id ? "tone-" + ((Number(id.slice(1))-1)%5+5)%5 : "tone-unresolved"; }
function classeToken(tipo:string) { return tipo === "IDENTIFICADOR" ? "t-id" : tipo === "PALAVRA_RESERVADA" ? "t-key" : tipo === "LITERAL_INTEIRO" ? "t-num" : tipo === "OPERADOR" ? "t-op" : "t-del"; }
const papel = { declaracao:"declaração", leitura:"leitura", escrita:"escrita" };
export default function App() {
  const [view,setView] = useState<"lab"|"game">("lab");
  const [code,setCode] = useState("");
  const [example,setExample] = useState("");
  const [analysis,setAnalysis] = useState<ApiResponse|null>(null);
  const [selection,setSelection] = useState<Selecao|null>(null);
  const [busy,setBusy] = useState(false);
  const [scrollTop,setScrollTop] = useState(0);
  const [status,setStatus] = useState({type:"info",message:"Escolha um exemplo ou escreva seu código para começar."});
  const editor = useRef<HTMLTextAreaElement>(null);
  const refs = analysis?.semantico?.referencias ?? [];
  const refMap = new Map(refs.map(r=>[chave(r),r]));
  const symbols = analysis?.semantico?.tabelaSimbolos ?? [];
  const scopes = Array.from(new Set(symbols.map(s=>s.escopo)));
  const selectedSymbol = symbols.find(s=>s.id===selection?.simboloId);
  function invalidate() { setAnalysis(null); setSelection(null); setStatus({type:"info",message:"Código editado. Execute a análise para atualizar os resultados."}); }
  function loadExample(id:string) {
    const e = exemplos.find(x=>x.id===id);
    if(!e) return;
    setExample(id); setCode(e.code); invalidate(); setScrollTop(0);
    if(editor.current) editor.current.scrollTop=0;
  }
  function choose(p:Pos,len:number,title:string,ref?:Ref, node?:{tipo:string;linha:number;coluna:number},end?:Pos,focusEditor=true,modo:Selecao["modo"]=ref?.simboloId?"simbolo":"trecho") {
    const inicio=offset(code,p);
    const fim=Math.min(code.length, end?offset(code,end)+1:inicio+Math.max(0,len));
    setSelection({modo,inicio,fim,simboloId:ref?.simboloId,titulo:title,noTipo:node?.tipo??ref?.noTipo,noLinha:node?.linha??ref?.noLinha,noColuna:node?.coluna??ref?.noColuna,noLinhaFinal:end?.linha,noColunaFinal:end?.coluna});
    if(focusEditor)editor.current?.focus({preventScroll:true});
    editor.current?.setSelectionRange(inicio,fim);
  }
  function isLinked(p:Pos,len:number,ref?:Ref) {
    if(!selection) return false;
    if(selection.modo==="simbolo" && selection.simboloId) return ref?.simboloId===selection.simboloId;
    const start=offset(code,p);
    return selection.fim>selection.inicio && start<selection.fim && start+len>selection.inicio;
  }
  function tokenChoose(t:Token) {
    const r=refMap.get(chave(t));
    choose(t,t.lexema.length,r ? r.nome+" · "+papel[r.papel] : t.lexema,r);
  }
  function nodeChoose(n:NoAST,r?:Ref) {
    // O clique na AST inspeciona um nó, não todos os usos do símbolo.
    // A posição final identifica unicamente expressões encadeadas que começam na mesma coluna.
    const tokens=analysis?.tokens??[];
    const inicioNo=offset(code,n), fimNo=offset(code,{linha:n.linhaFinal,coluna:n.colunaFinal});
    const dentro=tokens.filter(t=>offset(code,t)>=inicioNo&&offset(code,t)<=fimNo);
    const operador=n.atributos.operador;
    let token:Token|undefined;
    if(typeof operador==="string"&&n.filhos.length===2){
      const esquerda=n.filhos[0],direita=n.filhos[1];
      const fimEsquerda=offset(code,{linha:esquerda.linhaFinal,coluna:esquerda.colunaFinal});
      const inicioDireita=offset(code,direita);
      token=dentro.find(t=>t.lexema===operador&&offset(code,t)>fimEsquerda&&offset(code,t)<inicioDireita);
    }else if(typeof operador==="string"){
      token=dentro.find(t=>t.lexema===operador);
    }else if(n.tipo==="DECLARACAO_VARIAVEL"&&typeof n.atributos.nome==="string"){
      token=dentro.find(t=>t.tipo==="IDENTIFICADOR"&&t.lexema===n.atributos.nome);
    }else if(n.tipo!=="PROGRAMA"){
      token=dentro.find(t=>offset(code,t)===inicioNo);
    }
    const p=r??token??n;
    const len=r?.comprimento??token?.lexema.length??0;
    const inicio=offset(code,p),fim=Math.min(code.length,inicio+len);
    setSelection({modo:"no",inicio,fim,simboloId:r?.simboloId,titulo:r?r.nome+" · "+papel[r.papel]:nomeTipo(n.tipo),
      noTipo:n.tipo,noLinha:n.linha,noColuna:n.coluna,noLinhaFinal:n.linhaFinal,noColunaFinal:n.colunaFinal});
    editor.current?.setSelectionRange(inicio,fim);
  }
  function symbolChoose(s:Simbolo,focusEditor=true) { choose(s,s.nome.length,s.nome+" · "+s.escopo,refMap.get(chave(s)),undefined,undefined,focusEditor,"simbolo"); }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); setAnalysis(null); setSelection(null);
    if(!code.trim()) {setStatus({type:"error",message:"Informe um código-fonte antes de solicitar a análise."});return;}
    if(code.length>LIMITE) {setStatus({type:"error",message:"Limite de 4000 caracteres por análise."});return;}
    setBusy(true); setStatus({type:"info",message:"Executando as três etapas de análise..."});
    try {
      const res=await fetch(apiUrl+"/api/analisar",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({codigo:code})});
      const data=await res.json() as ApiResponse;
      if(!Array.isArray(data.tokens)||!Array.isArray(data.erros)) throw new Error("Resposta inválida");
      setAnalysis(data);setStatus({type:data.sucesso?"success":"error",message:data.message});
    } catch {setStatus({type:"error",message:"Não foi possível comunicar com o servidor. Verifique a conexão e tente novamente."});}
    finally {setBusy(false);}
  }
  function mapaCodigo() {
    const partes:ReactNode[]=[];let cursor=0;
    for(const t of analysis?.tokens??[]) {
      const start=offset(code,t), end=start+t.lexema.length;
      if(start<cursor) continue;
      partes.push(code.slice(cursor,start));
      const ref=refMap.get(chave(t));
      partes.push(<button type="button" key={chave(t)} title={ref?ref.nome+" · "+papel[ref.papel]+" · "+(ref.simboloId??"não resolvido"):nomeTipo(t.tipo)} className={"map-token "+classeToken(t.tipo)+" "+(ref?tom(ref.simboloId):"")+(isLinked(t,t.lexema.length,ref)?" linked":"")} onClick={()=>tokenChoose(t)}>{t.lexema}</button>);
      cursor=end;
    }
    partes.push(code.slice(cursor));return partes;
  }
  function diagnostics(title:string,kind:string,errors:Erro[]) {
    if(!errors.length)return null;
    return <section className={"diagnostics "+kind}><h3>{title} <span>{errors.length}</span></h3><ul>{errors.map((e,i)=><li key={i}><button type="button" className="diagnostic-button" onClick={()=>choose(e,e.comprimento??e.lexema?.length??1,title,refMap.get(chave(e)),e.noTipo&&e.noLinha!==undefined&&e.noColuna!==undefined?{tipo:e.noTipo,linha:e.noLinha,coluna:e.noColuna}:undefined)}><strong>Linha {e.linha}, coluna {e.coluna}:</strong> <span>{e.mensagem}</span>{e.regra&&<code>{e.regra}</code>}{e.sugestao&&<small>Como corrigir: {e.sugestao}</small>}<small>Selecionar trecho ↗</small></button></li>)}</ul></section>;
  }
  const stages=[
    {number:"01",title:"Léxica",desc:"Reconhece palavras, símbolos e posições.",cls:"lex",state:!analysis?"Aguardando":analysis.sintatico===null?"Não executada":analysis.erros.length?"Com erros":"Concluída"},
    {number:"02",title:"Sintática",desc:"Organiza os tokens em uma árvore.",cls:"syn",state:!analysis?"Aguardando":!analysis.sintatico?.executada?"Não executada":analysis.sintatico.sucesso?"Concluída":"Com erros"},
    {number:"03",title:"Semântica",desc:"Relaciona declarações, usos e escopos.",cls:"sem",state:!analysis?"Aguardando":!analysis.semantico?.executada?"Não executada":analysis.semantico.sucesso?"Concluída":"Com erros"}
  ];
  const contagem=Object.entries((analysis?.tokens??[]).reduce<Record<string,number>>((a,t)=>(a[t.tipo]=(a[t.tipo]??0)+1,a),{}));
  return <main className="workspace">
    <header className="site-header"><div className="brand"><span className="brand-mark" aria-hidden="true">&lt;/&gt;</span><div><p className="eyebrow">COMPILER LAB / AMBIENTE DIDÁTICO</p><h1>Laboratório de Compiladores</h1></div></div></header>
    <nav className="lab-nav" aria-label="Modo de estudo"><button type="button" aria-pressed={view==="lab"} onClick={()=>setView("lab")}>Laboratório</button><button type="button" aria-pressed={view==="game"} disabled={busy} onClick={()=>setView("game")}>Caça ao Símbolo · Desafios</button></nav>
    <div hidden={view!=="lab"} className="lab-content">
    <section className="hero"><div><p className="eyebrow">EXPLORE O CAMINHO DO CÓDIGO</p><h2>De palavras a significado.</h2><p>Escreva um trecho de C e descubra como cada etapa interpreta o programa. Explore a AST um nó por vez e use a tabela de símbolos para relacionar declarações e usos.</p></div><div className="hero-art" aria-hidden="true"><span>int</span><i>→</i><span>AST</span><i>→</i><span>Σ</span></div></section>
    <section className="pipeline" aria-label="Etapas do compilador">{stages.map(s=><article key={s.number} className={"stage "+s.cls}><span className="stage-number">{s.number}</span><div><h3>{s.title}</h3><p>{s.desc}</p><span className="stage-state">{s.state}</span></div></article>)}</section>
    <div className="workspace-grid">
      <section className="panel editor-panel"><div className="panel-heading editor-heading"><div><p className="eyebrow">01 / INVESTIGAR</p><h2>Código-fonte em C</h2><p>Escreva ou carregue um exemplo.</p></div><div className="example-picker"><label htmlFor="example-select">Exemplos de código</label><select id="example-select" value={example} disabled={busy} onChange={e=>loadExample(e.target.value)}><option value="" disabled>Escolher exemplo…</option>{exemplos.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select>{example&&<small>{exemplos.find(e=>e.id===example)?.desc}</small>}</div></div>
        <form onSubmit={submit}><label className="sr-only" htmlFor="code">Editor de código-fonte em C</label><div className="code-editor"><div className="line-numbers" aria-hidden="true"><div style={{transform:"translateY("+(-scrollTop)+"px)"}}>{code.split("\n").map((_,i)=><span key={i}>{i+1}</span>)}</div></div><textarea id="code" ref={editor} value={code} onChange={e=>{setCode(e.target.value);setExample("");invalidate();}} onScroll={e=>setScrollTop(e.currentTarget.scrollTop)} disabled={busy} spellCheck={false} wrap="off" rows={13} placeholder="Exemplo: int numero = 10;"/></div>
          <div className="editor-footer"><span>{code.length}/{LIMITE} caracteres · até 600 tokens</span><button type="submit" className="primary-button" disabled={busy}>{busy?"Analisando...":"Analisar código"}</button></div>
        </form>
        {analysis&&analysis.tokens.length>0&&<section className="map-panel"><div className="panel-heading"><h3>Mapa de relações</h3><p>Clique em um token para explorar o vínculo. Ao selecionar um nó da árvore, apenas o trecho correspondente é destacado. Use a tabela de símbolos para destacar todos os usos.</p></div><pre className="code-map">{mapaCodigo()}</pre><div className="selection-note" aria-live="polite">{selection?<>Selecionado: <strong>{selection.titulo}</strong>{selectedSymbol&&<> · {selectedSymbol.id} / {selectedSymbol.escopo}</>} <button type="button" onClick={()=>setSelection(null)}>Limpar seleção</button></>:"Nenhum vínculo selecionado."}</div></section>}
        <div className="lesson"><span className="lesson-icon">i</span><div><strong>O que observar?</strong><p>O scanner classifica os tokens. O parser forma a AST. A semântica procura a declaração de cada identificador no escopo atual e nos externos. Em C, condições inteiras usam zero como falso.</p></div></div>
      </section>
      <section className="panel result-panel"><div className="panel-heading"><p className="eyebrow">02 / COMPREENDER</p><h2>Resultado da análise</h2><p>Os resultados de cada etapa permanecem separados.</p></div>
        <div className={"result-content "+status.type} role="status" aria-live="polite">{status.message}</div>
        {!analysis&&<div className="empty-state"><span aria-hidden="true">⌘</span><p>Tokens, AST e tabela de símbolos aparecerão aqui.</p></div>}
        {analysis&&<div className="analysis-details">
          <div className="analysis-summary"><span>{analysis.tokens.length} token(s)</span><span>{symbols.length} símbolo(s)</span><span>{analysis.erros.length+(analysis.sintatico?.erros.length??0)+(analysis.semantico?.erros.length??0)} diagnóstico(s)</span></div>
          {diagnostics("Erros léxicos","lex",analysis.erros)}
          {diagnostics("Erros sintáticos","syn",analysis.sintatico?.erros??[])}
          {diagnostics("Erros semânticos","sem",analysis.semantico?.erros??[])}
          {analysis.sintatico&&!analysis.sintatico.executada&&<p className="stage-message">Corrija os erros léxicos para que o parser possa receber uma sequência válida de tokens.</p>}
          {analysis.semantico&&!analysis.semantico.executada&&<p className="stage-message">Análise semântica não executada: é necessária uma AST válida.</p>}
          {analysis.semantico?.executada&&<section className="result-section symbols-section"><div className="section-title"><span className="section-badge sem">Σ</span><div><h3>Tabela de símbolos</h3><p>Selecione um símbolo para localizar declaração e usos. {analysis.semantico.sucesso?"":"Tabela parcial."}</p></div></div>
            {symbols.length===0?<p className="stage-message">Nenhuma declaração registrada.</p>:scopes.map(scope=><div key={scope} className="scope"><h4>{scope}</h4><div className="table-wrapper"><table><thead><tr><th>Nome / vínculo</th><th>Tipo</th><th>Posição</th><th>Inicializador</th></tr></thead><tbody>{symbols.filter(s=>s.escopo===scope).map(s=><tr key={s.id}><td><button type="button" aria-label={"Selecionar símbolo "+s.nome+" "+s.id} aria-pressed={selection?.modo==="simbolo"&&selection.simboloId===s.id} className={"symbol-chip "+tom(s.id)+(selection?.modo==="simbolo"&&selection.simboloId===s.id?" linked":"")} onClick={()=>symbolChoose(s)}>{s.nome} <small>{s.id}</small></button>{s.sombreia&&<small className="shadow-note">sombreia {s.sombreia}</small>}</td><td>{s.tipo}</td><td>L{s.linha}:C{s.coluna}</td><td>{s.inicializado?"Sim":"Não"}</td></tr>)}</tbody></table></div></div>)}
          </section>}
          {analysis.tokens.length>0&&<section className="result-section tokens-section"><div className="section-title"><span className="section-badge lex">T</span><div><h3>Tokens identificados</h3><p>Token é a categoria; lexema é o trecho reconhecido.</p></div></div><div className="token-counts">{contagem.map(([t,n])=><span key={t}>{n} × {nomeTipo(t)}</span>)}</div><div className="table-wrapper"><table><thead><tr><th>Tipo</th><th>Lexema</th><th>Linha</th><th>Coluna</th></tr></thead><tbody>{analysis.tokens.map((t,i)=>{const r=refMap.get(chave(t));return <tr key={i}><td>{nomeTipo(t.tipo)}</td><td><button type="button" className={"token-chip "+classeToken(t.tipo)+" "+(r?tom(r.simboloId):"")+(isLinked(t,t.lexema.length,r)?" linked":"")} onClick={()=>tokenChoose(t)}>{t.lexema}{r?.simboloId&&<small>{r.simboloId}</small>}</button></td><td>{t.linha}</td><td>{t.coluna}</td></tr>})}</tbody></table></div></section>}
        </div>}
      </section>
    </div>
    {analysis?.sintatico?.ast&&<section className="panel ast-section ast-workspace"><div className="section-title"><span className="section-badge syn">↳</span><div><p className="eyebrow">03 / EXPLORAR</p><h2>Árvore sintática abstrata (AST)</h2><p>Selecione um nó para inspecionar sua função. Amplie para estudar a estrutura completa.</p></div></div><AstGraph root={analysis.sintatico.ast} refs={refs} symbols={symbols} selection={selection} onSelect={nodeChoose} onSymbolSelect={s=>symbolChoose(s,false)}/></section>}
    </div><div hidden={view!=="game"}><MiniGame onPractice={snippet=>{setCode(snippet);setExample("");invalidate();setView("lab");}} /></div><footer>COMPILER LAB · Subconjunto didático de C · Análise estática, sem execução de programas</footer>
  </main>;
}
