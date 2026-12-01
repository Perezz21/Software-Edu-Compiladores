import { useState } from "react";
import { levels, questions, type Level } from "./questions";

type Mode = Level | "all";
export default function MiniGame({onPractice}:{onPractice:(code:string)=>void}) {
  const [mode,setMode]=useState<Mode|null>(null);
  const [index,setIndex]=useState(0);
  const [answers,setAnswers]=useState<Record<string,number>>({});
  const [finished,setFinished]=useState(false);
  const pool=mode==="all"?questions:questions.filter(q=>q.level===mode);
  const current=pool[index];
  const answered=current?answers[current.id]:undefined;
  const score=pool.filter(q=>answers[q.id]===q.correct).length;
  const completed=pool.filter(q=>answers[q.id]!==undefined).length;
  const total=pool.length;
  function start(m:Mode){setMode(m);setIndex(0);setAnswers({});setFinished(false);}
  function menu(){setMode(null);setIndex(0);setAnswers({});setFinished(false);}
  function next(){if(answered===undefined)return;if(index+1>=total)setFinished(true);else setIndex(i=>i+1);}
  return <section className="game-zone" aria-labelledby="game-title">
    <div className="game-hero"><div><p className="eyebrow">COMPILER LAB / MODO DESAFIO</p><h2 id="game-title">Caça ao Símbolo</h2><p>Aprenda a pensar como um compilador. Resolva questões, descubra a regra por trás de cada resposta e experimente os trechos no laboratório.</p></div><div className="game-orbit" aria-hidden="true"><span>Σ</span></div></div>
    {!mode?<div className="game-menu">
      <div className="game-intro"><div><h3>Escolha sua jornada</h3><p>{questions.length} desafios originais · quatro módulos · sem limite de tempo</p></div><button type="button" className="primary-button" onClick={()=>start("all")}>Jogar todos os {questions.length}</button></div>
      <div className="game-levels">{levels.map((l,i)=><button type="button" className={"game-level level-"+i} key={l.id} onClick={()=>start(l.id)}><span className="game-level-number">0{i+1}</span><strong>{l.title}</strong><span>{l.subtitle}</span><small>{questions.filter(q=>q.level===l.id).length} perguntas →</small></button>)}</div>
      <p className="game-footnote">As perguntas usam o subconjunto didático de C do laboratório. A pontuação mede acertos nesta sessão, não comprova ganho de aprendizagem.</p>
    </div>:<div className="game-session">
      <div className="game-session-top"><button type="button" className="game-secondary" onClick={menu}>← Voltar aos módulos</button><span>{mode==="all"?"Jornada completa":levels.find(l=>l.id===mode)?.title}</span><strong>{score}/{completed} acertos</strong></div>
      <div className="game-progress" role="progressbar" aria-label="Progresso dos desafios" aria-valuenow={completed} aria-valuemin={0} aria-valuemax={total}><span style={{width:(completed/total*100)+"%"}}/></div>
      {finished?<div className="game-finish"><span className="game-medal" aria-hidden="true">✓</span><h3>Jornada concluída!</h3><div className="game-score">{score}/{total}</div><p>{Math.round(score/total*100)}% de acertos. Revise as explicações e pratique os conceitos no laboratório.</p>
        <div className="game-review">{pool.map(q=><div key={q.id}><span className={answers[q.id]===q.correct?"game-ok":"game-try"}>{answers[q.id]===q.correct?"✓":"×"}</span><div><strong>{q.id} · {q.prompt}</strong><p>Resposta: {q.options[q.correct]}. {q.explanation}</p></div></div>)}</div>
        <div className="game-actions"><button type="button" className="primary-button" onClick={()=>start(mode)}>Jogar novamente</button><button type="button" className="game-secondary" onClick={menu}>Escolher outro módulo</button></div>
      </div>:current&&<article className="game-question">
        <div className="game-question-meta"><span>{levels.find(l=>l.id===current.level)?.title}</span><span>Pergunta {index+1} de {total}</span></div>
        <h3>{current.prompt}</h3>
        {current.code&&<pre className="game-code"><code>{current.code}</code></pre>}
        <div className="game-options">{current.options.map((option,i)=><button type="button" key={i} className={"game-option"+(answered!==undefined?(i===current.correct?" correct":i===answered?" incorrect":" muted"):"")} disabled={answered!==undefined} onClick={()=>setAnswers(old=>old[current.id]===undefined?({...old,[current.id]:i}):old)}><span>{String.fromCharCode(65+i)}</span><span>{option}</span>{answered!==undefined&&i===current.correct&&<small>Correta ✓</small>}{answered===i&&i!==current.correct&&<small>Sua resposta ×</small>}</button>)}</div>
        {answered!==undefined&&<div className={"game-feedback "+(answered===current.correct?"game-ok":"game-try")} role="status"><strong>{answered===current.correct?"Resposta correta!":"Aprenda com esta tentativa."}</strong><p>{current.explanation}</p></div>}
        <div className="game-actions">{current.code&&<button type="button" className="game-secondary" onClick={()=>onPractice(current.code!)}>Experimentar no laboratório ↗</button>}<button type="button" className="primary-button" disabled={answered===undefined} onClick={next}>{index===total-1?"Ver resultado":"Próximo desafio →"}</button></div>
      </article>}
    </div>}
  </section>;
}
