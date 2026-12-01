import { describe,expect,it,vi } from "vitest";
import {fireEvent,render,screen} from "@testing-library/react";
import MiniGame from "./MiniGame";
import {questions,levels} from "./questions";
describe("banco de questões",()=>{
  it("contém 48 questões distintas, 12 em cada módulo, com alternativas e explicações completas",()=>{
    expect(questions).toHaveLength(48);
    expect(new Set(questions.map(q=>q.id)).size).toBe(48);
    for(const l of levels)expect(questions.filter(q=>q.level===l.id)).toHaveLength(12);
    for(const q of questions){expect(q.options).toHaveLength(4);expect(new Set(q.options).size).toBe(4);expect(q.correct).toBeGreaterThanOrEqual(0);expect(q.correct).toBeLessThan(4);expect(q.explanation.length).toBeGreaterThan(15);}
  });
});
describe("Caça ao Símbolo",()=>{
  it("apresenta feedback imediato, bloqueia resposta repetida e avança",()=>{
    render(<MiniGame onPractice={vi.fn()}/>);
    fireEvent.click(screen.getByRole("button",{name:"Jogar todos os 48"}));
    expect(screen.getByText("Pergunta 1 de 48")).toBeInTheDocument();
    expect(screen.getByRole("button",{name:"Próximo desafio →"})).toBeDisabled();
    fireEvent.click(screen.getByRole("button",{name:/^B int$/}));
    expect(screen.getByText("Resposta correta!")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","1");
    expect(screen.getByRole("button",{name:/^A valor$/})).toBeDisabled();
    fireEvent.click(screen.getByRole("button",{name:"Próximo desafio →"}));
    expect(screen.getByText("Pergunta 2 de 48")).toBeInTheDocument();
  });
  it("transfere o exemplo ao laboratório",()=>{
    const onPractice=vi.fn();render(<MiniGame onPractice={onPractice}/>);
    fireEvent.click(screen.getByRole("button",{name:/Caçador de símbolos/}));
    fireEvent.click(screen.getByRole("button",{name:"Experimentar no laboratório ↗"}));
    expect(onPractice).toHaveBeenCalledWith(questions.find(q=>q.level==="semantica")!.code);
  });
  it("conclui um módulo, calcula acertos e permite reiniciar",()=>{
    render(<MiniGame onPractice={vi.fn()}/>);
    fireEvent.click(screen.getByRole("button",{name:/Decifrador de tokens/}));
    const pool=questions.filter(q=>q.level==="lexica");
    pool.forEach((q,i)=>{
      const buttons=document.querySelectorAll<HTMLButtonElement>(".game-option");
      fireEvent.click(buttons[i===0?(q.correct+1)%4:q.correct]);
      fireEvent.click(screen.getByRole("button",{name:i===pool.length-1?"Ver resultado":"Próximo desafio →"}));
    });
    expect(screen.getByText("Jornada concluída!")).toBeInTheDocument();
    expect(screen.getByText("11/12",{selector:".game-score"})).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:"Jogar novamente"}));
    expect(screen.getByText("Pergunta 1 de 12")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","0");
  });
});
